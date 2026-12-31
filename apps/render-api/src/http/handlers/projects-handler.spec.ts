import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeObjectStorage } from '../../__fixtures__/fake-object-storage';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import { requestLine } from '../../__fixtures__/http-request';
import type { StoreConfig } from '../../config/store-config';
import { toErrorPayload } from '../../errors/to-error-payload';
import { MAX_JSON_BODY_BYTES } from '../read-json-body';
import {
  handleCreateProject,
  handleDeleteProject,
  handleGetProject,
  handleListProjects,
  handlePutProjectBrand,
  handlePutProjectNetworks,
  handlePutProjectPieceType,
  handlePutProjectPlacement,
} from './projects-handler';

const STORE: StoreConfig = {
  mediaRoot: '/media',
  dbPath: '/media/.studio/studio.db',
  maxUploadBytes: 2_147_483_648,
  objectStore: 'fs',
  motionAssetsRoot: '/repo/libs/motion-graphics/assets', brandsRoot: '/brands',
};

async function* textBody(text: string): AsyncGenerator<Uint8Array> {
  yield new TextEncoder().encode(text);
}

function jsonBody(value: unknown): AsyncGenerator<Uint8Array> {
  return textBody(JSON.stringify(value));
}

async function caughtErrorPayload(promise: Promise<unknown>): Promise<ReturnType<typeof toErrorPayload>> {
  return promise.then(
    () => {
      throw new Error('expected the handler to reject');
    },
    (error: unknown) => toErrorPayload(error),
  );
}

const PROJECT_SUMMARY_KEYS = ['brand', 'category', 'folder', 'lastPublication', 'layout', 'mode', 'pieceType', 'slug', 'targetNetworks', 'title'];
const PROJECT_DETAIL_KEYS = ['assetCounts', 'assetSource', 'brand', 'brandMissing', 'captionTheme', 'layout', 'mode', 'pieceType', 'slug', 'targetNetworks', 'title'];
const PLACEMENT_BODY_KEYS = ['placement', 'slug'];
const PLACEMENT_KEYS = ['archived', 'categoryId', 'folderId'];
const DELETE_BODY_KEYS = ['deleted', 'slug'];

