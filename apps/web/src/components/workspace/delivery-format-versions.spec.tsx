import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RenderApiProvider } from '../../api/render-api-context';
import type { RenderApiClient } from '../../api/render-api-client';
import type { Job } from '../../api/render-api-types';
import { chooseOption } from '../../test-support/select';
import { DeliveryFormatVersions, presetsForSource } from './delivery-format-versions';

const QUEUED: Job = {
  id: 'job-1',
  kind: 'reframe',
  slug: 'demo',
  state: 'queued',
  createdAt: '2026-12-15T20:00:00.000Z',
  startedAt: null,
  finishedAt: null,
  progress: null,
  report: null,
  error: null,
};

describe('presetsForSource', () => {
  it('leaves out the formats with the same shape as the source video', () => {
    expect(presetsForSource({ width: 1080, height: 1920 })).toEqual(['linkedin-4x5', 'linkedin-1x1', 'youtube-16x9']);
    expect(presetsForSource({ width: 1920, height: 1080 })).toEqual(['reels-9x16', 'story-9x16', 'linkedin-4x5', 'linkedin-1x1']);
  });
});

describe('DeliveryFormatVersions', () => {
  it('asks for a cropped square version of a vertical video and says when it is ready', async () => {
    const client: Partial<RenderApiClient> = {
      createReframeJob: vi.fn().mockResolvedValue(QUEUED),
      getRenderJob: vi.fn().mockResolvedValue({ ...QUEUED, state: 'succeeded', report: { source: 'out/video.mp4', path: 'out/video-linkedin-1x1.mp4', preset: 'linkedin-1x1', mode: 'crop', width: 1080, height: 1080 } }),
    };
    const onCreated = vi.fn();
    render(
      <RenderApiProvider client={client as RenderApiClient}>
        <DeliveryFormatVersions slug="demo" file="out/video.mp4" source={{ width: 1080, height: 1920 }} onCreated={onCreated} />
      </RenderApiProvider>,
    );

    chooseOption(screen.getByTestId('delivery-version-format'), /1:1/u);
    chooseOption(screen.getByTestId('delivery-version-mode'), /Cropped/u);
    fireEvent.click(screen.getByTestId('delivery-version-submit'));

    await waitFor(() => expect(client.createReframeJob).toHaveBeenCalledWith('demo', { file: 'out/video.mp4', preset: 'linkedin-1x1', mode: 'crop' }));
    await waitFor(() => expect(screen.getByTestId('delivery-version-done')).toBeTruthy());
    expect(onCreated).toHaveBeenCalledTimes(1);
  });
});
