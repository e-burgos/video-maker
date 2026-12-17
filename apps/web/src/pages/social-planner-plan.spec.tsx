import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { scheduleItem, socialBrand, socialBrief, socialRhythm } from '../api/__fixtures__/social';
import { RenderApiProvider } from '../api/render-api-context';
import { RenderApiError } from '../api/render-api-error';
import type { RenderApiClient } from '../api/render-api-client';
import type { CalendarEntry, SocialBrief } from '../api/social-types';
import { chooseOption } from '../test-support/select';
import { SocialPlannerPage } from './social-planner-page';

const VIDEO = { name: 'Reel final', url: 'https://cdn.example/reel.mp4', type: 'video/mp4', poster: null };

function renderPlanner(overrides: Partial<RenderApiClient> = {}, entries: CalendarEntry[] = []) {
  const client: Partial<RenderApiClient> = {
    listBrands: vi.fn().mockResolvedValue([socialBrand()]),
    listSocialCalendar: vi.fn().mockResolvedValue(entries),
    listSocialBriefs: vi.fn().mockResolvedValue([]),
    getSocialRhythm: vi.fn().mockResolvedValue(socialRhythm()),
    createSocialBrief: vi.fn().mockResolvedValue(socialBrief()),
    updateSocialBrief: vi.fn().mockResolvedValue(socialBrief()),
    deleteSocialBrief: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <MemoryRouter>
        <SocialPlannerPage />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return client;
}

function openTab(name: 'unscheduled' | 'reels') {
  fireEvent.click(screen.getByTestId(`planner-tab-${name}`));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-16T15:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('SocialPlannerPage rhythm', () => {
  it('asks for the rhythm of the visible week and paints each chip by its state', async () => {
    const client = renderPlanner();

    const chips = await screen.findAllByTestId('planner-rhythm-chip');

    expect(client.getSocialRhythm).toHaveBeenCalledWith('2026-12-14');
    expect(chips.map((chip) => chip.textContent)).toEqual(['Instagram 3/3 · 1/2 reels or videos', 'Facebook 1/3', 'LinkedIn 0/1']);
    expect(chips[0]?.getAttribute('title')).toBe('1 more reels or videos to reach the target');
    expect(chips.map((chip) => [chip.getAttribute('data-met'), chip.getAttribute('data-active')])).toEqual([
      ['false', 'true'],
      ['false', 'true'],
      ['false', 'false'],
    ]);
  });

  it('shows nothing and does not break when the studio has no rhythm endpoint', async () => {
    renderPlanner({ getSocialRhythm: vi.fn().mockRejectedValue(new RenderApiError('ROUTE_NOT_FOUND', 'No route', 404, null)) });

    await screen.findByTestId('planner-calendar');

    expect(screen.queryByTestId('planner-rhythm')).toBeNull();
  });
});

describe('SocialPlannerPage calendar warning', () => {
  it('flags the entry that is missing its cross-post with the name of the network', async () => {
    renderPlanner({}, [scheduleItem({ missingCrossPost: 'facebook' })]);

    const entry = (await screen.findAllByTestId('planner-entry'))[0] as HTMLElement;

    expect(within(entry).getByTestId('planner-entry-missing-cross-post').textContent).toBe('Missing on Facebook');
  });
});

describe('SocialPlannerPage unscheduled briefs', () => {
  const briefs: SocialBrief[] = [
    socialBrief({ id: 'b1', title: 'Sin fecha uno' }),
    socialBrief({ id: 'b2', title: 'Ya programado', scheduledAt: '2026-12-20T15:00:00.000-03:00', status: 'scheduled' }),
    socialBrief({ id: 'b3', title: 'Ya publicado', status: 'published' }),
  ];

  it('lists only the briefs without a date with their brand, format, networks, status and turn', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue(briefs) });

    await screen.findByTestId('planner-rhythm');
    expect(screen.getByTestId('planner-tab-unscheduled').textContent).toContain('(1)');
    openTab('unscheduled');

    const rows = await screen.findAllByTestId('planner-brief');
    expect(rows).toHaveLength(1);
    expect(rows[0]?.textContent).toContain('Sin fecha uno');
    expect(rows[0]?.textContent).toContain('Acme · Reel · Instagram · Facebook');
    expect(within(rows[0] as HTMLElement).getByTestId('brief-status').textContent).toBe('Script ready');
    expect(rows[0]?.textContent).toContain('Turn: Esteban');
    expect(screen.queryByTestId('planner-calendar')).toBeNull();
  });

  it('says so when every brief already has a date', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue([briefs[1]]) });
    await screen.findByTestId('planner-calendar');

    openTab('unscheduled');

    expect(await screen.findByTestId('planner-briefs-empty')).toBeTruthy();
  });

  it('shows no briefs and keeps working when the studio has no briefs endpoint', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockRejectedValue(new RenderApiError('ROUTE_NOT_FOUND', 'No route', 404, null)) });
    await screen.findByTestId('planner-calendar');

    openTab('unscheduled');

    expect(await screen.findByTestId('planner-briefs-empty')).toBeTruthy();
  });

  it('opens the brief modal when a row is clicked', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue(briefs) });
    await screen.findByTestId('planner-rhythm');
    openTab('unscheduled');

    fireEvent.click(await screen.findByTestId('planner-brief'));

    const modal = await screen.findByTestId('brief-modal');
    expect((within(modal).getByTestId('brief-title') as HTMLInputElement).value).toBe('Sin fecha uno');
  });
});

