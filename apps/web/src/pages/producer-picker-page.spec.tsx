import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { pickSearchOption } from '../api/__fixtures__/search-select';
import { RenderApiProvider } from '../api/render-api-context';
import type { RenderApiClient } from '../api/render-api-client';
import type { ProjectSummary, VideoOrganization } from '../api/render-api-types';
import { ProducerPickerPage } from './producer-picker-page';

function project(slug: string, title: string | null = null): ProjectSummary {
  return { slug, title, layout: { raw: true, catalog: false, timeline: false, edl: false, out: false } };
}

const ORGANIZATION: VideoOrganization = {
  folders: [{ id: 'optica', name: 'Óptica', categories: [] }],
  videos: {
    'reel-fichas': { folderId: 'optica', categoryId: null, archived: false },
    'viejo': { folderId: 'optica', categoryId: null, archived: true },
  },
};

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

function renderPage() {
  const client = {
    listProjects: vi.fn().mockResolvedValue([project('reel-fichas', 'Reel Fichas'), project('viejo', 'Viejo'), project('suelto')]),
    getOrganization: vi.fn().mockResolvedValue(ORGANIZATION),
  };
  render(
    <RenderApiProvider client={client as unknown as RenderApiClient}>
      <MemoryRouter initialEntries={['/producer']}>
        <Routes>
          <Route path="/producer" element={<ProducerPickerPage />} />
          <Route path="/projects/:slug" element={<p data-testid="workspace">workspace</p>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </RenderApiProvider>,
  );
}

describe('ProducerPickerPage', () => {
  it('opens the producer of the video picked in the searcher, leaving archived videos out', async () => {
    renderPage();

    await screen.findByTestId('producer-video-searcher');
    expect(screen.queryByRole('option', { name: /Viejo/u })).toBeNull();
    await pickSearchOption('producer-video-searcher', /Reel Fichas/u);

    expect(screen.getByTestId('location').textContent).toBe('/projects/reel-fichas');
  });
});
