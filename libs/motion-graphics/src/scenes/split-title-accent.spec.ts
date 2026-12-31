import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const scenesCss = readFileSync(join(__dirname, '../../assets/runtime/scenes.css'), 'utf8');

describe('accent of a split title', () => {
  it('paints the accent gradient only on the split pieces, never twice', () => {
    expect(scenesCss).toContain('.mg-h .mg-grad:has(> .mg-split-word, .mg-split-char) { background: none; }');
  });

  it('keeps the gradient on each split word and char', () => {
    expect(scenesCss).toMatch(/\.mg-grad \.mg-split-char, \.mg-grad \.mg-split-word \{ background: var\(--mg-highlight-text/);
  });
});
