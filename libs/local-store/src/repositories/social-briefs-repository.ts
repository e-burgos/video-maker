import { asc, desc, eq } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

import { socialBriefs } from '../schema/studio-schema';
import type * as schema from '../schema/studio-schema';
import type { SocialNetwork } from './social-connections-repository';

export const SOCIAL_BRIEF_FORMATS = ['reel', 'video', 'carousel', 'post', 'story', 'short'] as const;
export const SOCIAL_BRIEF_STAGES = ['idea', 'script-ready'] as const;
export const SOCIAL_BRIEF_CASTS = ['terminado', 'finalista', 'prueba-de-concepto', 'descartado'] as const;

export type SocialBriefFormat = (typeof SOCIAL_BRIEF_FORMATS)[number];
export type SocialBriefStage = (typeof SOCIAL_BRIEF_STAGES)[number];
export type SocialBriefCast = (typeof SOCIAL_BRIEF_CASTS)[number];

export interface SocialBriefAttachment {
  readonly name: string;
  readonly url: string;
  readonly type: string | null;
  readonly poster: string | null;
}

export interface SocialBriefFields {
  readonly externalId: string | null;
  readonly brand: string;
  readonly title: string;
  readonly format: SocialBriefFormat;
  readonly networks: readonly SocialNetwork[];
  readonly audience: string | null;
  readonly pain: string | null;
  readonly hook: string | null;
  readonly scenes: readonly string[];
  readonly cta: string | null;
  readonly caption: string | null;
  readonly abTitles: readonly string[];
  readonly aiRequest: string | null;
  readonly attachments: readonly SocialBriefAttachment[];
  readonly author: string | null;
  readonly desiredDate: string | null;
  readonly stage: SocialBriefStage;
  readonly cast: SocialBriefCast | null;
  readonly pieceId: string | null;
  readonly videoSlug: string | null;
  readonly notes: string | null;
}

export interface SocialBriefRecord extends SocialBriefFields {
  readonly id: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewSocialBriefRecord extends SocialBriefFields {
  readonly id: string;
  readonly createdAt: string;
}

export type SocialBriefUpdate = Partial<SocialBriefFields> & { readonly updatedAt: string };

type BriefRow = typeof socialBriefs.$inferSelect;

const JSON_COLUMNS = ['networks', 'scenes', 'abTitles', 'attachments'] as const;

function toRecord(row: BriefRow): SocialBriefRecord {
  return {
    ...row,
    format: row.format as SocialBriefFormat,
    networks: JSON.parse(row.networks) as SocialNetwork[],
    scenes: JSON.parse(row.scenes) as string[],
    abTitles: JSON.parse(row.abTitles) as string[],
    attachments: JSON.parse(row.attachments) as SocialBriefAttachment[],
    stage: row.stage as SocialBriefStage,
    cast: row.cast as SocialBriefCast | null,
  };
}

function toColumns(patch: Partial<SocialBriefFields>): Partial<BriefRow> {
  const serialized = Object.fromEntries(
    JSON_COLUMNS.filter((key) => patch[key] !== undefined).map((key) => [key, JSON.stringify(patch[key])]),
  );
  return { ...(patch as unknown as Partial<BriefRow>), ...serialized };
}

export function createSocialBriefsRepository(db: BetterSQLite3Database<typeof schema>) {
  function list(brand?: string): readonly SocialBriefRecord[] {
    const query = db.select().from(socialBriefs);
    const filtered = brand === undefined ? query : query.where(eq(socialBriefs.brand, brand));
    return filtered.orderBy(desc(socialBriefs.updatedAt), asc(socialBriefs.id)).all().map(toRecord);
  }

  function get(id: string): SocialBriefRecord | null {
    const row = db.select().from(socialBriefs).where(eq(socialBriefs.id, id)).get();
    return row === undefined ? null : toRecord(row);
  }

  function getByExternalId(externalId: string): SocialBriefRecord | null {
    const row = db.select().from(socialBriefs).where(eq(socialBriefs.externalId, externalId)).get();
    return row === undefined ? null : toRecord(row);
  }

  function insert(input: NewSocialBriefRecord): SocialBriefRecord {
    const record: SocialBriefRecord = { ...input, updatedAt: input.createdAt };
    db.insert(socialBriefs).values(toColumns(record) as BriefRow).run();
    return record;
  }

  function update(id: string, patch: SocialBriefUpdate): void {
    db.update(socialBriefs).set(toColumns(patch)).where(eq(socialBriefs.id, id)).run();
  }

  function remove(id: string): void {
    db.delete(socialBriefs).where(eq(socialBriefs.id, id)).run();
  }

  return { list, get, getByExternalId, insert, update, remove };
}

export type SocialBriefsRepository = ReturnType<typeof createSocialBriefsRepository>;
