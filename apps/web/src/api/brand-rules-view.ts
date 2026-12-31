import type { BrandSocial } from './brand-types';

const LONG_RULES_THRESHOLD = 6;

export function hasBrandRules(social: BrandSocial | undefined): social is BrandSocial {
  if (social === undefined) {
    return false;
  }
  return (
    social.slogan !== undefined ||
    social.whatsapp !== undefined ||
    social.website !== undefined ||
    social.weeklyTargets.length > 0 ||
    detailCount(social) > 0 ||
    social.crossPost.length > 0 ||
    social.reels.maxSeconds !== undefined ||
    social.reels.voice !== undefined ||
    social.reels.visuals !== undefined
  );
}

export function detailCount(social: BrandSocial): number {
  return social.rules.never.length + social.rules.noPromise.length + social.rules.notes.length + social.reels.structure.length;
}

export function hasLongRules(social: BrandSocial): boolean {
  return detailCount(social) > LONG_RULES_THRESHOLD;
}
