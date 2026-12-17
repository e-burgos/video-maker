import type { ReactNode } from 'react';

import type { BriefDraft } from '../../api/social-brief-draft';
import type { SocialBrief, SocialBriefCast } from '../../api/social-types';
import { SOCIAL_BRIEF_CASTS } from '../../api/social-types';
import { formatDateTimeInBuenosAires } from '../../api/social-view';
import type { Language } from '../../i18n/language';
import { useT } from '../../i18n/language-context';
import { Select } from '../ui/select';
import { FIELD_LABEL_CLASS, HINT_TEXT_CLASS, LINK_CLASS } from '../ui/cl-controls';
import { BriefStatusBadge } from './brief-badges';
import { BRIEF_CAST_KEY } from './brief-labels';
import { FieldLabel } from './brief-fields';

const NO_CAST = '';

function ReadOnlyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className={FIELD_LABEL_CLASS}>{label}</dt>
      <dd className="m-0 text-sm text-[var(--cl-ink)]">{children}</dd>
    </div>
  );
}

function CastSelect({ draft, onChange }: { draft: BriefDraft; onChange: (cast: SocialBriefCast | null) => void }) {
  const t = useT();

  return (
    <div data-testid="brief-cast-select">
      <FieldLabel label={t('brief.field.cast')}>
        <Select
          size="sm"
          value={draft.cast ?? NO_CAST}
          onSelect={(value) => onChange(value === NO_CAST ? null : (value as SocialBriefCast))}
          options={[
            { value: NO_CAST, name: t('brief.cast.none') },
            ...SOCIAL_BRIEF_CASTS.map((cast) => ({ value: cast, name: t(BRIEF_CAST_KEY[cast]) })),
          ]}
        />
      </FieldLabel>
    </div>
  );
}

export function BriefFollowUp({
  brief,
  draft,
  language,
  onCast,
}: {
  brief: SocialBrief | null;
  draft: BriefDraft;
  language: Language;
  onCast: (cast: SocialBriefCast | null) => void;
}) {
  const t = useT();
  const dash = '—';

  return (
    <div className="flex flex-col gap-3">
      <dl className="m-0 flex flex-col gap-2">
        <ReadOnlyRow label={t('brief.field.status')}>{brief === null ? dash : <BriefStatusBadge status={brief.status} />}</ReadOnlyRow>
        <ReadOnlyRow label={t('brief.field.turn')}>{brief?.turn ?? dash}</ReadOnlyRow>
        <ReadOnlyRow label={t('brief.field.scheduledAt')}>
          {brief?.scheduledAt == null ? dash : formatDateTimeInBuenosAires(brief.scheduledAt, language)}
        </ReadOnlyRow>
        <ReadOnlyRow label={t('brief.field.linked')}>{brief?.linkedTitle ?? dash}</ReadOnlyRow>
        <ReadOnlyRow label={t('brief.field.published')}>
          {brief?.publishedUrl == null ? (
            dash
          ) : (
            <a href={brief.publishedUrl} target="_blank" rel="noreferrer" className={LINK_CLASS}>
              {brief.publishedUrl}
            </a>
          )}
        </ReadOnlyRow>
      </dl>
      <p className={HINT_TEXT_CLASS}>{t('brief.followUp.readOnly')}</p>
      <CastSelect draft={draft} onChange={onCast} />
    </div>
  );
}
