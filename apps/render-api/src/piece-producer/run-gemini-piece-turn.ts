import { readableAgyText } from '../gemini/readable-agy-text';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path/posix';

import { buildStudioMcpLaunchCommand } from '@video-maker/producer-tools';

import type { ProducerConfig } from '../config/producer-config';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { toErrorPayload } from '../errors/to-error-payload';
import { openAcpConnection } from '../gemini/acp-connection';
import type { AcpConnection, AcpNotification } from '../gemini/acp-connection';
import { answerPermissionRequest } from '../gemini/acp-permission-policy';
import { readGeminiConfig } from '../gemini/gemini-settings';
import { probeGeminiSubscription } from '../gemini/gemini-subscription';
import { parseProducerAnswer } from '../producer/parse-producer-suggestions';
import type { ProducerMessage } from '../producer/producer-documents';
import type { ProducerEvent } from '../producer/producer-stream-events';
import type { ProducerTurnRegistry } from '../producer/producer-turn-registry';
import { turnsMissedBy, withMissedTurns } from './piece-producer-missed-turns';
import { appendPieceProducerMessage, pieceProducerTurnKey, readPieceProducerDocument, writePieceProducerGeminiSession } from './piece-producer-store';

const GEMINI_CWD_DIR_NAME = 'video-maker-piece-producer-gemini';
const STUDIO_MCP_NAME = 'studio';
const AGENT_DATA_DIR = join(homedir(), '.gemini', 'antigravity-cli');
const TOOL_NAME_PATTERN = /^[a-z0-9_]+$/u;

const PERMISSION_CONTEXT = {
  agentDataDir: AGENT_DATA_DIR,
  isStudioTool: (name: string) => TOOL_NAME_PATTERN.test(name) && existsSync(join(AGENT_DATA_DIR, 'mcp', STUDIO_MCP_NAME, `${name}.json`)),
};

type JsonRecord = Record<string, unknown>;

export interface StartGeminiPieceTurnInput {
  readonly folderId: string;
  readonly text: string;
  readonly model: string;
  readonly systemPrompt: string;
  readonly turnReminder?: string;
  readonly config: ProducerConfig;
}

export interface StartedGeminiPieceTurn {
  readonly turnId: string;
  readonly startedAt: string;
  readonly completed: Promise<void>;
}

function geminiUnavailable(hint: string): PipelineStageError {
  return new PipelineStageError({ code: 'GEMINI_NOT_CONFIGURED', stage: null, resource: 'subscription', hint });
}

function textOf(content: unknown): string {
  const record = content as JsonRecord | null;
  return record !== null && record['type'] === 'text' && typeof record['text'] === 'string' ? record['text'] : '';
}

function toolEvent(update: JsonRecord): ProducerEvent | null {
  const title = typeof update['title'] === 'string' ? update['title'] : null;
  return title === null ? null : { type: 'tool', name: readableAgyText(title), summary: String(update['kind'] ?? '') };
}

function studioMcpServer(input: StartGeminiPieceTurnInput): JsonRecord {
  const launch = buildStudioMcpLaunchCommand({
    repoRoot: input.config.workingDirectory,
    apiUrl: input.config.apiUrl,
    project: null,
    model: input.model,
    ...(input.config.accessToken === null ? {} : { accessToken: input.config.accessToken }),
    ...(input.config.studioMcpEntryPath === null ? {} : { compiledEntryPath: input.config.studioMcpEntryPath }),
  });
  return {
    name: STUDIO_MCP_NAME,
    command: launch.command,
    args: [...launch.args],
    env: Object.entries(launch.env).map(([name, value]) => ({ name, value })),
  };
}

