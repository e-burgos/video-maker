import { Select } from '@e-burgos/tucu-ui';
import { RenderApiError } from '../api/render-api-error';
import { useT } from '../i18n/language-context';
import type { TranslationKey } from '../i18n/messages-en';
import type { YouTubeChannelSource, YouTubeChannelSummary, YouTubePublishTarget } from '../api/youtube-types';
import { ErrorNotice } from './error-notice';
import { FIELD_LABEL_CLASS } from './ui/cl-controls';

export type YouTubeChannelPickerProps = {
  channels: readonly YouTubeChannelSummary[];
  target: YouTubePublishTarget;
  disabled: boolean;
  onChange: (channelId: string) => void;
};

const SOURCE_HINT: Readonly<Record<YouTubeChannelSource, TranslationKey>> = {
  request: 'youtube.publish.channelSource.request',
  project: 'youtube.publish.channelSource.project',
  brand: 'youtube.publish.channelSource.brand',
  default: 'youtube.publish.channelSource.default',
};

export function channelLabel(channel: YouTubeChannelSummary): string {
  return channel.handle === null ? channel.title : `${channel.title} (${channel.handle})`;
}

function targetError(target: YouTubePublishTarget): RenderApiError | null {
  const payload = target.error;
  return payload === null ? null : new RenderApiError(payload.code, payload.message, 409, payload);
}

export function YouTubeChannelPicker({ channels, target, disabled, onChange }: YouTubeChannelPickerProps) {
  const t = useT();
  const selectedId = target.channel?.id ?? '';
  const error = targetError(target);

  return (
    <div data-testid="youtube-channel-picker" className="flex flex-col gap-1">
      <label htmlFor="youtube-channel" className={FIELD_LABEL_CLASS}>
        {t('youtube.publish.channelLabel')}
      </label>
      <Select
        id="youtube-channel"
        aria-label={t('youtube.publish.channelLabel')}
        value={selectedId}
        disabled={disabled}
        placeholder={t('youtube.publish.channelChoose')}
        onSelect={onChange}
        options={channels.map((channel) => ({ value: channel.id, name: channelLabel(channel) }))}
      />
      {target.source !== null && (
        <p data-testid="youtube-channel-source" className="m-0 text-xs text-[var(--cl-ink-2)]">
          {t(SOURCE_HINT[target.source])}
        </p>
      )}
      {error !== null && <ErrorNotice error={error} />}
    </div>
  );
}
