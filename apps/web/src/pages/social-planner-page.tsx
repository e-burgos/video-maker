import { useCallback, useMemo, useState } from 'react';

import { useRenderApi } from '../api/render-api-context';
import type { VideoFolder } from '../api/render-api-types';
import { isReelBrief, isUnscheduledBrief } from '../api/social-briefs-view';
import type { CalendarEntry, SocialBrief, SocialScheduleItem, SocialScheduleItemPatch } from '../api/social-types';
import {
  calendarRange,
  entriesByDay,
  formatRangeTitle,
  fromLocalInputValue,
  mondayOf,
  shiftAnchor,
  toLocalInputValue,
  todayKey,
} from '../api/social-view';
import type { CalendarView } from '../api/social-view';
import { ErrorNotice } from '../components/error-notice';
import { BriefModal } from '../components/social/brief-modal';
import { PlannerBriefList } from '../components/social/planner-brief-list';
import { PlannerCalendar } from '../components/social/planner-calendar';
import { PlannerDayModal } from '../components/social/planner-day-modal';
import { PlannerFieldModal } from '../components/social/planner-field-modal';
import { PlannerHandoffModal } from '../components/social/planner-handoff-modal';
import { PlannerItemModal } from '../components/social/planner-item-modal';
import { PlannerReelsBoard } from '../components/social/planner-reels-board';
import { PlannerRhythmBar } from '../components/social/planner-rhythm-bar';
import { PlannerTabs } from '../components/social/planner-tabs';
import type { PlannerTab } from '../components/social/planner-tabs';
import { PlannerToolbar } from '../components/social/planner-toolbar';
import { SocialBrandSelect } from '../components/social/social-brand-select';
import { SocialConfirmModal } from '../components/social/social-confirm-modal';
import { HINT_TEXT_CLASS, PRIMARY_BUTTON_SMALL_CLASS } from '../components/ui/cl-controls';
import { EmptyState, LoadingState } from '../components/ui/status-states';
import { useApiAction } from '../hooks/use-api-action';
import { useAsyncResource } from '../hooks/use-async-resource';
import { usePlannerPlan } from '../hooks/use-planner-plan';
import { useSocialBrand } from '../hooks/use-social-brand';
import { useLanguage, useT } from '../i18n/language-context';

type PlannerStep = { kind: 'reschedule' | 'publish' | 'cancel' | 'remove' | 'handoff'; item: SocialScheduleItem };

type EntryKey = { kind: CalendarEntry['kind']; id: string };

type BriefTarget = SocialBrief | 'new';

const ALL_BRANDS = '__all__';

export type SocialPlannerPageProps = {
  brandIds?: readonly string[];
  folders?: readonly VideoFolder[];
  folderId?: string | null;
};

