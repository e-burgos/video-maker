import { describe, expect, it } from 'vitest';

import { AudioMixPlanSchema } from '../schemas/audio-mix-plan.schema';
import { ca013Assets } from '../__fixtures__/assets';
import { ca013Edl } from '../__fixtures__/edl';
import { buildTimeline } from '../timeline/build-timeline';
import {
  isChannelSilenced,
  measuredVideoSoundLufs,
  resolveChannelLevels,
  resolveVideoSoundTargetLufs,
  soundingVideoAssetIds,
  videoAssetsMissingSoundMeasurement,
  withMeasuredVideoSound,
} from './channel-levels';

const BASE_PLAN = { voice: {}, music: {}, automation: [] };

describe('niveles de los tres canales', () => {
  it('un plan sin niveles queda neutro y con la meta de videos en -24 LUFS', () => {
    const plan = AudioMixPlanSchema.parse(BASE_PLAN);

    expect(resolveChannelLevels(plan)).toEqual({ voiceDb: 0, musicDb: 0, videosDb: 0 });
    expect(resolveVideoSoundTargetLufs(plan)).toBe(-24);
  });

  it('completa con 0 dB los canales que no vienen', () => {
    const plan = AudioMixPlanSchema.parse({ ...BASE_PLAN, levels: { voiceDb: -3 } });

    expect(resolveChannelLevels(plan)).toEqual({ voiceDb: -3, musicDb: 0, videosDb: 0 });
  });

  it('rechaza un nivel fuera de -30 a +6 dB', () => {
    expect(AudioMixPlanSchema.safeParse({ ...BASE_PLAN, levels: { musicDb: -40 } }).success).toBe(false);
    expect(AudioMixPlanSchema.safeParse({ ...BASE_PLAN, levels: { videosDb: 7 } }).success).toBe(false);
  });
});

describe('sonoridad medida de los videos', () => {
  function soundingTimeline() {
    const timeline = buildTimeline(ca013Edl, ca013Assets);
    const aroll = timeline.tracks.aroll.map((clip) => ({ ...clip, muted: false }));
    return { ...timeline, tracks: { ...timeline.tracks, aroll } };
  }

  it('lista los videos que suenan y todavía no tienen medición', () => {
    expect(videoAssetsMissingSoundMeasurement(soundingTimeline())).toEqual(['aroll-cam-01']);
  });

  it('un clip silenciado no cuenta como video que suena', () => {
    const timeline = buildTimeline(ca013Edl, ca013Assets);
    const aroll = timeline.tracks.aroll.map((clip) => ({ ...clip, muted: true }));

    expect(soundingVideoAssetIds({ ...timeline, tracks: { ...timeline.tracks, aroll } }).size).toBe(0);
  });

  it('guarda la medición en audioMix.videos y ya no la pide', () => {
    const measured = withMeasuredVideoSound(soundingTimeline(), new Map([['aroll-cam-01', -31.2]]));

    expect(measuredVideoSoundLufs(measured.audioMix, 'aroll-cam-01')).toBe(-31.2);
    expect(measured.audioMix.videos?.targetLufs).toBe(-24);
    expect(videoAssetsMissingSoundMeasurement(measured)).toEqual([]);
  });
});

describe('isChannelSilenced', () => {
  it('el mínimo del deslizador silencia el canal', () => {
    expect(isChannelSilenced(-30)).toBe(true);
    expect(isChannelSilenced(-29.5)).toBe(false);
  });
});
