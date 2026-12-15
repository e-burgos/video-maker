import { useState } from 'react';

import { useT } from '../../i18n/language-context';
import { Modal } from '../modal';
import { FIELD_CLASS, FIELD_LABEL_CLASS, HINT_TEXT_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../ui/cl-controls';

export type PlannerFieldModalProps = {
  testId: string;
  title: string;
  label: string;
  hint?: string;
  inputType: 'datetime-local' | 'url';
  initialValue: string;
  confirmLabel: string;
  allowEmpty: boolean;
  pending: boolean;
  onCancel: () => void;
  onConfirm: (value: string) => void;
};

export function PlannerFieldModal({
  testId,
  title,
  label,
  hint,
  inputType,
  initialValue,
  confirmLabel,
  allowEmpty,
  pending,
  onCancel,
  onConfirm,
}: PlannerFieldModalProps) {
  const t = useT();
  const [value, setValue] = useState(initialValue);
  const missing = !allowEmpty && value.trim() === '';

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
            disabled={pending || missing}
            onClick={() => onConfirm(value.trim())}
            className={PRIMARY_BUTTON_CLASS}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <label className="flex flex-col gap-1">
        <span className={FIELD_LABEL_CLASS}>{label}</span>
        <input
          type={inputType}
          data-testid={`${testId}-input`}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={FIELD_CLASS}
        />
      </label>
      {hint !== undefined && <p className={HINT_TEXT_CLASS}>{hint}</p>}
    </Modal>
  );
}
