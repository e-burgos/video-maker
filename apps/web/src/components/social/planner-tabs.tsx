import { SegmentedControl } from '@e-burgos/tucu-ui';

import { useT } from '../../i18n/language-context';

export const PLANNER_TABS = ['calendar', 'unscheduled', 'reels'] as const;

export type PlannerTab = (typeof PLANNER_TABS)[number];

export type PlannerTabsProps = {
  tab: PlannerTab;
  counts: Readonly<Record<'unscheduled' | 'reels', number>>;
  onChange: (tab: PlannerTab) => void;
};

function isPlannerTab(value: string): value is PlannerTab {
  return (PLANNER_TABS as readonly string[]).includes(value);
}

export function PlannerTabs({ tab, counts, onChange }: PlannerTabsProps) {
  const t = useT();
  const labels: Record<PlannerTab, string> = {
    calendar: t('planner.tab.calendar'),
    unscheduled: `${t('planner.tab.unscheduled')} (${counts.unscheduled})`,
    reels: `${t('planner.tab.reels')} (${counts.reels})`,
  };

  return (
    <div className="glass-thin max-w-full self-start overflow-x-auto rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        semantics="tabs"
        idBase="planner-tabs"
        aria-label={t('planner.tab.aria')}
        options={PLANNER_TABS.map((value) => ({ value, label: labels[value], 'data-testid': `planner-tab-${value}` }))}
        value={tab}
        onChange={(next) => isPlannerTab(next) && onChange(next)}
      />
    </div>
  );
}
