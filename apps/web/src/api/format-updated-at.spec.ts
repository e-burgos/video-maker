import { describe, expect, it } from 'vitest';

import { formatScheduleMoment, formatUpdatedAt } from './format-updated-at';

describe('formatUpdatedAt', () => {
  const REFERENCE_MS = Date.UTC(2026, 8, 24, 12, 0, 0);

  it('formats a short day and month in spanish', () => {
    expect(formatUpdatedAt(REFERENCE_MS, 'es')).toMatch(/24/u);
  });

  it('formats a short day and month in english', () => {
    expect(formatUpdatedAt(REFERENCE_MS, 'en')).toMatch(/24/u);
  });
});

describe('formatScheduleMoment', () => {
  it('shows the day and the time on a 24-hour clock without a.m. or p.m.', () => {
    const moment = formatScheduleMoment(new Date(2026, 11, 21, 17, 5).getTime(), 'es');

    expect(moment).toMatch(/21/u);
    expect(moment).toMatch(/17:05/u);
    expect(moment).not.toMatch(/m\./u);
  });
});
