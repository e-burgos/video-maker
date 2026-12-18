import type { PublicationRecord, PublishQueueRecord, SocialScheduleRecord } from '@video-maker/local-store';
import { describe, expect, it } from 'vitest';

import { videoDestination, youtubeVideoState } from './publishable-videos';

function scheduleItem(network: SocialScheduleRecord['network'], status: SocialScheduleRecord['status']): SocialScheduleRecord {
  return {
    id: `${network}-${status}`,
    brand: 'acme',
    network,
    connectionId: 'connection',
    pieceId: null,
    videoSlug: 'reel',
    videoFile: 'out/video.mp4',
    videoPlacement: 'reel',
    scheduledAt: '2026-12-21T13:00:00.000Z',
    status,
    handedOffHash: null,
    handedOffAt: null,
    externalUrl: null,
    publishedAt: null,
    notes: null,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  };
}

const PUBLISHED = { status: 'published', at: null, url: 'https://youtu.be/abc' } as const;
const NOW = '2026-12-18T12:00:00.000Z';

function publication(overrides: Partial<PublicationRecord>): PublicationRecord {
  return {
    id: 'publication',
    slug: 'reel',
    platform: 'youtube',
    file: 'out/video.mp4',
    title: 'Reel',
    videoId: 'abc',
    url: 'https://youtu.be/abc',
    privacy: 'private',
    status: 'published',
    publishAt: null,
    publishedAt: '2026-12-15T15:00:00.000Z',
    jobId: null,
    createdAt: '2026-12-15T15:00:00.000Z',
    channelId: 'channel',
    ...overrides,
  };
}

function queueItem(status: PublishQueueRecord['status'], publishAt?: string): PublishQueueRecord {
  return {
    id: `queue-${status}`,
    slug: 'reel',
    file: 'out/video.mp4',
    metadata: { title: 'Reel', description: '', tags: [], privacy: 'public', ...(publishAt === undefined ? {} : { publishAt }) },
    position: 1,
    status,
    attempts: 0,
    lastError: null,
    nextAttemptAt: null,
    jobId: null,
    url: null,
    channelId: 'channel',
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  };
}

describe('youtubeVideoState', () => {
  it('sin publicaciones ni cola no tiene estado de YouTube', () => {
    expect(youtubeVideoState([], [], NOW)).toBeNull();
  });

  it('un video en la cola queda en cola con la fecha programada', () => {
    expect(youtubeVideoState([], [queueItem('queued', '2026-12-23T22:00:00.000Z')], NOW)).toEqual({
      status: 'queued',
      at: '2026-12-23T22:00:00.000Z',
      url: null,
    });
  });

  it('una subida con fecha futura queda programada y una pasada, publicada', () => {
    expect(youtubeVideoState([publication({ publishAt: '2026-12-23T22:00:00.000Z' })], [], NOW)?.status).toBe('scheduled');
    expect(youtubeVideoState([publication({ publishAt: '2026-12-16T22:00:00.000Z' })], [], NOW)?.status).toBe('published');
    expect(youtubeVideoState([publication({})], [], NOW)).toEqual({ status: 'published', at: '2026-12-15T15:00:00.000Z', url: 'https://youtu.be/abc' });
  });

  it('la publicación pesa más que la cola y una cola fallida avisa el error', () => {
    expect(youtubeVideoState([publication({})], [queueItem('queued')], NOW)?.status).toBe('published');
    expect(youtubeVideoState([publication({ status: 'failed' })], [queueItem('failed')], NOW)?.status).toBe('failed');
    expect(youtubeVideoState([publication({ status: 'uploading' })], [], NOW)?.status).toBe('uploading');
  });
});

describe('videoDestination', () => {
  it('sin redes declaradas ni agenda queda sin destino y sin programar', () => {
    expect(videoDestination([], [], null)).toEqual({ targetNetworks: [], scheduleStatus: 'unscheduled', youtube: null });
  });

  it('une las redes declaradas con las de la agenda y con YouTube publicado, sin repetir', () => {
    const destination = videoDestination(['instagram'], [scheduleItem('instagram', 'planned'), scheduleItem('facebook', 'scheduled')], PUBLISHED);
    expect(destination.targetNetworks).toEqual(['instagram', 'facebook', 'youtube']);
    expect(destination.scheduleStatus).toBe('scheduled');
  });

  it('ignora los ítems cancelados y marca publicado cuando alguno salió', () => {
    expect(videoDestination([], [scheduleItem('linkedin', 'cancelled')], null)).toEqual({
      targetNetworks: [],
      scheduleStatus: 'unscheduled',
      youtube: null,
    });
    expect(videoDestination([], [scheduleItem('facebook', 'published'), scheduleItem('instagram', 'planned')], null).scheduleStatus).toBe(
      'published',
    );
  });
});
