import type { BrandSummary } from '../../api/brand-types';
import { SOCIAL_NETWORKS } from '../../api/social-types';
import type { SocialConnection, SocialNetwork } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { FIELD_SMALL_CLASS, PANEL_CLASS, PANEL_HEADING_CLASS } from '../ui/cl-controls';
import { EmptyState } from '../ui/status-states';

export type ConnectionBrandLinksProps = {
  brands: readonly BrandSummary[];
  connections: readonly SocialConnection[];
  busy: boolean;
  onLink: (brand: string, network: SocialNetwork, connectionId: string | null) => void;
};

const NETWORK_LABEL = {
  instagram: 'planner.network.instagram',
  facebook: 'planner.network.facebook',
  linkedin: 'planner.network.linkedin',
} as const;

function linkedConnection(connections: readonly SocialConnection[], brand: string, network: SocialNetwork): string {
  return connections.find((connection) => connection.network === network && connection.brands.includes(brand))?.id ?? '';
}

export function ConnectionBrandLinks({ brands, connections, busy, onLink }: ConnectionBrandLinksProps) {
  const t = useT();

  return (
    <section data-testid="connection-links" className={PANEL_CLASS}>
      <h3 className={PANEL_HEADING_CLASS}>{t('connections.links.title')}</h3>
      {brands.length === 0 && <EmptyState message={t('connections.links.noBrands')} />}
      {brands.map((brand) => (
        <div key={brand.id} data-testid="connection-links-brand" className="flex flex-wrap items-center gap-3">
          <span className="min-w-32 text-sm font-semibold text-[var(--cl-ink)]">{brand.name}</span>
          {SOCIAL_NETWORKS.map((network) => (
            <label key={network} className="flex items-center gap-1.5 text-xs text-[var(--cl-ink-2)]">
              <span>{t(NETWORK_LABEL[network])}</span>
              <select
                data-testid={`connection-link-${brand.id}-${network}`}
                aria-label={`${brand.name}: ${t('connections.links.select', { network: t(NETWORK_LABEL[network]) })}`}
                disabled={busy}
                value={linkedConnection(connections, brand.id, network)}
                onChange={(event) => onLink(brand.id, network, event.target.value === '' ? null : event.target.value)}
                className={FIELD_SMALL_CLASS}
              >
                <option value="">{t('connections.links.none')}</option>
                {connections
                  .filter((connection) => connection.network === network)
                  .map((connection) => (
                    <option key={connection.id} value={connection.id}>
                      {connection.label}
                    </option>
                  ))}
              </select>
            </label>
          ))}
        </div>
      ))}
    </section>
  );
}
