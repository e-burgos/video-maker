import { describe, expect, it } from 'vitest';

import { isPieceType, PIECE_TYPES } from './piece-type';

describe('isPieceType', () => {
  it('acepta solo los tipos de pieza conocidos', () => {
    expect(PIECE_TYPES.every(isPieceType)).toBe(true);
    expect(isPieceType('software-demo')).toBe(false);
    expect(isPieceType(null)).toBe(false);
  });
});
