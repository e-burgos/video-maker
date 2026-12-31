import { StateBadge } from '@e-burgos/tucu-ui';
import { Link } from 'react-router-dom';

import { assetRoleCopy, isKnownAssetRole } from '../api/asset-roles';
import { loadRecipePrompt, recipesForMode } from '../api/producer-recipes';
import type { ProducerRecipe } from '../api/producer-recipes';
import type { PieceType } from '../api/piece-type';
import { ASSET_ROLES } from '../api/render-api-types';
import type { AssetListing } from '../api/render-api-types';
import { useLanguage, useT, useTn } from '../i18n/language-context';
import type { TranslateFn } from '../i18n/language-context';
import type { TranslationKey } from '../i18n/messages-en';

export type ProducerWelcomeProps = {
  slug: string;
  assets: AssetListing | null;
  onDraft: (text: string) => void;
  hasTimedScript?: boolean;
  compact?: boolean;
  mode?: 'footage' | 'motion' | 'generative';
  hasVideo?: boolean;
  onPieceType?: (pieceType: PieceType) => void;
};

export type InventoryEntry = {
  role: string;
  count: number;
};

export const STARTER_KEYS_WITH_MATERIAL = [
  'producer.starter.platform',
  'producer.starter.script',
  'producer.starter.narrate',
  'producer.starter.short',
] as const satisfies readonly TranslationKey[];

export const STARTER_KEYS_WITHOUT_MATERIAL = [
  'producer.starter.platform',
  'producer.starter.freeFootage',
] as const satisfies readonly TranslationKey[];

export const MOTION_EXAMPLE_KEYS = [
  'motion.workspace.example.music',
  'motion.workspace.example.title',
  'motion.workspace.example.voice',
  'motion.workspace.example.redo',
] as const satisfies readonly TranslationKey[];

export const MOTION_FIRST_KEYS = [
  'motion.workspace.example.reel',
  'motion.workspace.example.pain',
  'motion.workspace.example.options',
] as const satisfies readonly TranslationKey[];

