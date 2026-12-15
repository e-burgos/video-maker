import { homedir } from 'node:os';
import { join } from 'node:path';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { DEFAULT_GEMINI_IMAGE_MODEL, DEFAULT_GEMINI_VIDEO_MODEL, findGeminiImageModel, findGeminiVideoModel } from './gemini-catalog';

export const GEMINI_SECRET_NAME = 'gemini-api-key';
export const GEMINI_SETTINGS_KEY = 'gemini.config';
export const GEMINI_SPEND_KEY = 'gemini.spend';

export const GEMINI_IMAGE_ENGINES = ['api', 'subscription'] as const;
export type GeminiImageEngine = (typeof GEMINI_IMAGE_ENGINES)[number];

export interface GeminiConfig {
  readonly imageEngine: GeminiImageEngine;
  readonly imageModel: string;
  readonly videoModel: string;
  readonly dailyBudgetUsd: number;
  readonly agyPath: string;
}

export interface GeminiSpend {
  readonly date: string;
  readonly usd: number;
}

export const DEFAULT_DAILY_BUDGET_USD = 5;

export function defaultAgyPath(): string {
  return join(homedir(), '.gemini', 'bin', 'agy');
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

export function readGeminiConfig(deps: RenderApiDependencies): GeminiConfig {
  const stored = asRecord(deps.localStore.settings.get(GEMINI_SETTINGS_KEY));
  const imageModel = typeof stored.imageModel === 'string' && findGeminiImageModel(stored.imageModel) !== null ? stored.imageModel : DEFAULT_GEMINI_IMAGE_MODEL;
  const videoModel = typeof stored.videoModel === 'string' && findGeminiVideoModel(stored.videoModel) !== null ? stored.videoModel : DEFAULT_GEMINI_VIDEO_MODEL;
  return {
    imageEngine: stored.imageEngine === 'subscription' ? 'subscription' : 'api',
    imageModel,
    videoModel,
    dailyBudgetUsd: typeof stored.dailyBudgetUsd === 'number' && stored.dailyBudgetUsd >= 0 ? stored.dailyBudgetUsd : DEFAULT_DAILY_BUDGET_USD,
    agyPath: typeof stored.agyPath === 'string' && stored.agyPath.trim() !== '' ? stored.agyPath : defaultAgyPath(),
  };
}

export function writeGeminiConfig(deps: RenderApiDependencies, config: GeminiConfig): void {
  deps.localStore.settings.set(GEMINI_SETTINGS_KEY, config);
}

function today(deps: RenderApiDependencies): string {
  return deps.clock.nowIso().slice(0, 10);
}

export function readGeminiSpendToday(deps: RenderApiDependencies): number {
  const stored = asRecord(deps.localStore.settings.get(GEMINI_SPEND_KEY));
  return stored.date === today(deps) && typeof stored.usd === 'number' ? stored.usd : 0;
}

export function recordGeminiSpend(deps: RenderApiDependencies, usd: number): void {
  const spend: GeminiSpend = { date: today(deps), usd: Math.round((readGeminiSpendToday(deps) + usd) * 10_000) / 10_000 };
  deps.localStore.settings.set(GEMINI_SPEND_KEY, spend);
}
