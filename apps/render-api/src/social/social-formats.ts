import type { SocialNetwork } from '@video-maker/local-store';

import { PipelineStageError } from '../errors/pipeline-stage-error';

export type SocialOutput = 'jpg' | 'pdf';

export interface SocialFormat {
  readonly id: string;
  readonly network: SocialNetwork;
  readonly label: string;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly minSlides: number;
  readonly maxSlides: number;
  readonly output: SocialOutput;
  readonly safeTopPx: number;
  readonly safeBottomPx: number;
  readonly captionMaxChars: number;
  readonly maxHashtags: number;
  readonly maxFileBytes: number | null;
  readonly guidance: string;
}

const STORY_SAFE_PX = 250;
const LINKEDIN_IMAGE_MAX_BYTES = 300 * 1024;

export const SOCIAL_FORMATS: readonly SocialFormat[] = [
  {
    id: 'instagram-feed',
    network: 'instagram',
    label: 'Instagram · post 4:5',
    widthPx: 1080,
    heightPx: 1350,
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 2200,
    maxHashtags: 12,
    maxFileBytes: null,
    guidance: 'Hook on the image and in the first caption line; link goes "en la bio".',
  },
  {
    id: 'instagram-carousel',
    network: 'instagram',
    label: 'Instagram · carrusel 4:5',
    widthPx: 1080,
    heightPx: 1350,
    minSlides: 2,
    maxSlides: 10,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 2200,
    maxHashtags: 12,
    maxFileBytes: null,
    guidance: 'Cover slide carries the hook; 6–7 slides read best; last slide is the call to action.',
  },
  {
    id: 'instagram-story',
    network: 'instagram',
    label: 'Instagram · historia 9:16',
    widthPx: 1080,
    heightPx: 1920,
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: STORY_SAFE_PX,
    safeBottomPx: STORY_SAFE_PX,
    captionMaxChars: 0,
    maxHashtags: 0,
    maxFileBytes: null,
    guidance: 'Keep 250 px free at the top and bottom; the link sticker is added when scheduling.',
  },
  {
    id: 'facebook-feed',
    network: 'facebook',
    label: 'Facebook · post 4:5',
    widthPx: 1080,
    heightPx: 1350,
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 5000,
    maxHashtags: 5,
    maxFileBytes: null,
    guidance: 'Facebook accepts links in the text; few hashtags.',
  },
  {
    id: 'facebook-carousel',
    network: 'facebook',
    label: 'Facebook · varias fotos 4:5',
    widthPx: 1080,
    heightPx: 1350,
    minSlides: 2,
    maxSlides: 10,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 5000,
    maxHashtags: 5,
    maxFileBytes: null,
    guidance: 'Published as a multi-photo post; the first image is the cover.',
  },
  {
    id: 'facebook-story',
    network: 'facebook',
    label: 'Facebook · historia 9:16',
    widthPx: 1080,
    heightPx: 1920,
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: STORY_SAFE_PX,
    safeBottomPx: STORY_SAFE_PX,
    captionMaxChars: 0,
    maxHashtags: 0,
    maxFileBytes: null,
    guidance: 'Keep 250 px free at the top and bottom.',
  },
  {
    id: 'linkedin-image',
    network: 'linkedin',
    label: 'LinkedIn · imagen 1:1',
    widthPx: 1200,
    heightPx: 1200,
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 3000,
    maxHashtags: 5,
    maxFileBytes: LINKEDIN_IMAGE_MAX_BYTES,
    guidance: 'JPG of at most 300 KB (heavier files fail silently); the link goes in the first comment.',
  },
  {
    id: 'linkedin-document',
    network: 'linkedin',
    label: 'LinkedIn · carrusel PDF 4:5',
    widthPx: 1080,
    heightPx: 1350,
    minSlides: 2,
    maxSlides: 20,
    output: 'pdf',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 3000,
    maxHashtags: 5,
    maxFileBytes: null,
    guidance: 'Uploaded as a document; 6–8 pages read best; the document needs a title.',
  },
];

export function findSocialFormat(id: string): SocialFormat | null {
  return SOCIAL_FORMATS.find((format) => format.id === id) ?? null;
}

export function requireSocialFormat(id: string): SocialFormat {
  const format = findSocialFormat(id);
  if (format === null) {
    throw new PipelineStageError({
      code: 'SOCIAL_FORMAT_UNKNOWN',
      stage: null,
      resource: id,
      expected: SOCIAL_FORMATS.map((candidate) => candidate.id).join(', '),
    });
  }
  return format;
}
