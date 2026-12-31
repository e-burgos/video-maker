import { StateBadge } from '@e-burgos/tucu-ui';

import { formatScheduleMoment } from '../../api/format-updated-at';
import type { SocialPieceStatus } from '../../api/social-types';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

type BadgeTone = 'neutral' | 'orange' | 'green' | 'teal' | 'purple';

export type PieceScheduleState = {
  scheduledAt: string;
  status: string;
};

const STATUS_LABEL: Readonly<Record<SocialPieceStatus, TranslationKey>> = {
  draft: 'social.status.draft',
  'in-review': 'social.status.in-review',
  approved: 'social.status.approved',
};

const STATUS_TONE: Readonly<Record<SocialPieceStatus, BadgeTone>> = {
  draft: 'neutral',
  'in-review': 'orange',
  approved: 'green',
};

const SCHEDULE_LABEL: Readonly<Record<string, TranslationKey>> = {
  planned: 'social.status.planned',
  scheduled: 'social.status.scheduled',
  published: 'social.status.published',
};

const SCHEDULE_TONE: Readonly<Record<string, BadgeTone>> = {
  planned: 'purple',
  scheduled: 'teal',
  published: 'green',
};

function activeSchedule(schedule: PieceScheduleState | null | undefined): PieceScheduleState | null {
  return schedule !== null && schedule !== undefined && SCHEDULE_LABEL[schedule.status] !== undefined ? schedule : null;
}

export function SocialPieceStatusBadge({
  status,
  schedule,
}: {
  status: SocialPieceStatus;
  schedule?: PieceScheduleState | null;
}) {
  const t = useT();
  const { language } = useLanguage();
  const active = activeSchedule(schedule);
  const tone = active === null ? STATUS_TONE[status] : (SCHEDULE_TONE[active.status] ?? 'neutral');
  const label =
    active === null
      ? t(STATUS_LABEL[status])
      : t(SCHEDULE_LABEL[active.status] as TranslationKey, { when: formatScheduleMoment(Date.parse(active.scheduledAt), language) });

  return (
    <StateBadge tone={tone} dot size="sm" data-testid="social-piece-status">
      {label}
    </StateBadge>
  );
}
