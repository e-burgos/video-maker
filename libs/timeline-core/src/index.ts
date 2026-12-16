export { OUTPUT_PRESETS, OutputFormatSchema, OutputPresetSchema, SafeZoneSchema } from './schemas/output-format.schema';
export type { OutputFormat, OutputPreset, SafeZone } from './schemas/output-format.schema';

export { MediaAssetSchema, MediaKindSchema } from './schemas/media-asset.schema';
export type { MediaAsset, MediaAssetAudio, MediaKind } from './schemas/media-asset.schema';

export {
  SegmentSchema,
  TranscriptionEngineSchema,
  TranscriptionSchema,
  WordSchema,
  normalizeTranscriptionWords,
} from './schemas/transcription.schema';
export type { Segment, Transcription, TranscriptionEngine, Word } from './schemas/transcription.schema';

export {
  BrollOverlayDecisionSchema,
  CaptionGroupDecisionSchema,
  CutDecisionSchema,
  DuckDecisionSchema,
  EditDecisionListSchema,
  EditDecisionSchema,
  KeepDecisionSchema,
  PunchInDecisionSchema,
  TransitionDecisionSchema,
} from './schemas/edit-decision-list.schema';
export type {
  BrollOverlayDecision,
  CaptionGroupDecision,
  CutDecision,
  CutReason,
  DuckDecision,
  EditDecision,
  EditDecisionList,
  KeepDecision,
  PunchInDecision,
  TransitionDecision,
} from './schemas/edit-decision-list.schema';

export {
  AudioMixPlanSchema,
  CHANNEL_LEVEL_MAX_DB,
  CHANNEL_LEVEL_MIN_DB,
  ChannelLevelsSchema,
  GainKeyframeSchema,
  MusicMixSettingsSchema,
  VideoSoundSettingsSchema,
  VoiceTargetSchema,
} from './schemas/audio-mix-plan.schema';
export type {
  AudioMixPlan,
  ChannelLevels,
  GainKeyframe,
  MusicMixSettings,
  VideoSoundSettings,
  VoiceTarget,
} from './schemas/audio-mix-plan.schema';

export {
  AudioClipSchema,
  CaptionClipSchema,
  CaptionStyleSchema,
  CaptionThemeSchema,
  DEFAULT_LOGO_BUMPER_BACKGROUND_COLOR,
  DEFAULT_LOGO_BUMPER_DURATION_MS,
  DEFAULT_LOGO_BUMPER_WIDTH_RATIO,
  HexColorSchema,
  BumperSfxCueSchema,
  BumperStyleSchema,
  LOGO_BUMPER_SFX_KINDS,
  LogoBumperSfxChoiceSchema,
  LogoBumperSfxKindSchema,
  MAX_BUMPER_SFX_CUES,
  LOGO_BUMPER_ANIMATIONS,
  LOGO_BUMPER_BACKGROUNDS,
  LOGO_BUMPER_REVEALS,
  LogoBumperAnimationSchema,
  LogoBumperBackgroundSchema,
  LogoBumperRevealSchema,
  LogoBumperSchema,
  MAX_LOGO_BUMPER_CAPTION_LENGTH,
  DELIVERY_KINDS,
  DeliveryContractSchema,
  LogoOverlaySchema,
  LogoPositionSchema,
  MAX_LOGO_BUMPER_DURATION_MS,
  MIN_LOGO_BUMPER_DURATION_MS,
  TimelineBumpersSchema,
  TimelineSchema,
  TimelineTransitionSchema,
  VideoClipSchema,
  ALL_TEXT_OVERLAY_VARIANTS,
  MAX_TEXT_OVERLAYS,
  MAX_TEXT_OVERLAY_DURATION_MS,
  MAX_TEXT_OVERLAY_EYEBROW_LENGTH,
  MAX_TEXT_OVERLAY_TEXT_LENGTH,
  MIN_TEXT_OVERLAY_DURATION_MS,
  TEXT_OVERLAY_KINDS,
  TEXT_OVERLAY_PLACEMENTS,
  TEXT_OVERLAY_VARIANTS,
  TextOverlayKindSchema,
  TextOverlayPlacementSchema,
  TextOverlaySchema,
  TextOverlayVariantSchema,
} from './schemas/timeline.schema';
export type {
  AudioClip,
  CaptionClip,
  CaptionTheme,
  DeliveryContract,
  DeliveryKind,
  BumperSfxCue,
  BumperStyle,
  LogoBumperSfxChoice,
  LogoBumperSfxKind,
  LogoBumper,
  LogoBumperAnimation,
  LogoBumperBackground,
  LogoBumperReveal,
  LogoOverlay,
  LogoPosition,
  Timeline,
  TimelineBumpers,
  TimelineTransition,
  VideoClip,
  TextOverlay,
  TextOverlayKind,
  TextOverlayPlacement,
  TextOverlayVariant,
} from './schemas/timeline.schema';

