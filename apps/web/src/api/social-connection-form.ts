import type { NewSocialConnection, SocialConnectionMethod, SocialNetwork } from './social-types';

export type ConnectionDraft = {
  network: SocialNetwork;
  label: string;
  handle: string;
  method: SocialConnectionMethod;
  account: Readonly<Record<string, string>>;
};

export type AccountField = 'businessId' | 'assetId' | 'pageUrl' | 'profileUrl' | 'channelUrl';

export const METHODS_BY_NETWORK: Readonly<Record<SocialNetwork, readonly SocialConnectionMethod[]>> = {
  instagram: ['business-suite'],
  facebook: ['business-suite'],
  linkedin: ['linkedin-page', 'linkedin-profile'],
  whatsapp: ['whatsapp-business'],
  'google-business': ['google-business-profile'],
  youtube: ['youtube-channel'],
};

export const ACCOUNT_FIELDS_BY_METHOD: Readonly<Record<SocialConnectionMethod, readonly AccountField[]>> = {
  'business-suite': ['businessId', 'assetId'],
  'linkedin-page': ['pageUrl'],
  'linkedin-profile': ['profileUrl'],
  'whatsapp-business': ['profileUrl'],
  'google-business-profile': ['profileUrl'],
  'youtube-channel': ['channelUrl'],
};

export function emptyConnectionDraft(network: SocialNetwork = 'instagram'): ConnectionDraft {
  return { network, label: '', handle: '', method: (METHODS_BY_NETWORK[network] as readonly SocialConnectionMethod[])[0] as SocialConnectionMethod, account: {} };
}

export function draftWithNetwork(draft: ConnectionDraft, network: SocialNetwork): ConnectionDraft {
  return { ...emptyConnectionDraft(network), label: draft.label, handle: draft.handle };
}

export function draftWithMethod(draft: ConnectionDraft, method: SocialConnectionMethod): ConnectionDraft {
  return { ...draft, method, account: {} };
}

export function canCreateConnection(draft: ConnectionDraft): boolean {
  return draft.label.trim() !== '';
}

export function toNewConnection(draft: ConnectionDraft): NewSocialConnection {
  const account = Object.fromEntries(
    ACCOUNT_FIELDS_BY_METHOD[draft.method]
      .map((field) => [field, (draft.account[field] ?? '').trim()] as const)
      .filter(([, value]) => value !== ''),
  );
  const handle = draft.handle.trim();
  return {
    network: draft.network,
    label: draft.label.trim(),
    ...(handle === '' ? {} : { handle }),
    method: draft.method,
    account,
  };
}
