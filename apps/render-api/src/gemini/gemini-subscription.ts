import { access, constants } from 'node:fs/promises';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';

const AGY_PROBE_TIMEOUT_MS = 20_000;

export interface GeminiSubscriptionQuota {
  readonly group: string;
  readonly window: string;
  readonly remaining: string;
  readonly resetsAt: string | null;
}

export interface GeminiSubscriptionStatus {
  readonly cliPath: string;
  readonly installed: boolean;
  readonly version: string | null;
  readonly signedIn: boolean;
  readonly quota: readonly GeminiSubscriptionQuota[];
}

async function isExecutable(path: string): Promise<boolean> {
  try {
    await access(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function parseAgyUsage(stdout: string): GeminiSubscriptionQuota[] {
  return stdout
    .split('\n')
    .map((line) => line.split('\t').map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 3 && cells[2]?.endsWith('%') === true)
    .map(([group = '', window = '', remaining = '', resetsAt = '']) => ({
      group,
      window: window.replace(/ Remaining$/u, ''),
      remaining,
      resetsAt: resetsAt === '' ? null : resetsAt,
    }));
}

export async function probeGeminiSubscription(deps: RenderApiDependencies, cliPath: string): Promise<GeminiSubscriptionStatus> {
  const offline: GeminiSubscriptionStatus = { cliPath, installed: false, version: null, signedIn: false, quota: [] };
  if (!(await isExecutable(cliPath))) {
    return offline;
  }
  const runner = await deps.createCommandRunner();
  const [version, usage] = await Promise.all([
    runner.run(cliPath, ['--version'], { timeoutMs: AGY_PROBE_TIMEOUT_MS }).catch(() => null),
    runner.run(cliPath, ['usage'], { timeoutMs: AGY_PROBE_TIMEOUT_MS }).catch(() => null),
  ]);
  const quota = usage !== null && usage.exitCode === 0 ? parseAgyUsage(usage.stdout) : [];
  return {
    cliPath,
    installed: version !== null && version.exitCode === 0,
    version: version?.stdout.trim().split('\n')[0] ?? null,
    signedIn: quota.length > 0,
    quota,
  };
}

const SUBSCRIPTION_FRESH_MS = 60_000;
let cachedSubscription: { readonly at: number; readonly status: GeminiSubscriptionStatus } | null = null;
let refreshingSubscription: Promise<GeminiSubscriptionStatus> | null = null;

function refreshGeminiSubscription(deps: RenderApiDependencies, cliPath: string): Promise<GeminiSubscriptionStatus> {
  refreshingSubscription ??= probeGeminiSubscription(deps, cliPath)
    .then((status) => {
      cachedSubscription = { at: Date.now(), status };
      return status;
    })
    .finally(() => {
      refreshingSubscription = null;
    });
  return refreshingSubscription;
}

export async function cachedGeminiSubscription(deps: RenderApiDependencies, cliPath: string): Promise<GeminiSubscriptionStatus> {
  const cached = cachedSubscription?.status.cliPath === cliPath ? cachedSubscription : null;
  if (cached === null) {
    return refreshGeminiSubscription(deps, cliPath);
  }
  if (Date.now() - cached.at > SUBSCRIPTION_FRESH_MS) {
    void refreshGeminiSubscription(deps, cliPath).catch(() => undefined);
  }
  return cached.status;
}

export interface GeminiChatModel {
  readonly id: string;
  readonly label: string;
  readonly description: string;
}

const MODEL_CACHE_MS = 10 * 60_000;
let cachedModels: { readonly at: number; readonly path: string; readonly models: readonly GeminiChatModel[] } | null = null;

const CHAT_MODEL_DESCRIPTIONS: Readonly<Record<string, string>> = {
  'gemini-4-neon-medium': 'Rápido, para ir y venir con las piezas',
  'gemini-4-neon-high': 'Rápido y prolijo, el recomendado',
  'gemini-4-carbon-high': 'Equilibrado, piensa más cada pieza',
  'gemini-4-hydrogen-high': 'El más potente y lento',
};

export function parseAgyModels(stdout: string): GeminiChatModel[] {
  return stdout
    .split('\n')
    .map((line) => line.split('\t').map((cell) => cell.trim()))
    .filter(([id = '']) => id in CHAT_MODEL_DESCRIPTIONS)
    .map(([id = '', label = '']) => ({ id, label: label === '' ? id : label, description: CHAT_MODEL_DESCRIPTIONS[id] ?? '' }));
}

export async function listGeminiChatModels(deps: RenderApiDependencies, cliPath: string): Promise<readonly GeminiChatModel[]> {
  if (cachedModels !== null && cachedModels.path === cliPath && Date.now() - cachedModels.at < MODEL_CACHE_MS) {
    return cachedModels.models;
  }
  if (!(await isExecutable(cliPath))) {
    return [];
  }
  const runner = await deps.createCommandRunner();
  const result = await runner.run(cliPath, ['models'], { timeoutMs: AGY_PROBE_TIMEOUT_MS }).catch(() => null);
  const models = result !== null && result.exitCode === 0 ? parseAgyModels(result.stdout) : [];
  if (models.length > 0) {
    cachedModels = { at: Date.now(), path: cliPath, models };
  }
  return models;
}
