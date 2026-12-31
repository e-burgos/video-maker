import { describe, expect, it } from 'vitest';

import { parseAgyModels, parseAgyUsage } from './gemini-subscription';

describe('parseAgyUsage', () => {
  it('reads each quota row of the agy usage table', () => {
    const stdout = [
      'Gemini Models\tWeekly Limit Remaining\t100%\t2026-12-22T18:27:30Z',
      'Gemini Models\tFive Hour Limit Remaining\t80%\t2026-12-15T23:27:30Z',
      'Claude and GPT models\tWeekly Limit Remaining\t100%\t',
      'noise line',
    ].join('\n');

    expect(parseAgyUsage(stdout)).toEqual([
      { group: 'Gemini Models', window: 'Weekly Limit', remaining: '100%', resetsAt: '2026-12-22T18:27:30Z' },
      { group: 'Gemini Models', window: 'Five Hour Limit', remaining: '80%', resetsAt: '2026-12-15T23:27:30Z' },
      { group: 'Claude and GPT models', window: 'Weekly Limit', remaining: '100%', resetsAt: null },
    ]);
  });
});

describe('parseAgyModels', () => {
  it('keeps only the Gemini chat models the piece producer offers, with their labels', () => {
    const stdout = [
      'Fetching available models...',
      'gemini-4-neon-high\tGemini 4 Neon (High)',
      'gemini-4-neon-low\tGemini 4 Neon (Low)',
      'gemini-4-hydrogen-high\tGemini 4 Hydrogen (High)',
      'claude-opus-5-5-high\tClaude Opus 5.5 (High)',
    ].join('\n');

    expect(parseAgyModels(stdout).map((model) => [model.id, model.label])).toEqual([
      ['gemini-4-neon-high', 'Gemini 4 Neon (High)'],
      ['gemini-4-hydrogen-high', 'Gemini 4 Hydrogen (High)'],
    ]);
  });
});
