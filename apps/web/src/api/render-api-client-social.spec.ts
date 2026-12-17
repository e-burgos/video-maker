import { describe, expect, it } from 'vitest';

import { scheduleItem, socialBrief, socialConnection, socialRhythm } from './__fixtures__/social';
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
  it('lists the briefs of a brand that have no date', async () => {
    const { client, calls } = clientAnswering(() => json({ briefs: [socialBrief()] }));

    const briefs = await client.listSocialBriefs({ brand: 'acme corp', unscheduled: true });

    expect(calls[0]?.url).toBe('/api/social/briefs?brand=acme+corp&unscheduled=1');
    expect(briefs).toHaveLength(1);
  });

  it('lists the briefs of every brand without a query string', async () => {
    const { client, calls } = clientAnswering(() => json({ briefs: [] }));

    await client.listSocialBriefs({});

    expect(calls[0]?.url).toBe('/api/social/briefs');
  });

  it('creates, patches and deletes a brief', async () => {
    const { client, calls } = clientAnswering(() => json({ brief: socialBrief() }));

    await client.createSocialBrief({ brand: 'acme', title: 'Reel', format: 'reel', networks: ['instagram'] });
    await client.updateSocialBrief('brief_1', { cast: 'finalista' });

    expect(calls[0]?.url).toBe('/api/social/briefs');
    expect(calls[0]?.init?.method).toBe('POST');
    expect(calls[1]?.url).toBe('/api/social/briefs/brief_1');
    expect(calls[1]?.init?.method).toBe('PATCH');
    expect(calls[1]?.init?.body).toBe(JSON.stringify({ cast: 'finalista' }));

    const deleting = clientAnswering(() => new Response(null, { status: 204 }));
    await deleting.client.deleteSocialBrief('brief_1');
    expect(deleting.calls[0]?.url).toBe('/api/social/briefs/brief_1');
    expect(deleting.calls[0]?.init?.method).toBe('DELETE');
  });

  it('reads the rhythm of a week', async () => {
    const { client, calls } = clientAnswering(() => json(socialRhythm()));

    const rhythm = await client.getSocialRhythm('2026-12-14');

    expect(calls[0]?.url).toBe('/api/social/rhythm?week=2026-12-14');
    expect(rhythm.rows).toHaveLength(3);
  });

  it('returns the cross-posted pair when planning an item', async () => {
    const pair = scheduleItem({ id: 's2', network: 'facebook' });
    const { client } = clientAnswering(() => json({ ...scheduleItem(), crossPosted: pair }, 201));

    const created = await client.createSocialScheduleItem({ pieceId: 'p1', scheduledAt: '2026-12-16T15:30:00.000Z', connectionId: 'c1' });

    expect(created.crossPosted?.network).toBe('facebook');
  });

  it('adds the normalized social rules to the brand listing', async () => {
    const { client } = clientAnswering(() =>
      json([{ id: 'acme', name: 'Acme', source: 'user', logo: null, palette: null, updatedAt: 'x', social: { slogan: 'Hola', rules: { never: ['x'] } } }]),
    );

    const [brand] = await client.listBrands();

    expect(brand?.social?.slogan).toBe('Hola');
    expect(brand?.social?.rules.never).toEqual(['x']);
    expect(brand?.social?.crossPost).toEqual([]);
  });
});
