import { ANIMATION_NAMES, SCENE_KINDS } from '@video-maker/motion-graphics/catalog';

export interface StudioCatalogGap {
  readonly missingAnimations: readonly string[];
  readonly missingSceneKinds: readonly string[];
  readonly hint: string;
}

function listOf(record: Record<string, unknown> | undefined, key: string): readonly string[] {
  const value = record?.[key];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function missingFrom(known: readonly string[], offered: readonly string[]): string[] {
  const available = new Set(offered);
  return known.filter((name) => !available.has(name));
}

export function studioCatalogGap(capabilities: unknown, studioVersion: string): StudioCatalogGap | null {
  const motion = (capabilities as { motion?: Record<string, unknown> } | null)?.motion;
  if (motion === undefined) return null;
  const missingAnimations = missingFrom(ANIMATION_NAMES, listOf(motion, 'animations'));
  const missingSceneKinds = missingFrom(SCENE_KINDS, listOf(motion, 'sceneKinds'));
  if (missingAnimations.length === 0 && missingSceneKinds.length === 0) return null;
  return {
    missingAnimations,
    missingSceneKinds,
    hint: `The studio (version ${studioVersion}) is older than this MCP: it cannot use ${[...missingAnimations, ...missingSceneKinds].join(', ')}. Ask the user to update the Video Maker app, or use only what get_capabilities lists.`,
  };
}
