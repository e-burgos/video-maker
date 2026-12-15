import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { toErrorPayload } from '../errors/to-error-payload';
import { generateGenerativeShot, parseGenerativeShotInput, parseShotQuoteInput, quoteGenerativeShots } from './generate-generative-shot';
import { recordGeminiSpend } from './gemini-settings';

const PROJECT = { slug: 'demo', root: '/media/demo' } as Parameters<typeof generateGenerativeShot>[1];
const SHOT = {
  prompt: 'Una óptica luminosa, una clienta se prueba anteojos frente al espejo',
  aspectRatio: '9:16',
  resolution: '720p',
  seconds: 5,
} as const;
const CONFIRMATION = 'Sí, dale, generá la toma';

async function failureOf(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => toErrorPayload(error),
  );
}

function depsWithChat(userText: string): RenderApiDependencies {
  const deps = createFakeRenderApiDependencies(createCallLog());
  deps.localStore.projects.insert('demo', null, 'generative');
  deps.localStore.producer.appendMessage('demo', {
    id: 'm1',
    role: 'user',
    text: userText,
    createdAt: '2026-12-15T20:00:00.000Z',
  });
  return deps;
}

describe('parseGenerativeShotInput', () => {
  it('accepts a shot with its approved cost and the user words that approve it', () => {
    expect(
      parseGenerativeShotInput({
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: CONFIRMATION,
      }),
    ).toEqual({
      ...SHOT,
      approvedUsd: 0.35,
      userConfirmation: CONFIRMATION,
    });
  });

  it('rejects durations outside 3 to 15 seconds, a missing approval and a missing confirmation', () => {
    expect(() =>
      parseGenerativeShotInput({
        ...SHOT,
        seconds: 20,
        approvedUsd: 2,
        userConfirmation: CONFIRMATION,
      }),
    ).toThrow();
    expect(() => parseGenerativeShotInput({ ...SHOT, userConfirmation: CONFIRMATION })).toThrow();
    expect(() => parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35 })).toThrow();
  });
});

describe('parseGenerativeShotInput from the studio panel', () => {
  it('takes the click in the panel as the approval', () => {
    expect(
      parseGenerativeShotInput({
        ...SHOT,
        approvedUsd: 0.35,
        approvedIn: 'studio',
      }).userConfirmation,
    ).toBeNull();
  });
});

describe('generateGenerativeShot from the studio panel', () => {
  it('does not look for a chat message when the user approved in the panel', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: null,
      }),
    );

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });
});

describe('generateGenerativeShot', () => {
  it('refuses a confirmation the user never wrote in the chat', async () => {
    const deps = depsWithChat('Mostrame primero cuánto sale');

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure?.resource).toBe('userConfirmation');
  });

  it('refuses when the approved amount does not cover the estimate', async () => {
    const deps = depsWithChat(CONFIRMATION);

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.1,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure?.code).toBe('GEMINI_BUDGET_EXCEEDED');
  });

  it('refuses when the shot would go over the daily budget', async () => {
    const deps = depsWithChat(CONFIRMATION);
    recordGeminiSpend(deps, 4.9);

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure?.code).toBe('GEMINI_BUDGET_EXCEEDED');
  });

  it('asks for the API key before spending anything', async () => {
    const deps = depsWithChat(`  ${CONFIRMATION.toUpperCase()}  `);

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });
});

describe('quoteGenerativeShots', () => {
  it('adds up the shots and says how much is left of today budget', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());
    recordGeminiSpend(deps, 1);

    const quote = await quoteGenerativeShots(
      deps,
      parseShotQuoteInput({
        shots: [
          { seconds: 5, resolution: '720p' },
          { seconds: 4, resolution: '720p' },
        ],
      }),
    );

    expect(quote.shots).toHaveLength(2);
    expect(quote.totalUsd).toBeCloseTo(quote.shots[0]!.usd + quote.shots[1]!.usd);
    expect(quote.spentTodayUsd).toBe(1);
    expect(quote.remainingTodayUsd).toBe(quote.dailyBudgetUsd - 1);
    expect(quote.configured).toBe(false);
  });

  it('rejects an empty list', () => {
    expect(() => parseShotQuoteInput({ shots: [] })).toThrow();
  });
});
