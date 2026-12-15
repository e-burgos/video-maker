import { SegmentedControl } from '@e-burgos/tucu-ui';
import { useCallback, useMemo, useState } from 'react';

import { useRenderApi } from '../api/render-api-context';
import type { CalendarEntry, SocialScheduleItem, SocialScheduleItemPatch } from '../api/social-types';
import {
  calendarRange,
  entriesByDay,
  formatRangeTitle,
  fromLocalInputValue,
  shiftAnchor,
  toLocalInputValue,
  todayKey,
} from '../api/social-view';
import type { CalendarView } from '../api/social-view';
import { ErrorNotice } from '../components/error-notice';
import { ConnectionsPanel } from '../components/social/connections-panel';
import { PlannerCalendar } from '../components/social/planner-calendar';
import { PlannerFieldModal } from '../components/social/planner-field-modal';
import { PlannerHandoffModal } from '../components/social/planner-handoff-modal';
import { PlannerItemModal } from '../components/social/planner-item-modal';
import { PlannerToolbar } from '../components/social/planner-toolbar';
import { SocialBrandSelect } from '../components/social/social-brand-select';
import { SocialConfirmModal } from '../components/social/social-confirm-modal';
import { HINT_TEXT_CLASS } from '../components/ui/cl-controls';
import { EmptyState, LoadingState } from '../components/ui/status-states';
import { useApiAction } from '../hooks/use-api-action';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useSocialBrand } from '../hooks/use-social-brand';
import { useLanguage, useT } from '../i18n/language-context';

type PlannerTab = 'calendar' | 'connections';

type PlannerStep = { kind: 'reschedule' | 'publish' | 'cancel' | 'remove' | 'handoff'; item: SocialScheduleItem };

type EntryKey = { kind: CalendarEntry['kind']; id: string };

function PlannerTabs({ tab, onChange }: { tab: PlannerTab; onChange: (tab: PlannerTab) => void }) {
  const t = useT();
  return (
    <div className="glass-thin max-w-full self-start rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        semantics="tabs"
        idBase="planner-tabs"
        aria-label={t('connections.title')}
        options={[
          { value: 'calendar', label: t('social.tab.planner'), 'data-testid': 'planner-tab-calendar' },
          { value: 'connections', label: t('connections.title'), 'data-testid': 'planner-tab-connections' },
        ]}
        value={tab}
        onChange={(next) => onChange(next as PlannerTab)}
      />
    </div>
  );
}

