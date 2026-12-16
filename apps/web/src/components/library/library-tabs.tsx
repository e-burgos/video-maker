import { SegmentedControl } from '@e-burgos/tucu-ui';

import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

export const LIBRARY_TABS = ['material', 'montage', 'generated'] as const;

export type LibraryTab = (typeof LIBRARY_TABS)[number];

export function toLibraryTab(value: string | null): LibraryTab {
  return LIBRARY_TABS.find((tab) => tab === value) ?? 'material';
}

export function LibraryTabs({
  tab,
  onChange,
}: {
  tab: LibraryTab;
  onChange: (tab: LibraryTab) => void;
}) {
  const t = useT();
  return (
    <div className="glass-thin max-w-full self-start overflow-x-auto rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        semantics="tabs"
        idBase="library-tabs"
        aria-label={t('library.tabs.aria')}
        options={LIBRARY_TABS.map((value) => ({
          value,
          label: t(`library.tab.${value}` as TranslationKey),
          'data-testid': `library-tab-${value}`,
        }))}
        value={tab}
        onChange={(next) => onChange(toLibraryTab(next))}
      />
    </div>
  );
}
