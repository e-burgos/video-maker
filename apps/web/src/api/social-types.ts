import type { ProjectMode } from './render-api-types';

export const SOCIAL_NETWORKS = ['instagram', 'facebook', 'linkedin', 'whatsapp', 'google-business', 'youtube'] as const;

export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];

export const SOCIAL_CONNECTION_METHODS = ['business-suite', 'linkedin-page', 'linkedin-profile', 'whatsapp-business', 'google-business-profile', 'youtube-channel'] as const;

export type SocialConnectionMethod = (typeof SOCIAL_CONNECTION_METHODS)[number];

export const SOCIAL_FORMAT_PURPOSES = ['post', 'story', 'profile', 'cover', 'thumbnail'] as const;

export type SocialFormatPurpose = (typeof SOCIAL_FORMAT_PURPOSES)[number];

export const SOCIAL_PIECE_STATUSES = ['draft', 'in-review', 'approved'] as const;

export type SocialPieceStatus = (typeof SOCIAL_PIECE_STATUSES)[number];

export const SOCIAL_SCHEDULE_STATUSES = ['planned', 'scheduled', 'published', 'cancelled'] as const;

export type SocialScheduleStatus = (typeof SOCIAL_SCHEDULE_STATUSES)[number];

export type SocialFormat = {
  id: string;
  network: SocialNetwork;
  label: string;
  widthPx: number;
  heightPx: number;
  minSlides: number;
  maxSlides: number;
  output: 'jpg' | 'pdf';
  captionMaxChars: number;
  maxHashtags: number;
  guidance: string;
  purpose: SocialFormatPurpose;
};

export type SocialPieceContent = {
  caption: string;
  hashtags: string[];
  firstComment: string | null;
  altText: string | null;
  documentTitle: string | null;
  slideCount: number;
};

export type SocialPiece = {
  id: string;
  brand: string;
  format: SocialFormat;
  title: string;
  status: SocialPieceStatus;
  content: SocialPieceContent;
  composedCaption: string;
  renderUpToDate: boolean;
  files: string[];
  warnings: string[];
  approvedAt: string | null;
  createdAt: string;
  schedule: SocialPieceSchedule | null;
  updatedAt: string;
};

export type SocialConnectionAccount = Record<string, string>;

export type SocialConnection = {
  id: string;
  network: SocialNetwork;
  label: string;
  handle: string | null;
  method: SocialConnectionMethod;
  account: SocialConnectionAccount;
  brands: string[];
  openUrl: string | null;
};

export type SocialConnectionLink = {
  brand: string;
  network: SocialNetwork;
  connectionId: string;
};

export type SocialConnections = {
  connections: SocialConnection[];
};

export type NewSocialConnection = {
  network: SocialNetwork;
  label: string;
  handle?: string;
  method: SocialConnectionMethod;
  account?: SocialConnectionAccount;
};

export type SocialSchedulePiece = {
  id: string;
  title: string;
  format: string;
  status: string;
  thumbnail: string | null;
  files: string[];
};

export type SocialScheduleItem = {
  kind: 'social';
  id: string;
  brand: string;
  network: SocialNetwork;
  connectionId: string;
  pieceId: string | null;
  videoSlug: string | null;
  scheduledAt: string;
  status: SocialScheduleStatus;
  externalUrl: string | null;
  notes: string | null;
  piece: SocialSchedulePiece | null;
  connection: { id: string; label: string; handle: string | null };
  ready: boolean;
  outOfSync: boolean;
};

export type YoutubeScheduleEntry = {
  kind: 'youtube';
  id: string;
  brand: string;
  slug: string;
  title: string;
  scheduledAt: string;
  status: string;
  url: string | null;
  file: string | null;
};

export type CalendarEntry = SocialScheduleItem | YoutubeScheduleEntry;

export type SocialScheduleQuery = {
  brand?: string;
  from?: string;
  to?: string;
};

export type SocialScheduleItemPatch = {
  scheduledAt?: string;
  notes?: string | null;
  status?: 'cancelled' | 'published' | 'planned';
  externalUrl?: string | null;
};

export type SocialHandoff = {
  item: SocialScheduleItem;
  method: SocialConnectionMethod;
  openUrl: string | null;
  handle: string | null;
  scheduledLocal: string;
  timeZone: string;
  postType: string;
  caption: string;
  firstComment: string | null;
  altText: string | null;
  documentTitle: string | null;
  files: string[];
};

export type SocialPieceText = {
  caption: string;
  hashtags: string[];
  altText: string | null;
};

export type SocialPieceSchedule = {
  id: string;
  scheduledAt: string;
  status: string;
  connectionId: string;
};

export type NewSocialScheduleItem = {
  pieceId?: string;
  video?: { slug: string; file: string; network: SocialNetwork; placement?: VideoPlacement };
  brand?: string;
  scheduledAt: string;
  connectionId: string;
  notes?: string | null;
};

export const VIDEO_PLACEMENTS = ['reel', 'story', 'feed', 'short', 'video', 'status'] as const;

export type VideoPlacement = (typeof VIDEO_PLACEMENTS)[number];

export type VideoPlacementOption = { network: SocialNetwork; placement: VideoPlacement };

export type PublishableVideo = {
  slug: string;
  title: string;
  brand: string | null;
  file: string;
  width: number;
  height: number;
  durationSec: number;
  renderedAt: string | null;
  networks: SocialNetwork[];
  placements: VideoPlacementOption[];
  mode: ProjectMode | null;
  targetNetworks: SocialNetwork[];
  scheduleStatus: VideoScheduleStatus;
};

export const VIDEO_SCHEDULE_STATUSES = ['published', 'scheduled', 'unscheduled'] as const;

export type VideoScheduleStatus = (typeof VIDEO_SCHEDULE_STATUSES)[number];
