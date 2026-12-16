export const PRODUCER_PIECE_TYPES = ['ad-spot', 'brand-story', 'explainer'] as const;

export type ProducerPieceType = (typeof PRODUCER_PIECE_TYPES)[number];

const PIECE_TYPE_GUIDES: Readonly<Record<ProducerPieceType, readonly string[]>> = {
  'ad-spot': [
    '# Piece type: ad spot',
    '',
    'An ad for one product or service, 20 to 40 seconds, vertical unless told otherwise.',
    '- Open on the concrete pain of the customer of that trade, in the first 3 seconds, before any brand.',
    '- Then show the product solving it with its real flow, one benefit per shot; never a feature list.',
    '- Close on the brand: logo, one short promise and one call to action the viewer can do.',
    '- One idea per line of voice; the music carries energy, the voice carries the message.',
  ],
  'brand-story': [
    '# Piece type: brand story',
    '',
    'A short story about the brand: who is behind it, a day, a place, why it exists.',
    '- Start with a person or a place, not with the product; the brand appears as the answer, near the end.',
    '- Calmer pace and longer shots than an ad; the voice speaks like a person, never like a slogan.',
    '- Close on the logo with one line that sums up the story.',
  ],
  explainer: [
    '# Piece type: explainer',
    '',
    'Explains one concept or how something works.',
    '- Open with the question the viewer has; answer it step by step, one step per shot.',
    '- Every shot illustrates exactly what the voice says at that moment.',
    '- Close with a one-line summary and the brand, without a hard sell.',
  ],
};

export function pieceTypeSection(pieceType: ProducerPieceType | null | undefined): string | null {
  if (pieceType === null || pieceType === undefined) {
    return null;
  }
  return PIECE_TYPE_GUIDES[pieceType].join('\n');
}
