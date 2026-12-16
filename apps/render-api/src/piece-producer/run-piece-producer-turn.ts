import { join } from 'node:path/posix';

import type { ProducerConfig } from '../config/producer-config';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { classifyProducerTurn, producerUnavailable } from '../errors/translate-producer-error';
import { toErrorPayload } from '../errors/to-error-payload';
import { parseProducerAnswer } from '../producer/parse-producer-suggestions';
import type { ProducerMessage } from '../producer/producer-documents';
import { buildProducerMcpConfigJson } from '../producer/producer-mcp-config';
import { messageWithRecoveredHistory, reportsMissingProducerSession } from '../producer/producer-session-recovery';
import { interpretProducerStreamLine } from '../producer/producer-stream-events';
import type { ProducerTurnRegistry } from '../producer/producer-turn-registry';
import { assertProducerModel } from '../producer/run-producer-turn';
import type { ProducerTurnRun } from '../producer/producer-agent';
import {
  appendPieceProducerMessage,
  pieceProducerTurnKey,
  readPieceProducerDocument,
  writePieceProducerSession,
} from './piece-producer-store';
import { turnsMissedBy, withMissedTurns } from './piece-producer-missed-turns';

const PIECE_PRODUCER_CWD_DIR_NAME = 'video-maker-piece-producer';

export interface StartPieceProducerTurnInput {
  readonly folderId: string;
  readonly text: string;
  readonly model: unknown;
  readonly systemPrompt: string;
  readonly config: ProducerConfig;
}

export interface StartedPieceProducerTurn {
  readonly turnId: string;
  readonly startedAt: string;
  readonly completed: Promise<void>;
}

export async function startPieceProducerTurn(
  deps: RenderApiDependencies,
  store: StoreConfig,
  registry: ProducerTurnRegistry,
  input: StartPieceProducerTurnInput,
): Promise<StartedPieceProducerTurn> {
  if (!(await deps.probeProducerBinary())) {
    throw producerUnavailable();
  }

  const document = await readPieceProducerDocument(deps, store, input.folderId);
  const session = document.session;
  const model =
    assertProducerModel(input.model, input.config) ??
    (session !== null && input.config.models.includes(session.model) ? session.model : input.config.model);

  const key = pieceProducerTurnKey(input.folderId);
  const turnId = deps.randomId();
  const startedAt = deps.clock.nowIso();
  registry.reserve(key, turnId, startedAt, model);

  await appendPieceProducerMessage(deps, store, input.folderId, {
    id: deps.randomId(),
    role: 'user',
    text: input.text,
    createdAt: startedAt,
    turnId,
  });

  let sessionId = session?.sessionId ?? deps.randomId();
  let reportedSessionId: string | null = null;
  let sessionMissing = false;
  let answerText: string | null = null;
  let rateLimited = false;

  function onLine(line: string): void {
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      return;
    }
    const signal = interpretProducerStreamLine(parsed);
    if (signal.kind === 'session') {
      reportedSessionId = signal.sessionId;
    }
    if (signal.kind === 'session' || signal.kind === 'events') {
      registry.appendEvents(turnId, signal.events);
    }
    if (signal.kind === 'result') {
      answerText = signal.text;
      rateLimited = signal.rateLimited;
    }
    if (reportsMissingProducerSession(parsed)) {
      sessionMissing = true;
    }
  }

  const mcpConfig = buildProducerMcpConfigJson({
    repoRoot: input.config.workingDirectory,
    apiUrl: input.config.apiUrl,
    project: null,
    model,
    ...(input.config.accessToken === null ? {} : { accessToken: input.config.accessToken }),
    ...(input.config.studioMcpEntryPath === null ? {} : { compiledEntryPath: input.config.studioMcpEntryPath }),
  });
  const cwd = join(input.config.cliCwdBase, PIECE_PRODUCER_CWD_DIR_NAME, input.folderId);

  function startRun(text: string, resume: boolean): ProducerTurnRun {
    return deps.producerAgent({ text, model, systemPrompt: input.systemPrompt, sessionId, resume, mcpConfig, cwd }, onLine);
  }

  await deps.ensureDirectory(cwd);
  const missed = session === null ? document.messages : turnsMissedBy('claude', document.messages);
  const run = startRun(withMissedTurns(missed, input.text), session !== null);
  registry.attachCanceler(turnId, run.cancel);

  async function restartWithFreshSession(): Promise<Awaited<ProducerTurnRun['completed']>> {
    sessionMissing = false;
    reportedSessionId = null;
    answerText = null;
    rateLimited = false;
    sessionId = deps.randomId();
    const history = document.messages.map((message) => ({ role: message.role, content: message.text }));
    const fresh = startRun(messageWithRecoveredHistory(history, input.text), false);
    registry.attachCanceler(turnId, fresh.cancel);
    return fresh.completed;
  }

  async function settle(): Promise<void> {
    const first = await run.completed;
    const result = sessionMissing && !first.canceled ? await restartWithFreshSession() : first;
    const finishedAt = deps.clock.nowIso();
    const outcome = classifyProducerTurn({ result, rateLimited, hasAnswer: answerText !== null && answerText !== '', answerText });

    if (outcome.kind !== 'succeeded') {
      registry.settle(turnId, {
        status: outcome.kind === 'canceled' ? 'canceled' : 'failed',
        finishedAt,
        ...(outcome.kind === 'failed' ? { error: toErrorPayload(outcome.error) } : {}),
      });
      return;
    }

    const answer = parseProducerAnswer(answerText ?? '');
    const assistantMessage: ProducerMessage = {
      id: deps.randomId(),
      role: 'assistant',
      text: answer.text,
      createdAt: finishedAt,
      turnId,
      model,
      ...(answer.suggestions.length === 0 ? {} : { suggestions: answer.suggestions }),
    };
    await appendPieceProducerMessage(deps, store, input.folderId, assistantMessage);
    await writePieceProducerSession(deps, store, input.folderId, {
      sessionId: reportedSessionId ?? sessionId,
      model,
      createdAt: session?.createdAt ?? startedAt,
      lastTurnAt: finishedAt,
    });
    registry.settle(turnId, { status: 'succeeded', finishedAt, assistantMessage: answer.text, suggestions: answer.suggestions });
  }

  const completed = settle().catch((cause: unknown) => {
    registry.settle(turnId, { status: 'failed', finishedAt: deps.clock.nowIso(), error: toErrorPayload(cause) });
  });

  return { turnId, startedAt, completed };
}