export async function startGeminiPieceTurn(
  deps: RenderApiDependencies,
  store: StoreConfig,
  registry: ProducerTurnRegistry,
  input: StartGeminiPieceTurnInput,
): Promise<StartedGeminiPieceTurn> {
  const settings = readGeminiConfig(deps);
  const subscription = await probeGeminiSubscription(deps, settings.agyPath);
  if (!subscription.signedIn) {
    throw geminiUnavailable('iniciá sesión en la consola agy («agy login») o revisá su ruta en Configuración › Gemini');
  }

  const document = await readPieceProducerDocument(deps, store, input.folderId);
  const previous = document.geminiSession;
  const key = pieceProducerTurnKey(input.folderId);
  const turnId = deps.randomId();
  const startedAt = deps.clock.nowIso();
  registry.reserve(key, turnId, startedAt, input.model);

  await appendPieceProducerMessage(deps, store, input.folderId, { id: deps.randomId(), role: 'user', text: input.text, createdAt: startedAt, turnId });

  const cwd = join(input.config.cliCwdBase, GEMINI_CWD_DIR_NAME, input.folderId);
  await deps.ensureDirectory(cwd);

  let answer = '';
  let narration = '';
  let replaying = false;
  let canceled = false;

  function onNotification(notification: AcpNotification): void {
    if (notification.method !== 'session/update' || replaying) {
      return;
    }
    const update = (notification.params['update'] ?? {}) as JsonRecord;
    const kind = update['sessionUpdate'];
    if (kind === 'agent_message_chunk') {
      const chunk = textOf(update['content']);
      answer += chunk;
      narration += chunk;
    }
    if (kind === 'tool_call') {
      const event = toolEvent(update);
      const said = narration.trim();
      narration = '';
      answer = '';
      registry.appendEvents(turnId, [...(said === '' ? [] : [{ type: 'text' as const, text: readableAgyText(said) }]), ...(event === null ? [] : [event])]);
    }
  }

  function onRequest(method: string, params: JsonRecord): JsonRecord | null {
    if (method === 'session/request_permission') {
      return answerPermissionRequest(params, { ...PERMISSION_CONTEXT, allowNativeImages: settings.imageEngine === 'subscription' });
    }
    return null;
  }

  const connection: AcpConnection = openAcpConnection(settings.agyPath, ['acp'], cwd, { onNotification, onRequest });
  registry.attachCanceler(turnId, () => {
    canceled = true;
    connection.close();
  });

  async function openSession(): Promise<{ sessionId: string; fresh: boolean }> {
    await connection.call('initialize', { protocolVersion: 1, clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false } });
    const mcpServers = [studioMcpServer(input)];
    if (previous !== null) {
      replaying = true;
      const loaded = await connection.call('session/load', { sessionId: previous.sessionId, cwd, mcpServers }).then(() => true, () => false);
      replaying = false;
      if (loaded) {
        return { sessionId: previous.sessionId, fresh: false };
      }
    }
    const created = await connection.call('session/new', { cwd, mcpServers });
    return { sessionId: String(created['sessionId']), fresh: true };
  }

  async function settle(): Promise<void> {
    try {
      const { sessionId, fresh } = await openSession();
      await connection.call('session/set_model', { sessionId, modelId: input.model }).catch(() => undefined);
      const history = fresh && document.messages.length > 0 ? `\n\nConversación previa con el usuario:\n${document.messages.map((message) => `${message.role === 'user' ? 'Usuario' : 'Productor'}: ${message.text}`).join('\n')}` : '';
      const reminder = input.turnReminder === undefined || input.turnReminder === '' ? '' : `${input.turnReminder}\n\n---\n\n`;
      const promptText = fresh ? `${input.systemPrompt}${history}\n\n---\n\n${input.text}` : `${reminder}${withMissedTurns(turnsMissedBy('gemini', document.messages, previous), input.text)}`;
      const result = await connection.call('session/prompt', { sessionId, prompt: [{ type: 'text', text: promptText }] });
      const finishedAt = deps.clock.nowIso();
      if (canceled || result['stopReason'] === 'cancelled') {
        registry.settle(turnId, { status: 'canceled', finishedAt });
        return;
      }
      if (answer.trim() === '') {
        throw new PipelineStageError({ code: 'GEMINI_GENERATION_FAILED', stage: null, resource: input.model, hint: 'Gemini terminó el turno sin responder; probá de nuevo o con otro modelo' });
      }
      const parsed = parseProducerAnswer(readableAgyText(answer.trim()));
      const message: ProducerMessage = {
        id: deps.randomId(),
        role: 'assistant',
        text: parsed.text,
        createdAt: finishedAt,
        turnId,
        model: input.model,
        ...(parsed.suggestions.length === 0 ? {} : { suggestions: parsed.suggestions }),
      };
      await appendPieceProducerMessage(deps, store, input.folderId, message);
      await writePieceProducerGeminiSession(deps, store, input.folderId, { sessionId, model: input.model, createdAt: previous?.createdAt ?? startedAt, lastTurnAt: finishedAt, caughtUpAt: startedAt });
      registry.settle(turnId, { status: 'succeeded', finishedAt, assistantMessage: parsed.text, suggestions: parsed.suggestions });
    } catch (cause) {
      registry.settle(turnId, canceled ? { status: 'canceled', finishedAt: deps.clock.nowIso() } : { status: 'failed', finishedAt: deps.clock.nowIso(), error: toErrorPayload(cause) });
    } finally {
      connection.close();
    }
  }

  return { turnId, startedAt, completed: settle() };
}
