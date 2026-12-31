import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';

import { createMcpServerFromRegistrations } from '../mcp/studio-mcp-server';
import { createExternalToolRegistrations } from './external-tool-registrations';

interface RecordedRequest {
  readonly method: string;
  readonly url: string;
  readonly body: unknown;
}

const API = 'http://127.0.0.1:4520';
const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

function studioFetch(requests: RecordedRequest[]): typeof fetch {
  return (async (url: string, init: { method: string; body?: unknown }) => {
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : null;
    requests.push({ method: init.method, url, body });
    if (url.includes('/social/images/')) {
      return new Response(JSON.stringify({ source: 'img-1.png' }), { status: 201, headers: { 'content-type': 'application/json' } });
    }
    if (url.includes('/files/')) {
      return new Response(Buffer.from(JPEG_BYTES), { status: 200, headers: { 'content-type': 'image/jpeg' } });
    }
    if (url.endsWith('/render')) {
      const body = { id: 'p1', status: 'in-review', files: ['social/p1/abc/lamina-01.jpg', 'social/p1/abc/lamina-02.jpg'] };
      return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  }) as unknown as typeof fetch;
}

async function connect(requests: RecordedRequest[], model?: string) {
  const registrations = createExternalToolRegistrations({
    connection: { endpoint: async () => ({ apiUrl: API, source: 'dev' as const }), invalidate: () => undefined },
    fetchImpl: studioFetch(requests),
    ...(model === undefined ? {} : { model }),
  });
  const server = createMcpServerFromRegistrations(registrations);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

describe('social tools', () => {
  it('marks a piece photo as approved in the studio chat or outside it by who launched the server', async () => {
    const photo = { folderId: 'f1', prompt: 'Una vidriera de óptica de noche', aspectRatio: '4:5', size: '1K', approvedUsd: 0.034, userConfirmation: 'Sí, generala por US$ 0,034' };
    const fromOutside: RecordedRequest[] = [];
    const fromStudio: RecordedRequest[] = [];

    await (await connect(fromOutside)).callTool({ name: 'generate_piece_photo', arguments: photo });
    await (await connect(fromStudio, 'opus')).callTool({ name: 'generate_piece_photo', arguments: photo });

    expect(fromOutside[0]?.body).toMatchObject({ approvedIn: 'external' });
    expect(fromStudio[0]?.body).toMatchObject({ approvedIn: 'chat' });
  });

  it('uploads the reference photos and sends their stored sources with the photo request', async () => {
    const requests: RecordedRequest[] = [];
    const product = join(await mkdtemp(join(tmpdir(), 'photo-reference-')), 'equipo.png');
    await writeFile(product, Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    await (await connect(requests)).callTool({
      name: 'generate_piece_photo',
      arguments: { folderId: 'f1', prompt: 'El equipo en una pared', aspectRatio: '4:5', approvedUsd: 0.05, userConfirmation: 'Sí, generala por US$ 0,05', referenceImages: [product] },
    });

    expect(requests.map((request) => [request.method, request.url.slice(API.length)])).toEqual([
      ['PUT', '/social/images/equipo.png'],
      ['POST', '/social/images/generate'],
    ]);
    expect(requests[1]?.body).toMatchObject({ references: ['img-1.png'] });
    expect(requests[1]?.body).not.toHaveProperty('referenceImages');
  });

  it('returns the rendered slides as images the model can see', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);

    const result = await client.callTool({ name: 'render_social_piece', arguments: { pieceId: 'p1' } });

    const content = result.content as { type: string; mimeType?: string; data?: string }[];
    expect(content.filter((block) => block.type === 'image')).toEqual([
      { type: 'image', mimeType: 'image/jpeg', data: Buffer.from(JPEG_BYTES).toString('base64') },
      { type: 'image', mimeType: 'image/jpeg', data: Buffer.from(JPEG_BYTES).toString('base64') },
    ]);
    expect(requests.map((request) => `${request.method} ${request.url.slice(API.length)}`)).toEqual([
      'POST /social/pieces/p1/render',
      'GET /social/pieces/p1/files/abc/lamina-01.jpg',
      'GET /social/pieces/p1/files/abc/lamina-02.jpg',
    ]);
  });

  it('links a brand, patches a slide and filters the planner by brand and dates', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);

    await client.callTool({ name: 'link_brand_social', arguments: { brand: 'iagestion-webs', network: 'instagram', connectionId: 'instagram-ia-gestion' } });
    await client.callTool({ name: 'patch_social_piece', arguments: { pieceId: 'p1', slideChanges: [{ index: 2, changes: { title: 'Nuevo' } }] } });
    await client.callTool({ name: 'list_social_schedule', arguments: { brand: 'iagestion-webs', from: '2027-01-01T00:00:00-03:00' } });

    expect(requests.map((request) => [request.method, request.url.slice(API.length), request.body])).toEqual([
      ['PUT', '/social/brands/iagestion-webs/links/instagram', { connectionId: 'instagram-ia-gestion' }],
      ['PATCH', '/social/pieces/p1', { slideChanges: [{ index: 2, changes: { title: 'Nuevo' } }] }],
      ['GET', '/social/schedule?brand=iagestion-webs&from=2027-01-01T00%3A00%3A00-03%3A00', null],
    ]);
  });

  it('refuses an approval without the quoted user confirmation', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);

    const result = await client.callTool({ name: 'approve_social_piece', arguments: { pieceId: 'p1' } });

    expect(result.isError).toBe(true);
    expect(requests).toEqual([]);
  });

  it('uploads a local design and sends the piece with the stored source', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);
    const design = join(await mkdtemp(join(tmpdir(), 'social-design-')), 'lamina 1.png');
    await writeFile(design, Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    await client.callTool({
      name: 'create_social_piece',
      arguments: { brand: 'optica-gestion', format: 'instagram-feed', title: 'Post', content: { slides: [{ kind: 'image', path: design }] } },
    });

    expect(requests.map((request) => [request.method, request.url.slice(API.length), request.body])).toEqual([
      ['PUT', '/social/images/lamina%201.png', null],
      ['POST', '/social/pieces', { brand: 'optica-gestion', format: 'instagram-feed', title: 'Post', content: { slides: [{ kind: 'image', source: 'img-1.png' }] } }],
    ]);
  });

  it('uploads the new image of a slide changed with only its path', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);
    const design = join(await mkdtemp(join(tmpdir(), 'social-design-')), 'lamina 1.png');
    await writeFile(design, Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    await client.callTool({ name: 'patch_social_piece', arguments: { pieceId: 'p1', slideChanges: [{ index: 3, changes: { path: design } }] } });

    expect(requests.map((request) => [request.method, request.url.slice(API.length), request.body])).toEqual([
      ['PUT', '/social/images/lamina%201.png', null],
      ['PATCH', '/social/pieces/p1', { slideChanges: [{ index: 3, changes: { source: 'img-1.png' } }] }],
    ]);
  });

  it('sends the brief, plan and rhythm tools to their studio routes', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);
    const brief = { brand: 'displayads', title: 'La promo', format: 'reel', networks: ['instagram', 'facebook'] };

    await client.callTool({ name: 'list_social_briefs', arguments: { brand: 'displayads', unscheduled: true } });
    await client.callTool({ name: 'create_social_brief', arguments: brief });
    await client.callTool({ name: 'update_social_brief', arguments: { briefId: 'brief_1', stage: 'script-ready', cast: 'finalista' } });
    await client.callTool({ name: 'import_social_briefs', arguments: { records: [{ id: 'da-reel-01', ml: 'Display Ads' }] } });
    await client.callTool({ name: 'export_social_briefs', arguments: { brand: 'displayads' } });
    await client.callTool({ name: 'get_social_rhythm', arguments: { week: '2027-01-04' } });

    expect(requests.map((request) => [request.method, request.url.slice(API.length), request.body])).toEqual([
      ['GET', '/social/briefs?brand=displayads&unscheduled=1', null],
      ['POST', '/social/briefs', brief],
      ['PATCH', '/social/briefs/brief_1', { stage: 'script-ready', cast: 'finalista' }],
      ['POST', '/social/briefs/import', { records: [{ id: 'da-reel-01', ml: 'Display Ads' }] }],
      ['GET', '/social/briefs/export?brand=displayads', null],
      ['GET', '/social/rhythm?week=2027-01-04', null],
    ]);
  });

  it('refuses a brief without networks before calling the studio', async () => {
    const requests: RecordedRequest[] = [];
    const client = await connect(requests);

    const result = await client.callTool({ name: 'create_social_brief', arguments: { brand: 'displayads', title: 'x', format: 'reel', networks: [] } });

    expect(result.isError).toBe(true);
    expect(requests).toEqual([]);
  });
});
