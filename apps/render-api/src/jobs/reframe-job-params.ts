import { OUTPUT_PRESETS } from '@video-maker/timeline-core';
import type { OutputPreset } from '@video-maker/timeline-core';

import { PipelineStageError } from '../errors/pipeline-stage-error';
import { isPortableFileName } from '../store/asset-path';
import { REFRAME_MODES } from './render-job';
import type { ReframeMode } from './render-job';

export interface ReframeJobInput {
  readonly file: string;
  readonly preset: OutputPreset;
  readonly mode: ReframeMode;
  readonly output: string;
}

const OUT_PREFIX = 'out/';
const VIDEO_EXTENSION = '.mp4';

function invalid(resource: string, expected: string): PipelineStageError {
  return new PipelineStageError({ code: 'INVALID_INPUT', stage: null, resource, expected });
}

function parseSourceFile(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith(OUT_PREFIX) || !value.endsWith(VIDEO_EXTENSION)) {
    throw invalid('file', `a rendered video directly under ${OUT_PREFIX}`);
  }
  if (!isPortableFileName(value.slice(OUT_PREFIX.length))) {
    throw invalid('file', `a rendered video directly under ${OUT_PREFIX}`);
  }
  return value;
}

function parsePreset(value: unknown): OutputPreset {
  if (typeof value !== 'string' || !(OUTPUT_PRESETS as readonly string[]).includes(value)) {
    throw invalid('preset', `one of ${OUTPUT_PRESETS.join(', ')}`);
  }
  return value as OutputPreset;
}

function parseMode(value: unknown): ReframeMode {
  if (value === undefined) {
    return 'fit-blur';
  }
  if (typeof value !== 'string' || !(REFRAME_MODES as readonly string[]).includes(value)) {
    throw invalid('mode', `one of ${REFRAME_MODES.join(', ')}`);
  }
  return value as ReframeMode;
}

const VERSION_FILE = new RegExp(`-(${OUTPUT_PRESETS.join('|')})\\.mp4$`, 'u');

export function versionPresetOfFile(name: string): OutputPreset | null {
  const match = VERSION_FILE.exec(name);
  return match === null ? null : (match[1] as OutputPreset);
}

export function reframeOutputName(file: string, preset: OutputPreset): string {
  const base = file.slice(OUT_PREFIX.length, -VIDEO_EXTENSION.length);
  return `${base}-${preset}${VIDEO_EXTENSION}`;
}

export function parseReframeJobInput(body: Readonly<Record<string, unknown>>): ReframeJobInput {
  const file = parseSourceFile(body.file);
  const preset = parsePreset(body.preset);
  return { file, preset, mode: parseMode(body.mode), output: reframeOutputName(file, preset) };
}
