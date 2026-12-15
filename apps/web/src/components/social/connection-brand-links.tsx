import type { BrandSummary } from '../../api/brand-types';
import { SOCIAL_NETWORKS } from '../../api/social-types';
import type { SocialConnection, SocialNetwork } from '../../api/social-types';
import { SearchSelect } from '../ui/search-select';
import { useT } from '../../i18n/language-context';
import { PANEL_CLASS, PANEL_HEADING_CLASS } from '../ui/cl-controls';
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
  whatsapp: 'planner.network.whatsapp',
  'google-business': 'planner.network.google-business',
  youtube: 'planner.network.youtube',
} as const;

function linkedConnection(connections: readonly SocialConnection[], brand: string, network: SocialNetwork): string {
  return connections.find((connection) => connection.network === network && connection.brands.includes(brand))?.id ?? '';
}

const NO_CONNECTION = '__none__';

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
            <div key={network} className="flex items-center gap-1.5 text-xs text-[var(--cl-ink-2)]">
              <span>{t(NETWORK_LABEL[network])}</span>
              <div className="w-48">
                <SearchSelect
                  testId={`connection-link-${brand.id}-${network}`}
                  ariaLabel={`${brand.name}: ${t('connections.links.select', { network: t(NETWORK_LABEL[network]) })}`}
                  options={[
                    { value: NO_CONNECTION, name: t('connections.links.none') },
                    ...connections
                      .filter((connection) => connection.network === network)
                      .map((connection) => ({ value: connection.id, name: connection.label })),
                  ]}
                  value={linkedConnection(connections, brand.id, network) || NO_CONNECTION}
                  onChange={(value) => {
                    if (!busy) {
                      onLink(brand.id, network, value === NO_CONNECTION ? null : value);
                    }
                  }}
                  placeholder={t('connections.links.none')}
                  noMatchesMessage={t('search.noMatches')}
                />
              </div>
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
