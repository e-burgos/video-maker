import { useCallback, useEffect, useState } from 'react';

import type { GeminiSettings, GeminiSettingsPatch } from '../../api/gemini-settings';
import { useRenderApi } from '../../api/render-api-context';
import { useApiAction } from '../../hooks/use-api-action';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { FIELD_CLASS, FIELD_LABEL_CLASS, HINT_TEXT_CLASS, ROW_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { SearchSelect } from '../ui/search-select';
import { LoadingState } from '../ui/status-states';
import { GeminiKeyPanel } from './gemini-key-panel';
import { SettingsPanel } from './settings-panel';

function formatUsd(value: number): string {
  return `US$ ${value.toFixed(2)}`;
}

function SubscriptionPanel({ settings, onSave }: { settings: GeminiSettings; onSave: (patch: GeminiSettingsPatch) => void }) {
  const t = useT();
  const [path, setPath] = useState(settings.agyPath);
  const { subscription } = settings;
  const status = !subscription.installed ? t('gemini.sub.notInstalled') : subscription.signedIn ? t('gemini.sub.signedIn', { version: subscription.version ?? '' }) : t('gemini.sub.signedOut');

  return (
    <SettingsPanel testId="gemini-subscription-panel" heading={t('gemini.sub.heading')} description={t('gemini.sub.note')}>
      <p data-testid="gemini-subscription-status" className="m-0 text-sm text-[var(--cl-ink)]">
        {status}
      </p>
      {subscription.quota.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {subscription.quota.map((row) => (
            <li key={`${row.group}-${row.window}`} className={`${ROW_CLASS} justify-between text-xs`}>
              <span>
                {row.group} · {row.window}
              </span>
              <span className="font-data">{row.remaining}</span>
            </li>
          ))}
        </ul>
      )}
      {!subscription.signedIn && <p className={HINT_TEXT_CLASS}>{t('gemini.sub.loginHint')}</p>}
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>{t('gemini.sub.path')}</span>
          <input value={path} onChange={(event) => setPath(event.target.value)} className={`${FIELD_CLASS} font-data w-full`} />
        </label>
        <button type="button" className={SECONDARY_BUTTON_SMALL_CLASS} disabled={path === settings.agyPath} onClick={() => onSave({ agyPath: path })}>
          {t('settings.key.save')}
        </button>
      </div>
    </SettingsPanel>
  );
}

function EnginesPanel({ settings, onSave }: { settings: GeminiSettings; onSave: (patch: GeminiSettingsPatch) => void }) {
  const t = useT();
  const [budget, setBudget] = useState(String(settings.dailyBudgetUsd));
  const toOptions = (models: GeminiSettings['imageModels']) => models.map((model) => ({ value: model.id, name: model.label, description: model.description }));

  return (
    <SettingsPanel testId="gemini-engines-panel" heading={t('gemini.engines.heading')} description={t('gemini.engines.note')}>
      <SearchSelect
        testId="gemini-image-engine"
        label={t('gemini.engines.imageEngine')}
        ariaLabel={t('gemini.engines.imageEngine')}
        options={[
          { value: 'api', name: t('gemini.engines.api'), description: t('gemini.engines.apiHint') },
          { value: 'subscription', name: t('gemini.engines.subscription'), description: t('gemini.engines.subscriptionHint') },
        ]}
        value={settings.imageEngine}
        onChange={(value) => onSave({ imageEngine: value === 'subscription' ? 'subscription' : 'api' })}
        placeholder={t('gemini.engines.imageEngine')}
        noMatchesMessage={t('search.noMatches')}
      />
      <SearchSelect
        testId="gemini-image-model"
        label={t('gemini.engines.imageModel')}
        ariaLabel={t('gemini.engines.imageModel')}
        options={toOptions(settings.imageModels)}
        value={settings.imageModel}
        onChange={(value) => onSave({ imageModel: value })}
        placeholder={t('gemini.engines.imageModel')}
        noMatchesMessage={t('search.noMatches')}
      />
      <SearchSelect
        testId="gemini-video-model"
        label={t('gemini.engines.videoModel')}
        ariaLabel={t('gemini.engines.videoModel')}
        options={toOptions(settings.videoModels)}
        value={settings.videoModel}
        onChange={(value) => onSave({ videoModel: value })}
        placeholder={t('gemini.engines.videoModel')}
        noMatchesMessage={t('search.noMatches')}
      />
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>{t('gemini.budget.label')}</span>
          <input data-testid="gemini-budget" type="number" min={0} step={0.5} value={budget} onChange={(event) => setBudget(event.target.value)} className={`${FIELD_CLASS} font-data w-32`} />
        </label>
        <button type="button" className={SECONDARY_BUTTON_SMALL_CLASS} disabled={Number(budget) === settings.dailyBudgetUsd || Number.isNaN(Number(budget))} onClick={() => onSave({ dailyBudgetUsd: Number(budget) })}>
          {t('settings.key.save')}
        </button>
        <span data-testid="gemini-spent-today" className={HINT_TEXT_CLASS}>
          {t('gemini.budget.spent', { spent: formatUsd(settings.spentTodayUsd), budget: formatUsd(settings.dailyBudgetUsd) })}
        </span>
      </div>
    </SettingsPanel>
  );
}

export function GeminiSettingsSection() {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(() => client.getGeminiSettings(), [client]);
  const resource = useAsyncResource<GeminiSettings>(load, 'gemini-settings');
  const [settings, setSettings] = useState<GeminiSettings | null>(null);
  const save = useApiAction((patch: GeminiSettingsPatch) => client.putGeminiSettings(patch));

  useEffect(() => {
    if (resource.data !== null) {
      setSettings(resource.data);
    }
  }, [resource.data]);

  async function apply(patch: GeminiSettingsPatch) {
    const next = await save.run(patch);
    if (next !== null) {
      setSettings(next);
    }
  }

  if (settings === null) {
    return resource.error !== null ? <ErrorNotice error={resource.error} onRetry={resource.reload} /> : <LoadingState message={t('gemini.loading')} />;
  }

  return (
    <div data-testid="gemini-settings" className="flex flex-col gap-4">
      <GeminiKeyPanel keyConfigured={settings.keyConfigured} keyHint={settings.keyHint} onChanged={resource.reload} />
      <SubscriptionPanel key={settings.agyPath} settings={settings} onSave={(patch) => void apply(patch)} />
      <EnginesPanel key={settings.dailyBudgetUsd} settings={settings} onSave={(patch) => void apply(patch)} />
      {save.error !== null && <ErrorNotice error={save.error} />}
    </div>
  );
}
