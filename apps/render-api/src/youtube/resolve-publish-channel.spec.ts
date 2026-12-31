import { describe, expect, it } from 'vitest';

import { toErrorPayload } from '../errors/to-error-payload';
import { findConnectedChannel, resolvePublishChannel } from './resolve-publish-channel';
import type { PublishChannelInputs } from './resolve-publish-channel';
import type { ConnectedChannel } from './youtube-channel-registry';

const DISPLAY: ConnectedChannel = {
  id: 'UCdisplay',
  title: 'Display Ads',
  handle: '@display-ads',
  thumbnailUrl: null,
  connectedAt: '2026-12-14T10:00:00.000Z',
};
const GESTION: ConnectedChannel = {
  id: 'UCgestion',
  title: 'IA Gestión',
  handle: '@ia.gestion',
  thumbnailUrl: null,
  connectedAt: '2026-12-14T10:00:00.000Z',
};

function inputs(overrides: Partial<PublishChannelInputs> = {}): PublishChannelInputs {
  return {
    slug: 'promo',
    channels: [DISPLAY, GESTION],
    requestedChannel: null,
    projectChannelId: null,
    brand: null,
    ...overrides,
  };
}

function failure(overrides: Partial<PublishChannelInputs>) {
  try {
    resolvePublishChannel(inputs(overrides));
  } catch (cause) {
    return toErrorPayload(cause);
  }
  throw new Error('expected the resolution to fail');
}

describe('resolvePublishChannel', () => {
  it('prefers the channel chosen for the project over the brand channel', () => {
    const resolved = resolvePublishChannel(
      inputs({ projectChannelId: 'UCdisplay', brand: { id: 'iagestion', channel: '@ia.gestion' } }),
    );

    expect(resolved).toEqual({ channel: DISPLAY, source: 'project' });
  });

  it('uses the brand channel, matched by handle without caring about case', () => {
    const resolved = resolvePublishChannel(inputs({ brand: { id: 'iagestion', channel: '@IA.Gestion' } }));

    expect(resolved).toEqual({ channel: GESTION, source: 'brand' });
  });

  it('uses the brand channel matched by channel id', () => {
    expect(resolvePublishChannel(inputs({ brand: { id: 'displayads', channel: 'UCdisplay' } })).channel).toBe(DISPLAY);
  });

  it('lets an explicit request override both the project and the brand', () => {
    const resolved = resolvePublishChannel(
      inputs({ requestedChannel: '@ia.gestion', projectChannelId: 'UCdisplay', brand: { id: 'displayads', channel: 'UCdisplay' } }),
    );

    expect(resolved).toEqual({ channel: GESTION, source: 'request' });
  });

  it('falls back to the only connected channel when nothing else decides', () => {
    expect(resolvePublishChannel(inputs({ channels: [DISPLAY] }))).toEqual({ channel: DISPLAY, source: 'default' });
    expect(resolvePublishChannel(inputs({ channels: [DISPLAY], brand: { id: 'nueva', channel: null } })).source).toBe('default');
  });

  it('refuses to guess with several channels connected and no project or brand channel', () => {
    expect(failure({ brand: { id: 'optica-gestion', channel: null } })).toMatchObject({
      code: 'YOUTUBE_CHANNEL_NOT_RESOLVED',
      resource: 'optica-gestion',
      hint: expect.stringContaining('publish.youtube.channel in the brand optica-gestion') as unknown,
    });
    expect(failure({})).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_RESOLVED', resource: 'promo' });
  });

  it('fails clearly when the brand points to a channel that is not connected, even with one channel', () => {
    expect(failure({ channels: [DISPLAY], brand: { id: 'iagestion', channel: '@ia.gestion' } })).toMatchObject({
      code: 'YOUTUBE_CHANNEL_NOT_CONNECTED',
      resource: '@ia.gestion',
      hint: expect.stringContaining('connect @ia.gestion') as unknown,
    });
  });

  it('fails clearly when the project or the request names a channel that is not connected', () => {
    expect(failure({ projectChannelId: 'UCgone' })).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_CONNECTED', resource: 'UCgone' });
    expect(failure({ requestedChannel: '@nadie' })).toMatchObject({ code: 'YOUTUBE_CHANNEL_NOT_CONNECTED', resource: '@nadie' });
  });

  it('answers YOUTUBE_NOT_CONNECTED when no channel is connected at all', () => {
    expect(failure({ channels: [], brand: { id: 'iagestion', channel: '@ia.gestion' } })).toMatchObject({
      code: 'YOUTUBE_NOT_CONNECTED',
    });
  });
});

describe('findConnectedChannel', () => {
  it('accepts a handle with or without the leading @', () => {
    expect(findConnectedChannel([DISPLAY, GESTION], 'ia.gestion')).toBe(GESTION);
    expect(findConnectedChannel([DISPLAY, GESTION], '@display-ads')).toBe(DISPLAY);
    expect(findConnectedChannel([DISPLAY, GESTION], '@otro')).toBeNull();
  });
});
