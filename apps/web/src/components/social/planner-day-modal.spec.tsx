import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { scheduleItem, socialConnection } from '../../api/__fixtures__/social';
import { RenderApiProvider } from '../../api/render-api-context';
import type { RenderApiClient } from '../../api/render-api-client';
import type { PublishableVideo } from '../../api/social-types';
import { chooseOption } from '../../test-support/select';
import { PlannerDayModal } from './planner-day-modal';

const VERTICAL: PublishableVideo = {
  slug: 'fichas',
  title: 'Fichas de óptica',
  brand: 'acme',
  file: 'out/video.mp4',
  width: 1080,
  height: 1920,
  durationSec: 40,
  renderedAt: '2026-12-15T21:09:15.837Z',
  networks: ['instagram', 'facebook', 'linkedin', 'youtube'],
  placements: [
    { network: 'instagram', placement: 'reel' },
    { network: 'instagram', placement: 'story' },
    { network: 'linkedin', placement: 'feed' },
    { network: 'youtube', placement: 'short' },
  ],
};

const ACME_ACCOUNTS = [socialConnection(), socialConnection({ id: 'li', network: 'linkedin', label: 'Acme LinkedIn' })];

function renderModal(connections = ACME_ACCOUNTS) {
  const client: Partial<RenderApiClient> = {
    listSocialPieces: vi.fn().mockResolvedValue([]),
    listPublishableVideos: vi.fn().mockResolvedValue([VERTICAL]),
    listSocialConnections: vi.fn().mockResolvedValue({ connections }),
    createSocialScheduleItem: vi.fn().mockResolvedValue(scheduleItem()),
  };
  const onPlanned = vi.fn();
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <MemoryRouter>
        <PlannerDayModal day="2026-12-18" folders={[{ id: 'f1', name: 'Óptica', brands: ['acme'], categories: [] }]} initialFolderId="f1" onClose={vi.fn()} onPlanned={onPlanned} />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return { client, onPlanned };
}

describe('PlannerDayModal', () => {
  it('plans a rendered vertical video on LinkedIn with its post text', async () => {
    const { client, onPlanned } = renderModal();

    fireEvent.click(screen.getByTestId('planner-day-tab-video'));
    await waitFor(() => expect(client.listPublishableVideos).toHaveBeenCalledWith('f1'));
    await chooseOption(screen.getByTestId('planner-day-video'), /Fichas de óptica/u);
    await chooseOption(screen.getByTestId('planner-day-network'), 'LinkedIn · Post');
    fireEvent.change(screen.getByTestId('planner-day-time'), { target: { value: '10:30' } });
    fireEvent.change(screen.getByTestId('planner-day-notes'), { target: { value: 'Las fichas en un minuto' } });
    await waitFor(() => expect((screen.getByTestId('planner-day-submit') as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByTestId('planner-day-submit'));

    await waitFor(() =>
      expect(client.createSocialScheduleItem).toHaveBeenCalledWith({
        video: { slug: 'fichas', file: 'out/video.mp4', network: 'linkedin', placement: 'feed' },
        brand: 'acme',
        scheduledAt: '2026-12-18T13:30:00.000Z',
        connectionId: 'li',
        notes: 'Las fichas en un minuto',
      }),
    );
    expect(onPlanned).toHaveBeenCalled();
  });

  it('sends YouTube to its publish queue instead of planning it here', async () => {
    renderModal();

    fireEvent.click(screen.getByTestId('planner-day-tab-video'));
    await chooseOption(await screen.findByTestId('planner-day-video'), /Fichas de óptica/u);
    await chooseOption(screen.getByTestId('planner-day-network'), 'YouTube · Short');

    expect(screen.getByTestId('planner-day-youtube')).toBeTruthy();
    expect(screen.queryByTestId('planner-day-hint')).toBeNull();
    expect((screen.getByTestId('planner-day-submit') as HTMLButtonElement).disabled).toBe(true);
  });

  it('never offers the account of another brand', async () => {
    renderModal([socialConnection({ id: 'otra', label: 'Display Ads', handle: '@displayads.com.ar', brands: ['display-ads'] })]);

    fireEvent.click(screen.getByTestId('planner-day-tab-video'));
    await chooseOption(await screen.findByTestId('planner-day-video'), /Fichas de óptica/u);
    await chooseOption(screen.getByTestId('planner-day-network'), 'Instagram · Reel');

    expect(screen.queryByText(/displayads/u)).toBeNull();
    expect((screen.getByTestId('planner-day-submit') as HTMLButtonElement).disabled).toBe(true);
  });
});
