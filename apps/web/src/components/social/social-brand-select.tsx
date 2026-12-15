import type { BrandSummary } from '../../api/brand-types';
import { useT } from '../../i18n/language-context';
import { FIELD_CLASS, FIELD_LABEL_CLASS } from '../ui/cl-controls';

export type SocialBrandSelectProps = {
  brands: readonly BrandSummary[];
  value: string | null;
  onChange: (brand: string) => void;
};

export function SocialBrandSelect({ brands, value, onChange }: SocialBrandSelectProps) {
  const t = useT();

  return (
    <label className="flex items-center gap-2">
      <span className={FIELD_LABEL_CLASS}>{t('social.brand.label')}</span>
      <select
        data-testid="social-brand-select"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className={FIELD_CLASS}
      >
        {brands.map((brand) => (
          <option key={brand.id} value={brand.id}>
            {brand.name}
          </option>
        ))}
      </select>
    </label>
  );
}
