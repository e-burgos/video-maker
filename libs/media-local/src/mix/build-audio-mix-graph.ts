import type { AssetId, AudioClip, Fps, Timeline, VideoClip } from '@video-maker/timeline-core';
import {
  framesToMs,
  introBumperFrames,
  measuredVideoSoundLufs,
  resolveChannelLevels,
  resolveVideoSoundTargetLufs,
  TimelineSchema,
} from '@video-maker/timeline-core';

import type { LoudnessMeasurement } from '../ffmpeg/parse-loudnorm-json';
import { UnresolvedAudioAssetError } from '../errors/unresolved-audio-asset-error';
import { buildMusicBedChain } from './build-music-bed-chain';
import { buildSfxChain } from './build-sfx-chain';
import type { SfxMixCue } from './build-sfx-chain';
import { buildVideoSoundChain } from './build-video-sound-chain';
import { buildVoiceChain } from './build-voice-chain';
import { shiftTimelineAudioForBumpers } from './shift-timeline-audio-for-bumpers';
import type { FilterChain, FilterGraph } from './filter-graph';
import { formatFilterNumber } from './format-filter-number';

const AudioMixTimelineSchema = TimelineSchema.refine(
  (timeline) => timeline.tracks.voice.length + timeline.tracks.music.length > 0,
  { message: 'La Timeline no tiene clips de audio: no hay nada que mezclar.' },
);

export interface AudioMixGraphSpec {
  readonly timeline: Timeline;
  readonly voiceMeasuredByAssetId?: ReadonlyMap<AssetId, LoudnessMeasurement>;
  readonly videoSoundLufsByAssetId?: ReadonlyMap<AssetId, number>;
  readonly sfx?: readonly SfxMixCue[];
}

type AudioTrack = 'voice' | 'music' | 'ambient';

interface AudioTrackEntry {
  readonly clip: AudioClip;
  readonly track: AudioTrack;
  readonly label: string;
}

function audioStreamLabel(index: number): string {
  return `${index}:a`;
}

function clipSoundsInMix(clip: VideoClip, timeline: Timeline): boolean {
  const asset = timeline.assets.find((candidate) => candidate.id === clip.assetId);
  return clip.muted === false && asset?.hasAudio === true;
}

function videoClipAsAmbientAudio(clip: VideoClip, offsetFrames: number): AudioClip {
  return {
    id: clip.id,
    assetId: clip.assetId,
    from: clip.from + offsetFrames,
    durationFrames: clip.durationFrames,
    trimStartMs: clip.trimStartMs,
    gainDb: 0,
  };
}

function collectAmbientClips(timeline: Timeline, offsetFrames: number): AudioClip[] {
  return [...timeline.tracks.aroll, ...timeline.tracks.broll]
    .filter((clip) => clipSoundsInMix(clip, timeline))
    .map((clip) => videoClipAsAmbientAudio(clip, offsetFrames));
}

function collectAudioTrackEntries(timeline: Timeline, ambient: readonly AudioClip[]): AudioTrackEntry[] {
  return [
    ...timeline.tracks.voice.map((clip, index) => ({ clip, track: 'voice' as const, label: `voice${index}` })),
    ...timeline.tracks.music.map((clip, index) => ({ clip, track: 'music' as const, label: `music${index}` })),
    ...ambient.map((clip, index) => ({ clip, track: 'ambient' as const, label: `ambient${index}` })),
  ];
}

function resolveAssetPath(entry: AudioTrackEntry, timeline: Timeline): string {
  const asset = timeline.assets.find((candidate) => candidate.id === entry.clip.assetId);

  if (asset === undefined) {
    throw new UnresolvedAudioAssetError({
      assetId: entry.clip.assetId,
      clipId: entry.clip.id,
      track: entry.track === 'voice' ? 'voice' : 'music',
    });
  }

  return asset.path;
}

function buildClipPrefixFilters(clip: AudioClip, fps: Fps): string[] {
  const startSeconds = clip.trimStartMs / 1000;
  const endSeconds = startSeconds + clip.durationFrames / fps;

  return [
    `atrim=start=${formatFilterNumber(startSeconds)}:end=${formatFilterNumber(endSeconds)}`,
    'asetpts=PTS-STARTPTS',
    `adelay=${formatFilterNumber(framesToMs(clip.from, fps))}:all=1`,
  ];
}

