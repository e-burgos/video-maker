import { useCallback, useId, useState } from 'react';

import { usesStoryboardPipeline } from '../api/project-mode';
import { slugifyFileName, uniqueProjectSlug } from '../api/project-slug';
import { useRenderApi } from '../api/render-api-context';
import type { ProjectMode } from '../api/render-api-types';
import { RenderApiError, serviceUnreachable } from '../api/render-api-error';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useT } from '../i18n/language-context';
import { BrandPicker } from './brand-picker';
import { FIELD_CLASS, FIELD_LABEL_CLASS, PRIMARY_BUTTON_CLASS, RADIO_CLASS, SECONDARY_BUTTON_CLASS } from './ui/cl-controls';
import { ErrorNotice } from './error-notice';

const MODE_OPTIONS = [
  {
    value: 'motion',
    titleKey: 'createProject.mode.motion',
    hintKey: 'createProject.mode.motionHint',
  },
  {
    value: '3d',
    titleKey: 'createProject.mode.3d',
    hintKey: 'createProject.mode.3dHint',
  },
  {
    value: 'footage',
    titleKey: 'createProject.mode.footage',
    hintKey: 'createProject.mode.footageHint',
  },
] as const;

const NEW_OPTION = '__new__';

export type CreateProjectFormProps = {
  existingSlugs: readonly string[];
  initialFolderId?: string;
  onCreated: (slug: string) => void;
  onCancel?: () => void;
};

