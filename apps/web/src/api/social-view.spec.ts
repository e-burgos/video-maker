import { describe, expect, it } from 'vitest';

import { scheduleItem, youtubeEntry } from './__fixtures__/social';
import {
  buenosAiresDateKey,
  buenosAiresTime,
  calendarRange,
  splitComposedCaption,
  entriesByDay,
  fromLocalInputValue,
  pieceDocumentFile,
  pieceImageFiles,
  shiftAnchor,
  socialFileUrl,
  toLocalInputValue,
} from './social-view';

describe('social files', () => {
  it('drops the piece prefix and encodes each segment', () => {
    expect(socialFileUrl('p 1', 'social/p 1/abc/lamina-01.jpg')).toBe('/api/social/pieces/p%201/files/abc/lamina-01.jpg');
  });

  it('separates the images from the pdf', () => {
    const files = ['social/p/h/a.jpg', 'social/p/h/doc.pdf', 'social/p/h/b.png'];
    expect(pieceImageFiles(files)).toEqual(['social/p/h/a.jpg', 'social/p/h/b.png']);
    expect(pieceDocumentFile(files)).toBe('social/p/h/doc.pdf');
    expect(pieceDocumentFile(['social/p/h/a.jpg'])).toBeNull();
  });
});

describe('Buenos Aires time', () => {
  it('shows the local day and hour of an instant', () => {
    expect(buenosAiresDateKey('2026-12-16T02:30:00.000Z')).toBe('2026-12-15');
    expect(buenosAiresTime('2026-12-16T15:30:00.000Z')).toBe('12:30');
  });

  it('converts to and from the datetime-local value', () => {
    expect(toLocalInputValue('2026-12-16T15:30:00.000Z')).toBe('2026-12-16T12:30');
    expect(fromLocalInputValue('2026-12-16T12:30')).toBe('2026-12-16T15:30:00.000Z');
  });
});

describe('calendar range', () => {
  it('covers Monday to Sunday for a week', () => {
    const range = calendarRange('week', '2026-12-16');

    expect(range.days[0]).toBe('2026-12-14');
    expect(range.days).toHaveLength(7);
    expect(range.days[6]).toBe('2026-12-20');
    expect(range.from).toBe('2026-12-14T03:00:00.000Z');
    expect(range.to).toBe('2026-12-21T03:00:00.000Z');
  });

  it('covers whole weeks for a month', () => {
    const range = calendarRange('month', '2026-12-16');

    expect(range.days[0]).toBe('2026-11-30');
    expect(range.days[range.days.length - 1]).toBe('2027-01-03');
    expect(range.days.length % 7).toBe(0);
  });

  it('shifts by a week or by a month', () => {
    expect(shiftAnchor('week', '2026-12-16', 1)).toBe('2026-12-23');
    expect(shiftAnchor('month', '2026-12-16', 1)).toBe('2027-01-01');
    expect(shiftAnchor('month', '2026-01-31', -1)).toBe('2025-12-01');
  });
});

describe('entries by day', () => {
  it('groups by Buenos Aires day in time order', () => {
    const late = scheduleItem({ id: 'late', scheduledAt: '2026-12-16T22:00:00.000Z' });
    const early = scheduleItem({ id: 'early', scheduledAt: '2026-12-16T12:00:00.000Z' });
    const grouped = entriesByDay([late, youtubeEntry(), early]);

    expect(grouped.get('2026-12-16')?.map((entry) => entry.id)).toEqual(['early', 'late']);
    expect(grouped.get('2026-12-17')?.map((entry) => entry.id)).toEqual(['y1']);
  });
});

describe('splitComposedCaption', () => {
  it('takes the last paragraph of hashtags apart from the text', () => {
    expect(splitComposedCaption('Hola\n\nSegundo párrafo\n\n#óptica #dueñosdeóptica')).toEqual({
      caption: 'Hola\n\nSegundo párrafo',
      hashtags: ['#óptica', '#dueñosdeóptica'],
    });
  });

  it('keeps everything as text when the last paragraph is not only hashtags', () => {
    expect(splitComposedCaption('Hola #óptica')).toEqual({ caption: 'Hola #óptica', hashtags: [] });
  });
});
