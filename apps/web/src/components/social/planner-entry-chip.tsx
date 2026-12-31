import { StateBadge } from '@e-burgos/tucu-ui';

import type { CalendarEntry, SocialScheduleItem, SocialScheduleStatus } from '../../api/social-types';
import { buenosAiresTime, socialFileUrl } from '../../api/social-view';
import { ENTRY_THUMBNAIL_CLASS, EntryVideoThumbnail } from './planner-entry-media';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

export const PLANNER_STATUS_LABEL: Readonly<Record<SocialScheduleStatus, TranslationKey>> = {
  planned: 'planner.status.planned',
  scheduled: 'planner.status.scheduled',
  published: 'planner.status.published',
  cancelled: 'planner.status.cancelled',
};

export const PLANNER_STATUS_TONE: Readonly<Record<SocialScheduleStatus, 'neutral' | 'teal' | 'green' | 'orange'>> = {
  planned: 'neutral',
  scheduled: 'teal',
  published: 'green',
  cancelled: 'orange',
};

const NETWORK_LABEL = {
  instagram: 'planner.network.instagram',
  facebook: 'planner.network.facebook',
  linkedin: 'planner.network.linkedin',
  whatsapp: 'planner.network.whatsapp',
  'google-business': 'planner.network.google-business',
  youtube: 'planner.network.youtube',
} as const satisfies Record<SocialScheduleItem['network'], TranslationKey>;

const YOUTUBE_STATUSES = ['queued', 'publishing', 'published', 'alreadyPublished', 'failed'] as const;

export function youtubeStatusKey(status: string): TranslationKey | null {
  if (status === 'scheduled') {
    return 'planner.status.scheduled';
  }
  const bare = status.replace(/^queue-/u, '');
  return (YOUTUBE_STATUSES as readonly string[]).includes(bare) ? (`publishQueue.status.${bare}` as TranslationKey) : null;
}

export function entryTitle(entry: CalendarEntry, fallback: string): string {
  return entry.kind === 'youtube' ? entry.title : (entry.piece?.title ?? entry.video?.title ?? fallback);
}

export function ScheduleStatusBadge({ status }: { status: SocialScheduleStatus }) {
  const t = useT();
  return (
    <StateBadge tone={PLANNER_STATUS_TONE[status]} dot size="sm" data-testid="planner-entry-status">
      {t(PLANNER_STATUS_LABEL[status])}
    </StateBadge>
  );
}

export function ScheduleFlags({ item }: { item: SocialScheduleItem }) {
  const t = useT();
  return (
    <>
      {item.ready && (
        <StateBadge tone="green" size="sm" data-testid="planner-entry-ready">
          {t('planner.ready')}
        </StateBadge>
      )}
      {item.outOfSync && (
        <StateBadge tone="red" size="sm" data-testid="planner-entry-out-of-sync">
          {t('planner.outOfSync')}
        </StateBadge>
      )}
      {item.missingCrossPost !== null && (
        <StateBadge tone="orange" size="sm" data-testid="planner-entry-missing-cross-post">
          {t('planner.crossPost.missing', { network: t(NETWORK_LABEL[item.missingCrossPost]) })}
        </StateBadge>
      )}
    </>
  );
}

function SocialChip({ item }: { item: SocialScheduleItem }) {
  const t = useT();
  const thumbnail = item.piece?.thumbnail ?? null;

  return (
    <>
      <div className="flex min-w-0 flex-col gap-1">
        {thumbnail !== null && item.piece !== null && (
          <img
            src={socialFileUrl(item.piece.id, thumbnail)}
            alt=""
            data-testid="planner-entry-piece-thumbnail"
            className={ENTRY_THUMBNAIL_CLASS}
            loading="lazy"
          />
        )}
        {item.piece === null && item.video !== null && <EntryVideoThumbnail slug={item.video.slug} file={item.video.file} />}
        <div className="min-w-0">
          <p className="font-data m-0 truncate text-[11px] text-[var(--cl-ink-2)]">
            {buenosAiresTime(item.scheduledAt)} · {t(NETWORK_LABEL[item.network])}
          </p>
          <p className="m-0 truncate text-xs font-semibold text-[var(--cl-ink)]">{entryTitle(item, t('planner.noPiece'))}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1 [&>*]:max-w-full">
        <ScheduleStatusBadge status={item.status} />
        <ScheduleFlags item={item} />
      </div>
    </>
  );
}

export type PlannerEntryChipProps = {
  entry: CalendarEntry;
  onOpen: (entry: CalendarEntry) => void;
};

export function PlannerEntryChip({ entry, onOpen }: PlannerEntryChipProps) {
  const t = useT();
  const youtube = entry.kind === 'youtube';
  const accent = youtube ? 'border-l-[var(--tucu-state-red-ink)]' : 'border-l-[var(--cl-action-fill)]';

  return (
    <button
      type="button"
      data-testid={youtube ? 'planner-entry-youtube' : 'planner-entry'}
      onClick={() => onOpen(entry)}
      className={`focus-cl glass-sub flex w-full min-w-0 flex-col gap-1 rounded-[10px] border-l-4 p-2 text-left ${accent}`}
    >
      {entry.kind === 'social' ? (
        <SocialChip item={entry} />
      ) : (
        <>
          <EntryVideoThumbnail slug={entry.slug} file={entry.file} />
          <p className="font-data m-0 truncate text-[11px] text-[var(--cl-ink-2)]">
            {buenosAiresTime(entry.scheduledAt)} · {t('planner.youtube')}
          </p>
          <p className="m-0 truncate text-xs font-semibold text-[var(--cl-ink)]">{entry.title}</p>
          <p className="m-0 text-[11px] text-[var(--cl-ink-3)]">{youtubeStatusLabel(entry.status, t)}</p>
        </>
      )}
    </button>
  );
}

export function youtubeStatusLabel(status: string, t: (key: TranslationKey) => string): string {
  const key = youtubeStatusKey(status);
  return key === null ? status : t(key);
}
