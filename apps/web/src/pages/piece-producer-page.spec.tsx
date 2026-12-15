import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { pickSearchOption } from '../api/__fixtures__/search-select';
import { socialBrand } from '../api/__fixtures__/social';
import { RenderApiProvider } from '../api/render-api-context';
import type { RenderApiClient } from '../api/render-api-client';
import { PieceProducerPage } from './piece-producer-page';

function renderPage(path = '/pieces') {
  const client = {
    getOrganization: vi.fn().mockResolvedValue({
      folders: [{ id: 'optica', name: 'Óptica', brands: ['optica'], categories: [] }],
      videos: {},
    }),
    getPieceProducer: vi.fn().mockResolvedValue({
      slug: 'optica',
      messages: [],
      session: null,
      activeTurn: null,
      models: { default: 'opus', allowed: [{ id: 'opus', label: 'Opus', description: '' }] },
    }),
    getHealth: vi.fn().mockResolvedValue({ status: 'ok', capabilities: { producer: true } }),
    listBrands: vi.fn().mockResolvedValue([socialBrand({ id: 'optica', name: 'Óptica' })]),
    listSocialPieces: vi.fn().mockResolvedValue([]),
    listSocialFormats: vi.fn().mockResolvedValue([]),
  };
  render(
    <RenderApiProvider client={client as unknown as RenderApiClient}>
      <MemoryRouter initialEntries={[path]}>
        <PieceProducerPage />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return client;
}

describe('PieceProducerPage', () => {
  it('asks for a project first and opens its chat once picked', async () => {
    const client = renderPage();

    expect(await screen.findByTestId('piece-producer-empty')).toBeTruthy();

    await pickSearchOption('piece-producer-project', /Óptica/u);

    expect(await screen.findByTestId('piece-producer-welcome')).toBeTruthy();
    expect(client.getPieceProducer).toHaveBeenCalledWith('optica');
  });
});
