import { useCallback } from 'react';

import type { BrandSummary } from '../../api/brand-types';
import { useRenderApi } from '../../api/render-api-context';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { ConnectionsPanel } from '../social/connections-panel';
import { LoadingState } from '../ui/status-states';

export function SocialAccountsSection() {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(() => client.listBrands(), [client]);
  const brands = useAsyncResource<BrandSummary[]>(load, 'settings-social-brands');

  return (
    <div data-testid="settings-social">
      {brands.status === 'loading' && brands.data === null && <LoadingState message={t('social.loading')} />}
      {brands.error !== null && <ErrorNotice error={brands.error} onRetry={brands.reload} />}
      {brands.data !== null && <ConnectionsPanel brands={brands.data} />}
    </div>
  );
}
