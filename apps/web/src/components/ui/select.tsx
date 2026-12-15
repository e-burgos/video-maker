import { Select as TucuSelect } from '@e-burgos/tucu-ui';
import type { SelectTypes } from '@e-burgos/tucu-ui';

import { useT } from '../../i18n/language-context';

export function Select({ placeholder, ...props }: SelectTypes) {
  const t = useT();
  return <TucuSelect {...props} placeholder={placeholder ?? t('common.selectOption')} />;
}
