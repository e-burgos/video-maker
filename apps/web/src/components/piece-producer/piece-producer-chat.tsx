import { usePieceProducer } from '../../hooks/use-piece-producer';
import { useStickToBottom } from '../../hooks/use-stick-to-bottom';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';
import { ProducerComposer } from '../producer-composer';
import { ProducerMessageList } from '../producer-message-list';
import { ProducerTurnActivity } from '../producer-turn-activity';
import { HINT_TEXT_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { LoadingState } from '../ui/status-states';

const STARTERS: readonly TranslationKey[] = [
  'pieceProducer.starter.week',
  'pieceProducer.starter.carousel',
  'pieceProducer.starter.story',
  'pieceProducer.starter.cover',
];

export type PieceProducerChatProps = {
  folderId: string;
  onTurnSettled: (count: number) => void;
  onPiecesChanged?: () => void;
};

function Welcome({ onPick }: { onPick: (text: string) => void }) {
  const t = useT();
  return (
    <div data-testid="piece-producer-welcome" className="glass-thin flex flex-col gap-3 rounded-[14px] p-4">
      <p className="text-sm text-[var(--cl-ink)]">{t('pieceProducer.welcome')}</p>
      <div className="flex flex-wrap gap-2">
        {STARTERS.map((key) => (
          <button key={key} type="button" className={SECONDARY_BUTTON_SMALL_CLASS} onClick={() => onPick(t(key))}>
            {t(key)}
          </button>
        ))}
      </div>
      <p className={HINT_TEXT_CLASS}>{t('pieceProducer.welcomeHint')}</p>
    </div>
  );
}

export function PieceProducerChat({ folderId, onTurnSettled, onPiecesChanged }: PieceProducerChatProps) {
  const t = useT();
  const producer = usePieceProducer(folderId, onTurnSettled, onPiecesChanged);
  const messages = producer.conversation.data?.messages ?? [];
  const { scrollRef, contentRef, onScroll } = useStickToBottom<HTMLDivElement, HTMLDivElement>(messages.length > 0);
  const firstUse = producer.conversation.data !== null && messages.length === 0;

  return (
    <section data-testid="piece-producer-chat" className="flex min-h-0 flex-1 flex-col gap-3">
      <div ref={scrollRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-y-auto pr-1">
        <div ref={contentRef} className="space-y-4">
          {producer.conversation.status === 'loading' && <LoadingState message={t('producer.loading')} />}
          {producer.conversation.error !== null && (
            <ErrorNotice error={producer.conversation.error} onRetry={producer.conversation.reload} />
          )}
          {firstUse && <Welcome onPick={producer.setDraft} />}
          {messages.length > 0 && (
            <ProducerMessageList
              messages={messages}
              onPickReply={producer.submit}
              quickRepliesDisabled={producer.running || producer.sendPending}
              modelLabels={Object.fromEntries(producer.models.map((option) => [option.id, option.label]))}
            />
          )}
          <ProducerTurnActivity
            turn={producer.poll.turn}
            polling={producer.poll.polling}
            error={producer.poll.error}
            canceling={producer.cancelPending}
            onCancel={producer.cancel}
          />
        </div>
      </div>
      {producer.sendFailure !== null && <ErrorNotice error={producer.sendFailure} />}
      {producer.cancelFailure !== null && <ErrorNotice error={producer.cancelFailure} />}
      <ProducerComposer
        value={producer.draft}
        onChange={producer.setDraft}
        onSend={() => producer.submit(producer.draft)}
        pending={producer.sendPending}
        busy={producer.running}
        blockers={producer.blockers}
        models={producer.models}
        model={producer.selectedModel}
        onModelChange={producer.setModel}
        activeEngine="claude-cli"
        placeholder={t('pieceProducer.placeholder')}
      />
    </section>
  );
}
