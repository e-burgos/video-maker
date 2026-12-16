import type { PieceType } from './piece-type';
import type { ProjectMode } from './render-api-types';
import type { Language } from '../i18n/language';
import type { TranslationKey } from '../i18n/messages-en';
import type { GeneratedListing } from './render-api-types';

export const PRODUCER_RECIPE_IDS = ['tutorial', 'tutorial-vertical', 'product-ad', 'ad-spot'] as const;

export type ProducerRecipeId = (typeof PRODUCER_RECIPE_IDS)[number];

export type ProducerRecipe = {
  id: ProducerRecipeId;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  pieceType?: PieceType;
};

export const PRODUCER_RECIPES: readonly ProducerRecipe[] = [
  {
    id: 'tutorial',
    labelKey: 'producer.recipe.tutorial.label',
    descriptionKey: 'producer.recipe.tutorial.description',
  },
  {
    id: 'tutorial-vertical',
    labelKey: 'producer.recipe.tutorial-vertical.label',
    descriptionKey: 'producer.recipe.tutorial-vertical.description',
  },
  {
    id: 'product-ad',
    labelKey: 'producer.recipe.product-ad.label',
    descriptionKey: 'producer.recipe.product-ad.description',
  },
];

export const GENERATIVE_RECIPES: readonly ProducerRecipe[] = [
  {
    id: 'ad-spot',
    labelKey: 'producer.recipe.ad-spot.label',
    descriptionKey: 'producer.recipe.ad-spot.description',
    pieceType: 'ad-spot',
  },
];

export function recipesForMode(mode: ProjectMode): readonly ProducerRecipe[] {
  return mode === 'generative' ? GENERATIVE_RECIPES : PRODUCER_RECIPES;
}

export const RECIPE_PROMPT_HOLE = /\[[^[\]]+\]/u;

export function recipePromptHasHole(prompt: string): boolean {
  return RECIPE_PROMPT_HOLE.test(prompt);
}

export type RecipePromptContext = {
  hasTimedScript: boolean;
};

export async function loadRecipePrompt(
  id: ProducerRecipeId,
  language: Language,
  context: RecipePromptContext = { hasTimedScript: false },
): Promise<string> {
  const { PRODUCER_RECIPE_PROMPTS, RECIPE_SCRIPT_SENTENCES } = await import('./producer-recipe-prompts');
  const sentence = RECIPE_SCRIPT_SENTENCES[language][context.hasTimedScript ? 'present' : 'missing'];
  return PRODUCER_RECIPE_PROMPTS[id][language].replace('{script}', sentence);
}

export const PRODUCER_SCRIPT_PATH = 'work/producer/script.txt';

export function hasProducerScript(generated: GeneratedListing | null): boolean {
  return generated !== null && generated.files.some((file) => file.path === PRODUCER_SCRIPT_PATH);
}
