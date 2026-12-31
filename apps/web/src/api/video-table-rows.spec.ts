import { describe, expect, it } from 'vitest';

import {
  categoryCounts,
  categorySummary,
  filterFolderRows,
  folderRowsOf,
  latestOf,
  videoRowsOf,
  videosOfFolder,
} from './video-table-rows';
import { groupVideos } from './video-grouping';
import type { ProjectSummary, VideoOrganization } from './render-api-types';

function video(slug: string): ProjectSummary {
  return { slug, layout: { raw: true, catalog: false, timeline: false, edl: false, out: false } };
}

const ORGANIZATION: VideoOrganization = {
  folders: [
    {
      id: 'da',
      name: 'Display Ads',
      categories: [
        { id: 'camp', name: 'Campañas' },
        { id: 'rep', name: 'Reportes' },
      ],
    },
    { id: 'vacia', name: 'Vacía', categories: [] },
  ],
  videos: {
    uno: { folderId: 'da', categoryId: 'camp', archived: false },
    dos: { folderId: 'da', categoryId: null, archived: false },
    tres: { folderId: 'da', categoryId: 'camp', archived: true },
  },
};

const VIDEOS = [video('uno'), video('dos'), video('tres'), video('suelto')];

describe('folderRowsOf', () => {
  it('counts live videos, lists categories and takes the latest update of each folder', () => {
    const rows = folderRowsOf(groupVideos(VIDEOS, ORGANIZATION), { uno: 100, dos: 300, tres: 900, suelto: 50 });

    expect(rows.map((row) => row.id)).toEqual(['da', 'vacia', 'unassigned']);
    expect(rows[0]).toMatchObject({ videoCount: 2, categoryNames: ['Campañas', 'Reportes'], updatedAtMs: 300 });
    expect(rows[1]).toMatchObject({ videoCount: 0, updatedAtMs: null });
    expect(rows[2]).toMatchObject({ folder: null, videoCount: 1, updatedAtMs: 50 });
  });
});

describe('videoRowsOf', () => {
  it('resolves folder and category names and falls back to no folder', () => {
    const rows = videoRowsOf(VIDEOS, ORGANIZATION, { uno: 10 });

    expect(rows[0]).toMatchObject({ folderId: 'da', folderName: 'Display Ads', categoryName: 'Campañas', updatedAtMs: 10 });
    expect(rows[1]).toMatchObject({ categoryName: null, updatedAtMs: null });
    expect(rows[3]).toMatchObject({ folderId: 'unassigned', folderName: null });
  });
});

describe('folder video filters', () => {
  const rows = videoRowsOf(videosOfFolder(VIDEOS, ORGANIZATION, 'da'), ORGANIZATION, {});

  it('selects the videos of a folder, or of no folder', () => {
    expect(rows.map((row) => row.video.slug)).toEqual(['uno', 'dos', 'tres']);
    expect(videosOfFolder(VIDEOS, ORGANIZATION, 'unassigned').map((item) => item.slug)).toEqual(['suelto']);
  });

  it('hides archived videos unless asked and narrows by category', () => {
    expect(filterFolderRows(rows, { categoryId: null, showArchived: false }).map((row) => row.video.slug)).toEqual([
      'uno',
      'dos',
    ]);
    expect(filterFolderRows(rows, { categoryId: 'camp', showArchived: true }).map((row) => row.video.slug)).toEqual([
      'uno',
      'tres',
    ]);
  });

  it('counts only live videos per category', () => {
    expect(categoryCounts(rows)).toEqual({ camp: 1 });
  });
});

describe('small helpers', () => {
  it('takes the latest of the known values', () => {
    expect(latestOf([null, undefined, 4, 9])).toBe(9);
    expect(latestOf([null])).toBeNull();
  });

  it('shortens a category list', () => {
    expect(categorySummary(['a', 'b', 'c', 'd'], 2)).toEqual({ visible: ['a', 'b'], hidden: 2 });
  });
});
