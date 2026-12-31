import { SegmentedControl } from '@e-burgos/tucu-ui';

import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

export const PROJECT_TABS = ['overview', 'videos', 'brand', 'social', 'planner'] as const;

export type ProjectTab = (typeof PROJECT_TABS)[number];

export function toProjectTab(value: string | null): ProjectTab {
  return PROJECT_TABS.find((tab) => tab === value) ?? 'overview';
}

export function ProjectTabs({ tab, onChange }: { tab: ProjectTab; onChange: (tab: ProjectTab) => void }) {
  const t = useT();
  return (
    <div className="glass-thin max-w-full self-start overflow-x-auto rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        semantics="tabs"
        idBase="project-tabs"
        aria-label={t('project.tabs.aria')}
        options={PROJECT_TABS.map((value) => ({
          value,
          label: t(`project.tab.${value}` as TranslationKey),
          'data-testid': `project-tab-${value}`,
        }))}
        value={tab}
        onChange={(next) => onChange(toProjectTab(next))}
      />
    </div>
  );
}
