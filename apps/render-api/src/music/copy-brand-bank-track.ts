import { toAbsolutePath } from '@video-maker/auto-montage';
import type { MediaProject } from '@video-maker/auto-montage';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { resolveUniqueFileName } from '../media-search/download-shared';
import { brandBankFileName } from './brand-music-bank';
import type { FreeMusicResult } from './brand-music-bank';

export async function copyBrandBankTrack(
  deps: RenderApiDependencies,
  project: MediaProject,
  result: FreeMusicResult,
): Promise<{ readonly relativePath: string; readonly absolutePath: string }> {
  if (result.localPath === undefined || (await deps.storage.stat(result.localPath))?.kind !== 'file') {
    throw new PipelineStageError({ code: 'MUSIC_RESULT_UNKNOWN', stage: null, resource: result.resultId, expected: 'a brand music track that is still on disk' });
  }
  const audioDirectory = toAbsolutePath(project, 'raw/audio');
  await deps.storage.ensureDirectory(audioDirectory);
  const fileName = await resolveUniqueFileName(deps.storage, audioDirectory, brandBankFileName(result));
  const relativePath = `raw/audio/${fileName}`;
  const absolutePath = toAbsolutePath(project, relativePath);
  await deps.storage.copyFile(result.localPath, absolutePath);
  return { relativePath, absolutePath };
}
