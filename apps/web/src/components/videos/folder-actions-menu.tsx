import { useState } from 'react';

import { useRenderApi } from '../../api/render-api-context';
import { RenderApiError, serviceUnreachable } from '../../api/render-api-error';
import type { VideoFolder } from '../../api/render-api-types';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import {
  DANGER_BUTTON_SMALL_CLASS,
  FIELD_SMALL_CLASS,
  PRIMARY_BUTTON_SMALL_CLASS,
  SECONDARY_BUTTON_SMALL_CLASS,
} from '../ui/cl-controls';
import { OverflowMenu } from '../ui/overflow-menu';

type OpenModal = 'none' | 'rename' | 'category' | 'delete';

type FolderModalProps = {
  folder: VideoFolder;
  onClose: () => void;
  onDone: () => void;
};

function useFolderAction(onDone: () => void) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<RenderApiError | null>(null);

  async function run(action: () => Promise<unknown>): Promise<void> {
    setPending(true);
    setError(null);
    try {
      await action();
      onDone();
    } catch (cause) {
      setError(cause instanceof RenderApiError ? cause : serviceUnreachable(cause));
    } finally {
      setPending(false);
    }
  }

  return { pending, error, run };
}

function RenameFolderModal({ folder, onClose, onDone }: FolderModalProps) {
  const client = useRenderApi();
  const t = useT();
  const [name, setName] = useState(folder.name);
  const { pending, error, run } = useFolderAction(onDone);
  const trimmed = name.trim();
  const unchanged = trimmed === '' || trimmed === folder.name;

  function submit(): void {
    if (!unchanged) {
      void run(() => client.renameFolder(folder.id, trimmed));
    }
  }

  return (
    <Modal
      testId="folder-rename-modal"
      title={t('folder.renameTitle')}
      onClose={onClose}
      footer={
        <>
          <button type="button" data-testid="folder-rename-cancel" disabled={pending} onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
            {t('folder.renameCancel')}
          </button>
          <button type="submit" form="folder-rename-form" data-testid="folder-rename-submit" disabled={pending || unchanged} className={PRIMARY_BUTTON_SMALL_CLASS}>
            {t('folder.renameSubmit')}
          </button>
        </>
      }
    >
      <form
        id="folder-rename-form"
        data-testid="folder-rename-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          data-testid="folder-rename-name"
          aria-label={t('folder.renameNameLabel')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={`${FIELD_SMALL_CLASS} h-9 w-full text-sm`}
        />
      </form>
      {error !== null && <ErrorNotice error={error} />}
    </Modal>
  );
}

function AddCategoryModal({ folder, onClose, onDone }: FolderModalProps) {
  const client = useRenderApi();
  const t = useT();
  const [name, setName] = useState('');
  const { pending, error, run } = useFolderAction(onDone);

  function submit(): void {
    if (name.trim() !== '') {
      void run(() => client.createCategory(folder.id, name));
    }
  }

  return (
    <Modal
      testId="folder-add-category-modal"
      title={t('folder.addCategoryTitle', { name: folder.name })}
      onClose={onClose}
      footer={
        <>
          <button type="button" data-testid="folder-category-cancel" disabled={pending} onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
            {t('folder.deleteCancel')}
          </button>
          <button type="submit" form="folder-add-category-form" data-testid="folder-category-submit" disabled={pending} className={PRIMARY_BUTTON_SMALL_CLASS}>
            {t('folder.categorySubmit')}
          </button>
        </>
      }
    >
      <form
        id="folder-add-category-form"
        data-testid="folder-add-category-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          data-testid="folder-category-name"
          aria-label={t('folder.categoryNameLabel')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('folder.categoryPlaceholder')}
          className={`${FIELD_SMALL_CLASS} h-9 w-full text-sm`}
        />
      </form>
      {error !== null && <ErrorNotice error={error} />}
    </Modal>
  );
}

function DeleteFolderModal({ folder, onClose, onDone }: FolderModalProps) {
  const client = useRenderApi();
  const t = useT();
  const { pending, error, run } = useFolderAction(onDone);

  return (
    <Modal
      testId="folder-delete-confirm"
      title={t('folder.deleteTitle')}
      onClose={onClose}
      footer={
        <>
          <button type="button" data-testid="folder-delete-cancel" disabled={pending} onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
            {t('folder.deleteCancel')}
          </button>
          <button
            type="button"
            data-testid="folder-delete-accept"
            disabled={pending}
            onClick={() => {
              void run(() => client.deleteFolder(folder.id));
            }}
            className={DANGER_BUTTON_SMALL_CLASS}
          >
            {t('folder.deleteAccept')}
          </button>
        </>
      }
    >
      <p className="text-sm">{t('folder.deleteQuestion', { name: folder.name })}</p>
      {error !== null && <ErrorNotice error={error} />}
    </Modal>
  );
}

export type FolderActionsMenuProps = {
  folder: VideoFolder;
  onChanged: () => void;
  onDeleted?: () => void;
};

export function FolderActionsMenu({ folder, onChanged, onDeleted }: FolderActionsMenuProps) {
  const t = useT();
  const [modal, setModal] = useState<OpenModal>('none');
  const close = () => setModal('none');
  const done = () => {
    setModal('none');
    onChanged();
  };
  const deleted = () => {
    setModal('none');
    (onDeleted ?? onChanged)();
  };

  return (
    <>
      <OverflowMenu
        portal
        triggerLabel={t('folder.menuAria', { name: folder.name })}
        triggerTestId="folder-menu-open"
        menuTestId="folder-menu"
        items={[
          { id: 'rename', label: t('folder.rename'), testId: 'folder-rename-open', onSelect: () => setModal('rename') },
          { id: 'category', label: t('folder.addCategory'), testId: 'folder-add-category-open', onSelect: () => setModal('category') },
          { id: 'delete', label: t('folder.delete'), testId: 'folder-delete', tone: 'danger', onSelect: () => setModal('delete') },
        ]}
      />
      {modal === 'rename' && <RenameFolderModal folder={folder} onClose={close} onDone={done} />}
      {modal === 'category' && <AddCategoryModal folder={folder} onClose={close} onDone={done} />}
      {modal === 'delete' && <DeleteFolderModal folder={folder} onClose={close} onDone={deleted} />}
    </>
  );
}
