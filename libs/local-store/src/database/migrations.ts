import type Database from 'better-sqlite3';

export interface Migration {
  readonly version: number;
  readonly statements: readonly string[];
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE projects (
        slug TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        imported_at TEXT
      )`,
      `CREATE TABLE folders (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        position INTEGER NOT NULL
      )`,
      `CREATE TABLE categories (
        id TEXT PRIMARY KEY,
        folder_id TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        position INTEGER NOT NULL
      )`,
      `CREATE TABLE placements (
        slug TEXT PRIMARY KEY REFERENCES projects(slug) ON DELETE CASCADE,
        folder_id TEXT REFERENCES folders(id) ON DELETE SET NULL,
        category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
        archived INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE producer_sessions (
        slug TEXT PRIMARY KEY REFERENCES projects(slug) ON DELETE CASCADE,
        session_id TEXT NOT NULL,
        model TEXT NOT NULL,
        started_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE producer_messages (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL REFERENCES projects(slug) ON DELETE CASCADE,
        seq INTEGER NOT NULL,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        suggestions TEXT,
        turn_id TEXT,
        model TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX producer_messages_slug_seq_unique ON producer_messages (slug, seq)`,
      `CREATE TABLE jobs (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL REFERENCES projects(slug) ON DELETE CASCADE,
        kind TEXT NOT NULL,
        state TEXT NOT NULL,
        params TEXT NOT NULL,
        progress TEXT,
        report TEXT,
        error TEXT,
        retry_of TEXT,
        created_at TEXT NOT NULL,
        started_at TEXT,
        finished_at TEXT
      )`,
      `CREATE INDEX jobs_slug_created_at_idx ON jobs (slug, created_at)`,
      `CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 2,
    statements: [`ALTER TABLE producer_messages ADD COLUMN usage TEXT`],
  },
  {
    version: 3,
    statements: [
      `CREATE TABLE assets (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL REFERENCES projects(slug) ON DELETE CASCADE,
        path TEXT NOT NULL,
        file_name TEXT NOT NULL,
        proposed_role TEXT NOT NULL,
        proposal_reason TEXT NOT NULL,
        confirmed_role TEXT,
        status TEXT NOT NULL,
        probe TEXT NOT NULL,
        created_at TEXT NOT NULL,
        confirmed_at TEXT
      )`,
      `CREATE INDEX assets_slug_status_idx ON assets (slug, status)`,
    ],
  },
  {
    version: 4,
    statements: [`ALTER TABLE projects ADD COLUMN mode TEXT NOT NULL DEFAULT 'footage'`],
  },
  {
    version: 5,
    statements: [`ALTER TABLE projects ADD COLUMN brand TEXT`],
  },
  {
    version: 6,
    statements: [
      `CREATE TABLE publications (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL REFERENCES projects(slug) ON DELETE CASCADE,
        platform TEXT NOT NULL,
        file TEXT NOT NULL,
        title TEXT NOT NULL,
        video_id TEXT,
        url TEXT,
        privacy TEXT NOT NULL,
        status TEXT NOT NULL,
        publish_at TEXT,
        published_at TEXT,
        job_id TEXT,
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX publications_slug_created_at_idx ON publications (slug, created_at)`,
    ],
  },
  {
    version: 7,
    statements: [
      `CREATE TABLE publish_queue (
        id TEXT PRIMARY KEY,
        slug TEXT NOT NULL REFERENCES projects(slug) ON DELETE CASCADE,
        file TEXT NOT NULL,
        metadata TEXT NOT NULL,
        position INTEGER NOT NULL,
        status TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        next_attempt_at TEXT,
        job_id TEXT,
        url TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX publish_queue_status_position_idx ON publish_queue (status, position)`,
    ],
  },
  {
    version: 8,
    statements: [`ALTER TABLE projects ADD COLUMN title TEXT`],
  },
  {
    version: 9,
    statements: [`ALTER TABLE placements ADD COLUMN position INTEGER`],
  },
  {
    version: 10,
    statements: [
      `ALTER TABLE publications ADD COLUMN channel_id TEXT`,
      `ALTER TABLE publish_queue ADD COLUMN channel_id TEXT`,
    ],
  },
  {
    version: 11,
    statements: [
      `CREATE TABLE social_connections (
        id TEXT PRIMARY KEY,
        network TEXT NOT NULL,
        label TEXT NOT NULL,
        handle TEXT,
        method TEXT NOT NULL,
        account TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE brand_social_links (
        brand TEXT NOT NULL,
        network TEXT NOT NULL,
        connection_id TEXT NOT NULL REFERENCES social_connections(id) ON DELETE CASCADE
      )`,
      `CREATE UNIQUE INDEX brand_social_links_brand_network_idx ON brand_social_links (brand, network)`,
      `CREATE TABLE social_pieces (
        id TEXT PRIMARY KEY,
        brand TEXT NOT NULL,
        format TEXT NOT NULL,
        title TEXT NOT NULL,
        status TEXT NOT NULL,
        content TEXT NOT NULL,
        render TEXT,
        approval TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX social_pieces_brand_idx ON social_pieces (brand, updated_at)`,
      `CREATE TABLE social_schedule (
        id TEXT PRIMARY KEY,
        brand TEXT NOT NULL,
        network TEXT NOT NULL,
        connection_id TEXT NOT NULL REFERENCES social_connections(id) ON DELETE RESTRICT,
        piece_id TEXT REFERENCES social_pieces(id) ON DELETE CASCADE,
        video_slug TEXT,
        video_file TEXT,
        scheduled_at TEXT NOT NULL,
        status TEXT NOT NULL,
        handed_off_hash TEXT,
        handed_off_at TEXT,
        external_url TEXT,
        published_at TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX social_schedule_brand_time_idx ON social_schedule (brand, scheduled_at)`,
    ],
  },
  {
    version: 12,
    statements: [
      `CREATE TABLE folder_brands (
        folder_id TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE,
        brand TEXT NOT NULL,
        position INTEGER NOT NULL
      )`,
      `CREATE UNIQUE INDEX folder_brands_folder_brand_idx ON folder_brands (folder_id, brand)`,
    ],
  },
  {
    version: 13,
    statements: [`ALTER TABLE social_schedule ADD COLUMN video_placement TEXT`],
  },
  {
    version: 14,
    statements: [`ALTER TABLE projects ADD COLUMN piece_type TEXT`],
  },
  {
    version: 15,
    statements: [`ALTER TABLE projects ADD COLUMN target_networks TEXT`],
  },
  {
    version: 16,
    statements: [
      `CREATE TABLE social_briefs (
        id TEXT PRIMARY KEY,
        external_id TEXT,
        brand TEXT NOT NULL,
        title TEXT NOT NULL,
        format TEXT NOT NULL,
        networks TEXT NOT NULL,
        audience TEXT,
        pain TEXT,
        hook TEXT,
        scenes TEXT NOT NULL,
        cta TEXT,
        caption TEXT,
        ab_titles TEXT NOT NULL,
        ai_request TEXT,
        attachments TEXT NOT NULL,
        author TEXT,
        desired_date TEXT,
        stage TEXT NOT NULL,
        casting TEXT,
        piece_id TEXT REFERENCES social_pieces(id) ON DELETE SET NULL,
        video_slug TEXT,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE UNIQUE INDEX social_briefs_external_id_idx ON social_briefs (external_id) WHERE external_id IS NOT NULL`,
      `CREATE INDEX social_briefs_brand_idx ON social_briefs (brand, updated_at)`,
    ],
  },
];

export function currentUserVersion(sqlite: Database.Database): number {
  return sqlite.pragma('user_version', { simple: true }) as number;
}

export function applyMigrations(
  sqlite: Database.Database,
  migrations: readonly Migration[] = MIGRATIONS,
): void {
  const pending = migrations
    .filter((migration) => migration.version > currentUserVersion(sqlite))
    .sort((a, b) => a.version - b.version);

  for (const migration of pending) {
    const run = sqlite.transaction(() => {
      for (const statement of migration.statements) {
        sqlite.exec(statement);
      }
      sqlite.pragma(`user_version = ${String(migration.version)}`);
    });
    run();
  }
}
