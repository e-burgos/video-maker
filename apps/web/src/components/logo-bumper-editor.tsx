import { Select } from '@e-burgos/tucu-ui';
import type { LogoBumper, TimelineBumpers } from '@video-maker/timeline-core';

import {
  AUTO_CHOICE,
  BUMPER_BACKDROPS,
  BUMPER_DURATIONS_MS,
  BUMPER_REVEALS,
  BUMPER_SFX_CHOICES,
  MAX_BUMPER_CAPTION_LENGTH,
  backdropChoiceOf,
  revealChoiceOf,
  sfxChoiceOf,
  styleForBackdropChoice,
  styleForCaption,
  styleForRevealChoice,
  styleForSfxChoice,
  BUMPER_EDGES,
  BUMPER_LOGO_SIZES,
  BUMPER_LOGO_WIDTH_RATIO_BY_SIZE,
  bumperLogoSizeOf,
  isBumperColor,
} from '../api/timeline-edit/logo-bumpers';
import type { BumperEdge, BumperLogoSize, BumperStyle } from '../api/timeline-edit/logo-bumpers';
import type { TimelineEditAction } from '../api/timeline-edit/timeline-edit-state';
import { useT } from '../i18n/language-context';
import type { TranslateFn } from '../i18n/language-context';
import { CHECKBOX_CLASS, CHECK_LABEL_CLASS, FIELD_SMALL_CLASS, INLINE_LABEL_CLASS, WARNING_LIST_CLASS } from './ui/cl-controls';

export type LogoBumperEditorProps = {
  bumpers?: TimelineBumpers;
  logoAvailable: boolean;
  dispatch: (action: TimelineEditAction) => void;
};

type BumperSettingsProps = {
  edge: BumperEdge;
  bumper: LogoBumper;
  rotating: boolean;
  dispatch: (action: TimelineEditAction) => void;
  t: TranslateFn;
};

function durationLabel(durationMs: number, t: TranslateFn): string {
  return t('bumper.durationOption', { seconds: (durationMs / 1000).toFixed(1) });
}

const BUMPER_LABEL_CLASS = `${INLINE_LABEL_CLASS} justify-between`;

function BumperSettings({ edge, bumper, rotating, dispatch, t }: BumperSettingsProps) {
  function restyle(style: BumperStyle) {
    dispatch({ type: 'bumper-style', edge, style });
  }

  return (
    <div
      data-testid={`bumper-settings-${edge}`}
      className="glass-sub flex flex-col gap-2 rounded-[12px] p-2.5"
    >
      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.background')}
        <input
          type="color"
          aria-label={t(`bumper.background.${edge}`)}
          value={bumper.backgroundColor}
          onChange={(event) => restyle({ backgroundColor: event.target.value })}
          className="h-8 w-10 rounded-[8px] border border-[var(--tucu-glass-sub-line)] bg-transparent"
        />
        <input
          type="text"
          aria-label={t(`bumper.backgroundHex.${edge}`)}
          value={bumper.backgroundColor}
          onChange={(event) => {
            const next = event.target.value;
            if (isBumperColor(next)) {
              restyle({ backgroundColor: next });
            }
          }}
          className={`${FIELD_SMALL_CLASS} font-data w-24`}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.duration')}
        <Select
          aria-label={t(`bumper.duration.${edge}`)}
          size="sm"
          value={String(bumper.durationMs)}
          onSelect={(value) => restyle({ durationMs: Number(value) })}
          options={BUMPER_DURATIONS_MS.map((durationMs) => ({
            value: String(durationMs),
            name: durationLabel(durationMs, t),
          }))}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.animation')}
        <Select
          aria-label={t(`bumper.animation.${edge}`)}
          size="sm"
          value={revealChoiceOf(bumper, rotating)}
          onSelect={(value) => restyle(styleForRevealChoice(value))}
          options={[
            ...(rotating ? [{ value: AUTO_CHOICE, name: t('bumper.auto') }] : []),
            ...BUMPER_REVEALS.map((reveal) => ({ value: reveal, name: t(`bumper.animation.${reveal}`) })),
          ]}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.backdrop')}
        <Select
          aria-label={t(`bumper.backdrop.${edge}`)}
          size="sm"
          value={backdropChoiceOf(bumper, rotating)}
          onSelect={(value) => restyle(styleForBackdropChoice(value))}
          options={[
            ...(rotating ? [{ value: AUTO_CHOICE, name: t('bumper.auto') }] : []),
            ...BUMPER_BACKDROPS.map((backdrop) => ({ value: backdrop, name: t(`bumper.backdrop.${backdrop}`) })),
          ]}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.sfx')}
        <Select
          aria-label={t(`bumper.sfx.${edge}`)}
          size="sm"
          value={sfxChoiceOf(bumper, rotating)}
          onSelect={(value) => restyle(styleForSfxChoice(value))}
          options={[
            ...(rotating ? [{ value: AUTO_CHOICE, name: t('bumper.auto') }] : []),
            ...BUMPER_SFX_CHOICES.map((choice) => ({ value: choice, name: t(`bumper.sfx.${choice}`) })),
          ]}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.caption')}
        <input
          type="text"
          aria-label={t(`bumper.caption.${edge}`)}
          value={bumper.caption ?? ''}
          maxLength={MAX_BUMPER_CAPTION_LENGTH}
          placeholder={t('bumper.captionPlaceholder')}
          onChange={(event) => restyle(styleForCaption(event.target.value))}
          className={`${FIELD_SMALL_CLASS} w-40`}
        />
      </label>

      <label className={BUMPER_LABEL_CLASS}>
        {t('bumper.logoSize')}
        <Select
          aria-label={t(`bumper.logoSize.${edge}`)}
          size="sm"
          value={bumperLogoSizeOf(bumper.logoWidthRatio)}
          onSelect={(value) =>
            restyle({ logoWidthRatio: BUMPER_LOGO_WIDTH_RATIO_BY_SIZE[value as BumperLogoSize] })
          }
          options={BUMPER_LOGO_SIZES.map((size) => ({ value: size, name: t(`bumper.logoSize.${size}`) }))}
        />
      </label>
    </div>
  );
}

export function LogoBumperEditor({ bumpers, logoAvailable, dispatch }: LogoBumperEditorProps) {
  const t = useT();

  return (
    <div data-testid="logo-bumper-editor" className="space-y-3">
      {BUMPER_EDGES.map((edge) => {
        const bumper = bumpers?.[edge];
        const enabled = bumper?.enabled === true;

        return (
          <div key={edge} className="space-y-2">
            <label
              className={CHECK_LABEL_CLASS}
              title={logoAvailable ? '' : t('bumper.needsLogo')}
            >
              <input
                type="checkbox"
                className={CHECKBOX_CLASS}
                aria-label={t(`bumper.enable.${edge}`)}
                checked={enabled}
                disabled={!logoAvailable}
                onChange={(event) => dispatch({ type: 'bumper-enabled', edge, enabled: event.target.checked })}
              />
              {t(`bumper.enable.${edge}`)}
            </label>

            {enabled && bumper !== undefined && (
              <BumperSettings
                edge={edge}
                bumper={bumper}
                rotating={bumpers?.style?.rotate === true}
                dispatch={dispatch}
                t={t}
              />
            )}
          </div>
        );
      })}

      {!logoAvailable && (
        <p data-testid="bumper-needs-logo" className={WARNING_LIST_CLASS}>
          {t('bumper.needsLogo')}
        </p>
      )}
    </div>
  );
}
