import { Select } from '@e-burgos/tucu-ui';
import type { OutputPreset } from '@video-maker/timeline-core';

import { OUTPUT_PRESETS, OUTPUT_PRESET_DETAILS } from '../api/output-presets';
import type { TimelineEditAction } from '../api/timeline-edit/timeline-edit-state';
import { useT } from '../i18n/language-context';
import { INLINE_LABEL_CLASS } from './ui/cl-controls';

export { OUTPUT_PRESETS };

export type OutputPresetSelectorProps = {
  preset: OutputPreset;
  dispatch: (action: TimelineEditAction) => void;
};

export function OutputPresetSelector({ preset, dispatch }: OutputPresetSelectorProps) {
  const t = useT();

  return (
    <label className={`${INLINE_LABEL_CLASS} flex-col items-stretch gap-1`}>
      {t('outputPreset.label')}
      <Select
        aria-label={t('outputPreset.label')}
        value={preset}
        onSelect={(value) => dispatch({ type: 'output-preset', preset: value as OutputPreset })}
        options={OUTPUT_PRESET_DETAILS.map((detail) => ({
          value: detail.name,
          name: `${t(detail.labelKey)} · ${detail.name}`,
        }))}
      />
    </label>
  );
}
