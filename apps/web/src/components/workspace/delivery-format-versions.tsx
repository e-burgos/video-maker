import { defaultFormat } from '@video-maker/timeline-core';
import type { OutputPreset } from '@video-maker/timeline-core';
import { useEffect, useRef, useState } from 'react';

import { artifactUrl } from '../../api/artifact-url';
import { outputPresetDetail } from '../../api/output-presets';
import { useRenderApi } from '../../api/render-api-context';
import { REFRAME_MODES } from '../../api/render-api-types';
import type { ReframeMode } from '../../api/render-api-types';
import { useApiAction } from '../../hooks/use-api-action';
import { useRenderJobPoll } from '../../hooks/use-render-job-poll';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';
import { HINT_TEXT_CLASS, LINK_CLASS, PRIMARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { Select } from '../ui/select';

const SOCIAL_PRESETS: readonly OutputPreset[] = [
  'reels-9x16',
  'story-9x16',
  'linkedin-4x5',
  'linkedin-1x1',
  'youtube-16x9',
];

export type SourceSize = { width: number; height: number };

export type DeliveryFormatVersionsProps = {
  slug: string;
  file: string;
  source: SourceSize | null;
  onCreated: () => void;
};

const VERSION_SUFFIX = new RegExp(`-(${SOCIAL_PRESETS.join('|')})\\.mp4$`, 'u');

export function versionPresetOf(file: string): OutputPreset | null {
  const match = VERSION_SUFFIX.exec(file);
  return match === null ? null : (match[1] as OutputPreset);
}

function useElapsedSeconds(active: boolean): number {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) {
      setStartedAt(null);
      return undefined;
    }
    setStartedAt(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [active]);
  return startedAt === null ? 0 : Math.max(0, Math.round((now - startedAt) / 1000));
}

export function presetsForSource(source: SourceSize | null): OutputPreset[] {
  return SOCIAL_PRESETS.filter((preset) => {
    const format = defaultFormat(preset);
    return (
      source === null ||
      format.width * source.height !== format.height * source.width
    );
  });
}

export function DeliveryFormatVersions({
  slug,
  file,
  source,
  onCreated,
}: DeliveryFormatVersionsProps) {
  const t = useT();
  const client = useRenderApi();
  const presets = presetsForSource(source);
  const [chosen, setChosen] = useState<OutputPreset | null>(null);
  const [mode, setMode] = useState<ReframeMode>('fit-blur');
  const [jobId, setJobId] = useState<string | null>(null);
  const start = useApiAction((preset: OutputPreset) =>
    client.createReframeJob(slug, { file, preset, mode }),
  );
  const poll = useRenderJobPoll(jobId, (id) => client.getRenderJob(id));
  const preset =
    chosen !== null && presets.includes(chosen) ? chosen : (presets[0] ?? null);
  const state = poll.job?.state ?? null;
  const working =
    start.status === 'pending' || state === 'queued' || state === 'running';
  const elapsed = useElapsedSeconds(working);
  const made = poll.job?.kind === 'reframe' ? (poll.job.report ?? null) : null;

  const notified = useRef<string | null>(null);
  const onCreatedRef = useRef(onCreated);
  onCreatedRef.current = onCreated;

  useEffect(() => {
    if (state === 'succeeded' && jobId !== null && notified.current !== jobId) {
      notified.current = jobId;
      onCreatedRef.current();
    }
  }, [state, jobId]);

  async function submit() {
    if (preset === null) {
      return;
    }
    const job = await start.run(preset);
    if (job !== null) {
      setJobId(job.id);
    }
  }

  if (presets.length === 0) {
    return null;
  }

  return (
    <div
      data-testid="delivery-format-versions"
      className="flex flex-col gap-2 border-t border-[var(--tucu-glass-sub-line)] pt-2"
    >
      <p className="m-0 text-xs font-semibold text-[var(--cl-ink)]">
        {t('workspace.versions.heading')}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[11rem] flex-1">
          <Select
            label={t('workspace.versions.format')}
            data-testid="delivery-version-format"
            size="sm"
            options={presets.map((candidate) => ({
              value: candidate,
              name: t(outputPresetDetail(candidate).labelKey),
            }))}
            value={preset ?? undefined}
            onSelect={(value: string) => setChosen(value as OutputPreset)}
          />
        </div>
        <div className="min-w-[11rem] flex-1">
          <Select
            label={t('workspace.versions.mode')}
            data-testid="delivery-version-mode"
            size="sm"
            options={REFRAME_MODES.map((candidate) => ({
              value: candidate,
              name: t(`workspace.versions.mode.${candidate}` as TranslationKey),
            }))}
            value={mode}
            onSelect={(value: string) =>
              setMode(value === 'crop' ? 'crop' : 'fit-blur')
            }
          />
        </div>
        <button
          type="button"
          data-testid="delivery-version-submit"
          disabled={working || preset === null}
          onClick={() => void submit()}
          className={PRIMARY_BUTTON_SMALL_CLASS}
        >
          {working
            ? t('workspace.versions.working', { seconds: elapsed })
            : t('workspace.versions.submit')}
        </button>
      </div>
      {state === 'succeeded' && made !== null && (
        <p data-testid="delivery-version-done" className={HINT_TEXT_CLASS}>
          {t('workspace.versions.done', { format: t(outputPresetDetail(made.preset).labelKey) })}{' '}
          <a href={artifactUrl(slug, made.path)} className={LINK_CLASS} data-testid="delivery-version-download">
            {t('workspace.versions.download')}
          </a>
        </p>
      )}
      {state === 'failed' && poll.job?.error != null && (
        <p data-testid="delivery-version-failed" className={HINT_TEXT_CLASS}>
          {t('workspace.versions.failed')}
        </p>
      )}
      {start.error !== null && <ErrorNotice error={start.error} />}
      <p className={HINT_TEXT_CLASS}>{t('workspace.versions.hint')}</p>
    </div>
  );
}
