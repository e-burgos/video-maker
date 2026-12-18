import { describe, expect, it } from 'vitest';

import type { PublishQueue, PublishQueueItem } from './publish-queue-types';
import { videoYoutubeRows } from './social-video-view';
import type { Publication } from './youtube-types';

const NOW = '2026-12-18T12:00:00.000Z';

function queueItem(overrides: Partial<PublishQueueItem>): PublishQueueItem {
  return {
    id: 'q1',
    slug: 'reel',
    file: 'out/video.mp4',
    metadata: { title: 'Reel', description: '', tags: [], privacy: 'public', publishAt: '2026-12-23T22:00:00.000Z' },
    position: 1,
    status: 'queued',
    attempts: 0,
    lastError: null,
    nextAttemptAt: null,
    jobId: null,
    url: null,
    channel: null,
    ...overrides,
  };
}

function publication(overrides: Partial<Publication>): Publication {
  return {
    id: 'p1',
    platform: 'youtube',
    file: 'out/video.mp4',
    title: 'Reel',
    videoId: 'abc',
    url: 'https://youtu.be/abc',
    privacy: 'private',
    status: 'published',
    publishAt: null,
    publishedAt: '2026-12-15T15:00:00.000Z',
    createdAt: '2026-12-15T15:00:00.000Z',
    channel: { id: 'c1', title: 'Display Ads', handle: '@display-ads' },
    ...overrides,
  };
}

function queueOf(items: PublishQueueItem[]): PublishQueue {
  return { settings: { paused: true, dailyLimit: 50 }, publishedLast24h: 0, nextAttemptAt: null, items };
}

describe('videoYoutubeRows', () => {
  it('lists the waiting and failed queue items of the video, not the ones already published or of other videos', () => {
    const rows = videoYoutubeRows(
      queueOf([queueItem({}), queueItem({ id: 'q2', status: 'failed' }), queueItem({ id: 'q3', status: 'published' }), queueItem({ id: 'q4', slug: 'otro' })]),
      [],
      'reel',
      NOW,
    );
    expect(rows.map((row) => [row.id, row.label, row.at])).toEqual([
      ['q1', 'publishQueue.status.queued', '2026-12-23T22:00:00.000Z'],
      ['q2', 'publishQueue.status.failed', '2026-12-23T22:00:00.000Z'],
    ]);
  });

  it('shows an upload with a future date as scheduled and keeps its link and channel', () => {
    const [scheduled, published] = videoYoutubeRows(
      queueOf([]),
      [publication({ id: 'future', publishAt: '2026-12-28T22:00:00.000Z' }), publication({ id: 'past' })],
      'reel',
      NOW,
    );
    expect(scheduled).toMatchObject({ id: 'future', label: 'publications.status.scheduled', at: '2026-12-28T22:00:00.000Z', channel: 'Display Ads (@display-ads)' });
    expect(published).toMatchObject({ id: 'past', label: 'publications.status.published', at: '2026-12-15T15:00:00.000Z', url: 'https://youtu.be/abc' });
  });
});
