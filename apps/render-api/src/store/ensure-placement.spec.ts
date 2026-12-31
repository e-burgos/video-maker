import { describe, expect, it } from 'vitest';

import { ensurePlacement, namedPlacement, readPlacementRequest } from './ensure-placement';
import type { Organization } from './organization';

function fakeRepository(initial: Organization) {
  let organization = initial;
  return {
    getOrganization: () => organization,
    createFolder: (id: string, name: string) => {
      organization = { ...organization, folders: [...organization.folders, { id, name, categories: [] }] };
    },
    createCategory: (id: string, folderId: string, name: string) => {
      organization = {
        ...organization,
        folders: organization.folders.map((folder) => (folder.id === folderId ? { ...folder, categories: [...folder.categories, { id, name }] } : folder)),
      };
    },
  };
}

const BASE: Organization = {
  folders: [{ id: 'optica-gestion', name: 'Óptica Gestión', categories: [{ id: 'reels', name: 'Reels' }] }],
  videos: {},
};

describe('ensurePlacement', () => {
  it('reuses a folder and category given by id or by name, ignoring case and accents', () => {
    const repository = fakeRepository(BASE);
    expect(ensurePlacement(repository, { folder: 'optica gestion', category: 'REELS' })).toEqual({ folderId: 'optica-gestion', categoryId: 'reels' });
    expect(ensurePlacement(repository, { folder: 'optica-gestion', category: 'reels' })).toEqual({ folderId: 'optica-gestion', categoryId: 'reels' });
    expect(repository.getOrganization().folders).toHaveLength(1);
  });

  it('creates the folder and the category that do not exist yet', () => {
    const repository = fakeRepository(BASE);
    expect(ensurePlacement(repository, { folder: 'IA Gestión', category: 'Contable - Tutoriales' })).toEqual({ folderId: 'ia-gestion', categoryId: 'contable-tutoriales' });
    expect(namedPlacement(repository.getOrganization(), 'ia-gestion', 'contable-tutoriales')).toEqual({
      folder: { id: 'ia-gestion', name: 'IA Gestión' },
      category: { id: 'contable-tutoriales', name: 'Contable - Tutoriales' },
    });
  });

  it('gives a new category an id that no other folder uses', () => {
    const repository = fakeRepository(BASE);
    expect(ensurePlacement(repository, { folder: 'IA Gestión', category: 'Reels' }).categoryId).toBe('reels-2');
  });
});

describe('readPlacementRequest', () => {
  it('is null when the body names no folder', () => {
    expect(readPlacementRequest({ slug: 'x' })).toBeNull();
  });

  it('rejects a category without its folder', () => {
    expect(() => readPlacementRequest({ category: 'Reels' })).toThrow();
  });

  it('rejects an empty folder name', () => {
    expect(() => readPlacementRequest({ folder: '  ' })).toThrow();
  });
});
