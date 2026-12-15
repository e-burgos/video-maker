import { describe, expect, it } from 'vitest';

import {
  canCreateConnection,
  draftWithMethod,
  draftWithNetwork,
  emptyConnectionDraft,
  toNewConnection,
} from './social-connection-form';

describe('connection form model', () => {
  it('starts on the first method of the network and resets the account when the network changes', () => {
    const linkedin = draftWithNetwork({ ...emptyConnectionDraft(), label: 'Page', account: { businessId: '1' } }, 'linkedin');

    expect(linkedin.method).toBe('linkedin-page');
    expect(linkedin.label).toBe('Page');
    expect(linkedin.account).toEqual({});
  });

  it('needs a name to be created', () => {
    expect(canCreateConnection(emptyConnectionDraft())).toBe(false);
    expect(canCreateConnection({ ...emptyConnectionDraft(), label: ' Acme ' })).toBe(true);
  });

  it('sends only the filled account ids of the chosen method', () => {
    const input = toNewConnection({
      network: 'instagram',
      label: ' Acme IG ',
      handle: ' @acme ',
      method: 'business-suite',
      account: { businessId: ' 123 ', assetId: '', pageUrl: 'ignored' },
    });

    expect(input).toEqual({ network: 'instagram', label: 'Acme IG', handle: '@acme', method: 'business-suite', account: { businessId: '123' } });
  });

  it('leaves the handle out when empty and keeps the page url for a linkedin page', () => {
    const input = toNewConnection(
      draftWithMethod({ ...draftWithNetwork(emptyConnectionDraft(), 'linkedin'), label: 'Page' }, 'linkedin-page'),
    );

    expect(input).toEqual({ network: 'linkedin', label: 'Page', method: 'linkedin-page', account: {} });
  });
});
