import { describe, expect, it } from 'vitest';

import { FORMAT, handoff, scheduleItem, socialConnection, socialPiece, youtubeEntry } from './__fixtures__/social';
import {
  parseCalendarEntries,
  parseSocialConnections,
  parseSocialFormats,
  parseSocialHandoff,
  parseSocialPiece,
  parseSocialPieces,
} from './parse-social';
import { RenderApiError } from './render-api-error';

const RAW_PIECE = {
  id: 'p1',
  brand: 'acme',
  format: FORMAT,
  title: 'Launch carousel',
  status: 'approved',
  content: {
    slides: [{ kind: 'template' }, { kind: 'template' }],
    caption: 'Big news',
    hashtags: ['#acme'],
    firstComment: null,
    altText: null,
    documentTitle: null,
  },
  composedCaption: 'Big news\n\n#acme',
  contentHash: 'h',
  renderUpToDate: true,
  files: ['social/p1/abc/lamina-01.jpg'],
  warnings: ['too long'],
  approval: { approvedAt: '2026-12-02T10:00:00.000Z', contentHash: 'h', userConfirmation: 'ok' },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-02T10:00:00.000Z',
};

describe('parse social pieces', () => {
  it('reduces a piece to what the screens use and counts its slides', () => {
    const piece = parseSocialPiece(RAW_PIECE);

    expect(piece.content.slideCount).toBe(2);
    expect(piece.approvedAt).toBe('2026-12-02T10:00:00.000Z');
    expect(piece.warnings).toEqual(['too long']);
    expect(piece.format.label).toBe('Instagram carousel');
    expect(Object.keys(piece).sort()).not.toContain('contentHash');
  });

  it('keeps an unapproved piece with a null approval date', () => {
    expect(parseSocialPiece({ ...RAW_PIECE, status: 'draft', approval: null }).approvedAt).toBeNull();
  });

  it('parses a listing and rejects an unknown status', () => {
    expect(parseSocialPieces({ pieces: [RAW_PIECE] })).toHaveLength(1);
    expect(() => parseSocialPiece({ ...RAW_PIECE, status: 'done' })).toThrow(RenderApiError);
    expect(() => parseSocialPieces({})).toThrow(RenderApiError);
  });

  it('parses the formats listing', () => {
    expect(parseSocialFormats({ formats: [FORMAT] })[0]?.id).toBe('instagram-feed');
    expect(() => parseSocialFormats({ formats: [{ ...FORMAT, output: 'gif' }] })).toThrow(RenderApiError);
  });
});

describe('parse social connections', () => {
  it('parses connections with their brands and account ids', () => {
    const { connections } = parseSocialConnections({
      connections: [{ ...socialConnection(), createdAt: 'x', updatedAt: 'y' }],
    });

    expect(connections[0]).toEqual(socialConnection());
  });

  it('rejects a connection with an unknown method', () => {
    expect(() => parseSocialConnections({ connections: [{ ...socialConnection(), method: 'api' }] })).toThrow(RenderApiError);
  });
});

describe('parse the social calendar', () => {
  it('tells social items from youtube entries by their kind', () => {
    const entries = parseCalendarEntries({ entries: [scheduleItem({ outOfSync: true }), youtubeEntry()] });

    expect(entries.map((entry) => entry.kind)).toEqual(['social', 'youtube']);
    expect(entries[0]).toMatchObject({ outOfSync: true, ready: true });
  });

  it('rejects an item with an unknown status', () => {
    expect(() => parseCalendarEntries({ entries: [{ ...scheduleItem(), status: 'lost' }] })).toThrow(RenderApiError);
  });

  it('parses a handoff', () => {
    expect(parseSocialHandoff(handoff())).toEqual(handoff());
    expect(() => parseSocialHandoff({ ...handoff(), files: 'a' })).toThrow(RenderApiError);
  });
});

describe('fixtures', () => {
  it('build a valid piece', () => {
    expect(socialPiece().id).toBe('p1');
  });
});
