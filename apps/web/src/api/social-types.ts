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

export type SocialScheduleVideo = {
  slug: string;
  title: string;
  file: string | null;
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
  video: SocialScheduleVideo | null;
  connection: { id: string; label: string; handle: string | null };
  ready: boolean;
  outOfSync: boolean;
  missingCrossPost: SocialNetwork | null;
};

export type CreatedSocialScheduleItem = SocialScheduleItem & { crossPosted: SocialScheduleItem | null };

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
  youtube: YoutubeVideoState | null;
};

export const YOUTUBE_VIDEO_STATUSES = ['published', 'scheduled', 'uploading', 'queued', 'failed'] as const;

export type YoutubeVideoStatus = (typeof YOUTUBE_VIDEO_STATUSES)[number];

export type YoutubeVideoState = {
  status: YoutubeVideoStatus;
  at: string | null;
  url: string | null;
};

export const VIDEO_SCHEDULE_STATUSES = ['published', 'scheduled', 'unscheduled'] as const;

export type VideoScheduleStatus = (typeof VIDEO_SCHEDULE_STATUSES)[number];

export const SOCIAL_BRIEF_FORMATS = ['reel', 'video', 'carousel', 'post', 'story', 'short'] as const;

export type SocialBriefFormat = (typeof SOCIAL_BRIEF_FORMATS)[number];

export const SOCIAL_BRIEF_STAGES = ['idea', 'script-ready'] as const;

export type SocialBriefStage = (typeof SOCIAL_BRIEF_STAGES)[number];

export const SOCIAL_BRIEF_STATUSES = ['idea', 'script-ready', 'in-production', 'approved', 'scheduled', 'published'] as const;

export type SocialBriefStatus = (typeof SOCIAL_BRIEF_STATUSES)[number];

export const SOCIAL_BRIEF_CASTS = ['terminado', 'finalista', 'prueba-de-concepto', 'descartado'] as const;

export type SocialBriefCast = (typeof SOCIAL_BRIEF_CASTS)[number];

export type SocialBriefAttachment = {
  name: string;
  url: string;
  type: string | null;
  poster: string | null;
};

export type SocialBrief = {
  id: string;
  externalId: string | null;
  brand: string;
  title: string;
  format: SocialBriefFormat;
  networks: SocialNetwork[];
  audience: string | null;
  pain: string | null;
  hook: string | null;
  scenes: string[];
  cta: string | null;
  caption: string | null;
  abTitles: string[];
  aiRequest: string | null;
  attachments: SocialBriefAttachment[];
  author: string | null;
  desiredDate: string | null;
  stage: SocialBriefStage;
  cast: SocialBriefCast | null;
  pieceId: string | null;
  videoSlug: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  status: SocialBriefStatus;
  turn: string;
  scheduledAt: string | null;
  publishedUrl: string | null;
  linkedTitle: string | null;
};

export type SocialBriefQuery = {
  brand?: string;
  unscheduled?: boolean;
};

export type NewSocialBrief = {
  brand: string;
  title: string;
  format: SocialBriefFormat;
  networks: SocialNetwork[];
  audience?: string | null;
  pain?: string | null;
  hook?: string | null;
  scenes?: string[];
  cta?: string | null;
  caption?: string | null;
  abTitles?: string[];
  aiRequest?: string | null;
  author?: string | null;
  desiredDate?: string | null;
  stage?: SocialBriefStage;
};

export type SocialBriefPatch = Partial<NewSocialBrief> & { cast?: SocialBriefCast | null };

export type SocialRhythmRow = {
  brand: string;
  brandName: string;
  network: SocialNetwork;
  target: number;
  count: number;
  videosTarget: number | null;
  videosCount: number;
  met: boolean;
  active: boolean;
};

export type SocialRhythm = {
  weekStart: string;
  weekEnd: string;
  rows: SocialRhythmRow[];
};
