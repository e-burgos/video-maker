import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { producerBlockers } from '../api/producer-capability';
import { useRenderApi } from '../api/render-api-context';
import type { ProducerConversation, ProducerModelOption } from '../api/render-api-types';
import type { RenderApiError } from '../api/render-api-error';
import type { Blocker } from '../api/blockers';
import { useApiAction } from './use-api-action';
import { useAsyncResource } from './use-async-resource';
import type { AsyncResource } from './use-async-resource';
import { useProducerTurnPoll } from './use-producer-turn-poll';
import type { ProducerTurnPoll } from './use-producer-turn-poll';

export type UsePieceProducerResult = {
  conversation: AsyncResource<ProducerConversation>;
  draft: string;
  setDraft: (value: string) => void;
  models: readonly ProducerModelOption[];
  selectedModel: string;
  setModel: (model: string) => void;
  blockers: readonly Blocker[];
  running: boolean;
  submit: (text: string) => void;
  sendPending: boolean;
  sendFailure: RenderApiError | null;
  cancel: () => void;
  cancelPending: boolean;
  cancelFailure: RenderApiError | null;
  poll: ProducerTurnPoll;
};

const PIECE_TOOL = /(create|patch|render)_social_piece$/u;

function finishedPieceTools(events: readonly { type: string; name?: string }[]): number {
  return events.filter((event, index) => index < events.length - 1 && event.type === 'tool' && PIECE_TOOL.test(event.name ?? '')).length;
}

export function usePieceProducer(folderId: string, onTurnSettled?: (count: number) => void, onPiecesChanged?: () => void): UsePieceProducerResult {
  const client = useRenderApi();
  const loadConversation = useCallback(() => client.getPieceProducer(folderId), [client, folderId]);
  const loadHealth = useCallback(() => client.getHealth(), [client]);
  const conversation = useAsyncResource<ProducerConversation>(loadConversation, `piece-producer:${folderId}`);
  const health = useAsyncResource(loadHealth, 'health');

  const [draft, setDraft] = useState('');
  const [model, setModel] = useState<string | null>(null);
  const [turnId, setTurnId] = useState<string | null>(null);
  const settledRef = useRef<string | null>(null);
  const settledCountRef = useRef(0);
  const onSettledRef = useRef(onTurnSettled);
  onSettledRef.current = onTurnSettled;

  const activeTurnId = conversation.data?.activeTurn?.turnId ?? null;
  useEffect(() => {
    if (activeTurnId !== null) {
      setTurnId(activeTurnId);
    }
  }, [activeTurnId]);

  const loadTurn = useCallback((current: string) => client.getPieceProducerTurn(folderId, current), [client, folderId]);
  const poll = useProducerTurnPoll(turnId, loadTurn);
  const sendAction = useApiAction((text: string, chosen: string) => client.sendPieceProducerMessage(folderId, text, chosen));
  const cancelAction = useApiAction((current: string) => client.cancelPieceProducerTurn(folderId, current));

  const piecesChangedRef = useRef(onPiecesChanged);
  piecesChangedRef.current = onPiecesChanged;
  const pieceTools = finishedPieceTools(poll.turn?.events ?? []);
  useEffect(() => {
    if (pieceTools > 0) {
      piecesChangedRef.current?.();
    }
  }, [pieceTools]);

  const reloadConversation = conversation.reload;
  const settledTurnId = poll.stopReason === 'terminal' ? (poll.turn?.turnId ?? null) : null;
  useEffect(() => {
    if (settledTurnId !== null && settledRef.current !== settledTurnId) {
      settledRef.current = settledTurnId;
      reloadConversation();
      settledCountRef.current += 1;
      onSettledRef.current?.(settledCountRef.current);
    }
  }, [settledTurnId, reloadConversation]);

  const models = useMemo(
    () => [
      ...(conversation.data?.models.allowed ?? []).map((option) => ({ ...option, engine: 'claude' as const })),
      ...(conversation.data?.gemini?.models ?? []).map((option) => ({ ...option, engine: 'gemini' as const })),
    ],
    [conversation.data],
  );
  const lastAnswerModel = [...(conversation.data?.messages ?? [])].reverse().find((message) => message.role === 'assistant' && message.model !== undefined)?.model;
  const rememberedModel = models.some((option) => option.id === lastAnswerModel) ? lastAnswerModel : undefined;
  const runningModel = conversation.data?.activeTurn?.model;
  const selectedModel = model ?? runningModel ?? rememberedModel ?? conversation.data?.session?.model ?? conversation.data?.models.default ?? '';
  const running = poll.polling;

  async function send(text: string) {
    const accepted = await sendAction.run(text, selectedModel);
    if (accepted !== null) {
      setDraft('');
      setTurnId(accepted.turnId);
      reloadConversation();
    }
  }

  function submit(text: string) {
    const trimmed = text.trim();
    if (trimmed !== '' && !running) {
      void send(trimmed);
    }
  }

  return {
    conversation,
    draft,
    setDraft,
    models,
    selectedModel,
    setModel,
    blockers: producerBlockers(health.data),
    running,
    submit,
    sendPending: sendAction.status === 'pending',
    sendFailure: sendAction.error,
    cancel: () => {
      if (turnId !== null) {
        void cancelAction.run(turnId);
      }
    },
    cancelPending: cancelAction.status === 'pending',
    cancelFailure: cancelAction.error,
    poll,
  };
}
