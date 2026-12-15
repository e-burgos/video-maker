import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { chooseOption } from '../test-support/select';
import { ProjectsPage } from './projects-page';
import { ShellToolbar } from '../components/shell/shell-toolbar';
import { ToolbarActionProvider } from '../components/shell/toolbar-action-provider';
import { RenderApiError } from '../api/render-api-error';
import { RenderApiProvider } from '../api/render-api-context';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import type { RenderApiClient } from '../api/render-api-client';

function project(slug: string, layout: Partial<ProjectSummary['layout']> = {}): ProjectSummary {
  return {
    slug,
    layout: { raw: true, catalog: false, timeline: false, edl: false, out: false, ...layout },
  };
}

const EMPTY_ORGANIZATION: VideoOrganization = { folders: [], videos: {} };

const DISPLAY_ADS: VideoOrganization = {
  folders: [
    { id: 'display-ads', name: 'Display Ads', categories: [{ id: 'campanas', name: 'Campañas' }] },
  ],
  videos: {
    'editar-campana': { folderId: 'display-ads', categoryId: 'campanas', archived: false },
    'linea-de-tiempo': { folderId: 'display-ads', categoryId: null, archived: false },
  },
};

const OVERVIEW = {
  folder: DISPLAY_ADS.folders[0],
  videos: { total: 2, byCategory: {}, byMode: {}, recent: [] },
  youtube: { publishedCount: 3, recent: [], scheduled: [], queued: [] },
  social: { piecesByStatus: { 'in-review': 2, approved: 1 }, recentPieces: [], upcoming: [], links: [] },
};

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname}</p>;
}

function renderPage(client: Partial<RenderApiClient>) {
  const withDefaults = {
    listBrands: vi.fn().mockResolvedValue([]),
    getFolderOverview: vi.fn().mockResolvedValue(OVERVIEW),
    listGenerated: vi.fn().mockResolvedValue({ slug: 'any', roots: [], files: [] }),
    listAssets: vi.fn().mockResolvedValue({ slug: 'any', source: 'catalog', assets: [], probeFailures: [] }),
    ...client,
  };
  render(
    <RenderApiProvider client={withDefaults as RenderApiClient}>
      <MemoryRouter>
        <ToolbarActionProvider>
          <ShellToolbar title="My videos" subtitle={null} />
          <Routes>
            <Route path="/" element={<ProjectsPage />} />
            <Route path="/folders/:folderId" element={<p data-testid="folder-route">folder</p>} />
          </Routes>
          <LocationProbe />
        </ToolbarActionProvider>
      </MemoryRouter>
    </RenderApiProvider>,
  );
}

function folderRow(label: string): HTMLElement {
  return screen.getByRole('link', { name: `Open the folder ${label}` });
}

function figure(card: HTMLElement, testId: string): string | null {
  return within(within(card).getByTestId(testId)).getByTestId('project-card-value').textContent;
}

