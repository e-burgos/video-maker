import { useCallback, useState } from 'react';

import { useRenderApi } from '../api/render-api-context';
import type { BrandSummary } from '../api/brand-types';
import { useAsyncResource } from './use-async-resource';
import type { AsyncResource } from './use-async-resource';

export type SocialBrandSelection = {
  resource: AsyncResource<BrandSummary[]>;
  brands: BrandSummary[];
  brand: string | null;
  select: (brand: string) => void;
};

export function useSocialBrand(allowed?: readonly string[]): SocialBrandSelection {
  const client = useRenderApi();
  const load = useCallback(() => client.listBrands(), [client]);
  const resource = useAsyncResource<BrandSummary[]>(load, 'social-brands');
  const [chosen, setChosen] = useState<string | null>(null);
  const loaded = resource.data ?? [];
  const brands = allowed === undefined ? loaded : loaded.filter((entry) => allowed.includes(entry.id));
  const brand = brands.some((entry) => entry.id === chosen) ? chosen : (brands[0]?.id ?? null);
  return { resource, brands, brand, select: setChosen };
}
