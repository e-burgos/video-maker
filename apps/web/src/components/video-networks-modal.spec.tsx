import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RenderApiProvider } from '../api/render-api-context';
import type { RenderApiClient } from '../api/render-api-client';
import { toggleNetwork, VideoNetworksModal } from './video-networks-modal';

describe('toggleNetwork', () => {
  it('suma y saca redes respetando el orden de la lista de redes', () => {
    expect(toggleNetwork(['facebook'], 'instagram', true)).toEqual(['instagram', 'facebook']);
    expect(toggleNetwork(['instagram', 'facebook'], 'instagram', false)).toEqual(['facebook']);
  });
});

describe('VideoNetworksModal', () => {
  it('guarda las redes marcadas del video', async () => {
    const putProjectNetworks = vi.fn().mockResolvedValue({ slug: 'reel' });
    const onSaved = vi.fn();
    render(
      <RenderApiProvider client={{ putProjectNetworks } as unknown as RenderApiClient}>
        <VideoNetworksModal slug="reel" networks={['instagram']} onClose={vi.fn()} onSaved={onSaved} />
      </RenderApiProvider>,
    );

    expect((screen.getByTestId('video-networks-instagram') as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByTestId('video-networks-facebook'));
    fireEvent.click(screen.getByTestId('video-networks-submit'));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(putProjectNetworks).toHaveBeenCalledWith('reel', ['instagram', 'facebook']);
  });
});