export {
  DEFAULT_MUSIC_REFERENCE_LUFS,
  MUSIC_NORMALIZATION_MAX_GAIN_DB,
  musicNormalizationGainDb,
} from './audio/music-normalization';

export {
  DEFAULT_VIDEO_SOUND_TARGET_LUFS,
  VIDEO_SOUND_NORMALIZATION_MAX_BOOST_DB,
  VIDEO_SOUND_NORMALIZATION_MAX_CUT_DB,
  videoSoundNormalizationGainDb,
} from './audio/video-sound-normalization';

export {
  isChannelSilenced,
  measuredVideoSoundLufs,
  NEUTRAL_CHANNEL_LEVELS,
  resolveChannelLevels,
  resolveVideoSoundTargetLufs,
  soundingVideoAssetIds,
  videoAssetsMissingSoundMeasurement,
  withMeasuredVideoSound,
} from './audio/channel-levels';

export type { AssetId, ClipId, DecisionId, Db, Fps, Frame, Lufs, Ms, Rounding, Scale } from './types/units';

export { framesToMs, msToFrames } from './units/units';

export { defaultFormat, safeZoneFor } from './format/format';

export { detectSilencesFromWords } from './silence/detect-silences';
export type { DetectSilencesOptions, SilenceRange } from './silence/detect-silences';

export { mergeSilences } from './silence/merge-silences';

export { pruneSilences } from './silence/prune-silences';
export type {
  CutRange,
  KeepRange,
  PruneSilencesOptions,
  PruneSilencesResult,
} from './silence/prune-silences';

export { planPunchIns } from './punch-in/plan-punch-ins';
export type { PunchInAnchor, PunchInOptions, PunchInPlan } from './punch-in/plan-punch-ins';

export { remapMsAfterCuts } from './timeline/remap-ms-after-cuts';

export { TimelineBuildError, buildTimeline } from './timeline/build-timeline';
export {
  LANDSCAPE_LOGO_WIDTH_RATIO,
  PORTRAIT_LOGO_WIDTH_RATIO,
  defaultLogoWidthRatio,
} from './timeline/logo-defaults';
export type { LogoInput, MusicInput, TimelineBuildErrorCode, VoiceInput } from './timeline/build-timeline';

export { assetReferenceIssues, timelineWarnings, validateTimeline } from './timeline/validate-timeline';
export type {
  TimelineIssue,
  TimelineIssueCode,
  TimelineValidationResult,
  TimelineWarning,
  TimelineWarningCode,
} from './timeline/validate-timeline';

export {
  introBumperFrames,
  logoBumperFrames,
  outroBumperFrames,
  timelineTotalFrames,
} from './timeline/bumper-frames';

export { groupWordsForCaptions, pickEmphasisIndex } from './captions/group-words-for-captions';
export type {
  CaptionGroupOptions,
  CaptionGroupPlan,
  TranscriptWord,
} from './captions/group-words-for-captions';

export { CAPTION_STYLES, captionGroupingForStyle, isCaptionStyle } from './captions/caption-style';
export type { CaptionStyle, CaptionStyleGrouping } from './captions/caption-style';

export { DEFAULT_AUDIO_MIX_PLAN, DEFAULT_MUSIC_MIX, planDucking } from './ducking/plan-ducking';
export {
  DEFAULT_SEGMENTED_MUSIC_FLOOR_DB,
  planSegmentedMusic,
  SEGMENTED_MUSIC_FADE_MS,
  SEGMENTED_MUSIC_MIN_GAP_MS,
  segmentedMusicMix,
} from './ducking/plan-segmented-music';
export type { MusicMode, SegmentedMusicOptions } from './ducking/plan-segmented-music';
export type { DuckDecisionPlan, DuckingPlanResult, VoiceRange } from './ducking/plan-ducking';

