import type { SocialNetwork } from '../../api/social-types';
import type { TranslationKey } from '../../i18n/messages-en';

export const NETWORK_LABEL_KEY = {
  instagram: 'planner.network.instagram',
  facebook: 'planner.network.facebook',
  linkedin: 'planner.network.linkedin',
  whatsapp: 'planner.network.whatsapp',
  'google-business': 'planner.network.google-business',
  youtube: 'planner.network.youtube',
} as const satisfies Record<SocialNetwork, TranslationKey>;
