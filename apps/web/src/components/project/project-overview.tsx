import { useCallback } from 'react';
import { Link } from 'react-router-dom';

import { formatUpdatedAt } from '../../api/format-updated-at';
import { useRenderApi } from '../../api/render-api-context';
import type { FolderOverview } from '../../api/render-api-types';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useReloadWhenVisible } from '../../hooks/use-reload-when-visible';
import type { SocialPieceStatus } from '../../api/social-types';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { SocialPieceStatusBadge } from '../social/social-piece-status';
import { ErrorNotice } from '../error-notice';
import {
  LINK_CLASS,
  PANEL_CLASS,
  PANEL_HEADING_CLASS,
} from '../ui/cl-controls';
import { LoadingState } from '../ui/status-states';
import { ProjectStat } from './project-stat';
import type { ProjectTab } from './project-tabs';

const LIST_CLASS = 'm-0 flex list-none flex-col gap-1.5 p-0 text-sm';
const META_CLASS = 'font-data shrink-0 text-xs text-[var(--cl-ink-3)]';

function sumOf(counts: Record<string, number>): number {
  return Object.values(counts).reduce((total, count) => total + count, 0);
}

function EmptyLine({ text }: { text: string }) {
  return <p className="m-0 text-sm text-[var(--cl-ink-3)]">{text}</p>;
}

function OverviewBody({
  overview,
  onTab,
}: {
  overview: FolderOverview;
  onTab: (tab: ProjectTab) => void;
}) {
  const t = useT();
  const { language } = useLanguage();
  const pieces = overview.social.piecesByStatus;
  const when = (iso: string) => formatUpdatedAt(Date.parse(iso), language);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <ProjectStat
          testId="project-stat-videos"
          label={t('project.stat.videos')}
          value={overview.videos.total}
        />
        <ProjectStat
          testId="project-stat-published"
          label={t('project.stat.published')}
          value={overview.youtube.publishedCount}
        />
        <ProjectStat
          testId="project-stat-pieces"
          label={t('project.stat.pieces')}
          value={sumOf(pieces)}
        />
        <ProjectStat
          testId="project-stat-review"
          label={t('project.stat.inReview')}
          value={pieces['in-review'] ?? 0}
        />
        <ProjectStat
          testId="project-stat-upcoming"
          label={t('project.stat.upcoming')}
          value={
            overview.social.upcoming.length + overview.youtube.scheduled.length
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <section className={PANEL_CLASS} data-testid="project-recent-videos">
          <div className="flex items-center justify-between gap-2">
            <h3 className={PANEL_HEADING_CLASS}>{t('project.recentVideos')}</h3>
            <button
              type="button"
              className={`${LINK_CLASS} text-xs`}
              onClick={() => onTab('videos')}
            >
              {t('project.seeAll')}
            </button>
          </div>
          {overview.videos.recent.length === 0 ? (
            <EmptyLine text={t('project.noVideos')} />
          ) : (
            <ul className={LIST_CLASS}>
              {overview.videos.recent.map((video) => (
                <li
                  key={video.slug}
                  className="flex items-center justify-between gap-2"
                >
                  <Link
                    to={`/projects/${encodeURIComponent(video.slug)}`}
                    className={`${LINK_CLASS} truncate`}
                  >
                    {video.title ?? video.slug}
                  </Link>
                  <span className={META_CLASS}>{when(video.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={PANEL_CLASS} data-testid="project-youtube">
          <h3 className={PANEL_HEADING_CLASS}>{t('project.youtube')}</h3>
          {overview.youtube.recent.length === 0 &&
          overview.youtube.queued.length === 0 ? (
            <EmptyLine text={t('project.noPublications')} />
          ) : (
            <ul className={LIST_CLASS}>
              {overview.youtube.queued.map((item) => (
                <li
                  key={`queue-${item.slug}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-[var(--cl-ink)]">
                    {item.title}
                  </span>
                  <span className={META_CLASS}>
                    {t('project.queued', { status: item.status })}
                  </span>
                </li>
              ))}
              {overview.youtube.recent.map((item) => (
                <li
                  key={item.url}
                  className="flex items-center justify-between gap-2"
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className={`${LINK_CLASS} truncate`}
                  >
                    {item.title}
                  </a>
                  <span className={META_CLASS}>{when(item.publishedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={PANEL_CLASS} data-testid="project-pieces">
          <div className="flex items-center justify-between gap-2">
            <h3 className={PANEL_HEADING_CLASS}>{t('project.pieces')}</h3>
            <button
              type="button"
              className={`${LINK_CLASS} text-xs`}
              onClick={() => onTab('social')}
            >
              {t('project.seeAll')}
            </button>
          </div>
          {overview.social.recentPieces.length === 0 ? (
            <EmptyLine text={t('project.noPieces')} />
          ) : (
            <ul className={LIST_CLASS}>
              {overview.social.recentPieces.map((piece) => (
                <li
                  key={piece.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-[var(--cl-ink)]">
                    {piece.title}
                  </span>
                  <span className="shrink-0 whitespace-nowrap">
                    <SocialPieceStatusBadge
                      status={piece.status as SocialPieceStatus}
                      schedule={
                        piece.scheduledAt === null ||
                        piece.scheduleStatus === null
                          ? null
                          : {
                              scheduledAt: piece.scheduledAt,
                              status: piece.scheduleStatus,
                            }
                      }
                    />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={PANEL_CLASS} data-testid="project-upcoming">
          <div className="flex items-center justify-between gap-2">
            <h3 className={PANEL_HEADING_CLASS}>{t('project.upcoming')}</h3>
            <button
              type="button"
              className={`${LINK_CLASS} text-xs`}
              onClick={() => onTab('planner')}
            >
              {t('project.openPlanner')}
            </button>
          </div>
          {overview.social.upcoming.length === 0 &&
          overview.youtube.scheduled.length === 0 ? (
            <EmptyLine text={t('project.noUpcoming')} />
          ) : (
            <ul className={LIST_CLASS}>
              {overview.youtube.scheduled.map((item) => (
                <li
                  key={`yt-${item.slug}-${item.at}`}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-[var(--cl-ink)]">
                    {item.title}
                  </span>
                  <span
                    className={META_CLASS}
                  >{`YouTube · ${when(item.at)}`}</span>
                </li>
              ))}
              {overview.social.upcoming.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate text-[var(--cl-ink)]">
                    {item.title}
                  </span>
                  <span
                    className={META_CLASS}
                  >{`${t(`planner.network.${item.network}` as TranslationKey)} · ${when(item.scheduledAt)}`}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export function ProjectOverview({
  folderId,
  onTab,
}: {
  folderId: string;
  onTab: (tab: ProjectTab) => void;
}) {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(
    () => client.getFolderOverview(folderId),
    [client, folderId],
  );
  const overview = useAsyncResource<FolderOverview>(
    load,
    `folder-overview-${folderId}`,
  );
  useReloadWhenVisible(overview.reload);

  return (
    <div data-testid="project-overview">
      {overview.status === 'loading' && overview.data === null && (
        <LoadingState message={t('project.loading')} />
      )}
      {overview.status === 'error' && overview.error !== null && (
        <ErrorNotice error={overview.error} onRetry={overview.reload} />
      )}
      {overview.data !== null && (
        <OverviewBody overview={overview.data} onTab={onTab} />
      )}
    </div>
  );
}
