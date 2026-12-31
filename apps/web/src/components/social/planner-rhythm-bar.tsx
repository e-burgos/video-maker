import { StateBadge } from '@e-burgos/tucu-ui';

import type { SocialRhythmRow } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { NETWORK_LABEL_KEY } from './network-label';

export type PlannerRhythmBarProps = {
  rows: readonly SocialRhythmRow[];
  showBrand: boolean;
};

function toneOf(row: SocialRhythmRow): 'green' | 'orange' | 'neutral' {
  if (!row.active) {
    return 'neutral';
  }
  return row.met ? 'green' : 'orange';
}

function missingHint(row: SocialRhythmRow, t: ReturnType<typeof useT>): string {
  const missing = Math.max(row.target - row.count, 0);
  const missingVideos = row.videosTarget === null ? 0 : Math.max(row.videosTarget - row.videosCount, 0);
  if (missingVideos > 0 && missing === 0) {
    return t('planner.rhythm.missingVideos', { missing: missingVideos });
  }
  return missingVideos > 0 ? t('planner.rhythm.missingBoth', { missing, videos: missingVideos }) : t('planner.rhythm.missing', { missing });
}

function RhythmChip({ row, showBrand }: { row: SocialRhythmRow; showBrand: boolean }) {
  const t = useT();
  const params = { brand: row.brandName, network: t(NETWORK_LABEL_KEY[row.network]), count: row.count, target: row.target };
  const hint = !row.active ? t('planner.rhythm.inactive') : row.met ? t('planner.rhythm.met') : missingHint(row, t);
  const videos = row.videosTarget === null ? '' : t('planner.rhythm.videos', { count: row.videosCount, target: row.videosTarget });

  return (
    <StateBadge tone={toneOf(row)} dot size="sm" data-testid="planner-rhythm-chip" data-active={row.active} data-met={row.met} title={hint}>
      {t(showBrand ? 'planner.rhythm.chipBrand' : 'planner.rhythm.chip', params)}
      {videos}
    </StateBadge>
  );
}

export function PlannerRhythmBar({ rows, showBrand }: PlannerRhythmBarProps) {
  const t = useT();

  if (rows.length === 0) {
    return null;
  }

  return (
    <div data-testid="planner-rhythm" className="glass-sub flex flex-wrap items-center gap-2 rounded-[12px] px-3 py-2">
      <span className="text-xs font-semibold text-[var(--cl-ink-2)]">{t('planner.rhythm.title')}</span>
      {rows.map((row) => (
        <RhythmChip key={`${row.brand}-${row.network}`} row={row} showBrand={showBrand} />
      ))}
    </div>
  );
}