describe('SocialPlannerPage reels', () => {
  const reels: SocialBrief[] = [
    socialBrief({ id: 'r1', title: 'Reel terminado', cast: 'terminado', attachments: [VIDEO], status: 'approved' }),
    socialBrief({ id: 'r2', title: 'Reel descartado', cast: 'descartado', attachments: [{ ...VIDEO, url: 'file:///tmp/x.mp4' }] }),
    socialBrief({ id: 'r3', title: 'Short sin casting', format: 'short', cast: null }),
    socialBrief({ id: 'r4', title: 'Carrusel', format: 'carousel' }),
  ];

  it('groups reels and shorts by brand with the casting counters', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue(reels) });
    await screen.findByTestId('planner-rhythm');

    openTab('reels');

    expect(await screen.findAllByTestId('reel-card')).toHaveLength(3);
    expect(screen.getAllByTestId('reels-brand-group')).toHaveLength(1);
    expect(screen.getByTestId('reels-kpi-terminado').textContent).toContain('1');
    expect(screen.getByTestId('reels-kpi-finalista').textContent).toContain('0');
    expect(screen.getByTestId('reels-kpi-none').textContent).toContain('1');
  });

  it('paints the casting pill and plays the video only when its url is http or https', async () => {
    renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue(reels) });
    await screen.findByTestId('planner-rhythm');
    openTab('reels');

    const cards = await screen.findAllByTestId('reel-card');

    expect(within(cards[0] as HTMLElement).getByTestId('brief-cast').getAttribute('data-cast')).toBe('terminado');
    expect(within(cards[0] as HTMLElement).getByTestId('reel-video').getAttribute('src')).toBe(VIDEO.url);
    expect(within(cards[1] as HTMLElement).getByTestId('brief-cast').getAttribute('data-cast')).toBe('descartado');
    expect(within(cards[1] as HTMLElement).queryByTestId('reel-video')).toBeNull();
    expect(within(cards[1] as HTMLElement).getByTestId('reel-no-video')).toBeTruthy();
    expect(within(cards[2] as HTMLElement).getByTestId('brief-cast').textContent).toBe('No casting');
  });
});