interface MeasuredLoudness {
  readonly voice: ReadonlyMap<AssetId, LoudnessMeasurement> | undefined;
  readonly videoSound: ReadonlyMap<AssetId, number> | undefined;
}

function buildClipBodyFilters(entry: AudioTrackEntry, timeline: Timeline, measured: MeasuredLoudness): string[] {
  const levels = resolveChannelLevels(timeline.audioMix);

  if (entry.track === 'voice') {
    return buildVoiceChain(timeline.audioMix.voice, measured.voice?.get(entry.clip.assetId), levels.voiceDb);
  }
  if (entry.track === 'ambient') {
    return buildVideoSoundChain({
      measuredLufs:
        measured.videoSound?.get(entry.clip.assetId) ?? measuredVideoSoundLufs(timeline.audioMix, entry.clip.assetId),
      targetLufs: resolveVideoSoundTargetLufs(timeline.audioMix),
      levelDb: levels.videosDb,
    });
  }

  const measuredLufs = timeline.assets.find((asset) => asset.id === entry.clip.assetId)?.audio
    ?.integratedLufs;

  return buildMusicBedChain(timeline.audioMix, {
    clip: entry.clip,
    fps: timeline.format.fps,
    videoDurationFrames: timeline.durationFrames,
    levelDb: levels.musicDb,
    ...(measuredLufs === undefined ? {} : { measuredLufs }),
  });
}

function buildClipChain(
  entry: AudioTrackEntry,
  timeline: Timeline,
  measured: MeasuredLoudness,
  inputLabel: string,
): FilterChain {
  return {
    inputLabels: [inputLabel],
    filters: [
      ...buildClipPrefixFilters(entry.clip, timeline.format.fps),
      ...buildClipBodyFilters(entry, timeline, measured),
    ],
    outputLabels: [entry.label],
  };
}

function buildAmixFilters(entryCount: number, padToSeconds: string | null): string[] {
  const amix = `amix=inputs=${entryCount}:duration=longest:normalize=0`;

  // no atrim here: loudnorm offsets the voice PTS, so atrim=end would cut the tail of the mix short
  return padToSeconds === null ? [amix] : [amix, `apad=whole_dur=${padToSeconds}`];
}

export function buildAudioMixGraph(spec: AudioMixGraphSpec): FilterGraph {
  const parsed = AudioMixTimelineSchema.parse(spec.timeline);
  const timeline = shiftTimelineAudioForBumpers(parsed);
  const padToSeconds =
    timeline.durationFrames === parsed.durationFrames
      ? null
      : formatFilterNumber(timeline.durationFrames / timeline.format.fps);
  const ambientOffsetFrames = timeline === parsed ? 0 : introBumperFrames(parsed);
  const entries = collectAudioTrackEntries(timeline, collectAmbientClips(parsed, ambientOffsetFrames));

  const sfx = spec.sfx ?? [];
  const sfxLabels = sfx.map((_, index) => `sfx${index}`);
  const inputs = [...entries.map((entry) => resolveAssetPath(entry, timeline)), ...sfx.map((cue) => cue.path)];
  const measured: MeasuredLoudness = { voice: spec.voiceMeasuredByAssetId, videoSound: spec.videoSoundLufsByAssetId };
  const chains = [
    ...entries.map((entry, index) => buildClipChain(entry, timeline, measured, audioStreamLabel(index))),
    ...sfx.map((cue, index) => buildSfxChain(cue, audioStreamLabel(entries.length + index), sfxLabels[index] ?? `sfx${index}`)),
  ];

  const amixChain: FilterChain = {
    inputLabels: [...entries.map((entry) => entry.label), ...sfxLabels],
    filters: buildAmixFilters(entries.length + sfx.length, padToSeconds),
    outputLabels: ['mix'],
  };

  return {
    inputs,
    chains: [...chains, amixChain],
    outputLabel: 'mix',
  };
}
