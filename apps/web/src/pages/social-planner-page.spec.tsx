import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { pickSearchOption, searchValue } from '../api/__fixtures__/search-select';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { handoff, scheduleItem, socialBrand, socialConnection, youtubeEntry } from '../api/__fixtures__/social';
import { RenderApiProvider } from '../api/render-api-context';
import { RenderApiError } from '../api/render-api-error';
import type { RenderApiClient } from '../api/render-api-client';
import type { CalendarEntry } from '../api/social-types';
import { SocialAccountsSection } from '../components/settings/social-accounts-section';
import { SocialPlannerPage } from './social-planner-page';

function renderPage(entries: CalendarEntry[], overrides: Partial<RenderApiClient> = {}, page: 'planner' | 'accounts' = 'planner') {
  const client: Partial<RenderApiClient> = {
    listBrands: vi.fn().mockResolvedValue([socialBrand()]),
    listSocialCalendar: vi.fn().mockResolvedValue(entries),
    updateSocialScheduleItem: vi.fn().mockResolvedValue(scheduleItem()),
    deleteSocialScheduleItem: vi.fn().mockResolvedValue(undefined),
    getSocialHandoff: vi.fn().mockResolvedValue(handoff()),
    listSocialConnections: vi.fn().mockResolvedValue({ connections: [socialConnection()] }),
    createSocialConnection: vi.fn().mockResolvedValue(socialConnection()),
    deleteSocialConnection: vi.fn().mockResolvedValue(undefined),
    linkSocialBrandConnection: vi.fn().mockResolvedValue({ connections: [socialConnection()] }),
    ...overrides,
  };
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <MemoryRouter>
        {page === 'planner' ? <SocialPlannerPage /> : <SocialAccountsSection />}
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return client;
}

async function openEntry(index = 0) {
  fireEvent.click((await screen.findAllByTestId('planner-entry'))[index] as HTMLElement);
  return screen.findByTestId('planner-item-modal');
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-16T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SocialPlannerPage calendar', () => {
  it('shows the video and the slides that go out inside the entry modal', async () => {
    renderPage([scheduleItem()]);
    const social = await openEntry(0);
    expect(within(social).getByTestId('planner-entry-slides').querySelectorAll('img')).toHaveLength(2);
  });

  it('plays the video of a YouTube entry inside its modal', async () => {
    renderPage([youtubeEntry()]);
    fireEvent.click(await screen.findByTestId('planner-entry-youtube'));
    const video = await screen.findByTestId('planner-item-modal');
    expect(within(video).getByTestId('planner-entry-video').getAttribute('src')).toBe('/api/projects/demo/files/out/video.mp4#t=3');
  });

  it('asks for the week of the brand and says when nothing is planned', async () => {
    const client = renderPage([]);

    await waitFor(() => expect(screen.getByTestId('planner-empty')).toBeTruthy());
    expect(client.listSocialCalendar).toHaveBeenCalledWith({
      brand: 'acme',
      from: '2026-12-14T03:00:00.000Z',
      to: '2026-12-21T03:00:00.000Z',
    });
    expect(screen.getAllByTestId('planner-day')).toHaveLength(7);
  });

  it('shows pieces with their time in Buenos Aires, thumbnail, state and the ready flag', async () => {
    renderPage([scheduleItem({ status: 'scheduled' })]);

    const entry = (await screen.findAllByTestId('planner-entry'))[0] as HTMLElement;

    expect(entry.textContent).toContain('12:30');
    expect(entry.textContent).toContain('Instagram');
    expect(entry.textContent).toContain('Launch carousel');
    expect(within(entry).getByTestId('planner-entry-status').textContent).toBe('Scheduled in the network');
    expect(within(entry).getByTestId('planner-entry-ready')).toBeTruthy();
    expect(within(entry).queryByTestId('planner-entry-out-of-sync')).toBeNull();
    expect(entry.querySelector('img')?.getAttribute('src')).toBe('/api/social/pieces/p1/files/abc/lamina-01.jpg');
    expect(entry.closest('[data-testid="planner-day"]')?.getAttribute('data-day')).toBe('2026-12-16');
  });

  it('flags an out of sync entry and shows the youtube ones apart and read-only', async () => {
    renderPage([scheduleItem({ status: 'scheduled', outOfSync: true }), youtubeEntry()]);

    const social = (await screen.findAllByTestId('planner-entry'))[0] as HTMLElement;
    expect(within(social).getByTestId('planner-entry-out-of-sync').textContent).toBe('Out of sync');

    fireEvent.click(screen.getByTestId('planner-entry-youtube'));
    const modal = await screen.findByTestId('planner-item-modal');
    expect(modal.textContent).toContain('read-only');
    expect(within(modal).queryByTestId('planner-action-cancel')).toBeNull();
  });

  it('switches to the month view and moves between periods', async () => {
    const client = renderPage([]);
    await screen.findByTestId('planner-empty');

    fireEvent.click(screen.getByTestId('planner-view-month'));
    await waitFor(() => expect(screen.getByTestId('planner-calendar').getAttribute('data-view')).toBe('month'));
    expect(screen.getAllByTestId('planner-day').length).toBeGreaterThanOrEqual(28);

    fireEvent.click(screen.getByTestId('planner-next'));
    await waitFor(() =>
      expect(client.listSocialCalendar).toHaveBeenLastCalledWith(expect.objectContaining({ from: '2026-12-28T03:00:00.000Z' })),
    );
  });
});