export function SocialPlannerPage({ brandIds }: { brandIds?: readonly string[] } = {}) {
  const client = useRenderApi();
  const t = useT();
  const { language } = useLanguage();
  const selection = useSocialBrand(brandIds);
  const { brand } = selection;
  const [tab, setTab] = useState<PlannerTab>('calendar');
  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(() => todayKey());
  const [openKey, setOpenKey] = useState<EntryKey | null>(null);
  const [step, setStep] = useState<PlannerStep | null>(null);

  const range = useMemo(() => calendarRange(view, anchor), [view, anchor]);
  const loadCalendar = useCallback(
    () => (brand === null ? Promise.resolve<CalendarEntry[]>([]) : client.listSocialCalendar({ brand, from: range.from, to: range.to })),
    [client, brand, range.from, range.to],
  );
  const calendar = useAsyncResource<CalendarEntry[]>(loadCalendar, `social-calendar-${brand ?? 'none'}-${range.from}-${range.to}`);

  const update = useApiAction((id: string, patch: SocialScheduleItemPatch) => client.updateSocialScheduleItem(id, patch));
  const remove = useApiAction((id: string) => client.deleteSocialScheduleItem(id));
  const busy = update.status === 'pending' || remove.status === 'pending';
  const actionError = update.error ?? remove.error;

  const entries = calendar.data ?? [];
  const byDay = useMemo(() => entriesByDay(entries), [entries]);
  const open = openKey === null ? null : (entries.find((entry) => entry.kind === openKey.kind && entry.id === openKey.id) ?? null);

  async function patchItem(item: SocialScheduleItem, patch: SocialScheduleItemPatch) {
    const result = await update.run(item.id, patch);
    setStep(null);
    if (result !== null) {
      calendar.reload();
    }
  }

  async function removeItem(item: SocialScheduleItem) {
    const result = await remove.run(item.id);
    setStep(null);
    if (result !== null) {
      setOpenKey(null);
      calendar.reload();
    }
  }

  function publishPatch(url: string): SocialScheduleItemPatch {
    return url === '' ? { status: 'published' } : { status: 'published', externalUrl: url };
  }

  const itemOf = (kind: PlannerStep['kind'], item: SocialScheduleItem): PlannerStep => ({ kind, item });
  const title = open === null ? '' : open.kind === 'youtube' ? open.title : (open.piece?.title ?? t('planner.noPiece'));

  return (
    <section data-testid="social-planner-page" className="flex flex-col gap-3">
      {selection.resource.status === 'loading' && selection.resource.data === null && (
        <LoadingState message={t('planner.loading')} />
      )}
      {selection.resource.status === 'error' && selection.resource.error !== null && (
        <ErrorNotice error={selection.resource.error} onRetry={selection.resource.reload} />
      )}
      {selection.resource.data !== null && selection.brands.length === 0 && <EmptyState message={t('social.brand.none')} />}

      {selection.resource.data !== null && selection.brands.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PlannerTabs tab={tab} onChange={setTab} />
            {tab === 'calendar' && <SocialBrandSelect brands={selection.brands} value={brand} onChange={selection.select} />}
          </div>

          {tab === 'connections' && <ConnectionsPanel brands={selection.brands} />}

          {tab === 'calendar' && brand !== null && (
            <>
              <PlannerToolbar
                view={view}
                title={formatRangeTitle(view, anchor, language)}
                onViewChange={setView}
                onShift={(direction) => setAnchor(shiftAnchor(view, anchor, direction))}
                onToday={() => setAnchor(todayKey())}
              />
              {calendar.status === 'loading' && calendar.data === null && <LoadingState message={t('planner.loading')} />}
              {calendar.status === 'error' && calendar.error !== null && (
                <ErrorNotice error={calendar.error} onRetry={calendar.reload} />
              )}
              {actionError !== null && <ErrorNotice error={actionError} />}
              <PlannerCalendar
                view={view}
                days={range.days}
                today={todayKey()}
                anchor={anchor}
                language={language}
                entries={byDay}
                onOpen={(entry) => setOpenKey({ kind: entry.kind, id: entry.id })}
              />
              {calendar.data !== null && entries.length === 0 && (
                <div data-testid="planner-empty">
                  <p className={HINT_TEXT_CLASS}>{t('planner.empty')}</p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {open !== null && step === null && (
        <PlannerItemModal
          entry={open}
          language={language}
          onClose={() => setOpenKey(null)}
          actions={{
            busy,
            onReschedule: (item) => setStep(itemOf('reschedule', item)),
            onCancel: (item) => setStep(itemOf('cancel', item)),
            onMarkPublished: (item) => setStep(itemOf('publish', item)),
            onRemove: (item) => setStep(itemOf('remove', item)),
            onSchedule: (item) => setStep(itemOf('handoff', item)),
          }}
        />
      )}

      {step?.kind === 'reschedule' && (
        <PlannerFieldModal
          testId="planner-reschedule-modal"
          title={t('planner.reschedule.title')}
          label={t('planner.reschedule.label')}
          inputType="datetime-local"
          initialValue={toLocalInputValue(step.item.scheduledAt)}
          confirmLabel={t('planner.reschedule.confirm')}
          allowEmpty={false}
          pending={busy}
          onCancel={() => setStep(null)}
          onConfirm={(value) => void patchItem(step.item, { scheduledAt: fromLocalInputValue(value) })}
        />
      )}

      {step?.kind === 'publish' && (
        <PlannerFieldModal
          testId="planner-publish-modal"
          title={t('planner.publish.title')}
          label={t('planner.publish.label')}
          hint={t('planner.publish.hint')}
          inputType="url"
          initialValue={step.item.externalUrl ?? ''}
          confirmLabel={t('planner.publish.confirm')}
          allowEmpty
          pending={busy}
          onCancel={() => setStep(null)}
          onConfirm={(value) => void patchItem(step.item, publishPatch(value))}
        />
      )}

      {step?.kind === 'cancel' && (
        <SocialConfirmModal
          testId="planner-cancel-modal"
          title={t('planner.cancel.title')}
          body={t('planner.cancel.body', { title })}
          confirmLabel={t('planner.cancel.confirm')}
          pending={busy}
          onCancel={() => setStep(null)}
          onConfirm={() => void patchItem(step.item, { status: 'cancelled' })}
        />
      )}

      {step?.kind === 'remove' && (
        <SocialConfirmModal
          testId="planner-remove-modal"
          title={t('planner.remove.title')}
          body={t('planner.remove.body', { title })}
          confirmLabel={t('planner.remove.confirm')}
          pending={busy}
          onCancel={() => setStep(null)}
          onConfirm={() => void removeItem(step.item)}
        />
      )}

      {step?.kind === 'handoff' && <PlannerHandoffModal itemId={step.item.id} onClose={() => setStep(null)} />}
    </section>
  );
}
