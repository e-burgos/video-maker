import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RenderApiProvider } from '../../api/render-api-context';
import type { RenderApiClient } from '../../api/render-api-client';
import { MontageTab } from './montage-tab';

function renderTab(project: Record<string, unknown>, putProjectPieceType = vi.fn()) {
  const client = {
    getProject: vi.fn().mockResolvedValue({ slug: 'spot', layout: {}, ...project }),
    putProjectPieceType,
    getHealth: vi.fn().mockResolvedValue({ status: 'ok', capabilities: {}, engine: [], binaries: [], jobs: { running: 0, queued: 0 } }),
  } as unknown as RenderApiClient;
  render(
    <RenderApiProvider client={client}>
      <MontageTab
        slug="spot"
        montageJobId={null}
        onMontageCreated={vi.fn()}
        onMontageSucceeded={vi.fn()}
        onMontageRetried={vi.fn()}
      />
    </RenderApiProvider>,
  );
  return putProjectPieceType;
}

describe('MontageTab y tipo de pieza (FIX-e-burgos-140)', () => {
  it('en un video generativo ofrece el tipo de pieza y no el auto-montaje', async () => {
    renderTab({ mode: 'generative', pieceType: 'ad-spot' });

    expect(await screen.findByTestId('piece-type-picker')).toBeTruthy();
    expect(screen.queryByTestId('montage-trigger')).toBeNull();
    expect(screen.getByTestId('piece-type-ad-spot').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('piece-type-explainer').getAttribute('aria-pressed')).toBe('false');
  });

  it('guarda el tipo elegido y lo quita al tocarlo de nuevo', async () => {
    const put = vi
      .fn()
      .mockResolvedValueOnce({ slug: 'spot', pieceType: 'brand-story' })
      .mockResolvedValueOnce({ slug: 'spot', pieceType: null });
    renderTab({ mode: 'generative', pieceType: null }, put);

    fireEvent.click(await screen.findByTestId('piece-type-brand-story'));
    await waitFor(() =>
      expect(screen.getByTestId('piece-type-brand-story').getAttribute('aria-pressed')).toBe('true'),
    );
    expect(put).toHaveBeenLastCalledWith('spot', 'brand-story');

    fireEvent.click(screen.getByTestId('piece-type-brand-story'));
    await waitFor(() =>
      expect(screen.getByTestId('piece-type-brand-story').getAttribute('aria-pressed')).toBe('false'),
    );
    expect(put).toHaveBeenLastCalledWith('spot', null);
  });

  it('en un video de material crudo sigue ofreciendo el auto-montaje', async () => {
    renderTab({ mode: 'footage' });

    expect(await screen.findByTestId('montage-trigger')).toBeTruthy();
    expect(screen.queryByTestId('piece-type-picker')).toBeNull();
  });
});
