import { StateBadge } from '@e-burgos/tucu-ui';

import { useT } from '../i18n/language-context';
import type { YouTubeConnectedChannel, YouTubeIntegration } from '../api/youtube-types';
import { SECONDARY_BUTTON_SMALL_CLASS } from './ui/cl-controls';

export type YouTubeChannelListProps = {
  integration: YouTubeIntegration;
  disabled: boolean;
  onMakeDefault: (channel: YouTubeConnectedChannel) => void;
  onDisconnect: (channel: YouTubeConnectedChannel) => void;
};

export function connectedChannelsOf(integration: YouTubeIntegration): YouTubeConnectedChannel[] {
  if (integration.channels !== undefined && integration.channels.length > 0) {
    return integration.channels;
  }
  const channel = integration.channel;
  return channel === null
    ? []
    : [{ id: channel.id, title: channel.title, handle: channel.handle ?? null, thumbnailUrl: channel.thumbnailUrl, connectedAt: '' }];
}

export function hasChannelRegistry(integration: YouTubeIntegration): boolean {
  return integration.channels !== undefined && integration.channels.length > 0;
}

function ChannelAvatar({ channel }: { channel: YouTubeConnectedChannel }) {
  if (channel.thumbnailUrl === null) {
    return null;
  }
  return (
    <img
      src={channel.thumbnailUrl}
      alt={channel.title}
      referrerPolicy="no-referrer"
      className="size-10 rounded-full border border-[var(--tucu-glass-sub-line)] object-cover"
    />
  );
}

export function YouTubeChannelList({ integration, disabled, onMakeDefault, onDisconnect }: YouTubeChannelListProps) {
  const t = useT();
  const channels = connectedChannelsOf(integration);
  const defaultChannelId = integration.defaultChannelId ?? channels[0]?.id ?? null;
  const several = channels.length > 1;

  return (
    <ul data-testid="youtube-channel-list" className="m-0 flex list-none flex-col gap-2 p-0">
      {channels.map((channel) => {
        const isDefault = channel.id === defaultChannelId;
        return (
          <li
            key={channel.id}
            data-testid="youtube-channel"
            className="glass-sub flex flex-wrap items-center justify-between gap-3 rounded-[12px] p-3"
          >
            <div className="flex items-center gap-3">
              <ChannelAvatar channel={channel} />
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-[var(--cl-ink)]">{channel.title}</span>
                {channel.handle !== null && <span className="font-data text-xs text-[var(--cl-ink-2)]">{channel.handle}</span>}
              </div>
              {several && isDefault && (
                <StateBadge tone="teal" size="sm">
                  {t('youtube.settings.defaultBadge')}
                </StateBadge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {several && !isDefault && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onMakeDefault(channel)}
                  className={SECONDARY_BUTTON_SMALL_CLASS}
                >
                  {t('youtube.settings.makeDefault')}
                </button>
              )}
              <button type="button" disabled={disabled} onClick={() => onDisconnect(channel)} className={SECONDARY_BUTTON_SMALL_CLASS}>
                {t('youtube.settings.disconnect')}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