describe('handleListProjects', () => {
  it('answers 200 with an empty array when no project was ever created', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog);
    const deps = createFakeRenderApiDependencies(callLog, { storage });

    const response = await handleListProjects(deps, STORE);

    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('lists one entry per project row sorted by slug with its layout flags', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog, {
      directories: [
        `${STORE.mediaRoot}/zeta-project`,
        `${STORE.mediaRoot}/zeta-project/raw`,
        `${STORE.mediaRoot}/zeta-project/out`,
        `${STORE.mediaRoot}/acme-launch`,
        `${STORE.mediaRoot}/acme-launch/raw`,
        `${STORE.mediaRoot}/acme-launch/out`,
      ],
      files: [
        { path: `${STORE.mediaRoot}/acme-launch/work/catalog.json`, contents: '{}' },
        { path: `${STORE.mediaRoot}/acme-launch/raw/aroll/clip-0001.mp4`, contents: 'x' },
        { path: `${STORE.mediaRoot}/acme-launch/out/final.mp4`, contents: 'x' },
      ],
    });
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    deps.localStore.projects.insert('zeta-project');
    deps.localStore.projects.insert('acme-launch');
    deps.localStore.publications.insert({
      id: 'pub-old',
      slug: 'acme-launch',
      platform: 'youtube',
      file: 'out/final.mp4',
      title: 'Old',
      privacy: 'public',
      status: 'failed',
      publishAt: null,
      jobId: null,
      createdAt: '2026-10-08T09:00:00.000Z',
    });
    deps.localStore.publications.insert({
      id: 'pub-new',
      slug: 'acme-launch',
      platform: 'youtube',
      file: 'out/final.mp4',
      title: 'New',
      privacy: 'public',
      status: 'published',
      publishAt: null,
      jobId: null,
      createdAt: '2026-10-08T10:00:00.000Z',
    });
    deps.localStore.publications.update('pub-new', { status: 'published', url: 'https://youtu.be/abc' });

    const response = await handleListProjects(deps, STORE);

    expect(response.body).toEqual([
      {
        slug: 'acme-launch',
        mode: 'footage',
        brand: null,
        title: null,
        pieceType: null,
      targetNetworks: [],
        targetNetworks: [],
        layout: { raw: true, catalog: true, timeline: false, edl: false, out: true },
        lastPublication: { platform: 'youtube', url: 'https://youtu.be/abc', status: 'published' },
        folder: null,
        category: null,
      },
      {
        slug: 'zeta-project',
        mode: 'footage',
        brand: null,
        title: null,
        pieceType: null,
      targetNetworks: [],
        targetNetworks: [],
        lastPublication: null,
        folder: null,
        category: null,
        layout: { raw: false, catalog: false, timeline: false, edl: false, out: false },
      },
    ]);
    expect(Object.keys(response.body as object).length).toBeGreaterThan(0);
    for (const summary of response.body as readonly unknown[]) {
      expect(Object.keys(summary as object).sort()).toEqual(PROJECT_SUMMARY_KEYS);
    }
  });

  it('does not list a project row whose directory was removed, and does not insert on read', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog, {
      directories: [`${STORE.mediaRoot}/valid-project`, `${STORE.mediaRoot}/valid-project/raw`],
    });
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    deps.localStore.projects.insert('valid-project');
    deps.localStore.projects.insert('ghost-project');

    const response = await handleListProjects(deps, STORE);

    expect(response.body).toEqual([
      {
        slug: 'valid-project',
        mode: 'footage',
        brand: null,
        title: null,
        pieceType: null,
      targetNetworks: [],
        targetNetworks: [],
        lastPublication: null,
        folder: null,
        category: null,
        layout: { raw: false, catalog: false, timeline: false, edl: false, out: false },
      },
    ]);
  });
});

