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
  readonly approvedIn?: GeminiApprovalChannel;
}

export type GeminiApprovalChannel = 'chat' | 'studio' | 'external';

export function approvalChannelOf(value: unknown): GeminiApprovalChannel {
  return value === 'studio' || value === 'external' ? value : 'chat';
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
  const approvedIn = approvalChannelOf(record['approvedIn']);
  const approvedInStudio = approvedIn === 'studio';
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
    approvedIn,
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

function roundUsd(usd: number): number {
  return Math.round(usd * 10_000) / 10_000;
}

export async function quoteGenerativeShots(deps: RenderApiDependencies, slug: string, lines: readonly ShotQuoteLine[]): Promise<ShotQuote> {
  const config = readGeminiConfig(deps);
  const shots = lines.map((line) => ({
    ...line,
    usd: roundUsd(estimateGeminiVideoUsd(config.videoModel, line.resolution, line.seconds)),
  }));
  const totalUsd = roundUsd(shots.reduce((sum, shot) => sum + shot.usd, 0));
  const spentTodayUsd = readGeminiSpendToday(deps);
  const key = await deps.secretStore.get(GEMINI_SECRET_NAME);
  const record: StoredQuote = { quotedAt: deps.clock.nowIso(), totalUsd, usedUsd: 0 };
  deps.localStore.settings.set(quoteKey(slug), record);
  return {
    model: config.videoModel,
    configured: key !== null && key !== '',
    shots,
    totalUsd,
    spentTodayUsd,
    dailyBudgetUsd: config.dailyBudgetUsd,
    remainingTodayUsd: roundUsd(Math.max(0, config.dailyBudgetUsd - spentTodayUsd)),
  };
}

interface StoredQuote {
  readonly quotedAt: string;
  readonly totalUsd: number;
  readonly usedUsd: number;
}

const CONFIRMATION_COVERAGE = 0.8;

function quoteKey(slug: string): string {
  return `gemini.shotQuote.${slug}`;
}

function readQuote(deps: RenderApiDependencies, slug: string): StoredQuote | null {
  const stored = deps.localStore.settings.get(quoteKey(slug)) as Partial<StoredQuote> | null | undefined;
  return stored !== null && stored !== undefined && typeof stored.quotedAt === 'string' && typeof stored.totalUsd === 'number' && typeof stored.usedUsd === 'number'
    ? { quotedAt: stored.quotedAt, totalUsd: stored.totalUsd, usedUsd: stored.usedUsd }
    : null;
}

function bare(text: string): string {
  return text
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}$.,]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

const AFFIRMATION = /(?<!\p{L})(s[ií]|dale|ok|okey|listo|gener[aá]l[ao]s?|gener[aá]|hacel[ao]s?|avanz[aá]|confirmo|aprobado|de una|yes|go)(?!\p{L})/iu;
const ONLY_QUOTE = /(no\s+(la\s+|las\s+|lo\s+|los\s+)?gener|sin\s+generar|solo\s+(la\s+)?cotiz|s[oó]lo\s+(la\s+)?cotiz|todav[ií]a\s+no|don'?t\s+generate)/iu;

export function approvesCost(message: string): boolean {
  return AFFIRMATION.test(message) && !ONLY_QUOTE.test(message);
}

export function quotesWholeMessage(message: string, quote: string): boolean {
  const said = bare(message);
  const cited = bare(quote);
  return cited !== '' && said.includes(cited) && cited.length >= said.length * CONFIRMATION_COVERAGE;
}

function notConfirmed(hint: string, resource = 'userConfirmation'): PipelineStageError {
  return new PipelineStageError({ code: 'GEMINI_COST_NOT_CONFIRMED', stage: null, resource, hint });
}

function requireUserConfirmation(deps: RenderApiDependencies, slug: string, quote: string, costUsd: number): StoredQuote {
  const stored = readQuote(deps, slug);
  if (stored === null) {
    throw notConfirmed('no hay cotización de tomas para este proyecto: cotizá con quote_generative_shots y esperá el sí del usuario');
  }
  const lastUser = deps.localStore.producer
    .getConversation(slug)
    .filter((message) => message.role === 'user')
    .at(-1);
  if (lastUser === undefined || lastUser.createdAt <= stored.quotedAt) {
    throw notConfirmed('el usuario no escribió nada después de la última cotización: mostrale el costo y esperá su sí');
  }
  if (!quotesWholeMessage(lastUser.text, quote) || !approvesCost(lastUser.text)) {
    throw notConfirmed('userConfirmation tiene que ser el último mensaje del usuario, textual y completo, escrito después de la cotización');
  }
  if (stored.usedUsd + costUsd > stored.totalUsd + 1e-9) {
    throw notConfirmed(`esta toma pasa lo cotizado (USD ${stored.totalUsd.toFixed(2)}): cotizá de nuevo y pedí otro sí`);
  }
  return stored;
}

const EXTERNAL_QUOTE_MAX_AGE_MS = 60 * 60 * 1000;

function requireExternalConfirmation(deps: RenderApiDependencies, slug: string, confirmation: string, costUsd: number): StoredQuote {
  const stored = readQuote(deps, slug);
  if (stored === null || Date.parse(deps.clock.nowIso()) - Date.parse(stored.quotedAt) > EXTERNAL_QUOTE_MAX_AGE_MS) {
    throw notConfirmed('no hay una cotización de la última hora para este proyecto: cotizá con quote_generative_shots, mostrale el total al usuario y esperá su sí');
  }
  if (!approvesCost(confirmation)) {
    throw notConfirmed('userConfirmation tiene que ser el sí textual del usuario al monto cotizado; si pidió solo cotizar o todavía no aceptó, no generes');
  }
  if (stored.usedUsd + costUsd > stored.totalUsd + 1e-9) {
    throw notConfirmed(`esta toma pasa lo cotizado (USD ${stored.totalUsd.toFixed(2)}): cotizá de nuevo y pedí otro sí`);
  }
  return stored;
}

function approvedQuoteFor(deps: RenderApiDependencies, slug: string, input: GenerativeShotInput, costUsd: number): StoredQuote | null {
  if (input.approvedIn === 'studio' || input.userConfirmation === null) return null;
  return input.approvedIn === 'external'
    ? requireExternalConfirmation(deps, slug, input.userConfirmation, costUsd)
    : requireUserConfirmation(deps, slug, input.userConfirmation, costUsd);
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
  const approvedQuote = approvedQuoteFor(deps, slug, input, costUsd);
  if (input.approvedUsd + 1e-9 < costUsd) {
    throw notConfirmed(`esta toma cuesta USD ${costUsd.toFixed(3)} y approvedUsd dice USD ${input.approvedUsd}: mandá el precio que dio la cotización y que el usuario aprobó`, 'approvedUsd');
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
  if (approvedQuote !== null) {
    deps.localStore.settings.set(quoteKey(slug), { ...approvedQuote, usedUsd: approvedQuote.usedUsd + costUsd });
  }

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
