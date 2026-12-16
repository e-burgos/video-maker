import type { ProducerMessage } from '../producer/producer-documents';

export type PieceEngine = 'claude' | 'gemini';

export function pieceEngineOf(model: string | undefined): PieceEngine | null {
  if (model === undefined) return null;
  return model.startsWith('gemini') ? 'gemini' : 'claude';
}

export function turnsMissedBy(engine: PieceEngine, messages: readonly ProducerMessage[]): readonly ProducerMessage[] {
  const lastOwn = messages.map((message) => message.role === 'assistant' && pieceEngineOf(message.model) === engine).lastIndexOf(true);
  const missed = messages.slice(lastOwn + 1);
  return missed.some((message) => message.role === 'assistant') ? missed : [];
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
