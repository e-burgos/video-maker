import { useCallback, useMemo } from 'react';

import { useRenderApi } from '../api/render-api-context';
import { loadUpdatedAtBySlug } from '../api/video-latest-source';
import type { UpdatedAtBySlug } from '../api/video-latest-source';
import { useAsyncResource } from './use-async-resource';

const SLUG_SEPARATOR = '|';
const NOTHING_KNOWN: UpdatedAtBySlug = {};

export type UseUpdatedAtBySlugResult = {
  updatedAt: UpdatedAtBySlug;
  reload: () => void;
};

export function useUpdatedAtBySlug(slugs: readonly string[]): UseUpdatedAtBySlugResult {
  const client = useRenderApi();
  const key = [...slugs].sort().join(SLUG_SEPARATOR);
  const stableSlugs = useMemo(() => (key === '' ? [] : key.split(SLUG_SEPARATOR)), [key]);
  const load = useCallback(() => loadUpdatedAtBySlug(client, stableSlugs), [client, stableSlugs]);
  const resource = useAsyncResource<UpdatedAtBySlug>(load, `updated-at:${key}`);

  return { updatedAt: resource.data ?? NOTHING_KNOWN, reload: resource.reload };
}
