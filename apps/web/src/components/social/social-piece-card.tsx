import { pieceImageFiles, socialFileUrl } from '../../api/social-view';
import type { SocialPiece } from '../../api/social-types';
import { useT, useTn } from '../../i18n/language-context';
import { SocialPieceStatusBadge } from './social-piece-status';

export type SocialPieceCardProps = {
  piece: SocialPiece;
  onOpen: (piece: SocialPiece) => void;
};

export function SocialPieceCard({ piece, onOpen }: SocialPieceCardProps) {
  const t = useT();
  const tn = useTn();
  const [thumbnail] = pieceImageFiles(piece.files);

  return (
    <button
      type="button"
      data-testid="social-piece-card"
      onClick={() => onOpen(piece)}
      className="focus-cl glass flex min-w-0 flex-col gap-2 rounded-[16px] p-3 text-left hover:border-[var(--cl-ink-3)]"
    >
      <div className="glass-sub grid aspect-square w-full place-items-center overflow-hidden rounded-[12px]">
        {thumbnail === undefined ? (
          <span className="text-xs text-[var(--cl-ink-3)]">{t('social.piece.noThumbnail')}</span>
        ) : (
          <img
            src={socialFileUrl(piece.id, thumbnail)}
            alt={piece.title}
            className="size-full object-contain"
            loading="lazy"
          />
        )}
      </div>
      <p className="m-0 truncate text-sm font-bold text-[var(--cl-ink)]">{piece.title}</p>
      <p className="m-0 text-xs text-[var(--cl-ink-2)]">
        {piece.format.label} · {tn('social.piece.slides', piece.content.slideCount)}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <SocialPieceStatusBadge status={piece.status} schedule={piece.schedule} />
        {piece.warnings.length > 0 && (
          <span data-testid="social-piece-warnings" className="text-xs text-[var(--tucu-state-orange-ink)]">
            {t('social.piece.warnings', { count: piece.warnings.length })}
          </span>
        )}
      </div>
    </button>
  );
}
