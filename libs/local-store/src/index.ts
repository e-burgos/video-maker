export { openStudioDatabase, IN_MEMORY_DATABASE_PATH } from './database/open-studio-database';
export type { StudioDatabase } from './database/open-studio-database';

export { applyMigrations, currentUserVersion, MIGRATIONS } from './database/migrations';
export type { Migration } from './database/migrations';

export { PROJECT_MODES, usesFootagePipeline, usesStoryboardPipeline } from './schema/project-mode';
export type { ProjectMode } from './schema/project-mode';
export { isPieceType, PIECE_TYPES } from './schema/piece-type';
export type { PieceType } from './schema/piece-type';

export * as studioSchema from './schema/studio-schema';

export { createProjectsRepository } from './repositories/projects-repository';
export type { ProjectRecord, ProjectsClock, ProjectsRepository } from './repositories/projects-repository';

export {
  createOrganizationRepository,
  EMPTY_ORGANIZATION,
  UNPLACED_VIDEO,
} from './repositories/organization-repository';
export type {
  Organization,
  OrganizationRepository,
  VideoCategory,
  VideoFolder,
  VideoPlacement,
} from './repositories/organization-repository';

export {
  createProducerRepository,
  PRODUCER_MESSAGE_ROLES,
} from './repositories/producer-repository';
export type {
  ProducerMessage,
  ProducerMessageRole,
  ProducerMessageUsage,
  ProducerRepository,
  ProducerSession,
} from './repositories/producer-repository';

export {
  createJobsRepository,
  UNFINISHED_JOB_STATES,
} from './repositories/jobs-repository';
export type { JobRecord, JobsRepository, NewJobRecord } from './repositories/jobs-repository';

export { createSettingsRepository } from './repositories/settings-repository';
export type { SettingsClock, SettingsRepository } from './repositories/settings-repository';

export { ASSET_STATUSES, createAssetsRepository } from './repositories/assets-repository';
export type {
  AssetRecord,
  AssetsClock,
  AssetsRepository,
  AssetStatus,
  NewPendingAssetRecord,
} from './repositories/assets-repository';

export { PUBLICATION_STATUSES, createPublicationsRepository } from './repositories/publications-repository';
export type {
  NewPublicationRecord,
  PublicationRecord,
  PublicationStatus,
  PublicationsRepository,
  PublicationUpdate,
} from './repositories/publications-repository';

export { PUBLISH_QUEUE_STATUSES, createPublishQueueRepository } from './repositories/publish-queue-repository';
export type {
  NewPublishQueueRecord,
  PublishQueueMetadata,
  PublishQueueRecord,
  PublishQueueRepository,
  PublishQueueStatus,
  PublishQueueUpdate,
} from './repositories/publish-queue-repository';

export {
  SOCIAL_CONNECTION_METHODS,
  SOCIAL_NETWORKS,
  createSocialConnectionsRepository,
} from './repositories/social-connections-repository';
export type {
  BrandSocialLink,
  NewSocialConnectionRecord,
  SocialConnectionAccount,
  SocialConnectionMethod,
  SocialConnectionRecord,
  SocialConnectionUpdate,
  SocialConnectionsRepository,
  SocialNetwork,
} from './repositories/social-connections-repository';

export { SOCIAL_PIECE_STATUSES, createSocialPiecesRepository } from './repositories/social-pieces-repository';
export type {
  NewSocialPieceRecord,
  SocialPieceApproval,
  SocialPieceRecord,
  SocialPieceRender,
  SocialPieceStatus,
  SocialPieceUpdate,
  SocialPiecesRepository,
} from './repositories/social-pieces-repository';

export { SOCIAL_SCHEDULE_STATUSES, createSocialScheduleRepository } from './repositories/social-schedule-repository';
export type {
  NewSocialScheduleRecord,
  SocialScheduleRange,
  SocialScheduleRecord,
  SocialScheduleStatus,
  SocialScheduleRepository,
  SocialScheduleUpdate,
} from './repositories/social-schedule-repository';

export {
  SOCIAL_BRIEF_CASTS,
  SOCIAL_BRIEF_FORMATS,
  SOCIAL_BRIEF_STAGES,
  createSocialBriefsRepository,
} from './repositories/social-briefs-repository';
export type {
  NewSocialBriefRecord,
  SocialBriefAttachment,
  SocialBriefCast,
  SocialBriefFields,
  SocialBriefFormat,
  SocialBriefRecord,
  SocialBriefStage,
  SocialBriefUpdate,
  SocialBriefsRepository,
} from './repositories/social-briefs-repository';
