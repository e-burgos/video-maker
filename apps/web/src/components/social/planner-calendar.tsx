import type { CalendarEntry } from '../../api/social-types';
import { formatDayHeader, formatWeekday } from '../../api/social-view';
import type { CalendarView } from '../../api/social-view';
import type { Language } from '../../i18n/language';
import { useT } from '../../i18n/language-context';
import { HINT_TEXT_CLASS } from '../ui/cl-controls';
import { PlannerEntryChip } from './planner-entry-chip';

export type PlannerCalendarProps = {
  view: CalendarView;
  days: readonly string[];
  today: string;
  anchor: string;
  language: Language;
  entries: ReadonlyMap<string, CalendarEntry[]>;
  onOpen: (entry: CalendarEntry) => void;
  onPlanDay?: (day: string) => void;
};

function DayCell({
  day,
  dimmed,
  isToday,
  language,
  entries,
  onOpen,
  onPlanDay,
}: {
  day: string;
  dimmed: boolean;
  isToday: boolean;
  language: Language;
  entries: readonly CalendarEntry[];
  onOpen: (entry: CalendarEntry) => void;
  onPlanDay?: (day: string) => void;
}) {
  const t = useT();
  const tone = isToday ? 'border-[var(--cl-action-fill)]' : '';
  return (
    <div
      data-testid="planner-day"
      data-day={day}
      data-today={isToday}
      className={`glass-sub flex min-h-24 min-w-0 flex-col gap-1 rounded-[12px] border p-1.5 ${tone} ${dimmed ? 'opacity-50' : ''}`}
    >
      <div className="flex items-center justify-between gap-1">
        <p className="font-data m-0 text-[11px] font-semibold text-[var(--cl-ink-2)]">{formatDayHeader(day, language)}</p>
        {onPlanDay !== undefined && (
          <button
            type="button"
            data-testid="planner-day-add"
            aria-label={t('planner.day.add', { day: formatDayHeader(day, language) })}
            title={t('planner.day.add', { day: formatDayHeader(day, language) })}
            onClick={() => onPlanDay(day)}
            className="focus-cl grid size-5 place-items-center rounded-[6px] text-xs font-bold text-[var(--cl-ink-3)] hover:bg-[var(--tucu-glass-sub-line)] hover:text-[var(--cl-ink)]"
          >
            +
          </button>
        )}
      </div>
      {entries.map((entry) => (
        <PlannerEntryChip key={`${entry.kind}-${entry.id}`} entry={entry} onOpen={onOpen} />
      ))}
    </div>
  );
}

export function PlannerCalendar({ view, days, today, anchor, language, entries, onOpen, onPlanDay }: PlannerCalendarProps) {
  const t = useT();

  return (
    <div data-testid="planner-calendar" data-view={view} className="flex flex-col gap-1.5">
      <div className="grid grid-cols-7 gap-1.5">
        {days.slice(0, 7).map((day) => (
          <p key={day} className="m-0 text-center text-[11px] font-semibold uppercase text-[var(--cl-ink-3)]">
            {formatWeekday(day, language)}
          </p>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => (
          <DayCell
            key={day}
            day={day}
            dimmed={view === 'month' && day.slice(0, 7) !== anchor.slice(0, 7)}
            isToday={day === today}
            language={language}
            entries={entries.get(day) ?? []}
            onOpen={onOpen}
            onPlanDay={onPlanDay}
          />
        ))}
      </div>
      <p className={HINT_TEXT_CLASS}>{t('planner.timeZone')}</p>
    </div>
  );
}
