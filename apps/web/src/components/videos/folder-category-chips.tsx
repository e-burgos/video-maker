import { InputSearcher, LucideIcons } from '@e-burgos/tucu-ui';
import type { SelectOption } from '@e-burgos/tucu-ui';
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

const ALL_CATEGORIES = '__all__';

function pickedOption(option: SelectOption | SelectOption[]): SelectOption | undefined {
  return Array.isArray(option) ? option[0] : option;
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

  const videoCount = (count: number) => t('folderPage.videoCount', { count: String(count) });
  const options: SelectOption[] = [
    { name: t('folderPage.allCategories'), value: ALL_CATEGORIES, description: videoCount(totalVideos) },
    ...folder.categories.map((category) => ({
      name: category.name,
      value: category.id,
      description: videoCount(countByCategory[category.id] ?? 0),
    })),
  ];
  const selectedCategory = folder.categories.find((category) => category.id === selected) ?? null;

  const handleSelect = (option: SelectOption | SelectOption[]) => {
    const picked = pickedOption(option);
    if (picked === undefined) {
      return;
    }
    onSelect(picked.value === ALL_CATEGORIES ? null : picked.value);
  };

  return (
    <>
      <div data-testid="folder-categories" className="flex w-full max-w-sm items-end gap-2">
        <div className="min-w-0 flex-1">
          <InputSearcher
            data-testid="category-searcher"
            aria-label={t('folderPage.categoriesLabel')}
            options={options}
            initialValue={selectedCategory?.name ?? ''}
            onOptionSelect={handleSelect}
            placeholder={`${t('folderPage.allCategories')} · ${videoCount(totalVideos)}`}
            noMatchesMessage={t('folderPage.noCategoryMatches')}
            size="sm"
          />
        </div>
        {selectedCategory !== null && (
          <button
            type="button"
            data-testid="folder-category-delete"
            aria-label={t('folder.deleteCategoryAria', { name: selectedCategory.name })}
            title={t('folder.deleteCategoryAria', { name: selectedCategory.name })}
            onClick={() => setCategoryToDelete(selectedCategory)}
            className="focus-cl mb-1.5 rounded p-1 text-[var(--cl-ink-3)] hover:text-[var(--tucu-state-red-ink)]"
          >
            <LucideIcons.Trash2 size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {categoryToDelete !== null && (
        <DeleteCategoryModal
          folderId={folder.id}
          folderName={folder.name}
          category={categoryToDelete}
          videoCount={countByCategory[categoryToDelete.id] ?? 0}
          onClose={() => setCategoryToDelete(null)}
          onDeleted={() => {
            setCategoryToDelete(null);
            onSelect(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}
