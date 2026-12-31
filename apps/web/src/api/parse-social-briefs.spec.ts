import { describe, expect, it } from 'vitest';

import { scheduleItem, socialBrief, socialRhythm } from './__fixtures__/social';
import { parseCreatedScheduleItem, parseSocialScheduleItem } from './parse-social';
import { parseBrandSocial, parseSocialBrief, parseSocialBriefs, parseSocialRhythm } from './parse-social-briefs';
import { RenderApiError } from './render-api-error';

describe('parse social briefs', () => {
  it('reads a complete brief', () => {
    expect(parseSocialBrief(socialBrief())).toEqual(socialBrief());
  });

  it('keeps only the networks and attachments it understands and defaults the optional fields', () => {
    const brief = parseSocialBrief({
      ...socialBrief(),
      networks: ['instagram', 'tiktok'],
      attachments: [{ name: 'Guion', url: 'https://x.test/g.pdf', type: null, poster: null }, { name: 'sin url' }],
      cast: 'inventado',
      turn: undefined,
      scenes: undefined,
    });

    expect(brief.networks).toEqual(['instagram']);
    expect(brief.attachments).toHaveLength(1);
    expect(brief.cast).toBeNull();
    expect(brief.turn).toBe('—');
    expect(brief.scenes).toEqual([]);
  });

  it('rejects a brief with an unknown format or status', () => {
    expect(() => parseSocialBrief({ ...socialBrief(), format: 'podcast' })).toThrow(RenderApiError);
    expect(() => parseSocialBrief({ ...socialBrief(), status: 'lost' })).toThrow(RenderApiError);
  });

  it('reads a listing and rejects a body without briefs', () => {
    expect(parseSocialBriefs({ briefs: [socialBrief()] })).toHaveLength(1);
    expect(() => parseSocialBriefs({})).toThrow(RenderApiError);
  });
});

describe('parse social rhythm', () => {
  it('reads the rows of the week and drops the ones with an unknown network', () => {
    const rhythm = parseSocialRhythm({ ...socialRhythm(), rows: [...socialRhythm().rows, { brand: 'acme', network: 'tiktok' }] });

    expect(rhythm).toEqual(socialRhythm());
  });

  it('rejects a rhythm without rows', () => {
    expect(() => parseSocialRhythm({ weekStart: '2026-12-14', weekEnd: '2026-12-20' })).toThrow(RenderApiError);
  });
});

describe('parse brand social rules', () => {
  it('normalizes empty lists and ignores what is not valid', () => {
    expect(parseBrandSocial({ closingOffer: 'Primer mes gratis' })).toEqual({
      closingOffer: 'Primer mes gratis',
      closingContact: undefined,
      planLabel: undefined,
      slogan: undefined,
      whatsapp: undefined,
      website: undefined,
      publishFrom: undefined,
      crossPost: [],
      weeklyTargets: [],
      rules: { never: [], noPromise: [], notes: [] },
      reels: { structure: [], maxSeconds: undefined, voice: undefined, visuals: undefined },
    });
    expect(parseBrandSocial(null)).toBeUndefined();
  });

  it('reads slogan, whatsapp, targets, cross-post, rules and reels', () => {
    const social = parseBrandSocial({
      slogan: 'Tu vidriera, siempre viva',
      whatsapp: { number: '11 3802-5216', link: 'https://wa.me/5491138025216' },
      weeklyTargets: [{ network: 'instagram', count: 3, videos: 2, formats: ['reel'] }, { network: 'tiktok', count: 1 }],
      crossPost: [{ from: 'instagram', to: 'facebook' }, { from: 'instagram' }],
      rules: { never: ['gratis para siempre'], noPromise: ['resultados'], notes: ['voseo'] },
      reels: { maxSeconds: 30, structure: ['gancho', 'cierre'], voice: 'Malena' },
    });

    expect(social?.slogan).toBe('Tu vidriera, siempre viva');
    expect(social?.whatsapp?.link).toBe('https://wa.me/5491138025216');
    expect(social?.weeklyTargets).toEqual([{ network: 'instagram', count: 3, videos: 2, formats: ['reel'] }]);
    expect(social?.crossPost).toEqual([{ from: 'instagram', to: 'facebook' }]);
    expect(social?.rules.never).toEqual(['gratis para siempre']);
    expect(social?.reels).toMatchObject({ maxSeconds: 30, structure: ['gancho', 'cierre'], voice: 'Malena' });
  });
});

describe('parse the missing cross-post and the cross-posted pair', () => {
  it('reads which network a calendar item is missing on, null by default', () => {
    expect(parseSocialScheduleItem({ ...scheduleItem(), missingCrossPost: 'facebook' }).missingCrossPost).toBe('facebook');
    expect(parseSocialScheduleItem({ ...scheduleItem(), missingCrossPost: undefined }).missingCrossPost).toBeNull();
  });

  it('reads the pair created together with a new schedule item', () => {
    const pair = scheduleItem({ id: 's2', network: 'facebook' });

    expect(parseCreatedScheduleItem({ ...scheduleItem(), crossPosted: pair }).crossPosted?.id).toBe('s2');
    expect(parseCreatedScheduleItem(scheduleItem()).crossPosted).toBeNull();
  });
});
