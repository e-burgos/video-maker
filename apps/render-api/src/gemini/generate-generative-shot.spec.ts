import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { toErrorPayload } from '../errors/to-error-payload';
import { approvesCost, generateGenerativeShot, parseGenerativeShotInput, parseShotQuoteInput, quoteGenerativeShots } from './generate-generative-shot';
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

function say(deps: RenderApiDependencies, id: string, text: string, createdAt: string): void {
  deps.localStore.producer.appendMessage('demo', { id, role: 'user', text, createdAt });
}

async function depsWithChat(userText: string, shots = [{ seconds: 5, resolution: '720p' }]): Promise<RenderApiDependencies> {
  const deps = createFakeRenderApiDependencies(createCallLog());
  deps.localStore.projects.insert('demo', null, 'generative');
  say(deps, 'm0', 'Cotizame la toma de la óptica, no generes nada', '2026-09-07T20:00:00.000Z');
  await quoteGenerativeShots(deps, 'demo', parseShotQuoteInput({ shots }));
  say(deps, 'm1', userText, '2026-12-15T20:00:00.000Z');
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
      approvedIn: 'chat',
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
    const deps = await depsWithChat('Mostrame primero cuánto sale');

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.35,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure?.resource).toBe('userConfirmation');
  });

  it('refuses a fragment of an older message, such as the one that asked for the quote', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());
    deps.localStore.projects.insert('demo', null, 'generative');
    say(deps, 'm0', 'Cotizame dos tomas de 3 s, NO generes ninguna toma', '2026-12-15T19:00:00.000Z');
    await quoteGenerativeShots(deps, 'demo', parseShotQuoteInput({ shots: [{ seconds: 5, resolution: '720p' }] }));

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', { ...SHOT, approvedUsd: 0.35, userConfirmation: 'de' }));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a single word cut out of the yes', async () => {
    const deps = await depsWithChat(CONFIRMATION);

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', { ...SHOT, approvedUsd: 0.35, userConfirmation: 'dale' }));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses when there is no quote to approve', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());
    deps.localStore.projects.insert('demo', null, 'generative');
    say(deps, 'm1', CONFIRMATION, '2026-12-15T20:00:00.000Z');

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', { ...SHOT, approvedUsd: 0.35, userConfirmation: CONFIRMATION }));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a shot that the quote the user approved does not cover', async () => {
    const deps = await depsWithChat(CONFIRMATION, [{ seconds: 3, resolution: '360p' }]);

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', { ...SHOT, approvedUsd: 0.35, userConfirmation: CONFIRMATION }));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses when the approved amount does not cover the estimate', async () => {
    const deps = await depsWithChat(CONFIRMATION);

    const failure = await failureOf(
      generateGenerativeShot(deps, PROJECT, 'demo', {
        ...SHOT,
        approvedUsd: 0.1,
        userConfirmation: CONFIRMATION,
      }),
    );

    expect(failure).toMatchObject({ code: 'GEMINI_COST_NOT_CONFIRMED', resource: 'approvedUsd' });
  });

  it('refuses when the shot would go over the daily budget', async () => {
    const deps = await depsWithChat(CONFIRMATION);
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
    const deps = await depsWithChat(`  ${CONFIRMATION.toUpperCase()}  `);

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
      'demo',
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

describe('approvesCost', () => {
  it('takes a yes and never a request that only asks for the quote', () => {
    expect(approvesCost('Sí, generá la foto por US$ 0,034')).toBe(true);
    expect(approvesCost('Dale')).toBe(true);
    expect(approvesCost('Solo cotización, no generes nada')).toBe(false);
    expect(approvesCost('Cotizame dos tomas de 3 s')).toBe(false);
  });
});

describe('quoteGenerativeShots', () => {
  it('rounds the prices to cents of a cent', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const quote = await quoteGenerativeShots(deps, 'demo', parseShotQuoteInput({ shots: [{ seconds: 8, resolution: '720p' }, { seconds: 6, resolution: '360p' }] }));

    expect(quote.totalUsd).toBe(0.698);
  });
});

describe('generateGenerativeShot from an outside client', () => {
  async function quoted(seconds = 5) {
    const deps = createFakeRenderApiDependencies(createCallLog());
    deps.localStore.projects.insert('demo', null, 'generative');
    await quoteGenerativeShots(deps, 'demo', parseShotQuoteInput({ shots: [{ seconds, resolution: '720p' }] }));
    return deps;
  }

  it('takes the quoted yes to the amount without a studio chat and stops at the missing API key', async () => {
    const deps = await quoted();

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35, userConfirmation: 'Sí, dale con los US$ 0,35', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });

  it('refuses without a quote', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35, userConfirmation: 'Sí, dale', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses words that only ask for the price', async () => {
    const deps = await quoted();

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35, userConfirmation: 'Cotizame, no generes nada', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a shot longer than what was quoted', async () => {
    const deps = await quoted(3);

    const failure = await failureOf(generateGenerativeShot(deps, PROJECT, 'demo', parseGenerativeShotInput({ ...SHOT, seconds: 10, approvedUsd: 0.7, userConfirmation: 'Sí, dale', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a quote older than one hour', async () => {
    const deps = await quoted();
    const later = { ...deps, clock: { nowIso: () => new Date(Date.parse(deps.clock.nowIso()) + 2 * 60 * 60 * 1000).toISOString() } };

    const failure = await failureOf(generateGenerativeShot(later, PROJECT, 'demo', parseGenerativeShotInput({ ...SHOT, approvedUsd: 0.35, userConfirmation: 'Sí, dale', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });
});
