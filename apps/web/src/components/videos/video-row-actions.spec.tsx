import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { chooseOption, selectTrigger } from '../../test-support/select';
import { VideoRowActions } from './video-row-actions';
import { RenderApiError } from '../../api/render-api-error';
import { RenderApiProvider } from '../../api/render-api-context';
import type { ProjectSummary, VideoFolder, VideoPlacement } from '../../api/render-api-types';
import type { RenderApiClient } from '../../api/render-api-client';

const VIDEO: ProjectSummary = {
  slug: 'editar-campana',
  layout: { raw: true, catalog: true, timeline: false, edl: false, out: false },
};

const UNASSIGNED_LABEL = 'No folder';

const FOLDERS: VideoFolder[] = [
  { id: 'display-ads', name: 'Display Ads', categories: [{ id: 'campanas', name: 'Campañas' }] },
  { id: 'tutoriales', name: 'Tutoriales', categories: [] },
];

const UNPLACED: VideoPlacement = { folderId: null, categoryId: null, archived: false };

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

function renderCard(
  client: Partial<RenderApiClient>,
  placement: VideoPlacement = UNPLACED,
  onChanged = vi.fn(),
  video: ProjectSummary = VIDEO,
) {
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <MemoryRouter>
        <LocationProbe />
        <VideoRowActions video={video} placement={placement} folders={FOLDERS} onChanged={onChanged} />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return onChanged;
}

function openMenu(): void {
  fireEvent.click(screen.getByTestId('video-card-menu-open'));
}

describe('VideoRowActions', () => {
  it('opens the video on its workspace from the menu', () => {
    renderCard({});
    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-open-video'));
    expect(screen.getByTestId('location').textContent).toBe('/projects/editar-campana');
  });

  it('opens a motion project on its Motion page', () => {
    renderCard({}, UNPLACED, vi.fn(), { ...VIDEO, mode: 'motion' });
    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-open-video'));
    expect(screen.getByTestId('location').textContent).toBe('/projects/editar-campana/motion');
  });

  it('disables play, with a reason, while the video has no finished render', () => {
    renderCard({});
    const play = screen.getByTestId('video-play') as HTMLButtonElement;
    expect(play.disabled).toBe(true);
    expect(play.getAttribute('title')).toBe('This video has no finished render yet.');
  });

  it('plays the newest finished render in a modal', async () => {
    const listGenerated = vi.fn().mockResolvedValue({
      slug: 'editar-campana',
      roots: ['out'],
      files: [
        { path: 'out/viejo.mp4', sizeBytes: 1, modifiedAtMs: 1000 },
        { path: 'out/nuevo.mp4', sizeBytes: 1, modifiedAtMs: 2000 },
      ],
    });
    renderCard({ listGenerated }, UNPLACED, vi.fn(), { ...VIDEO, layout: { ...VIDEO.layout, out: true } });

    fireEvent.click(screen.getByTestId('video-play'));

    const player = (await screen.findByTestId('video-player')) as HTMLVideoElement;
    expect(player.getAttribute('src')).toBe('/api/projects/editar-campana/files/out/nuevo.mp4');
    expect(player.hasAttribute('controls')).toBe(true);
    expect(player.autoplay).toBe(true);
    fireEvent.click(screen.getByTestId('video-player-close'));
    expect(screen.queryByTestId('video-player-modal')).toBeNull();
  });

  it('says so when the render is not on disk anymore', async () => {
    const listGenerated = vi.fn().mockResolvedValue({ slug: 'editar-campana', roots: [], files: [] });
    renderCard({ listGenerated }, UNPLACED, vi.fn(), { ...VIDEO, layout: { ...VIDEO.layout, out: true } });

    fireEvent.click(screen.getByTestId('video-play'));

    expect(await screen.findByTestId('video-player-empty')).toBeTruthy();
    expect(screen.queryByTestId('video-player')).toBeNull();
  });

  it('keeps the menu closed until the three dots are pressed', () => {
    renderCard({});

    expect(screen.queryByTestId('video-card-menu')).toBeNull();
    openMenu();
    expect(screen.getByTestId('video-card-menu')).toBeTruthy();
  });

  it('offers open, assign, target networks, archive and delete, and nothing else', () => {
    renderCard({});
    openMenu();

    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Open',
      'Assign to a folder',
      'Target networks',
      'Archive',
      'Delete permanently',
    ]);
  });

  it('offers to restore instead of archive when the video is already archived', () => {
    renderCard({}, { folderId: null, categoryId: null, archived: true });
    openMenu();

    expect(screen.getByTestId('video-card-menu-archive').textContent).toBe('Restore');
  });

  it('opens a modal for each option, never acting straight from the menu', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    expect(screen.getByTestId('assign-video-modal').getAttribute('role')).toBe('dialog');
    fireEvent.click(screen.getByTestId('assign-video-cancel'));

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-archive'));
    expect(screen.getByTestId('archive-video-modal').getAttribute('role')).toBe('dialog');
    fireEvent.click(screen.getByTestId('archive-video-cancel'));

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-delete'));
    expect(screen.getByTestId('delete-video-modal').getAttribute('role')).toBe('dialog');
  });

  it('closes the menu once an option is chosen', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));

    expect(screen.queryByTestId('video-card-menu')).toBeNull();
  });
});

