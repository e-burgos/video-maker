import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeObjectStorage } from '../__fixtures__/fake-object-storage';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { createSocialConnection, deleteSocialConnection, linkBrandConnection, listSocialConnections } from './social-connections-service';
import { parseSocialPieceContent } from './social-piece-content';
import { approveSocialPiece, createSocialPiece, deleteSocialPiece, patchSocialPiece, pieceContentHash, renderSocialPieceById } from './social-pieces-service';
import { confirmScheduled, createScheduleItem, scheduleHandoff, socialCalendar, updateScheduleItem } from './social-schedule-service';

const STORE: StoreConfig = {
  mediaRoot: '/media',
  dbPath: '/media/.studio/studio.db',
  maxUploadBytes: 2_147_483_648,
  objectStore: 'fs',
  motionAssetsRoot: '/assets',
  brandsRoot: '/brands',
};

function manifest(id: string) {
  return {
    id,
    name: id.toUpperCase(),
    spokenName: id,
    tagline: 'Gestión asistida.',
    url: 'iagestion.com.ar',
    logo: 'img/logo.svg',
    palette: { background: '#0B1E2B', accent: '#A78BFA', accent2: '#7C3AED', text: '#E8F2F0', highlight: '#F5A623' },
    typography: { display: 'Sora', body: 'Outfit' },
    fonts: [
      { family: 'Sora', file: 'fonts/sora.ttf' },
      { family: 'Outfit', file: 'fonts/outfit.woff2' },
    ],
    devices: {},
    images: {},
    music: [],
    voice: { id: 'es_AR-daniela-high', lengthScale: 1 },
  };
}

function setup(): { deps: RenderApiDependencies; callLog: ReturnType<typeof createCallLog> } {
  const callLog = createCallLog();
  const brands = ['iagestion-webs', 'iagestion-contable'];
  const storage = createFakeObjectStorage(callLog, {
    directories: ['/media', '/brands'],
    files: brands.flatMap((id) => [
      { path: `/brands/${id}/brand.json`, contents: JSON.stringify(manifest(id)) },
      { path: `/brands/${id}/img/logo.svg`, contents: '<svg viewBox="0 0 400 100"/>' },
    ]),
  });
  return { deps: createFakeRenderApiDependencies(callLog, { storage }), callLog };
}

const CAROUSEL_CONTENT = {
  slides: [
    { kind: 'template', layout: 'cover', title: 'Tu web *vende* sola', eyebrow: 'Webs' },
    { kind: 'template', layout: 'list', title: 'Qué incluye', items: ['Dominio propio', 'Pedidos por WhatsApp'] },
    { kind: 'template', layout: 'cta', title: 'Escribinos', footer: 'iagestion.com.ar' },
  ],
  caption: 'Tu web conectada al panel.',
  hashtags: ['webs', '#pymes'],
};

function sharedInstagram(deps: RenderApiDependencies): string {
  const connection = createSocialConnection(deps, {
    network: 'instagram',
    label: 'IA Gestión',
    handle: '@iagestion.com.ar',
    method: 'business-suite',
    account: { businessId: '29571312635833719' },
  });
  linkBrandConnection(deps, 'iagestion-webs', 'instagram', connection.id);
  linkBrandConnection(deps, 'iagestion-contable', 'instagram', connection.id);
  return connection.id;
}

async function approvedCarousel(deps: RenderApiDependencies): Promise<string> {
  const piece = await createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-carousel', title: 'Tu web vende sola', content: CAROUSEL_CONTENT });
  await renderSocialPieceById(deps, STORE, piece.id);
  approveSocialPiece(deps, piece.id, { userConfirmation: 'sí, aprobada' });
  return piece.id;
}

