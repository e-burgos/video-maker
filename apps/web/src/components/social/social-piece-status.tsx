import { StateBadge } from '@e-burgos/tucu-ui';

import type { SocialPieceStatus } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';

const STATUS_LABEL: Readonly<Record<SocialPieceStatus, TranslationKey>> = {
  draft: 'social.status.draft',
  'in-review': 'social.status.in-review',
  approved: 'social.status.approved',
};

const STATUS_TONE: Readonly<Record<SocialPieceStatus, 'neutral' | 'orange' | 'green'>> = {
  draft: 'neutral',
  'in-review': 'orange',
  approved: 'green',
};

export function SocialPieceStatusBadge({ status }: { status: SocialPieceStatus }) {
  const t = useT();

  return (
    <StateBadge tone={STATUS_TONE[status]} dot size="sm" data-testid="social-piece-status">
      {t(STATUS_LABEL[status])}
    </StateBadge>
  );
}
