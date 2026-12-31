import type { SocialBrief } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { EmptyState } from '../ui/status-states';
import { BriefStatusBadge } from './brief-badges';
import { BRIEF_FORMAT_KEY } from './brief-labels';
import { NETWORK_LABEL_KEY } from './network-label';

export type PlannerBriefListProps = {
  briefs: readonly SocialBrief[];
  brandNames: ReadonlyMap<string, string>;
  onOpen: (brief: SocialBrief) => void;
};

function BriefRow({ brief, brandName, onOpen }: { brief: SocialBrief; brandName: string; onOpen: (brief: SocialBrief) => void }) {
  const t = useT();
  const networks = brief.networks.map((network) => t(NETWORK_LABEL_KEY[network])).join(' · ');

  return (
    <button
      type="button"
      data-testid="planner-brief"
      onClick={() => onOpen(brief)}
      className="focus-cl glass-sub flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-[12px] p-3 text-left"
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="m-0 truncate text-sm font-semibold text-[var(--cl-ink)]">{brief.title}</p>
        <p className="m-0 truncate text-xs text-[var(--cl-ink-2)]">
          {brandName} · {t(BRIEF_FORMAT_KEY[brief.format])} · {networks}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <BriefStatusBadge status={brief.status} />
        <span className="text-xs text-[var(--cl-ink-3)]">
          {t('brief.unscheduled.turn')}: <strong className="text-[var(--cl-ink-2)]">{brief.turn}</strong>
        </span>
      </div>
    </button>
  );
}

export function PlannerBriefList({ briefs, brandNames, onOpen }: PlannerBriefListProps) {
  const t = useT();

  if (briefs.length === 0) {
    return (
      <div data-testid="planner-briefs-empty">
        <EmptyState message={t('brief.unscheduled.empty')} />
      </div>
    );
  }

  return (
    <div data-testid="planner-brief-list" className="flex flex-col gap-2">
      {briefs.map((brief) => (
        <BriefRow key={brief.id} brief={brief} brandName={brandNames.get(brief.brand) ?? brief.brand} onOpen={onOpen} />
      ))}
    </div>
  );
}