describe('social connections', () => {
  it('shares one Instagram account between two brands and opens its Business Suite planner', () => {
    const { deps } = setup();
    const id = sharedInstagram(deps);

    const [connection] = listSocialConnections(deps).connections;

    expect(connection).toMatchObject({ id, brands: ['iagestion-contable', 'iagestion-webs'] });
    expect(connection?.openUrl).toBe('https://business.facebook.com/latest/content_calendar?business_id=29571312635833719');
  });

  it('rejects a LinkedIn method on an Instagram account and a link to another network', () => {
    const { deps } = setup();
    expect(() => createSocialConnection(deps, { network: 'instagram', label: 'x', method: 'linkedin-page' })).toThrow(
      expect.objectContaining({ code: 'INVALID_INPUT' }),
    );
    const id = sharedInstagram(deps);
    expect(() => linkBrandConnection(deps, 'iagestion-webs', 'linkedin', id)).toThrow(expect.objectContaining({ code: 'INVALID_INPUT' }));
  });

  it('refuses to delete a connection with planned items', async () => {
    const { deps } = setup();
    const id = sharedInstagram(deps);
    const pieceId = await approvedCarousel(deps);
    await createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' });

    expect(() => deleteSocialConnection(deps, id)).toThrow(expect.objectContaining({ code: 'SOCIAL_CONNECTION_IN_USE' }));
  });
});

describe('social pieces', () => {
  it('validates the slide count of the format', async () => {
    const { deps } = setup();
    await expect(
      createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-carousel', title: 'x', content: { slides: [CAROUSEL_CONTENT.slides[0]] } }),
    ).rejects.toMatchObject({ code: 'SOCIAL_PIECE_INVALID' });
  });

  it('renders one JPG per slide, needs a current render to approve and drops the approval on any change', async () => {
    const { deps, callLog } = setup();
    const piece = await createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-carousel', title: 'Tu web vende sola', content: CAROUSEL_CONTENT });
    expect(piece.content.hashtags).toEqual(['#webs', '#pymes']);
    expect(() => approveSocialPiece(deps, piece.id, { userConfirmation: 'sí' })).toThrow(expect.objectContaining({ code: 'SOCIAL_PIECE_NOT_RENDERED' }));

    const rendered = await renderSocialPieceById(deps, STORE, piece.id);
    expect(rendered.status).toBe('in-review');
    expect(rendered.files).toHaveLength(3);
    expect(rendered.files.every((file) => file.startsWith(`social/${piece.id}/`) && file.endsWith('.jpg'))).toBe(true);
    expect(callLog.ports().filter((port) => port === 'captureHtml')).toHaveLength(6);

    expect(approveSocialPiece(deps, piece.id, { userConfirmation: 'sí' }).status).toBe('approved');

    const edited = patchSocialPiece(deps, piece.id, { slideChanges: [{ index: 2, changes: { title: 'Todo lo que incluye' } }] });
    expect(edited).toMatchObject({ status: 'draft', approval: null, renderUpToDate: false, files: [] });
    expect(edited.content.slides[1]).toMatchObject({ kind: 'template', title: 'Todo lo que incluye', items: ['Dominio propio', 'Pedidos por WhatsApp'] });
  });

  it('keeps the rendered slides when only the post text and the alt text change', async () => {
    const { deps } = setup();
    const piece = await createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-carousel', title: 'Tu web vende sola', content: CAROUSEL_CONTENT });
    await renderSocialPieceById(deps, STORE, piece.id);
    approveSocialPiece(deps, piece.id, { userConfirmation: 'sí' });

    const edited = patchSocialPiece(deps, piece.id, { caption: 'Texto corregido a mano', hashtags: ['#webs'], altText: 'Carrusel sobre webs' });

    expect(edited).toMatchObject({ status: 'in-review', approval: null, renderUpToDate: true, composedCaption: 'Texto corregido a mano\n\n#webs' });
    expect(edited.files).toHaveLength(3);
    expect(edited.content.altText).toBe('Carrusel sobre webs');
  });

  it('keeps the content hash of a photo slide without text, so older renders stay current', () => {
    const { deps } = setup();
    const content = parseSocialPieceContent({ slides: [{ kind: 'image', source: 'foto.jpg' }] });
    const before = deps.hashText(JSON.stringify({ format: 'instagram-carousel', content: { ...content, slides: [{ kind: 'image', source: 'foto.jpg', fit: 'cover' }] } }));

    expect(pieceContentHash(deps, 'instagram-carousel', content)).toBe(before);
  });

  it('inserts and removes slides by their 1-based position', async () => {
    const { deps } = setup();
    const piece = await createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-carousel', title: 'x', content: CAROUSEL_CONTENT });

    const edited = patchSocialPiece(deps, piece.id, {
      removeSlides: [2],
      insertSlides: [{ at: 2, slide: { kind: 'template', layout: 'statement', title: 'Nueva' } }],
    });

    expect(edited.content.slides.map((slide) => (slide.kind === 'template' ? slide.title : ''))).toEqual(['Tu web *vende* sola', 'Nueva', 'Escribinos']);
  });

  it('renders a LinkedIn carousel as one PDF plus page previews and warns about prices', async () => {
    const { deps } = setup();
    const piece = await createSocialPiece(deps, STORE, {
      brand: 'iagestion-webs',
      format: 'linkedin-document',
      title: 'Guía',
      content: { ...CAROUSEL_CONTENT, caption: 'Desde $9.900 por mes', hashtags: [] },
    });
    expect(piece.warnings).toEqual(['The piece mentions a price; the brands publish without prices.']);

    const rendered = await renderSocialPieceById(deps, STORE, piece.id);
    expect(rendered.files[0]).toMatch(/documento\.pdf$/u);
    expect(rendered.files.slice(1).every((file) => file.endsWith('.png'))).toBe(true);
  });

  it('rejects a slide whose text does not fit', async () => {
    const { deps } = setup();
    deps.captureHtml = async (input) => (input.mode === 'dom' ? '<body data-overflow="1">' : '');
    const piece = await createSocialPiece(deps, STORE, { brand: 'iagestion-webs', format: 'instagram-feed', title: 'x', content: { slides: [CAROUSEL_CONTENT.slides[0]] } });

    await expect(renderSocialPieceById(deps, STORE, piece.id)).rejects.toMatchObject({ code: 'SOCIAL_PIECE_INVALID' });
  });
});

