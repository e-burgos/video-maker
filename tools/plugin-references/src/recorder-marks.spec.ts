import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { beforeAll, describe, expect, it } from 'vitest';

const RECORDER = join(
  __dirname,
  '..',
  '..',
  '..',
  'plugins/video-maker/skills/video-maker-screen-capture/scripts/record.mjs',
);

interface Recorder {
  readonly mmss: (seconds: number) => string;
}

describe('recorder script marks', () => {
  let recorder: Recorder;

  beforeAll(async () => {
    recorder = (await import(pathToFileURL(RECORDER).href)) as Recorder;
  });

  it.each([
    [1.5, '0:02'],
    [36.9, '0:37'],
    [48.1, '0:49'],
    [59.2, '1:00'],
    [119.4, '2:00'],
  ])('never starts a line before its scene at %s s', (seconds, mark) => {
    expect(recorder.mmss(seconds)).toBe(mark);
  });

  it.each([
    [0, '0:00'],
    [12, '0:12'],
    [60, '1:00'],
  ])('keeps a whole second as it is at %s s', (seconds, mark) => {
    expect(recorder.mmss(seconds)).toBe(mark);
  });
});
