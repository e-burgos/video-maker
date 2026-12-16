import { describe, expect, it } from 'vitest';

import { pieceTypeSection, PRODUCER_PIECE_TYPES } from './piece-type-section';

describe('pieceTypeSection', () => {
  it('da una guía por cada tipo de pieza', () => {
    for (const pieceType of PRODUCER_PIECE_TYPES) {
      expect(pieceTypeSection(pieceType)).toMatch(/^# Piece type: /u);
    }
  });

  it('el spot arranca por el dolor y cierra con la marca', () => {
    const section = pieceTypeSection('ad-spot') ?? '';
    expect(section).toContain('pain');
    expect(section).toContain('call to action');
  });

  it('sin tipo no agrega nada', () => {
    expect(pieceTypeSection(null)).toBeNull();
  });
});
