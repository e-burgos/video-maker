import Database from 'better-sqlite3';
import { getTableConfig } from 'drizzle-orm/sqlite-core';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { describe, expect, it } from 'vitest';

import { applyMigrations, currentUserVersion, MIGRATIONS } from './migrations';
import * as schema from '../schema/studio-schema';

interface SqliteColumnInfo {
  readonly name: string;
  readonly notnull: number;
  readonly pk: number;
}

interface SqliteForeignKeyInfo {
  readonly table: string;
  readonly from: string;
  readonly to: string;
  readonly on_delete: string;
}

interface SqliteIndexInfo {
  readonly name: string;
  readonly unique: number;
}

function openMigratedMemoryDatabase(): Database.Database {
  const sqlite = new Database(':memory:');
  sqlite.pragma('foreign_keys = ON');
  applyMigrations(sqlite);
  return sqlite;
}

describe('applyMigrations', () => {
  it('leaves user_version at 0 on a fresh database', () => {
    const sqlite = new Database(':memory:');
    expect(currentUserVersion(sqlite)).toBe(0);
    sqlite.close();
  });

  it('applies every migration once and sets user_version to the latest', () => {
    const sqlite = openMigratedMemoryDatabase();
    expect(currentUserVersion(sqlite)).toBe(MIGRATIONS[MIGRATIONS.length - 1]?.version);
    sqlite.close();
  });

  it('does not reapply migrations when opened twice', () => {
    const sqlite = openMigratedMemoryDatabase();
    const before = sqlite.prepare("select count(*) as count from sqlite_master where type = 'table'").all() as [
      { count: number },
    ];
    applyMigrations(sqlite);
    const after = sqlite.prepare("select count(*) as count from sqlite_master where type = 'table'").all() as [
      { count: number },
    ];
    expect(after[0]?.count).toBe(before[0]?.count);
    sqlite.close();
  });

  it('rolls back a failing migration and leaves user_version unchanged', () => {
    const sqlite = new Database(':memory:');
    const brokenMigrations = [{ version: 1, statements: ['CREATE TABLE projects (slug TEXT PRIMARY KEY)', 'NOT VALID SQL'] }];

    expect(() => applyMigrations(sqlite, brokenMigrations)).toThrow();
    expect(currentUserVersion(sqlite)).toBe(0);
    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as Array<{ name: string }>;
    expect(tables.some((table) => table.name === 'projects')).toBe(false);
    sqlite.close();
  });

  it('only applies pending migrations above the current user_version', () => {
    const sqlite = new Database(':memory:');
    const first = { version: 1, statements: ['CREATE TABLE a (id TEXT PRIMARY KEY)'] };
    const second = { version: 2, statements: ['CREATE TABLE b (id TEXT PRIMARY KEY)'] };

    applyMigrations(sqlite, [first]);
    expect(currentUserVersion(sqlite)).toBe(1);

    applyMigrations(sqlite, [first, second]);
    expect(currentUserVersion(sqlite)).toBe(2);

    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as Array<{ name: string }>;
    expect(tables.map((table) => table.name).sort()).toEqual(['a', 'b']);
    sqlite.close();
  });

  it('applies several pending migrations in version order regardless of input order', () => {
    const sqlite = new Database(':memory:');
    const first = { version: 1, statements: ['CREATE TABLE a (id TEXT PRIMARY KEY)'] };
    const second = { version: 2, statements: ['CREATE TABLE b (id TEXT PRIMARY KEY REFERENCES a(id))'] };

    applyMigrations(sqlite, [second, first]);

    expect(currentUserVersion(sqlite)).toBe(2);
    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as Array<{ name: string }>;
    expect(tables.map((table) => table.name).sort()).toEqual(['a', 'b']);
    sqlite.close();
  });

  it('migrates from v1 to v2 without losing existing producer_messages rows, adding a nullable usage column', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, [MIGRATIONS[0] as (typeof MIGRATIONS)[number]]);
    expect(currentUserVersion(sqlite)).toBe(1);

    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('demo-01', 't', 't')`);
    sqlite.exec(
      `INSERT INTO producer_messages (id, slug, seq, role, text, created_at) VALUES ('msg-1', 'demo-01', 1, 'user', 'hola', 't')`,
    );

    applyMigrations(
      sqlite,
      MIGRATIONS.filter((migration) => migration.version <= 2),
    );
    expect(currentUserVersion(sqlite)).toBe(2);

    const columns = sqlite.pragma('table_info(producer_messages)') as SqliteColumnInfo[];
    expect(columns.some((column) => column.name === 'usage')).toBe(true);

    const row = sqlite.prepare('select id, usage from producer_messages where id = ?').get('msg-1') as {
      id: string;
      usage: string | null;
    };
    expect(row).toEqual({ id: 'msg-1', usage: null });

    sqlite.exec(
      `INSERT INTO producer_messages (id, slug, seq, role, text, created_at, usage) VALUES ('msg-2', 'demo-01', 2, 'assistant', 'listo', 't', '{"inputTokens":10,"outputTokens":5,"costUsd":0.001}')`,
    );
    const withUsage = sqlite.prepare('select usage from producer_messages where id = ?').get('msg-2') as {
      usage: string | null;
    };
    expect(withUsage.usage).toBe('{"inputTokens":10,"outputTokens":5,"costUsd":0.001}');

    sqlite.close();
  });

  it('migrates from v2 to v3 without losing existing rows, adding the assets table', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 2));
    expect(currentUserVersion(sqlite)).toBe(2);

    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('demo-01', 't', 't')`);

    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 3));
    expect(currentUserVersion(sqlite)).toBe(3);

    const tables = sqlite
      .prepare("select name from sqlite_master where type = 'table'")
      .all() as Array<{ name: string }>;
    expect(tables.some((table) => table.name === 'assets')).toBe(true);

    sqlite.exec(
      `INSERT INTO assets (id, slug, path, file_name, proposed_role, proposal_reason, status, probe, created_at)
       VALUES ('asset-1', 'demo-01', 'raw/inbox/clip.mp4', 'clip.mp4', 'aroll', 'has-audio', 'pending', '{"kind":"video"}', 't')`,
    );
    const row = sqlite.prepare('select id, confirmed_role, confirmed_at from assets where id = ?').get('asset-1') as {
      id: string;
      confirmed_role: string | null;
      confirmed_at: string | null;
    };
    expect(row).toEqual({ id: 'asset-1', confirmed_role: null, confirmed_at: null });

    const projectRow = sqlite.prepare('select slug from projects where slug = ?').get('demo-01') as {
      slug: string;
    };
    expect(projectRow).toEqual({ slug: 'demo-01' });

    sqlite.close();
  });

  it('migrates from v3 to v4 keeping rows and defaulting them to footage', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 3));
    expect(currentUserVersion(sqlite)).toBe(3);
    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('legacy', 't', 't')`);

    applyMigrations(sqlite, MIGRATIONS);
    expect(currentUserVersion(sqlite)).toBe(MIGRATIONS[MIGRATIONS.length - 1]?.version);

    const row = sqlite.prepare('select slug, mode from projects where slug = ?').get('legacy');
    expect(row).toEqual({ slug: 'legacy', mode: 'footage' });
    sqlite.close();
  });

  it('migrates from v4 to v5 adding a nullable brand column', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 4));
    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('legacy', 't', 't')`);

    applyMigrations(sqlite, MIGRATIONS);

    const row = sqlite.prepare('select slug, brand from projects where slug = ?').get('legacy');
    expect(row).toEqual({ slug: 'legacy', brand: null });
    sqlite.close();
  });

  it('migrates a fresh :memory: database that matches the Drizzle schema exactly', () => {
    const sqlite = openMigratedMemoryDatabase();

    const tables = Object.values(schema) as SQLiteTable[];
    expect(tables.length).toBeGreaterThan(0);

    for (const table of tables) {
      const config = getTableConfig(table);
      const columnInfo = sqlite.pragma(`table_info(${config.name})`) as SqliteColumnInfo[];

      const actualColumnNames = columnInfo.map((column) => column.name).sort();
      const expectedColumnNames = config.columns.map((column) => column.name).sort();
      expect(actualColumnNames).toEqual(expectedColumnNames);

      for (const column of config.columns) {
        const info = columnInfo.find((candidate) => candidate.name === column.name);
        expect(info, `${config.name}.${column.name} missing from table_info`).toBeDefined();
        const expectedNotNull = Boolean(column.notNull) && !column.primary;
        expect(Boolean(info?.notnull)).toBe(expectedNotNull);
        expect(Boolean(info?.pk)).toBe(column.primary);
      }

      const foreignKeyInfo = sqlite.pragma(`foreign_key_list(${config.name})`) as SqliteForeignKeyInfo[];
      expect(foreignKeyInfo).toHaveLength(config.foreignKeys.length);

      for (const foreignKey of config.foreignKeys) {
        const reference = foreignKey.reference();
        const fromColumn = reference.columns[0]?.name;
        const toColumn = reference.foreignColumns[0]?.name;
        const toTable = getTableConfig(reference.foreignTable).name;

        const match = foreignKeyInfo.find(
          (candidate) => candidate.from === fromColumn && candidate.table === toTable && candidate.to === toColumn,
        );
        expect(match, `${config.name}.${String(fromColumn)} -> ${toTable}.${String(toColumn)} missing`).toBeDefined();
        expect(match?.on_delete.toLowerCase()).toBe(foreignKey.onDelete);
      }

      const indexInfo = sqlite.pragma(`index_list(${config.name})`) as SqliteIndexInfo[];
      const namedIndexes = indexInfo.filter((index) => !index.name.startsWith('sqlite_autoindex_'));
      expect(namedIndexes).toHaveLength(config.indexes.length);

      for (const index of config.indexes) {
        const match = namedIndexes.find((candidate) => candidate.name === index.config.name);
        expect(match, `index ${index.config.name} missing`).toBeDefined();
        expect(Boolean(match?.unique)).toBe(Boolean(index.config.unique));
      }
    }

    sqlite.close();
  });

  it('migrates from v5 to v6 creating the publications table', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 5));
    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('legacy', 't', 't')`);

    applyMigrations(sqlite, MIGRATIONS);

    expect(currentUserVersion(sqlite)).toBe(MIGRATIONS[MIGRATIONS.length - 1]?.version);
    const columns = sqlite.prepare('PRAGMA table_info(publications)').all() as { name: string }[];
    expect(columns.map((column) => column.name).sort()).toEqual([
      'channel_id',
      'created_at',
      'file',
      'id',
      'job_id',
      'platform',
      'privacy',
      'publish_at',
      'published_at',
      'slug',
      'status',
      'title',
      'url',
      'video_id',
    ]);
    sqlite.close();
  });

  it('migrates from v6 to v7 creating the publish_queue table', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 6));

    applyMigrations(sqlite, MIGRATIONS);

    expect(currentUserVersion(sqlite)).toBe(MIGRATIONS[MIGRATIONS.length - 1]?.version);
    const columns = sqlite.prepare('PRAGMA table_info(publish_queue)').all() as { name: string }[];
    expect(columns.map((column) => column.name).sort()).toEqual([
      'attempts',
      'channel_id',
      'created_at',
      'file',
      'id',
      'job_id',
      'last_error',
      'metadata',
      'next_attempt_at',
      'position',
      'slug',
      'status',
      'updated_at',
      'url',
    ]);
    sqlite.close();
  });

  it('migrates from v9 to v10 adding a nullable channel_id to publications and the publish queue', () => {
    const sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite, MIGRATIONS.filter((migration) => migration.version <= 9));
    sqlite.exec(`INSERT INTO projects (slug, created_at, updated_at) VALUES ('legacy', 't', 't')`);
    sqlite.exec(
      `INSERT INTO publications (id, slug, platform, file, title, privacy, status, created_at) VALUES ('p', 'legacy', 'youtube', 'out/a.mp4', 'A', 'public', 'published', 't')`,
    );

    applyMigrations(sqlite, MIGRATIONS);

    expect(currentUserVersion(sqlite)).toBe(MIGRATIONS[MIGRATIONS.length - 1]?.version);
    const row = sqlite.prepare('SELECT channel_id FROM publications WHERE id = ?').get('p') as { channel_id: string | null };
    expect(row.channel_id).toBeNull();
    const queueColumns = sqlite.prepare('PRAGMA table_info(publish_queue)').all() as { name: string }[];
    expect(queueColumns.map((column) => column.name)).toContain('channel_id');
    sqlite.close();
  });
});