export function CreateProjectForm({ existingSlugs, initialFolderId, onCreated, onCancel }: CreateProjectFormProps) {
  const client = useRenderApi();
  const [name, setName] = useState('');
  const [localProblem, setLocalProblem] = useState(false);
  const [serviceError, setServiceError] = useState<RenderApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState<ProjectMode>('footage');
  const [chosenBrand, setChosenBrand] = useState<string | null>(null);
  const [folderChoice, setFolderChoice] = useState(initialFolderId ?? '');
  const [newFolderName, setNewFolderName] = useState('');
  const [categoryChoice, setCategoryChoice] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [placementProblem, setPlacementProblem] = useState(false);
  const t = useT();
  const modeLabelId = useId();
  const brandLabelId = useId();
  const brands = useAsyncResource(
    useCallback(() => client.listBrands(), [client]),
    'create-project-brands',
  );
  const organization = useAsyncResource(
    useCallback(() => client.getOrganization(), [client]),
    'create-project-organization',
  );
  const folders = organization.data?.folders ?? [];
  const knownFolder = folders.find((folder) => folder.id === folderChoice);
  const folderIsNew = folderChoice === NEW_OPTION;
  const categoryOptions = knownFolder?.categories ?? [];
  const categoryIsNew = folderIsNew || categoryChoice === NEW_OPTION;
  const brandList = brands.data ?? [];
  const brand = chosenBrand ?? (usesStoryboardPipeline(mode) ? (brandList[0]?.id ?? null) : null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServiceError(null);

    const trimmed = name.trim();
    const folder = folderIsNew ? newFolderName.trim() : knownFolder === undefined ? '' : knownFolder.id;
    const category = categoryIsNew ? newCategoryName.trim() : categoryChoice;
    const nameMissing = trimmed === '';
    const placementMissing = folder === '' || category === '';
    setLocalProblem(nameMissing);
    setPlacementProblem(placementMissing);
    if (nameMissing || placementMissing) {
      return;
    }

    const slug = uniqueProjectSlug(slugifyFileName(trimmed), existingSlugs);
    setSubmitting(true);
    try {
      const detail = await client.createProject({
        slug,
        title: trimmed,
        mode,
        folder,
        category,
        ...(brand === null ? {} : { brand }),
      });
      setName('');
      onCreated(detail.slug);
    } catch (cause) {
      setServiceError(cause instanceof RenderApiError ? cause : serviceUnreachable(cause));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4 text-[var(--cl-ink)]">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="project-name" className={FIELD_LABEL_CLASS}>
          {t('createProject.label')}
        </label>
        <input
          id="project-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('createProject.placeholder')}
          className={`${FIELD_CLASS} w-64 max-w-full`}
        />
        <button type="submit" className={PRIMARY_BUTTON_CLASS} disabled={submitting}>
          {submitting ? t('createProject.submitting') : t('createProject.submit')}
        </button>
        {onCancel !== undefined && (
          <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onCancel}>
            {t('createProject.cancel')}
          </button>
        )}
      </div>
      <div className="space-y-2">
        <p id={modeLabelId} className={FIELD_LABEL_CLASS}>
          {t('createProject.mode.label')}
        </p>
        <div role="radiogroup" aria-labelledby={modeLabelId} className="grid gap-2 sm:grid-cols-2">
          {MODE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="glass-sub flex cursor-pointer items-start gap-2 rounded-[12px] p-3 text-sm has-[:checked]:border-[var(--cl-action)] has-[:checked]:bg-[color-mix(in_srgb,var(--cl-action)_10%,transparent)]"
            >
              <input
                type="radio"
                name="project-mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
                className={`${RADIO_CLASS} mt-1`}
              />
              <span>
                <span className="block font-medium text-[var(--cl-ink)]">{t(option.titleKey)}</span>
                <span className="block text-xs text-[var(--cl-ink-3)]">{t(option.hintKey)}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <p id={brandLabelId} className={FIELD_LABEL_CLASS}>
          {t('createProject.brand.label')}
        </p>
        <BrandPicker
          brands={brandList}
          value={brand}
          allowNone={!usesStoryboardPipeline(mode)}
          name="project-brand"
          labelledBy={brandLabelId}
          onChange={setChosenBrand}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <label htmlFor="project-folder" className={FIELD_LABEL_CLASS}>
            {t('createProject.folder.label')}
          </label>
          <select
            id="project-folder"
            value={folderChoice}
            onChange={(event) => {
              setFolderChoice(event.target.value);
              setCategoryChoice('');
            }}
            className={`${FIELD_CLASS} w-full`}
          >
            <option value="">{t('createProject.folder.placeholder')}</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
            <option value={NEW_OPTION}>{t('createProject.folder.new')}</option>
          </select>
          {folderIsNew && (
            <input
              aria-label={t('createProject.folder.newPlaceholder')}
              value={newFolderName}
              onChange={(event) => setNewFolderName(event.target.value)}
              placeholder={t('createProject.folder.newPlaceholder')}
              className={`${FIELD_CLASS} w-full`}
            />
          )}
        </div>
        <div className="space-y-2">
          <label htmlFor="project-category" className={FIELD_LABEL_CLASS}>
            {t('createProject.category.label')}
          </label>
          {folderIsNew ? (
            <input
              id="project-category"
              value={newCategoryName}
              onChange={(event) => setNewCategoryName(event.target.value)}
              placeholder={t('createProject.category.newPlaceholder')}
              className={`${FIELD_CLASS} w-full`}
            />
          ) : (
            <>
              <select
                id="project-category"
                value={categoryChoice}
                disabled={knownFolder === undefined}
                onChange={(event) => setCategoryChoice(event.target.value)}
                className={`${FIELD_CLASS} w-full`}
              >
                <option value="">{t('createProject.category.placeholder')}</option>
                {categoryOptions.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
                <option value={NEW_OPTION}>{t('createProject.category.new')}</option>
              </select>
              {categoryIsNew && (
                <input
                  aria-label={t('createProject.category.newPlaceholder')}
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  placeholder={t('createProject.category.newPlaceholder')}
                  className={`${FIELD_CLASS} w-full`}
                />
              )}
            </>
          )}
        </div>
      </div>
      {placementProblem && (
        <p role="alert" className="text-sm text-[var(--tucu-state-orange-ink)]">
          {t('createProject.placementRequired')}
        </p>
      )}
      {localProblem && (
        <p role="alert" className="text-sm text-[var(--tucu-state-orange-ink)]">
          {t('createProject.nameRequired')}
        </p>
      )}
      {serviceError !== null && <ErrorNotice error={serviceError} />}
    </form>
  );
}
