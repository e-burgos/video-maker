import { describe, expect, it } from 'vitest';

import { socialBrief } from './__fixtures__/social';
import { draftFromBrief, draftToInput, draftToPatch, emptyBriefDraft, isDraftComplete, toggleBriefNetwork } from './social-brief-draft';

describe('social brief draft', () => {
  it('needs a title, a brand and at least one network', () => {
    const draft = emptyBriefDraft('acme');

    expect(isDraftComplete(draft)).toBe(false);
    expect(isDraftComplete({ ...draft, title: 'Reel nuevo' })).toBe(true);
    expect(isDraftComplete({ ...draft, title: 'Reel nuevo', networks: [] })).toBe(false);
    expect(isDraftComplete({ ...draft, title: 'Reel nuevo', brand: '' })).toBe(false);
  });

  it('turns multi-line fields back into lists and empty fields into null', () => {
    const input = draftToInput({ ...emptyBriefDraft('acme'), title: ' Reel ', scenes: 'uno\n\n dos ', abTitles: 'A\nB', audience: '  ', desiredDate: '2026-12-20' });

    expect(input).toMatchObject({ title: 'Reel', scenes: ['uno', 'dos'], abTitles: ['A', 'B'], audience: null, desiredDate: '2026-12-20' });
  });

  it('round-trips a brief through its draft and sends the casting in the patch', () => {
    const brief = socialBrief({ cast: 'finalista' });

    const patch = draftToPatch(draftFromBrief(brief));

    expect(patch).toMatchObject({ title: brief.title, networks: brief.networks, scenes: brief.scenes, abTitles: brief.abTitles, cast: 'finalista' });
  });

  it('keeps the networks in a fixed order when toggling', () => {
    expect(toggleBriefNetwork(['facebook'], 'instagram', true)).toEqual(['instagram', 'facebook']);
    expect(toggleBriefNetwork(['instagram', 'facebook'], 'instagram', false)).toEqual(['facebook']);
  });
});
