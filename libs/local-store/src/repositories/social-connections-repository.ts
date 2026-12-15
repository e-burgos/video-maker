import { and, asc, eq } from 'drizzle-orm';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';

import { brandSocialLinks, socialConnections } from '../schema/studio-schema';
import type * as schema from '../schema/studio-schema';

export const SOCIAL_NETWORKS = ['instagram', 'facebook', 'linkedin', 'whatsapp', 'google-business', 'youtube'] as const;

export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export const SOCIAL_CONNECTION_METHODS = ['business-suite', 'linkedin-page', 'linkedin-profile', 'whatsapp-business', 'google-business-profile', 'youtube-channel'] as const;

export type SocialConnectionMethod = (typeof SOCIAL_CONNECTION_METHODS)[number];

export type SocialConnectionAccount = Readonly<Record<string, string>>;

export interface SocialConnectionRecord {
  readonly id: string;
  readonly network: SocialNetwork;
  readonly label: string;
  readonly handle: string | null;
  readonly method: SocialConnectionMethod;
  readonly account: SocialConnectionAccount;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NewSocialConnectionRecord {
  readonly id: string;
  readonly network: SocialNetwork;
  readonly label: string;
  readonly handle: string | null;
  readonly method: SocialConnectionMethod;
  readonly account: SocialConnectionAccount;
  readonly createdAt: string;
}

export interface SocialConnectionUpdate {
  readonly label?: string;
  readonly handle?: string | null;
  readonly account?: SocialConnectionAccount;
  readonly updatedAt: string;
}

export interface BrandSocialLink {
  readonly brand: string;
  readonly network: SocialNetwork;
  readonly connectionId: string;
}

function toRecord(row: typeof socialConnections.$inferSelect): SocialConnectionRecord {
  return {
    id: row.id,
    network: row.network as SocialNetwork,
    label: row.label,
    handle: row.handle,
    method: row.method as SocialConnectionMethod,
    account: JSON.parse(row.account) as SocialConnectionAccount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createSocialConnectionsRepository(db: BetterSQLite3Database<typeof schema>) {
  function list(): readonly SocialConnectionRecord[] {
    return db.select().from(socialConnections).orderBy(asc(socialConnections.network), asc(socialConnections.label)).all().map(toRecord);
  }

  function get(id: string): SocialConnectionRecord | null {
    const row = db.select().from(socialConnections).where(eq(socialConnections.id, id)).get();
    return row === undefined ? null : toRecord(row);
  }

  function insert(input: NewSocialConnectionRecord): SocialConnectionRecord {
    db
      .insert(socialConnections)
      .values({ ...input, account: JSON.stringify(input.account), updatedAt: input.createdAt })
      .run();
    return { ...input, updatedAt: input.createdAt };
  }

  function update(id: string, patch: SocialConnectionUpdate): void {
    const { account, ...rest } = patch;
    db
      .update(socialConnections)
      .set({ ...rest, ...(account === undefined ? {} : { account: JSON.stringify(account) }) })
      .where(eq(socialConnections.id, id))
      .run();
  }

  function remove(id: string): void {
    db.delete(socialConnections).where(eq(socialConnections.id, id)).run();
  }

  function listLinks(): readonly BrandSocialLink[] {
    return db
      .select()
      .from(brandSocialLinks)
      .orderBy(asc(brandSocialLinks.brand), asc(brandSocialLinks.network))
      .all()
      .map((row) => ({ brand: row.brand, network: row.network as SocialNetwork, connectionId: row.connectionId }));
  }

  function linksOfBrand(brand: string): readonly BrandSocialLink[] {
    return listLinks().filter((link) => link.brand === brand);
  }

  function link(input: BrandSocialLink): void {
    db
      .insert(brandSocialLinks)
      .values(input)
      .onConflictDoUpdate({ target: [brandSocialLinks.brand, brandSocialLinks.network], set: { connectionId: input.connectionId } })
      .run();
  }

  function unlink(brand: string, network: SocialNetwork): void {
    db.delete(brandSocialLinks).where(and(eq(brandSocialLinks.brand, brand), eq(brandSocialLinks.network, network))).run();
  }

  return { list, get, insert, update, remove, listLinks, linksOfBrand, link, unlink };
}

export type SocialConnectionsRepository = ReturnType<typeof createSocialConnectionsRepository>;
