import { artifactUrl } from '../../api/artifact-url';
import type { SocialScheduleItem, YoutubeScheduleEntry } from '../../api/social-types';
import { socialFileUrl } from '../../api/social-view';
import { useT } from '../../i18n/language-context';

const MEDIA_FRAME_CLASS = 'max-h-[360px] rounded-[10px] border border-[var(--cl-line)] bg-black object-contain';

function isImage(file: string): boolean {
  return /\.(png|jpe?g|webp)$/iu.test(file);
}

export function YoutubeEntryMedia({ entry }: { entry: YoutubeScheduleEntry }) {
  const t = useT();
  if (entry.file === null) {
    return null;
  }
  return (
    <video
      data-testid="planner-entry-video"
      src={artifactUrl(entry.slug, entry.file)}
      controls
      preload="metadata"
      aria-label={t('planner.item.media')}
      className={`w-full ${MEDIA_FRAME_CLASS}`}
    />
  );
}

export function SocialEntryMedia({ item }: { item: SocialScheduleItem }) {
  const t = useT();
  const piece = item.piece;
  const slides = piece === null ? [] : piece.files.filter(isImage);
  if (piece === null || slides.length === 0) {
    return null;
  }
  return (
    <div data-testid="planner-entry-slides" aria-label={t('planner.item.media')} className="flex gap-2 overflow-x-auto pb-1">
      {slides.map((file) => (
        <a key={file} href={socialFileUrl(piece.id, file)} target="_blank" rel="noreferrer" className="shrink-0">
          <img src={socialFileUrl(piece.id, file)} alt={piece.title} className={`h-[300px] w-auto ${MEDIA_FRAME_CLASS}`} />
        </a>
      ))}
    </div>
  );
}
