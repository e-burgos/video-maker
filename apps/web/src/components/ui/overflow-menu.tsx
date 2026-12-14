import { LucideIcons } from '@e-burgos/tucu-ui';
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';

export type OverflowMenuItem = {
  id: string;
  label: string;
  testId: string;
  tone?: 'default' | 'danger';
  onSelect: () => void;
};

export type OverflowMenuProps = {
  triggerLabel: string;
  triggerTestId: string;
  menuTestId: string;
  items: readonly OverflowMenuItem[];
  className?: string;
  portal?: boolean;
};

const ITEM_BASE = 'focus-cl block w-full rounded-lg px-3 py-2 text-left text-xs font-medium';
const ITEM_TONE: Readonly<Record<NonNullable<OverflowMenuItem['tone']>, string>> = {
  default: 'text-[var(--cl-ink)] hover:bg-[color-mix(in_srgb,var(--cl-ink)_8%,transparent)]',
  danger: 'text-[var(--tucu-state-red-ink)] hover:bg-[var(--tucu-state-red-soft)]',
};

const MENU_ITEM_HEIGHT_PX = 36;
const MENU_GAP_PX = 6;

function floatingPosition(trigger: DOMRect, itemCount: number): CSSProperties {
  const menuHeight = itemCount * MENU_ITEM_HEIGHT_PX + 8;
  const fitsBelow = trigger.bottom + MENU_GAP_PX + menuHeight <= window.innerHeight;
  const right = Math.max(8, window.innerWidth - trigger.right);
  return fitsBelow
    ? { position: 'fixed', right, top: trigger.bottom + MENU_GAP_PX }
    : { position: 'fixed', right, bottom: window.innerHeight - trigger.top + MENU_GAP_PX };
}

export function OverflowMenu({ triggerLabel, triggerTestId, menuTestId, items, className = '', portal = false }: OverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState<CSSProperties>({});
  const container = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  function toggle(): void {
    if (!open && portal && container.current !== null) {
      setFloating(floatingPosition(container.current.getBoundingClientRect(), items.length));
    }
    setOpen((current) => !current);
  }

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function closeOnOutsidePointer(event: MouseEvent): void {
      const target = event.target as Node;
      const insideTrigger = container.current?.contains(target) === true;
      const insideMenu = menu.current?.contains(target) === true;
      if (!insideTrigger && !insideMenu) {
        setOpen(false);
      }
    }
    function closeOnViewportChange(): void {
      setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('mousedown', closeOnOutsidePointer);
    window.addEventListener('keydown', closeOnEscape);
    if (portal) {
      window.addEventListener('scroll', closeOnViewportChange, true);
      window.addEventListener('resize', closeOnViewportChange);
    }
    return () => {
      window.removeEventListener('mousedown', closeOnOutsidePointer);
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('scroll', closeOnViewportChange, true);
      window.removeEventListener('resize', closeOnViewportChange);
    };
  }, [open, portal]);

  const list = open ? (
    <ul
      ref={menu}
      data-testid={menuTestId}
      role="menu"
      style={portal ? floating : undefined}
      className={`glass-thick w-56 rounded-xl p-1 shadow-[var(--tucu-shadow-float)] ${portal ? 'z-[60]' : 'absolute right-0 top-full z-20 mt-1.5'}`}
    >
      {items.map((item) => (
        <li key={item.id} role="none">
          <button
            type="button"
            role="menuitem"
            data-testid={item.testId}
            onClick={() => {
              setOpen(false);
              item.onSelect();
            }}
            className={`${ITEM_BASE} ${ITEM_TONE[item.tone ?? 'default']}`}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  ) : null;

  return (
    <div ref={container} className={`relative z-10 ${className}`}>
      <button
        type="button"
        data-testid={triggerTestId}
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="focus-cl glass-sub grid size-8 place-items-center rounded-[10px] text-[var(--cl-ink-2)] hover:border-[var(--cl-ink-3)] hover:text-[var(--cl-ink)]"
      >
        <LucideIcons.MoreVertical aria-hidden size={16} />
      </button>
      {open && (portal ? createPortal(list, document.body) : list)}
    </div>
  );
}
