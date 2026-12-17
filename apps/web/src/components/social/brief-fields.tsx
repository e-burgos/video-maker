import type { ReactNode } from 'react';

import { BRIEF_NETWORKS, toggleBriefNetwork } from '../../api/social-brief-draft';
import type { BriefDraft } from '../../api/social-brief-draft';
import type { BrandSummary } from '../../api/brand-types';
import { SOCIAL_BRIEF_FORMATS, SOCIAL_BRIEF_STAGES } from '../../api/social-types';
import type { SocialBriefFormat, SocialBriefStage } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { Select } from '../ui/select';
import { CHECKBOX_CLASS, CHECK_LABEL_CLASS, FIELD_CLASS, FIELD_LABEL_CLASS, HINT_TEXT_CLASS, TEXTAREA_CLASS } from '../ui/cl-controls';
import { BRIEF_FORMAT_KEY, BRIEF_STATUS_KEY } from './brief-labels';
import { NETWORK_LABEL_KEY } from './network-label';

export type BriefFieldsProps = {
  draft: BriefDraft;
  onChange: (changes: Partial<BriefDraft>) => void;
};

export function FieldLabel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className={FIELD_LABEL_CLASS}>{label}</span>
      {children}
    </label>
  );
}

function TextField({ label, testId, value, onChange }: { label: string; testId: string; value: string; onChange: (value: string) => void }) {
  return (
    <FieldLabel label={label}>
      <input type="text" data-testid={testId} value={value} onChange={(event) => onChange(event.target.value)} className={FIELD_CLASS} />
    </FieldLabel>
  );
}

function TextAreaField({ label, testId, value, onChange, rows = 3 }: { label: string; testId: string; value: string; onChange: (value: string) => void; rows?: number }) {
  return (
    <FieldLabel label={label}>
      <textarea data-testid={testId} rows={rows} value={value} onChange={(event) => onChange(event.target.value)} className={TEXTAREA_CLASS} />
    </FieldLabel>
  );
}

function NetworkChecks({ draft, onChange }: BriefFieldsProps) {
  const t = useT();

  return (
    <div className="flex flex-col gap-1">
      <span className={FIELD_LABEL_CLASS}>{t('brief.field.networks')}</span>
      <div className="flex flex-wrap gap-4">
        {BRIEF_NETWORKS.map((network) => (
          <label key={network} className={CHECK_LABEL_CLASS}>
            <input
              type="checkbox"
              data-testid={`brief-network-${network}`}
              className={CHECKBOX_CLASS}
              checked={draft.networks.includes(network)}
              onChange={(event) => onChange({ networks: toggleBriefNetwork(draft.networks, network, event.target.checked) })}
            />
            {t(NETWORK_LABEL_KEY[network])}
          </label>
        ))}
      </div>
      {draft.networks.length === 0 && <p className={HINT_TEXT_CLASS}>{t('brief.networks.required')}</p>}
    </div>
  );
}

export function BriefTab({ draft, brands, onChange }: BriefFieldsProps & { brands: readonly BrandSummary[] }) {
  const t = useT();

  return (
    <div className="flex flex-col gap-3">
      <TextField label={t('brief.field.title')} testId="brief-title" value={draft.title} onChange={(title) => onChange({ title })} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div data-testid="brief-brand">
          <FieldLabel label={t('brief.field.brand')}>
            <Select
              size="sm"
              value={draft.brand}
              onSelect={(brand) => onChange({ brand: String(brand) })}
              options={brands.map((brand) => ({ value: brand.id, name: brand.name }))}
            />
          </FieldLabel>
        </div>
        <div data-testid="brief-format">
          <FieldLabel label={t('brief.field.format')}>
            <Select
              size="sm"
              value={draft.format}
              onSelect={(format) => onChange({ format: format as SocialBriefFormat })}
              options={SOCIAL_BRIEF_FORMATS.map((format) => ({ value: format, name: t(BRIEF_FORMAT_KEY[format]) }))}
            />
          </FieldLabel>
        </div>
        <div data-testid="brief-stage">
          <FieldLabel label={t('brief.field.stage')}>
            <Select
              size="sm"
              value={draft.stage}
              onSelect={(stage) => onChange({ stage: stage as SocialBriefStage })}
              options={SOCIAL_BRIEF_STAGES.map((stage) => ({ value: stage, name: t(BRIEF_STATUS_KEY[stage]) }))}
            />
          </FieldLabel>
        </div>
      </div>
      <NetworkChecks draft={draft} onChange={onChange} />
      <TextField label={t('brief.field.audience')} testId="brief-audience" value={draft.audience} onChange={(audience) => onChange({ audience })} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label={t('brief.field.author')} testId="brief-author" value={draft.author} onChange={(author) => onChange({ author })} />
        <FieldLabel label={t('brief.field.desiredDate')}>
          <input type="date" data-testid="brief-desired-date" value={draft.desiredDate} onChange={(event) => onChange({ desiredDate: event.target.value })} className={FIELD_CLASS} />
        </FieldLabel>
      </div>
    </div>
  );
}

export function ScriptTab({ draft, attachments, onChange }: BriefFieldsProps & { attachments: ReactNode }) {
  const t = useT();

  return (
    <div className="flex flex-col gap-3">
      <TextAreaField label={t('brief.field.pain')} testId="brief-pain" value={draft.pain} onChange={(pain) => onChange({ pain })} />
      <TextField label={t('brief.field.hook')} testId="brief-hook" value={draft.hook} onChange={(hook) => onChange({ hook })} />
      <TextAreaField label={t('brief.field.scenes')} testId="brief-scenes" rows={5} value={draft.scenes} onChange={(scenes) => onChange({ scenes })} />
      <TextField label={t('brief.field.cta')} testId="brief-cta" value={draft.cta} onChange={(cta) => onChange({ cta })} />
      <TextAreaField label={t('brief.field.caption')} testId="brief-caption" rows={4} value={draft.caption} onChange={(caption) => onChange({ caption })} />
      <TextAreaField label={t('brief.field.abTitles')} testId="brief-ab-titles" value={draft.abTitles} onChange={(abTitles) => onChange({ abTitles })} />
      <TextAreaField label={t('brief.field.aiRequest')} testId="brief-ai-request" value={draft.aiRequest} onChange={(aiRequest) => onChange({ aiRequest })} />
      {attachments}
    </div>
  );
}
