import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { CreateProjectForm } from './create-project-form';
import { RenderApiError } from '../api/render-api-error';
import { RenderApiProvider } from '../api/render-api-context';
import type { RenderApiClient } from '../api/render-api-client';
import { brandSummary } from '../api/__fixtures__/brand';
import type { BrandSummary } from '../api/brand-types';
import type { VideoOrganization } from '../api/render-api-types';

const ORGANIZATION: VideoOrganization = {
  folders: [{ id: 'f1', name: 'Clientes', categories: [{ id: 'c1', name: 'Tutoriales' }] }],
  videos: {},
};
const PLACEMENT = { folder: 'f1', category: 'c1' };

function renderForm(
  createProject: RenderApiClient['createProject'],
  onCreated = vi.fn(),
  existingSlugs: readonly string[] = [],
  onCancel?: () => void,
  brands: BrandSummary[] = [],
) {
  const client = {
    createProject,
    listBrands: vi.fn().mockResolvedValue(brands),
    getOrganization: vi.fn().mockResolvedValue(ORGANIZATION),
  } as unknown as RenderApiClient;
  render(
    <RenderApiProvider client={client}>
      <MemoryRouter>
        <CreateProjectForm existingSlugs={existingSlugs} onCreated={onCreated} onCancel={onCancel} />
      </MemoryRouter>
    </RenderApiProvider>,
  );
  return onCreated;
}

async function chooseExistingPlacement() {
  await screen.findByRole('option', { name: 'Clientes' });
  fireEvent.change(screen.getByLabelText('Folder'), { target: { value: 'f1' } });
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'c1' } });
}

