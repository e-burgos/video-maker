import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { GeminiSettings } from '../api/gemini-settings';
import type { RenderApiClient } from '../api/render-api-client';
import { RenderApiProvider } from '../api/render-api-context';
import { GenerativeShotPanel } from './generative-shot-panel';

function settings(patch: Partial<GeminiSettings> = {}): GeminiSettings {
  return {
    imageEngine: 'subscription',
    imageModel: 'gemini-nano-banana-3',
    videoModel: 'gemini-omni-1.2-flash',
    dailyBudgetUsd: 5,
    agyPath: '/u/.gemini/bin/agy',
    keyConfigured: true,
    keyHint: '…abcd',
    spentTodayUsd: 1,
    subscription: { cliPath: '/u/.gemini/bin/agy', installed: true, version: '1.5.31', signedIn: true, quota: [] },
    imageModels: [],
    videoModels: [{ id: 'gemini-omni-1.2-flash', label: 'Omni Flash', description: '', usdPerSecond: { '360p': 0.023, '720p': 0.07, '1080p': 0.104 } }],
    ...patch,
  };
}

function renderPanel(client: Partial<RenderApiClient>) {
  const onGenerated = vi.fn();
  render(
    <RenderApiProvider client={client as RenderApiClient}>
      <GenerativeShotPanel slug="reel" onGenerated={onGenerated} />
    </RenderApiProvider>,
  );
  return onGenerated;
}

const PROMPT = 'Mostrador de una óptica de barrio, la dueña recibe un WhatsApp y sonríe';

describe('GenerativeShotPanel', () => {
  it('shows the cost of the shot and sends it as the approved amount', async () => {
    const createGenerativeShot = vi.fn().mockResolvedValue({ file: 'raw/broll/gemini-1.mp4', costUsd: 0.35, spentTodayUsd: 1.35 });
    const onGenerated = renderPanel({ getGeminiSettings: vi.fn().mockResolvedValue(settings()), createGenerativeShot });

    fireEvent.change(await screen.findByTestId('generative-shot-prompt'), { target: { value: PROMPT } });
    const button = screen.getByTestId('generative-shot-generate') as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(false));
    expect(button.textContent).toContain('US$ 0.350');

    fireEvent.click(button);

    await waitFor(() => expect(onGenerated).toHaveBeenCalled());
    expect(createGenerativeShot).toHaveBeenCalledWith('reel', { prompt: PROMPT, aspectRatio: '9:16', resolution: '720p', seconds: 5, approvedUsd: expect.closeTo(0.35, 5) as number });
    expect(screen.getByTestId('generative-shot-result').textContent).toContain('raw/broll/gemini-1.mp4');
  });

  it('asks for the API key before generating', async () => {
    renderPanel({ getGeminiSettings: vi.fn().mockResolvedValue(settings({ keyConfigured: false })), createGenerativeShot: vi.fn() });

    expect((await screen.findByTestId('generative-shot-blocked')).textContent).toContain('API key');
    expect((screen.getByTestId('generative-shot-generate') as HTMLButtonElement).disabled).toBe(true);
  });

  it('blocks a shot that would go over the daily cap', async () => {
    renderPanel({ getGeminiSettings: vi.fn().mockResolvedValue(settings({ spentTodayUsd: 4.9 })), createGenerativeShot: vi.fn() });

    expect((await screen.findByTestId('generative-shot-blocked')).textContent).toContain('daily cap');
  });
});

describe('GenerativeShotPanel compacto (FIX-e-burgos-141)', () => {
  it('en la columna derecha esconde la explicación pero conserva el precio y el botón', async () => {
    render(
      <RenderApiProvider client={{ getGeminiSettings: vi.fn().mockResolvedValue(settings()) } as unknown as RenderApiClient}>
        <GenerativeShotPanel slug="reel" onGenerated={vi.fn()} compact />
      </RenderApiProvider>,
    );

    const panel = await screen.findByTestId('generative-shot-panel');
    expect(panel.getAttribute('data-compact')).toBe('true');
    expect((screen.getByTestId('generative-shot-prompt') as HTMLTextAreaElement).rows).toBe(2);
    expect(await screen.findByTestId('generative-shot-budget')).toBeTruthy();
    expect(screen.getByTestId('generative-shot-generate')).toBeTruthy();
  });
});