describe('SocialPlannerPage actions', () => {
  it('moves the date and time using Buenos Aires time', async () => {
    const client = renderPage([scheduleItem()]);
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-reschedule'));
    const input = await screen.findByTestId('planner-reschedule-modal-input');
    expect((input as HTMLInputElement).value).toBe('2026-12-16T12:30');
    fireEvent.change(input, { target: { value: '2026-12-18T09:00' } });
    fireEvent.click(screen.getByTestId('planner-reschedule-modal-accept'));

    await waitFor(() =>
      expect(client.updateSocialScheduleItem).toHaveBeenCalledWith('s1', { scheduledAt: '2026-12-18T12:00:00.000Z' }),
    );
  });

  it('cancels after confirming', async () => {
    const client = renderPage([scheduleItem()]);
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-cancel'));
    fireEvent.click(await screen.findByTestId('planner-cancel-modal-accept'));

    await waitFor(() => expect(client.updateSocialScheduleItem).toHaveBeenCalledWith('s1', { status: 'cancelled' }));
  });

  it('marks it as published with the link of the post', async () => {
    const client = renderPage([scheduleItem({ status: 'scheduled' })]);
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-publish'));
    fireEvent.change(await screen.findByTestId('planner-publish-modal-input'), { target: { value: 'https://instagram.com/p/abc' } });
    fireEvent.click(screen.getByTestId('planner-publish-modal-accept'));

    await waitFor(() =>
      expect(client.updateSocialScheduleItem).toHaveBeenCalledWith('s1', {
        status: 'published',
        externalUrl: 'https://instagram.com/p/abc',
      }),
    );
  });

  it('removes a planned entry but not one scheduled in the network', async () => {
    const client = renderPage([scheduleItem()]);
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-remove'));
    fireEvent.click(await screen.findByTestId('planner-remove-modal-accept'));

    await waitFor(() => expect(client.deleteSocialScheduleItem).toHaveBeenCalledWith('s1'));
  });

  it('blocks removing an entry scheduled in the network', async () => {
    renderPage([scheduleItem({ status: 'scheduled' })]);
    await openEntry();

    expect((screen.getByTestId('planner-action-remove') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the handoff without publishing anything', async () => {
    const client = renderPage([scheduleItem()]);
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-schedule'));
    const modal = await screen.findByTestId('planner-handoff-modal');

    await waitFor(() => expect(within(modal).getByTestId('planner-handoff-local').textContent).toContain('2026-12-16 12:30'));
    expect(within(modal).getByTestId('planner-handoff-open').textContent).toContain('business.facebook.com');
    expect(within(modal).getByTestId('planner-handoff-caption').textContent).toBe('Big news\n\n#acme');
    expect(within(modal).getByTestId('planner-handoff-files').textContent).toContain('lamina-01.jpg');
    expect(modal.textContent).toContain('does not publish anything');
    expect(client.updateSocialScheduleItem).not.toHaveBeenCalled();
  });

  it('cannot schedule an entry whose piece is not approved', async () => {
    renderPage([scheduleItem({ ready: false })]);
    await openEntry();

    expect((screen.getByTestId('planner-action-schedule') as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the error of a failed action', async () => {
    renderPage([scheduleItem()], {
      updateSocialScheduleItem: vi.fn().mockRejectedValue(new RenderApiError('SOCIAL_SCHEDULE_INVALID', 'no', 409, null)),
    });
    await openEntry();

    fireEvent.click(screen.getByTestId('planner-action-cancel'));
    fireEvent.click(await screen.findByTestId('planner-cancel-modal-accept'));

    expect(await screen.findByText('SOCIAL_SCHEDULE_INVALID')).toBeTruthy();
  });
});

describe('SocialPlannerPage connections', () => {
  async function openConnections() {
    const client = renderPage([], {}, 'accounts');
    await screen.findByTestId('connections-panel');
    return client;
  }

  it('lists connections with the brands that share them', async () => {
    await openConnections();

    const row = await screen.findByTestId('connection-row');
    expect(row.textContent).toContain('Acme Instagram');
    expect(within(row).getByTestId('connection-brands').textContent).toBe('Used by: Acme');
  });

  it('creates a connection with only account ids and no secrets', async () => {
    const client = await openConnections();

    fireEvent.change(await screen.findByTestId('connection-label'), { target: { value: 'Acme IG' } });
    fireEvent.change(screen.getByTestId('connection-handle'), { target: { value: '@acme' } });
    fireEvent.change(screen.getByTestId('connection-businessId'), { target: { value: '999' } });
    fireEvent.click(screen.getByTestId('connection-submit'));

    await waitFor(() =>
      expect(client.createSocialConnection).toHaveBeenCalledWith({
        network: 'instagram',
        label: 'Acme IG',
        handle: '@acme',
        method: 'business-suite',
        account: { businessId: '999' },
      }),
    );
    expect(screen.queryByLabelText(/password|token/iu)).toBeNull();
  });

  it('asks for the page url when the network is LinkedIn', async () => {
    await openConnections();

    await pickSearchOption('connection-network', 'LinkedIn');

    expect(screen.getByTestId('connection-pageUrl')).toBeTruthy();
    expect(screen.queryByTestId('connection-businessId')).toBeNull();
  });

  it('links a brand to the connection of each network and unlinks it', async () => {
    const client = await openConnections();

    await screen.findByTestId('connection-link-acme-linkedin');
    expect(searchValue('connection-link-acme-instagram')).toBe('Acme Instagram');
    await pickSearchOption('connection-link-acme-instagram', 'Not connected');
    await waitFor(() => expect(client.linkSocialBrandConnection).toHaveBeenCalledWith('acme', 'instagram', null));
  });

  it('deletes a connection after confirming', async () => {
    const client = await openConnections();

    fireEvent.click(await screen.findByTestId('connection-delete'));
    fireEvent.click(await screen.findByTestId('connection-delete-modal-accept'));

    await waitFor(() => expect(client.deleteSocialConnection).toHaveBeenCalledWith('c1'));
  });
});