export { buildJsonSchemaBundle, serializeJsonSchemaFile, timelineToJsonSchema } from './schemas/json-schema';
export type { JsonObject, JsonValue } from './schemas/json-schema';
export type { SchemaFileName } from './schemas/registry';

export {
  RemotionSceneKindSchema,
  RemotionSceneSchema,
  STORYBOARD_SCHEMA_VERSION,
  StoryboardCharacterProposalSchema,
  StoryboardCharacterSchema,
  StoryboardDocumentSchema,
  StoryboardFormatSchema,
  StoryboardProposalSchema,
  StoryboardSceneProposalSchema,
  StoryboardSceneSchema,
  StoryboardSourceSchema,
  VisualSourceSchema,
  normalizeStoryboardProposalInput,
  storyboardProposalJsonSchema,
  toStoryboardDocument,
} from './schemas/storyboard.schema';
export type {
  RemotionScene,
  RemotionSceneKind,
  StoryboardCharacter,
  StoryboardDocument,
  StoryboardFormat,
  StoryboardIdentity,
  StoryboardProposal,
  StoryboardScene,
  StoryboardSource,
  VisualSource,
} from './schemas/storyboard.schema';

export {
  emptyVoiceManifest,
  VOICE_MANIFEST_SCHEMA_VERSION,
  VoiceManifestSchema,
  VoiceTrackSchema,
  VoiceTrackSourceSchema,
} from './schemas/voice-manifest.schema';
export type { VoiceManifest, VoiceTrack, VoiceTrackSource } from './schemas/voice-manifest.schema';

export {
  DEFAULT_VOICE_SCRIPT_GAP_MS,
  splitVoiceScriptLines,
  VOICE_SCRIPT_MANIFEST_SCHEMA_VERSION,
  VoiceScriptLineSchema,
  VoiceScriptManifestSchema,
  voiceScriptManifestIsTimed,
} from './schemas/voice-script-manifest.schema';
export type {
  VoiceScriptLine,
  VoiceScriptManifest,
  VoiceScriptWordsSource,
} from './schemas/voice-script-manifest.schema';

export { hashDirectedNarration, hashNarration } from './voice/hash-narration';
export {
  directedLengthScale,
  hasVoiceDirection,
  MAX_VOICE_PAUSE_AFTER_MS,
  VOICE_ENERGIES,
  VOICE_PACES,
  VoiceDirectionSchema,
  voiceDirectionSynthesis,
  VoiceScriptDirectionsSchema,
} from './voice/voice-direction';
export type {
  VoiceDirection,
  VoiceDirectionSynthesis,
  VoiceEnergy,
  VoicePace,
  VoiceScriptDirections,
} from './voice/voice-direction';
export {
  hasVoiceScriptTimeMarks,
  parseVoiceScriptLines,
  stripVoiceScriptTimeMarks,
} from './voice/parse-voice-script-lines';
export type { ParsedVoiceScriptLine } from './voice/parse-voice-script-lines';
export {
  planVoiceScriptPlacements,
  VOICE_SCRIPT_MIN_LENGTH_SCALE,
} from './voice/plan-voice-script-placements';
export type {
  PlanVoiceScriptPlacementsOptions,
  VoiceScriptPlacement,
  VoiceScriptPlacementRequest,
} from './voice/plan-voice-script-placements';
export {
  dropVoiceTracksOutsideScenes,
  findVoiceTrack,
  isVoiceTrackStale,
  upsertVoiceTrack,
} from './voice/merge-voice-manifest';


export {
  ReviewFindingSchema,
  ReviewReportSchema,
  ReviewSeveritySchema,
  ReviewStatusSchema,
  REVIEW_SEVERITIES,
  SceneFrameSchema,
  SceneFrameShotSchema,
  SceneVisualReviewSchema,
  VISUAL_VERDICTS,
  VisualReviewSchema,
  reviewStatusFor,
} from './review/review-report';
export type {
  ReviewFinding,
  ReviewReport,
  ReviewSeverity,
  ReviewStatus,
  SceneFrame,
  SceneFrameShot,
  SceneVisualReview,
  VisualReview,
} from './review/review-report';
export {
  VISUAL_NOT_REVIEWED_CHECK,
  VISUAL_REVIEW_CHECK,
  VisualReviewDraftSchema,
  isSceneFlagged,
  visualReviewProblems,
  withVisualReview,
} from './review/visual-review';
export type { VisualReviewDraft } from './review/visual-review';

