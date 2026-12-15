import { describe, expect, it } from 'vitest';

import { scheduleItem, socialConnection } from './__fixtures__/social';
import { createRenderApiClient } from './render-api-client';
import type { FetchLike } from './render-api-client';

type Call = { url: string; init: RequestInit | undefined };

function clientAnswering(response: () => Response) {
  const calls: Call[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    calls.push({ url, init });
    return response();
  };
  return { client: createRenderApiClient(fetchImpl), calls };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('render api client — social', () => {
  it('asks for the pieces of one brand', async () => {
    const { client, calls } = clientAnswering(() => json({ pieces: [] }));

    await client.listSocialPieces('acme corp');

    expect(calls[0]?.url).toBe('/api/social/pieces?brand=acme%20corp');
  });

  it('approves a piece with the typed confirmation', async () => {
    const { client, calls } = clientAnswering(() => json({}, 500));

    await expect(client.approveSocialPiece('p1', 'ok, publish')).rejects.toBeDefined();

    expect(calls[0]?.url).toBe('/api/social/pieces/p1/approve');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ userConfirmation: 'ok, publish' }));
  });

  it('links and unlinks a brand connection with a PUT', async () => {
    const { client, calls } = clientAnswering(() => json({ connections: [socialConnection()] }));

    await client.linkSocialBrandConnection('acme', 'instagram', null);

    expect(calls[0]?.url).toBe('/api/social/brands/acme/links/instagram');
    expect(calls[0]?.init?.method).toBe('PUT');
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ connectionId: null }));
  });

  it('reads the calendar of a range', async () => {
    const { client, calls } = clientAnswering(() => json({ entries: [scheduleItem()] }));

    const entries = await client.listSocialCalendar({ brand: 'acme', from: '2026-12-14T03:00:00.000Z', to: '2026-12-21T03:00:00.000Z' });

    expect(calls[0]?.url).toContain('/api/social/schedule?brand=acme&from=');
    expect(entries).toHaveLength(1);
  });

  it('deletes with DELETE and rejects on an error answer', async () => {
    const ok = clientAnswering(() => new Response(null, { status: 204 }));
    await ok.client.deleteSocialScheduleItem('s1');
    expect(ok.calls[0]?.init?.method).toBe('DELETE');

    const failing = clientAnswering(() => json({ error: { code: 'SOCIAL_SCHEDULE_INVALID', message: 'no' } }, 409));
    await expect(failing.client.deleteSocialScheduleItem('s1')).rejects.toMatchObject({ code: 'SOCIAL_SCHEDULE_INVALID' });
  });
});
