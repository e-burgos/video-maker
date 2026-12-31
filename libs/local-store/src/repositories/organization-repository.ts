import { and, asc, eq } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

import { categories, folderBrands, folders, placements } from '../schema/studio-schema';
import type * as schema from '../schema/studio-schema';

export interface VideoCategory {
  readonly id: string;
  readonly name: string;
}

export interface VideoFolder {
  readonly id: string;
  readonly name: string;
  readonly brands: readonly string[];
  readonly categories: readonly VideoCategory[];
}

export interface VideoPlacement {
  readonly folderId: string | null;
  readonly categoryId: string | null;
  readonly archived: boolean;
  readonly position?: number;
}

export interface Organization {
  readonly folders: readonly VideoFolder[];
  readonly videos: Readonly<Record<string, VideoPlacement>>;
}

export const EMPTY_ORGANIZATION: Organization = { folders: [], videos: {} };

export const UNPLACED_VIDEO: VideoPlacement = { folderId: null, categoryId: null, archived: false };

function isDefaultPlacement(placement: VideoPlacement): boolean {
  return placement.folderId === null && placement.categoryId === null && !placement.archived;
}

function nextPosition(rows: readonly { readonly position: number }[]): number {
  return rows.reduce((max, row) => Math.max(max, row.position), -1) + 1;
}

export function createOrganizationRepository(db: BetterSQLite3Database<typeof schema>) {
  function getOrganization(): Organization {
    const folderRows = db.select().from(folders).orderBy(asc(folders.position)).all();
    const categoryRows = db.select().from(categories).orderBy(asc(categories.position)).all();
    const placementRows = db.select().from(placements).all();
    const brandRows = db.select().from(folderBrands).orderBy(asc(folderBrands.position)).all();

    const organizationFolders: readonly VideoFolder[] = folderRows.map((folder) => ({
      id: folder.id,
      name: folder.name,
      brands: brandRows.filter((row) => row.folderId === folder.id).map((row) => row.brand),
      categories: categoryRows
        .filter((category) => category.folderId === folder.id)
        .map((category) => ({ id: category.id, name: category.name })),
    }));

    const videos: Record<string, VideoPlacement> = {};
    for (const row of placementRows) {
      const placement: VideoPlacement = {
        folderId: row.folderId,
        categoryId: row.categoryId,
        archived: row.archived,
        ...(row.position === null ? {} : { position: row.position }),
      };
      if (!isDefaultPlacement(placement)) {
        videos[row.slug] = placement;
      }
    }

    return { folders: organizationFolders, videos };
  }

  function createFolder(id: string, name: string): void {
    const rows = db.select({ position: folders.position }).from(folders).all();
    db.insert(folders).values({ id, name, position: nextPosition(rows) }).run();
  }

  function renameFolder(id: string, name: string): void {
    db.update(folders).set({ name }).where(eq(folders.id, id)).run();
  }

  function deleteFolder(id: string): void {
    db.delete(folders).where(eq(folders.id, id)).run();
  }

  function setFolderBrands(folderId: string, brands: readonly string[]): void {
    db.transaction((tx) => {
      tx.delete(folderBrands).where(eq(folderBrands.folderId, folderId)).run();
      brands.forEach((brand, position) => {
        tx.insert(folderBrands).values({ folderId, brand, position }).run();
      });
    });
  }

  function createCategory(id: string, folderId: string, name: string): void {
    const rows = db
      .select({ position: categories.position })
      .from(categories)
      .where(eq(categories.folderId, folderId))
      .all();
    db.insert(categories).values({ id, folderId, name, position: nextPosition(rows) }).run();
  }

  function deleteCategory(id: string): void {
    db.delete(categories).where(eq(categories.id, id)).run();
  }

  function setPlacement(slug: string, placement: VideoPlacement): void {
    if (isDefaultPlacement(placement)) {
      db.delete(placements).where(eq(placements.slug, slug)).run();
      return;
    }

    const current = db.select().from(placements).where(eq(placements.slug, slug)).get();
    const keepsCategory = current !== undefined && current.categoryId === placement.categoryId;
    const position = keepsCategory ? current.position : null;

    db
      .insert(placements)
      .values({
        slug,
        folderId: placement.folderId,
        categoryId: placement.categoryId,
        archived: placement.archived,
        position,
      })
      .onConflictDoUpdate({
        target: placements.slug,
        set: {
          folderId: placement.folderId,
          categoryId: placement.categoryId,
          archived: placement.archived,
          position,
        },
      })
      .run();
  }

  function setCategoryOrder(categoryId: string, orderedSlugs: readonly string[]): void {
    db.transaction((tx) => {
      orderedSlugs.forEach((slug, position) => {
        tx
          .update(placements)
          .set({ position })
          .where(and(eq(placements.slug, slug), eq(placements.categoryId, categoryId)))
          .run();
      });
    });
  }

  return {
    getOrganization,
    createFolder,
    renameFolder,
    deleteFolder,
    setFolderBrands,
    createCategory,
    deleteCategory,
    setPlacement,
    setCategoryOrder,
  };
}

export type OrganizationRepository = ReturnType<typeof createOrganizationRepository>;
