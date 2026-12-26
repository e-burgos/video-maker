import { IMPACT_DURATION_SEC } from '../compose/impact-sfx';
import { MotionStudioError } from '../errors/motion-studio-error';
import { accentKey, ACCENT_VARIANTS_PER_KIND, whooshSceneIds } from '../sfx/motion-sfx-picks';
import type { SfxKind } from '../sfx/sfx-bank';
import type { MotionSfxPicks } from '../sfx/motion-sfx-picks';
import type { MotionScript, MotionSfx } from '../script/motion-script';
import { MUSIC_TRACK_VOLUME } from '../timeline/music-levels';
import { normalizeWords } from '../voice/intelligibility-score';
import type { MotionTimeline, SceneWords } from './motion-timeline';

export const WHOOSH_LEAD = 0.28;
export const PUSH_OVERLAP_SEC = 0.5;
const WHOOSH_VOLUME = 0.35;
const PLACEHOLDER = /\{\{([a-z_:0-9-]+)\}\}/gu;

export const MOTION_MUSIC_TRACK_VOLUME = MUSIC_TRACK_VOLUME;

const round = (value: number): number => Math.round(value * 1000) / 1000;

export function wordTime(timeline: MotionTimeline, words: SceneWords, sceneId: string, prefix: string): number {
  const slot = timeline.scenes.find((scene) => scene.id === sceneId);
  const wanted = normalizeWords(prefix).join('');
  const found = (words[sceneId] ?? []).find((word) => normalizeWords(word.w).join('').startsWith(wanted));
  if (!slot || !found) {
    throw new MotionStudioError('WORD_NOT_FOUND', `word "${prefix}" not found in the voice of scene "${sceneId}"`);
  }
  return round(slot.voStart + found.t);
}

function sfxTime(sfx: MotionSfx, timeline: MotionTimeline, words: SceneWords): number {
  const sceneStart = timeline.scenes.find((scene) => scene.id === sfx.scene)?.start ?? 0;
  const base = sfx.word === null ? sceneStart : wordTime(timeline, words, sfx.scene, sfx.word);
  return round(Math.max(0, base + sfx.offset));
}

function voiceTracks(timeline: MotionTimeline): string {
  return timeline.scenes
    .map((s) => `<audio id="vo-${s.id}" src="assets/audio/vo-${s.id}.wav" data-start="${s.voStart}" data-duration="${s.voDuration}" data-track-index="11" data-volume="1"></audio>`)
    .join('\n      ');
}

function whooshTracks(timeline: MotionTimeline, script: MotionScript, sfx: MotionSfxPicks): string {
  return whooshSceneIds(timeline, script)
    .flatMap((id) => {
      const scene = timeline.scenes.find((s) => s.id === id);
      const pick = sfx.whooshByScene.get(id);
      return scene === undefined || pick === undefined
        ? []
        : [`<audio id="sfx-whoosh-${id}" src="${pick.src}" data-start="${round(Math.max(0, scene.start - WHOOSH_LEAD))}" data-duration="${round(pick.durationSec)}" data-track-index="13" data-volume="${WHOOSH_VOLUME}"></audio>`];
    })
    .join('\n      ');
}

const EVENT_SFX = /^event-(click|shimmer|impact|typing|whoosh)-/u;
const EVENT_VOLUME: Readonly<Record<string, number>> = { click: 0.32, shimmer: 0.3, impact: 0.34, typing: 0.22, whoosh: 0.26 };
const EVENT_MAX_DURATION: Readonly<Record<string, number>> = { click: 0.5, shimmer: 1.3, impact: 1, typing: 1.2, whoosh: 0.7 };