describe('handleCreateProject', () => {
  it('rejects an invalid slug with PROJECT_SLUG_INVALID before invoking any storage port', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog);
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody({ slug: 'Not Valid' }) });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toMatchObject({
      code: 'PROJECT_SLUG_INVALID',
    });
    expect(callLog.ports()).toEqual([]);
  });

  it('creates the eight layout directories in order, inserts the row and answers 201 with honest, content-based layout flags (US-017-QA-008: raw/out are empty on a brand-new project)', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog);
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    const request = requestLine({
      method: 'POST',
      path: '/projects',
      body: jsonBody({ slug: 'smoke-ingest' }),
    });

    const response = await handleCreateProject(deps, STORE, undefined, request);

    expect(response.status).toBe(201);
    expect(response.headers.location).toBe('/projects/smoke-ingest');
    expect(Object.keys(response.body as object).sort()).toEqual(PROJECT_DETAIL_KEYS);
    expect(response.body).toEqual({
      slug: 'smoke-ingest',
      mode: 'footage',
      brand: null,
      title: null,
      pieceType: null,
      targetNetworks: [],
      brandMissing: false,
      captionTheme: null,
      layout: { raw: false, catalog: false, timeline: false, edl: false, out: false },
      assetSource: 'raw-scan',
      assetCounts: { aroll: 0, broll: 0, image: 0, audio: 0, voice: 0, logo: 0, reference: 0 },
    });
    expect(deps.localStore.projects.exists('smoke-ingest')).toBe(true);

    const ensureDirectoryCalls = callLog
      .entries()
      .filter((entry) => entry.port === 'ensureDirectory')
      .map((entry) => entry.input);
    expect(ensureDirectoryCalls).toEqual([
      `${STORE.mediaRoot}/smoke-ingest/raw/aroll`,
      `${STORE.mediaRoot}/smoke-ingest/raw/broll`,
      `${STORE.mediaRoot}/smoke-ingest/raw/images`,
      `${STORE.mediaRoot}/smoke-ingest/raw/audio`,
      `${STORE.mediaRoot}/smoke-ingest/raw/voice`,
      `${STORE.mediaRoot}/smoke-ingest/raw/logo`,
      `${STORE.mediaRoot}/smoke-ingest/work`,
      `${STORE.mediaRoot}/smoke-ingest/out`,
    ]);
  });

  it('answers 409 PROJECT_ALREADY_EXISTS without touching the existing project or inserting a second row', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog, {
      directories: [`${STORE.mediaRoot}/smoke-ingest`],
    });
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    const request = requestLine({
      method: 'POST',
      path: '/projects',
      body: jsonBody({ slug: 'smoke-ingest' }),
    });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toMatchObject({
      code: 'PROJECT_ALREADY_EXISTS',
    });
    expect(callLog.ports()).not.toContain('ensureDirectory');
    expect(deps.localStore.projects.exists('smoke-ingest')).toBe(false);
  });

  it('answers 400 REQUEST_BODY_INVALID_JSON and 413 REQUEST_BODY_TOO_LARGE for a malformed body', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog);

    const invalidJsonRequest = requestLine({
      method: 'POST',
      path: '/projects',
      body: textBody('not json'),
    });
    await expect(handleCreateProject(deps, STORE, undefined, invalidJsonRequest)).rejects.toMatchObject({
      code: 'REQUEST_BODY_INVALID_JSON',
    });

    const notAnObjectRequest = requestLine({
      method: 'POST',
      path: '/projects',
      body: textBody(JSON.stringify(['smoke-ingest'])),
    });
    await expect(handleCreateProject(deps, STORE, undefined, notAnObjectRequest)).rejects.toMatchObject({
      code: 'REQUEST_BODY_INVALID_JSON',
    });

    const missingSlugRequest = requestLine({
      method: 'POST',
      path: '/projects',
      body: textBody(JSON.stringify({ slug: 123 })),
    });
    await expect(handleCreateProject(deps, STORE, undefined, missingSlugRequest)).rejects.toMatchObject({
      code: 'REQUEST_BODY_INVALID_JSON',
    });

    const tooLargeRequest = requestLine({
      method: 'POST',
      path: '/projects',
      body: textBody(JSON.stringify({ slug: `${'x'.repeat(MAX_JSON_BODY_BYTES)}` })),
    });
    await expect(handleCreateProject(deps, STORE, undefined, tooLargeRequest)).rejects.toMatchObject({
      code: 'REQUEST_BODY_TOO_LARGE',
    });
  });

  it('answers the exact same error for an empty body as for a syntactically invalid one', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog);

    const invalidJsonRequest = requestLine({ method: 'POST', path: '/projects', body: textBody('not json') });
    const emptyBodyRequest = requestLine({ method: 'POST', path: '/projects' });

    const invalidJsonPayload = await caughtErrorPayload(
      handleCreateProject(deps, STORE, undefined, invalidJsonRequest),
    );
    const emptyBodyPayload = await caughtErrorPayload(
      handleCreateProject(deps, STORE, undefined, emptyBodyRequest),
    );

    expect(Object.keys(emptyBodyPayload).sort()).toEqual(Object.keys(invalidJsonPayload).sort());
    expect(emptyBodyPayload).toEqual(invalidJsonPayload);
    expect(emptyBodyPayload.code).toBe('REQUEST_BODY_INVALID_JSON');
  });
});

