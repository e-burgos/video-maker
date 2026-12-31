import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

import type { PieceType } from './piece-type';
import type { ProjectMode } from './project-mode';
import type { SocialNetwork } from '../repositories/social-connections-repository';

export const projects = sqliteTable('projects', {
  slug: text('slug').primaryKey(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
  importedAt: text('imported_at'),
  mode: text('mode').$type<ProjectMode>().notNull().default('footage'),
  brand: text('brand'),
  title: text('title'),
  pieceType: text('piece_type').$type<PieceType>(),
  targetNetworks: text('target_networks', { mode: 'json' }).$type<readonly SocialNetwork[]>(),
});

export const folders = sqliteTable('folders', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  position: integer('position').notNull(),
});

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  folderId: text('folder_id')
    .notNull()
    .references(() => folders.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  position: integer('position').notNull(),
});

export const folderBrands = sqliteTable(
  'folder_brands',
  {
    folderId: text('folder_id')
      .notNull()
      .references(() => folders.id, { onDelete: 'cascade' }),
    brand: text('brand').notNull(),
    position: integer('position').notNull(),
  },
  (table) => [uniqueIndex('folder_brands_folder_brand_idx').on(table.folderId, table.brand)],
);

export const placements = sqliteTable('placements', {
  slug: text('slug')
    .primaryKey()
    .references(() => projects.slug, { onDelete: 'cascade' }),
  folderId: text('folder_id').references(() => folders.id, { onDelete: 'set null' }),
  categoryId: text('category_id').references(() => categories.id, { onDelete: 'set null' }),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  position: integer('position'),
});