function typeName(value: string) {
  fireEvent.change(screen.getByLabelText('Video name'), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Create video' }));
}

describe('CreateProjectForm', () => {
  it('rejects an empty name without emitting a request', async () => {
    const createProject = vi.fn();
    renderForm(createProject as unknown as RenderApiClient['createProject']);

    fireEvent.click(screen.getByRole('button', { name: 'Create video' }));

    await waitFor(() =>
      expect(screen.getAllByRole('alert').map((alert) => alert.textContent).join(' ')).toContain('Enter a name'),
    );
    expect(createProject).not.toHaveBeenCalled();
  });

  it('derives a kebab-case slug from a human name and creates the video', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'my-next-reel' });
    const onCreated = renderForm(createProject as unknown as RenderApiClient['createProject']);

    await chooseExistingPlacement();
    typeName('My next reel!');

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith('my-next-reel'));
    expect(createProject).toHaveBeenCalledWith({ slug: 'my-next-reel', title: 'My next reel!', mode: 'footage', ...PLACEMENT });
    expect((screen.getByLabelText('Video name') as HTMLInputElement).value).toBe('');
  });

  it('avoids a slug collision with an existing video', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'my-next-reel-2' });
    renderForm(createProject as unknown as RenderApiClient['createProject'], vi.fn(), ['my-next-reel']);

    await chooseExistingPlacement();
    typeName('My next reel');

    await waitFor(() => expect(createProject).toHaveBeenCalledWith({ slug: 'my-next-reel-2', title: 'My next reel', mode: 'footage', ...PLACEMENT }));
  });

  it('shows the service error code and does not report a creation', async () => {
    const createProject = vi
      .fn()
      .mockRejectedValue(new RenderApiError('PROJECT_ALREADY_EXISTS', 'Already there.', 409, null));
    const onCreated = renderForm(createProject as unknown as RenderApiClient['createProject']);

    await chooseExistingPlacement();
    typeName('My reel');

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('PROJECT_ALREADY_EXISTS'),
    );
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('wraps a non typed failure in the transport surface', async () => {
    const createProject = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    renderForm(createProject as unknown as RenderApiClient['createProject']);

    await chooseExistingPlacement();
    typeName('My reel');

    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('SERVICE_UNREACHABLE'),
    );
  });

  it('offers a cancel button only when the caller wants one', () => {
    renderForm(vi.fn() as unknown as RenderApiClient['createProject'], vi.fn(), [], vi.fn());

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('offers a labelled radio group with raw footage selected by default', () => {
    renderForm(vi.fn() as unknown as RenderApiClient['createProject']);

    const group = screen.getByRole('radiogroup', { name: 'How do you want to build the video?' });
    expect(group).toBeTruthy();
    expect((screen.getByRole('radio', { name: /Raw footage/ }) as HTMLInputElement).checked).toBe(true);
    expect((screen.getByRole('radio', { name: /Motion graphics/ }) as HTMLInputElement).checked).toBe(false);
  });

  it('sends mode motion when Motion graphics is chosen', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject']);

    fireEvent.click(screen.getByRole('radio', { name: /Motion graphics/ }));
    await chooseExistingPlacement();
    typeName('Promo');

    await waitFor(() => expect(createProject).toHaveBeenCalledWith({ slug: 'promo', title: 'Promo', mode: 'motion', ...PLACEMENT }));
  });

  it('sends mode 3d when 3D video is chosen', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject']);

    fireEvent.click(screen.getByRole('radio', { name: /3D video/ }));
    await chooseExistingPlacement();
    typeName('Promo');

    await waitFor(() => expect(createProject).toHaveBeenCalledWith({ slug: 'promo', title: 'Promo', mode: '3d', ...PLACEMENT }));
  });

  it('offers the brands with their logo, none selected for raw footage, and links to manage them', async () => {
    renderForm(vi.fn() as unknown as RenderApiClient['createProject'], vi.fn(), [], undefined, [
      brandSummary({ id: 'acme', name: 'Acme' }),
      brandSummary({ id: 'beta', name: 'Beta', logo: null }),
    ]);

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Acme' })).toBeTruthy());
    expect((screen.getByRole('radio', { name: 'No brand' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByAltText('Logo of Acme').getAttribute('src')).toContain('/brands/acme/files/img/logo.svg');
    expect(screen.getByTestId('brand-picker-manage').getAttribute('href')).toBe('/brands');
  });

  it('sends the chosen brand when creating the video', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject'], vi.fn(), [], undefined, [
      brandSummary({ id: 'acme', name: 'Acme' }),
    ]);

    fireEvent.click(await screen.findByRole('radio', { name: 'Acme' }));
    await chooseExistingPlacement();
    typeName('Promo');

    await waitFor(() =>
      expect(createProject).toHaveBeenCalledWith({ slug: 'promo', title: 'Promo', mode: 'footage', ...PLACEMENT, brand: 'acme' }),
    );
  });

  it('defaults a motion video to the first brand and removes the no-brand option', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject'], vi.fn(), [], undefined, [
      brandSummary({ id: 'acme', name: 'Acme' }),
      brandSummary({ id: 'beta', name: 'Beta' }),
    ]);

    await screen.findByRole('radio', { name: 'Acme' });
    fireEvent.click(screen.getByRole('radio', { name: /Motion graphics/ }));

    expect((screen.getByRole('radio', { name: 'Acme' }) as HTMLInputElement).checked).toBe(true);
    expect(screen.queryByRole('radio', { name: 'No brand' })).toBeNull();
    await chooseExistingPlacement();
    typeName('Promo');
    await waitFor(() =>
      expect(createProject).toHaveBeenCalledWith({ slug: 'promo', title: 'Promo', mode: 'motion', ...PLACEMENT, brand: 'acme' }),
    );
  });

  it('does not submit without a folder and category', async () => {
    const createProject = vi.fn();
    renderForm(createProject as unknown as RenderApiClient['createProject']);
    await screen.findByRole('option', { name: 'Clientes' });

    typeName('Promo');

    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Choose the folder and category'));
    expect(createProject).not.toHaveBeenCalled();
  });

  it('creates new folder and category by name', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject']);
    await screen.findByRole('option', { name: 'Clientes' });

    fireEvent.change(screen.getByLabelText('Folder'), { target: { value: '__new__' } });
    fireEvent.change(screen.getByLabelText('New folder name'), { target: { value: ' Marcas ' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Reels' } });
    typeName('Promo');

    await waitFor(() =>
      expect(createProject).toHaveBeenCalledWith({
        slug: 'promo',
        title: 'Promo',
        mode: 'footage',
        folder: 'Marcas',
        category: 'Reels',
      }),
    );
  });

  it('creates a new category by name inside an existing folder', async () => {
    const createProject = vi.fn().mockResolvedValue({ slug: 'promo' });
    renderForm(createProject as unknown as RenderApiClient['createProject']);
    await screen.findByRole('option', { name: 'Clientes' });

    fireEvent.change(screen.getByLabelText('Folder'), { target: { value: 'f1' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: '__new__' } });
    fireEvent.change(screen.getByLabelText('New category name'), { target: { value: 'Casos' } });
    typeName('Promo');

    await waitFor(() =>
      expect(createProject).toHaveBeenCalledWith({
        slug: 'promo',
        title: 'Promo',
        mode: 'footage',
        folder: 'f1',
        category: 'Casos',
      }),
    );
  });
});
