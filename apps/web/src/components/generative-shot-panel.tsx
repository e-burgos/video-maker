import { Select } from './ui/select';
import { useCallback, useEffect, useState } from 'react';

import { estimateShotUsd } from '../api/gemini-settings';
import type { GenerativeShotRequest, GenerativeShotResult } from '../api/gemini-settings';
import { useRenderApi } from '../api/render-api-context';
import { useApiAction } from '../hooks/use-api-action';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useLanguage, useT } from '../i18n/language-context';
import { formatProducerCostAmount } from '../api/producer-cost-format';
import { ErrorNotice } from './error-notice';
import { FIELD_LABEL_CLASS, PRIMARY_BUTTON_CLASS, TEXTAREA_CLASS } from './ui/cl-controls';

const SECONDS = [3, 4, 5, 6, 8, 10, 12, 15] as const;
const RESOLUTIONS = ['360p', '720p', '1080p'] as const;
const ASPECTS = ['9:16', '16:9'] as const;

type GenerativeShotPanelProps = {
  slug: string;
  onGenerated: (result: GenerativeShotResult) => void;
  chatRunning?: boolean;
  compact?: boolean;
};

const PANEL_CLASS = 'glass-sub space-y-3 rounded-[14px] p-4';
const COMPACT_PANEL_CLASS = 'glass shrink-0 space-y-2.5 rounded-[20px] p-4';

export function GenerativeShotPanel({ slug, onGenerated, chatRunning = false, compact = false }: GenerativeShotPanelProps) {
  const t = useT();
  const { language } = useLanguage();
  const usd = (value: number) => `US$ ${formatProducerCostAmount(value, language)}`;
  const budgetUsd = (value: number) => `US$ ${new Intl.NumberFormat(language === 'es' ? 'es-AR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`;
  const client = useRenderApi();
  const settings = useAsyncResource(useCallback(async () => client.getGeminiSettings(), [client]), 'gemini-settings:shots');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<GenerativeShotRequest['aspectRatio']>('9:16');
  const [resolution, setResolution] = useState<GenerativeShotRequest['resolution']>('720p');
  const [seconds, setSeconds] = useState(5);
  const [last, setLast] = useState<GenerativeShotResult | null>(null);
  const reloadSettings = settings.reload;
  useEffect(() => {
    if (!chatRunning) {
      reloadSettings();
    }
  }, [chatRunning, reloadSettings]);
  const generate = useApiAction((request: GenerativeShotRequest) => client.createGenerativeShot(slug, request));

  const data = settings.data;
  const model = data?.videoModels.find((option) => option.id === data.videoModel);
  const estimate = estimateShotUsd(model, resolution, seconds);
  const remaining = data === null ? 0 : data.dailyBudgetUsd - data.spentTodayUsd;
  const blockedReason =
    data === null ? null : !data.keyConfigured ? t('generativeShot.needsKey') : estimate === null ? t('generativeShot.noPrice') : estimate > remaining ? t('generativeShot.overBudget', { remaining: usd(Math.max(remaining, 0)) }) : null;
  const pending = generate.status === 'pending';
  const canGenerate = data !== null && estimate !== null && blockedReason === null && prompt.trim().length >= 10 && !pending;

  async function submit() {
    const result = await generate.run({ prompt: prompt.trim(), aspectRatio, resolution, seconds, approvedUsd: estimate ?? 0 });
    if (result !== null) {
      setLast(result);
      settings.reload();
      onGenerated(result);
    }
  }

  return (
    <section
      data-testid="generative-shot-panel"
      data-compact={compact ? 'true' : undefined}
      className={compact ? COMPACT_PANEL_CLASS : PANEL_CLASS}
    >
      <header className="space-y-1">
        <h2 className="text-sm font-semibold text-[var(--cl-ink)]" title={compact ? t('generativeShot.intro') : undefined}>
          {t('generativeShot.title')}
        </h2>
        {!compact && <p className="text-xs text-[var(--cl-ink-3)]">{t('generativeShot.intro')}</p>}
      </header>

      <label className="flex flex-col gap-1">
        {!compact && <span className={FIELD_LABEL_CLASS}>{t('generativeShot.prompt')}</span>}
        <textarea
          data-testid="generative-shot-prompt"
          aria-label={t('generativeShot.prompt')}
          rows={compact ? 2 : 3}
          value={prompt}
          disabled={pending}
          placeholder={t('generativeShot.promptPlaceholder')}
          onChange={(event) => setPrompt(event.target.value)}
          className={`${TEXTAREA_CLASS} w-full`}
        />
      </label>

      <div className={compact ? 'grid grid-cols-3 gap-2' : 'grid gap-3 sm:grid-cols-3'}>
        <Select
          data-testid="generative-shot-aspect"
          label={t('generativeShot.aspect')}
          size="sm"
          value={aspectRatio}
          disabled={pending}
          onSelect={(value) => setAspectRatio(value as GenerativeShotRequest['aspectRatio'])}
          options={ASPECTS.map((value) => ({ value, name: t(`generativeShot.aspect.${value === '9:16' ? 'vertical' : 'horizontal'}`) }))}
        />
        <Select
          data-testid="generative-shot-resolution"
          label={t('generativeShot.resolution')}
          size="sm"
          value={resolution}
          disabled={pending}
          onSelect={(value) => setResolution(value as GenerativeShotRequest['resolution'])}
          options={RESOLUTIONS.map((value) => ({ value, name: value }))}
        />
        <Select
          data-testid="generative-shot-seconds"
          label={t('generativeShot.seconds')}
          size="sm"
          value={String(seconds)}
          disabled={pending}
          onSelect={(value) => setSeconds(Number(value))}
          options={SECONDS.map((value) => ({ value: String(value), name: t('generativeShot.secondsValue', { seconds: String(value) }) }))}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" data-testid="generative-shot-generate" disabled={!canGenerate} onClick={() => void submit()} className={PRIMARY_BUTTON_CLASS}>
          {pending ? t('generativeShot.generating') : estimate === null ? t('generativeShot.generateNoPrice') : t('generativeShot.generate', { cost: usd(estimate) })}
        </button>
        {data !== null && (
          <p data-testid="generative-shot-budget" className="text-xs text-[var(--cl-ink-3)]">
            {t('generativeShot.budget', { spent: usd(data.spentTodayUsd), budget: budgetUsd(data.dailyBudgetUsd) })}
          </p>
        )}
      </div>

      {blockedReason !== null && (
        <p data-testid="generative-shot-blocked" className="text-xs text-[var(--tucu-state-orange-ink)]">
          {blockedReason}
        </p>
      )}
      {last !== null && (
        <p data-testid="generative-shot-result" className="text-xs text-[var(--cl-ink-2)]">
          {t('generativeShot.saved', { file: last.file, cost: usd(last.costUsd) })}
        </p>
      )}
      {!compact && <p className="text-xs text-[var(--cl-ink-3)]">{t('generativeShot.flowHint')}</p>}
      {generate.error !== null && <ErrorNotice error={generate.error} />}
    </section>
  );
}
