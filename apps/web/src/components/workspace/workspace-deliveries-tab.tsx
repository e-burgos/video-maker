import { StateBadge } from '@e-burgos/tucu-ui';
import { useState } from 'react';

import { artifactUrl } from '../../api/artifact-url';
import { renderDeliveriesNewestFirst } from '../../api/workspace-panel';
import type { AsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { formatDateTime } from '../../api/format-updated-at';
import { outputPresetDetail } from '../../api/output-presets';
import { ErrorNotice } from '../error-notice';
import { RenderReviewPanel } from '../render-review-panel';
import { SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { YouTubePublishSection } from '../youtube-publish-section';
import type { GeneratedListing, RenderJobListing } from '../../api/render-api-types';
import { LoadingState } from '../ui/status-states';
import { DeliveryFormatVersions, versionPresetOf } from './delivery-format-versions';
import type { SourceSize } from './delivery-format-versions';

export type WorkspaceDeliveriesTabProps = {
  slug: string;
  jobs: AsyncResource<RenderJobListing>;
  generated: GeneratedListing | null;
  onGenerated?: () => void;
};

function versionLabel(path: string): TranslationKey | null {
  const preset = versionPresetOf(path);
  return preset === null ? null : outputPresetDetail(preset).labelKey;
}

export function WorkspaceDeliveriesTab({ slug, jobs, generated, onGenerated }: WorkspaceDeliveriesTabProps) {
  const t = useT();
  const { language } = useLanguage();
  const [sizes, setSizes] = useState<Readonly<Record<string, SourceSize>>>({});

  if (jobs.status === 'loading') {
    return <LoadingState message={t('renderJobs.loading')} />;
  }

  if (jobs.status === 'error' && jobs.error !== null) {
    return <ErrorNotice error={jobs.error} onRetry={jobs.reload} />;
  }

  const deliveries = renderDeliveriesNewestFirst(jobs.data, generated);

  return (
    <div className="flex flex-col gap-4">
      {deliveries.length === 0 ? (
        <p data-testid="workspace-deliveries-empty" className="text-sm text-[var(--cl-ink-2)]">
          {t('workspace.deliveries.empty')}
        </p>
      ) : (
        <ul data-testid="workspace-deliveries" className="space-y-3">
          {deliveries.map((delivery) => (
            <li key={delivery.path} className="glass-sub space-y-2 rounded-[14px] p-2.5">
              <div className="aspect-video w-full overflow-hidden rounded-[10px] bg-[#0b0d14]">
                <video
                  src={artifactUrl(slug, delivery.path)}
                  controls
                  preload="metadata"
                  className="size-full bg-[#0b0d14] object-contain"
                  onLoadedMetadata={(event) => {
                    const { videoWidth, videoHeight } = event.currentTarget;
                    setSizes((current) => ({
                      ...current,
                      [delivery.path]: {
                        width: videoWidth,
                        height: videoHeight,
                      },
                    }));
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <StateBadge tone="green" dot size="sm">
                    {t('workspace.deliveries.ready')}
                  </StateBadge>
                  {versionLabel(delivery.path) !== null && (
                    <StateBadge tone="teal" size="sm" data-testid="workspace-delivery-version">
                      {t('workspace.versions.badge', { format: t(versionLabel(delivery.path) ?? 'workspace.versions.heading') })}
                    </StateBadge>
                  )}
                  <span className="font-data truncate text-[11px] text-[var(--cl-ink-2)]">
                    {t('workspace.deliveries.finishedAt', {
                      date: formatDateTime(Date.parse(delivery.finishedAt), language),
                    })}
                  </span>
                </div>
                <a href={artifactUrl(slug, delivery.path)} className={SECONDARY_BUTTON_SMALL_CLASS}>
                  {t('renderJob.download')}
                </a>
              </div>
              {delivery.job === null && <RenderReviewPanel slug={slug} file={delivery.path} />}
              {versionPresetOf(delivery.path) === null && (
                <DeliveryFormatVersions
                  slug={slug}
                  file={delivery.path}
                  source={sizes[delivery.path] ?? null}
                  onCreated={() => {
                    jobs.reload();
                    onGenerated?.();
                  }}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <YouTubePublishSection slug={slug} />
    </div>
  );
}
