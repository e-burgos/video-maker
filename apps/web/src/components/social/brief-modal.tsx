import { SegmentedControl } from '@e-burgos/tucu-ui';
import { useState } from 'react';

import { draftFromBrief, draftToInput, draftToPatch, emptyBriefDraft, isDraftComplete } from '../../api/social-brief-draft';
import type { BriefDraft } from '../../api/social-brief-draft';
import type { BrandSummary } from '../../api/brand-types';
import { useRenderApi } from '../../api/render-api-context';
import type { SocialBrief } from '../../api/social-types';
import { useApiAction } from '../../hooks/use-api-action';
import type { Language } from '../../i18n/language';
import { useT } from '../../i18n/language-context';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import { DANGER_BUTTON_SMALL_CLASS, PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS } from '../ui/cl-controls';
import { BriefAttachments } from './brief-attachments';
import { BriefTab, ScriptTab } from './brief-fields';
import { BriefFollowUp } from './brief-follow-up';
import { SocialConfirmModal } from './social-confirm-modal';

const BRIEF_TABS = ['brief', 'script', 'followUp'] as const;

type BriefModalTab = (typeof BRIEF_TABS)[number];

export type BriefModalProps = {
  brief: SocialBrief | null;
  brands: readonly BrandSummary[];
  defaultBrand: string;
  language: Language;
  onClose: () => void;
  onChanged: () => void;
};

function isBriefModalTab(value: string): value is BriefModalTab {
  return (BRIEF_TABS as readonly string[]).includes(value);
}

function BriefTabs({ tab, onChange }: { tab: BriefModalTab; onChange: (tab: BriefModalTab) => void }) {
  const t = useT();

  return (
    <div className="glass-thin max-w-full self-start overflow-x-auto rounded-[12px] p-[3px]">
      <SegmentedControl
        size="sm"
        semantics="tabs"
        idBase="brief-tabs"
        aria-label={t('brief.tab.aria')}
        options={BRIEF_TABS.map((value) => ({ value, label: t(`brief.tab.${value}`), 'data-testid': `brief-tab-${value}` }))}
        value={tab}
        onChange={(next) => isBriefModalTab(next) && onChange(next)}
      />
    </div>
  );
}

export function BriefModal({ brief, brands, defaultBrand, language, onClose, onChanged }: BriefModalProps) {
  const t = useT();
  const client = useRenderApi();
  const [tab, setTab] = useState<BriefModalTab>('brief');
  const [draft, setDraft] = useState<BriefDraft>(() => (brief === null ? emptyBriefDraft(defaultBrand) : draftFromBrief(brief)));
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const save = useApiAction((current: BriefDraft) =>
    brief === null ? client.createSocialBrief(draftToInput(current)) : client.updateSocialBrief(brief.id, draftToPatch(current)),
  );
  const remove = useApiAction((id: string) => client.deleteSocialBrief(id));
  const pending = save.status === 'pending' || remove.status === 'pending';
  const change = (changes: Partial<BriefDraft>) => setDraft((current) => ({ ...current, ...changes }));

  async function submit() {
    if ((await save.run(draft)) !== null) {
      onChanged();
      onClose();
    }
  }

  async function confirmDelete() {
    if (brief !== null && (await remove.run(brief.id)) !== null) {
      onChanged();
      onClose();
    }
    setConfirmingDelete(false);
  }

  if (confirmingDelete && brief !== null) {
    return (
      <SocialConfirmModal
        testId="brief-delete-modal"
        title={t('brief.delete.title')}
        body={t('brief.delete.body', { title: brief.title })}
        confirmLabel={t('brief.delete.confirm')}
        pending={pending}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={() => void confirmDelete()}
      />
    );
  }

  return (
    <Modal
      title={brief === null ? t('brief.modal.new') : brief.title}
      testId="brief-modal"
      onClose={onClose}
      wide
      footer={
        <>
          {brief !== null && (
            <button type="button" data-testid="brief-delete" disabled={pending} onClick={() => setConfirmingDelete(true)} className={`${DANGER_BUTTON_SMALL_CLASS} mr-auto`}>
              {t('brief.delete')}
            </button>
          )}
          <button type="button" disabled={pending} onClick={onClose} className={SECONDARY_BUTTON_CLASS}>
            {t('brief.close')}
          </button>
          <button type="button" data-testid="brief-save" disabled={pending || !isDraftComplete(draft)} onClick={() => void submit()} className={PRIMARY_BUTTON_CLASS}>
            {save.status === 'pending' ? t('brief.saving') : brief === null ? t('brief.create') : t('brief.save')}
          </button>
        </>
      }
    >
      <BriefTabs tab={tab} onChange={setTab} />
      {tab === 'brief' && <BriefTab draft={draft} brands={brands} onChange={change} />}
      {tab === 'script' && <ScriptTab draft={draft} onChange={change} attachments={<BriefAttachments attachments={brief?.attachments ?? []} />} />}
      {tab === 'followUp' && <BriefFollowUp brief={brief} draft={draft} language={language} onCast={(cast) => change({ cast })} />}
      {save.error !== null && <ErrorNotice error={save.error} />}
      {remove.error !== null && <ErrorNotice error={remove.error} />}
    </Modal>
  );
}
