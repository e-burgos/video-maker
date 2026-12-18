import type { BrandSummary } from '../brand-types';
import type {
  SocialConnection,
  SocialFormat,
  SocialHandoff,
  SocialBrief,
  SocialPiece,
  SocialRhythm,
  SocialScheduleItem,
  YoutubeScheduleEntry,
} from '../social-types';

export const FORMAT: SocialFormat = {
  id: 'instagram-feed',
  network: 'instagram',
  label: 'Instagram carousel',
  widthPx: 1080,
  heightPx: 1350,
  minSlides: 1,
  maxSlides: 10,
  output: 'jpg',
  captionMaxChars: 2200,
  purpose: 'post',
  maxHashtags: 30,
  guidance: '',
};

export function socialBrand(overrides: Partial<BrandSummary> = {}): BrandSummary {
  return { id: 'acme', name: 'Acme', source: 'user', logo: null, palette: null, updatedAt: '2026-12-01T00:00:00.000Z', ...overrides };
}

export function socialPiece(overrides: Partial<SocialPiece> = {}): SocialPiece {
  return {
    id: 'p1',
    brand: 'acme',
    format: FORMAT,
    title: 'Launch carousel',
    status: 'in-review',
    content: {
      caption: 'Big news',
      hashtags: ['#acme'],
      firstComment: 'Link in bio',
      altText: null,
      documentTitle: null,
      slideCount: 2,
    },
    composedCaption: 'Big news\n\n#acme',
    renderUpToDate: true,
    files: ['social/p1/abc/lamina-01.jpg', 'social/p1/abc/lamina-02.jpg'],
    warnings: [],
    approvedAt: null,
    schedule: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

export function socialConnection(overrides: Partial<SocialConnection> = {}): SocialConnection {
  return {
    id: 'c1',
    network: 'instagram',
    label: 'Acme Instagram',
    handle: '@acme',
    method: 'business-suite',
    account: { businessId: '123' },
    brands: ['acme'],
    openUrl: 'https://business.facebook.com/latest/content_calendar?business_id=123',
    ...overrides,
  };
}

export function scheduleItem(overrides: Partial<SocialScheduleItem> = {}): SocialScheduleItem {
  return {
    kind: 'social',
    id: 's1',
    brand: 'acme',
    network: 'instagram',
    connectionId: 'c1',
    pieceId: 'p1',
    videoSlug: null,
    scheduledAt: '2026-12-16T15:30:00.000Z',
    status: 'planned',
    externalUrl: null,
    notes: null,
    piece: { id: 'p1', title: 'Launch carousel', format: 'instagram-feed', status: 'approved', thumbnail: 'social/p1/abc/lamina-01.jpg', files: ['social/p1/abc/lamina-01.jpg', 'social/p1/abc/lamina-02.jpg'] },
    video: null,
    connection: { id: 'c1', label: 'Acme Instagram', handle: '@acme' },
    ready: true,
    outOfSync: false,
    missingCrossPost: null,
    ...overrides,
  };
}

export function youtubeEntry(overrides: Partial<YoutubeScheduleEntry> = {}): YoutubeScheduleEntry {
  return {
    kind: 'youtube',
    id: 'y1',
    brand: 'acme',
    slug: 'demo',
    title: 'Demo video',
    scheduledAt: '2026-12-17T13:00:00.000Z',
    status: 'scheduled',
    url: 'https://youtu.be/demo',
    file: 'out/video.mp4',
    ...overrides,
  };
}

export function handoff(overrides: Partial<SocialHandoff> = {}): SocialHandoff {
  return {
    item: scheduleItem(),
    method: 'business-suite',
    openUrl: 'https://business.facebook.com/latest/content_calendar',
    handle: '@acme',
    scheduledLocal: '2026-12-16 12:30',
    timeZone: 'America/Argentina/Buenos_Aires',
    postType: 'instagram-feed',
    caption: 'Big news\n\n#acme',
    firstComment: 'Link in bio',
    altText: null,
    documentTitle: null,
    files: ['/media/social/p1/abc/lamina-01.jpg'],
    ...overrides,
  };
}

export function socialBrief(overrides: Partial<SocialBrief> = {}): SocialBrief {
  return {
    id: 'brief_1',
    externalId: 'da-reel-01',
    brand: 'acme',
    title: 'El cartel que vende solo',
    format: 'reel',
    networks: ['instagram', 'facebook'],
    audience: 'Dueños de comercios',
    pain: 'El cartel de papel se desactualiza',
    hook: 'Tu vidriera trabaja de noche',
    scenes: ['Vidriera de noche', 'Cambio de promo'],
    cta: 'Escribinos por WhatsApp',
    caption: 'Promos al instante',
    abTitles: ['Vidriera viva', 'Promos sin imprenta'],
    aiRequest: null,
    attachments: [],
    author: 'Agustín',
    desiredDate: null,
    stage: 'script-ready',
    cast: null,
    pieceId: null,
    videoSlug: null,
    notes: null,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
    status: 'script-ready',
    turn: 'Esteban',
    scheduledAt: null,
    publishedUrl: null,
    linkedTitle: null,
    ...overrides,
  };
}

export function socialRhythm(overrides: Partial<SocialRhythm> = {}): SocialRhythm {
  return {
    weekStart: '2026-12-14',
    weekEnd: '2026-12-20',
    rows: [
      { brand: 'acme', brandName: 'Acme', network: 'instagram', target: 3, count: 3, videosTarget: 2, videosCount: 1, met: false, active: true },
      { brand: 'acme', brandName: 'Acme', network: 'facebook', target: 3, count: 1, videosTarget: null, videosCount: 0, met: false, active: true },
      { brand: 'acme', brandName: 'Acme', network: 'linkedin', target: 1, count: 0, videosTarget: null, videosCount: 0, met: false, active: false },
    ],
    ...overrides,
  };
}
