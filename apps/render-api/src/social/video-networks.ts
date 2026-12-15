import type { SocialNetwork } from '@video-maker/local-store';

const YOUTUBE_SHORT_MAX_SEC = 180;
const LINKEDIN_MAX_SEC = 600;
const INSTAGRAM_REEL_MAX_SEC = 900;

export type VideoShape = 'vertical' | 'horizontal' | 'square';

export function videoShape(width: number, height: number): VideoShape {
  const ratio = width / height;
  if (ratio < 0.9) {
    return 'vertical';
  }
  return ratio > 1.1 ? 'horizontal' : 'square';
}

export function networksForVideo(width: number, height: number, durationSec: number): readonly SocialNetwork[] {
  const shape = videoShape(width, height);
  const networks: SocialNetwork[] = [];
  if (shape !== 'horizontal' && durationSec <= INSTAGRAM_REEL_MAX_SEC) {
    networks.push('instagram');
  }
  networks.push('facebook');
  if (durationSec <= LINKEDIN_MAX_SEC) {
    networks.push('linkedin');
  }
  if (shape === 'horizontal' || durationSec <= YOUTUBE_SHORT_MAX_SEC) {
    networks.push('youtube');
  }
  return networks;
}
