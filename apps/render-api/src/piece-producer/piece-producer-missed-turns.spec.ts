import { describe, expect, it } from 'vitest';

import type { ProducerMessage, ProducerSession } from '../producer/producer-documents';
import { turnsMissedBy, withMissedTurns } from './piece-producer-missed-turns';

function message(role: 'user' | 'assistant', text: string, minute: number, turnId: string, model?: string): ProducerMessage {
  return { id: text, role, text, turnId, createdAt: `2026-12-16T11:${String(minute).padStart(2, '0')}:00.000Z`, ...(model === undefined ? {} : { model }) };
}

function session(createdMinute: number, caughtUpMinute?: number): ProducerSession {
  const at = (minute: number) => `2026-12-16T11:${String(minute).padStart(2, '0')}:00.000Z`;
  return { sessionId: 's', model: 'opus', createdAt: at(createdMinute), lastTurnAt: at(createdMinute), ...(caughtUpMinute === undefined ? {} : { caughtUpAt: at(caughtUpMinute) }) };
}

const CHAT = [
  message('user', 'carrusel de la tele vieja', 1, 't1'),
  message('assistant', 'propuesta tele vieja', 2, 't1', 'opus'),
  message('user', 'ahora la carta del bar', 3, 't2'),
  message('assistant', 'propuesta carta del bar', 4, 't2', 'gemini-4-neon-medium'),
  message('user', 'listá los formatos', 5, 't3'),
  message('assistant', '22 formatos', 6, 't3', 'opus'),
];

describe('turnsMissedBy', () => {
  it('gives an old session every turn the other engine answered since it was created, even before its own last answer', () => {
    expect(turnsMissedBy('claude', CHAT, session(0)).map((item) => item.text)).toEqual(['ahora la carta del bar', 'propuesta carta del bar']);
  });

  it('skips what the session already caught up with', () => {
    expect(turnsMissedBy('claude', CHAT, session(0, 5))).toEqual([]);
  });

  it('gives the whole chat to an engine without a session', () => {
    expect(turnsMissedBy('claude', CHAT, null)).toHaveLength(6);
  });

  it('gives the other engine only the turns it did not answer', () => {
    expect(turnsMissedBy('gemini', CHAT, session(0, 3)).map((item) => item.text)).toEqual(['listá los formatos', '22 formatos']);
  });
});

describe('withMissedTurns', () => {
  it('puts the missed turns before the new message', () => {
    const text = withMissedTurns(turnsMissedBy('claude', CHAT, session(0)), 'OK, armá el carrusel');

    expect(text).toContain('Productor: propuesta carta del bar');
    expect(text.endsWith('New message from the user:\n\nOK, armá el carrusel')).toBe(true);
  });

  it('keeps the message as it is when nothing was missed', () => {
    expect(withMissedTurns([], 'hola')).toBe('hola');
  });
});
