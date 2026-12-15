import { join } from 'node:path/posix';

import type { MediaProject } from '@video-maker/auto-montage';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { rawDirectoryForRole } from '../store/asset-path';
import { generateGeminiVideoViaApi } from './gemini-api';
import type { GeminiVideoRequest } from './gemini-api';
import { estimateGeminiVideoUsd, GEMINI_VIDEO_MAX_SECONDS, GEMINI_VIDEO_MIN_SECONDS, GEMINI_VIDEO_RESOLUTIONS } from './gemini-catalog';
import type { GeminiVideoResolution } from './gemini-catalog';
import { GEMINI_SECRET_NAME, readGeminiConfig, readGeminiSpendToday, recordGeminiSpend } from './gemini-settings';

const MAX_SHOT_BYTES = 512 * 1024 * 1024;
const ASPECT_RATIOS = ['9:16', '16:9'] as const;

export interface GenerativeShotInput {
  readonly prompt: string;
  readonly aspectRatio: '9:16' | '16:9';
  readonly resolution: GeminiVideoResolution;
  readonly seconds: number;
  readonly approvedUsd: number;
  readonly userConfirmation: string | null;
}

export interface ShotQuoteLine {
  readonly seconds: number;
  readonly resolution: GeminiVideoResolution;
}

export interface ShotQuote {
  readonly model: string;
  readonly configured: boolean;
  readonly shots: readonly (ShotQuoteLine & { readonly usd: number })[];
  readonly totalUsd: number;
  readonly spentTodayUsd: number;
  readonly dailyBudgetUsd: number;
  readonly remainingTodayUsd: number;
}

const MAX_QUOTED_SHOTS = 20;
const RECENT_USER_MESSAGES = 6;

export interface GenerativeShotResult {
  readonly file: string;
  readonly costUsd: number;
  readonly spentTodayUsd: number;
}

function invalid(resource: string, expected: string): PipelineStageError {
  return new PipelineStageError({
    code: 'REQUEST_BODY_INVALID_JSON',
    stage: null,
    resource,
    expected,
  });
}

export function parseGenerativeShotInput(value: unknown): GenerativeShotInput {
  const record = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const prompt = typeof record['prompt'] === 'string' ? record['prompt'].trim() : '';
  if (prompt.length < 10 || prompt.length > 4000) {
    throw invalid('prompt', 'a shot description between 10 and 4000 characters');
  }
  const aspectRatio = record['aspectRatio'];
  if (!(ASPECT_RATIOS as readonly unknown[]).includes(aspectRatio)) {
    throw invalid('aspectRatio', '9:16 or 16:9');
  }
  const resolution = record['resolution'];
  if (!(GEMINI_VIDEO_RESOLUTIONS as readonly unknown[]).includes(resolution)) {
    throw invalid('resolution', GEMINI_VIDEO_RESOLUTIONS.join(', '));
  }
  const seconds = record['seconds'];
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < GEMINI_VIDEO_MIN_SECONDS || seconds > GEMINI_VIDEO_MAX_SECONDS) {
    throw invalid('seconds', `an integer between ${GEMINI_VIDEO_MIN_SECONDS} and ${GEMINI_VIDEO_MAX_SECONDS}`);
  }
  const approvedUsd = record['approvedUsd'];
  if (typeof approvedUsd !== 'number' || approvedUsd <= 0) {
    throw invalid('approvedUsd', 'the estimated cost the user approved, in USD');
  }
  const userConfirmation = typeof record['userConfirmation'] === 'string' ? record['userConfirmation'].trim() : '';
  const approvedInStudio = record['approvedIn'] === 'studio';
  if (!approvedInStudio && userConfirmation === '') {
    throw invalid('userConfirmation', 'the verbatim user chat message that approves this cost');
  }
  return {
    prompt,
    aspectRatio: aspectRatio as '9:16' | '16:9',
    resolution: resolution as GeminiVideoResolution,
    seconds,
    approvedUsd,
    userConfirmation: approvedInStudio ? null : userConfirmation,
  };
}

function parseQuoteLine(value: unknown): ShotQuoteLine {
  const record = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const { seconds, resolution } = record;
  if (typeof seconds !== 'number' || !Number.isInteger(seconds) || seconds < GEMINI_VIDEO_MIN_SECONDS || seconds > GEMINI_VIDEO_MAX_SECONDS) {
    throw invalid('shots.seconds', `an integer between ${GEMINI_VIDEO_MIN_SECONDS} and ${GEMINI_VIDEO_MAX_SECONDS}`);
  }
  if (!(GEMINI_VIDEO_RESOLUTIONS as readonly unknown[]).includes(resolution)) {
    throw invalid('shots.resolution', GEMINI_VIDEO_RESOLUTIONS.join(', '));
  }
  return { seconds, resolution: resolution as GeminiVideoResolution };
}

export function parseShotQuoteInput(value: unknown): readonly ShotQuoteLine[] {
  const shots = (typeof value === 'object' && value !== null ? (value as Record<string, unknown>)['shots'] : undefined) as unknown;
  if (!Array.isArray(shots) || shots.length === 0 || shots.length > MAX_QUOTED_SHOTS) {
    throw invalid('shots', `between 1 and ${MAX_QUOTED_SHOTS} shots`);
  }
  return shots.map(parseQuoteLine);
}

