export { fitBeatGrid } from './beats/fit-beat-grid';
export type { BeatGrid, FitBeatGridOptions } from './beats/fit-beat-grid';
export { parseHyperframesBeats } from './beats/parse-hyperframes-beats';
export type { Onset } from './beats/parse-hyperframes-beats';

export { isMotionStudioError, MotionStudioError } from './errors/motion-studio-error';
export type { MotionStudioErrorCode } from './errors/motion-studio-error';

export { parseMotionScript } from './script/motion-script';
export type { MotionScene, MotionScript, MotionSfx } from './script/motion-script';

export { composeTemplate, MOTION_MUSIC_TRACK_VOLUME, templateValues, WHOOSH_LEAD, wordTime } from './template/compose-template';
export type { MotionTimeline, SceneWords, SpokenWord } from './template/motion-timeline';

export { buildDuckAutomation } from './timeline/build-duck-automation';
export { buildSegmentedAutomation } from './timeline/build-segmented-automation';
export type { SegmentedOptions } from './timeline/build-segmented-automation';
export type { AutomationPoint, DuckOptions, VolumeAutomation } from './timeline/build-duck-automation';
export { DEFAULT_VO_LEAD_IN, DEFAULT_VO_TAIL, layoutScenes } from './timeline/layout-scenes';
export type { LayoutOptions, SceneSlot } from './timeline/layout-scenes';

export { intelligibilityScore, normalizeWords } from './voice/intelligibility-score';
export { pickBestTake } from './voice/pick-best-take';
export type { BestTakeOptions, BestTakePorts, HeardWord, TakeAttempt, TakeTranscript } from './voice/pick-best-take';
export { wavDurationSec } from './voice/wav-duration';

export { activeDeviceIds, BrandManifestSchema, brandImageCaption, brandImageFile, parseBrandManifest } from './brand/brand-manifest';
export type { BrandManifest } from './brand/brand-manifest';
export {
  brandTrackSourcePath,
  collectBrandMusic,
  INHERITED_MUSIC_FILE_PREFIX,
  isLocalMusicFile,
  isLocalMusicTrackFile,
  LOCAL_MUSIC_DIRECTORY,
  LOCAL_MUSIC_FILE_PREFIX,
  LOCAL_MUSIC_LIST_FILE,
  localMusicDirectory,
  MUSIC_VIDEO_TYPES,
  parseInheritedMusicFile,
  parseLocalMusicList,
  resolveBrandTrackSource,
  trackFitsVideoType,
  withInheritedMusic,
  withLocalMusic,
} from './brand/brand-music';
export type { BrandMusicReaders, BrandMusicSource, BrandTrack, InheritedMusicFile, MusicVideoType } from './brand/brand-music';
export { brandCss, effectiveBrandTokens, parseCssTokens } from './brand/brand-css';
export { deriveBrandTokens, tokensToCss } from './brand/derive-brand-tokens';
export type { BrandPalette, BrandTypography } from './brand/derive-brand-tokens';
export { brandCssFile, brandIsotipo, BRAND_TOKEN_NAME, YOUTUBE_CHANNEL_REFERENCE } from './brand/brand-manifest';
export { BRAND_ASSET_DIR, brandImageUrl, composeStoryboard, MOTION_COMPOSITION_ID, RUNTIME_ASSET_DIR, storyboardImages, storyboardSceneImageRefs } from './compose/compose-storyboard';
export type { ComposedStoryboard, ScriptDocument } from './compose/compose-storyboard';
export { renderScene } from './scenes/render-scene';
export type { SceneContext } from './scenes/scene-html';
export { formatIssuePath, motionStoryboardJsonSchema, parseMotionStoryboard } from './storyboard/parse-motion-storyboard';
export { ImageBoxSchema, describeMeasuredBox, isMeasuredBox } from './storyboard/image-box';
export type { ImageBox } from './storyboard/image-box';
export { ANIMATION_NAMES, ICON_NAMES, MotionSceneSchema, MotionStoryboardSchema, OBJECT3D_MOTIONS, OBJECT3D_SHAPES, SCENE_CAMERAS, SCENE_EXITS, SCENE_KINDS, TITLE_STYLES } from './storyboard/motion-storyboard.schema';
export type { IconName, MotionChip, MotionSceneKind, MotionScreen, MotionStoryboard, MotionStoryboardScene, MotionVisual, SceneOf } from './storyboard/motion-storyboard.schema';

export { buildAutoStoryboardRequest } from './auto/build-auto-storyboard-request';
export type { AutoStoryboardOptions, AutoStoryboardRequest, StoryboardVideoMode } from './auto/build-auto-storyboard-request';
export type { MeasuredBoxNotice } from './auto/brief-boxes';
export { applyBriefBoxes, BOX_MATCH_TOLERANCE, checkStoryboardBoxes, listMeasuredBoxes } from './auto/brief-boxes';
export { checkStoryboardAgainstBrief, enforceBrief } from './auto/check-storyboard-against-brief';
export type { StoryboardIssue } from './auto/check-storyboard-against-brief';
export { generateMotionStoryboard } from './auto/generate-motion-storyboard';
export type { AskResponse, AskStoryboardAgent, AskUsage, GeneratedStoryboard } from './auto/generate-motion-storyboard';
export { briefImageRef, MotionBriefSchema, parseMotionBrief } from './auto/motion-brief';
export type { MotionBrief } from './auto/motion-brief';
export { SCENE_GUIDE } from './auto/scene-guide';

export { autoStoryboard } from './pipeline/auto-storyboard';
export type { AutoStoryboardResult } from './pipeline/auto-storyboard';
export { composeFromStoryboard } from './pipeline/compose-from-storyboard';
export { composeProject } from './pipeline/compose-project';
export { initFromTemplate } from './pipeline/init-from-template';
export { joinPath } from './pipeline/join-path';
export { planProject } from './pipeline/plan-project';
export type { MotionPipelinePorts, RenderRequest } from './pipeline/ports';
export { renderProject } from './pipeline/render-project';
export { truncateCompositionDuration } from './pipeline/sample-composition';
export type { RenderProjectOptions } from './pipeline/render-project';
export { voiceProject } from './pipeline/voice-project';
export type { VoicedLine, VoiceProjectOptions, VoiceProjectResult } from './pipeline/voice-project';
export { HYPERFRAMES_VERSION, hyperframesInvocation } from './pipeline/hyperframes-invocation';
export type { HyperframesInvocation, HyperframesInvocationInput } from './pipeline/hyperframes-invocation';
export {
  parseSfxBank,
  pickSfxVariant,
  SFX_BANK_DIRECTORY,
  SFX_BANK_MANIFEST,
  SFX_KINDS,
  SfxBankSchema,
  sfxBankDirectory,
  sfxFilePath,
  sfxOfKind,
} from './sfx/sfx-bank';
export type { SfxBank, SfxEntry, SfxKind } from './sfx/sfx-bank';
