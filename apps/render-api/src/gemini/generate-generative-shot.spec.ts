import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import { toErrorPayload } from '../errors/to-error-payload';
import { generateGenerativeShot, parseGenerativeShotInput } from './generate-generative-shot';
import { recordGeminiSpend } from './gemini-settings';

const PROJECT = { slug: 'demo', root: '/media/demo' } as Parameters<typeof generateGenerativeShot>[1];
const SHOT = { prompt: 'Una óptica luminosa, una clienta se prueba anteojos frente al espejo', aspectRatio: '9:16', resolution: '720p', seconds: 5 } as const;

async function failureOf(promise: Promise<unknown>) {
  return promise.then(() => null, (error: unknown) => toErrorPayload(error));
}

describe('parseGenerativeShotInput', () => {
  it('accepts a shot with its approved cost', () => {
    expect(parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35 })).toEqual({ ...SHOT, approvedUsd: 0.35 });
  });

  it('rejects durations outside 3 to 15 seconds and a missing approval', () => {
    expect(() => parseGenerativeShotInput({ ...SHOT, seconds: 20, approvedUsd: 2 })).toThrow();
    expect(() => parseGenerativeShotInput(SHOT)).toThrow();
  });
});

describe('generateGenerativeShot', () => {
  it('refuses when the approved amount does not cover the estimate', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, { ...SHOT, approvedUsd: 0.1 }));

    expect(failure?.code).toBe('GEMINI_BUDGET_EXCEEDED');
  });

  it('refuses when the shot would go over the daily budget', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());
    recordGeminiSpend(deps, 4.9);

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, { ...SHOT, approvedUsd: 0.35 }));

    expect(failure?.code).toBe('GEMINI_BUDGET_EXCEEDED');
  });

  it('asks for the API key before spending anything', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, { ...SHOT, approvedUsd: 0.35 }));

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });
});
