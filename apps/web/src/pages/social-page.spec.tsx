import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { pickSearchOption } from '../api/__fixtures__/search-select';
import { describe, expect, it, vi } from 'vitest';

import { scheduleItem, socialBrand, socialConnection, socialPiece } from '../api/__fixtures__/social';
import { RenderApiProvider } from '../api/render-api-context';
import { RenderApiError } from '../api/render-api-error';
import type { RenderApiClient } from '../api/render-api-client';
import type { BrandSocial } from '../api/brand-types';
import type { PublishableVideo, SocialPiece } from '../api/social-types';

function publishableVideo(overrides: Partial<PublishableVideo> = {}): PublishableVideo {
  return {
    slug: 'reel-3d',
    title: 'Así se programa hoy',
    brand: 'acme',
    file: 'out/video.mp4',
    width: 1080,
    height: 1920,
    durationSec: 24.4,
    renderedAt: '2026-12-16T10:00:00.000Z',
    networks: ['instagram', 'facebook', 'youtube'],
    placements: [],
    mode: '3d',
    targetNetworks: ['instagram', 'facebook'],
    scheduleStatus: 'unscheduled',
    ...overrides,
  };
}
import { SocialPage } from './social-page';

function renderPage(pieces: SocialPiece[], overrides: Partial<RenderApiClient> = {}, folderId?: string) {
  const client: Partial<RenderApiClient> = {
    listBrands: vi.fn().mockResolvedValue([socialBrand(), socialBrand({ id: 'beta', name: 'Beta' })]),
    listSocialPieces: vi.fn().mockResolvedValue(pieces),
    renderSocialPiece: vi.fn().mockResolvedValue(pieces[0]),
    approveSocialPiece: vi.fn().mockResolvedValue(pieces[0]),
    deleteSocialPiece: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <MemoryRouter>
        <SocialPage folderId={folderId} />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return client;
}

async function openFirstPiece() {
  fireEvent.click((await screen.findAllByTestId('social-piece-card'))[0] as HTMLElement);
  return screen.findByTestId('social-piece-viewer');
}

describe('SocialPage', () => {
  it('asks for the pieces of the first brand and tells how to create them when there are none', async () => {
    const client = renderPage([]);

    await waitFor(() => expect(screen.getByTestId('social-empty')).toBeTruthy());
    expect(client.listSocialPieces).toHaveBeenCalledWith('acme');
    expect(screen.getByTestId('social-empty').textContent).toContain('Ask the producer in the chat');
  });

  it('lists the pieces with thumbnail, format, status and warnings', async () => {
    renderPage([
      socialPiece(),
      socialPiece({ id: 'p2', title: 'Approved one', status: 'approved', warnings: ['one', 'two'], files: [] }),
    ]);

    const cards = await screen.findAllByTestId('social-piece-card');
    expect(cards).toHaveLength(2);
    expect(within(cards[0] as HTMLElement).getByRole('img').getAttribute('src')).toBe('/api/social/pieces/p1/files/abc/lamina-01.jpg');
    expect(within(cards[0] as HTMLElement).getByText('Instagram carousel', { exact: false })).toBeTruthy();
    expect(within(cards[0] as HTMLElement).getByTestId('social-piece-status').textContent).toBe('In review');
    expect(within(cards[1] as HTMLElement).getByTestId('social-piece-status').textContent).toBe('Approved');
    expect(within(cards[1] as HTMLElement).getByTestId('social-piece-warnings').textContent).toBe('2 warnings');
  });

  it('shows a piece already in the agenda as scheduled, with its date', async () => {
    renderPage([
      socialPiece({
        status: 'approved',
        schedule: { id: 's1', scheduledAt: '2026-12-21T13:00:00.000Z', status: 'scheduled', connectionId: 'ig' },
      }),
    ]);

    const [card] = await screen.findAllByTestId('social-piece-card');
    expect(within(card as HTMLElement).getByTestId('social-piece-status').textContent).toMatch(/^Scheduled · Dec 21/u);
  });

  it('loads the pieces of the brand picked in the selector', async () => {
    const client = renderPage([socialPiece()]);
    await screen.findAllByTestId('social-piece-card');

    await pickSearchOption('social-brand-select', /Beta/u);

    await waitFor(() => expect(client.listSocialPieces).toHaveBeenCalledWith('beta'));
  });

  it('opens the viewer with every slide, the pdf link, the text and the first comment', async () => {
    renderPage([socialPiece({ files: ['social/p1/abc/lamina-01.jpg', 'social/p1/abc/lamina-02.jpg', 'social/p1/abc/doc.pdf'] })]);

    const viewer = await openFirstPiece();

    expect(within(viewer).getAllByTestId('social-piece-slide')).toHaveLength(2);
    expect(within(viewer).getByTestId('social-piece-pdf').getAttribute('href')).toBe('/api/social/pieces/p1/files/abc/doc.pdf');
    expect((within(viewer).getByTestId('social-piece-caption') as HTMLTextAreaElement).value).toBe('Big news\n\n#acme');
    expect(within(viewer).getByTestId('social-piece-first-comment').textContent).toBe('Link in bio');
  });

  it('saves the post text and the alt text edited by hand, with the hashtags apart', async () => {
    const client = renderPage([socialPiece()], { saveSocialPieceText: vi.fn().mockResolvedValue(socialPiece()) });

    const viewer = await openFirstPiece();
    const save = within(viewer).getByTestId('social-piece-save-text') as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(within(viewer).getByTestId('social-piece-caption'), { target: { value: 'Otro texto\n\n#acme #nuevo' } });
    fireEvent.change(within(viewer).getByTestId('social-piece-alt-text'), { target: { value: 'Foto del mostrador' } });
    fireEvent.click(save);

    await waitFor(() =>
      expect(client.saveSocialPieceText).toHaveBeenCalledWith('p1', { caption: 'Otro texto', hashtags: ['#acme', '#nuevo'], altText: 'Foto del mostrador' }),
    );
  });

  it('schedules an approved piece by hand on the linked account of its network', async () => {
    const client = renderPage([socialPiece({ status: 'approved' })], {
      listSocialConnections: vi.fn().mockResolvedValue({
        connections: [socialConnection({ id: 'other', label: 'Otra', brands: [] }), socialConnection(), socialConnection({ id: 'li', network: 'linkedin' })],
      }),
      createSocialScheduleItem: vi.fn().mockResolvedValue(scheduleItem()),
    });

    const viewer = await openFirstPiece();
    await waitFor(() => expect(within(viewer).getByTestId('social-plan-account').textContent).toContain('Acme Instagram'));
    fireEvent.change(within(viewer).getByTestId('social-plan-when'), { target: { value: '2026-12-18T19:30' } });
    fireEvent.click(within(viewer).getByTestId('social-plan-submit'));

    await waitFor(() =>
      expect(client.createSocialScheduleItem).toHaveBeenCalledWith({ pieceId: 'p1', scheduledAt: '2026-12-18T22:30:00.000Z', connectionId: 'c1' }),
    );
  });

  it('shows when an approved piece is already in the agenda instead of the form', async () => {
    renderPage([socialPiece({ status: 'approved', schedule: { id: 's1', scheduledAt: '2026-12-18T22:30:00.000Z', status: 'planned', connectionId: 'c1' } })], {
      listSocialConnections: vi.fn().mockResolvedValue({ connections: [] }),
    });

    const viewer = await openFirstPiece();

    expect(within(viewer).getByTestId('social-piece-scheduled')).toBeTruthy();
    expect(within(viewer).queryByTestId('social-piece-planner')).toBeNull();
  });

  it('opens a slide large, moves with the arrows and closes only the large view with Escape', async () => {
    renderPage([socialPiece({ files: ['social/p1/abc/lamina-01.jpg', 'social/p1/abc/lamina-02.jpg'] })]);

    const viewer = await openFirstPiece();
    fireEvent.click(within(viewer).getAllByTestId('social-piece-slide-open')[0] as HTMLElement);

    const large = () => screen.getByTestId('social-slide-large').getAttribute('src');
    expect(large()).toBe('/api/social/pieces/p1/files/abc/lamina-01.jpg');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(large()).toBe('/api/social/pieces/p1/files/abc/lamina-02.jpg');
    expect((screen.getByTestId('social-slide-next') as HTMLButtonElement).disabled).toBe(true);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.queryByTestId('social-slide-lightbox')).toBeNull();
    expect(screen.getByTestId('social-piece-viewer')).toBeTruthy();
  });

  it('renders the piece and reloads the list', async () => {
    const client = renderPage([socialPiece()]);
    await openFirstPiece();

    fireEvent.click(screen.getByTestId('social-piece-render'));

    await waitFor(() => expect(client.renderSocialPiece).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(client.listSocialPieces).toHaveBeenCalledTimes(2));
  });

  it('only approves after asking for the written confirmation of the owner', async () => {
    const client = renderPage([socialPiece()]);
    await openFirstPiece();

    fireEvent.click(screen.getByTestId('social-piece-approve'));
    const accept = await screen.findByTestId('social-approve-accept');
    expect((accept as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('social-approve-modal').textContent).toContain('your decision as the owner');

    fireEvent.change(screen.getByTestId('social-approve-input'), { target: { value: '  approved as is ' } });
    fireEvent.click(accept);

    await waitFor(() => expect(client.approveSocialPiece).toHaveBeenCalledWith('p1', 'approved as is'));
    await waitFor(() => expect(screen.queryByTestId('social-approve-modal')).toBeNull());
  });

  it('does not offer to approve a piece that is already approved or not rendered', async () => {
    renderPage([socialPiece({ status: 'approved' })]);
    await openFirstPiece();
    expect((screen.getByTestId('social-piece-approve') as HTMLButtonElement).disabled).toBe(true);
  });

  it('deletes only after confirming', async () => {
    const client = renderPage([socialPiece()]);
    await openFirstPiece();

    fireEvent.click(screen.getByTestId('social-piece-delete'));
    expect(client.deleteSocialPiece).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByTestId('social-delete-modal-accept'));

    await waitFor(() => expect(client.deleteSocialPiece).toHaveBeenCalledWith('p1'));
    await waitFor(() => expect(screen.queryByTestId('social-piece-viewer')).toBeNull());
  });

  it('shows the error of a failed action', async () => {
    renderPage([socialPiece()], {
      renderSocialPiece: vi.fn().mockRejectedValue(new RenderApiError('SOCIAL_RENDER_FAILED', 'chrome missing', 500, null)),
    });
    await openFirstPiece();

    fireEvent.click(screen.getByTestId('social-piece-render'));

    expect(await screen.findByText('SOCIAL_RENDER_FAILED')).toBeTruthy();
  });

  it('explains there are no brands', async () => {
    renderPage([], { listBrands: vi.fn().mockResolvedValue([]) });

    expect(await screen.findByText('There are no brands yet. Create one in "Brands" first.')).toBeTruthy();
  });

  it('shows the social videos of the folder as cards and filters cards by network (FIX-e-burgos-143)', async () => {
    const client = renderPage(
      [socialPiece(), socialPiece({ id: 'li', title: 'LinkedIn post', format: { ...socialPiece().format, network: 'linkedin' } })],
      {
        listPublishableVideos: vi.fn().mockResolvedValue([
          publishableVideo(),
          publishableVideo({ slug: 'solo-youtube', targetNetworks: ['youtube'] }),
          publishableVideo({ slug: 'otra-marca', brand: 'beta' }),
        ]),
      },
      'esteban-burgos',
    );

    const videoCard = await screen.findByTestId('social-video-card');
    expect(client.listPublishableVideos).toHaveBeenCalledWith('esteban-burgos');
    expect(screen.getAllByTestId('social-video-card')).toHaveLength(1);
    expect(videoCard.textContent).toContain('Instagram · Facebook · 9:16 · 24 s');
    expect(videoCard.textContent).toContain('Not scheduled');
    await waitFor(() => expect(screen.getByTestId('network-filter-all').textContent).toContain('3'));

    fireEvent.click(screen.getByTestId('network-filter-linkedin'));
    await waitFor(() => expect(screen.queryByTestId('social-video-card')).toBeNull());
    expect(screen.getAllByTestId('social-piece-card')).toHaveLength(1);
    expect(screen.getByText('LinkedIn post')).toBeTruthy();

    fireEvent.click(screen.getByTestId('network-filter-facebook'));
    await waitFor(() => expect(screen.getByTestId('social-video-card')).toBeTruthy());
    expect(screen.queryAllByTestId('social-piece-card')).toHaveLength(0);
  });
});

