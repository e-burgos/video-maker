import { asc, eq } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

import { socialSchedule } from '../schema/studio-schema';
import type * as schema from '../schema/studio-schema';
import type { SocialNetwork } from './social-connections-repository';

export const SOCIAL_SCHEDULE_STATUSES = ['planned', 'scheduled', 'published', 'cancelled'] as const;

export type SocialScheduleStatus = (typeof SOCIAL_SCHEDULE_STATUSES)[number];

export interface SocialScheduleRecord {
  readonly id: string;
  readonly brand: string;
  readonly network: SocialNetwork;
  readonly connectionId: string;
  readonly pieceId: string | null;
  readonly videoSlug: string | null;
  readonly videoFile: string | null;
  readonly videoPlacement: string | null;
  readonly scheduledAt: string;
  readonly status: SocialScheduleStatus;
  readonly handedOffHash: string | null;
  readonly handedOffAt: string | null;
  readonly externalUrl: string | null;
  readonly publishedAt: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewSocialScheduleRecord {
  readonly id: string;
  readonly brand: string;
  readonly network: SocialNetwork;
  readonly connectionId: string;
  readonly pieceId: string | null;
  readonly videoSlug: string | null;
  readonly videoFile: string | null;
  readonly videoPlacement: string | null;
  readonly scheduledAt: string;
  readonly notes: string | null;
  readonly createdAt: string;
}

export interface SocialScheduleUpdate {
  readonly scheduledAt?: string;
  readonly status?: SocialScheduleStatus;
  readonly handedOffHash?: string | null;
  readonly handedOffAt?: string | null;
  readonly externalUrl?: string | null;
  readonly publishedAt?: string | null;
  readonly notes?: string | null;
  readonly updatedAt: string;
}

export interface SocialScheduleRange {
  readonly brand?: string;
  readonly from?: string;
  readonly to?: string;
}

function toRecord(row: typeof socialSchedule.$inferSelect): SocialScheduleRecord {
  return {
    ...row,
    network: row.network as SocialNetwork,
    status: row.status as SocialScheduleStatus,
  };
}

function withinRange(record: SocialScheduleRecord, range: SocialScheduleRange): boolean {
  return (
    (range.brand === undefined || record.brand === range.brand) &&
    (range.from === undefined || record.scheduledAt >= range.from) &&
    (range.to === undefined || record.scheduledAt < range.to)
  );
}

export function createSocialScheduleRepository(db: BetterSQLite3Database<typeof schema>) {
  function list(range: SocialScheduleRange = {}): readonly SocialScheduleRecord[] {
    return db
      .select()
      .from(socialSchedule)
      .orderBy(asc(socialSchedule.scheduledAt), asc(socialSchedule.id))
      .all()
      .map(toRecord)
      .filter((record) => withinRange(record, range));
  }

  function get(id: string): SocialScheduleRecord | null {
    const row = db.select().from(socialSchedule).where(eq(socialSchedule.id, id)).get();
    return row === undefined ? null : toRecord(row);
  }

  function listForPiece(pieceId: string): readonly SocialScheduleRecord[] {
    return list().filter((record) => record.pieceId === pieceId);
  }

  function insert(input: NewSocialScheduleRecord): SocialScheduleRecord {
    const record: SocialScheduleRecord = {
      ...input,
      status: 'planned',
      handedOffHash: null,
      handedOffAt: null,
      externalUrl: null,
      publishedAt: null,
      updatedAt: input.createdAt,
    };
    db.insert(socialSchedule).values(record).run();
    return record;
  }

  function update(id: string, patch: SocialScheduleUpdate): void {
    db.update(socialSchedule).set(patch).where(eq(socialSchedule.id, id)).run();
  }

  function remove(id: string): void {
    db.delete(socialSchedule).where(eq(socialSchedule.id, id)).run();
  }

  return { list, get, listForPiece, insert, update, remove };
}

export type SocialScheduleRepository = ReturnType<typeof createSocialScheduleRepository>;
