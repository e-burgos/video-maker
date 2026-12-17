import { groupBriefsByBrand, briefPoster, briefVideoUrl, summarizeCasting } from '../../api/social-briefs-view';
import type { CastSummary } from '../../api/social-briefs-view';
import type { SocialBrief } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { EmptyState } from '../ui/status-states';
import { OPAQUE_MEDIA_FRAME_CLASS, PANEL_HEADING_CLASS } from '../ui/cl-controls';
import { BriefCastBadge, BriefStatusBadge } from './brief-badges';
import { BRIEF_FORMAT_KEY } from './brief-labels';

export type PlannerReelsBoardProps = {
  briefs: readonly SocialBrief[];
  brandNames: ReadonlyMap<string, string>;
  onOpen: (brief: SocialBrief) => void;
};

const KPIS = [
  { key: 'terminado', label: 'brief.reels.kpi.done' },
  { key: 'finalista', label: 'brief.reels.kpi.finalist' },
  { key: 'prueba-de-concepto', label: 'brief.reels.kpi.proof' },
  { key: 'none', label: 'brief.reels.kpi.none' },
] as const satisfies readonly { key: keyof CastSummary; label: TranslationKey }[];

function CastKpis({ briefs }: { briefs: readonly SocialBrief[] }) {
  const t = useT();
  const summary = summarizeCasting(briefs);

  return (
    <dl data-testid="reels-kpis" aria-label={t('brief.reels.kpi.aria')} className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
      {KPIS.map((kpi) => (
        <div key={kpi.key} data-testid={`reels-kpi-${kpi.key}`} className="glass-sub flex flex-col gap-0.5 rounded-[12px] p-3">
          <dt className="text-xs text-[var(--cl-ink-3)]">{t(kpi.label)}</dt>
          <dd className="font-data m-0 text-xl font-bold text-[var(--cl-ink)]">{summary[kpi.key]}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReelVideo({ brief }: { brief: SocialBrief }) {
  const t = useT();
  const url = briefVideoUrl(brief);

  if (url === null) {
    return (
      <p data-testid="reel-no-video" className="m-0 grid h-24 place-items-center text-xs text-[var(--cl-ink-3)]">
        {t('brief.reels.noVideo')}
      </p>
    );
  }
  return (
    <div className={OPAQUE_MEDIA_FRAME_CLASS}>
      <video data-testid="reel-video" src={url} poster={briefPoster(brief) ?? undefined} controls preload="metadata" className="max-h-64 w-full object-contain" />
    </div>
  );
}

function ReelCard({ brief, onOpen }: { brief: SocialBrief; onOpen: (brief: SocialBrief) => void }) {
  const t = useT();

  return (
    <article data-testid="reel-card" className="glass-sub flex min-w-0 flex-col gap-2 rounded-[12px] p-3">
      <ReelVideo brief={brief} />
      <button type="button" data-testid="reel-open" onClick={() => onOpen(brief)} className="focus-cl m-0 truncate bg-transparent p-0 text-left text-sm font-semibold text-[var(--cl-ink)]">
        {brief.title}
      </button>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-[var(--cl-ink-3)]">{t(BRIEF_FORMAT_KEY[brief.format])}</span>
        <BriefStatusBadge status={brief.status} />
        <BriefCastBadge cast={brief.cast} />
      </div>
    </article>
  );
}

export function PlannerReelsBoard({ briefs, brandNames, onOpen }: PlannerReelsBoardProps) {
  const t = useT();

  if (briefs.length === 0) {
    return (
      <div data-testid="planner-reels-empty">
        <EmptyState message={t('brief.reels.empty')} />
      </div>
    );
  }

  return (
    <div data-testid="planner-reels" className="flex flex-col gap-4">
      <CastKpis briefs={briefs} />
      {groupBriefsByBrand(briefs).map((group) => (
        <section key={group.brand} data-testid="reels-brand-group" className="flex flex-col gap-2">
          <h3 className={PANEL_HEADING_CLASS}>{brandNames.get(group.brand) ?? group.brand}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-3">
            {group.briefs.map((brief) => (
              <ReelCard key={brief.id} brief={brief} onOpen={onOpen} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