export {
  MATERIAL_REVIEW_SOURCES,
  MATERIAL_REVIEW_VERSION,
  MATERIAL_VERDICTS,
  MAX_MATERIAL_REVIEW_GAPS,
  MAX_MATERIAL_REVIEW_ITEMS,
  MaterialGapSchema,
  MaterialReviewDraftSchema,
  MaterialReviewItemSchema,
  MaterialReviewSchema,
  MaterialWarningsSchema,
  canonicalMaterialPath,
  hasMaterialWarnings,
  materialReviewFrom,
  materialWarnings,
} from './proposal/material-review';
export type {
  MaterialGap,
  MaterialReview,
  MaterialReviewDraft,
  MaterialReviewItem,
  MaterialVerdict,
  MaterialWarnings,
} from './proposal/material-review';

export {
  MAX_PROPOSAL_CONCEPTS,
  MAX_PROPOSAL_DURATION_SEC,
  MAX_PROPOSAL_SCENES,
  MIN_PROPOSAL_CONCEPTS,
  PRODUCTION_PROPOSAL_STATUSES,
  PRODUCTION_PROPOSAL_VERSION,
  PROPOSAL_MUSIC_MODES,
  ProductionProposalDraftSchema,
  ProductionProposalSchema,
  ProposalConceptSchema,
  approveProposalConcept,
  pendingProposalFrom,
} from './proposal/production-proposal';
export type {
  ProductionProposal,
  ProductionProposalDraft,
  ProductionProposalStatus,
  ProposalConcept,
} from './proposal/production-proposal';

export {
  REFERENCE_BRIEF_VERSION,
  REFERENCE_ORIENTATIONS,
  ReferenceAudioSchema,
  ReferenceBriefSchema,
  ReferenceFormatSchema,
  ReferencePaceSchema,
  ReferencePhraseSchema,
  ReferenceSceneSchema,
  ReferenceVoiceSchema,
  buildReferenceSummary,
  orientationFor,
  paceFromScenes,
  wordsPerMinuteFor,
} from './reference/reference-brief';
export type {
  ReferenceAudio,
  ReferenceBrief,
  ReferenceBriefFacts,
  ReferenceFormat,
  ReferencePace,
  ReferencePhrase,
  ReferenceScene,
  ReferenceVoice,
} from './reference/reference-brief';
export {
  CAPTION_GEOMETRY,
  DEFAULT_CAPTION_GEOMETRY_ID,
  PIP_MARGIN_RATIO,
  PIP_WIDTH_RATIO,
  PORTRAIT_MAX_SIDE_PADDING_RATIO,
  captionBoxRect,
  captionGeometryForFrame,
  captionTextRect,
  captionTextWidthEm,
  fitCaptionFontSizeFor,
  pipRect,
} from './captions/caption-geometry';
export type {
  CaptionAnchor,
  CaptionBackdropPadding,
  CaptionFrame,
  CaptionGeometry,
  CaptionGeometryId,
  CaptionRect,
} from './captions/caption-geometry';
export {
  createSeededRandom,
  hashStringToSeed,
  pickAvoidingPrevious,
  pickAvoidingRecent,
  pickFromPool,
} from './random/seeded-random';
export type { RandomGenerator } from './random/seeded-random';
export { resolveBumperLook } from './timeline/resolve-bumper-look';
export type { BumperEdge, BumperLook } from './timeline/resolve-bumper-look';
export {
  DEFAULT_TEXT_OVERLAY_PLACEMENTS,
  DEFAULT_TEXT_OVERLAY_THEME,
  resolveTextOverlayTheme,
  resolveTextOverlays,
} from './timeline/resolve-text-overlays';
export type { ResolvedTextOverlay, TextOverlayTheme } from './timeline/resolve-text-overlays';
export { BUMPER_REVEAL_ENTER_MS, MAX_BUMPER_CAPTION_CLICKS, planBumperSfx } from './timeline/plan-bumper-sfx';
export type { BumperSfxAssetCue, BumperSfxAutoCue, BumperSfxPlanItem } from './timeline/plan-bumper-sfx';
