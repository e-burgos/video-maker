import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { GEMINI_IMAGE_MODELS, GEMINI_VIDEO_MODELS, findGeminiImageModel, findGeminiVideoModel } from '../../gemini/gemini-catalog';
import { verifyGeminiKey } from '../../gemini/gemini-api';
import { GEMINI_IMAGE_ENGINES, GEMINI_SECRET_NAME, readGeminiConfig, readGeminiSpendToday, writeGeminiConfig } from '../../gemini/gemini-settings';
import type { GeminiConfig, GeminiImageEngine } from '../../gemini/gemini-settings';
import { cachedGeminiSubscription } from '../../gemini/gemini-subscription';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { readJsonObjectBody } from '../read-json-object-body';

const MAX_DAILY_BUDGET_USD = 500;

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function invalidInput(resource: string, expected: string): PipelineStageError {
  return new PipelineStageError({ code: 'INVALID_INPUT', stage: null, resource, expected });
}

function keyHintOf(key: string): string {
  return `…${key.slice(-4)}`;
}

async function buildGeminiSettingsBody(deps: RenderApiDependencies): Promise<unknown> {
  const config = readGeminiConfig(deps);
  const storedKey = await deps.secretStore.get(GEMINI_SECRET_NAME);
  return {
    ...config,
    keyConfigured: storedKey !== null,
    keyHint: storedKey === null ? null : keyHintOf(storedKey),
    spentTodayUsd: readGeminiSpendToday(deps),
    subscription: await cachedGeminiSubscription(deps, config.agyPath),
    imageModels: GEMINI_IMAGE_MODELS,
    videoModels: GEMINI_VIDEO_MODELS,
  };
}

export async function handleGetGeminiSettings(deps: RenderApiDependencies): Promise<HttpResponse> {
  return jsonResponse(200, await buildGeminiSettingsBody(deps));
}

function pickEngine(value: unknown, fallback: GeminiImageEngine): GeminiImageEngine {
  if (value === undefined) {
    return fallback;
  }
  if (!GEMINI_IMAGE_ENGINES.includes(value as GeminiImageEngine)) {
    throw invalidInput('imageEngine', 'api or subscription');
  }
  return value as GeminiImageEngine;
}

function pickModel(value: unknown, fallback: string, resource: string, exists: (id: string) => boolean): string {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== 'string' || !exists(value)) {
    throw invalidInput(resource, 'a model from the Gemini catalog');
  }
  return value;
}

function pickBudget(value: unknown, fallback: number): number {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > MAX_DAILY_BUDGET_USD) {
    throw invalidInput('dailyBudgetUsd', `a number of dollars between 0 and ${MAX_DAILY_BUDGET_USD}`);
  }
  return value;
}

function pickPath(value: unknown, fallback: string): string {
  if (value === undefined) {
    return fallback;
  }
  if (typeof value !== 'string' || !value.startsWith('/')) {
    throw invalidInput('agyPath', 'an absolute path to the agy console');
  }
  return value;
}

export async function handlePutGeminiSettings(deps: RenderApiDependencies, request: HttpRequestLine): Promise<HttpResponse> {
  const body = await readJsonObjectBody(request);
  const current = readGeminiConfig(deps);
  const next: GeminiConfig = {
    imageEngine: pickEngine(body.imageEngine, current.imageEngine),
    imageModel: pickModel(body.imageModel, current.imageModel, 'imageModel', (id) => findGeminiImageModel(id) !== null),
    videoModel: pickModel(body.videoModel, current.videoModel, 'videoModel', (id) => findGeminiVideoModel(id) !== null),
    dailyBudgetUsd: pickBudget(body.dailyBudgetUsd, current.dailyBudgetUsd),
    agyPath: pickPath(body.agyPath, current.agyPath),
  };
  writeGeminiConfig(deps, next);
  return jsonResponse(200, await buildGeminiSettingsBody(deps));
}

export async function handlePutGeminiKey(deps: RenderApiDependencies, request: HttpRequestLine): Promise<HttpResponse> {
  const raw = (await readJsonObjectBody(request)).key;
  if (typeof raw !== 'string' || raw.trim() === '') {
    throw invalidInput('key', 'a non-empty Gemini API key');
  }
  const key = raw.trim();
  await verifyGeminiKey(deps.fetchRemote, key);
  await deps.secretStore.set(GEMINI_SECRET_NAME, key);
  return jsonResponse(200, { keyConfigured: true, keyHint: keyHintOf(key) });
}

export async function handleDeleteGeminiKey(deps: RenderApiDependencies): Promise<HttpResponse> {
  await deps.secretStore.delete(GEMINI_SECRET_NAME);
  return jsonResponse(200, { keyConfigured: false, keyHint: null });
}
