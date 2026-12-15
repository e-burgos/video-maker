import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { pickSearchOption } from '../api/__fixtures__/search-select';
import { socialBrand } from '../api/__fixtures__/social';
import { RenderApiProvider } from '../api/render-api-context';
import type { RenderApiClient } from '../api/render-api-client';
import type { CalendarEntry } from '../api/social-types';
import { AgendaPage } from './agenda-page';

function youtube(id: string, brand: string, title: string): CalendarEntry {
  return { kind: 'youtube', id, brand, slug: id, title, scheduledAt: '2026-12-15T15:00:00.000Z', status: 'published', url: null, file: null };
}

function renderPage() {
  const client = {
    getOrganization: vi.fn().mockResolvedValue({
      folders: [
        { id: 'optica', name: 'Óptica', brands: ['optica'], categories: [] },
        { id: 'ads', name: 'Ads', brands: ['ads'], categories: [] },
      ],
      videos: {},
    }),
    listBrands: vi.fn().mockResolvedValue([socialBrand({ id: 'optica', name: 'Óptica' }), socialBrand({ id: 'ads', name: 'Ads' })]),
    listSocialCalendar: vi.fn().mockResolvedValue([youtube('a', 'optica', 'Optica reel'), youtube('b', 'ads', 'Ads reel')]),
  };
  render(
    <RenderApiProvider client={client as unknown as RenderApiClient}>
      <MemoryRouter initialEntries={['/agenda']}>
        <AgendaPage />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return client;
}

describe('AgendaPage', () => {
  it('shows what every project has planned and narrows it to the project picked in the searcher', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T12:00:00.000Z') });
    const client = renderPage();

    expect(await screen.findByText('Ads reel')).toBeTruthy();
    expect(screen.getByText('Optica reel')).toBeTruthy();
    expect(client.listSocialCalendar).toHaveBeenCalledWith(expect.not.objectContaining({ brand: expect.anything() }));

    await pickSearchOption('agenda-project-searcher', /Óptica/u);

    expect(await screen.findByText('Optica reel')).toBeTruthy();
    expect(screen.queryByText('Ads reel')).toBeNull();
    vi.useRealTimers();
  });
});
