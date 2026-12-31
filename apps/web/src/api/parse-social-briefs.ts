import type { BrandSocial } from './brand-types';
import { isRecord, isStringArray, knownNetworks, oneOf, requireRecord, requireString, stringOrNull } from './parse-social';
import type { JsonObject } from './parse-social';
import { responseShapeUnexpected } from './render-api-error';
import { SOCIAL_BRIEF_CASTS, SOCIAL_BRIEF_FORMATS, SOCIAL_BRIEF_STAGES, SOCIAL_BRIEF_STATUSES, SOCIAL_NETWORKS } from './social-types';
import type { SocialBrief, SocialBriefAttachment, SocialNetwork, SocialRhythm, SocialRhythmRow } from './social-types';

function stringList(value: unknown): string[] {
  return isStringArray(value) ? value : [];
}

function parseAttachment(value: unknown): SocialBriefAttachment[] {
  if (!isRecord(value) || typeof value['name'] !== 'string' || typeof value['url'] !== 'string') {
    return [];
  }
  return [{ name: value['name'], url: value['url'], type: stringOrNull(value['type']), poster: stringOrNull(value['poster']) }];
}

export function parseSocialBrief(value: unknown): SocialBrief {
  const context = 'a social brief';
  const source = requireRecord(value, context);
  const { format, stage, status } = source;
  if (!oneOf(SOCIAL_BRIEF_FORMATS, format) || !oneOf(SOCIAL_BRIEF_STAGES, stage) || !oneOf(SOCIAL_BRIEF_STATUSES, status)) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    id: requireString(source, 'id', context),
    externalId: stringOrNull(source['externalId']),
    brand: requireString(source, 'brand', context),
    title: requireString(source, 'title', context),
    format,
    networks: knownNetworks(source['networks']),
    audience: stringOrNull(source['audience']),
    pain: stringOrNull(source['pain']),
    hook: stringOrNull(source['hook']),
    scenes: stringList(source['scenes']),
    cta: stringOrNull(source['cta']),
    caption: stringOrNull(source['caption']),
    abTitles: stringList(source['abTitles']),
    aiRequest: stringOrNull(source['aiRequest']),
    attachments: Array.isArray(source['attachments']) ? source['attachments'].flatMap(parseAttachment) : [],
    author: stringOrNull(source['author']),
    desiredDate: stringOrNull(source['desiredDate']),
    stage,
    cast: oneOf(SOCIAL_BRIEF_CASTS, source['cast']) ? source['cast'] : null,
    pieceId: stringOrNull(source['pieceId']),
    videoSlug: stringOrNull(source['videoSlug']),
    notes: stringOrNull(source['notes']),
    createdAt: requireString(source, 'createdAt', context),
    updatedAt: requireString(source, 'updatedAt', context),
    status,
    turn: typeof source['turn'] === 'string' ? source['turn'] : '—',
    scheduledAt: stringOrNull(source['scheduledAt']),
    publishedUrl: stringOrNull(source['publishedUrl']),
    linkedTitle: stringOrNull(source['linkedTitle']),
  };
}

export function parseSocialBriefs(value: unknown): SocialBrief[] {
  const source = requireRecord(value, 'a social brief listing');
  if (!Array.isArray(source['briefs'])) {
    throw responseShapeUnexpected(200, 'a social brief listing');
  }
  return source['briefs'].map(parseSocialBrief);
}

export function parseSocialBriefEnvelope(value: unknown): SocialBrief {
  return parseSocialBrief(requireRecord(value, 'a social brief')['brief']);
}

function parseRhythmRow(value: unknown): SocialRhythmRow[] {
  if (!isRecord(value) || !oneOf(SOCIAL_NETWORKS, value['network']) || typeof value['brand'] !== 'string') {
    return [];
  }
  const target = typeof value['target'] === 'number' ? value['target'] : 0;
  const count = typeof value['count'] === 'number' ? value['count'] : 0;
  return [
    {
      brand: value['brand'],
      brandName: typeof value['brandName'] === 'string' ? value['brandName'] : value['brand'],
      network: value['network'],
      target,
      count,
      videosTarget: typeof value['videosTarget'] === 'number' ? value['videosTarget'] : null,
      videosCount: typeof value['videosCount'] === 'number' ? value['videosCount'] : 0,
      met: typeof value['met'] === 'boolean' ? value['met'] : count >= target,
      active: value['active'] !== false,
    },
  ];
}

export function parseSocialRhythm(value: unknown): SocialRhythm {
  const context = 'a social rhythm';
  const source = requireRecord(value, context);
  if (!Array.isArray(source['rows'])) {
    throw responseShapeUnexpected(200, context);
  }
  return {
    weekStart: requireString(source, 'weekStart', context),
    weekEnd: requireString(source, 'weekEnd', context),
    rows: source['rows'].flatMap(parseRhythmRow),
  };
}

function parseCrossPost(value: unknown): BrandSocial['crossPost'] {
  const entries = Array.isArray(value) ? value : [];
  return entries.flatMap((entry) =>
    isRecord(entry) && oneOf(SOCIAL_NETWORKS, entry['from']) && oneOf(SOCIAL_NETWORKS, entry['to']) ? [{ from: entry['from'], to: entry['to'] }] : [],
  );
}

function parseTargets(value: unknown): BrandSocial['weeklyTargets'] {
  const entries = Array.isArray(value) ? value : [];
  return entries.flatMap((entry) =>
    isRecord(entry) && oneOf(SOCIAL_NETWORKS, entry['network']) && typeof entry['count'] === 'number'
      ? [{ network: entry['network'] as SocialNetwork, count: entry['count'], videos: typeof entry['videos'] === 'number' ? entry['videos'] : null, formats: stringList(entry['formats']) }]
      : [],
  );
}

function parseWhatsapp(value: unknown): BrandSocial['whatsapp'] {
  return isRecord(value) && typeof value['number'] === 'string' && typeof value['link'] === 'string'
    ? { number: value['number'], link: value['link'] }
    : undefined;
}

function optionalString(source: JsonObject, key: string): string | undefined {
  const value = source[key];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function parseReels(value: unknown): BrandSocial['reels'] {
  const source = isRecord(value) ? value : {};
  const maxSeconds = typeof source['maxSeconds'] === 'number' ? source['maxSeconds'] : undefined;
  return { structure: stringList(source['structure']), maxSeconds, voice: optionalString(source, 'voice'), visuals: optionalString(source, 'visuals') };
}

export function parseBrandSocial(value: unknown): BrandSocial | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const rules = isRecord(value['rules']) ? value['rules'] : {};
  return {
    closingOffer: optionalString(value, 'closingOffer'),
    closingContact: optionalString(value, 'closingContact'),
    planLabel: optionalString(value, 'planLabel'),
    slogan: optionalString(value, 'slogan'),
    whatsapp: parseWhatsapp(value['whatsapp']),
    website: optionalString(value, 'website'),
    publishFrom: optionalString(value, 'publishFrom'),
    crossPost: parseCrossPost(value['crossPost']),
    weeklyTargets: parseTargets(value['weeklyTargets']),
    rules: { never: stringList(rules['never']), noPromise: stringList(rules['noPromise']), notes: stringList(rules['notes']) },
    reels: parseReels(value['reels']),
  };
}
