import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useRenderApi } from '../../api/render-api-context';
import type { SocialConnection, SocialPiece } from '../../api/social-types';
import { addDays, formatDateTimeInBuenosAires, fromLocalInputValue, todayKey } from '../../api/social-view';
import { useApiAction } from '../../hooks/use-api-action';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';
import { HINT_TEXT_CLASS, LINK_CLASS, PRIMARY_BUTTON_CLASS, TEXTAREA_CLASS } from '../ui/cl-controls';
import { Select } from '../ui/select';

export type SocialPiecePlannerProps = {
  piece: SocialPiece;
  onScheduled: () => void;
};

const DEFAULT_HOUR = '19:00';

function connectionsFor(piece: SocialPiece, all: readonly SocialConnection[]): SocialConnection[] {
  const ofNetwork = all.filter((connection) => connection.network === piece.format.network);
  const linked = ofNetwork.filter((connection) => connection.brands.includes(piece.brand));
  return [...linked, ...ofNetwork.filter((connection) => !linked.includes(connection))];
}

function connectionName(connection: SocialConnection): string {
  return connection.handle === null ? connection.label : `${connection.label} · ${connection.handle}`;
}

function ScheduledNotice({ piece }: { piece: SocialPiece }) {
  const t = useT();
  const { language } = useLanguage();
  if (piece.schedule === null) {
    return null;
  }
  return (
    <p data-testid="social-piece-scheduled" className="m-0 text-sm text-[var(--cl-ink)]">
      {t('social.plan.already', { when: formatDateTimeInBuenosAires(piece.schedule.scheduledAt, language) })}{' '}
      <Link to="/agenda" className={LINK_CLASS}>
        {t('social.plan.openAgenda')}
      </Link>
    </p>
  );
}

export function SocialPiecePlanner({ piece, onScheduled }: SocialPiecePlannerProps) {
  const t = useT();
  const client = useRenderApi();
  const connections = useAsyncResource(useCallback(async () => client.listSocialConnections(), [client]), 'social-connections:planner');
  const options = useMemo(() => connectionsFor(piece, connections.data?.connections ?? []), [piece, connections.data]);
  const [when, setWhen] = useState(`${addDays(todayKey(), 1)}T${DEFAULT_HOUR}`);
  const [chosen, setChosen] = useState<string | null>(null);
  const connectionId = chosen ?? options[0]?.id ?? null;
  const schedule = useApiAction((scheduledAt: string, connection: string) =>
    client.createSocialScheduleItem({ pieceId: piece.id, scheduledAt, connectionId: connection }),
  );

  async function submit() {
    if (connectionId === null || when === '') {
      return;
    }
    if ((await schedule.run(fromLocalInputValue(when), connectionId)) !== null) {
      onScheduled();
    }
  }

  if (piece.schedule !== null) {
    return (
      <section className="flex flex-col gap-1">
        <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{t('social.plan.heading')}</h3>
        <ScheduledNotice piece={piece} />
      </section>
    );
  }

  const noConnection = connections.data !== null && options.length === 0;

  return (
    <section data-testid="social-piece-planner" className="glass-sub flex flex-col gap-3 rounded-[14px] p-3">
      <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{t('social.plan.heading')}</h3>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-[var(--cl-ink-2)]">
          {t('social.plan.when')}
          <input
            type="datetime-local"
            data-testid="social-plan-when"
            value={when}
            onChange={(event) => setWhen(event.target.value)}
            className={`${TEXTAREA_CLASS} h-10`}
          />
        </label>
        <div className="min-w-[14rem] flex-1">
          <Select
            label={t('social.plan.account')}
            data-testid="social-plan-account"
            size="sm"
            options={options.map((connection) => ({ value: connection.id, name: connectionName(connection) }))}
            value={connectionId ?? undefined}
            onSelect={(value: string) => setChosen(value)}
            placeholder={connections.data === null ? t('social.plan.loadingAccounts') : t('social.plan.pickAccount')}
            disabled={noConnection}
          />
        </div>
        <button
          type="button"
          data-testid="social-plan-submit"
          disabled={connectionId === null || when === '' || schedule.status === 'pending'}
          onClick={() => void submit()}
          className={PRIMARY_BUTTON_CLASS}
        >
          {schedule.status === 'pending' ? t('social.plan.saving') : t('social.plan.submit')}
        </button>
      </div>
      <p className={HINT_TEXT_CLASS}>{noConnection ? t('social.plan.noAccount', { network: t(`planner.network.${piece.format.network}` as TranslationKey) }) : t('social.plan.hint')}</p>
      {schedule.error !== null && <ErrorNotice error={schedule.error} />}
    </section>
  );
}
