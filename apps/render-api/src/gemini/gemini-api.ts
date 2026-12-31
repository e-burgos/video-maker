import type { FetchRemotePort, FetchRemoteResponse } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { collectBytes } from '../media-search/commons-shared';
import { GEMINI_API_BASE_URL, GEMINI_API_HOST, GEMINI_API_REVISION } from './gemini-catalog';
import type { GeminiImageAspectRatio, GeminiImageSize } from './gemini-catalog';

const GEMINI_RESPONSE_LIMIT_BYTES = 256 * 1024 * 1024;
const GEMINI_VERIFY_TIMEOUT_MS = 15_000;
const GEMINI_IMAGE_TIMEOUT_MS = 300_000;
const GEMINI_VIDEO_TIMEOUT_MS = 900_000;

export interface GeminiReferenceImage {
  readonly mimeType: string;
  readonly data: Uint8Array;
}

export interface GeminiImageRequest {
  readonly model: string;
  readonly prompt: string;
  readonly references: readonly GeminiReferenceImage[];
  readonly aspectRatio: GeminiImageAspectRatio;
  readonly size: GeminiImageSize;
}

export interface GeminiGeneratedImage {
  readonly mimeType: string;
  readonly data: Uint8Array;
  readonly interactionId: string | null;
}

function assertGeminiUrl(rawUrl: string): void {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:' || parsed.hostname !== GEMINI_API_HOST) {
    throw new Error(`Outbound request to ${parsed.hostname} is not allowed for the Gemini engine.`);
  }
}

async function geminiFetch(fetchRemote: FetchRemotePort, path: string, key: string, init: { readonly method: 'GET' | 'POST'; readonly timeoutMs: number; readonly json?: unknown }): Promise<FetchRemoteResponse> {
  const url = `${GEMINI_API_BASE_URL}${path}`;
  assertGeminiUrl(url);
  const headers: Record<string, string> = { 'x-goog-api-key': key, 'Api-Revision': GEMINI_API_REVISION };
  if (init.json !== undefined) {
    headers['content-type'] = 'application/json';
  }
  return fetchRemote(url, {
    method: init.method,
    timeoutMs: init.timeoutMs,
    headers,
    ...(init.json === undefined ? {} : { body: JSON.stringify(init.json) }),
  });
}

async function readJson(response: FetchRemoteResponse): Promise<unknown> {
  const bytes = await collectBytes(response.body(), GEMINI_RESPONSE_LIMIT_BYTES, 'Gemini');
  try {
    return JSON.parse(Buffer.from(bytes).toString('utf8')) as unknown;
  } catch {
    return null;
  }
}

function errorMessageOf(body: unknown): string | null {
  const message = (body as { error?: { message?: unknown } } | null)?.error?.message;
  return typeof message === 'string' ? message : null;
}

export function geminiKeyRejected(): PipelineStageError {
  return new PipelineStageError({
    code: 'GEMINI_KEY_INVALID',
    stage: null,
    resource: 'key',
    expected: 'a key Google AI Studio accepts',
    hint: 'Google rechazó la clave; cargá una nueva en Configuración › Gemini',
  });
}

function generationFailed(resource: string, hint: string, cause?: unknown): PipelineStageError {
  return new PipelineStageError({ code: 'GEMINI_GENERATION_FAILED', stage: null, resource, hint, cause });
}

export async function verifyGeminiKey(fetchRemote: FetchRemotePort, key: string): Promise<void> {
  let response: FetchRemoteResponse;
  try {
    response = await geminiFetch(fetchRemote, '/models?pageSize=1', key, { method: 'GET', timeoutMs: GEMINI_VERIFY_TIMEOUT_MS });
  } catch (cause) {
    throw generationFailed('key', 'no se pudo contactar a Google para validar la clave; revisá la conexión', cause);
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw geminiKeyRejected();
  }
  if (response.status < 200 || response.status >= 300) {
    throw generationFailed('key', errorMessageOf(await readJson(response)) ?? `Google respondió ${response.status} al validar la clave`);
  }
}

function base64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('base64');
}

