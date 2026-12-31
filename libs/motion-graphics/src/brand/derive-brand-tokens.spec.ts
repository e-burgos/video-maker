import { describe, expect, it } from 'vitest';

import { deriveBrandTokens } from './derive-brand-tokens';

const BASE = { background: '#0b1e2b', accent: '#7c3aed', accent2: '#14b8a6', text: '#fafafa' };

describe('deriveBrandTokens role colors', () => {
  it('leaves the role tokens out when the palette does not define them', () => {
    const tokens = deriveBrandTokens(BASE);
    expect(tokens['--mg-highlight']).toBeUndefined();
    expect(tokens['--mg-cta']).toBeUndefined();
    expect(tokens['--mg-progress']).toBeUndefined();
  });

  it('emits separate tokens for highlight, button, progress bar and danger', () => {
    const tokens = deriveBrandTokens({ ...BASE, highlight: '#facc15', cta: '#0ea5e9', progress: '#38bdf8', danger: '#dc2626' });
    expect(tokens['--mg-highlight']).toBe('#facc15');
    expect(tokens['--mg-highlight-text']).toBe('linear-gradient(#facc15, #facc15)');
    expect(tokens['--mg-cta']).toBe('#0ea5e9');
    expect(tokens['--mg-progress']).toBe('#38bdf8');
    expect(tokens['--mg-bad']).toBe('#dc2626');
  });
});
