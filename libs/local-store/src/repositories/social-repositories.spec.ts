import { drizzle } from 'drizzle-orm/better-sqlite3';
import type { BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import Database from 'better-sqlite3';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { applyMigrations } from '../database/migrations';
import * as schema from '../schema/studio-schema';
import { createSocialBriefsRepository } from './social-briefs-repository';
import type { NewSocialBriefRecord } from './social-briefs-repository';
import { createSocialConnectionsRepository } from './social-connections-repository';
import { createSocialPiecesRepository } from './social-pieces-repository';
import { createSocialScheduleRepository } from './social-schedule-repository';

const CREATED_AT = '2026-12-15T10:00:00.000Z';

describe('social repositories', () => {
  let sqlite: Database.Database;
  let db: BetterSQLite3Database<typeof schema>;

  beforeEach(() => {
    sqlite = new Database(':memory:');
    sqlite.pragma('foreign_keys = ON');
    applyMigrations(sqlite);
    db = drizzle(sqlite, { schema });
  });

  afterEach(() => {
    sqlite.close();
  });

  function seedConnection(id = 'ig-iagestion') {
    return createSocialConnectionsRepository(db).insert({
      id,
      network: 'instagram',
      label: 'IA Gestión',
      handle: '@iagestion.com.ar',
      method: 'business-suite',
      account: { businessId: '29571312635833719' },
      createdAt: CREATED_AT,
    });
  }

  it('shares one connection between several brands and replaces a brand link', () => {
    const connections = createSocialConnectionsRepository(db);
    seedConnection();
    seedConnection('ig-otra');

    connections.link({ brand: 'iagestion-webs', network: 'instagram', connectionId: 'ig-iagestion' });
    connections.link({ brand: 'iagestion-contable', network: 'instagram', connectionId: 'ig-iagestion' });
    connections.link({ brand: 'iagestion-contable', network: 'instagram', connectionId: 'ig-otra' });

    expect(connections.listLinks()).toEqual([
      { brand: 'iagestion-contable', network: 'instagram', connectionId: 'ig-otra' },
      { brand: 'iagestion-webs', network: 'instagram', connectionId: 'ig-iagestion' },
    ]);
    expect(connections.get('ig-iagestion')?.account).toEqual({ businessId: '29571312635833719' });
  });

  it('drops the brand links when a connection is removed', () => {
    const connections = createSocialConnectionsRepository(db);
    seedConnection();
    connections.link({ brand: 'iagestion', network: 'instagram', connectionId: 'ig-iagestion' });

    connections.remove('ig-iagestion');

    expect(connections.linksOfBrand('iagestion')).toEqual([]);
  });

  it('stores a piece as a draft and round-trips content, render and approval', () => {
    const pieces = createSocialPiecesRepository(db);
    pieces.insert({ id: 'p1', brand: 'iagestion', format: 'instagram-feed', title: 'Cinco señales', content: { caption: 'Hola' }, createdAt: CREATED_AT });

    pieces.update('p1', {
      status: 'approved',
      render: { files: ['social/p1/01.png'], contentHash: 'h1', renderedAt: CREATED_AT },
      approval: { contentHash: 'h1', userConfirmation: 'sí', approvedAt: CREATED_AT },
      updatedAt: CREATED_AT,
    });

    expect(pieces.get('p1')).toMatchObject({
      status: 'approved',
      content: { caption: 'Hola' },
      render: { files: ['social/p1/01.png'] },
      approval: { userConfirmation: 'sí' },
    });
    expect(pieces.list('otra-marca')).toEqual([]);
  });

  it('lists the schedule by brand and time range and cascades piece removal', () => {
    seedConnection();
    const pieces = createSocialPiecesRepository(db);
    const schedule = createSocialScheduleRepository(db);
    pieces.insert({ id: 'p1', brand: 'iagestion', format: 'instagram-feed', title: 'x', content: {}, createdAt: CREATED_AT });
    const base = { network: 'instagram' as const, connectionId: 'ig-iagestion', videoSlug: null, videoFile: null, videoPlacement: null, notes: null, createdAt: CREATED_AT };
    schedule.insert({ ...base, id: 's1', brand: 'iagestion', pieceId: 'p1', scheduledAt: '2027-01-05T22:00:00.000Z' });
    schedule.insert({ ...base, id: 's2', brand: 'iagestion', pieceId: null, videoSlug: 'reel-1', videoFile: 'out/reel.mp4', scheduledAt: '2027-02-01T22:00:00.000Z' });
    schedule.insert({ ...base, id: 's3', brand: 'opticagestion', pieceId: null, scheduledAt: '2027-01-06T22:00:00.000Z' });

    expect(schedule.list({ brand: 'iagestion', from: '2027-01-01', to: '2027-02-01' }).map((item) => item.id)).toEqual(['s1']);

    schedule.update('s1', { status: 'scheduled', handedOffHash: 'h1', handedOffAt: CREATED_AT, updatedAt: CREATED_AT });
    expect(schedule.get('s1')).toMatchObject({ status: 'scheduled', handedOffHash: 'h1' });

    pieces.remove('p1');
    expect(schedule.listForPiece('p1')).toEqual([]);
    expect(schedule.list().map((item) => item.id)).toEqual(['s3', 's2']);
  });

  function brief(overrides: Partial<NewSocialBriefRecord> = {}): NewSocialBriefRecord {
    return {
      id: 'brief_1',
      externalId: 'da-reel-01',
      brand: 'displayads',
      title: 'La promo de mañana',
      format: 'reel',
      networks: ['instagram', 'facebook'],
      audience: 'Comercios',
      pain: 'Cambiar precios a mano',
      hook: '¿Otra vez el cartel?',
      scenes: ['Cartel viejo', 'Pantalla nueva'],
      cta: 'Escribinos',
      caption: null,
      abTitles: ['A', 'B'],
      aiRequest: null,
      attachments: [{ name: 'toma.mp4', url: 'https://example.com/toma.mp4', type: 'video', poster: null }],
      author: 'Agustín',
      desiredDate: '2027-01-05',
      stage: 'idea',
      cast: null,
      pieceId: null,
      videoSlug: null,
      notes: null,
      createdAt: CREATED_AT,
      ...overrides,
    };
  }

  it('round-trips a brief with its lists and finds it by external id', () => {
    const briefs = createSocialBriefsRepository(db);
    briefs.insert(brief());

    briefs.update('brief_1', { stage: 'script-ready', cast: 'finalista', scenes: ['Una sola'], updatedAt: '2026-12-16T10:00:00.000Z' });

    expect(briefs.getByExternalId('da-reel-01')).toMatchObject({
      id: 'brief_1',
      stage: 'script-ready',
      cast: 'finalista',
      networks: ['instagram', 'facebook'],
      scenes: ['Una sola'],
      abTitles: ['A', 'B'],
      attachments: [{ name: 'toma.mp4', type: 'video' }],
      updatedAt: '2026-12-16T10:00:00.000Z',
    });
    expect(briefs.list('otra-marca')).toEqual([]);
  });

  it('keeps external ids unique but allows many briefs without one', () => {
    const briefs = createSocialBriefsRepository(db);
    briefs.insert(brief());
    briefs.insert(brief({ id: 'brief_2', externalId: null }));
    briefs.insert(brief({ id: 'brief_3', externalId: null }));

    expect(() => briefs.insert(brief({ id: 'brief_4' }))).toThrow();
    expect(briefs.list('displayads')).toHaveLength(3);
  });

  it('unlinks the piece of a brief when the piece is removed', () => {
    const pieces = createSocialPiecesRepository(db);
    const briefs = createSocialBriefsRepository(db);
    pieces.insert({ id: 'p1', brand: 'displayads', format: 'instagram-feed', title: 'x', content: {}, createdAt: CREATED_AT });
    briefs.insert(brief({ pieceId: 'p1' }));

    pieces.remove('p1');

    expect(briefs.get('brief_1')?.pieceId).toBeNull();
    briefs.remove('brief_1');
    expect(briefs.get('brief_1')).toBeNull();
  });
});

