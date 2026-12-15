import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';

import { brandFileUrl } from '../../api/brand-files';
import type { BrandSummary } from '../../api/brand-types';
import { useRenderApi } from '../../api/render-api-context';
import type { VideoFolder } from '../../api/render-api-types';
import { useApiAction } from '../../hooks/use-api-action';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import {
  CHECK_LABEL_CLASS,
  CHECKBOX_CLASS,
  PANEL_CLASS,
  PANEL_HEADING_CLASS,
  PRIMARY_BUTTON_SMALL_CLASS,
  SECONDARY_BUTTON_SMALL_CLASS,
} from '../ui/cl-controls';
import { EmptyState, LoadingState } from '../ui/status-states';

function BrandTile({ brand }: { brand: BrandSummary }) {
  const t = useT();
  return (
    <Link
      to={`/brands/${encodeURIComponent(brand.id)}`}
      data-testid="project-brand"
      data-brand={brand.id}
      aria-label={t('project.brand.openAria', { name: brand.name })}
      className="glass-sub focus-cl flex min-w-[220px] flex-1 items-center gap-3 rounded-[14px] p-3 hover:opacity-90"
    >
      <span className="flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#0b0d14] p-1.5">
        {brand.logo !== null && (
          <img src={brandFileUrl(brand.id, brand.logo)} alt="" className="max-h-full max-w-full object-contain" />
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold text-[var(--cl-ink)]">{brand.name}</span>
        <span className="font-data truncate text-xs text-[var(--cl-ink-3)]">{brand.id}</span>
      </span>
    </Link>
  );
}

function BrandPicker({
  brands,
  linked,
  pending,
  onSave,
  onCancel,
}: {
  brands: BrandSummary[];
  linked: readonly string[];
  pending: boolean;
  onSave: (ids: string[]) => void;
  onCancel: () => void;
}) {
  const t = useT();
  const [chosen, setChosen] = useState<string[]>([...linked]);
  const toggle = (id: string) =>
    setChosen((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));

  return (
    <div data-testid="project-brand-picker" className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {brands.map((brand) => (
          <label key={brand.id} className={CHECK_LABEL_CLASS}>
            <input
              type="checkbox"
              className={CHECKBOX_CLASS}
              checked={chosen.includes(brand.id)}
              onChange={() => toggle(brand.id)}
            />
            {brand.name}
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          data-testid="project-brand-save"
          className={PRIMARY_BUTTON_SMALL_CLASS}
          disabled={pending}
          onClick={() => onSave(chosen)}
        >
          {t('project.brand.save')}
        </button>
        <button type="button" className={SECONDARY_BUTTON_SMALL_CLASS} disabled={pending} onClick={onCancel}>
          {t('project.brand.cancel')}
        </button>
      </div>
    </div>
  );
}

export function ProjectBrandsPanel({ folder, onChanged }: { folder: VideoFolder; onChanged: () => void }) {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(() => client.listBrands(), [client]);
  const brands = useAsyncResource<BrandSummary[]>(load, 'project-brands');
  const save = useApiAction((ids: string[]) => client.setFolderBrands(folder.id, ids));
  const [editing, setEditing] = useState(false);
  const linked = folder.brands ?? [];
  const all = brands.data ?? [];
  const linkedBrands = linked
    .map((id) => all.find((brand) => brand.id === id))
    .filter((brand): brand is BrandSummary => brand !== undefined);

  async function saveBrands(ids: string[]) {
    if ((await save.run(ids)) !== null) {
      setEditing(false);
      onChanged();
    }
  }

  return (
    <section data-testid="project-brands" className={PANEL_CLASS}>
      <div className="flex items-center justify-between gap-2">
        <h3 className={PANEL_HEADING_CLASS}>{t('project.brand.title')}</h3>
        {!editing && (
          <button
            type="button"
            data-testid="project-brand-edit"
            className={SECONDARY_BUTTON_SMALL_CLASS}
            onClick={() => setEditing(true)}
          >
            {t('project.brand.edit')}
          </button>
        )}
      </div>
      <p className="m-0 text-xs text-[var(--cl-ink-2)]">{t('project.brand.hint')}</p>
      {brands.status === 'loading' && brands.data === null && <LoadingState message={t('project.loading')} />}
      {brands.error !== null && <ErrorNotice error={brands.error} onRetry={brands.reload} />}
      {save.error !== null && <ErrorNotice error={save.error} />}

      {editing && brands.data !== null && (
        <BrandPicker
          brands={all}
          linked={linked}
          pending={save.status === 'pending'}
          onSave={(ids) => void saveBrands(ids)}
          onCancel={() => setEditing(false)}
        />
      )}

      {!editing && brands.data !== null && linkedBrands.length === 0 && <EmptyState message={t('project.brand.none')} />}
      {!editing && linkedBrands.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {linkedBrands.map((brand) => (
            <BrandTile key={brand.id} brand={brand} />
          ))}
        </div>
      )}
    </section>
  );
}
