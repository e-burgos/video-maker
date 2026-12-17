import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeObjectStorage } from '../../__fixtures__/fake-object-storage';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import { requestLine } from '../../__fixtures__/http-request';
import type { ServerConfig } from '../../config/server-config';
import type { StoreConfig } from '../../config/store-config';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { handleRequest } from '../handle-request';
import { createRenderApiRuntime } from '../render-api-runtime';

const STORE: StoreConfig = { mediaRoot: '/media', dbPath: '/media/.studio/studio.db', maxUploadBytes: 2_147_483_648, objectStore: 'fs', motionAssetsRoot: '/assets', brandsRoot: '/brands' };
const CONFIG: ServerConfig = { host: '127.0.0.1', port: 4310, webRoot: null, accessToken: null };

const MANIFEST = {
  id: 'displayads',
  name: 'Display Ads',
  spokenName: 'Display Ads',
  tagline: 'Cada pantalla, bajo control.',
  logo: 'img/logo.svg',
  palette: { background: '#0B1E2B', accent: '#A78BFA', accent2: '#7C3AED', text: '#E8F2F0' },
  fonts: [{ family: 'Outfit', file: 'fonts/outfit.woff2' }],
  devices: {},
  images: {},
  music: [],
  voice: { id: 'es_AR-daniela-high', lengthScale: 1 },
  social: { planLabel: 'Display Ads', weeklyTargets: [{ network: 'instagram', count: 3 }] },
};

function setup(): RenderApiDependencies {
  const callLog = createCallLog();
  const storage = createFakeObjectStorage(callLog, {
    directories: ['/media', '/brands'],
    files: [{ path: '/brands/displayads/brand.json', contents: JSON.stringify(MANIFEST) }],
  });
  return createFakeRenderApiDependencies(callLog, {
    storage,
    clock: { nowIso: () => '2027-01-04T15:00:00.000Z' },
    listMotionBrands: async () => [{ id: 'displayads', source: 'user' as const, manifest: MANIFEST }],
  });
}

function jsonBody(value: unknown): AsyncIterable<Uint8Array> {
  return (async function* body() {
    yield new TextEncoder().encode(JSON.stringify(value));
  })();
}

async function call(deps: RenderApiDependencies, method: string, path: string, body?: unknown) {
  const request = requestLine({ method, path, ...(body === undefined ? {} : { headers: { 'content-type': 'application/json' }, body: jsonBody(body) }) });
  return handleRequest(request, deps, STORE, createRenderApiRuntime(deps), CONFIG);
}

describe('social briefs routes', () => {
  it('creates, reads, patches, imports, exports and deletes briefs', async () => {
    const deps = setup();

    const created = await call(deps, 'POST', '/social/briefs', { brand: 'displayads', title: 'La promo', format: 'reel', networks: ['instagram'] });
    expect(created.status).toBe(201);
    const id = (created.body as { brief: { id: string } }).brief.id;

    expect((await call(deps, 'GET', `/social/briefs/${id}`)).body).toMatchObject({ brief: { id, status: 'idea', turn: '—' } });
    expect((await call(deps, 'PATCH', `/social/briefs/${id}`, { cast: 'finalista' })).body).toMatchObject({ brief: { cast: 'finalista' } });
    expect((await call(deps, 'GET', '/social/briefs?brand=displayads&unscheduled=1')).body).toMatchObject({ briefs: [{ id }] });

    const imported = await call(deps, 'POST', '/social/briefs/import', { records: [{ id: 'da-reel-01', ml: 'Display Ads', red: 'IG + FB', fmt: 'Reel', est: 'Idea', tit: 'Del plan' }] });
    expect(imported.body).toMatchObject({ created: 1, updated: 0, skipped: [] });
    expect((await call(deps, 'GET', '/social/briefs/export?brand=displayads')).body).toEqual({
      records: [{ id: 'da-reel-01', fecha: '', vm: '', pub: '', cast: '' }],
    });

    expect((await call(deps, 'DELETE', `/social/briefs/${id}`)).status).toBe(204);
    expect((await call(deps, 'GET', `/social/briefs/${id}`)).status).toBe(404);
  });

  it('answers the weekly rhythm of the brands', async () => {
    const deps = setup();

    const response = await call(deps, 'GET', '/social/rhythm?week=2027-01-04');

    expect(response.body).toEqual({
      weekStart: '2027-01-04',
      weekEnd: '2027-01-10',
      rows: [{ brand: 'displayads', brandName: 'Display Ads', network: 'instagram', target: 3, count: 0, videosTarget: null, videosCount: 0, met: false, active: true }],
    });
  });
});
