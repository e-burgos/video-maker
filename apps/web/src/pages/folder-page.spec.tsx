import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { selectedName } from '../test-support/select';
import { FolderPage } from './folder-page';
import { ShellToolbar } from '../components/shell/shell-toolbar';
import { ToolbarActionProvider } from '../components/shell/toolbar-action-provider';
import { RenderApiProvider } from '../api/render-api-context';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import type { RenderApiClient } from '../api/render-api-client';

function project(slug: string, layout: Partial<ProjectSummary['layout']> = {}, extra: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    slug,
    layout: { raw: true, catalog: false, timeline: false, edl: false, out: false, ...layout },
    ...extra,
  };
}

const ORGANIZATION: VideoOrganization = {
  folders: [
    {
      id: 'display-ads',
      name: 'Display Ads',
      categories: [
        { id: 'campanas', name: 'Campañas' },
        { id: 'reportes', name: 'Reportes' },
      ],
    },
    { id: 'otra', name: 'Otra', categories: [] },
  ],
  videos: {
    'editar-campana': { folderId: 'display-ads', categoryId: 'campanas', archived: false },
    'linea-de-tiempo': { folderId: 'display-ads', categoryId: 'reportes', archived: false },
    'guardado-viejo': { folderId: 'display-ads', categoryId: 'campanas', archived: true },
    'en-otra': { folderId: 'otra', categoryId: null, archived: false },
  },
};

const VIDEOS = [
  project('editar-campana', { out: true }, { mode: 'motion' }),
  project('linea-de-tiempo', { catalog: true, timeline: true }),
  project('guardado-viejo'),
  project('en-otra'),
  project('suelto'),
];

