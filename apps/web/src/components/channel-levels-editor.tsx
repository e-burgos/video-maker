import type { AudioMixPlan } from '@video-maker/timeline-core';
import { CHANNEL_LEVEL_MAX_DB, CHANNEL_LEVEL_MIN_DB, resolveChannelLevels } from '@video-maker/timeline-core';

import { MIX_CHANNELS } from '../api/timeline-edit/channel-levels';
import type { MixChannel } from '../api/timeline-edit/channel-levels';
import type { TimelineEditAction } from '../api/timeline-edit/timeline-edit-state';
import { useT } from '../i18n/language-context';
import type { TranslationKey } from '../i18n/messages-en';
import { FIELD_SMALL_CLASS, INLINE_LABEL_CLASS } from './ui/cl-controls';

const CHANNEL_LABEL_KEYS: Readonly<Record<MixChannel, TranslationKey>> = {
  voiceDb: 'volume.voice',
  musicDb: 'volume.music',
  videosDb: 'volume.videos',
};

export type ChannelLevelsEditorProps = {
  audioMix: AudioMixPlan;
  dispatch: (action: TimelineEditAction) => void;
};

export function ChannelLevelsEditor({ audioMix, dispatch }: ChannelLevelsEditorProps) {
  const t = useT();
  const levels = resolveChannelLevels(audioMix);
  const changeLevel = (channel: MixChannel, value: string) => {
    if (value.trim() === '' || !Number.isFinite(Number(value))) {
      return;
    }
    dispatch({ type: 'channel-level', channel, gainDb: Number(value) });
  };

  return (
    <div className="flex flex-col gap-3">
      {MIX_CHANNELS.map((channel) => (
        <label key={channel} className={`${INLINE_LABEL_CLASS} justify-between`}>
          <span className="w-20">{t(CHANNEL_LABEL_KEYS[channel])}</span>
          <input
            type="range"
            aria-label={t(CHANNEL_LABEL_KEYS[channel])}
            min={CHANNEL_LEVEL_MIN_DB}
            max={CHANNEL_LEVEL_MAX_DB}
            step={0.5}
            value={levels[channel]}
            onChange={(event) => changeLevel(channel, event.target.value)}
            className="min-w-0 flex-1 accent-[var(--cl-accent)]"
          />
          <input
            key={`${channel}:${String(levels[channel])}`}
            type="number"
            aria-label={`${t(CHANNEL_LABEL_KEYS[channel])} (dB)`}
            min={CHANNEL_LEVEL_MIN_DB}
            max={CHANNEL_LEVEL_MAX_DB}
            step={0.5}
            defaultValue={levels[channel]}
            onBlur={(event) => changeLevel(channel, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                changeLevel(channel, event.currentTarget.value);
              }
            }}
            className={`${FIELD_SMALL_CLASS} font-data w-20`}
          />
        </label>
      ))}
      <p className="m-0 text-xs text-[var(--cl-ink-2)]">{t('volume.hint')}</p>
    </div>
  );
}
