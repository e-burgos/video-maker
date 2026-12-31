import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { AudioMixPlan } from '@video-maker/timeline-core';

import { ChannelLevelsEditor } from './channel-levels-editor';

const audioMix: AudioMixPlan = {
  voice: { integratedLufs: -14, truePeakDbtp: -1, loudnessRange: 11 },
  music: { baseGainDb: -12, duckedGainDb: -24, referenceLufs: -16, attackMs: 150, releaseMs: 400, holdMs: 250 },
  automation: [],
  levels: { voiceDb: -3, musicDb: 0, videosDb: -6 },
};

describe('ChannelLevelsEditor', () => {
  it('muestra un deslizador por canal con su nivel actual', () => {
    render(<ChannelLevelsEditor audioMix={audioMix} dispatch={vi.fn()} />);

    expect(screen.getAllByRole('slider')).toHaveLength(3);
    expect((screen.getByLabelText('Voice') as HTMLInputElement).value).toBe('-3');
    expect((screen.getByLabelText('Music') as HTMLInputElement).value).toBe('0');
    expect((screen.getByLabelText('Videos') as HTMLInputElement).value).toBe('-6');
  });

  it('un plan sin niveles arranca con los tres canales en 0 dB', () => {
    render(<ChannelLevelsEditor audioMix={{ ...audioMix, levels: undefined }} dispatch={vi.fn()} />);

    screen.getAllByRole('slider').forEach((slider) => expect((slider as HTMLInputElement).value).toBe('0'));
  });

  it('despacha channel-level con el canal y el nuevo nivel', () => {
    const dispatch = vi.fn();
    render(<ChannelLevelsEditor audioMix={audioMix} dispatch={dispatch} />);

    const field = screen.getByLabelText('Music (dB)');
    fireEvent.change(field, { target: { value: '-4.5' } });
    expect(dispatch).not.toHaveBeenCalled();
    fireEvent.blur(field);

    expect(dispatch).toHaveBeenCalledWith({ type: 'channel-level', channel: 'musicDb', gainDb: -4.5 });
  });

  it('el deslizador aplica el nivel al moverlo', () => {
    const dispatch = vi.fn();
    render(<ChannelLevelsEditor audioMix={audioMix} dispatch={dispatch} />);

    fireEvent.change(screen.getByLabelText('Videos'), { target: { value: '-2' } });

    expect(dispatch).toHaveBeenCalledWith({ type: 'channel-level', channel: 'videosDb', gainDb: -2 });
  });

  it('no despacha mientras el número está a medio escribir', () => {
    const dispatch = vi.fn();
    render(<ChannelLevelsEditor audioMix={audioMix} dispatch={dispatch} />);

    const field = screen.getByLabelText('Voice (dB)');
    fireEvent.change(field, { target: { value: '' } });
    fireEvent.keyDown(field, { key: 'Enter' });

    expect(dispatch).not.toHaveBeenCalled();
  });
});