function renderPage(path: string, client: Partial<RenderApiClient> = {}, organization: VideoOrganization = ORGANIZATION) {
  const api = {
    listProjects: vi.fn().mockResolvedValue(VIDEOS),
    getOrganization: vi.fn().mockResolvedValue(organization),
    listBrands: vi.fn().mockResolvedValue([]),
    listGenerated: vi.fn().mockResolvedValue({ slug: 'x', roots: [], files: [] }),
    listAssets: vi.fn().mockResolvedValue({ slug: 'x', source: 'catalog', assets: [], probeFailures: [] }),
    listPublishableVideos: vi.fn().mockResolvedValue([]),
    ...client,
  };
  const entry = path.includes('?') || path.endsWith('/unassigned') ? path : `${path}?tab=videos`;
  render(
    <RenderApiProvider client={api as unknown as RenderApiClient}>
      <MemoryRouter initialEntries={[entry]}>
        <ToolbarActionProvider>
          <ShellToolbar title="My videos" subtitle={null} />
          <Routes>
            <Route path="/" element={<p data-testid="home">home</p>} />
            <Route path="/folders/:folderId" element={<FolderPage />} />
          </Routes>
          <LocationProbe />
        </ToolbarActionProvider>
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return api;
}

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

async function ready(): Promise<void> {
  await waitFor(() => expect(screen.getByTestId('videos-table')).toBeTruthy());
}

function visibleSlugs(): string[] {
  return screen
    .getAllByTestId('table-row')
    .map((row) => row.getAttribute('data-row-id') ?? '');
}

describe('FolderPage', () => {
  it('names the folder, counts its live videos and links back to My videos', async () => {
    renderPage('/folders/display-ads');
    await ready();

    expect(screen.getByTestId('folder-title').textContent).toContain('Display Ads');
    expect(screen.getByTestId('folder-count').textContent).toBe('(2)');
    expect(screen.getByRole('link', { name: 'Back to My videos' }).getAttribute('href')).toBe('/');
  });

  it('lists only the videos of this folder, with title, slug, category, type and status', async () => {
    renderPage('/folders/display-ads');
    await ready();

    expect(visibleSlugs()).toEqual(['editar-campana', 'linea-de-tiempo']);
    const row = screen.getByRole('row', { name: 'editar-campana' });
    await waitFor(() => expect(within(row).getByText('Campañas')).toBeTruthy());
    expect(within(row).getByText('Editar campana')).toBeTruthy();
    expect(within(row).getByText('Motion graphics')).toBeTruthy();
    expect(within(row).getByText('Video ready')).toBeTruthy();
    expect(within(screen.getByRole('row', { name: 'linea-de-tiempo' })).getByText('Cut ready')).toBeTruthy();
  });

  it('filters by category with the searcher and clears with All categories', async () => {
    renderPage('/folders/display-ads');
    await ready();

    const searcher = screen.getByTestId('category-searcher');
    fireEvent.focus(searcher);
    const listbox = await screen.findByRole('listbox');
    const options = within(listbox).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['All categories2 videos', 'Campañas1 videos', 'Reportes1 videos']);

    fireEvent.change(searcher, { target: { value: 'Repo' } });
    fireEvent.click(await screen.findByRole('option', { name: /Reportes/ }));
    await waitFor(() => expect(visibleSlugs()).toEqual(['linea-de-tiempo']));
    expect((screen.getByTestId('category-searcher') as HTMLInputElement).value).toBe('Reportes');
    await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull());

    fireEvent.change(screen.getByTestId('category-searcher'), { target: { value: '' } });
    fireEvent.focus(screen.getByTestId('category-searcher'));
    fireEvent.click(await screen.findByRole('option', { name: /All categories/ }));
    await waitFor(() => expect(visibleSlugs()).toEqual(['editar-campana', 'linea-de-tiempo']));
  });

  it('filters the videos by network, from the declared networks and the schedule (FIX-e-burgos-143)', async () => {
    renderPage('/folders/display-ads', {
      listProjects: vi.fn().mockResolvedValue([
        project('editar-campana', { out: true }, { mode: 'motion', targetNetworks: ['instagram', 'facebook'] }),
        project('linea-de-tiempo', { catalog: true, timeline: true }),
        project('guardado-viejo'),
      ]),
      listPublishableVideos: vi.fn().mockResolvedValue([
        { slug: 'linea-de-tiempo', title: 'Línea', brand: null, file: 'out/video.mp4', width: 1080, height: 1920, durationSec: 30, renderedAt: null, networks: [], placements: [], mode: 'footage', targetNetworks: ['linkedin'], scheduleStatus: 'scheduled', youtube: null },
      ]),
    });
    await ready();

    await waitFor(() => expect(screen.getByTestId('network-filter-linkedin')).toBeTruthy());
    expect(screen.getByTestId('network-filter-all').textContent).toContain('2');
    expect(screen.getByTestId('network-filter-instagram').textContent).toContain('1');

    fireEvent.click(screen.getByTestId('network-filter-instagram'));
    await waitFor(() => expect(visibleSlugs()).toEqual(['editar-campana']));

    fireEvent.click(screen.getByTestId('network-filter-linkedin'));
    await waitFor(() => expect(visibleSlugs()).toEqual(['linea-de-tiempo']));

    fireEvent.click(screen.getByTestId('network-filter-all'));
    await waitFor(() => expect(visibleSlugs()).toEqual(['editar-campana', 'linea-de-tiempo']));
  });

  it('keeps archived videos behind a toggle', async () => {
    renderPage('/folders/display-ads');
    await ready();

    expect(screen.queryByRole('row', { name: 'guardado-viejo' })).toBeNull();
    fireEvent.click(screen.getByTestId('archived-toggle'));
    await waitFor(() => expect(screen.getByRole('row', { name: 'guardado-viejo' })).toBeTruthy());
    expect(within(screen.getByRole('row', { name: 'guardado-viejo' })).getByTestId('video-row-archived-badge')).toBeTruthy();
  });

  it('disables play for a video without a finished render and enables it for one with a render', async () => {
    renderPage('/folders/display-ads');
    await ready();

    await waitFor(() => expect(screen.getAllByTestId('video-play')).toHaveLength(2));
    const [withRender, withoutRender] = screen.getAllByTestId('video-play') as HTMLButtonElement[];
    expect(withRender?.disabled).toBe(false);
    expect(withoutRender?.disabled).toBe(true);
    expect(withoutRender?.getAttribute('title')).toBe('This video has no finished render yet.');
  });

  it('plays the finished render from the row', async () => {
    const listGenerated = vi.fn().mockImplementation(async (slug: string) => ({
      slug,
      roots: ['out'],
      files: [{ path: 'out/final.mp4', sizeBytes: 1, modifiedAtMs: 5 }],
    }));
    renderPage('/folders/display-ads', { listGenerated });
    await ready();

    await waitFor(() => expect(screen.getAllByTestId('video-play').length).toBeGreaterThan(0));
    fireEvent.click(within(screen.getByRole('row', { name: 'editar-campana' })).getByTestId('video-play'));

    const player = (await screen.findByTestId('video-player')) as HTMLVideoElement;
    expect(player.getAttribute('src')).toBe('/api/projects/editar-campana/files/out/final.mp4');
  });

  it('keeps the player open while the folder reloads in the background', async () => {
    const listProjects = vi.fn().mockImplementation(async () => VIDEOS.map((video) => ({ ...video })));
    const listGenerated = vi.fn().mockImplementation(async (slug: string) => ({
      slug,
      roots: ['out'],
      files: [{ path: 'out/final.mp4', sizeBytes: 1, modifiedAtMs: 5 }],
    }));
    const getOrganization = vi.fn().mockImplementation(async () => structuredClone(ORGANIZATION));
    renderPage('/folders/display-ads', { listProjects, listGenerated, getOrganization });
    await ready();
    await waitFor(() => expect(screen.getAllByTestId('video-play').length).toBeGreaterThan(0));
    fireEvent.click(within(screen.getByRole('row', { name: 'editar-campana' })).getByTestId('video-play'));
    const player = await screen.findByTestId('video-player');
    const callsBefore = listProjects.mock.calls.length;

    fireEvent.focus(window);

    await waitFor(() => expect(listProjects.mock.calls.length).toBeGreaterThan(callsBefore));
    await waitFor(() => expect(screen.getAllByTestId('video-play').length).toBeGreaterThan(0));
    expect(screen.getByTestId('video-player')).toBe(player);
  });

  it('opens a video on its workspace when its row is clicked', async () => {
    renderPage('/folders/display-ads');
    await ready();

    fireEvent.click(screen.getByRole('row', { name: 'editar-campana' }));

    expect(screen.getByTestId('location').textContent).toBe('/projects/editar-campana/motion');
  });

  it('does not open the video when a row button is pressed', async () => {
    renderPage('/folders/display-ads');
    await ready();

    await waitFor(() => expect(screen.getAllByTestId('video-card-menu-open').length).toBe(2));
    fireEvent.click(within(screen.getByRole('row', { name: 'editar-campana' })).getByTestId('video-card-menu-open'));

    expect(screen.getByTestId('location').textContent).toBe('/folders/display-ads');
    expect(screen.getByTestId('video-card-menu')).toBeTruthy();
  });

  it('creates a new video with this folder preselected', async () => {
    renderPage('/folders/display-ads');
    await ready();

    fireEvent.click(screen.getByTestId('toolbar-action'));

    await waitFor(() => expect(selectedName(screen.getByLabelText('Folder'))).toBe('Display Ads'));
  });

  it('shows the videos without folder under the unassigned id', async () => {
    renderPage('/folders/unassigned');
    await ready();

    expect(screen.getByTestId('folder-title').textContent).toContain('No folder');
    expect(visibleSlugs()).toEqual(['suelto']);
    expect(screen.queryByTestId('folder-menu-open')).toBeNull();
  });

  it('explains an empty folder', async () => {
    renderPage('/folders/otra', {}, { folders: ORGANIZATION.folders, videos: {} });

    await waitFor(() => expect(screen.getByTestId('folder-empty')).toBeTruthy());
  });

  it('says the folder does not exist and offers the way back', async () => {
    renderPage('/folders/inexistente');

    await waitFor(() => expect(screen.getByTestId('folder-not-found')).toBeTruthy());
    expect(within(screen.getByTestId('folder-not-found')).getByRole('link').getAttribute('href')).toBe('/');
  });

  it('goes back to My videos once the folder is deleted', async () => {
    const deleteFolder = vi.fn().mockResolvedValue({ folders: [], videos: {} });
    renderPage('/folders/display-ads', { deleteFolder });
    await ready();

    fireEvent.click(screen.getByTestId('folder-menu-open'));
    fireEvent.click(screen.getByTestId('folder-delete'));
    fireEvent.click(screen.getByTestId('folder-delete-accept'));

    await waitFor(() => expect(screen.getByTestId('home')).toBeTruthy());
    expect(deleteFolder).toHaveBeenCalledWith('display-ads');
  });
});

