export const PIECE_TYPES = ['ad-spot', 'brand-story', 'explainer'] as const;

export type PieceType = (typeof PIECE_TYPES)[number];
