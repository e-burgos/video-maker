import { resolveMediaProject, toAbsolutePath } from '@video-maker/auto-montage';
import { LOCAL_MUSIC_DIRECTORY } from '@video-maker/motion-graphics';
import type { OutputPreset } from '@video-maker/timeline-core';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { searchBrandMusicBank } from './brand-music-bank';
import { copyBrandBankTrack } from './copy-brand-bank-track';
import { recordMusicUse } from './music-usage-log';
import { appendMusicCredit } from './project-credits';

export type MontageMusicProvisioner = (slug: string, projectRoot: string, format: OutputPreset) => Promise<string | null>;

const AUDIO_EXTENSIONS = /\.(mp3|wav|m4a|aac|flac|ogg)$/iu;

const BANK_CANDIDATES = 20;

function isLocalOnlyTrack(localPath: string | undefined): boolean {
  return localPath === undefined || localPath.includes(`/${LOCAL_MUSIC_DIRECTORY}/`);
}

function moodFor(format: OutputPreset): string {
  return format.endsWith('9x16') ? 'vertical' : 'tutorial';
}

async function hasProjectMusic(deps: RenderApiDependencies, audioDirectory: string): Promise<boolean> {
  const entries = (await deps.storage.listDirectory(audioDirectory)) ?? [];
  return entries.some((entry) => entry.isFile && AUDIO_EXTENSIONS.test(entry.name));
}

export function createMontageMusicProvisioner(deps: RenderApiDependencies, store: StoreConfig): MontageMusicProvisioner {
  return async (slug, projectRoot, format) => {
    const brandId = deps.localStore.projects.get(slug)?.brand ?? null;
    const project = resolveMediaProject(projectRoot);
    if (brandId === null || (await hasProjectMusic(deps, toAbsolutePath(project, 'raw/audio')))) {
      return null;
    }
    const candidates = await searchBrandMusicBank(deps, store, brandId, moodFor(format), BANK_CANDIDATES);
    const track = candidates.find((candidate) => !isLocalOnlyTrack(candidate.localPath));
    if (track === undefined) {
      return null;
    }
    const copied = await copyBrandBankTrack(deps, project, track);
    await appendMusicCredit(deps.storage, project, {
      kind: 'music',
      path: copied.relativePath,
      title: track.creditTitle ?? track.title,
      author: track.author,
      license: track.license,
      sourceUrl: track.pageUrl,
      importedAt: deps.clock.nowIso(),
    });
    if (track.trackId !== undefined) {
      await recordMusicUse(deps.storage, store.mediaRoot, brandId, track.trackId, deps.clock.nowIso());
    }
    return copied.relativePath;
  };
}
