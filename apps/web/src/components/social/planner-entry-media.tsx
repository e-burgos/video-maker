import { artifactUrl } from '../../api/artifact-url';
import type { SocialScheduleItem, YoutubeScheduleEntry } from '../../api/social-types';
import { socialFileUrl } from '../../api/social-view';
import { useT } from '../../i18n/language-context';
import { POSTER_SECOND } from './social-video-card';

const MEDIA_FRAME_CLASS = 'max-h-[360px] rounded-[10px] border border-[var(--cl-line)] bg-black object-contain';

export const ENTRY_THUMBNAIL_CLASS = 'pointer-events-none h-24 w-full rounded-[6px] bg-black object-contain';

function isImage(file: string): boolean {
  return /\.(png|jpe?g|webp)$/iu.test(file);
}

function EntryVideo({ slug, file }: { slug: string; file: string | null }) {
  const t = useT();
  if (file === null) {
    return null;
  }
  return (
    <video
      data-testid="planner-entry-video"
      src={`${artifactUrl(slug, file)}#t=${String(POSTER_SECOND)}`}
      controls
      preload="metadata"
      aria-label={t('planner.item.media')}
      className={`w-full ${MEDIA_FRAME_CLASS}`}
    />
  );
}

export function YoutubeEntryMedia({ entry }: { entry: YoutubeScheduleEntry }) {
  return <EntryVideo slug={entry.slug} file={entry.file} />;
}

export function EntryVideoThumbnail({ slug, file }: { slug: string; file: string | null }) {
  if (file === null) {
    return null;
  }
  return (
    <video
      data-testid="planner-entry-video-thumbnail"
      src={`${artifactUrl(slug, file)}#t=${String(POSTER_SECOND)}`}
      muted
      playsInline
      preload="metadata"
      aria-hidden="true"
      className={ENTRY_THUMBNAIL_CLASS}
    />
  );
}

export function SocialEntryMedia({ item }: { item: SocialScheduleItem }) {
  const t = useT();
  const piece = item.piece;
  if (piece === null && item.video !== null) {
    return <EntryVideo slug={item.video.slug} file={item.video.file} />;
  }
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