describe('assign modal', () => {
  it('writes the folder and the category the user picked, and reports the change', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    const onChanged = renderCard({ putVideoPlacement });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    chooseOption(screen.getByTestId('assign-video-folder'), 'Display Ads');
    chooseOption(screen.getByTestId('assign-video-category'), 'Campañas');
    fireEvent.click(screen.getByTestId('assign-video-submit'));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
      folderId: 'display-ads',
      categoryId: 'campanas',
      archived: false,
    });
  });

  it('sends the video back to no project when the empty option is picked', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    renderCard({ putVideoPlacement }, { folderId: 'display-ads', categoryId: 'campanas', archived: false });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    chooseOption(screen.getByTestId('assign-video-folder'), UNASSIGNED_LABEL);
    fireEvent.click(screen.getByTestId('assign-video-submit'));

    await waitFor(() =>
      expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
        folderId: null,
        categoryId: null,
        archived: false,
      }),
    );
  });

  it('drops the stale category when the folder changes, so it never sends a mismatch', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    renderCard({ putVideoPlacement }, { folderId: 'display-ads', categoryId: 'campanas', archived: false });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    chooseOption(screen.getByTestId('assign-video-folder'), 'Tutoriales');
    fireEvent.click(screen.getByTestId('assign-video-submit'));

    await waitFor(() =>
      expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
        folderId: 'tutoriales',
        categoryId: null,
        archived: false,
      }),
    );
  });

  it('keeps the archived flag untouched while only the folder moves', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    renderCard({ putVideoPlacement }, { folderId: null, categoryId: null, archived: true });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    chooseOption(screen.getByTestId('assign-video-folder'), 'Tutoriales');
    fireEvent.click(screen.getByTestId('assign-video-submit'));

    await waitFor(() =>
      expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
        folderId: 'tutoriales',
        categoryId: null,
        archived: true,
      }),
    );
  });

  it('says where to create a category when the chosen folder has none', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    chooseOption(screen.getByTestId('assign-video-folder'), 'Tutoriales');

    expect(screen.getByTestId('assign-video-no-categories')).toBeTruthy();
    expect((selectTrigger(screen.getByTestId('assign-video-category')) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the typed service error and leaves the modal open', async () => {
    const putVideoPlacement = vi
      .fn()
      .mockRejectedValue(new RenderApiError('FOLDER_NOT_FOUND', 'gone', null, null));
    const onChanged = renderCard({ putVideoPlacement });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-assign'));
    fireEvent.click(screen.getByTestId('assign-video-submit'));

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('FOLDER_NOT_FOUND'));
    expect(screen.getByTestId('assign-video-modal')).toBeTruthy();
    expect(onChanged).not.toHaveBeenCalled();
  });
});

describe('archive modal', () => {
  it('archives without moving the video out of its folder', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    const onChanged = renderCard(
      { putVideoPlacement },
      { folderId: 'display-ads', categoryId: 'campanas', archived: false },
    );

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-archive'));
    fireEvent.click(screen.getByTestId('archive-video-submit'));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
      folderId: 'display-ads',
      categoryId: 'campanas',
      archived: true,
    });
  });

  it('promises that archiving deletes nothing', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-archive'));

    expect(screen.getByTestId('archive-video-modal').textContent).toContain('nothing is deleted');
  });

  it('restores an archived video', async () => {
    const putVideoPlacement = vi.fn().mockResolvedValue({ slug: VIDEO.slug, placement: UNPLACED });
    renderCard({ putVideoPlacement }, { folderId: 'display-ads', categoryId: null, archived: true });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-archive'));
    fireEvent.click(screen.getByTestId('archive-video-submit'));

    await waitFor(() =>
      expect(putVideoPlacement).toHaveBeenCalledWith('editar-campana', {
        folderId: 'display-ads',
        categoryId: null,
        archived: false,
      }),
    );
  });
});

describe('delete modal', () => {
  it('keeps the button disabled until the slug is typed back', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-delete'));

    const submit = screen.getByTestId('delete-video-submit') as HTMLButtonElement;
    expect(submit.disabled).toBe(true);

    fireEvent.change(screen.getByTestId('delete-video-confirmation'), { target: { value: 'editar' } });
    expect(submit.disabled).toBe(true);

    fireEvent.change(screen.getByTestId('delete-video-confirmation'), {
      target: { value: 'editar-campana' },
    });
    expect(submit.disabled).toBe(false);
  });

  it('spells out the three directories it removes before deleting anything', () => {
    renderCard({});

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-delete'));

    const modal = screen.getByTestId('delete-video-modal');
    expect(modal.textContent).toContain('cannot be undone');
    expect(modal.textContent).toContain('raw/');
    expect(modal.textContent).toContain('work/');
    expect(modal.textContent).toContain('out/');
  });

  it('deletes the video once the name matches', async () => {
    const deleteVideo = vi.fn().mockResolvedValue({ slug: VIDEO.slug, deleted: true });
    const onChanged = renderCard({ deleteVideo });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-delete'));
    fireEvent.change(screen.getByTestId('delete-video-confirmation'), {
      target: { value: 'editar-campana' },
    });
    fireEvent.click(screen.getByTestId('delete-video-submit'));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(deleteVideo).toHaveBeenCalledWith('editar-campana');
  });

  it('points out that an archived video is already out of the way', () => {
    renderCard({}, { folderId: null, categoryId: null, archived: true });

    openMenu();
    fireEvent.click(screen.getByTestId('video-card-menu-delete'));

    expect(screen.getByTestId('delete-video-archived-note')).toBeTruthy();
  });
});
