import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';

const INTERACTIVE_SELECTOR = [
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  '[role="menu"]',
  '[role="menuitem"]',
  '[role="dialog"]',
].join(',');

const ROW_SELECTOR = '[role="row"][data-testid="table-row"]';
const OVERFLOW_TOLERANCE_PX = 1;

export function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null;
}

function hasTextSelection(): boolean {
  return (window.getSelection()?.toString().length ?? 0) > 0;
}

function scrollerOf(wrapper: HTMLElement): HTMLElement | null | undefined {
  return wrapper.querySelector<HTMLElement>('[data-testid="table"]')?.parentElement;
}

function syncScrollFade(wrapper: HTMLElement): void {
  const scroller = scrollerOf(wrapper);
  if (!scroller) {
    return;
  }
  const overflowing = scroller.scrollWidth > scroller.clientWidth + OVERFLOW_TOLERANCE_PX;
  const atEnd = scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - OVERFLOW_TOLERANCE_PX;
  wrapper.dataset.scrollFade = String(overflowing && !atEnd);
}

function makeRowsFocusable(wrapper: HTMLElement): void {
  wrapper.querySelectorAll<HTMLElement>(ROW_SELECTOR).forEach((row) => {
    if (!row.hasAttribute('tabindex')) {
      row.setAttribute('tabindex', '0');
    }
  });
}

export function useFluidTableBehaviors(wrapperRef: RefObject<HTMLDivElement | null>, rowsAreClickable: boolean): void {
  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return undefined;
    }
    const refresh = () => {
      syncScrollFade(wrapper);
      if (rowsAreClickable) {
        makeRowsFocusable(wrapper);
      }
    };
    refresh();
    const syncFade = () => syncScrollFade(wrapper);
    wrapper.addEventListener('scroll', syncFade, true);
    const mutations = new MutationObserver(refresh);
    mutations.observe(wrapper, { childList: true, subtree: true });
    const resizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncFade);
    resizes?.observe(wrapper);
    return () => {
      wrapper.removeEventListener('scroll', syncFade, true);
      mutations.disconnect();
      resizes?.disconnect();
    };
  }, [wrapperRef, rowsAreClickable]);
}

export function useRowClick<Row>(onRowClick: ((row: Row) => void) | undefined) {
  const lastTarget = useRef<EventTarget | null>(null);

  const rememberTarget = useCallback((event: MouseEvent) => {
    lastTarget.current = event.target;
  }, []);

  const setCurrentRow = useMemo(() => {
    if (!onRowClick) {
      return undefined;
    }
    return (row: { original: Row }) => {
      if (isInteractiveTarget(lastTarget.current) || hasTextSelection()) {
        return;
      }
      onRowClick(row.original);
    };
  }, [onRowClick]);

  const activateFocusedRow = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (!onRowClick || (event.key !== 'Enter' && event.key !== ' ')) {
        return;
      }
      const target = event.target as HTMLElement;
      if (target.matches(ROW_SELECTOR)) {
        event.preventDefault();
        target.click();
      }
    },
    [onRowClick],
  );

  return { rememberTarget, setCurrentRow, activateFocusedRow };
}
