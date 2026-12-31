export const PIECE_TYPES = ['ad-spot', 'brand-story', 'explainer'] as const;

export type PieceType = (typeof PIECE_TYPES)[number];

export function isPieceType(value: unknown): value is PieceType {
  return typeof value === 'string' && (PIECE_TYPES as readonly string[]).includes(value);
}
