import { useT } from '../../i18n/language-context';
import { Modal } from '../modal';
import { PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../ui/cl-controls';

export type SocialConfirmModalProps = {
  testId: string;
  title: string;
  body: string;
  confirmLabel: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SocialConfirmModal({ testId, title, body, confirmLabel, pending, onCancel, onConfirm }: SocialConfirmModalProps) {
  const t = useT();

  return (
    <Modal
      title={title}
      testId={testId}
      onClose={onCancel}
      footer={
        <>
          <button type="button" disabled={pending} onClick={onCancel} className={SECONDARY_BUTTON_CLASS}>
            {t('social.cancel')}
          </button>
          <button
            type="button"
            data-testid={`${testId}-accept`}
            disabled={pending}
            onClick={onConfirm}
            className={PRIMARY_BUTTON_CLASS}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <p>{body}</p>
    </Modal>
  );
}
