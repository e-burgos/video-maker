import { join } from 'node:path/posix';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import type { SocialFormat } from './social-formats';
import type { SocialPieceContent } from './social-piece-content';
import { SOCIAL_IMAGES_DIRECTORY } from './social-images';
import { overflowingSlides, slidesDocument } from './social-slide-html';
import type { SocialBrandStyle } from './social-slide-html';

export const SOCIAL_MEDIA_DIRECTORY = 'social';
const BEST_JPEG_QUALITY = 2;
const WORST_JPEG_QUALITY = 14;
const DOCUMENT_FILE_NAME = 'documento.pdf';

export interface SocialRenderRequest {
  readonly mediaRoot: string;
  readonly pieceId: string;
  readonly contentHash: string;
  readonly format: SocialFormat;
  readonly content: SocialPieceContent;
  readonly style: SocialBrandStyle;
}

export function socialPieceDirectory(store: StoreConfig, pieceId: string): string {
  return join(store.mediaRoot, SOCIAL_MEDIA_DIRECTORY, pieceId);
}

function imagesRootOf(request: SocialRenderRequest): string {
  return join(request.mediaRoot, SOCIAL_IMAGES_DIRECTORY);
}

function slideName(index: number, extension: string): string {
  return `lamina-${String(index + 1).padStart(2, '0')}.${extension}`;
}

async function encodeWithinLimit(deps: RenderApiDependencies, pngPath: string, outPath: string, maxBytes: number | null): Promise<void> {
  for (let quality = BEST_JPEG_QUALITY; quality <= WORST_JPEG_QUALITY; quality += 2) {
    await deps.encodeJpeg({ pngPath, outPath, quality });
    const size = (await deps.storage.stat(outPath))?.sizeBytes ?? 0;
    if (maxBytes === null || size <= maxBytes) {
      return;
    }
  }
  throw new PipelineStageError({
    code: 'SOCIAL_RENDER_FAILED',
    stage: null,
    resource: outPath,
    expected: `a JPG of at most ${String(maxBytes)} bytes`,
    hint: 'Simplify the slide (fewer gradients or photos) so it compresses under the limit.',
  });
}

async function renderSlide(deps: RenderApiDependencies, request: SocialRenderRequest, directory: string, index: number): Promise<string> {
  const { format, content, style } = request;
  const slide = content.slides[index];
  if (slide === undefined) {
    throw new PipelineStageError({ code: 'SOCIAL_RENDER_FAILED', stage: null, resource: String(index) });
  }
  const htmlPath = join(directory, slideName(index, 'html'));
  await deps.storage.writeTextFile(htmlPath, slidesDocument([slide], style, format, { firstIndex: index, total: content.slides.length, imagesRoot: imagesRootOf(request) }));
  const dom = await deps.captureHtml({ htmlPath, outPath: null, widthPx: format.widthPx, heightPx: format.heightPx, mode: 'dom' });
  if (overflowingSlides(dom).length > 0) {
    throw new PipelineStageError({
      code: 'SOCIAL_PIECE_INVALID',
      stage: null,
      resource: `slide ${String(index + 1)}`,
      hint: `The text of slide ${String(index + 1)} does not fit in ${format.widthPx}×${format.heightPx} even at 72% size; shorten it or split it.`,
    });
  }
  const pngPath = join(directory, slideName(index, 'png'));
  await deps.captureHtml({ htmlPath, outPath: pngPath, widthPx: format.widthPx, heightPx: format.heightPx, mode: 'screenshot' });
  if (format.output === 'pdf') {
    return pngPath;
  }
  const jpgPath = join(directory, slideName(index, 'jpg'));
  await encodeWithinLimit(deps, pngPath, jpgPath, format.maxFileBytes);
  await deps.storage.removeFile(pngPath);
  return jpgPath;
}

async function renderDocument(deps: RenderApiDependencies, request: SocialRenderRequest, directory: string): Promise<string> {
  const { format, content, style } = request;
  const htmlPath = join(directory, 'documento.html');
  await deps.storage.writeTextFile(htmlPath, slidesDocument(content.slides, style, format, { imagesRoot: imagesRootOf(request) }));
  const pdfPath = join(directory, DOCUMENT_FILE_NAME);
  await deps.captureHtml({ htmlPath, outPath: pdfPath, widthPx: format.widthPx, heightPx: format.heightPx, mode: 'pdf' });
  return pdfPath;
}

export async function renderSocialPiece(deps: RenderApiDependencies, store: StoreConfig, request: SocialRenderRequest): Promise<readonly string[]> {
  const root = socialPieceDirectory(store, request.pieceId);
  await deps.storage.removeDirectory(root);
  const directory = join(root, request.contentHash.slice(0, 12));
  await deps.storage.ensureDirectory(directory);
  const slides: string[] = [];
  for (let index = 0; index < request.content.slides.length; index += 1) {
    slides.push(await renderSlide(deps, request, directory, index));
  }
  const files = request.format.output === 'pdf' ? [await renderDocument(deps, request, directory), ...slides] : slides;
  return files.map((path) => path.slice(store.mediaRoot.length + 1));
}
