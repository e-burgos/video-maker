import type { ProducerMessage, ProducerSession } from '../producer/producer-documents';

export type PieceEngine = 'claude' | 'gemini';

export function pieceEngineOf(model: string | undefined): PieceEngine | null {
  if (model === undefined) return null;
  return model.startsWith('gemini') ? 'gemini' : 'claude';
}

export function turnsMissedBy(engine: PieceEngine, messages: readonly ProducerMessage[], session: ProducerSession | null): readonly ProducerMessage[] {
  if (session === null) return messages;
  const since = session.caughtUpAt ?? session.createdAt;
  const recent = messages.filter((message) => message.createdAt > since);
  const otherTurns = new Set(
    recent.filter((message) => message.role === 'assistant' && pieceEngineOf(message.model) !== engine).map((message) => message.turnId ?? message.id),
  );
  return recent.filter((message) => otherTurns.has(message.turnId ?? message.id));
}

export function withMissedTurns(missed: readonly ProducerMessage[], text: string): string {
  if (missed.length === 0) return text;
  const transcript = missed.map((message) => `${message.role === 'user' ? 'Usuario' : 'Productor'}: ${message.text}`).join('\n\n');
  return [
    'Turns of this conversation you did not see, answered by another model. They are the latest state: a proposal pending there is the one the user means now, not an older one of yours.',
    transcript,
    'New message from the user:',
    text,
  ].join('\n\n');
}