describe('ProjectsPage', () => {
  it('lists the projects as cards, not the videos', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('smoke-ingest', { catalog: true, timeline: true })]),
      getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    expect(screen.getByText('No folder')).toBeTruthy();
    expect(screen.queryByText('smoke-ingest')).toBeNull();
    expect(screen.queryByTestId('video-card')).toBeNull();
    expect(screen.queryByTestId('folder-chip')).toBeNull();
  });

  it('shows each project with its live videos and its last update', async () => {
    renderPage({
      listProjects: vi
        .fn()
        .mockResolvedValue([project('editar-campana'), project('linea-de-tiempo'), project('suelto')]),
      getOrganization: vi.fn().mockResolvedValue(DISPLAY_ADS),
      listGenerated: vi.fn().mockImplementation(async (slug: string) => ({
        slug,
        roots: ['out'],
        files: [{ path: 'out/final.mp4', sizeBytes: 1, modifiedAtMs: slug === 'editar-campana' ? Date.UTC(2026, 8, 24, 12) : 1000 }],
      })),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    const folder = folderRow('Display Ads');
    expect(figure(folder, 'project-card-videos')).toBe('2');
    await waitFor(() => expect(folder.textContent).toContain('24'));
    expect(figure(folderRow('No folder'), 'project-card-videos')).toBe('1');
  });

  it('adds the published videos and the social pieces of each project', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('editar-campana')]),
      getOrganization: vi.fn().mockResolvedValue(DISPLAY_ADS),
    });

    await waitFor(() => expect(figure(folderRow('Display Ads'), 'project-card-published')).toBe('3'));
    expect(figure(folderRow('Display Ads'), 'project-card-pieces')).toBe('3');
  });

  it('has a No folder row only when some video has no folder', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('editar-campana')]),
      getOrganization: vi.fn().mockResolvedValue(DISPLAY_ADS),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    expect(folderRow('Display Ads')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Open the folder No folder' })).toBeNull();
  });

  it('opens the folder page when a row is clicked', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('editar-campana'), project('suelto')]),
      getOrganization: vi.fn().mockResolvedValue(DISPLAY_ADS),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    fireEvent.click(folderRow('Display Ads'));
    expect(screen.getByTestId('location').textContent).toBe('/folders/display-ads');
    expect(screen.getByTestId('folder-route')).toBeTruthy();
  });

  it('opens the No folder bucket under the unassigned id, from its link too', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('suelto')]),
      getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    const link = screen.getByRole('link', { name: 'Open the folder No folder' });
    expect(link.getAttribute('href')).toBe('/folders/unassigned');
    fireEvent.click(link);
    expect(screen.getByTestId('location').textContent).toBe('/folders/unassigned');
  });

  it('keeps every folder visible when the account has zero videos, instead of the generic empty state', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([]),
      getOrganization: vi.fn().mockResolvedValue({ folders: DISPLAY_ADS.folders, videos: {} }),
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    expect(figure(folderRow('Display Ads'), 'project-card-videos')).toBe('0');
    expect(screen.queryByText(/No videos yet/u)).toBeNull();
  });

  it('says the store is empty instead of showing an empty table', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([]),
      getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION),
    });

    await waitFor(() => expect(screen.getByText(/No videos yet/u)).toBeTruthy());
    expect(screen.queryByTestId('project-cards')).toBeNull();
  });

  it('shows the typed error and retries the listing on demand', async () => {
    const listProjects = vi
      .fn()
      .mockRejectedValueOnce(new RenderApiError('SERVICE_UNREACHABLE', 'down', null, null))
      .mockResolvedValueOnce([project('demo')]);
    renderPage({ listProjects, getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION) });

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('SERVICE_UNREACHABLE'));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
  });

  it('refreshes the listing after a video is created', async () => {
    const listProjects = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([project('fresh-one')]);
    renderPage({
      listProjects,
      getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION),
      createProject: vi.fn().mockResolvedValue({ slug: 'fresh-one' }),
    });

    await waitFor(() => expect(screen.getByText(/No videos yet/u)).toBeTruthy());
    fireEvent.click(screen.getByTestId('toolbar-action'));
    fireEvent.change(screen.getByLabelText('Video name'), { target: { value: 'fresh-one' } });
    chooseOption(screen.getByLabelText('Folder'), 'New folder…');
    fireEvent.change(screen.getByLabelText('New folder name'), { target: { value: 'Clientes' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Reels' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create video' }));

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    expect(listProjects).toHaveBeenCalledTimes(2);
  });

  it('creates a folder and reloads both the videos and the organization', async () => {
    const getOrganization = vi
      .fn()
      .mockResolvedValueOnce(EMPTY_ORGANIZATION)
      .mockResolvedValueOnce({ folders: DISPLAY_ADS.folders, videos: {} });
    const createFolder = vi.fn().mockResolvedValue({ id: 'display-ads', name: 'Display Ads', categories: [] });

    renderPage({
      listProjects: vi.fn().mockResolvedValue([project('suelto')]),
      getOrganization,
      createFolder,
    });

    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
    fireEvent.click(screen.getByTestId('new-folder-open'));
    fireEvent.change(screen.getByTestId('create-folder-name'), { target: { value: 'Display Ads' } });
    fireEvent.click(screen.getByTestId('create-folder-submit'));

    await waitFor(() => expect(folderRow('Display Ads')).toBeTruthy());
    expect(createFolder).toHaveBeenCalledWith('Display Ads');
  });

  it('shows a loading skeleton until the listing arrives and offers a new video from the empty state', async () => {
    renderPage({
      listProjects: vi.fn().mockResolvedValue([]),
      getOrganization: vi.fn().mockResolvedValue(EMPTY_ORGANIZATION),
    });

    expect(screen.getByTestId('videos-skeleton')).toBeTruthy();
    await waitFor(() => expect(screen.getByTestId('empty-new-video')).toBeTruthy());
    fireEvent.click(screen.getByTestId('empty-new-video'));
    expect(screen.getByLabelText('Video name')).toBeTruthy();
  });
});

describe('ProjectsPage search', () => {
  const VIDEOS = [project('editar-campana'), project('linea-de-tiempo'), project('crear-campana-ads'), project('suelto')];

  async function renderSearchable() {
    renderPage({
      listProjects: vi.fn().mockResolvedValue(VIDEOS),
      getOrganization: vi.fn().mockResolvedValue(DISPLAY_ADS),
    });
    await waitFor(() => expect(screen.getByTestId('project-cards')).toBeTruthy());
  }

  it('swaps the folder table for a table of the matching videos across every folder', async () => {
    await renderSearchable();

    fireEvent.change(screen.getByTestId('video-search'), { target: { value: 'campana' } });

    expect(screen.queryByTestId('project-cards')).toBeNull();
    const table = screen.getByTestId('videos-table');
    expect(within(table).getByText('editar-campana')).toBeTruthy();
    expect(within(table).getByText('crear-campana-ads')).toBeTruthy();
    expect(within(table).queryByText('linea-de-tiempo')).toBeNull();
    expect(within(table).getByRole('rowheader', { name: 'Folder' })).toBeTruthy();
    await waitFor(() =>
      expect(within(screen.getByRole('row', { name: 'crear-campana-ads' })).getByText('No folder')).toBeTruthy(),
    );
    expect(within(screen.getByRole('row', { name: 'editar-campana' })).getByText('Display Ads')).toBeTruthy();
  });

  it('matches by title and ignores case', async () => {
    await renderSearchable();

    fireEvent.change(screen.getByTestId('video-search'), { target: { value: 'SUELT' } });

    expect(within(screen.getByTestId('videos-table')).getByText('suelto')).toBeTruthy();
  });

  it('offers to clear a search without matches and brings the folders back', async () => {
    await renderSearchable();

    fireEvent.change(screen.getByTestId('video-search'), { target: { value: 'zzz' } });
    expect(screen.getByTestId('videos-no-results')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(screen.getByTestId('project-cards')).toBeTruthy();
  });
});
