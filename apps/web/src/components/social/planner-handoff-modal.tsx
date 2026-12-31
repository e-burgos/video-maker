import { useCallback } from 'react';

import { useRenderApi } from '../../api/render-api-context';
import type { SocialHandoff } from '../../api/social-types';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import {
  HINT_TEXT_CLASS,
  LINK_CLASS,
  SECONDARY_BUTTON_CLASS,
} from '../ui/cl-controls';
import { LoadingState } from '../ui/status-states';
import type { TranslationKey } from '../../i18n/messages-en';
import { VIDEO_PLACEMENTS } from '../../api/social-types';

export type PlannerHandoffModalProps = {
  itemId: string;
  onClose: () => void;
};

function Field({
  label,
  children,
  testId,
}: {
  label: string;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">
        {label}
      </dt>
      <dd
        data-testid={testId}
        className="m-0 whitespace-pre-wrap break-words text-sm text-[var(--cl-ink)]"
      >
        {children}
      </dd>
    </div>
  );
}

function HandoffDetails({ handoff }: { handoff: SocialHandoff }) {
  const t = useT();
  return (
    <dl className="m-0 flex flex-col gap-2">
      <Field label={t('planner.handoff.open')} testId="planner-handoff-open">
        {handoff.openUrl === null ? (
          '—'
        ) : (
          <a
            href={handoff.openUrl}
            target="_blank"
            rel="noreferrer"
            className={LINK_CLASS}
          >
            {handoff.openUrl}
          </a>
        )}
      </Field>
      <Field
        label={t('planner.handoff.account')}
        testId="planner-handoff-account"
      >
        {handoff.handle ?? '—'}
      </Field>
      <Field label={t('planner.handoff.local')} testId="planner-handoff-local">
        {handoff.scheduledLocal} ({handoff.timeZone})
      </Field>
      <Field label={t('planner.handoff.type')} testId="planner-handoff-type">
        {(VIDEO_PLACEMENTS as readonly string[]).includes(handoff.postType)
          ? t(`planner.placement.${handoff.postType}` as TranslationKey)
          : handoff.postType}
      </Field>
      <Field
        label={t('planner.handoff.caption')}
        testId="planner-handoff-caption"
      >
        {handoff.caption === '' ? '—' : handoff.caption}
      </Field>
      {handoff.firstComment !== null && (
        <Field
          label={t('planner.handoff.firstComment')}
          testId="planner-handoff-first-comment"
        >
          {handoff.firstComment}
        </Field>
      )}
      <Field label={t('planner.handoff.files')} testId="planner-handoff-files">
        {handoff.files.join('\n')}
      </Field>
    </dl>
  );
}

export function PlannerHandoffModal({
  itemId,
  onClose,
}: PlannerHandoffModalProps) {
  const client = useRenderApi();
  const t = useT();
  const load = useCallback(
    () => client.getSocialHandoff(itemId),
    [client, itemId],
  );
  const handoff = useAsyncResource<SocialHandoff>(
    load,
    `social-handoff-${itemId}`,
  );

  return (
    <Modal
      title={t('planner.handoff.title')}
      testId="planner-handoff-modal"
      wide
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className={SECONDARY_BUTTON_CLASS}
        >
          {t('planner.item.close')}
        </button>
      }
    >
      <p className={HINT_TEXT_CLASS}>{t('planner.handoff.explain')}</p>
      {handoff.status === 'loading' && (
        <LoadingState message={t('planner.handoff.loading')} />
      )}
      {handoff.status === 'error' && handoff.error !== null && (
        <ErrorNotice error={handoff.error} />
      )}
      {handoff.data !== null && <HandoffDetails handoff={handoff.data} />}
    </Modal>
  );
}