describe('handleGetProject', () => {
  it('answers 404 PROJECT_NOT_FOUND and 200 with the same keys as before for the detail route', async () => {
    const missingCallLog = createCallLog();
    const missingDeps = createFakeRenderApiDependencies(missingCallLog, {
      storage: createFakeObjectStorage(missingCallLog),
    });
    await expect(handleGetProject(missingDeps, STORE, { slug: 'smoke-ingest' })).rejects.toMatchObject({
      code: 'PROJECT_NOT_FOUND',
    });

    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog, {
      directories: [
        `${STORE.mediaRoot}/smoke-ingest`,
        `${STORE.mediaRoot}/smoke-ingest/raw`,
        `${STORE.mediaRoot}/smoke-ingest/raw/aroll`,
      ],
      files: [{ path: `${STORE.mediaRoot}/smoke-ingest/raw/aroll/clip01.mp4`, contents: 'bytes' }],
    });
    const deps = createFakeRenderApiDependencies(callLog, { storage });

    const response = await handleGetProject(deps, STORE, { slug: 'smoke-ingest' });

    expect(response.status).toBe(200);
    expect(Object.keys(response.body as object).sort()).toEqual(PROJECT_DETAIL_KEYS);
    expect(response.body).toMatchObject({
      slug: 'smoke-ingest',
      assetSource: 'raw-scan',
      assetCounts: { aroll: 1, broll: 0, image: 0, audio: 0, voice: 0 },
    });
  });
});

interface SeededPlacement {
  readonly folderId: string | null;
  readonly categoryId: string | null;
  readonly archived: boolean;
}

function projectFixture(slug: string, placement?: SeededPlacement) {
  const callLog = createCallLog();
  const storage = createFakeObjectStorage(callLog, {
    directories: [
      `${STORE.mediaRoot}/${slug}`,
      `${STORE.mediaRoot}/${slug}/raw`,
      `${STORE.mediaRoot}/${slug}/out`,
    ],
    files: [{ path: `${STORE.mediaRoot}/${slug}/raw/aroll/take.mp4`, contents: 'video bytes' }],
  });
  const deps = createFakeRenderApiDependencies(callLog, { storage });
  deps.localStore.projects.insert(slug);
  deps.localStore.organization.createFolder('display-ads', 'Display Ads');
  deps.localStore.organization.createCategory('campanas', 'display-ads', 'Campañas');
  if (placement !== undefined) {
    deps.localStore.organization.setPlacement(slug, placement);
  }
  return { callLog, storage, deps };
}

