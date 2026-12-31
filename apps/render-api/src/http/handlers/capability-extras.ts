import {
  GEMINI_IMAGE_MODELS,
  GEMINI_VIDEO_ASPECT_RATIOS,
  GEMINI_VIDEO_MAX_SECONDS,
  GEMINI_VIDEO_MIN_SECONDS,
  GEMINI_VIDEO_MODELS,
  GEMINI_VIDEO_RESOLUTIONS,
} from '../../gemini/gemini-catalog';
import { GEMINI_SECRET_NAME, readGeminiConfig, readGeminiSpendToday } from '../../gemini/gemini-settings';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { SOCIAL_FORMATS } from '../../social/social-formats';

export const PROJECT_MODE_RULES = {
  footage: 'Your own recordings (A-roll, B-roll, voice, logo) cut on a timeline: voice, montage and render jobs.',
  motion: 'Animated video from images and the brand kit: brief, storyboard (the user approves it) and video. Needs a brand.',
  '3d': 'Like motion, with three.js scenes (world3d, brand-reveal, cta). Needs a brand.',
  generative:
    'Realistic shots made with Gemini (3 to 15 s each, by the API key) that land in raw/broll and are cut like footage. Quote every shot first (quote_generative_shots, free), show the total and wait for the user yes to that amount before generating.',
} as const;

export async function describeCapabilityExtras(deps: RenderApiDependencies) {
  const config = readGeminiConfig(deps);
  const keyConfigured = (await deps.secretStore.get(GEMINI_SECRET_NAME).catch(() => null)) !== null;
  return {
    projectModeRules: PROJECT_MODE_RULES,
    social: {
      publishing: 'The studio only plans social pieces and videos and hands them off; only YouTube publishes by itself.',
      formats: SOCIAL_FORMATS.map((format) => ({
        id: format.id,
        network: format.network,
        label: format.label,
        purpose: format.purpose,
        widthPx: format.widthPx,
        heightPx: format.heightPx,
        minSlides: format.minSlides,
        maxSlides: format.maxSlides,
        output: format.output,
        captionMaxChars: format.captionMaxChars,
        maxHashtags: format.maxHashtags,
      })),
    },
    gemini: {
      keyConfigured,
      imageEngine: config.imageEngine,
      imageModel: config.imageModel,
      videoModel: config.videoModel,
      dailyBudgetUsd: config.dailyBudgetUsd,
      spentTodayUsd: readGeminiSpendToday(deps),
      imageModels: GEMINI_IMAGE_MODELS.map((model) => ({ id: model.id, label: model.label, usdPerImage: model.usdPerImage })),
      videoModels: GEMINI_VIDEO_MODELS.map((model) => ({ id: model.id, label: model.label, usdPerSecond: model.usdPerSecond })),
      videoShots: {
        minSeconds: GEMINI_VIDEO_MIN_SECONDS,
        maxSeconds: GEMINI_VIDEO_MAX_SECONDS,
        aspectRatios: GEMINI_VIDEO_ASPECT_RATIOS,
        resolutions: GEMINI_VIDEO_RESOLUTIONS,
      },
    },
  };
}