function eventTracks(script: MotionScript, timeline: MotionTimeline, words: SceneWords, sfx: MotionSfxPicks): string {
  return script.sfx
    .flatMap((cue, index) => {
      const kind = EVENT_SFX.exec(cue.id)?.[1];
      if (kind === undefined) return [];
      const pick = sfx.accents[accentKey(kind as SfxKind, (index % ACCENT_VARIANTS_PER_KIND) + 1)] ?? sfx.accents[kind];
      if (pick === undefined) return [];
      const start = round(Math.max(0, sfxTime(cue, timeline, words) - pick.entry.peakMs / 1000));
      const duration = round(Math.min(pick.durationSec, EVENT_MAX_DURATION[kind] ?? pick.durationSec));
      return [`<audio id="sfx-${cue.id}" src="${pick.src}" data-start="${start}" data-duration="${duration}" data-track-index="14" data-volume="${EVENT_VOLUME[kind] ?? 0.3}"></audio>`];
    })
    .join('\n      ');
}

function withAccentTiming(script: MotionScript, sfx: MotionSfxPicks): MotionScript {
  const riser = sfx.accents.riser;
  return riser === undefined ? script : { ...script, sfx: script.sfx.map((cue) => (cue.id === 'riser' ? { ...cue, offset: -round(riser.entry.peakMs / 1000) } : cue)) };
}

function accentDurationSec(key: string, durationSec: number): number {
  return key === 'impact' ? Math.min(IMPACT_DURATION_SEC, durationSec) : durationSec;
}

function accentValues(sfx: MotionSfxPicks): Array<[string, string]> {
  return Object.entries(sfx.accents).flatMap(([key, pick]): Array<[string, string]> =>
    pick === undefined ? [] : [[`sfx_src:${key}`, pick.src], [`sfx_dur:${key}`, String(round(accentDurationSec(key, pick.durationSec)))]],
  );
}

function withSceneText(timeline: MotionTimeline, script: MotionScript): MotionTimeline {
  const text = new Map(script.scenes.map((scene) => [scene.id, scene.vo]));
  return { ...timeline, scenes: timeline.scenes.map((slot) => ({ ...slot, vo: text.get(slot.id) ?? '' })) };
}

function musicTrack(timeline: MotionTimeline, script: MotionScript): string {
  if (script.music === null) return '';
  return `<audio id="music" src="assets/audio/music.wav" data-start="0" data-duration="${timeline.duration}" data-track-index="10" data-volume="${MOTION_MUSIC_TRACK_VOLUME}" data-automation='${JSON.stringify(timeline.musicAutomation)}'></audio>`;
}

export function templateValues(rawScript: MotionScript, timeline: MotionTimeline, words: SceneWords, sfx: MotionSfxPicks): Map<string, string> {
  const script = withAccentTiming(rawScript, sfx);
  const values = new Map<string, string>([
    ['duration', String(timeline.duration)],
    ['voice_tracks', voiceTracks(timeline)],
    ['whoosh_tracks', whooshTracks(timeline, script, sfx)],
    ['event_tracks', eventTracks(script, timeline, words, sfx)],
    ...accentValues(sfx),
    ['music_automation', JSON.stringify(timeline.musicAutomation)],
    ['music_credit', timeline.musicCredit],
    ['music_track', musicTrack(timeline, script)],
    ['timeline_json', JSON.stringify(withSceneText(timeline, script))],
    ['words_json', JSON.stringify(words)],
  ]);
  const last = timeline.scenes.at(-1)?.id;
  for (const slot of timeline.scenes) {
    values.set(`stay:${slot.id}`, String(round(slot.end - slot.start + (slot.id === last ? 0 : PUSH_OVERLAP_SEC))));
    values.set(`start:${slot.id}`, String(slot.start));
    values.set(`dur:${slot.id}`, String(round(slot.end - slot.start)));
  }
  for (const sfx of script.sfx) values.set(`sfx:${sfx.id}`, String(sfxTime(sfx, timeline, words)));
  return values;
}

export function composeTemplate(template: string, script: MotionScript, timeline: MotionTimeline, words: SceneWords, sfx: MotionSfxPicks): string {
  const values = templateValues(script, timeline, words, sfx);
  return template.replace(PLACEHOLDER, (_, key: string) => {
    const value = values.get(key);
    if (value === undefined) throw new MotionStudioError('TEMPLATE_VALUE_MISSING', `template placeholder {{${key}}} has no value`);
    return value;
  });
}
