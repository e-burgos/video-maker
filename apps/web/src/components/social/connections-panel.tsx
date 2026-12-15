import { useCallback, useState } from 'react';

import type { BrandSummary } from '../../api/brand-types';
import { useRenderApi } from '../../api/render-api-context';
import type { NewSocialConnection, SocialConnection, SocialConnections, SocialNetwork } from '../../api/social-types';
import { useApiAction } from '../../hooks/use-api-action';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { DANGER_BUTTON_SMALL_CLASS, HINT_TEXT_CLASS, LINK_CLASS, PANEL_CLASS } from '../ui/cl-controls';
import { EmptyState, LoadingState } from '../ui/status-states';
import { ConnectionBrandLinks } from './connection-brand-links';
import { ConnectionForm, METHOD_LABEL } from './connection-form';
import { SocialConfirmModal } from './social-confirm-modal';

export type ConnectionsPanelProps = {
  brands: readonly BrandSummary[];
};

function ConnectionRow({
  connection,
  brandNames,
  busy,
  onDelete,
}: {
  connection: SocialConnection;
  brandNames: ReadonlyMap<string, string>;
  busy: boolean;
  onDelete: (connection: SocialConnection) => void;
}) {
  const t = useT();
  const names = connection.brands.map((brand) => brandNames.get(brand) ?? brand);

  return (
    <li data-testid="connection-row" className="glass-sub flex flex-wrap items-center gap-3 rounded-[12px] p-3">
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm font-bold text-[var(--cl-ink)]">
          {connection.label}
          {connection.handle !== null && <span className="font-normal text-[var(--cl-ink-2)]"> · {connection.handle}</span>}
        </p>
        <p className="m-0 text-xs text-[var(--cl-ink-2)]">
          {connection.network} · {t(METHOD_LABEL[connection.method])}
        </p>
        <p data-testid="connection-brands" className="m-0 text-xs text-[var(--cl-ink-3)]">
          {names.length === 0 ? t('connections.noBrands') : t('connections.brands', { brands: names.join(', ') })}
        </p>
      </div>
      {connection.openUrl !== null && (
        <a href={connection.openUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          {t('connections.openUrl')}
        </a>
      )}
      <button
        type="button"
        data-testid="connection-delete"
        disabled={busy}
        onClick={() => onDelete(connection)}
        className={DANGER_BUTTON_SMALL_CLASS}
      >
        {t('connections.delete')}
      </button>
    </li>
  );
}

export function ConnectionsPanel({ brands }: ConnectionsPanelProps) {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(() => client.listSocialConnections(), [client]);
  const connections = useAsyncResource<SocialConnections>(load, 'social-connections');
  const [deleting, setDeleting] = useState<SocialConnection | null>(null);

  const create = useApiAction((input: NewSocialConnection) => client.createSocialConnection(input));
  const link = useApiAction((brand: string, network: SocialNetwork, connectionId: string | null) =>
    client.linkSocialBrandConnection(brand, network, connectionId),
  );
  const remove = useApiAction((id: string) => client.deleteSocialConnection(id));

  const busy = create.status === 'pending' || link.status === 'pending' || remove.status === 'pending';
  const list = connections.data?.connections ?? [];
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const actionError = create.error ?? link.error ?? remove.error;

  async function createConnection(input: NewSocialConnection): Promise<boolean> {
    const created = (await create.run(input)) !== null;
    if (created) {
      connections.reload();
    }
    return created;
  }

  async function linkBrand(brand: string, network: SocialNetwork, connectionId: string | null) {
    if ((await link.run(brand, network, connectionId)) !== null) {
      connections.reload();
    }
  }

  async function confirmDelete() {
    if (deleting === null) {
      return;
    }
    const result = await remove.run(deleting.id);
    setDeleting(null);
    if (result !== null) {
      connections.reload();
    }
  }

  return (
    <section data-testid="connections-panel" className="flex flex-col gap-3">
      <p className={HINT_TEXT_CLASS}>{t('connections.intro')}</p>
      {connections.status === 'loading' && connections.data === null && <LoadingState message={t('connections.loading')} />}
      {connections.status === 'error' && connections.error !== null && (
        <ErrorNotice error={connections.error} onRetry={connections.reload} />
      )}
      {actionError !== null && <ErrorNotice error={actionError} />}

      {connections.data !== null && list.length === 0 && <EmptyState message={t('connections.empty')} />}
      {list.length > 0 && (
        <ul className={`${PANEL_CLASS} m-0 list-none`}>
          {list.map((connection) => (
            <ConnectionRow key={connection.id} connection={connection} brandNames={brandNames} busy={busy} onDelete={setDeleting} />
          ))}
        </ul>
      )}

      <ConnectionForm pending={busy} onCreate={createConnection} />
      <ConnectionBrandLinks brands={brands} connections={list} busy={busy} onLink={(...args) => void linkBrand(...args)} />

      {deleting !== null && (
        <SocialConfirmModal
          testId="connection-delete-modal"
          title={t('connections.delete.title')}
          body={t('connections.delete.body', { label: deleting.label })}
          confirmLabel={t('connections.delete.confirm')}
          pending={remove.status === 'pending'}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </section>
  );
}
