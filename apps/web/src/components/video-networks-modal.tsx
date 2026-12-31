import { useState } from 'react';

import { useRenderApi } from '../api/render-api-context';
import { RenderApiError, serviceUnreachable } from '../api/render-api-error';
import { SOCIAL_NETWORKS } from '../api/social-types';
import type { SocialNetwork } from '../api/social-types';
import { useT } from '../i18n/language-context';
import { ErrorNotice } from './error-notice';
import { Modal } from './modal';
import { NETWORK_LABEL_KEY } from './social/network-label';
import { CHECK_LABEL_CLASS, CHECKBOX_CLASS, PRIMARY_BUTTON_SMALL_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from './ui/cl-controls';

export type VideoNetworksModalProps = {
  slug: string;
  networks: readonly SocialNetwork[];
  onClose: () => void;
  onSaved: () => void;
};

export function toggleNetwork(networks: readonly SocialNetwork[], network: SocialNetwork, checked: boolean): SocialNetwork[] {
  const next = new Set(networks);
  if (checked) {
    next.add(network);
  } else {
    next.delete(network);
  }
  return SOCIAL_NETWORKS.filter((candidate) => next.has(candidate));
}

export function VideoNetworksModal({ slug, networks, onClose, onSaved }: VideoNetworksModalProps) {
  const client = useRenderApi();
  const t = useT();
  const [selected, setSelected] = useState<SocialNetwork[]>([...networks]);
  const [error, setError] = useState<RenderApiError | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(): Promise<void> {
    setPending(true);
    setError(null);
    try {
      await client.putProjectNetworks(slug, selected);
      onSaved();
    } catch (cause) {
      setError(cause instanceof RenderApiError ? cause : serviceUnreachable(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      testId="video-networks-modal"
      title={t('videoNetworks.title', { slug })}
      onClose={onClose}
      footer={
        <>
          <button type="button" data-testid="video-networks-cancel" disabled={pending} onClick={onClose} className={SECONDARY_BUTTON_SMALL_CLASS}>
            {t('videoMenu.cancel')}
          </button>
          <button
            type="button"
            data-testid="video-networks-submit"
            disabled={pending}
            onClick={() => {
              void submit();
            }}
            className={PRIMARY_BUTTON_SMALL_CLASS}
          >
            {pending ? t('videoMenu.saving') : t('videoNetworks.submit')}
          </button>
        </>
      }
    >
      <p className="text-xs text-[var(--cl-ink-3)]">{t('videoNetworks.hint')}</p>
      <div className="grid grid-cols-2 gap-2">
        {SOCIAL_NETWORKS.map((network) => (
          <label key={network} className={CHECK_LABEL_CLASS}>
            <input
              type="checkbox"
              data-testid={`video-networks-${network}`}
              className={CHECKBOX_CLASS}
              checked={selected.includes(network)}
              onChange={(event) => setSelected((current) => toggleNetwork(current, network, event.target.checked))}
            />
            {t(NETWORK_LABEL_KEY[network])}
          </label>
        ))}
      </div>
      {error !== null && <ErrorNotice error={error} />}
    </Modal>
  );
}
