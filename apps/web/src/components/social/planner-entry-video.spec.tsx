import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { scheduleItem } from '../../api/__fixtures__/social';
import { parseScheduleVideo } from '../../api/parse-social';
import type { YoutubeScheduleEntry } from '../../api/social-types';
import { PlannerEntryChip } from './planner-entry-chip';
import { PlannerItemModal } from './planner-item-modal';

const VIDEO_ITEM = scheduleItem({
  pieceId: null,
  piece: null,
  videoSlug: 'reel-cadenas',
  video: { slug: 'reel-cadenas', title: '30 locales, 30 versiones', file: 'out/video.mp4' },
});

const YOUTUBE_ENTRY: YoutubeScheduleEntry = {
  kind: 'youtube',
  id: 'q1',
  brand: 'acme',
  slug: 'reel-short',
  title: '¿Y si se corta internet?',
  scheduledAt: '2026-12-28T22:00:00.000Z',
  status: 'queue-queued',
  url: null,
  file: 'out/video.mp4',
};

const ACTIONS = { busy: false, onReschedule: vi.fn(), onCancel: vi.fn(), onMarkPublished: vi.fn(), onRemove: vi.fn(), onSchedule: vi.fn() };

describe('scheduled videos in the agenda (FIX-e-burgos-157)', () => {
  it('reads the video of a schedule item and falls back to its slug as title', () => {
    expect(parseScheduleVideo({ slug: 'reel', title: 'Reel', file: 'out/video.mp4' })).toEqual({ slug: 'reel', title: 'Reel', file: 'out/video.mp4' });
    expect(parseScheduleVideo({ slug: 'reel', title: null, file: null })).toEqual({ slug: 'reel', title: 'reel', file: null });
    expect(parseScheduleVideo(null)).toBeNull();
  });

  it('shows the title and a frame of the video on the chip instead of a bare "Video"', () => {
    render(<PlannerEntryChip entry={VIDEO_ITEM} onOpen={vi.fn()} />);
    expect(screen.getByText('30 locales, 30 versiones')).toBeTruthy();
    expect(screen.getByTestId('planner-entry-video-thumbnail').getAttribute('src')).toContain('reel-cadenas');
  });

  it('shows a frame of the video on a YouTube chip', () => {
    render(<PlannerEntryChip entry={YOUTUBE_ENTRY} onOpen={vi.fn()} />);
    expect(screen.getByTestId('planner-entry-video-thumbnail').getAttribute('src')).toContain('reel-short');
  });

  it('plays the video in the item modal', () => {
    render(<PlannerItemModal entry={VIDEO_ITEM} language="es" actions={ACTIONS} onClose={vi.fn()} />);
    expect(screen.getByTestId('planner-entry-video').getAttribute('src')).toContain('reel-cadenas');
    expect(screen.getByText('30 locales, 30 versiones')).toBeTruthy();
  });
});
