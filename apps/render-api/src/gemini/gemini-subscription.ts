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
  const version = await runner.run(cliPath, ['--version'], { timeoutMs: AGY_PROBE_TIMEOUT_MS }).catch(() => null);
  const usage = await runner.run(cliPath, ['usage'], { timeoutMs: AGY_PROBE_TIMEOUT_MS }).catch(() => null);
  const quota = usage !== null && usage.exitCode === 0 ? parseAgyUsage(usage.stdout) : [];
  return {
    cliPath,
    installed: version !== null && version.exitCode === 0,
    version: version?.stdout.trim().split('\n')[0] ?? null,
    signedIn: quota.length > 0,
    quota,
  };
}
