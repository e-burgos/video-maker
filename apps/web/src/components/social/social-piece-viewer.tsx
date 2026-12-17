import { useState } from 'react';

import { pieceDocumentFile, pieceImageFiles, socialFileUrl, splitComposedCaption } from '../../api/social-view';
import type { SocialPiece, SocialPieceText } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { Modal } from '../modal';
import {
  DANGER_BUTTON_SMALL_CLASS,
  HINT_TEXT_CLASS,
  LINK_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXTAREA_CLASS,
  WARNING_LIST_CLASS,
} from '../ui/cl-controls';
import { SocialPieceStatusBadge } from './social-piece-status';
import { SocialPiecePlanner } from './social-piece-planner';
import { SocialSlideLightbox } from './social-slide-lightbox';

export type SocialPieceViewerActions = {
  busy: boolean;
  rendering: boolean;
  savingText: boolean;
  onSaveText: (piece: SocialPiece, text: SocialPieceText) => void;
  onRender: (piece: SocialPiece) => void;
  onApprove: (piece: SocialPiece) => void;
  onDelete: (piece: SocialPiece) => void;
  onScheduled: () => void;
};

export type SocialPieceViewerProps = {
  piece: SocialPiece;
  actions: SocialPieceViewerActions;
  onClose: () => void;
};

function TextBlock({ label, text, testId }: { label: string; text: string; testId: string }) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{label}</h3>
      <p data-testid={testId} className="glass-sub m-0 whitespace-pre-wrap rounded-[12px] p-3 text-sm text-[var(--cl-ink)]">
        {text}
      </p>
    </section>
  );
}

function EditableText({ label, value, onChange, testId, rows }: { label: string; value: string; onChange: (value: string) => void; testId: string; rows: number }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{label}</span>
      <textarea data-testid={testId} value={value} rows={rows} onChange={(event) => onChange(event.target.value)} className={`${TEXTAREA_CLASS} w-full resize-y leading-relaxed`} />
    </label>
  );
}

function PieceTextEditor({ piece, actions }: { piece: SocialPiece; actions: SocialPieceViewerActions }) {
  const t = useT();
  const [caption, setCaption] = useState(piece.composedCaption);
  const [altText, setAltText] = useState(piece.content.altText ?? '');
  const dirty = caption !== piece.composedCaption || altText !== (piece.content.altText ?? '');

  function save() {
    const split = splitComposedCaption(caption);
    actions.onSaveText(piece, { ...split, altText: altText.trim() === '' ? null : altText.trim() });
  }

  return (
    <section className="flex flex-col gap-3">
      <EditableText label={t('social.viewer.caption')} value={caption} onChange={setCaption} testId="social-piece-caption" rows={12} />
      <EditableText label={t('social.viewer.altText')} value={altText} onChange={setAltText} testId="social-piece-alt-text" rows={3} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <span className={HINT_TEXT_CLASS}>{piece.status === 'approved' ? t('social.viewer.saveTextReapprove') : t('social.viewer.saveTextHint')}</span>
        <button type="button" data-testid="social-piece-save-text" disabled={!dirty || actions.busy} onClick={save} className={SECONDARY_BUTTON_CLASS}>
          {actions.savingText ? t('social.viewer.savingText') : t('social.viewer.saveText')}
        </button>
      </div>
    </section>
  );
}

function PieceFiles({ piece }: { piece: SocialPiece }) {
  const t = useT();
  const images = pieceImageFiles(piece.files);
  const document = pieceDocumentFile(piece.files);
  const [zoomed, setZoomed] = useState<number | null>(null);
  const sources = images.map((file) => socialFileUrl(piece.id, file));

  if (piece.files.length === 0) {
    return <p className={HINT_TEXT_CLASS}>{piece.renderUpToDate ? t('social.piece.notRendered') : t('social.piece.outdated')}</p>;
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{t('social.viewer.slides')}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {images.map((file, index) => (
          <button
            key={file}
            type="button"
            data-testid="social-piece-slide-open"
            aria-label={t('social.viewer.enlarge', { index: index + 1 })}
            onClick={() => setZoomed(index)}
            className="focus-cl cursor-zoom-in rounded-[12px] p-0 transition-transform hover:scale-[1.02]"
          >
            <img
              data-testid="social-piece-slide"
              src={sources[index]}
              alt={t('social.viewer.slideAlt', { index: index + 1, title: piece.title })}
              className="glass-sub w-full rounded-[12px] object-contain"
              loading="lazy"
            />
          </button>
        ))}
      </div>
      {zoomed !== null && (
        <SocialSlideLightbox sources={sources} index={zoomed} title={piece.title} onIndexChange={setZoomed} onClose={() => setZoomed(null)} />
      )}
      {document !== null && (
        <a
          data-testid="social-piece-pdf"
          href={socialFileUrl(piece.id, document)}
          target="_blank"
          rel="noreferrer"
          className={LINK_CLASS}
        >
          {t('social.viewer.pdf')}
        </a>
      )}
    </section>
  );
}

export function SocialPieceViewer({ piece, actions, onClose }: SocialPieceViewerProps) {
  const t = useT();
  const approved = piece.status === 'approved';

  return (
    <Modal
      title={piece.title}
      testId="social-piece-viewer"
      wide
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            data-testid="social-piece-delete"
            disabled={actions.busy}
            onClick={() => actions.onDelete(piece)}
            className={DANGER_BUTTON_SMALL_CLASS}
          >
            {t('social.action.delete')}
          </button>
          <button
            type="button"
            data-testid="social-piece-render"
            disabled={actions.busy}
            onClick={() => actions.onRender(piece)}
            className={SECONDARY_BUTTON_CLASS}
          >
            {actions.rendering ? t('social.action.rendering') : t('social.action.render')}
          </button>
          <button
            type="button"
            data-testid="social-piece-approve"
            disabled={actions.busy || approved || !piece.renderUpToDate || piece.files.length === 0}
            onClick={() => actions.onApprove(piece)}
            className={PRIMARY_BUTTON_CLASS}
          >
            {t('social.action.approve')}
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <SocialPieceStatusBadge status={piece.status} schedule={piece.schedule} />
        <span className="text-xs text-[var(--cl-ink-2)]">{piece.format.label}</span>
      </div>
      {piece.warnings.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{t('social.viewer.warnings')}</h3>
          <ul data-testid="social-piece-warning-list" className={WARNING_LIST_CLASS}>
            {piece.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </section>
      )}
      <PieceFiles piece={piece} />
      {approved && piece.renderUpToDate && <SocialPiecePlanner piece={piece} onScheduled={actions.onScheduled} />}
      <PieceTextEditor key={piece.updatedAt} piece={piece} actions={actions} />
      {piece.content.firstComment !== null && (
        <TextBlock label={t('social.viewer.firstComment')} text={piece.content.firstComment} testId="social-piece-first-comment" />
      )}
    </Modal>
  );
}
