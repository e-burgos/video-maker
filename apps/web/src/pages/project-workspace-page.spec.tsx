import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { producerConversation, producerSettings } from '../api/__fixtures__/producer';
import { productionProposal, proposalDocument, proposalEstimate } from '../api/__fixtures__/proposal';
import { RenderApiProvider } from '../api/render-api-context';
import { RenderApiError } from '../api/render-api-error';
import { ShellToolbar } from '../components/shell/shell-toolbar';
import { ToolbarActionProvider } from '../components/shell/toolbar-action-provider';
import { ProjectWorkspacePage } from './project-workspace-page';
import type { RenderApiClient } from '../api/render-api-client';
import type { AssetListing, ServiceHealth } from '../api/render-api-types';

function health(): ServiceHealth {
  return {
    status: 'ok',
    service: 'render-api',
    cycle: 3,
    time: '2026-09-10T00:00:00.000Z',
    engine: [],
    binaries: [],
    capabilities: {
      renderPipeline: true,
      assetStore: true,
      jobQueue: true,
      montageQueue: true,
      storyboardQueue: true,
      voiceQueue: true,
      producer: true,
    },
    jobs: { running: 0, queued: 0 },
  };
}

function assetListing(): AssetListing {
  return { slug: 'demo-01', source: 'catalog', assets: [], probeFailures: [] };
}

