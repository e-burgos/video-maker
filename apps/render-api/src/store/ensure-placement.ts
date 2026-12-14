import type { OrganizationRepository } from '@video-maker/local-store';

import { PipelineStageError } from '../errors/pipeline-stage-error';
import { normalizeName, toIdentifier, uniqueIdentifier } from './organization';
import type { Organization, VideoCategory, VideoFolder } from './organization';

export interface PlacementRequest {
  readonly folder: string;
  readonly category: string | null;
}

export interface NamedPlacement {
  readonly folder: { readonly id: string; readonly name: string } | null;
  readonly category: { readonly id: string; readonly name: string } | null;
}

type OrganizationWriter = Pick<OrganizationRepository, 'getOrganization' | 'createFolder' | 'createCategory'>;

const MAX_REFERENCE_LENGTH = 60;

function sameReference(entry: { readonly id: string; readonly name: string }, reference: string): boolean {
  const wanted = toIdentifier(reference);
  return entry.id === reference || toIdentifier(entry.name) === wanted;
}

function ensureFolder(repository: OrganizationWriter, reference: string): VideoFolder {
  const organization = repository.getOrganization();
  const existing = organization.folders.find((folder) => sameReference(folder, reference));
  if (existing !== undefined) return existing;
  const name = normalizeName(reference);
  const id = uniqueIdentifier(toIdentifier(name), new Set(organization.folders.map((folder) => folder.id)));
  repository.createFolder(id, name);
  return { id, name, categories: [] };
}

function ensureCategory(repository: OrganizationWriter, folder: VideoFolder, reference: string): VideoCategory {
  const existing = folder.categories.find((category) => sameReference(category, reference));
  if (existing !== undefined) return existing;
  const name = normalizeName(reference);
  const taken = new Set(repository.getOrganization().folders.flatMap((entry) => entry.categories.map((category) => category.id)));
  const id = uniqueIdentifier(toIdentifier(name), taken);
  repository.createCategory(id, folder.id, name);
  return { id, name };
}

export function ensurePlacement(repository: OrganizationWriter, request: PlacementRequest): { folderId: string; categoryId: string | null } {
  const folder = ensureFolder(repository, request.folder);
  const category = request.category === null ? null : ensureCategory(repository, folder, request.category);
  return { folderId: folder.id, categoryId: category?.id ?? null };
}

function readReference(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.trim() === '' || value.trim().length > MAX_REFERENCE_LENGTH || toIdentifier(value) === '') {
    throw new PipelineStageError({
      code: 'VIDEO_PLACEMENT_INVALID',
      stage: null,
      resource: field,
      expected: `a folder or category id or name of at most ${String(MAX_REFERENCE_LENGTH)} characters`,
    });
  }
  return value.trim();
}

export function readPlacementRequest(body: unknown): PlacementRequest | null {
  const { folder, category } = (body ?? {}) as { folder?: unknown; category?: unknown };
  const folderReference = readReference(folder, 'folder');
  const categoryReference = readReference(category, 'category');
  if (folderReference === null) {
    if (categoryReference !== null) {
      throw new PipelineStageError({ code: 'VIDEO_PLACEMENT_INVALID', stage: null, resource: 'category', expected: 'a folder together with the category' });
    }
    return null;
  }
  return { folder: folderReference, category: categoryReference };
}

export function namedPlacement(organization: Organization, folderId: string | null, categoryId: string | null): NamedPlacement {
  const folder = folderId === null ? undefined : organization.folders.find((entry) => entry.id === folderId);
  const category = folder === undefined || categoryId === null ? undefined : folder.categories.find((entry) => entry.id === categoryId);
  return {
    folder: folder === undefined ? null : { id: folder.id, name: folder.name },
    category: category === undefined ? null : { id: category.id, name: category.name },
  };
}
