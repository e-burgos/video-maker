import { LucideIcons } from '@e-burgos/tucu-ui';
import { useState } from 'react';

import { PIECE_TYPES } from '../../api/piece-type';
import type { PieceType } from '../../api/piece-type';
import { useRenderApi } from '../../api/render-api-context';
import { useApiAction } from '../../hooks/use-api-action';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';

export type PieceTypePickerProps = {
  slug: string;
  initial: PieceType | null;
};

const OPTION_CLASS = 'focus-cl glass-sub flex flex-col items-start gap-1 rounded-[12px] p-3 text-left';
const SELECTED_CLASS =
  'ring-2 ring-[var(--cl-action)] bg-[color-mix(in_srgb,var(--cl-action)_16%,transparent)]';
const IDLE_CLASS = 'hover:border-[var(--cl-ink-3)]';

export function PieceTypePicker({ slug, initial }: PieceTypePickerProps) {
  const t = useT();
  const client = useRenderApi();
  const [current, setCurrent] = useState<PieceType | null>(initial);
  const save = useApiAction((next: PieceType | null) => client.putProjectPieceType(slug, next));

  async function choose(next: PieceType): Promise<void> {
    const value = next === current ? null : next;
    const saved = await save.run(value);
    if (saved !== null) {
      setCurrent(saved.pieceType ?? null);
    }
  }

  return (
    <section data-testid="piece-type-picker" className="glass space-y-3 rounded-[20px] p-4">
      <div className="space-y-1">
        <h2 className="m-0 text-sm font-bold text-[var(--cl-ink)]">{t('pieceType.heading')}</h2>
        <p className="m-0 text-sm text-[var(--cl-ink-2)]">{t('pieceType.description')}</p>
      </div>
      <div role="group" aria-label={t('pieceType.heading')} className="grid gap-2 sm:grid-cols-3">
        {PIECE_TYPES.map((pieceType) => {
          const selected = pieceType === current;
          return (
            <button
              key={pieceType}
              type="button"
              data-testid={`piece-type-${pieceType}`}
              aria-pressed={selected}
              disabled={save.status === 'pending'}
              onClick={() => void choose(pieceType)}
              className={`${OPTION_CLASS} ${selected ? SELECTED_CLASS : IDLE_CLASS}`}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--cl-ink)]">
                {selected && <LucideIcons.CheckCircle2 size={14} aria-hidden="true" className="text-[var(--cl-action-text)]" />}
                {t(`pieceType.${pieceType}.label` as TranslationKey)}
              </span>
              <span className="text-xs text-[var(--cl-ink-2)]">
                {t(`pieceType.${pieceType}.description` as TranslationKey)}
              </span>
            </button>
          );
        })}
      </div>
      <p className="m-0 text-xs text-[var(--cl-ink-3)]">{t('pieceType.hint')}</p>
      {save.error !== null && <ErrorNotice error={save.error} />}
    </section>
  );
}
