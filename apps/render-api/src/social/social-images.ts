import { extname, join } from 'node:path/posix';
import type { Readable } from 'node:stream';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import type { SocialPieceContent } from './social-piece-content';

export const SOCIAL_IMAGES_DIRECTORY = 'social-images';
export const SOCIAL_IMAGE_SOURCE_PATTERN = /^[a-z0-9-]+\.(png|jpe?g|webp)$/u;
export const MAX_SOCIAL_IMAGE_BYTES = 25 * 1024 * 1024;
const UPLOADS_DIRECTORY = '.uploads';

export interface SocialImageUpload {
  readonly name: string;
  readonly contentLength: number;
  readonly body: Readable;
}

export function socialImagePath(store: StoreConfig, source: string): string {
  return join(store.mediaRoot, SOCIAL_IMAGES_DIRECTORY, source);
}

function imageExtension(name: string): string {
  const extension = extname(name).toLowerCase().replace('.', '');
  if (!SOCIAL_IMAGE_SOURCE_PATTERN.test(`image.${extension}`)) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_INVALID', stage: null, resource: name, expected: 'a .png, .jpg, .jpeg or .webp image' });
  }
  return extension === 'jpeg' ? 'jpg' : extension;
}

export async function saveSocialImage(deps: RenderApiDependencies, store: StoreConfig, upload: SocialImageUpload): Promise<{ readonly source: string }> {
  const extension = imageExtension(upload.name);
  if (upload.contentLength === 0) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_INVALID', stage: null, resource: upload.name, expected: 'a non-empty image file' });
  }
  if (upload.contentLength > MAX_SOCIAL_IMAGE_BYTES) {
    throw new PipelineStageError({ code: 'ASSET_TOO_LARGE', stage: null, resource: upload.name, expected: `at most ${MAX_SOCIAL_IMAGE_BYTES} bytes` });
  }
  const directory = join(store.mediaRoot, SOCIAL_IMAGES_DIRECTORY);
  const uploads = join(directory, UPLOADS_DIRECTORY);
  await deps.storage.ensureDirectory(uploads);
  const outcome = await deps.storage.writeTemporary({ directory: uploads, source: upload.body, expectedBytes: upload.contentLength, limitBytes: MAX_SOCIAL_IMAGE_BYTES });
  if (outcome.kind === 'limit-exceeded') {
    throw new PipelineStageError({ code: 'ASSET_TOO_LARGE', stage: null, resource: upload.name, expected: `at most ${outcome.limitBytes} bytes` });
  }
  if (outcome.kind === 'aborted') {
    throw new PipelineStageError({ code: 'ASSET_UPLOAD_ABORTED', stage: null, resource: upload.name });
  }
  const source = `${deps.randomId().toLowerCase()}.${extension}`;
  await deps.storage.promoteTemporary(outcome.temporaryPath, socialImagePath(store, source));
  return { source };
}

export async function assertSocialImagesExist(deps: RenderApiDependencies, store: StoreConfig, content: SocialPieceContent): Promise<void> {
  for (const [index, slide] of content.slides.entries()) {
    if (slide.kind === 'image' && (await deps.storage.stat(socialImagePath(store, slide.source))) === null) {
      throw new PipelineStageError({
        code: 'SOCIAL_PIECE_INVALID',
        stage: null,
        resource: `slide ${String(index + 1)}`,
        hint: `Image ${slide.source} was not uploaded; upload it first and use the returned source.`,
      });
    }
  }
}
