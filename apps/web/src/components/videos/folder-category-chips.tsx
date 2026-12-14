import { useState } from 'react';

import type { VideoCategory, VideoFolder } from '../../api/render-api-types';
import { useT } from '../../i18n/language-context';
import { DeleteCategoryModal } from '../delete-category-modal';

export type FolderCategoryChipsProps = {
  folder: VideoFolder;
  totalVideos: number;
  countByCategory: Readonly<Record<string, number>>;
  selected: string | null;
  onSelect: (categoryId: string | null) => void;
  onChanged: () => void;
};

const CHIP_BASE = 'focus-cl inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold';
const CHIP_IDLE = 'glass-thin text-[var(--cl-ink-2)] hover:text-[var(--cl-ink)]';
const CHIP_SELECTED = 'border border-transparent bg-[var(--cl-ink)] text-[var(--cl-canvas)]';

function chipClass(selected: boolean): string {
  return `${CHIP_BASE} ${selected ? CHIP_SELECTED : CHIP_IDLE}`;
}

export function FolderCategoryChips({
  folder,
  totalVideos,
  countByCategory,
  selected,
  onSelect,
  onChanged,
}: FolderCategoryChipsProps) {
  const t = useT();
  const [categoryToDelete, setCategoryToDelete] = useState<VideoCategory | null>(null);

  if (folder.categories.length === 0) {
    return null;
  }

  return (
    <>
      <ul aria-label={t('folderPage.categoriesLabel')} data-testid="folder-categories" className="flex flex-wrap items-center gap-2">
        <li>
          <button
            type="button"
            data-testid="category-chip"
            data-chip="all"
            aria-pressed={selected === null}
            onClick={() => onSelect(null)}
            className={chipClass(selected === null)}
          >
            <span>{t('projects.filter.all')}</span>
            <span className="font-data text-[11px] opacity-80">{totalVideos}</span>
          </button>
        </li>
        {folder.categories.map((category) => (
          <li key={category.id} className="flex items-center gap-1">
            <button
              type="button"
              data-testid="category-chip"
              data-chip={category.id}
              aria-pressed={selected === category.id}
              onClick={() => onSelect(selected === category.id ? null : category.id)}
              className={chipClass(selected === category.id)}
            >
              <span className="truncate">{category.name}</span>
              <span className="font-data text-[11px] opacity-80">{countByCategory[category.id] ?? 0}</span>
            </button>
            <button
              type="button"
              data-testid="folder-category-delete"
              aria-label={t('folder.deleteCategoryAria', { name: category.name })}
              onClick={() => setCategoryToDelete(category)}
              className="focus-cl rounded text-[13px] leading-none text-[var(--cl-ink-3)] hover:text-[var(--tucu-state-red-ink)]"
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {categoryToDelete !== null && (
        <DeleteCategoryModal
          folderId={folder.id}
          folderName={folder.name}
          category={categoryToDelete}
          videoCount={countByCategory[categoryToDelete.id] ?? 0}
          onClose={() => setCategoryToDelete(null)}
          onDeleted={() => {
            setCategoryToDelete(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}