export async function quoteGenerativeShots(deps: RenderApiDependencies, lines: readonly ShotQuoteLine[]): Promise<ShotQuote> {
  const config = readGeminiConfig(deps);
  const shots = lines.map((line) => ({
    ...line,
    usd: estimateGeminiVideoUsd(config.videoModel, line.resolution, line.seconds),
  }));
  const totalUsd = shots.reduce((sum, shot) => sum + shot.usd, 0);
  const spentTodayUsd = readGeminiSpendToday(deps);
  const key = await deps.secretStore.get(GEMINI_SECRET_NAME);
  return {
    model: config.videoModel,
    configured: key !== null && key !== '',
    shots,
    totalUsd,
    spentTodayUsd,
    dailyBudgetUsd: config.dailyBudgetUsd,
    remainingTodayUsd: Math.max(0, config.dailyBudgetUsd - spentTodayUsd),
  };
}

function normalized(text: string): string {
  return text.toLocaleLowerCase('es').replace(/\s+/gu, ' ').trim();
}

function requireUserConfirmation(deps: RenderApiDependencies, slug: string, quote: string): void {
  const recent = deps.localStore.producer
    .getConversation(slug)
    .filter((message) => message.role === 'user')
    .slice(-RECENT_USER_MESSAGES);
  if (!recent.some((message) => normalized(message.text).includes(normalized(quote)))) {
    throw new PipelineStageError({
      code: 'GEMINI_BUDGET_EXCEEDED',
      stage: null,
      resource: 'userConfirmation',
      hint: 'la confirmación no coincide con ningún mensaje reciente del usuario en el chat: mostrale el costo y esperá su sí antes de generar',
    });
  }
}

async function* singleChunk(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  yield bytes;
}

export async function generateGenerativeShot(
  deps: RenderApiDependencies,
  project: MediaProject,
  slug: string,
  input: GenerativeShotInput,
): Promise<GenerativeShotResult> {
  const config = readGeminiConfig(deps);
  const costUsd = estimateGeminiVideoUsd(config.videoModel, input.resolution, input.seconds);
  if (costUsd <= 0) {
    throw new PipelineStageError({
      code: 'GEMINI_BUDGET_EXCEEDED',
      stage: null,
      resource: 'videoModel',
      hint: 'el modelo de video elegido no tiene precio conocido: elegí otro en Configuración › Gemini',
    });
  }
  if (input.userConfirmation !== null) {
    requireUserConfirmation(deps, slug, input.userConfirmation);
  }
  if (input.approvedUsd + 1e-9 < costUsd) {
    throw new PipelineStageError({
      code: 'GEMINI_BUDGET_EXCEEDED',
      stage: null,
      resource: 'approvedUsd',
      expected: `approval of USD ${costUsd.toFixed(2)}`,
    });
  }
  const spentToday = readGeminiSpendToday(deps);
  if (spentToday + costUsd > config.dailyBudgetUsd) {
    throw new PipelineStageError({
      code: 'GEMINI_BUDGET_EXCEEDED',
      stage: null,
      resource: 'dailyBudgetUsd',
      hint: `hoy llevás USD ${spentToday.toFixed(2)} de USD ${config.dailyBudgetUsd.toFixed(2)}; subí el tope en Configuración › Gemini`,
    });
  }
  const key = await deps.secretStore.get(GEMINI_SECRET_NAME);
  if (key === null || key === '') {
    throw new PipelineStageError({
      code: 'GEMINI_NOT_CONFIGURED',
      stage: null,
      resource: 'api-key',
      hint: 'cargá la clave de Gemini en Configuración › Gemini para generar tomas de video',
    });
  }

  const request: GeminiVideoRequest = {
    model: config.videoModel,
    prompt: input.prompt,
    references: [],
    aspectRatio: input.aspectRatio,
    resolution: input.resolution,
    seconds: input.seconds,
  };
  const video = await generateGeminiVideoViaApi(deps.fetchRemote, key, request);
  recordGeminiSpend(deps, costUsd);

  const directory = join(project.root, 'raw', rawDirectoryForRole('broll'));
  const fileName = `gemini-${deps.clock.nowIso().replace(/[:.]/gu, '-')}.mp4`;
  await deps.storage.ensureDirectory(directory);
  const outcome = await deps.storage.writeTemporary({
    directory,
    source: singleChunk(video.data),
    expectedBytes: video.data.length,
    limitBytes: MAX_SHOT_BYTES,
  });
  if (outcome.kind !== 'written') {
    throw new PipelineStageError({
      code: 'GEMINI_GENERATION_FAILED',
      stage: null,
      resource: fileName,
      hint: 'no se pudo guardar la toma generada',
    });
  }
  await deps.storage.promoteTemporary(outcome.temporaryPath, join(directory, fileName));
  return {
    file: join('raw', rawDirectoryForRole('broll'), fileName),
    costUsd,
    spentTodayUsd: readGeminiSpendToday(deps),
  };
}
