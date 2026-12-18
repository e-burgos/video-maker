import type { StateBadgeTone } from '@e-burgos/tucu-ui';

import type { TranslationKey } from '../i18n/messages-en';
import type { PublishQueue, PublishQueueStatus } from './publish-queue-types';
import { PUBLISH_QUEUE_STATUS_LABEL, PUBLISH_QUEUE_STATUS_TONE } from './publish-queue-view';
import type { CalendarEntry, SocialScheduleItem } from './social-types';
import type { PublicationStatus } from './render-api-types';
import type { Publication, YouTubeChannelSummary } from './youtube-types';

export type YoutubeRow = {
  id: string;
  title: string;
  label: TranslationKey;
  tone: StateBadgeTone;
  at: string | null;
  channel: string | null;
  url: string | null;
};

const WAITING_QUEUE_STATUSES: readonly PublishQueueStatus[] = ['queued', 'publishing', 'failed'];

const PUBLICATION_STATUS_LABEL: Readonly<Record<PublicationStatus, TranslationKey>> = {
  uploading: 'publications.status.uploading',
  published: 'publications.status.published',
  scheduled: 'publications.status.scheduled',
  failed: 'publications.status.failed',
};

const PUBLICATION_STATUS_TONE: Readonly<Record<PublicationStatus, StateBadgeTone>> = {
  uploading: 'teal',
  published: 'green',
  scheduled: 'teal',
  failed: 'red',
};

function channelLabel(channel: YouTubeChannelSummary | null | undefined): string | null {
  if (channel === null || channel === undefined) {
    return null;
  }
  return channel.handle === null ? channel.title : `${channel.title} (${channel.handle})`;
}

export function videoScheduleItems(entries: readonly CalendarEntry[], slug: string): SocialScheduleItem[] {
  return entries
    .filter((entry): entry is SocialScheduleItem => entry.kind === 'social' && entry.videoSlug === slug)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

function publicationStatus(publication: Publication, nowIso: string): PublicationStatus {
  return publication.status === 'published' && publication.publishAt !== null && publication.publishAt > nowIso ? 'scheduled' : publication.status;
}

export function videoYoutubeRows(queue: PublishQueue, publications: readonly Publication[], slug: string, nowIso: string): YoutubeRow[] {
  const waiting = queue.items
    .filter((item) => item.slug === slug && WAITING_QUEUE_STATUSES.includes(item.status))
    .map((item): YoutubeRow => ({
      id: item.id,
      title: item.metadata.title,
      label: PUBLISH_QUEUE_STATUS_LABEL[item.status],
      tone: PUBLISH_QUEUE_STATUS_TONE[item.status],
      at: item.metadata.publishAt ?? null,
      channel: channelLabel(item.channel),
      url: item.url,
    }));
  const uploaded = publications
    .filter((publication) => publication.platform === 'youtube')
    .map((publication): YoutubeRow => {
      const status = publicationStatus(publication, nowIso);
      return {
        id: publication.id,
        title: publication.title,
        label: PUBLICATION_STATUS_LABEL[status],
        tone: PUBLICATION_STATUS_TONE[status],
        at: publication.publishAt ?? publication.publishedAt,
        channel: channelLabel(publication.channel),
        url: publication.url,
      };
    });
  return [...waiting, ...uploaded];
}
