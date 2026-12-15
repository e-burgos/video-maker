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
  return (async (url: string, init: { method: string; body?: string }) => {
    requests.push({ method: init.method, url, body: init.body === undefined ? null : (JSON.parse(init.body) as unknown) });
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

async function connect(requests: RecordedRequest[]) {
  const registrations = createExternalToolRegistrations({
    connection: { endpoint: async () => ({ apiUrl: API, source: 'dev' as const }), invalidate: () => undefined },
    fetchImpl: studioFetch(requests),
  });
  const server = createMcpServerFromRegistrations(registrations);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

describe('social tools', () => {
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
});
