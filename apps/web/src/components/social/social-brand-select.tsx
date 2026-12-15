import type { BrandSummary } from '../../api/brand-types';
import { useT } from '../../i18n/language-context';
import { FIELD_LABEL_CLASS } from '../ui/cl-controls';
import { SearchSelect } from '../ui/search-select';

export type SocialBrandSelectProps = {
  brands: readonly BrandSummary[];
  value: string | null;
  onChange: (brand: string) => void;
  allLabel?: string;
  allValue?: string;
};

export function SocialBrandSelect({ brands, value, onChange, allLabel, allValue }: SocialBrandSelectProps) {
  const t = useT();

  return (
    <div className="flex items-center gap-2">
      <span className={FIELD_LABEL_CLASS}>{t('social.brand.label')}</span>
      <div className="w-56">
        <SearchSelect
          testId="social-brand-select"
          ariaLabel={t('social.brand.label')}
          options={[
            ...(allLabel === undefined || allValue === undefined ? [] : [{ value: allValue, name: allLabel }]),
            ...brands.map((brand) => ({ value: brand.id, name: brand.name })),
          ]}
          value={value}
          onChange={onChange}
          placeholder={t('social.brand.search')}
          noMatchesMessage={t('social.brand.noMatches')}
        />
      </div>
    </div>
  );
}
