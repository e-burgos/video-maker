import { SegmentedControl } from '@e-burgos/tucu-ui';

import type { CalendarView } from '../../api/social-view';
import { useT } from '../../i18n/language-context';
import { SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';

export type PlannerToolbarProps = {
  view: CalendarView;
  title: string;
  onViewChange: (view: CalendarView) => void;
  onShift: (direction: 1 | -1) => void;
  onToday: () => void;
};

export function PlannerToolbar({ view, title, onViewChange, onShift, onToday }: PlannerToolbarProps) {
  const t = useT();

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" data-testid="planner-prev" onClick={() => onShift(-1)} className={SECONDARY_BUTTON_SMALL_CLASS}>
        {t('planner.prev')}
      </button>
      <button type="button" data-testid="planner-today" onClick={onToday} className={SECONDARY_BUTTON_SMALL_CLASS}>
        {t('planner.today')}
      </button>
      <button type="button" data-testid="planner-next" onClick={() => onShift(1)} className={SECONDARY_BUTTON_SMALL_CLASS}>
        {t('planner.next')}
      </button>
      <h2 data-testid="planner-title" className="m-0 text-sm font-bold capitalize text-[var(--cl-ink)]">
        {title}
      </h2>
      <div className="glass-thin ml-auto rounded-[12px] p-[3px]">
        <SegmentedControl
          size="sm"
          semantics="tabs"
          idBase="planner-view"
          aria-label={t('planner.view.label')}
          options={[
            { value: 'week', label: t('planner.view.week'), 'data-testid': 'planner-view-week' },
            { value: 'month', label: t('planner.view.month'), 'data-testid': 'planner-view-month' },
          ]}
          value={view}
          onChange={(next) => onViewChange(next as CalendarView)}
        />
      </div>
    </div>
  );
}
