import type { SocialNetwork } from '@video-maker/local-store';

import { PipelineStageError } from '../errors/pipeline-stage-error';

export type SocialOutput = 'jpg' | 'pdf';

export const SOCIAL_FORMAT_PURPOSES = ['post', 'story', 'profile', 'cover', 'thumbnail'] as const;

export type SocialFormatPurpose = (typeof SOCIAL_FORMAT_PURPOSES)[number];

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
  readonly safeSidePx: number;
  readonly purpose: SocialFormatPurpose;
  readonly captionMaxChars: number;
  readonly maxHashtags: number;
  readonly maxFileBytes: number | null;
  readonly guidance: string;
}

const STORY_SAFE_PX = 250;
const LINKEDIN_IMAGE_MAX_BYTES = 300 * 1024;

type FormatEntry = Omit<SocialFormat, 'safeSidePx' | 'purpose'> & Partial<Pick<SocialFormat, 'safeSidePx' | 'purpose'>>;

const POST_FORMATS: readonly FormatEntry[] = [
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

function single(entry: Pick<SocialFormat, 'id' | 'network' | 'label' | 'widthPx' | 'heightPx' | 'purpose' | 'guidance'> & Partial<SocialFormat>): FormatEntry {
  return {
    minSlides: 1,
    maxSlides: 1,
    output: 'jpg',
    safeTopPx: 0,
    safeBottomPx: 0,
    captionMaxChars: 0,
    maxHashtags: 0,
    maxFileBytes: null,
    ...entry,
  };
}

const IDENTITY_FORMATS: readonly FormatEntry[] = [
  single({ id: 'instagram-profile', network: 'instagram', label: 'Instagram · foto de perfil', widthPx: 1080, heightPx: 1080, purpose: 'profile', safeSidePx: 160, guidance: 'Shown as a circle: keep the logo inside the central circle.' }),
  single({ id: 'instagram-reel-cover', network: 'instagram', label: 'Instagram · portada de reel 9:16', widthPx: 1080, heightPx: 1920, purpose: 'thumbnail', safeTopPx: 285, safeBottomPx: 285, guidance: 'The grid crops it to 4:5 in the middle: the title goes in the central 1080×1350.' }),
  single({ id: 'facebook-profile', network: 'facebook', label: 'Facebook · foto de perfil', widthPx: 1080, heightPx: 1080, purpose: 'profile', safeSidePx: 160, guidance: 'Shown as a circle: keep the logo inside the central circle.' }),
  single({ id: 'facebook-cover', network: 'facebook', label: 'Facebook · portada de página', widthPx: 1640, heightPx: 624, purpose: 'cover', safeSidePx: 180, guidance: 'Phones show only the central 1280 px; the profile photo covers the bottom left on desktop.' }),
  single({ id: 'linkedin-profile', network: 'linkedin', label: 'LinkedIn · logo de página', widthPx: 400, heightPx: 400, purpose: 'profile', guidance: 'Square logo on a solid background.' }),
  single({ id: 'linkedin-cover', network: 'linkedin', label: 'LinkedIn · portada de página', widthPx: 1128, heightPx: 191, purpose: 'cover', safeSidePx: 120, guidance: 'Very thin strip: one short line; the logo covers the bottom left.' }),
  single({ id: 'linkedin-banner', network: 'linkedin', label: 'LinkedIn · banner de perfil personal', widthPx: 1584, heightPx: 396, purpose: 'cover', safeSidePx: 120, guidance: 'The profile photo covers the left third: text goes right of center.' }),
  single({ id: 'whatsapp-status', network: 'whatsapp', label: 'WhatsApp · estado 9:16', widthPx: 1080, heightPx: 1920, purpose: 'story', safeTopPx: STORY_SAFE_PX, safeBottomPx: STORY_SAFE_PX, captionMaxChars: 700, guidance: 'Short text that reads in 5 seconds; the caption shows under the image.' }),
  single({ id: 'whatsapp-profile', network: 'whatsapp', label: 'WhatsApp · foto de perfil', widthPx: 640, heightPx: 640, purpose: 'profile', safeSidePx: 96, guidance: 'Shown as a small circle: logo or isotype only.' }),
  single({ id: 'google-business-post', network: 'google-business', label: 'Google Business · publicación 4:3', widthPx: 1200, heightPx: 900, purpose: 'post', captionMaxChars: 1500, guidance: 'The first 100 characters show in search; add a button (call, more info) when scheduling.' }),
  single({ id: 'google-business-cover', network: 'google-business', label: 'Google Business · portada 16:9', widthPx: 1920, heightPx: 1080, purpose: 'cover', safeSidePx: 240, guidance: 'Google crops it differently on maps and search: keep the subject centered.' }),
  single({ id: 'youtube-thumbnail', network: 'youtube', label: 'YouTube · miniatura 16:9', widthPx: 1280, heightPx: 720, purpose: 'thumbnail', maxFileBytes: 2 * 1024 * 1024, guidance: 'Readable at 160 px wide: 3–5 big words; the duration covers the bottom right.' }),
  single({ id: 'youtube-banner', network: 'youtube', label: 'YouTube · banner del canal', widthPx: 2560, heightPx: 1440, purpose: 'cover', safeTopPx: 509, safeBottomPx: 508, safeSidePx: 507, guidance: 'Every device shows only the central 1546×423: all text goes there.' }),
  single({ id: 'youtube-community', network: 'youtube', label: 'YouTube · publicación de comunidad', widthPx: 1080, heightPx: 1080, purpose: 'post', maxSlides: 5, captionMaxChars: 5000, maxHashtags: 3, guidance: 'Square images, up to 5; ask a question to invite comments.' }),
];

export const SOCIAL_FORMATS: readonly SocialFormat[] = [...POST_FORMATS, ...IDENTITY_FORMATS].map((format) => ({
  safeSidePx: 0,
  purpose: format.id.endsWith('-story') ? 'story' : 'post',
  ...format,
}));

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