function stubMatchMedia(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches,
      media: '(min-width: 1100px)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

function renderWorkspace(client: Partial<RenderApiClient> = {}) {
  const withDefaults: Partial<RenderApiClient> = {
    getHealth: vi.fn().mockResolvedValue(health()),
    listAssets: vi.fn().mockResolvedValue(assetListing()),
    listRenderJobs: vi.fn().mockResolvedValue({ slug: 'demo-01', jobs: [] }),
    listGenerated: vi.fn().mockResolvedValue({ slug: 'demo-01', roots: [], files: [] }),
    getProducer: vi.fn().mockResolvedValue(producerConversation()),
    getProducerSettings: vi.fn().mockResolvedValue(producerSettings()),
    getProject: vi.fn().mockResolvedValue({
      slug: 'demo-01',
      layout: { raw: true, catalog: true, timeline: false, edl: false, out: false },
      assetSource: 'catalog',
      assetCounts: { aroll: 0, broll: 0, image: 0, audio: 0, voice: 0, logo: 0, reference: 0 },
    }),
    getTimeline: vi.fn().mockRejectedValue(new RenderApiError('TIMELINE_NOT_FOUND', 'none', 404, null)),
    listInbox: vi.fn().mockResolvedValue({ assets: [] }),
    getProposal: vi.fn().mockResolvedValue(proposalDocument(null)),
    ...client,
  };

  render(
    <RenderApiProvider client={withDefaults as RenderApiClient}>
      <ToolbarActionProvider>
        <ShellToolbar title="Producer" subtitle="Demo 01" />
        <MemoryRouter initialEntries={['/projects/demo-01']}>
          <Routes>
            <Route path="/projects/:slug" element={<ProjectWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </ToolbarActionProvider>
    </RenderApiProvider>,
  );

  return withDefaults;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ProjectWorkspacePage', () => {
  it('has no header of its own: the toolbar owns the title and the sidebar the way back', async () => {
    stubMatchMedia(true);
    renderWorkspace();

    await waitFor(() => expect(screen.getByTestId('producer-conversation-panel')).toBeTruthy());
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByText('demo-01')).toBeNull();
    expect(screen.queryByText('← projects')).toBeNull();
    expect(screen.queryByTestId('service-health-label')).toBeNull();
  });

  it('shows the first-video intro with example chips instead of the footage panels for a new motion project', async () => {
    stubMatchMedia(true);
    const motionProject = {
      slug: 'demo-01',
      mode: 'motion',
      layout: { raw: true, catalog: true, timeline: false, edl: false, out: false },
      assetSource: 'catalog',
      assetCounts: { aroll: 0, broll: 0, image: 0, audio: 0, voice: 0, logo: 0, reference: 0 },
    };
    renderWorkspace({
      getProject: vi.fn().mockResolvedValue(motionProject),
      getProducer: vi.fn().mockResolvedValue(producerConversation({ messages: [] })),
    });

    const chips = await screen.findByTestId('motion-examples');
    expect(chips.querySelectorAll('button')).toHaveLength(3);
    expect(screen.getByText('Make a 20 s reel for Instagram')).toBeTruthy();
    expect(screen.queryByTestId('producer-recipes')).toBeNull();
    expect(screen.queryByTestId('producer-inventory')).toBeNull();
    expect(screen.queryByTestId('workspace-panel-toggle')).toBeNull();
    expect(screen.getByPlaceholderText('Ask for a change to this video…')).toBeTruthy();
  });

  it('fills the composer when a motion example chip is clicked', async () => {
    stubMatchMedia(true);
    const motionProject = {
      slug: 'demo-01',
      mode: 'motion',
      layout: { raw: true, catalog: true, timeline: false, edl: false, out: false },
      assetSource: 'catalog',
      assetCounts: { aroll: 0, broll: 0, image: 0, audio: 0, voice: 0, logo: 0, reference: 0 },
    };
    renderWorkspace({
      getProject: vi.fn().mockResolvedValue(motionProject),
      getProducer: vi.fn().mockResolvedValue(producerConversation({ messages: [] })),
    });

    const chips = await screen.findByTestId('motion-examples');
    const first = chips.querySelector('button') as HTMLButtonElement;
    fireEvent.click(first);

    const composer = screen.getByRole('textbox') as HTMLTextAreaElement;
    expect(composer.value).toBe(first.textContent);
  });

  it('does not carry its own section menu: the studio layout owns the project nav', async () => {
    stubMatchMedia(true);
    renderWorkspace();

    await screen.findByTestId('producer-conversation-panel');
    expect(screen.queryByTestId('workspace-advanced-menu')).toBeNull();
    expect(screen.queryByTestId('workspace-motion-link')).toBeNull();
  });

  it('lays the chat and the side panel out side by side on a wide viewport, chat pinned to a full-height column', async () => {
    stubMatchMedia(true);
    renderWorkspace();

    await waitFor(() => expect(screen.getByTestId('producer-conversation-panel')).toBeTruthy());
    expect(screen.getByTestId('workspace-side-panel')).toBeTruthy();
    expect(screen.queryByTestId('workspace-panel-toggle')).toBeNull();
    expect(screen.getByTestId('producer-conversation-panel').className).toContain('h-full');
    expect(screen.getByTestId('producer-composer').closest('[class*="shrink-0"]')).toBeTruthy();
  });

  it('collapses the side panel into a drawer below the chat on a narrow viewport', async () => {
    stubMatchMedia(false);
    renderWorkspace();

    await waitFor(() => expect(screen.getByTestId('producer-conversation-panel')).toBeTruthy());
    expect(screen.queryByTestId('workspace-side-panel')).toBeNull();

    fireEvent.click(screen.getByTestId('workspace-panel-toggle'));

    expect(screen.getByTestId('workspace-side-panel')).toBeTruthy();
  });

  it('shows the Proposal card and puts its pending status in the toolbar when the producer proposed', async () => {
    stubMatchMedia(true);
    renderWorkspace({
      getProposal: vi
        .fn()
        .mockResolvedValue(proposalDocument(productionProposal(), { directo: proposalEstimate() })),
    });

    expect(await screen.findByTestId('proposal-card')).toBeTruthy();
    const status = await screen.findByTestId('proposal-status');
    expect(status.getAttribute('data-status')).toBe('pending');
    expect(screen.getByTestId('toolbar-status').contains(status)).toBe(true);
    expect(screen.getAllByRole('button', { name: /Approve this approach/u })).toHaveLength(2);
  });

  it('declares the approval of the recommended approach as the toolbar action and runs it', async () => {
    stubMatchMedia(true);
    const approveProposal = vi.fn().mockResolvedValue(undefined);
    renderWorkspace({
      approveProposal,
      getProposal: vi
        .fn()
        .mockResolvedValue(proposalDocument(productionProposal(), { directo: proposalEstimate() })),
    });

    fireEvent.click(await screen.findByTestId('toolbar-action'));

    await waitFor(() => expect(approveProposal).toHaveBeenCalledWith('demo-01', 'directo'));
  });

  it('declares no toolbar action when there is nothing to approve', async () => {
    stubMatchMedia(true);
    renderWorkspace();

    await screen.findByTestId('producer-conversation-panel');
    expect(screen.queryByTestId('toolbar-action')).toBeNull();
  });

  it('shows neither the card nor the status when there is no proposal', async () => {
    stubMatchMedia(true);
    renderWorkspace();

    await screen.findByTestId('producer-conversation-panel');
    expect(screen.queryByTestId('proposal-card')).toBeNull();
    expect(screen.queryByTestId('proposal-status')).toBeNull();
  });
});
