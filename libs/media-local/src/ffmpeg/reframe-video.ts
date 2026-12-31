import { CommandFailedError } from '../errors/command-failed-error';
import type { CommandOptions, CommandRunner } from '../runner/command-runner';

export type ReframeMode = 'fit-blur' | 'crop';

export interface ReframeTarget {
  width: number;
  height: number;
  mode: ReframeMode;
}

export interface ReframeVideoOptions {
  ffmpegPath?: string;
  runOptions?: CommandOptions;
}

const BLUR_RADIUS = 40;

export function reframeFilter({ width, height, mode }: ReframeTarget): string {
  if (mode === 'crop') {
    return `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,format=yuv420p[v]`;
  }
  const background = `[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},boxblur=${BLUR_RADIUS}:2,eq=brightness=-0.08[bg]`;
  const foreground = `[0:v]scale=${width}:${height}:force_original_aspect_ratio=decrease[fg]`;
  const overlay = `[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v]`;
  return `${background};${foreground};${overlay}`;
}

export async function reframeVideo(
  input: string,
  out: string,
  target: ReframeTarget,
  runner: CommandRunner,
  opts?: ReframeVideoOptions,
): Promise<string> {
  const ffmpegPath = opts?.ffmpegPath ?? 'ffmpeg';
  const args = [
    '-hide_banner',
    '-nostats',
    '-y',
    '-i',
    input,
    '-filter_complex',
    reframeFilter(target),
    '-map',
    '[v]',
    '-map',
    '0:a?',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '20',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    out,
  ];

  const result = await runner.run(ffmpegPath, args, opts?.runOptions);
  if (result.exitCode !== 0) {
    throw new CommandFailedError({ command: ffmpegPath, args, exitCode: result.exitCode, stderr: result.stderr });
  }
  return out;
}
