import type { BrandManifest } from '@video-maker/motion-graphics';
import type { SocialNetwork } from '@video-maker/local-store';

type ManifestSocial = NonNullable<BrandManifest['social']>;

export interface BrandCrossPost {
  readonly from: SocialNetwork;
  readonly to: SocialNetwork;
}

export interface BrandWeeklyTarget {
  readonly network: SocialNetwork;
  readonly count: number;
  readonly videos: number | null;
  readonly formats: readonly string[];
}

export interface BrandSocial {
  readonly closingOffer: string | null;
  readonly closingContact: string | null;
  readonly planLabel: string | null;
  readonly slogan: string | null;
  readonly whatsapp: { readonly number: string; readonly link: string } | null;
  readonly website: string | null;
  readonly publishFrom: string | null;
  readonly crossPost: readonly BrandCrossPost[];
  readonly weeklyTargets: readonly BrandWeeklyTarget[];
  readonly rules: {
    readonly never: readonly string[];
    readonly noPromise: readonly string[];
    readonly notes: readonly string[];
  };
  readonly reels: {
    readonly maxSeconds: number | null;
    readonly structure: readonly string[];
    readonly voice: string | null;
    readonly visuals: string | null;
  };
  readonly utm: { readonly medium: string; readonly campaign: string | null; readonly content: string | null } | null;
}

export const EMPTY_BRAND_SOCIAL: BrandSocial = normalizeBrandSocial(undefined);

function normalizeRules(rules: ManifestSocial['rules']): BrandSocial['rules'] {
  return { never: rules?.never ?? [], noPromise: rules?.noPromise ?? [], notes: rules?.notes ?? [] };
}

function normalizeReels(reels: ManifestSocial['reels']): BrandSocial['reels'] {
  return {
    maxSeconds: reels?.maxSeconds ?? null,
    structure: reels?.structure ?? [],
    voice: reels?.voice ?? null,
    visuals: reels?.visuals ?? null,
  };
}

function normalizeUtm(utm: ManifestSocial['utm']): BrandSocial['utm'] {
  return utm === undefined ? null : { medium: utm.medium, campaign: utm.campaign ?? null, content: utm.content ?? null };
}

export function normalizeBrandSocial(social: BrandManifest['social']): BrandSocial {
  return {
    closingOffer: social?.closingOffer ?? null,
    closingContact: social?.closingContact ?? null,
    planLabel: social?.planLabel ?? null,
    slogan: social?.slogan ?? null,
    whatsapp: social?.whatsapp ?? null,
    website: social?.website ?? null,
    publishFrom: social?.publishFrom ?? null,
    crossPost: social?.crossPost ?? [],
    weeklyTargets: (social?.weeklyTargets ?? []).map((target) => ({ network: target.network, count: target.count, videos: target.videos ?? null, formats: target.formats ?? [] })),
    rules: normalizeRules(social?.rules),
    reels: normalizeReels(social?.reels),
    utm: normalizeUtm(social?.utm),
  };
}
