import type { SocialBriefCast, SocialBriefFormat, SocialBriefStatus } from '../../api/social-types';
import type { TranslationKey } from '../../i18n/messages-en';

export type BadgeTone = 'neutral' | 'teal' | 'green' | 'orange' | 'purple' | 'red';

export const BRIEF_STATUS_KEY = {
  idea: 'brief.status.idea',
  'script-ready': 'brief.status.script-ready',
  'in-production': 'brief.status.in-production',
  approved: 'brief.status.approved',
  scheduled: 'brief.status.scheduled',
  published: 'brief.status.published',
} as const satisfies Record<SocialBriefStatus, TranslationKey>;

export const BRIEF_STATUS_TONE: Readonly<Record<SocialBriefStatus, BadgeTone>> = {
  idea: 'neutral',
  'script-ready': 'purple',
  'in-production': 'orange',
  approved: 'teal',
  scheduled: 'teal',
  published: 'green',
};

export const BRIEF_CAST_KEY = {
  terminado: 'brief.cast.terminado',
  finalista: 'brief.cast.finalista',
  'prueba-de-concepto': 'brief.cast.prueba-de-concepto',
  descartado: 'brief.cast.descartado',
} as const satisfies Record<SocialBriefCast, TranslationKey>;

export const BRIEF_CAST_TONE: Readonly<Record<SocialBriefCast, BadgeTone>> = {
  terminado: 'green',
  finalista: 'teal',
  'prueba-de-concepto': 'teal',
  descartado: 'red',
};

export const BRIEF_FORMAT_KEY = {
  reel: 'brief.format.reel',
  video: 'brief.format.video',
  carousel: 'brief.format.carousel',
  post: 'brief.format.post',
  story: 'brief.format.story',
  short: 'brief.format.short',
} as const satisfies Record<SocialBriefFormat, TranslationKey>;
