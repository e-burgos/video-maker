import { extname, join } from 'node:path/posix';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { collectBytes } from '../media-search/commons-shared';
import { readPieceProducerDocument } from '../piece-producer/piece-producer-store';
import { MAX_SOCIAL_IMAGE_BYTES, SOCIAL_IMAGE_SOURCE_PATTERN, socialImagePath } from '../social/social-images';
import { generateGeminiImageViaApi } from './gemini-api';
import type { GeminiReferenceImage } from './gemini-api';
import { estimateGeminiImageUsd, GEMINI_IMAGE_ASPECT_RATIOS, GEMINI_IMAGE_SIZES } from './gemini-catalog';
import type { GeminiImageAspectRatio, GeminiImageSize } from './gemini-catalog';
import { GEMINI_SECRET_NAME, readGeminiConfig, readGeminiSpendToday, recordGeminiSpend } from './gemini-settings';
import { approvalChannelOf, approvesCost, quotesWholeMessage } from './generate-generative-shot';
import type { GeminiApprovalChannel } from './generate-generative-shot';

const MAX_PHOTO_BYTES = 64 * 1024 * 1024;
const GENERATED_DIRECTORY = 'generated';
export const MAX_PHOTO_REFERENCES = 4;

export interface PiecePhotoInput {
  readonly folderId: string;
  readonly prompt: string;
  readonly aspectRatio: GeminiImageAspectRatio;
  readonly size: GeminiImageSize;
  readonly references: readonly string[];
  readonly approvedUsd: number;
  readonly userConfirmation: string;
  readonly approvedIn?: GeminiApprovalChannel;
}

export interface PiecePhotoResult {
  readonly path: string;
  readonly model: string;
  readonly costUsd: number;
  readonly spentTodayUsd: number;
  readonly dailyBudgetUsd: number;
}

function invalid(resource: string, expected: string): PipelineStageError {
  return new PipelineStageError({ code: 'INVALID_INPUT', stage: null, resource, expected });
}

function text(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw invalid(key, 'a non-empty text');
  }
  return value.trim();
}

function referenceSources(value: unknown): readonly string[] {
  const sources = value ?? [];
  const isSource = (source: unknown): source is string => typeof source === 'string' && SOCIAL_IMAGE_SOURCE_PATTERN.test(source);
  if (!Array.isArray(sources) || sources.length > MAX_PHOTO_REFERENCES || !sources.every(isSource)) {
    throw invalid('references', `up to ${MAX_PHOTO_REFERENCES} images already uploaded to the studio`);
  }
  return sources;
}

export function parsePiecePhotoInput(value: unknown): PiecePhotoInput {
  const record = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const aspectRatio = record['aspectRatio'];
  if (!(GEMINI_IMAGE_ASPECT_RATIOS as readonly unknown[]).includes(aspectRatio)) {
    throw invalid('aspectRatio', GEMINI_IMAGE_ASPECT_RATIOS.join(', '));
  }
  const size = record['size'] ?? '1K';
  if (!(GEMINI_IMAGE_SIZES as readonly unknown[]).includes(size)) {
    throw invalid('size', GEMINI_IMAGE_SIZES.join(', '));
  }
  const approvedUsd = record['approvedUsd'];
  if (typeof approvedUsd !== 'number' || !Number.isFinite(approvedUsd) || approvedUsd <= 0) {
    throw invalid('approvedUsd', 'the price in USD the user approved');
  }
  return {
    folderId: text(record, 'folderId'),
    prompt: text(record, 'prompt'),
    aspectRatio: aspectRatio as GeminiImageAspectRatio,
    size: size as GeminiImageSize,
    references: referenceSources(record['references']),
    approvedUsd,
    userConfirmation: text(record, 'userConfirmation'),
    approvedIn: approvalChannelOf(record['approvedIn']) === 'external' ? 'external' : 'chat',
  };
}

function budgetError(resource: string, hint: string): PipelineStageError {
  return new PipelineStageError({ code: 'GEMINI_BUDGET_EXCEEDED', stage: null, resource, hint });
}

const AMOUNT_PATTERN = /(?:US\$|USD|U\$S)\s*(\d+(?:[.,]\d+)?)/giu;

export function showsAmountOf(text: string, costUsd: number): boolean {
  return [...text.matchAll(AMOUNT_PATTERN)].some((match) => Number((match[1] ?? '').replace(',', '.')) + 1e-9 >= costUsd);
}

