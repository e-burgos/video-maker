import { StateBadge } from '@e-burgos/tucu-ui';

import { artifactUrl } from '../../api/artifact-url';
import { socialNetworksOf, videoNetworksOf } from '../../api/network-filter';
import type { PublishableVideo, VideoScheduleStatus } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { YoutubeStateBadge } from './youtube-state-badge';
import type { TranslationKey } from '../../i18n/messages-en';
import { NETWORK_LABEL_KEY } from './network-label';

export const VIDEO_STATUS_LABEL: Readonly<Record<VideoScheduleStatus, TranslationKey>> = {
  published: 'socialVideo.status.published',
  scheduled: 'socialVideo.status.scheduled',
  unscheduled: 'socialVideo.status.unscheduled',
};

export const VIDEO_STATUS_TONE: Readonly<Record<VideoScheduleStatus, 'neutral' | 'teal' | 'green'>> = {
  published: 'green',
  scheduled: 'teal',
  unscheduled: 'neutral',
};

export const POSTER_SECOND = 3;

export function aspectLabel(width: number, height: number): string {
  const ratio = width / height;
  if (Math.abs(ratio - 9 / 16) < 0.02) {
    return '9:16';
  }
  if (Math.abs(ratio - 16 / 9) < 0.02) {
    return '16:9';
  }
  if (Math.abs(ratio - 4 / 5) < 0.02) {
    return '4:5';
  }
  if (Math.abs(ratio - 1) < 0.02) {
    return '1:1';
  }
  return `${String(width)}×${String(height)}`;
}

export type SocialVideoCardProps = {
  video: PublishableVideo;
  onOpen: (video: PublishableVideo) => void;
};

export function SocialVideoCard({ video, onOpen }: SocialVideoCardProps) {
  const t = useT();
  const hasSocialNetworks = socialNetworksOf(video).length > 0;
  const networks = videoNetworksOf(video)
    .map((network) => t(NETWORK_LABEL_KEY[network]))
    .join(' · ');

  return (
    <button
      type="button"
      data-testid="social-video-card"
      data-video={video.slug}
      onClick={() => onOpen(video)}
      className="focus-cl glass flex min-w-0 flex-col gap-2 rounded-[16px] p-3 text-left hover:border-[var(--cl-ink-3)]"
    >
      <div className="glass-sub relative grid aspect-square w-full place-items-center overflow-hidden rounded-[12px] bg-black">
        <video
          data-testid="social-video-poster"
          src={`${artifactUrl(video.slug, video.file)}#t=${String(POSTER_SECOND)}`}
          preload="metadata"
          muted
          playsInline
          aria-label={video.title}
          className="size-full object-contain"
        />
        <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
          {t('socialVideo.badge')}
        </span>
      </div>
      <p className="m-0 truncate text-sm font-bold text-[var(--cl-ink)]">{video.title}</p>
      <p className="m-0 text-xs text-[var(--cl-ink-2)]">
        {networks} · {t('socialVideo.format', { aspect: aspectLabel(video.width, video.height), seconds: String(Math.round(video.durationSec)) })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {hasSocialNetworks && (
          <StateBadge tone={VIDEO_STATUS_TONE[video.scheduleStatus]} size="sm">
            {t(VIDEO_STATUS_LABEL[video.scheduleStatus])}
          </StateBadge>
        )}
        {video.youtube !== null && <YoutubeStateBadge state={video.youtube} />}
      </div>
    </button>
  );
}