export function buildImageInteraction(request: GeminiImageRequest): unknown {
  return {
    model: request.model,
    input: [
      { type: 'text', text: request.prompt },
      ...request.references.map((reference) => ({ type: 'image', mime_type: reference.mimeType, data: base64(reference.data) })),
    ],
    response_format: { type: 'image', mime_type: 'image/png', aspect_ratio: request.aspectRatio, image_size: request.size },
  };
}

interface OutputContent {
  readonly type?: unknown;
  readonly data?: unknown;
  readonly mime_type?: unknown;
  readonly uri?: unknown;
}

export function findModelOutput(body: unknown, kind: 'image' | 'video'): OutputContent | null {
  const steps = (body as { steps?: unknown } | null)?.steps;
  if (!Array.isArray(steps)) {
    return null;
  }
  for (const step of steps as { type?: unknown; content?: unknown }[]) {
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      const match = (step.content as OutputContent[]).find((content) => content.type === kind);
      if (match !== undefined) {
        return match;
      }
    }
  }
  return null;
}

export function interactionIdOf(body: unknown): string | null {
  const id = (body as { id?: unknown } | null)?.id;
  return typeof id === 'string' ? id : null;
}

export async function postInteraction(fetchRemote: FetchRemotePort, key: string, payload: unknown, timeoutMs: number): Promise<unknown> {
  let response: FetchRemoteResponse;
  try {
    response = await geminiFetch(fetchRemote, '/interactions', key, { method: 'POST', timeoutMs, json: payload });
  } catch (cause) {
    throw generationFailed('interaction', 'Gemini no respondió a tiempo; probá de nuevo', cause);
  }
  const body = await readJson(response);
  if (response.status === 401 || response.status === 403) {
    throw geminiKeyRejected();
  }
  if (response.status < 200 || response.status >= 300) {
    throw generationFailed('interaction', errorMessageOf(body) ?? `Gemini respondió ${response.status}`);
  }
  return body;
}

export async function generateGeminiImageViaApi(fetchRemote: FetchRemotePort, key: string, request: GeminiImageRequest): Promise<GeminiGeneratedImage> {
  const body = await postInteraction(fetchRemote, key, buildImageInteraction(request), GEMINI_IMAGE_TIMEOUT_MS);
  const image = findModelOutput(body, 'image');
  if (image === null || typeof image.data !== 'string') {
    throw generationFailed('image', 'Gemini respondió sin imagen; probá reformular el pedido');
  }
  return {
    mimeType: typeof image.mime_type === 'string' ? image.mime_type : 'image/png',
    data: new Uint8Array(Buffer.from(image.data, 'base64')),
    interactionId: interactionIdOf(body),
  };
}

export interface GeminiVideoRequest {
  readonly model: string;
  readonly prompt: string;
  readonly references: readonly GeminiReferenceImage[];
  readonly aspectRatio: '9:16' | '16:9';
  readonly resolution: '360p' | '720p' | '1080p';
  readonly seconds: number;
}

export interface GeminiGeneratedVideo {
  readonly mimeType: string;
  readonly data: Uint8Array;
  readonly interactionId: string | null;
}

export function buildVideoInteraction(request: GeminiVideoRequest): unknown {
  return {
    model: request.model,
    input: [
      { type: 'text', text: request.prompt },
      ...request.references.map((reference) => ({ type: 'image', mime_type: reference.mimeType, data: base64(reference.data) })),
    ],
    response_format: { type: 'video', aspect_ratio: request.aspectRatio, resolution: request.resolution, duration: `${request.seconds}s` },
  };
}

export async function generateGeminiVideoViaApi(fetchRemote: FetchRemotePort, key: string, request: GeminiVideoRequest): Promise<GeminiGeneratedVideo> {
  const body = await postInteraction(fetchRemote, key, buildVideoInteraction(request), GEMINI_VIDEO_TIMEOUT_MS);
  const video = findModelOutput(body, 'video');
  if (video === null || typeof video.data !== 'string') {
    throw generationFailed('video', 'Gemini respondió sin video; probá reformular la toma');
  }
  return {
    mimeType: typeof video.mime_type === 'string' ? video.mime_type : 'video/mp4',
    data: new Uint8Array(Buffer.from(video.data, 'base64')),
    interactionId: interactionIdOf(body),
  };
}