async function requirePhotoConfirmation(deps: RenderApiDependencies, store: StoreConfig, input: PiecePhotoInput, costUsd: number): Promise<void> {
  if (input.approvedIn === 'external') {
    if (!approvesCost(input.userConfirmation)) {
      throw new PipelineStageError({
        code: 'GEMINI_COST_NOT_CONFIRMED',
        stage: null,
        resource: 'userConfirmation',
        hint: 'userConfirmation tiene que ser el sí textual del usuario al total en US$ que le mostraste; si todavía no aceptó, no generes',
      });
    }
    return;
  }
  const { messages } = await readPieceProducerDocument(deps, store, input.folderId);
  const lastUserIndex = messages.map((message) => message.role).lastIndexOf('user');
  const lastUser = lastUserIndex < 0 ? undefined : messages[lastUserIndex];
  const shownBefore = messages.slice(0, Math.max(lastUserIndex, 0)).filter((message) => message.role === 'assistant').at(-1);
  if (lastUser === undefined || !quotesWholeMessage(lastUser.text, input.userConfirmation) || !approvesCost(lastUser.text) || shownBefore === undefined || !showsAmountOf(shownBefore.text, costUsd)) {
    throw new PipelineStageError({
      code: 'GEMINI_COST_NOT_CONFIRMED',
      stage: null,
      resource: 'userConfirmation',
      hint: 'en tu respuesta anterior al sí tiene que figurar el total en US$; decile cuántas fotos vas a generar y cuánto cuestan, esperá su sí y copiá ese último mensaje entero en userConfirmation',
    });
  }
}

function referenceMimeType(source: string): string {
  const extension = extname(source).slice(1);
  return extension === 'jpg' ? 'image/jpeg' : `image/${extension}`;
}

async function loadReference(deps: RenderApiDependencies, store: StoreConfig, source: string): Promise<GeminiReferenceImage> {
  const path = socialImagePath(store, source);
  if ((await deps.storage.stat(path)) === null) {
    throw invalid('references', `an uploaded image; ${source} is not in the studio`);
  }
  return { mimeType: referenceMimeType(source), data: await collectBytes(deps.storage.openReadStream(path), MAX_SOCIAL_IMAGE_BYTES, 'Reference image') };
}

async function* singleChunk(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  yield bytes;
}

export async function generatePiecePhoto(deps: RenderApiDependencies, store: StoreConfig, input: PiecePhotoInput): Promise<PiecePhotoResult> {
  const config = readGeminiConfig(deps);
  const costUsd = estimateGeminiImageUsd(config.imageModel, input.size, 1);
  if (costUsd <= 0) {
    throw budgetError('imageModel', 'el modelo de imágenes elegido no tiene precio conocido: elegí otro en Configuración › Gemini');
  }
  await requirePhotoConfirmation(deps, store, input, costUsd);
  if (input.approvedUsd + 1e-9 < costUsd) {
    throw new PipelineStageError({ code: 'GEMINI_COST_NOT_CONFIRMED', stage: null, resource: 'approvedUsd', hint: `la foto cuesta USD ${costUsd.toFixed(3)} y approvedUsd dice USD ${input.approvedUsd}: mandá el precio que le mostraste al usuario y que aprobó` });
  }
  const spentToday = readGeminiSpendToday(deps);
  if (spentToday + costUsd > config.dailyBudgetUsd) {
    throw budgetError('dailyBudgetUsd', `hoy llevás USD ${spentToday.toFixed(2)} de USD ${config.dailyBudgetUsd.toFixed(2)}; subí el tope en Configuración › Gemini`);
  }
  const key = await deps.secretStore.get(GEMINI_SECRET_NAME);
  if (key === null || key === '') {
    throw new PipelineStageError({ code: 'GEMINI_NOT_CONFIGURED', stage: null, resource: 'api-key', hint: 'cargá la clave de Gemini en Configuración › Gemini para generar fotos' });
  }

  const references = await Promise.all(input.references.map((source) => loadReference(deps, store, source)));
  const image = await generateGeminiImageViaApi(deps.fetchRemote, key, { model: config.imageModel, prompt: input.prompt, references, aspectRatio: input.aspectRatio, size: input.size });
  recordGeminiSpend(deps, costUsd);

  const directory = join(store.mediaRoot, 'social', GENERATED_DIRECTORY);
  const extension = image.mimeType === 'image/jpeg' ? 'jpg' : image.mimeType === 'image/webp' ? 'webp' : 'png';
  const path = join(directory, `photo-${deps.randomId().toLowerCase()}.${extension}`);
  await deps.storage.ensureDirectory(directory);
  const outcome = await deps.storage.writeTemporary({ directory, source: singleChunk(image.data), expectedBytes: image.data.length, limitBytes: MAX_PHOTO_BYTES });
  if (outcome.kind !== 'written') {
    throw new PipelineStageError({ code: 'ASSET_TOO_LARGE', stage: null, resource: 'photo', expected: `at most ${MAX_PHOTO_BYTES} bytes` });
  }
  await deps.storage.promoteTemporary(outcome.temporaryPath, path);
  return { path, model: config.imageModel, costUsd, spentTodayUsd: readGeminiSpendToday(deps), dailyBudgetUsd: config.dailyBudgetUsd };
}
