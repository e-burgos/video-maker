import { RenderApiError } from './render-api-error';

export type GeminiImageEngine = 'api' | 'subscription';

export type GeminiModelOption = { id: string; label: string; description: string; usdPerSecond?: Record<string, number> };

export type GenerativeShotRequest = { prompt: string; aspectRatio: '9:16' | '16:9'; resolution: '360p' | '720p' | '1080p'; seconds: number; approvedUsd: number };

export type GenerativeShotResult = { file: string; costUsd: number; spentTodayUsd: number };

export function estimateShotUsd(model: GeminiModelOption | undefined, resolution: string, seconds: number): number | null {
  const perSecond = model?.usdPerSecond?.[resolution];
  return perSecond === undefined || perSecond <= 0 ? null : perSecond * seconds;
}

function prices(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) {
    return null;
  }
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, number] => typeof entry[1] === 'number'));
}

export type GeminiQuota = { group: string; window: string; remaining: string; resetsAt: string | null };

export type GeminiSettings = {
  imageEngine: GeminiImageEngine;
  imageModel: string;
  videoModel: string;
  dailyBudgetUsd: number;
  agyPath: string;
  keyConfigured: boolean;
  keyHint: string | null;
  spentTodayUsd: number;
  subscription: { cliPath: string; installed: boolean; version: string | null; signedIn: boolean; quota: GeminiQuota[] };
  imageModels: GeminiModelOption[];
  videoModels: GeminiModelOption[];
};

export type GeminiSettingsPatch = Partial<Pick<GeminiSettings, 'imageEngine' | 'imageModel' | 'videoModel' | 'dailyBudgetUsd' | 'agyPath'>>;

type JsonObject = Record<string, unknown>;

function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalid(what: string): RenderApiError {
  return new RenderApiError('INVALID_RESPONSE', `Invalid Gemini settings: ${what}`, 200, null);
}

function str(value: unknown, what: string): string {
  if (typeof value !== 'string') {
    throw invalid(what);
  }
  return value;
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function models(value: unknown): GeminiModelOption[] {
  return Array.isArray(value)
    ? value.filter(isRecord).map((model) => {
        const usdPerSecond = prices(model['usdPerSecond']);
        return {
          id: str(model['id'], 'model id'),
          label: str(model['label'], 'model label'),
          description: strOrNull(model['description']) ?? '',
          ...(usdPerSecond === null ? {} : { usdPerSecond }),
        };
      })
    : [];
}

function quota(value: unknown): GeminiQuota[] {
  return Array.isArray(value)
    ? value.filter(isRecord).map((row) => ({ group: str(row['group'], 'quota group'), window: str(row['window'], 'quota window'), remaining: str(row['remaining'], 'quota remaining'), resetsAt: strOrNull(row['resetsAt']) }))
    : [];
}

export function parseGeminiSettings(value: unknown): GeminiSettings {
  if (!isRecord(value) || !isRecord(value['subscription'])) {
    throw invalid('body');
  }
  const subscription = value['subscription'];
  return {
    imageEngine: value['imageEngine'] === 'subscription' ? 'subscription' : 'api',
    imageModel: str(value['imageModel'], 'imageModel'),
    videoModel: str(value['videoModel'], 'videoModel'),
    dailyBudgetUsd: typeof value['dailyBudgetUsd'] === 'number' ? value['dailyBudgetUsd'] : 0,
    agyPath: str(value['agyPath'], 'agyPath'),
    keyConfigured: value['keyConfigured'] === true,
    keyHint: strOrNull(value['keyHint']),
    spentTodayUsd: typeof value['spentTodayUsd'] === 'number' ? value['spentTodayUsd'] : 0,
    subscription: {
      cliPath: str(subscription['cliPath'], 'cliPath'),
      installed: subscription['installed'] === true,
      version: strOrNull(subscription['version']),
      signedIn: subscription['signedIn'] === true,
      quota: quota(subscription['quota']),
    },
    imageModels: models(value['imageModels']),
    videoModels: models(value['videoModels']),
  };
}
