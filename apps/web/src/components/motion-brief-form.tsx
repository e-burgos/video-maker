import { SegmentedControl } from '@e-burgos/tucu-ui';
import { Select } from './ui/select';

import { MUSIC_AUTO, MUSIC_NONE, musicAfterBrandChange } from '../api/motion-brief-form';
import type { BriefDraft } from '../api/motion-brief-form';
import { MOTION_FORMATS } from '../api/motion-types';
import type { MotionBrand } from '../api/motion-types';
import { useT } from '../i18n/language-context';
import { CHECKBOX_CLASS, FIELD_CLASS, FIELD_LABEL_CLASS, TEXTAREA_CLASS } from './ui/cl-controls';

const LABEL_CLASS = `flex min-w-0 flex-col gap-1 ${FIELD_LABEL_CLASS}`;

export type MotionBriefFormProps = {
  draft: BriefDraft;
  brands: readonly MotionBrand[];
  scriptProblem: boolean;
  onChange: (draft: BriefDraft) => void;
};

export function MotionBriefForm({ draft, brands, scriptProblem, onChange }: MotionBriefFormProps) {
  const t = useT();
  const brand = brands.find((candidate) => candidate.id === draft.brand);
  const formats = brand?.formats ?? MOTION_FORMATS;
  const musicTracks = brand?.music ?? [];

  function patch(change: Partial<BriefDraft>): void {
    onChange({ ...draft, ...change });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 min-[1280px]:grid-cols-3">
        <label className={LABEL_CLASS}>
          <span>{t('motion.brief.brand')}</span>
          <Select
            aria-label={t('motion.brief.brand')}
            value={draft.brand}
            onSelect={(value) =>
              patch({
                brand: value,
                music: musicAfterBrandChange(
                  draft.music,
                  brands.find((candidate) => candidate.id === value),
                ),
              })
            }
            options={brands.map((option) => ({
              value: option.id,
              name: option.source === 'user' ? t('motion.brief.brandUser', { name: option.name }) : option.name,
            }))}
          />
        </label>

        <div className="flex min-w-0 flex-col gap-1">
          <p className={`m-0 ${FIELD_LABEL_CLASS}`}>
            {t('motion.brief.format')}
          </p>
          <div className="glass-thin h-10 w-fit rounded-[10px] p-[3px]">
            <SegmentedControl
              size="sm"
              label={t('motion.brief.format')}
              options={formats.map((format) => ({ value: format, label: format, 'data-testid': `motion-format-${format}` }))}
              value={draft.format}
              onChange={(format) => patch({ format })}
            />
          </div>
        </div>

        <label className={LABEL_CLASS}>
          <span>{t('motion.brief.music')}</span>
          <Select
            aria-label={t('motion.brief.music')}
            value={draft.music}
            onSelect={(value) => patch({ music: value })}
            options={[
              ...(musicTracks.length > 0 ? [{ value: MUSIC_AUTO, name: t('motion.brief.music.auto') }] : []),
              ...musicTracks.map((track) => ({
                value: track.id,
                name: t('motion.brief.music.track', { mood: track.mood, bpm: track.bpm }),
              })),
              { value: MUSIC_NONE, name: t('motion.brief.music.none') },
            ]}
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-sm text-[var(--cl-ink)]">
        <input
          type="checkbox"
          className={CHECKBOX_CLASS}
          checked={draft.beatSync}
          onChange={(event) => patch({ beatSync: event.target.checked })}
        />
        {t('motion.brief.beatSync')}
      </label>

      <label className={LABEL_CLASS}>
        <span>{t('motion.brief.title')}</span>
        <input value={draft.title} onChange={(event) => patch({ title: event.target.value })} className={`${FIELD_CLASS} w-full`} />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={LABEL_CLASS}>
          <span>{t('motion.brief.goal')}</span>
          <input value={draft.goal} onChange={(event) => patch({ goal: event.target.value })} className={`${FIELD_CLASS} w-full`} />
        </label>
        <label className={LABEL_CLASS}>
          <span>{t('motion.brief.audience')}</span>
          <input
            value={draft.audience}
            onChange={(event) => patch({ audience: event.target.value })}
            className={`${FIELD_CLASS} w-full`}
          />
        </label>
      </div>

      <label className={LABEL_CLASS}>
        <span>{t('motion.brief.script')}</span>
        <textarea
          value={draft.script}
          onChange={(event) => patch({ script: event.target.value })}
          rows={10}
          aria-invalid={scriptProblem}
          className={`${TEXTAREA_CLASS} w-full`}
        />
      </label>
      {scriptProblem && (
        <p role="alert" className="m-0 text-sm text-[var(--tucu-state-orange-ink)]">
          {t('motion.brief.scriptRequired')}
        </p>
      )}
    </div>
  );
}
