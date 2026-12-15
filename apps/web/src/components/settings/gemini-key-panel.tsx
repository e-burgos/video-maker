import { useState } from 'react';
import type { FormEvent } from 'react';

import { useRenderApi } from '../../api/render-api-context';
import { useApiAction } from '../../hooks/use-api-action';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { FIELD_CLASS, FIELD_LABEL_CLASS, LINK_CLASS, ROW_CLASS, SECONDARY_BUTTON_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { SettingsPanel } from './settings-panel';

const GEMINI_KEYS_URL = 'https://aistudio.google.com/apikey';

export type GeminiKeyPanelProps = {
  keyConfigured: boolean;
  keyHint: string | null;
  onChanged: () => void;
};

export function GeminiKeyPanel({ keyConfigured, keyHint, onChanged }: GeminiKeyPanelProps) {
  const client = useRenderApi();
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const save = useApiAction((key: string) => client.putGeminiKey(key));
  const remove = useApiAction(() => client.deleteGeminiKey());

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const key = draft.trim();
    if (key === '') {
      return;
    }
    setDraft('');
    if ((await save.run(key)) !== null) {
      setEditing(false);
      onChanged();
    }
  }

  async function removeKey() {
    if ((await remove.run()) !== null) {
      onChanged();
    }
  }

  return (
    <SettingsPanel testId="gemini-key-panel" heading={t('gemini.key.heading')} description={t('gemini.key.note')}>
      {keyConfigured && !editing ? (
        <div className={`${ROW_CLASS} justify-between`}>
          <span data-testid="gemini-key-loaded" className="font-data text-sm text-[var(--cl-ink)]">
            {t('gemini.key.loaded', { hint: keyHint ?? '' })}
          </span>
          <div className="flex gap-2">
            <button type="button" className={SECONDARY_BUTTON_SMALL_CLASS} onClick={() => setEditing(true)}>
              {t('settings.key.replace')}
            </button>
            <button type="button" className={SECONDARY_BUTTON_SMALL_CLASS} disabled={remove.status === 'pending'} onClick={() => void removeKey()}>
              {t('settings.key.remove')}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} data-testid="gemini-key-form" className="flex flex-col gap-2">
          <label htmlFor="settings-gemini-key" className={FIELD_LABEL_CLASS}>
            {t('gemini.key.inputLabel')}
          </label>
          <input
            id="settings-gemini-key"
            type="password"
            autoComplete="off"
            value={draft}
            placeholder="AIza…"
            onChange={(event) => setDraft(event.target.value)}
            className={`${FIELD_CLASS} font-data w-full`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={save.status === 'pending'} className={SECONDARY_BUTTON_CLASS}>
              {save.status === 'pending' ? t('gemini.key.verifying') : t('settings.key.save')}
            </button>
            <a href={GEMINI_KEYS_URL} target="_blank" rel="noreferrer noopener" className={`${LINK_CLASS} text-xs`}>
              {t('gemini.key.getOne')}
            </a>
          </div>
        </form>
      )}
      {save.error !== null && <ErrorNotice error={save.error} />}
      {remove.error !== null && <ErrorNotice error={remove.error} />}
    </SettingsPanel>
  );
}
