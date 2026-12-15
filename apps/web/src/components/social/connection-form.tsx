import { useState } from 'react';

import {
  ACCOUNT_FIELDS_BY_METHOD,
  METHODS_BY_NETWORK,
  canCreateConnection,
  draftWithMethod,
  draftWithNetwork,
  emptyConnectionDraft,
  toNewConnection,
} from '../../api/social-connection-form';
import type { AccountField, ConnectionDraft } from '../../api/social-connection-form';
import { SOCIAL_NETWORKS } from '../../api/social-types';
import type { NewSocialConnection, SocialConnectionMethod, SocialNetwork } from '../../api/social-types';
import { SearchSelect } from '../ui/search-select';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { FIELD_CLASS, FIELD_LABEL_CLASS, PRIMARY_BUTTON_CLASS } from '../ui/cl-controls';

const NETWORK_LABEL: Readonly<Record<SocialNetwork, TranslationKey>> = {
  instagram: 'planner.network.instagram',
  facebook: 'planner.network.facebook',
  linkedin: 'planner.network.linkedin',
  whatsapp: 'planner.network.whatsapp',
  'google-business': 'planner.network.google-business',
  youtube: 'planner.network.youtube',
};

export const METHOD_LABEL: Readonly<Record<SocialConnectionMethod, TranslationKey>> = {
  'business-suite': 'connections.method.business-suite',
  'linkedin-page': 'connections.method.linkedin-page',
  'linkedin-profile': 'connections.method.linkedin-profile',
  'whatsapp-business': 'connections.method.whatsapp-business',
  'google-business-profile': 'connections.method.google-business-profile',
  'youtube-channel': 'connections.method.youtube-channel',
};

const ACCOUNT_FIELD_LABEL: Readonly<Record<AccountField, TranslationKey>> = {
  businessId: 'connections.form.businessId',
  assetId: 'connections.form.assetId',
  pageUrl: 'connections.form.pageUrl',
  profileUrl: 'connections.form.profileUrl',
  channelUrl: 'connections.form.channelUrl',
};

export type ConnectionFormProps = {
  pending: boolean;
  onCreate: (input: NewSocialConnection) => Promise<boolean>;
};

function TextField({
  label,
  value,
  placeholder,
  testId,
  onChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  testId: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className={FIELD_LABEL_CLASS}>{label}</span>
      <input
        type="text"
        data-testid={testId}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
        className={FIELD_CLASS}
      />
    </label>
  );
}

export function ConnectionForm({ pending, onCreate }: ConnectionFormProps) {
  const t = useT();
  const [draft, setDraft] = useState<ConnectionDraft>(() => emptyConnectionDraft());

  async function submit() {
    if (await onCreate(toNewConnection(draft))) {
      setDraft(emptyConnectionDraft(draft.network));
    }
  }

  return (
    <form
      data-testid="connection-form"
      className="glass flex flex-col gap-3 rounded-[16px] p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 className="m-0 text-sm font-bold text-[var(--cl-ink)]">{t('connections.form.title')}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>{t('connections.form.network')}</span>
          <SearchSelect
            testId="connection-network"
            ariaLabel={t('connections.form.network')}
            options={SOCIAL_NETWORKS.map((network) => ({ value: network, name: t(NETWORK_LABEL[network]) }))}
            value={draft.network}
            onChange={(network) => setDraft(draftWithNetwork(draft, network as SocialNetwork))}
            placeholder={t('connections.form.network')}
            noMatchesMessage={t('search.noMatches')}
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className={FIELD_LABEL_CLASS}>{t('connections.form.method')}</span>
          <SearchSelect
            testId="connection-method"
            ariaLabel={t('connections.form.method')}
            options={METHODS_BY_NETWORK[draft.network].map((method) => ({ value: method, name: t(METHOD_LABEL[method]) }))}
            value={draft.method}
            onChange={(method) => setDraft(draftWithMethod(draft, method as SocialConnectionMethod))}
            placeholder={t('connections.form.method')}
            noMatchesMessage={t('search.noMatches')}
          />
        </div>
        <TextField
          label={t('connections.form.label')}
          value={draft.label}
          placeholder={t('connections.form.labelPlaceholder')}
          testId="connection-label"
          onChange={(label) => setDraft({ ...draft, label })}
        />
        <TextField
          label={t('connections.form.handle')}
          value={draft.handle}
          placeholder={t('connections.form.handlePlaceholder')}
          testId="connection-handle"
          onChange={(handle) => setDraft({ ...draft, handle })}
        />
        {ACCOUNT_FIELDS_BY_METHOD[draft.method].map((field) => (
          <TextField
            key={field}
            label={t(ACCOUNT_FIELD_LABEL[field])}
            value={draft.account[field] ?? ''}
            testId={`connection-${field}`}
            onChange={(value) => setDraft({ ...draft, account: { ...draft.account, [field]: value } })}
          />
        ))}
      </div>
      <button
        type="submit"
        data-testid="connection-submit"
        disabled={pending || !canCreateConnection(draft)}
        className={`${PRIMARY_BUTTON_CLASS} self-start`}
      >
        {t('connections.form.submit')}
      </button>
    </form>
  );
}
