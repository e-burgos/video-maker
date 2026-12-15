import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { CaptureHtmlInput } from './render-api-dependencies';

const VIRTUAL_TIME_BUDGET_MS = 4000;

export interface BrowserCommandResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

export type BrowserCommand = (binary: string, args: readonly string[]) => Promise<BrowserCommandResult>;

function baseArguments(profileDirectory: string, widthPx: number, heightPx: number): string[] {
  return [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--allow-file-access-from-files',
    '--force-device-scale-factor=1',
    `--user-data-dir=${profileDirectory}`,
    `--window-size=${widthPx},${heightPx}`,
    `--virtual-time-budget=${VIRTUAL_TIME_BUDGET_MS}`,
  ];
}

export function captureArguments(input: CaptureHtmlInput, profileDirectory: string): string[] {
  const base = baseArguments(profileDirectory, input.widthPx, input.heightPx);
  const target = `file://${input.htmlPath}`;
  if (input.mode === 'dom') {
    return [...base, '--dump-dom', target];
  }
  if (input.mode === 'pdf') {
    return [...base, '--no-pdf-header-footer', `--print-to-pdf=${input.outPath ?? ''}`, target];
  }
  return [...base, `--screenshot=${input.outPath ?? ''}`, target];
}

export async function captureHtmlWithBrowser(input: CaptureHtmlInput, browser: string, run: BrowserCommand): Promise<string> {
  const workDirectory = await mkdtemp(join(tmpdir(), 'social-capture-'));
  try {
    const result = await run(browser, captureArguments(input, join(workDirectory, 'profile')));
    if (result.exitCode !== 0) {
      throw new Error(`browser exited ${result.exitCode}: ${result.stderr.slice(-300)}`);
    }
    return input.mode === 'dom' ? result.stdout : '';
  } finally {
    await rm(workDirectory, { recursive: true, force: true });
  }
}

export function jpegArguments(pngPath: string, outPath: string, quality: number): string[] {
  return ['-y', '-loglevel', 'error', '-i', pngPath, '-q:v', String(quality), '-frames:v', '1', outPath];
}
