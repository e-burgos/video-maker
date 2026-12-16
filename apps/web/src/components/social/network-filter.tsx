import { SegmentedControl } from '@e-burgos/tucu-ui';

import { presentNetworks } from '../../api/network-filter';
import type { NetworkCounts } from '../../api/network-filter';
import type { SocialNetwork } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { NETWORK_LABEL_KEY } from './network-label';

const ALL_NETWORKS = 'all';

export type NetworkFilterProps = {
  counts: NetworkCounts;
  total: number;
  value: SocialNetwork | null;
  onChange: (network: SocialNetwork | null) => void;
  idBase: string;
};

export function NetworkFilter({ counts, total, value, onChange, idBase }: NetworkFilterProps) {
  const t = useT();
  const networks = presentNetworks(counts);
  if (networks.length === 0) {
    return null;
  }
  const selected = value !== null && networks.includes(value) ? value : ALL_NETWORKS;

  return (
    <div data-testid="network-filter" className="glass-thin max-w-full self-start overflow-x-auto rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        idBase={idBase}
        aria-label={t('networkFilter.aria')}
        options={[
          { value: ALL_NETWORKS, label: `${t('networkFilter.all')} · ${String(total)}`, 'data-testid': 'network-filter-all' },
          ...networks.map((network) => ({
            value: network,
            label: `${t(NETWORK_LABEL_KEY[network])} · ${String(counts[network] ?? 0)}`,
            'data-testid': `network-filter-${network}`,
          })),
        ]}
        value={selected}
        onChange={(next) => onChange(networks.find((network) => network === next) ?? null)}
      />
    </div>
  );
}