describe('handlePutProjectPlacement', () => {
  it('files the video under a folder and a category', async () => {
    const { deps } = projectFixture('editar-campana');

    const response = await handlePutProjectPlacement(
      deps,
      STORE,
      { slug: 'editar-campana' },
      requestLine({
        method: 'PUT',
        path: '/projects/editar-campana/placement',
        body: jsonBody({ folderId: 'display-ads', categoryId: 'campanas' }),
      }),
    );

    expect(response.status).toBe(200);
    expect(Object.keys(response.body as object).sort()).toEqual(PLACEMENT_BODY_KEYS);
    expect(Object.keys((response.body as { placement: object }).placement).sort()).toEqual(PLACEMENT_KEYS);
    expect(response.body).toEqual({
      slug: 'editar-campana',
      placement: { folderId: 'display-ads', categoryId: 'campanas', archived: false },
    });
  });

  it('archives without moving the video out of its folder', async () => {
    const { deps } = projectFixture('editar-campana', {
      folderId: 'display-ads',
      categoryId: 'campanas',
      archived: false,
    });

    const response = await handlePutProjectPlacement(
      deps,
      STORE,
      { slug: 'editar-campana' },
      requestLine({
        method: 'PUT',
        path: '/projects/editar-campana/placement',
        body: jsonBody({ folderId: 'display-ads', categoryId: 'campanas', archived: true }),
      }),
    );

    expect(response.body).toEqual({
      slug: 'editar-campana',
      placement: { folderId: 'display-ads', categoryId: 'campanas', archived: true },
    });
  });

  it('refuses a folder that does not exist instead of writing a dangling placement', async () => {
    const { deps } = projectFixture('editar-campana');

    const payload = await caughtErrorPayload(
      handlePutProjectPlacement(
        deps,
        STORE,
        { slug: 'editar-campana' },
        requestLine({
          method: 'PUT',
          path: '/projects/editar-campana/placement',
          body: jsonBody({ folderId: 'ghost', categoryId: null }),
        }),
      ),
    );

    expect(payload.code).toBe('FOLDER_NOT_FOUND');
  });

  it('refuses a category that belongs to another folder', async () => {
    const { deps } = projectFixture('editar-campana');
    deps.localStore.organization.createFolder('other', 'Other');

    const payload = await caughtErrorPayload(
      handlePutProjectPlacement(
        deps,
        STORE,
        { slug: 'editar-campana' },
        requestLine({
          method: 'PUT',
          path: '/projects/editar-campana/placement',
          body: jsonBody({ folderId: 'other', categoryId: 'campanas' }),
        }),
      ),
    );

    expect(payload.code).toBe('FOLDER_CATEGORY_NOT_FOUND');
  });

  it('refuses a category with no folder, which would be an orphan', async () => {
    const { deps } = projectFixture('editar-campana');

    const payload = await caughtErrorPayload(
      handlePutProjectPlacement(
        deps,
        STORE,
        { slug: 'editar-campana' },
        requestLine({
          method: 'PUT',
          path: '/projects/editar-campana/placement',
          body: jsonBody({ folderId: null, categoryId: 'campanas' }),
        }),
      ),
    );

    expect(payload.code).toBe('VIDEO_PLACEMENT_INVALID');
  });

  it('answers 404 for a video whose directory is not there', async () => {
    const { deps } = projectFixture('editar-campana');

    const payload = await caughtErrorPayload(
      handlePutProjectPlacement(
        deps,
        STORE,
        { slug: 'never-created' },
        requestLine({
          method: 'PUT',
          path: '/projects/never-created/placement',
          body: jsonBody({ folderId: null, categoryId: null }),
        }),
      ),
    );

    expect(payload.code).toBe('PROJECT_NOT_FOUND');
  });
});

describe('handleDeleteProject', () => {
  it('removes the whole directory, the row and cascades the placement', async () => {
    const { deps, callLog } = projectFixture('editar-campana', {
      folderId: 'display-ads',
      categoryId: 'campanas',
      archived: true,
    });

    const response = await handleDeleteProject(deps, STORE, { slug: 'editar-campana' });

    expect(response.status).toBe(200);
    expect(Object.keys(response.body as object).sort()).toEqual(DELETE_BODY_KEYS);
    expect(response.body).toEqual({ slug: 'editar-campana', deleted: true });
    expect(callLog.entries()).toContainEqual({
      port: 'removeDirectory',
      input: `${STORE.mediaRoot}/editar-campana`,
    });

    expect(deps.localStore.projects.exists('editar-campana')).toBe(false);
    expect(deps.localStore.organization.getOrganization().videos).toEqual({});
  });

  it('answers 404 and deletes nothing when the video does not exist', async () => {
    const { deps, callLog } = projectFixture('editar-campana');

    const payload = await caughtErrorPayload(handleDeleteProject(deps, STORE, { slug: 'never-created' }));

    expect(payload.code).toBe('PROJECT_NOT_FOUND');
    expect(callLog.ports()).not.toContain('removeDirectory');
  });

  it('forgets a registered video whose directory no longer exists, with its placement', async () => {
    const { deps, callLog } = projectFixture('editar-campana');
    deps.localStore.projects.insert('motion');
    deps.localStore.organization.setPlacement('motion', { folderId: null, categoryId: null, archived: true });

    const response = await handleDeleteProject(deps, STORE, { slug: 'motion' });

    expect(response.body).toEqual({ slug: 'motion', deleted: true });
    expect(deps.localStore.projects.exists('motion')).toBe(false);
    expect(deps.localStore.organization.getOrganization().videos).not.toHaveProperty('motion');
    expect(callLog.ports()).not.toContain('removeDirectory');
  });

  it('refuses a slug that is not a single kebab-case segment, so no path escapes the media root', async () => {
    const { deps, callLog } = projectFixture('editar-campana');

    const payload = await caughtErrorPayload(handleDeleteProject(deps, STORE, { slug: '../../etc' }));

    expect(payload.code).toBe('PROJECT_SLUG_INVALID');
    expect(callLog.ports()).not.toContain('removeDirectory');
  });
});

