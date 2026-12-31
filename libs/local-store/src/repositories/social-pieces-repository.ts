import { asc, desc, eq } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

import { socialPieces } from '../schema/studio-schema';
import type * as schema from '../schema/studio-schema';

export const SOCIAL_PIECE_STATUSES = ['draft', 'in-review', 'approved'] as const;

export type SocialPieceStatus = (typeof SOCIAL_PIECE_STATUSES)[number];

export interface SocialPieceRender {
  readonly files: readonly string[];
  readonly contentHash: string;
  readonly renderedAt: string;
}

export interface SocialPieceApproval {
  readonly contentHash: string;
  readonly userConfirmation: string;
  readonly approvedAt: string;
}

export interface SocialPieceRecord {
  readonly id: string;
  readonly brand: string;
  readonly format: string;
  readonly title: string;
  readonly status: SocialPieceStatus;
  readonly content: unknown;
  readonly render: SocialPieceRender | null;
  readonly approval: SocialPieceApproval | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewSocialPieceRecord {
  readonly id: string;
  readonly brand: string;
  readonly format: string;
  readonly title: string;
  readonly content: unknown;
  readonly createdAt: string;
}

export interface SocialPieceUpdate {
  readonly title?: string;
  readonly status?: SocialPieceStatus;
  readonly content?: unknown;
  readonly render?: SocialPieceRender | null;
  readonly approval?: SocialPieceApproval | null;
  readonly updatedAt: string;
}

function parseOrNull<T>(value: string | null): T | null {
  return value === null ? null : (JSON.parse(value) as T);
}

function serializeOrNull(value: unknown): string | null {
  return value === null ? null : JSON.stringify(value);
}

function toRecord(row: typeof socialPieces.$inferSelect): SocialPieceRecord {
  return {
    id: row.id,
    brand: row.brand,
    format: row.format,
    title: row.title,
    status: row.status as SocialPieceStatus,
    content: JSON.parse(row.content) as unknown,
    render: parseOrNull<SocialPieceRender>(row.render),
    approval: parseOrNull<SocialPieceApproval>(row.approval),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createSocialPiecesRepository(db: BetterSQLite3Database<typeof schema>) {
  function list(brand?: string): readonly SocialPieceRecord[] {
    const query = db.select().from(socialPieces);
    const filtered = brand === undefined ? query : query.where(eq(socialPieces.brand, brand));
    return filtered.orderBy(desc(socialPieces.updatedAt), asc(socialPieces.id)).all().map(toRecord);
  }

  function get(id: string): SocialPieceRecord | null {
    const row = db.select().from(socialPieces).where(eq(socialPieces.id, id)).get();
    return row === undefined ? null : toRecord(row);
  }

  function insert(input: NewSocialPieceRecord): SocialPieceRecord {
    db
      .insert(socialPieces)
      .values({ ...input, status: 'draft', content: JSON.stringify(input.content), updatedAt: input.createdAt })
      .run();
    return { ...input, status: 'draft', render: null, approval: null, updatedAt: input.createdAt };
  }

  function update(id: string, patch: SocialPieceUpdate): void {
    const { content, render, approval, ...rest } = patch;
    db
      .update(socialPieces)
      .set({
        ...rest,
        ...(content === undefined ? {} : { content: JSON.stringify(content) }),
        ...(render === undefined ? {} : { render: serializeOrNull(render) }),
        ...(approval === undefined ? {} : { approval: serializeOrNull(approval) }),
      })
      .where(eq(socialPieces.id, id))
      .run();
  }

  function remove(id: string): void {
    db.delete(socialPieces).where(eq(socialPieces.id, id)).run();
  }

  return { list, get, insert, update, remove };
}

export type SocialPiecesRepository = ReturnType<typeof createSocialPiecesRepository>;
