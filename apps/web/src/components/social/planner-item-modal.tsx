import type { CalendarEntry, SocialScheduleItem } from '../../api/social-types';
import { formatDateTimeInBuenosAires } from '../../api/social-view';
import type { Language } from '../../i18n/language';
import { useT } from '../../i18n/language-context';
import { Modal } from '../modal';
import {
  DANGER_BUTTON_SMALL_CLASS,
  HINT_TEXT_CLASS,
  LINK_CLASS,
  PRIMARY_BUTTON_SMALL_CLASS,
  SECONDARY_BUTTON_SMALL_CLASS,
  WARNING_TEXT_CLASS,
} from '../ui/cl-controls';
import { SocialEntryMedia, YoutubeEntryMedia } from './planner-entry-media';
import { ScheduleFlags, ScheduleStatusBadge, entryTitle, youtubeStatusLabel } from './planner-entry-chip';

export type PlannerItemActions = {
  busy: boolean;
  onReschedule: (item: SocialScheduleItem) => void;
  onCancel: (item: SocialScheduleItem) => void;
  onMarkPublished: (item: SocialScheduleItem) => void;
  onRemove: (item: SocialScheduleItem) => void;
  onSchedule: (item: SocialScheduleItem) => void;
};

export type PlannerItemModalProps = {
  entry: CalendarEntry;
  language: Language;
  actions: PlannerItemActions;
  onClose: () => void;
};

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{label}</dt>
      <dd className="m-0 text-sm text-[var(--cl-ink)]">{children}</dd>
    </div>
  );
}

function YoutubeBody({ entry, language }: { entry: Extract<CalendarEntry, { kind: 'youtube' }>; language: Language }) {
  const t = useT();
  return (
    <>
      <YoutubeEntryMedia entry={entry} />
      <dl className="m-0 flex flex-col gap-2">
        <Detail label={t('planner.item.when')}>{formatDateTimeInBuenosAires(entry.scheduledAt, language)}</Detail>
        <Detail label={t('planner.youtube')}>{youtubeStatusLabel(entry.status, t)}</Detail>
        {entry.url !== null && (
          <Detail label={t('planner.item.link')}>
            <a href={entry.url} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {entry.url}
            </a>
          </Detail>
        )}
      </dl>
      <p className={HINT_TEXT_CLASS}>{t('planner.youtubeReadOnly')}</p>
    </>
  );
}

function SocialBody({ item, language, actions }: { item: SocialScheduleItem; language: Language; actions: PlannerItemActions }) {
  const t = useT();
  const closed = item.status === 'published' || item.status === 'cancelled';
  const scheduledInNetwork = item.status === 'scheduled';
  const { busy } = actions;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <ScheduleStatusBadge status={item.status} />
        <ScheduleFlags item={item} />
        {!item.ready && <span className="text-xs text-[var(--tucu-state-orange-ink)]">{t('planner.notReady')}</span>}
      </div>
      {item.outOfSync && <p className={WARNING_TEXT_CLASS}>{t('planner.outOfSyncHint')}</p>}
      <SocialEntryMedia item={item} />
      <dl className="m-0 flex flex-col gap-2">
        <Detail label={t('planner.item.when')}>{formatDateTimeInBuenosAires(item.scheduledAt, language)}</Detail>
        <Detail label={t('planner.item.account')}>
          {item.connection.label}
          {item.connection.handle !== null && ` · ${item.connection.handle}`}
        </Detail>
        {item.notes !== null && <Detail label={t('planner.item.notes')}>{item.notes}</Detail>}
        {item.externalUrl !== null && (
          <Detail label={t('planner.item.link')}>
            <a href={item.externalUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {item.externalUrl}
            </a>
          </Detail>
        )}
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="planner-action-schedule"
          disabled={busy || closed || !item.ready}
          onClick={() => actions.onSchedule(item)}
          className={PRIMARY_BUTTON_SMALL_CLASS}
        >
          {t('planner.action.schedule')}
        </button>
        <button
          type="button"
          data-testid="planner-action-reschedule"
          disabled={busy || closed}
          onClick={() => actions.onReschedule(item)}
          className={SECONDARY_BUTTON_SMALL_CLASS}
        >
          {t('planner.action.reschedule')}
        </button>
        <button
          type="button"
          data-testid="planner-action-publish"
          disabled={busy || closed}
          onClick={() => actions.onMarkPublished(item)}
          className={SECONDARY_BUTTON_SMALL_CLASS}
        >
          {t('planner.action.markPublished')}
        </button>
        <button
          type="button"
          data-testid="planner-action-cancel"
          disabled={busy || closed}
          onClick={() => actions.onCancel(item)}
          className={SECONDARY_BUTTON_SMALL_CLASS}
        >
          {t('planner.action.cancel')}
        </button>
        <button
          type="button"
          data-testid="planner-action-remove"
          disabled={busy || scheduledInNetwork}
          title={scheduledInNetwork ? t('planner.action.removeBlocked') : undefined}
          onClick={() => actions.onRemove(item)}
          className={DANGER_BUTTON_SMALL_CLASS}
        >
          {t('planner.action.remove')}
        </button>
      </div>
      {scheduledInNetwork && <p className={HINT_TEXT_CLASS}>{t('planner.action.removeBlocked')}</p>}
    </>
  );
}

export function PlannerItemModal({ entry, language, actions, onClose }: PlannerItemModalProps) {
  const t = useT();

  return (
    <Modal
      title={entryTitle(entry, t('planner.noPiece'))}
      testId="planner-item-modal"
      wide
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
          {t('planner.item.close')}
        </button>
      }
    >
      {entry.kind === 'youtube' ? (
        <YoutubeBody entry={entry} language={language} />
      ) : (
        <SocialBody item={entry} language={language} actions={actions} />
      )}
    </Modal>
  );
}