export const producerSessions = sqliteTable('producer_sessions', {
  slug: text('slug')
    .primaryKey()
    .references(() => projects.slug, { onDelete: 'cascade' }),
  sessionId: text('session_id').notNull(),
  model: text('model').notNull(),
  startedAt: text('started_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const producerMessages = sqliteTable(
  'producer_messages',
  {
    id: text('id').primaryKey(),
    slug: text('slug')
      .notNull()
      .references(() => projects.slug, { onDelete: 'cascade' }),
    seq: integer('seq').notNull(),
    role: text('role').notNull(),
    text: text('text').notNull(),
    suggestions: text('suggestions'),
    turnId: text('turn_id'),
    model: text('model'),
    createdAt: text('created_at').notNull(),
    usage: text('usage'),
  },
  (table) => [uniqueIndex('producer_messages_slug_seq_unique').on(table.slug, table.seq)],
);

export const jobs = sqliteTable(
  'jobs',
  {
    id: text('id').primaryKey(),
    slug: text('slug')
      .notNull()
      .references(() => projects.slug, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    state: text('state').notNull(),
    params: text('params').notNull(),
    progress: text('progress'),
    report: text('report'),
    error: text('error'),
    retryOf: text('retry_of'),
    createdAt: text('created_at').notNull(),
    startedAt: text('started_at'),
    finishedAt: text('finished_at'),
  },
  (table) => [index('jobs_slug_created_at_idx').on(table.slug, table.createdAt)],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const assets = sqliteTable(
  'assets',
  {
    id: text('id').primaryKey(),
    slug: text('slug')
      .notNull()
      .references(() => projects.slug, { onDelete: 'cascade' }),
    path: text('path').notNull(),
    fileName: text('file_name').notNull(),
    proposedRole: text('proposed_role').notNull(),
    proposalReason: text('proposal_reason').notNull(),
    confirmedRole: text('confirmed_role'),
    status: text('status').notNull(),
    probe: text('probe').notNull(),
    createdAt: text('created_at').notNull(),
    confirmedAt: text('confirmed_at'),
  },
  (table) => [index('assets_slug_status_idx').on(table.slug, table.status)],
);

export const publications = sqliteTable(
  'publications',
  {
    id: text('id').primaryKey(),
    slug: text('slug')
      .notNull()
      .references(() => projects.slug, { onDelete: 'cascade' }),
    platform: text('platform').notNull(),
    file: text('file').notNull(),
    title: text('title').notNull(),
    videoId: text('video_id'),
    url: text('url'),
    privacy: text('privacy').notNull(),
    status: text('status').notNull(),
    publishAt: text('publish_at'),
    publishedAt: text('published_at'),
    jobId: text('job_id'),
    createdAt: text('created_at').notNull(),
    channelId: text('channel_id'),
  },
  (table) => [index('publications_slug_created_at_idx').on(table.slug, table.createdAt)],
);

export const publishQueue = sqliteTable(
  'publish_queue',
  {
    id: text('id').primaryKey(),
    slug: text('slug')
      .notNull()
      .references(() => projects.slug, { onDelete: 'cascade' }),
    file: text('file').notNull(),
    metadata: text('metadata').notNull(),
    position: integer('position').notNull(),
    status: text('status').notNull(),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    nextAttemptAt: text('next_attempt_at'),
    jobId: text('job_id'),
    url: text('url'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    channelId: text('channel_id'),
  },
  (table) => [index('publish_queue_status_position_idx').on(table.status, table.position)],
);

export const socialConnections = sqliteTable('social_connections', {
  id: text('id').primaryKey(),
  network: text('network').notNull(),
  label: text('label').notNull(),
  handle: text('handle'),
  method: text('method').notNull(),
  account: text('account').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const brandSocialLinks = sqliteTable(
  'brand_social_links',
  {
    brand: text('brand').notNull(),
    network: text('network').notNull(),
    connectionId: text('connection_id')
      .notNull()
      .references(() => socialConnections.id, { onDelete: 'cascade' }),
  },
  (table) => [uniqueIndex('brand_social_links_brand_network_idx').on(table.brand, table.network)],
);

export const socialPieces = sqliteTable(
  'social_pieces',
  {
    id: text('id').primaryKey(),
    brand: text('brand').notNull(),
    format: text('format').notNull(),
    title: text('title').notNull(),
    status: text('status').notNull(),
    content: text('content').notNull(),
    render: text('render'),
    approval: text('approval'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('social_pieces_brand_idx').on(table.brand, table.updatedAt)],
);

export const socialSchedule = sqliteTable(
  'social_schedule',
  {
    id: text('id').primaryKey(),
    brand: text('brand').notNull(),
    network: text('network').notNull(),
    connectionId: text('connection_id')
      .notNull()
      .references(() => socialConnections.id, { onDelete: 'restrict' }),
    pieceId: text('piece_id').references(() => socialPieces.id, { onDelete: 'cascade' }),
    videoSlug: text('video_slug'),
    videoFile: text('video_file'),
    videoPlacement: text('video_placement'),
    scheduledAt: text('scheduled_at').notNull(),
    status: text('status').notNull(),
    handedOffHash: text('handed_off_hash'),
    handedOffAt: text('handed_off_at'),
    externalUrl: text('external_url'),
    publishedAt: text('published_at'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('social_schedule_brand_time_idx').on(table.brand, table.scheduledAt)],
);

export const socialBriefs = sqliteTable(
  'social_briefs',
  {
    id: text('id').primaryKey(),
    externalId: text('external_id'),
    brand: text('brand').notNull(),
    title: text('title').notNull(),
    format: text('format').notNull(),
    networks: text('networks').notNull(),
    audience: text('audience'),
    pain: text('pain'),
    hook: text('hook'),
    scenes: text('scenes').notNull(),
    cta: text('cta'),
    caption: text('caption'),
    abTitles: text('ab_titles').notNull(),
    aiRequest: text('ai_request'),
    attachments: text('attachments').notNull(),
    author: text('author'),
    desiredDate: text('desired_date'),
    stage: text('stage').notNull(),
    cast: text('casting'),
    pieceId: text('piece_id').references(() => socialPieces.id, { onDelete: 'set null' }),
    videoSlug: text('video_slug'),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('social_briefs_external_id_idx').on(table.externalId).where(sql`external_id IS NOT NULL`),
    index('social_briefs_brand_idx').on(table.brand, table.updatedAt),
  ],
);
