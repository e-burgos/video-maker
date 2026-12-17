import { StateBadge } from '@e-burgos/tucu-ui';

import type { SocialBriefCast, SocialBriefStatus } from '../../api/social-types';
import { useT } from '../../i18n/language-context';
import { BRIEF_CAST_KEY, BRIEF_CAST_TONE, BRIEF_STATUS_KEY, BRIEF_STATUS_TONE } from './brief-labels';

export function BriefStatusBadge({ status }: { status: SocialBriefStatus }) {
  const t = useT();
  return (
    <StateBadge tone={BRIEF_STATUS_TONE[status]} dot size="sm" data-testid="brief-status">
      {t(BRIEF_STATUS_KEY[status])}
    </StateBadge>
  );
}

export function BriefCastBadge({ cast }: { cast: SocialBriefCast | null }) {
  const t = useT();
  return cast === null ? (
    <StateBadge tone="neutral" size="sm" data-testid="brief-cast">
      {t('brief.cast.none')}
    </StateBadge>
  ) : (
    <StateBadge tone={BRIEF_CAST_TONE[cast]} size="sm" data-testid="brief-cast" data-cast={cast}>
      {t(BRIEF_CAST_KEY[cast])}
    </StateBadge>
  );
}