export function SocialPlannerPage({ brandIds, folders = [], folderId = null }: SocialPlannerPageProps = {}) {
  const client = useRenderApi();
  const t = useT();
  const { language } = useLanguage();
  const selection = useSocialBrand(brandIds);
  const [chosenBrand, setChosenBrand] = useState<string | null>(null);
  const allowed = useMemo(() => selection.brands.map((entry) => entry.id), [selection.brands]);
  const brandFilter = chosenBrand !== null && (chosenBrand === ALL_BRANDS || allowed.includes(chosenBrand))
    ? chosenBrand
    : allowed.length === 1
      ? (allowed[0] as string)
      : ALL_BRANDS;
  const brand = allowed.length === 0 ? null : brandFilter;
  const [view, setView] = useState<CalendarView>('week');
  const [anchor, setAnchor] = useState(() => todayKey());
  const [openKey, setOpenKey] = useState<EntryKey | null>(null);
  const [step, setStep] = useState<PlannerStep | null>(null);
  const [planDay, setPlanDay] = useState<string | null>(null);
  const [tab, setTab] = useState<PlannerTab>('calendar');
  const [briefTarget, setBriefTarget] = useState<BriefTarget | null>(null);

  const range = useMemo(() => calendarRange(view, anchor), [view, anchor]);
  const loadCalendar = useCallback(
    async () => {
      if (brand === null) {
        return [];
      }
      const query = brand === ALL_BRANDS ? { from: range.from, to: range.to } : { brand, from: range.from, to: range.to };
      const loaded = await client.listSocialCalendar(query);
      return loaded.filter((entry) => (brand === ALL_BRANDS ? allowed.includes(entry.brand) : entry.brand === brand));
    },
    [client, brand, allowed, range.from, range.to],
  );
  const calendar = useAsyncResource<CalendarEntry[]>(loadCalendar, `social-calendar-${brand ?? 'none'}-${range.from}-${range.to}`);
  const plan = usePlannerPlan({ brand: brand === ALL_BRANDS ? null : brand, allowed, week: mondayOf(anchor) });
  const reloadPlan = plan.reload;
  const reloadCalendar = calendar.reload;
  const reloadAll = useCallback(() => {
    reloadCalendar();
    reloadPlan();
  }, [reloadCalendar, reloadPlan]);
  const brandNames = useMemo(() => new Map(selection.brands.map((entry) => [entry.id, entry.name])), [selection.brands]);
  const unscheduledBriefs = useMemo(() => plan.briefs.filter(isUnscheduledBrief), [plan.briefs]);
  const reelBriefs = useMemo(() => plan.briefs.filter(isReelBrief), [plan.briefs]);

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
      reloadAll();
    }
  }

  async function removeItem(item: SocialScheduleItem) {
    const result = await remove.run(item.id);
    setStep(null);
    if (result !== null) {
      setOpenKey(null);
      reloadAll();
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
            <PlannerTabs tab={tab} counts={{ unscheduled: unscheduledBriefs.length, reels: reelBriefs.length }} onChange={setTab} />
            <div className="flex flex-wrap items-center gap-3">
              {allowed.length > 1 && (
                <SocialBrandSelect brands={selection.brands} value={brandFilter} onChange={setChosenBrand} allLabel={t('planner.allBrands')} allValue={ALL_BRANDS} />
              )}
              <button type="button" data-testid="planner-brief-new" onClick={() => setBriefTarget('new')} className={PRIMARY_BUTTON_SMALL_CLASS}>
                {t('brief.new')}
              </button>
            </div>
          </div>

          <PlannerRhythmBar rows={plan.rhythm} showBrand={brandFilter === ALL_BRANDS && allowed.length > 1} />

          {tab === 'unscheduled' && <PlannerBriefList briefs={unscheduledBriefs} brandNames={brandNames} onOpen={setBriefTarget} />}
          {tab === 'reels' && <PlannerReelsBoard briefs={reelBriefs} brandNames={brandNames} onOpen={setBriefTarget} />}

          {brand !== null && tab === 'calendar' && (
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
                onPlanDay={folders.length === 0 ? undefined : setPlanDay}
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

      {planDay !== null && (
        <PlannerDayModal
          day={planDay}
          folders={folders}
          initialFolderId={folderId}
          onClose={() => setPlanDay(null)}
          onPlanned={() => {
            setPlanDay(null);
            reloadAll();
          }}
        />
      )}

      {briefTarget !== null && (
        <BriefModal
          key={briefTarget === 'new' ? 'new' : briefTarget.id}
          brief={briefTarget === 'new' ? null : briefTarget}
          brands={selection.brands}
          defaultBrand={brand === null || brand === ALL_BRANDS ? (allowed[0] ?? '') : brand}
          language={language}
          onClose={() => setBriefTarget(null)}
          onChanged={plan.reload}
        />
      )}

      {step?.kind === 'handoff' && <PlannerHandoffModal itemId={step.item.id} onClose={() => setStep(null)} />}
    </section>
  );
}
