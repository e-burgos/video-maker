import { joinLines, splitLines, trimmedOrNull } from './social-briefs-view';
import type {
  NewSocialBrief,
  SocialBrief,
  SocialBriefCast,
  SocialBriefFormat,
  SocialBriefPatch,
  SocialBriefStage,
  SocialNetwork,
} from './social-types';

export const BRIEF_NETWORKS = ['instagram', 'facebook', 'linkedin', 'youtube'] as const satisfies readonly SocialNetwork[];

export type BriefDraft = {
  title: string;
  brand: string;
  format: SocialBriefFormat;
  networks: SocialNetwork[];
  audience: string;
  author: string;
  desiredDate: string;
  stage: SocialBriefStage;
  pain: string;
  hook: string;
  scenes: string;
  cta: string;
  caption: string;
  abTitles: string;
  aiRequest: string;
  cast: SocialBriefCast | null;
};

export function emptyBriefDraft(brand: string): BriefDraft {
  return {
    title: '',
    brand,
    format: 'reel',
    networks: ['instagram'],
    audience: '',
    author: '',
    desiredDate: '',
    stage: 'idea',
    pain: '',
    hook: '',
    scenes: '',
    cta: '',
    caption: '',
    abTitles: '',
    aiRequest: '',
    cast: null,
  };
}

export function draftFromBrief(brief: SocialBrief): BriefDraft {
  return {
    title: brief.title,
    brand: brief.brand,
    format: brief.format,
    networks: brief.networks,
    audience: brief.audience ?? '',
    author: brief.author ?? '',
    desiredDate: brief.desiredDate ?? '',
    stage: brief.stage,
    pain: brief.pain ?? '',
    hook: brief.hook ?? '',
    scenes: joinLines(brief.scenes),
    cta: brief.cta ?? '',
    caption: brief.caption ?? '',
    abTitles: joinLines(brief.abTitles),
    aiRequest: brief.aiRequest ?? '',
    cast: brief.cast,
  };
}

export function isDraftComplete(draft: BriefDraft): boolean {
  return draft.title.trim() !== '' && draft.brand !== '' && draft.networks.length > 0;
}

export function toggleBriefNetwork(networks: readonly SocialNetwork[], network: SocialNetwork, checked: boolean): SocialNetwork[] {
  const others = networks.filter((current) => current !== network);
  return checked ? BRIEF_NETWORKS.filter((candidate) => candidate === network || others.includes(candidate)) : others;
}

export function draftToInput(draft: BriefDraft): NewSocialBrief {
  return {
    brand: draft.brand,
    title: draft.title.trim(),
    format: draft.format,
    networks: draft.networks,
    audience: trimmedOrNull(draft.audience),
    author: trimmedOrNull(draft.author),
    desiredDate: trimmedOrNull(draft.desiredDate),
    stage: draft.stage,
    pain: trimmedOrNull(draft.pain),
    hook: trimmedOrNull(draft.hook),
    scenes: splitLines(draft.scenes),
    cta: trimmedOrNull(draft.cta),
    caption: trimmedOrNull(draft.caption),
    abTitles: splitLines(draft.abTitles),
    aiRequest: trimmedOrNull(draft.aiRequest),
  };
}

export function draftToPatch(draft: BriefDraft): SocialBriefPatch {
  return { ...draftToInput(draft), cast: draft.cast };
}