describe('project mode', () => {
  async function createWith(body: unknown) {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog);
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody(body) });
    return { deps, storage, run: () => handleCreateProject(deps, STORE, undefined, request) };
  }

  it('defaults to footage and creates no motion directory', async () => {
    const { deps, storage, run } = await createWith({ slug: 'plain' });

    const response = await run();

    expect((response.body as { mode: string }).mode).toBe('footage');
    expect(deps.localStore.projects.get('plain')?.mode).toBe('footage');
    expect(await storage.stat('/media/plain/motion')).toBeNull();
  });

  it('creates a motion project with its motion directory and reports the mode on GET and list', async () => {
    const { deps, storage, run } = await createWith({ slug: 'promo', mode: 'motion' });

    const created = await run();

    expect((created.body as { mode: string }).mode).toBe('motion');
    expect(deps.localStore.projects.get('promo')?.mode).toBe('motion');
    expect((await storage.stat('/media/promo/motion'))?.kind).toBe('directory');

    const detail = await handleGetProject(deps, STORE, { slug: 'promo' });
    const list = await handleListProjects(deps, STORE);
    expect(Object.keys(detail.body as object).sort()).toEqual(PROJECT_DETAIL_KEYS);
    expect(detail.body).toMatchObject({ mode: 'motion' });
    expect((list.body as { mode: string }[]).map((entry) => entry.mode)).toEqual(['motion']);
  });

  it('creates a 3d project with its motion directory and reports the mode', async () => {
    const { deps, storage, run } = await createWith({ slug: 'mundo', mode: '3d' });

    const created = await run();

    expect((created.body as { mode: string }).mode).toBe('3d');
    expect(deps.localStore.projects.get('mundo')?.mode).toBe('3d');
    expect((await storage.stat('/media/mundo/motion'))?.kind).toBe('directory');
  });

  it('rejects an unknown mode with 400 and creates nothing', async () => {
    const { deps, run } = await createWith({ slug: 'promo', mode: 'hologram' });

    const payload = await caughtErrorPayload(run());

    expect(payload.code).toBe('REQUEST_BODY_INVALID_JSON');
    expect(payload.resource).toBe('mode');
    expect(deps.localStore.projects.exists('promo')).toBe(false);
  });
});

const ACME_BRAND_FILE = { path: '/brands/acme/brand.json', contents: '{}' };

function brandedFixture(slug: string, brand: string | null = null) {
  const callLog = createCallLog();
  const storage = createFakeObjectStorage(callLog, {
    directories: [`${STORE.mediaRoot}/${slug}`, `${STORE.mediaRoot}/${slug}/raw`, `${STORE.mediaRoot}/${slug}/out`],
    files: [ACME_BRAND_FILE],
  });
  const deps = createFakeRenderApiDependencies(callLog, { storage });
  deps.localStore.projects.insert(slug, null, 'motion', brand);
  return { callLog, storage, deps };
}

describe('project title', () => {
  it('keeps the accented title given at creation and reports it in the detail and the list', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({
      method: 'POST',
      path: '/projects',
      body: jsonBody({ slug: 'cafe-aroma', title: '  Café Aroma  ' }),
    });

    const response = await handleCreateProject(deps, STORE, undefined, request);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ slug: 'cafe-aroma', title: 'Café Aroma' });
    const list = await handleListProjects(deps, STORE);
    expect((list.body as readonly { title: string | null }[])[0]?.title).toBe('Café Aroma');
  });

  it('rejects a blank title', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody({ slug: 'sin-titulo', title: '   ' }) });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toThrow();
  });
});

