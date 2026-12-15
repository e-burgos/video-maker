import { useState } from 'react';

import type { SocialPiece } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { Modal } from '../modal';
import { FIELD_CLASS, FIELD_LABEL_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../ui/cl-controls';

export type SocialApproveModalProps = {
  piece: SocialPiece;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (confirmation: string) => void;
};

export function SocialApproveModal({ piece, pending, onCancel, onConfirm }: SocialApproveModalProps) {
  const t = useT();
  const [confirmation, setConfirmation] = useState('');
  const trimmed = confirmation.trim();

  return (
    <Modal
      title={t('social.approve.title')}
      testId="social-approve-modal"
      onClose={onCancel}
      footer={
        <>
          <button type="button" disabled={pending} onClick={onCancel} className={SECONDARY_BUTTON_CLASS}>
            {t('social.cancel')}
          </button>
          <button
            type="button"
            data-testid="social-approve-accept"
            disabled={pending || trimmed === ''}
            onClick={() => onConfirm(trimmed)}
            className={PRIMARY_BUTTON_CLASS}
          >
            {t('social.approve.confirm')}
          </button>
        </>
      }
    >
      <p>{t('social.approve.body', { title: piece.title })}</p>
      <label className="flex flex-col gap-1">
        <span className={FIELD_LABEL_CLASS}>{t('social.approve.label')}</span>
        <input
          type="text"
          data-testid="social-approve-input"
          value={confirmation}
          maxLength={500}
          placeholder={t('social.approve.placeholder')}
          onChange={(event) => setConfirmation(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
    </Modal>
  );
}