describe('FolderPage as a project', () => {
  const OVERVIEW = {
    folder: { id: 'display-ads', name: 'Display Ads', brands: ['displayads'], categories: [] },
    videos: { total: 2, byCategory: {}, byMode: {}, recent: [] },
    youtube: {
      publishedCount: 1,
      recent: [{ slug: 'editar-campana', title: 'Campaign reel', url: 'https://youtu.be/x', publishedAt: '2026-12-01T10:00:00Z' }],
      scheduled: [],
      queued: [],
    },
    social: {
      piecesByStatus: { 'in-review': 1 },
      recentPieces: [{ id: 'p1', title: 'Store hours', brand: 'displayads', format: 'instagram-post', status: 'in-review', scheduledAt: null, scheduleStatus: null }],
      upcoming: [],
      links: [],
    },
  };

  it('opens on the overview with the project numbers, its publications and its pieces', async () => {
    renderPage('/folders/display-ads?tab=overview', { getFolderOverview: vi.fn().mockResolvedValue(OVERVIEW) });

    await waitFor(() => expect(screen.getByTestId('project-overview').textContent).toContain('Campaign reel'));
    expect(screen.getByTestId('project-stat-published').textContent).toContain('1');
    expect(screen.getByTestId('project-pieces').textContent).toContain('Store hours');
    expect(screen.queryByTestId('videos-table')).toBeNull();
  });

  it('switches to the videos from the tabs', async () => {
    renderPage('/folders/display-ads?tab=overview', { getFolderOverview: vi.fn().mockResolvedValue(OVERVIEW) });

    await waitFor(() => expect(screen.getByTestId('project-tab-videos')).toBeTruthy());
    fireEvent.click(screen.getByTestId('project-tab-videos'));

    await waitFor(() => expect(screen.getByTestId('videos-table')).toBeTruthy());
  });
});