describe('BriefModal', () => {
  async function openBrief(brief: SocialBrief, overrides: Partial<RenderApiClient> = {}) {
    const client = renderPlanner({ listSocialBriefs: vi.fn().mockResolvedValue([brief]), ...overrides });
    await screen.findByTestId('planner-rhythm');
    openTab('unscheduled');
    fireEvent.click(await screen.findByTestId('planner-brief'));
    return { client, modal: await screen.findByTestId('brief-modal') };
  }

  it('shows the script with one scene per line and the attachments as links', async () => {
    const { modal } = await openBrief(socialBrief({ attachments: [VIDEO] }));

    fireEvent.click(within(modal).getByTestId('brief-tab-script'));

    expect((within(modal).getByTestId('brief-scenes') as HTMLTextAreaElement).value).toBe('Vidriera de noche\nCambio de promo');
    expect((within(modal).getByTestId('brief-ab-titles') as HTMLTextAreaElement).value).toBe('Vidriera viva\nPromos sin imprenta');
    expect(within(modal).getByRole('link', { name: 'Reel final' }).getAttribute('href')).toBe(VIDEO.url);
  });

  it('shows the follow-up as read-only text', async () => {
    const { modal } = await openBrief(socialBrief({ linkedTitle: 'Video del cartel', publishedUrl: 'https://instagram.com/p/x' }));

    fireEvent.click(within(modal).getByTestId('brief-tab-followUp'));

    expect(within(modal).getByTestId('brief-status').textContent).toBe('Script ready');
    expect(modal.textContent).toContain('Video del cartel');
    expect(within(modal).getByRole('link', { name: 'https://instagram.com/p/x' })).toBeTruthy();
  });

  it('saves the edited title, the lines of the script and the casting with a PATCH', async () => {
    const { client, modal } = await openBrief(socialBrief());

    fireEvent.change(within(modal).getByTestId('brief-title'), { target: { value: 'Título nuevo' } });
    fireEvent.click(within(modal).getByTestId('brief-tab-script'));
    fireEvent.change(within(modal).getByTestId('brief-scenes'), { target: { value: 'Uno\nDos\nTres' } });
    fireEvent.click(within(modal).getByTestId('brief-tab-followUp'));
    chooseOption(within(modal).getByTestId('brief-cast-select'), 'Finalist');
    fireEvent.click(within(modal).getByTestId('brief-save'));

    await waitFor(() => expect(client.updateSocialBrief).toHaveBeenCalled());
    expect(client.updateSocialBrief).toHaveBeenCalledWith(
      'brief_1',
      expect.objectContaining({ title: 'Título nuevo', scenes: ['Uno', 'Dos', 'Tres'], cast: 'finalista', networks: ['instagram', 'facebook'] }),
    );
    await waitFor(() => expect(screen.queryByTestId('brief-modal')).toBeNull());
  });

  it('creates a new brief for the selected brand with the networks that were checked', async () => {
    const client = renderPlanner();
    await screen.findByTestId('planner-rhythm');

    fireEvent.click(screen.getByTestId('planner-brief-new'));
    const modal = await screen.findByTestId('brief-modal');
    expect((within(modal).getByTestId('brief-save') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(within(modal).getByTestId('brief-title'), { target: { value: 'Reel nuevo' } });
    fireEvent.click(within(modal).getByTestId('brief-network-facebook'));
    fireEvent.click(within(modal).getByTestId('brief-save'));

    await waitFor(() => expect(client.createSocialBrief).toHaveBeenCalled());
    expect(client.createSocialBrief).toHaveBeenCalledWith(
      expect.objectContaining({ brand: 'acme', title: 'Reel nuevo', format: 'reel', networks: ['instagram', 'facebook'] }),
    );
  });

  it('asks for confirmation before deleting a brief', async () => {
    const { client, modal } = await openBrief(socialBrief());

    fireEvent.click(within(modal).getByTestId('brief-delete'));
    expect(client.deleteSocialBrief).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByTestId('brief-delete-modal-accept'));

    await waitFor(() => expect(client.deleteSocialBrief).toHaveBeenCalledWith('brief_1'));
  });
});