describe('social schedule', () => {
  it('needs a linked connection for the brand network', async () => {
    const { deps } = setup();
    const pieceId = await approvedCarousel(deps);
    await expect(createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' })).rejects.toMatchObject({ code: 'SOCIAL_CONNECTION_NOT_FOUND' });
  });

  it('hands off an approved piece in local time, confirms it and flags it when the time moves', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    const pieceId = await approvedCarousel(deps);
    const item = await createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' });
    expect(item).toMatchObject({ status: 'planned', network: 'instagram', ready: true, outOfSync: false });

    const handoff = scheduleHandoff(deps, STORE, item.id);
    expect(handoff).toMatchObject({
      method: 'business-suite',
      scheduledLocal: '2027-01-05 19:00',
      postType: 'instagram-carousel',
      caption: 'Tu web conectada al panel.\n\n#webs #pymes',
    });
    expect(handoff.files).toHaveLength(3);
    expect(handoff.files[0]).toMatch(/^\/media\/social\//u);

    expect(confirmScheduled(deps, item.id, {})).toMatchObject({ status: 'scheduled', outOfSync: false });
    expect(updateScheduleItem(deps, item.id, { scheduledAt: '2027-01-06T22:00:00.000Z' }).outOfSync).toBe(true);
  });

  it('plans a video as an Instagram story and hands it off with that post type', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    deps.localStore.projects.insert('reel-fichas', null, 'motion', 'iagestion-webs', 'Reel');
    const video = { slug: 'reel-fichas', file: 'out/video.mp4', network: 'instagram' as const, placement: 'story' as const };
    const item = await createScheduleItem(deps, STORE, { brand: 'iagestion-webs', video, scheduledAt: '2027-01-05T22:00:00.000Z', notes: 'Las fichas en un minuto' });

    expect(scheduleHandoff(deps, STORE, item.id)).toMatchObject({ postType: 'story', caption: 'Las fichas en un minuto' });
  });

  it('refuses a placement the network does not have', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    deps.localStore.projects.insert('reel-fichas', null, 'motion', 'iagestion-webs', 'Reel');
    const video = { slug: 'reel-fichas', file: 'out/video.mp4', network: 'instagram' as const, placement: 'short' as const };

    await expect(createScheduleItem(deps, STORE, { brand: 'iagestion-webs', video, scheduledAt: '2027-01-05T22:00:00.000Z' })).rejects.toThrow();
  });

  it('refuses an account of another brand even when the network matches', async () => {
    const { deps } = setup();
    const other = createSocialConnection(deps, {
      network: 'instagram',
      label: 'Display Ads',
      handle: '@displayads.com.ar',
      method: 'business-suite',
      account: { businessId: '1' },
    });
    linkBrandConnection(deps, 'iagestion-contable', 'instagram', other.id);
    deps.localStore.projects.insert('reel-fichas', null, 'motion', 'iagestion-webs', 'Reel');
    const video = { slug: 'reel-fichas', file: 'out/video.mp4', network: 'instagram' as const, placement: 'reel' as const };

    await expect(createScheduleItem(deps, STORE, { brand: 'iagestion-webs', video, scheduledAt: '2027-01-05T22:00:00.000Z', connectionId: other.id })).rejects.toThrow('SOCIAL_SCHEDULE_INVALID');
  });

  it('takes the brand of a video from its project, not from the request', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    deps.localStore.projects.insert('reel-cafe', null, 'motion', 'cafe-aroma', 'Reel');
    const video = { slug: 'reel-cafe', file: 'out/video.mp4', network: 'instagram' as const, placement: 'reel' as const };

    await expect(createScheduleItem(deps, STORE, { brand: 'iagestion-webs', video, scheduledAt: '2027-01-05T22:00:00.000Z' })).rejects.toThrow('SOCIAL_SCHEDULE_INVALID');
  });

  it('refuses to hand off a piece that changed after approval', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    const pieceId = await approvedCarousel(deps);
    const item = await createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' });
    patchSocialPiece(deps, pieceId, { caption: 'Otro texto' });

    expect(() => scheduleHandoff(deps, STORE, item.id)).toThrow(expect.objectContaining({ code: 'SOCIAL_PIECE_NOT_APPROVED' }));
  });

  it('cannot delete a piece already scheduled in the network', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    const pieceId = await approvedCarousel(deps);
    const item = await createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' });
    confirmScheduled(deps, item.id, {});

    await expect(deleteSocialPiece(deps, STORE, pieceId)).rejects.toMatchObject({ code: 'SOCIAL_SCHEDULE_INVALID' });
  });

  it('shows the brand YouTube publications next to its social items', async () => {
    const { deps } = setup();
    sharedInstagram(deps);
    const pieceId = await approvedCarousel(deps);
    await createScheduleItem(deps, STORE, { pieceId, scheduledAt: '2027-01-05T22:00:00.000Z' });
    deps.localStore.projects.insert('tutorial-webs', null, 'motion', 'iagestion-webs', 'Tutorial');
    deps.localStore.projects.insert('otra', null, 'motion', 'otra-marca', 'Otra');
    deps.localStore.publications.insert({
      id: 'pub-1',
      slug: 'tutorial-webs',
      platform: 'youtube',
      file: 'out/video.mp4',
      title: 'Tutorial Webs',
      videoId: 'abc',
      url: 'https://youtu.be/abc',
      privacy: 'private',
      status: 'scheduled',
      publishAt: '2027-01-03T13:00:00.000Z',
      publishedAt: null,
      jobId: null,
      createdAt: '2026-12-15T10:00:00.000Z',
    });

    const { entries } = await socialCalendar(deps, STORE, { brand: 'iagestion-webs', from: '2027-01-01T00:00:00.000Z', to: '2027-02-01T00:00:00.000Z' });

    expect(entries.map((entry) => entry.kind)).toEqual(['youtube', 'social']);
    expect(entries[0]).toMatchObject({ title: 'Tutorial Webs', status: 'scheduled', scheduledAt: '2027-01-03T13:00:00.000Z' });
  });
});
