import { describe, expect, it } from 'vitest';

import { previewTimelineFixture } from '../__fixtures__/timeline';
import { setChannelLevel } from './channel-levels';

describe('setChannelLevel', () => {
  it('fija el nivel de un canal y deja los otros dos en 0 dB', () => {
    const timeline = setChannelLevel(previewTimelineFixture(), 'voiceDb', -3);

    expect(timeline.audioMix.levels).toEqual({ voiceDb: -3, musicDb: 0, videosDb: 0 });
  });

  it('conserva los niveles que ya tenía la timeline', () => {
    const withVoice = setChannelLevel(previewTimelineFixture(), 'voiceDb', -3);

    expect(setChannelLevel(withVoice, 'videosDb', -6).audioMix.levels).toEqual({ voiceDb: -3, musicDb: 0, videosDb: -6 });
  });

  it('acota el nivel entre -30 y +6 dB en pasos de medio dB', () => {
    expect(setChannelLevel(previewTimelineFixture(), 'musicDb', -45).audioMix.levels?.musicDb).toBe(-30);
    expect(setChannelLevel(previewTimelineFixture(), 'musicDb', 9).audioMix.levels?.musicDb).toBe(6);
    expect(setChannelLevel(previewTimelineFixture(), 'musicDb', -2.3).audioMix.levels?.musicDb).toBe(-2.5);
  });
});
