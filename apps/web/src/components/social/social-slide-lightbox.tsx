import { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useT } from '../../i18n/language-context';

export type SocialSlideLightboxProps = {
  sources: readonly string[];
  index: number;
  title: string;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

const NAV_CLASS =
  'focus-cl glass-sub grid size-11 shrink-0 place-items-center rounded-full text-xl text-[var(--cl-ink)] disabled:opacity-30';

export function SocialSlideLightbox({ sources, index, title, onIndexChange, onClose }: SocialSlideLightboxProps) {
  const t = useT();
  const last = sources.length - 1;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
      if (event.key === 'ArrowLeft' && index > 0) {
        onIndexChange(index - 1);
      }
      if (event.key === 'ArrowRight' && index < last) {
        onIndexChange(index + 1);
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [index, last, onClose, onIndexChange]);

  return createPortal(
    <div
      data-testid="social-slide-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t('social.viewer.slideAlt', { index: index + 1, title })}
      className="fixed inset-0 z-[60] flex items-center justify-center gap-3 bg-black/85 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <button type="button" data-testid="social-slide-prev" aria-label={t('social.viewer.previous')} disabled={index === 0} onClick={() => onIndexChange(index - 1)} className={NAV_CLASS}>
        ‹
      </button>
      <figure className="m-0 flex max-h-full min-w-0 flex-col items-center gap-2">
        <img
          data-testid="social-slide-large"
          src={sources[index]}
          alt={t('social.viewer.slideAlt', { index: index + 1, title })}
          className="max-h-[86vh] max-w-full rounded-[12px] object-contain shadow-[var(--tucu-shadow-float)]"
        />
        <figcaption className="text-xs text-white/80">{t('social.viewer.slideCount', { index: index + 1, total: sources.length })}</figcaption>
      </figure>
      <button type="button" data-testid="social-slide-next" aria-label={t('social.viewer.next')} disabled={index === last} onClick={() => onIndexChange(index + 1)} className={NAV_CLASS}>
        ›
      </button>
      <button
        type="button"
        data-testid="social-slide-lightbox-close"
        aria-label={t('modal.close')}
        onClick={onClose}
        className="focus-cl glass-sub absolute right-4 top-4 grid size-9 place-items-center rounded-[10px] text-[var(--cl-ink)]"
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