function MotionWelcome({ onDraft, hasVideo }: { onDraft: (text: string) => void; hasVideo: boolean }) {
  const t = useT();
  const examples = hasVideo ? MOTION_EXAMPLE_KEYS : MOTION_FIRST_KEYS;

  return (
    <div data-testid="producer-welcome" data-mode="motion" className="glass-sub space-y-3 rounded-[14px] p-4">
      <p className="text-sm font-semibold text-[var(--cl-ink)]">{t(hasVideo ? 'motion.workspace.intro' : 'motion.workspace.introNew')}</p>
      <ul data-testid="motion-examples" className="flex flex-wrap gap-2">
        {examples.map((key) => (
          <li key={key}>
            <button
              type="button"
              onClick={() => onDraft(t(key))}
              className="focus-cl glass-thin rounded-full px-3 py-1.5 text-xs font-medium text-[var(--cl-ink)] hover:border-[var(--cl-ink-3)]"
            >
              {t(key)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function inventoryOf(assets: AssetListing | null): InventoryEntry[] {
  if (assets === null) {
    return [];
  }

  const counts = new Map<string, number>();
  for (const asset of assets.assets) {
    counts.set(asset.role, (counts.get(asset.role) ?? 0) + 1);
  }

  const known = ASSET_ROLES.filter((role) => counts.has(role)).map((role) => ({
    role: role as string,
    count: counts.get(role) as number,
  }));
  const extra = [...counts.keys()]
    .filter((role) => !(ASSET_ROLES as readonly string[]).includes(role))
    .sort()
    .map((role) => ({ role, count: counts.get(role) as number }));

  return [...known, ...extra];
}

function inventoryLabel(role: string, t: TranslateFn): string {
  return isKnownAssetRole(role) ? t(assetRoleCopy(role).shortNameKey) : role;
}

export function ProducerWelcome({
  slug,
  assets,
  onDraft,
  hasTimedScript = false,
  compact = false,
  mode = 'footage',
  hasVideo = true,
  onPieceType,
}: ProducerWelcomeProps) {
  const t = useT();
  const tn = useTn();
  const { language } = useLanguage();
  const inventory = inventoryOf(assets);
  const hasMaterial = inventory.length > 0;
  const starterKeys = hasMaterial ? STARTER_KEYS_WITH_MATERIAL : STARTER_KEYS_WITHOUT_MATERIAL;
  const recipes = recipesForMode(mode === 'motion' ? 'footage' : mode);

  async function draftRecipe(recipe: ProducerRecipe) {
    onDraft(await loadRecipePrompt(recipe.id, language, { hasTimedScript }));
    if (recipe.pieceType !== undefined) {
      onPieceType?.(recipe.pieceType);
    }
  }

  if (mode === 'motion') {
    return <MotionWelcome onDraft={onDraft} hasVideo={hasVideo} />;
  }

  if (compact) {
    return (
      <div
        data-testid="producer-welcome"
        data-compact="true"
        className="glass-sub space-y-2 rounded-[14px] p-3"
      >
        <p className="text-sm font-semibold text-[var(--cl-ink)]">{t('producer.welcomeTitle')}</p>
        <ul data-testid="producer-recipes" className="flex flex-wrap gap-2">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <button
                type="button"
                data-recipe={recipe.id}
                title={t(recipe.descriptionKey)}
                onClick={() => void draftRecipe(recipe)}
                className="focus-cl rounded-full border border-[var(--tucu-state-teal-line)] bg-[var(--tucu-state-teal-soft)] px-3 py-1 text-xs font-semibold text-[var(--tucu-state-teal-ink)]"
              >
                {t(recipe.labelKey)}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div
      data-testid="producer-welcome"
      className="space-y-5"
    >
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[var(--cl-ink)]">{t('producer.welcomeTitle')}</h2>
        <p className="mt-1 text-sm text-[var(--cl-ink-2)]">{t('producer.welcomeBody', { slug })}</p>
      </div>

      <div data-testid="producer-inventory" className="space-y-2">
        <p className="font-data text-[11px] font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">
          {t('producer.inventoryHeading')}
        </p>
        {hasMaterial ? (
          <ul className="flex flex-wrap gap-2">
            {inventory.map((entry) => (
              <li key={entry.role} data-role={entry.role}>
                <StateBadge tone="green" dot size="sm">
                  {inventoryLabel(entry.role, t)} · {tn('workspace.material.fileCount', entry.count)}
                </StateBadge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--tucu-state-orange-ink)]">
            {t('producer.noMaterialBefore')}{' '}
            <Link
              to={`/projects/${encodeURIComponent(slug)}/library`}
              className="focus-cl rounded text-[var(--cl-action-text)] underline hover:text-[var(--cl-action-hover)]"
            >
              {t('producer.noMaterialLink')}
            </Link>{' '}
            {t('producer.noMaterialAfter')}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <p className="font-data text-[11px] font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">
          {t('producer.recipesHeading')}
        </p>
        <ul data-testid="producer-recipes" className="grid gap-2 sm:grid-cols-3">
          {recipes.map((recipe) => (
            <li
              key={recipe.id}
              className="glass-sub flex flex-col items-start gap-1.5 rounded-[14px] p-3"
            >
              <button
                type="button"
                data-recipe={recipe.id}
                title={t(recipe.descriptionKey)}
                onClick={() => void draftRecipe(recipe)}
                className="focus-cl rounded-full border border-[var(--tucu-state-teal-line)] bg-[var(--tucu-state-teal-soft)] px-3 py-1 text-xs font-semibold text-[var(--tucu-state-teal-ink)]"
              >
                {t(recipe.labelKey)}
              </button>
              <details className="group">
                <summary className="cursor-pointer list-none">
                  <p className="line-clamp-2 text-xs text-[var(--cl-ink-2)] group-open:line-clamp-none">
                    {t(recipe.descriptionKey)}
                  </p>
                  <span className="text-[11px] font-semibold text-[var(--cl-action-text)]">
                    {t('workspace.recipes.toggle')}
                  </span>
                </summary>
              </details>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <p className="font-data text-[11px] font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">
          {t('producer.startersHeading')}
        </p>
        <ul data-testid="producer-starters" className="flex flex-wrap gap-2">
          {starterKeys.map((starterKey) => {
            const suggestion = t(starterKey);
            return (
              <li key={starterKey}>
                <button
                  type="button"
                  onClick={() => onDraft(suggestion)}
                  className="focus-cl glass-thin rounded-full px-3 py-1.5 text-xs font-medium text-[var(--cl-ink)] hover:border-[var(--cl-ink-3)]"
                >
                  {suggestion.trim()}
                  {suggestion.endsWith(' ') ? '…' : ''}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-[var(--cl-ink-3)]">
          {t('producer.startersHint')}{' '}
          <Link to="/learn?tab=guide" className="focus-cl rounded text-[var(--cl-action-text)] underline hover:text-[var(--cl-action-hover)]">
            {t('guide.howDoesThisWork')}
          </Link>
        </p>
      </div>
    </div>
  );
}
