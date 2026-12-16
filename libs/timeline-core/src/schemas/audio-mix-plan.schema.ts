import { z } from 'zod';

import { DEFAULT_MUSIC_REFERENCE_LUFS } from '../audio/music-normalization';
import { DEFAULT_VIDEO_SOUND_TARGET_LUFS } from '../audio/video-sound-normalization';
import { DbSchema, FrameSchema } from './primitives';

export const VoiceTargetSchema = z.object({
  integratedLufs: z.number().default(-14),
  truePeakDbtp: z.number().default(-1),
  loudnessRange: z.number().default(11),
});

export const MusicMixSettingsSchema = z.object({
  baseGainDb: z.number().default(-12),
  duckedGainDb: z.number().default(-24),
  referenceLufs: z.number().max(0).default(DEFAULT_MUSIC_REFERENCE_LUFS),
  attackMs: z.number().int().default(150),
  releaseMs: z.number().int().default(400),
  holdMs: z.number().int().default(250),
  mode: z.enum(['bed', 'segments']).optional().describe('segments: music plays full in the intro, the outro and the voice-free gaps of 2 s or more and drops to duckedGainDb while someone speaks; absent means the continuous bed.'),
});

export const GainKeyframeSchema = z.strictObject({
  frame: FrameSchema,
  gainDb: DbSchema,
});

export const CHANNEL_LEVEL_MIN_DB = -30;
export const CHANNEL_LEVEL_MAX_DB = 6;

const ChannelLevelDbSchema = z.number().min(CHANNEL_LEVEL_MIN_DB).max(CHANNEL_LEVEL_MAX_DB).default(0);

export const ChannelLevelsSchema = z
  .strictObject({
    voiceDb: ChannelLevelDbSchema,
    musicDb: ChannelLevelDbSchema,
    videosDb: ChannelLevelDbSchema,
  })
  .describe('Final level of each channel in dB, applied after normalization: voice, music and the sound of the video clips.');

export const VideoSoundSettingsSchema = z
  .strictObject({
    targetLufs: z.number().max(0).default(DEFAULT_VIDEO_SOUND_TARGET_LUFS),
    measuredLufs: z
      .record(z.string(), z.number())
      .optional()
      .describe('Integrated loudness of each sounding video asset, by asset id; the studio measures it when the timeline is saved.'),
  })
  .describe('Every unmuted video clip is normalized to targetLufs before videosDb is applied.');

export const AudioMixPlanSchema = z.strictObject({
  voice: VoiceTargetSchema,
  music: MusicMixSettingsSchema,
  automation: z.array(GainKeyframeSchema),
  levels: ChannelLevelsSchema.optional(),
  videos: VideoSoundSettingsSchema.optional(),
});

export type VoiceTarget = z.infer<typeof VoiceTargetSchema>;
export type MusicMixSettings = z.infer<typeof MusicMixSettingsSchema>;
export type GainKeyframe = z.infer<typeof GainKeyframeSchema>;
export type ChannelLevels = z.infer<typeof ChannelLevelsSchema>;
export type VideoSoundSettings = z.infer<typeof VideoSoundSettingsSchema>;
export type AudioMixPlan = z.infer<typeof AudioMixPlanSchema>;