describe('SocialPage brand rules', () => {
  const social: BrandSocial = {
    slogan: 'Tu vidriera, siempre viva',
    whatsapp: { number: '11 3802-5216', link: 'https://wa.me/5491138025216' },
    crossPost: [{ from: 'instagram', to: 'facebook' }],
    weeklyTargets: [{ network: 'instagram', count: 3, videos: null, formats: [] }],
    rules: { never: ['gratis para siempre'], noPromise: ['resultados garantizados'], notes: ['Hablar de vos'] },
    reels: { maxSeconds: 30, structure: ['Gancho', 'Dolor', 'Cierre'], voice: 'Malena' },
  };

  function renderWithRules(brandSocial: BrandSocial | undefined) {
    return renderPage([], { listBrands: vi.fn().mockResolvedValue([socialBrand({ social: brandSocial })]) });
  }

  it('shows the rules of the brand: slogan, whatsapp, targets, cross-post, never say, no promise, notes and reels', async () => {
    renderWithRules(social);

    const panel = await screen.findByTestId('brand-rules-panel');

    expect(within(panel).getByTestId('brand-rules-slogan').textContent).toContain('Tu vidriera, siempre viva');
    expect(within(panel).getByRole('link', { name: '11 3802-5216' }).getAttribute('href')).toBe('https://wa.me/5491138025216');
    expect(within(panel).getByTestId('brand-rules-weekly').textContent).toContain('Instagram: 3 per week');
    expect(within(panel).getByTestId('brand-rules-cross-post').textContent).toContain('Instagram → Facebook');
    expect(within(panel).getByTestId('brand-rules-never').textContent).toContain('gratis para siempre');
    expect(within(panel).getByTestId('brand-rules-no-promise').textContent).toContain('resultados garantizados');
    expect(within(panel).getByTestId('brand-rules-notes').textContent).toContain('Hablar de vos');
    expect(within(panel).getByTestId('brand-rules-reels').textContent).toContain('Up to 30 seconds');
    expect(within(panel).queryByTestId('brand-rules-toggle')).toBeNull();
  });

  it('collapses a long list of rules and expands it on demand', async () => {
    renderWithRules({ ...social, rules: { ...social.rules, never: ['a', 'b', 'c', 'd', 'e', 'f'] } });

    const panel = await screen.findByTestId('brand-rules-panel');
    expect(panel.getAttribute('data-expanded')).toBe('false');
    expect(within(panel).queryByTestId('brand-rules-never')).toBeNull();

    fireEvent.click(within(panel).getByTestId('brand-rules-toggle'));

    expect(panel.getAttribute('data-expanded')).toBe('true');
    expect(within(panel).getByTestId('brand-rules-never').textContent).toContain('f');
  });

  it('shows no panel when the brand has no rules', async () => {
    renderWithRules(undefined);

    await screen.findByTestId('social-empty');

    expect(screen.queryByTestId('brand-rules-panel')).toBeNull();
  });
});
