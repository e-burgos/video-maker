import { describe, expect, it } from 'vitest';

import type { ProducerMessage } from '../producer/producer-documents';
import { turnsMissedBy, withMissedTurns } from './piece-producer-missed-turns';

function message(role: 'user' | 'assistant', text: string, model?: string): ProducerMessage {
  return { id: text, role, text, createdAt: '2026-12-16T00:00:00.000Z', ...(model === undefined ? {} : { model }) };
}

const CHAT = [
  message('user', 'carrusel de la tele vieja'),
  message('assistant', 'propuesta tele vieja', 'opus'),
  message('user', 'ahora la carta del bar'),
  message('assistant', 'propuesta carta del bar', 'gemini-4-neon-medium'),
];

describe('turnsMissedBy', () => {
  it('returns the turns another engine answered after the last own answer', () => {
    expect(turnsMissedBy('claude', CHAT).map((item) => item.text)).toEqual(['ahora la carta del bar', 'propuesta carta del bar']);
  });

  it('returns nothing when the engine answered last', () => {
    expect(turnsMissedBy('gemini', CHAT)).toEqual([]);
  });

  it('returns the whole chat to an engine that never answered in it', () => {
    expect(turnsMissedBy('claude', CHAT.slice(2))).toHaveLength(2);
  });
});

describe('withMissedTurns', () => {
  it('puts the missed turns before the new message', () => {
    const text = withMissedTurns(turnsMissedBy('claude', CHAT), 'OK, armá el carrusel');

    expect(text).toContain('Productor: propuesta carta del bar');
    expect(text.endsWith('New message from the user:\n\nOK, armá el carrusel')).toBe(true);
  });

  it('keeps the message as it is when nothing was missed', () => {
    expect(withMissedTurns([], 'hola')).toBe('hola');
  });
});
