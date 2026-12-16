import type { SocialScheduleRecord } from '@video-maker/local-store';
import { describe, expect, it } from 'vitest';

import { videoDestination } from './publishable-videos';

function scheduleItem(network: SocialScheduleRecord['network'], status: SocialScheduleRecord['status']): SocialScheduleRecord {
  return {
    id: `${network}-${status}`,
    brand: 'acme',
    network,
    connectionId: 'connection',
    pieceId: null,
    videoSlug: 'reel',
    videoFile: 'out/video.mp4',
    videoPlacement: 'reel',
    scheduledAt: '2026-12-21T13:00:00.000Z',
    status,
    handedOffHash: null,
    handedOffAt: null,
    externalUrl: null,
    publishedAt: null,
    notes: null,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
  };
}

describe('videoDestination', () => {
  it('sin redes declaradas ni agenda queda sin destino y sin programar', () => {
    expect(videoDestination([], [], false)).toEqual({ targetNetworks: [], scheduleStatus: 'unscheduled' });
  });

  it('une las redes declaradas con las de la agenda y con YouTube publicado, sin repetir', () => {
    const destination = videoDestination(['instagram'], [scheduleItem('instagram', 'planned'), scheduleItem('facebook', 'scheduled')], true);
    expect(destination.targetNetworks).toEqual(['instagram', 'facebook', 'youtube']);
    expect(destination.scheduleStatus).toBe('scheduled');
  });

  it('ignora los ítems cancelados y marca publicado cuando alguno salió', () => {
    expect(videoDestination([], [scheduleItem('linkedin', 'cancelled')], false)).toEqual({
      targetNetworks: [],
      scheduleStatus: 'unscheduled',
    });
    expect(videoDestination([], [scheduleItem('facebook', 'published'), scheduleItem('instagram', 'planned')], false).scheduleStatus).toBe(
      'published',
    );
  });
});