describe('project placement on create', () => {
  it('places the new video in the folder and category it names, creating them when missing', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({
      method: 'POST',
      path: '/projects',
      body: jsonBody({ slug: 'ubicado', folder: 'IA Gestión', category: 'Contable - Tutoriales' }),
    });

    const response = await handleCreateProject(deps, STORE, undefined, request);

    expect(response.status).toBe(201);
    const list = await handleListProjects(deps, STORE);
    expect((list.body as readonly object[])[0]).toMatchObject({
      folder: { id: 'ia-gestion', name: 'IA Gestión' },
      category: { id: 'contable-tutoriales', name: 'Contable - Tutoriales' },
    });
  });

  it('rejects a category without a folder before creating the project', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody({ slug: 'sin-carpeta', category: 'Reels' }) });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toThrow();
    expect(deps.localStore.projects.get('sin-carpeta')).toBeNull();
  });
});

describe('project brand', () => {
  it('creates a project with a library brand and reports it in the detail and the list', async () => {
    const callLog = createCallLog();
    const storage = createFakeObjectStorage(callLog, { files: [ACME_BRAND_FILE] });
    const deps = createFakeRenderApiDependencies(callLog, { storage });
    const request = requestLine({
      method: 'POST',
      path: '/projects',
      body: jsonBody({ slug: 'con-marca', mode: 'motion', brand: 'acme' }),
    });

    const response = await handleCreateProject(deps, STORE, undefined, request);

    expect(response.status).toBe(201);
    expect(Object.keys(response.body as object).sort()).toEqual(PROJECT_DETAIL_KEYS);
    expect(response.body).toMatchObject({ brand: 'acme', brandMissing: false });
    const list = await handleListProjects(deps, STORE);
    expect(Object.keys((list.body as readonly object[])[0] as object).sort()).toEqual(PROJECT_SUMMARY_KEYS);
    expect(deps.localStore.projects.get('con-marca')?.brand).toBe('acme');
  });

  it('rejects a brand that is not in the library without creating the project', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody({ slug: 'sin-marca', brand: 'ghost' }) });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toMatchObject({ code: 'BRAND_UNKNOWN' });
    expect(deps.localStore.projects.exists('sin-marca')).toBe(false);
  });

  it('rejects a non-string brand', async () => {
    const callLog = createCallLog();
    const deps = createFakeRenderApiDependencies(callLog, { storage: createFakeObjectStorage(callLog) });
    const request = requestLine({ method: 'POST', path: '/projects', body: jsonBody({ slug: 'otra', brand: 7 }) });

    await expect(handleCreateProject(deps, STORE, undefined, request)).rejects.toMatchObject({
      code: 'REQUEST_BODY_INVALID_JSON',
    });
  });

  it('changes and clears the brand with PUT and answers the project detail', async () => {
    const { deps } = brandedFixture('cambiar');

    const set = await handlePutProjectBrand(
      deps,
      STORE,
      { slug: 'cambiar' },
      requestLine({ method: 'PUT', path: '/projects/cambiar/brand', body: jsonBody({ brand: 'acme' }) }),
    );
    expect(set.status).toBe(200);
    expect(Object.keys(set.body as object).sort()).toEqual(PROJECT_DETAIL_KEYS);
    expect(set.body).toMatchObject({ slug: 'cambiar', brand: 'acme', brandMissing: false });

    const cleared = await handlePutProjectBrand(
      deps,
      STORE,
      { slug: 'cambiar' },
      requestLine({ method: 'PUT', path: '/projects/cambiar/brand', body: jsonBody({ brand: null }) }),
    );
    expect(cleared.body).toMatchObject({ brand: null, brandMissing: false });
  });

  it('guarda y borra el tipo de pieza con PUT y lo devuelve en el detalle (FIX-e-burgos-140)', async () => {
    const { deps } = brandedFixture('spot');

    const set = await handlePutProjectPieceType(
      deps,
      STORE,
      { slug: 'spot' },
      requestLine({ method: 'PUT', path: '/projects/spot/piece-type', body: jsonBody({ pieceType: 'ad-spot' }) }),
    );
    expect(set.status).toBe(200);
    expect(set.body).toMatchObject({ slug: 'spot', pieceType: 'ad-spot' });
    expect(deps.localStore.projects.get('spot')?.pieceType).toBe('ad-spot');

    const cleared = await handlePutProjectPieceType(
      deps,
      STORE,
      { slug: 'spot' },
      requestLine({ method: 'PUT', path: '/projects/spot/piece-type', body: jsonBody({ pieceType: null }) }),
    );
    expect(cleared.body).toMatchObject({ pieceType: null });
  });

  it('guarda las redes de destino con PUT, sin repetidas, y las devuelve en el detalle (FIX-e-burgos-143)', async () => {
    const { deps } = brandedFixture('reel');

    const set = await handlePutProjectNetworks(
      deps,
      STORE,
      { slug: 'reel' },
      requestLine({ method: 'PUT', path: '/projects/reel/networks', body: jsonBody({ networks: ['instagram', 'facebook', 'instagram'] }) }),
    );
    expect(set.status).toBe(200);
    expect(set.body).toMatchObject({ slug: 'reel', targetNetworks: ['instagram', 'facebook'] });
    expect(deps.localStore.projects.get('reel')?.targetNetworks).toEqual(['instagram', 'facebook']);
  });

  it('rechaza una red de destino desconocida', async () => {
    const { deps } = brandedFixture('reel');

    await expect(
      handlePutProjectNetworks(
        deps,
        STORE,
        { slug: 'reel' },
        requestLine({ method: 'PUT', path: '/projects/reel/networks', body: jsonBody({ networks: ['myspace'] }) }),
      ),
    ).rejects.toMatchObject({ code: 'REQUEST_BODY_INVALID_JSON' });
  });

  it('rechaza un tipo de pieza desconocido', async () => {
    const { deps } = brandedFixture('spot');

    await expect(
      handlePutProjectPieceType(
        deps,
        STORE,
        { slug: 'spot' },
        requestLine({ method: 'PUT', path: '/projects/spot/piece-type', body: jsonBody({ pieceType: 'software-demo' }) }),
      ),
    ).rejects.toMatchObject({ code: 'REQUEST_BODY_INVALID_JSON' });
  });

  it('rejects an unknown brand and a missing project on PUT', async () => {
    const { deps } = brandedFixture('cambiar');

    await expect(
      handlePutProjectBrand(
        deps,
        STORE,
        { slug: 'cambiar' },
        requestLine({ method: 'PUT', path: '/projects/cambiar/brand', body: jsonBody({ brand: 'ghost' }) }),
      ),
    ).rejects.toMatchObject({ code: 'BRAND_UNKNOWN' });
    await expect(
      handlePutProjectBrand(
        deps,
        STORE,
        { slug: 'no-existe' },
        requestLine({ method: 'PUT', path: '/projects/no-existe/brand', body: jsonBody({ brand: 'acme' }) }),
      ),
    ).rejects.toMatchObject({ code: 'PROJECT_NOT_FOUND' });
  });

  it('flags a project whose brand was deleted from the library without touching the row', async () => {
    const { deps } = brandedFixture('huerfano', 'borrada');

    const response = await handleGetProject(deps, STORE, { slug: 'huerfano' });

    expect(response.body).toMatchObject({ brand: 'borrada', brandMissing: true });
    expect(deps.localStore.projects.get('huerfano')?.brand).toBe('borrada');
  });
});
