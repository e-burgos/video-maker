import { handleCreateGenerativeShot, handleQuoteGenerativeShots } from './handlers/generative-shot-handler';
import {
  handleCancelPieceProducerTurn,
  handleCreatePieceProducerMessage,
  handleGetPieceProducer,
  handleGetPieceProducerTurn,
} from './handlers/piece-producer-handler';
import { handleOrderCategoriesByPlaylists } from './handlers/category-playlist-order-handler';
import type { ServerConfig } from '../config/server-config';
import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { httpStatusFor } from '../errors/http-status-for';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { toErrorPayload } from '../errors/to-error-payload';
import { handleGetArtifact } from './handlers/artifact-handler';
import {
  handleListPublishableVideos,
  handleApproveSocialPiece,
  handleConfirmScheduleItem,
  handleCreateScheduleItem,
  handleCreateSocialConnection,
  handleCreateSocialPiece,
  handleDeleteScheduleItem,
  handleDeleteSocialConnection,
  handleDeleteSocialPiece,
  handleGetScheduleHandoff,
  handleGetSocialCalendar,
  handleGetSocialPiece,
  handleGetSocialPieceFile,
  handleListSocialConnections,
  handleListSocialFormats,
  handleGeneratePiecePhoto,
  handlePutSocialImage,
  handleListSocialPieces,
  handlePatchSocialPiece,
  handlePutBrandSocialLink,
  handleRenderSocialPiece,
  handleUpdateScheduleItem,
  handleUpdateSocialConnection,
  handleCreateSocialBrief,
  handleDeleteSocialBrief,
  handleExportSocialBriefs,
  handleGetSocialBrief,
  handleGetSocialRhythm,
  handleImportSocialBriefs,
  handleListSocialBriefs,
  handlePatchSocialBrief,
} from './handlers/social-handler';
import { handleGetGenerated } from './handlers/generated-handler';
import { handleDeleteAsset, handleListAssets, handleUploadAsset } from './handlers/assets-handler';
import { handleCopyAsset } from './handlers/asset-copy-handler';
import {
  handleConfirmInboxAsset,
  handleDeleteInboxAsset,
  handleListInbox,
  handleUploadToInbox,
} from './handlers/asset-inbox-handler';
import { handleProbeMedia } from './handlers/probe-handler';
import { handleExtractFrames } from './handlers/frames-handler';
import { handlePreviewImages } from './handlers/image-preview-handler';
import { handleGetProjectText, handlePutProjectText } from './handlers/project-text-handler';
import { handleImportBrandMusic, handleImportMusic, handleSearchFreeMusic } from './handlers/music-handler';
import { handleImportMedia, handleSearchFreeMedia } from './handlers/free-media-handler';
import {
  handleCancelRenderJob,
  handleCreateRenderJob,
  handleGetRenderJob,
  handleListRenderJobs,
  handleRetryRenderJob,
} from './handlers/jobs-handler';
import {
  handleGetEditDecisionList,
  handleGetTimeline,
  handlePutEditDecisionList,
  handlePutTimeline,
} from './handlers/montage-handler';
import {
  handleCancelProducerTurn,
  handleCreateProducerMessage,
  handleGetProducer,
  handleGetProducerTurn,
} from './handlers/producer-handler';
import { handleGetOpenRouterModels } from './handlers/openrouter-models-handler';
import {
  handleDeleteOpenRouterKey,
  handleGetProducerSettings,
  handlePutOpenRouterKey,
  handlePutProducerSettings,
} from './handlers/producer-settings-handler';
import {
  handleCreateProject,
  handleDeleteProject,
  handleGetProject,
  handleListProjects,
  handlePutProjectBrand,
  handlePutProjectNetworks,
  handlePutProjectPieceType,
  handlePutProjectPlacement,
} from './handlers/projects-handler';
import {
  handleCreateCategory,
  handleCreateFolder,
  handleDeleteCategory,
  handleDeleteFolder,
  handleSetFolderBrands,
  handleListFolders,
  handleRenameFolder,
} from './handlers/folders-handler';
import { handleFolderOverview } from './handlers/folder-overview-handler';
import {
  handleGetStoryboard,
  handleGetStoryboardPrompts,
  handlePutStoryboard,
} from './handlers/storyboard-handler';
import {
  handleGetMotionBrief,
  handleGetMotionOverview,
  handleGetMotionStoryboard,
  handleListMotionBrands,
  handlePutMotionBrief,
  handlePutMotionStoryboard,
} from './handlers/motion-handler';
import {
  handleCreateBrand,
  handleDeleteBrand,
  handleGetBrand,
  handleGetBrandFile,
  handleListBrands,
  handleGetHiddenBuiltInBrands,
  handlePutHiddenBuiltInBrands,
  handlePutBrand,
  handleGetBrandPreviewFile,
  handlePostBrandFont,
  handlePostBrandPreview,
  handlePutBrandFile,
} from './handlers/brands-handler';
import { handleGetMaterialReview, handlePutMaterialReview } from './handlers/material-review-handler';
import { handleApproveProposal, handleGetProposal, handlePutProposal } from './handlers/proposal-handler';
import { handleGetVoiceDirection, handlePutVoiceDirection } from './handlers/voice-direction-handler';
import { handleGetVoice, handlePutVoiceScene } from './handlers/voice-handler';
import { handleGetVoicePreview } from './handlers/voice-preview-handler';
import {
  handleDeleteGeminiKey,
  handleGetGeminiSettings,
  handlePutGeminiKey,
  handlePutGeminiSettings,
} from './handlers/gemini-settings-handler';
import {
  handleDeleteElevenLabsKey,
  handleGetElevenLabsSettings,
  handlePutElevenLabsKey,
  handlePutElevenLabsVoices,
} from './handlers/elevenlabs-settings-handler';
import { handleListVoices } from './handlers/voices-handler';
import {
  handleAddVideoToYoutubePlaylist,
  handleConnectYoutube,
  handleCreateYoutubePlaylist,
  handleDisconnectYoutube,
  handleGetYoutubeIntegration,
  handleListYoutubePlaylists,
  handlePutYoutubeClient,
} from './handlers/youtube-integration-handler';
import {
  handleCreatePublishQueueItem,
  handleDeletePublishQueueItem,
  handleGetCategoryPlaylists,
  handleGetPublishQueue,
  handlePutCategoryPlaylists,
  handlePutPublishQueueSettings,
  handleUpdatePublishQueueItem,
} from './handlers/publish-queue-handler';
import {
  handleDraftYoutubeMetadata,
  handleGetYoutubePublishOptions,
  handleListPublications,
} from './handlers/youtube-publish-handler';
import {
  handleDisconnectYoutubeChannel,
  handleGetProjectYoutubeChannel,
  handleListYoutubeChannels,
  handlePutProjectYoutubeChannel,
  handleSetDefaultYoutubeChannel,
} from './handlers/youtube-channels-handler';
import { handleGetReference, handleListReferences } from './handlers/references-handler';
import { handleGetRenderReviews } from './handlers/reviews-handler';
import { handlePutVisualReview } from './handlers/visual-review-handler';
import { handleGetAppUpdate } from './handlers/app-update-handler';
import { handleGetCapabilities } from './handlers/capabilities-handler';
import { handleHealth } from './health-handler';
import { JSON_CONTENT_TYPE } from './http-message';
import type { HttpRequestLine, HttpResponse } from './http-message';
import { evaluateLocalAccess, sessionCookieHeaderValue } from './local-access-guard';
import type { RenderApiRuntime } from './render-api-runtime';
import { normalizePath, routeRequest } from './router';
import type { RouteMatch } from './router';
import type { RouteId } from './routes';
import { handleStaticWeb } from './static-web-handler';

const API_PATH_PREFIX = '/api';
const PATH_PARSE_BASE = 'http://render-api.invalid';
const UNPREFIXED_HEALTH_PATHNAME = '/health';

function stripApiPrefix(pathname: string): string {
  const stripped = pathname.slice(API_PATH_PREFIX.length);
  return stripped === '' ? '/' : stripped;
}

async function dispatchMatch(
  match: RouteMatch,
  pathname: string,
  request: HttpRequestLine,
  deps: RenderApiDependencies,
  store: StoreConfig,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  if (match.kind === 'not-found') {
    throw new PipelineStageError({ code: 'ROUTE_NOT_FOUND', stage: null, resource: pathname });
  }

  if (match.kind === 'method-not-allowed') {
    throw new PipelineStageError({
      code: 'METHOD_NOT_ALLOWED',
      stage: null,
      resource: pathname,
      expected: match.allow.join(', '),
    });
  }

  const params = match.params ?? {};

  return dispatchRoute(match.id, params, request, deps, store, runtime);
}

async function dispatchApiRoute(
  pathname: string,
  request: HttpRequestLine,
  deps: RenderApiDependencies,
  store: StoreConfig,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  return dispatchMatch(routeRequest(request.method, pathname), pathname, request, deps, store, runtime);
}

export async function handleRequest(
  request: HttpRequestLine,
  deps: RenderApiDependencies,
  store: StoreConfig,
  runtime: RenderApiRuntime,
  config: ServerConfig,
): Promise<HttpResponse> {
  try {
    const url = new URL(request.path, PATH_PARSE_BASE);
    const pathname = normalizePath(url.pathname);

    if (config.accessToken !== null) {
      const decision = evaluateLocalAccess({
        accessToken: config.accessToken,
        port: config.port,
        method: request.method,
        pathname,
        query: url.searchParams,
        headers: request.headers,
      });

      if (decision.kind === 'deny') {
        throw new PipelineStageError({ code: 'ACCESS_DENIED', stage: null });
      }

      if (decision.kind === 'redirect-with-cookie') {
        return {
          status: 302,
          headers: { location: '/', 'set-cookie': sessionCookieHeaderValue(decision.cookieValue) },
          body: undefined,
        };
      }
    }

    if (config.webRoot === null) {
      return await dispatchApiRoute(pathname, request, deps, store, runtime);
    }

    if (pathname === UNPREFIXED_HEALTH_PATHNAME) {
      return await dispatchApiRoute(pathname, request, deps, store, runtime);
    }

    if (pathname === API_PATH_PREFIX || pathname.startsWith(`${API_PATH_PREFIX}/`)) {
      const strippedPathname = normalizePath(stripApiPrefix(pathname));
      return await dispatchApiRoute(strippedPathname, request, deps, store, runtime);
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      return await handleStaticWeb(config.webRoot, pathname);
    }

    throw new PipelineStageError({ code: 'ROUTE_NOT_FOUND', stage: null, resource: pathname });
  } catch (cause) {
    return toErrorResponse(cause, deps);
  }
}

async function dispatchRoute(
  id: RouteId,
  params: Readonly<Record<string, string>>,
  request: HttpRequestLine,
  deps: RenderApiDependencies,
  store: StoreConfig,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  switch (id) {
      case 'health':
        return await handleHealth(deps, store, runtime);
      case 'app.update':
        return await handleGetAppUpdate();
      case 'capabilities':
        return await handleGetCapabilities(deps, store);
      case 'voices.list':
        return await handleListVoices(deps);
      case 'voices.preview':
        return await handleGetVoicePreview(deps, params, runtime);
      case 'projects.list':
        return await handleListProjects(deps, store);
      case 'projects.create':
        return await handleCreateProject(deps, store, params, request, runtime.uploadSerializer);
      case 'projects.detail':
        return await handleGetProject(deps, store, params);
      case 'projects.delete':
        return await handleDeleteProject(deps, store, params);
      case 'projects.placement.put':
        return await handlePutProjectPlacement(deps, store, params, request);
      case 'projects.brand.put':
        return await handlePutProjectBrand(deps, store, params, request, runtime.uploadSerializer);
      case 'projects.pieceType.put':
        return await handlePutProjectPieceType(deps, store, params, request);
      case 'projects.networks.put':
        return await handlePutProjectNetworks(deps, store, params, request);
      case 'brands.list':
        return await handleListBrands(deps, store);
      case 'brands.create':
        return await handleCreateBrand(deps, store, request);
      case 'brands.detail':
        return await handleGetBrand(deps, store, params);
      case 'brands.update':
        return await handlePutBrand(deps, store, params, request);
      case 'brands.delete':
        return await handleDeleteBrand(deps, store, params);
      case 'brands.files.put':
        return await handlePutBrandFile(deps, store, params, request);
      case 'brands.files.get':
        return await handleGetBrandFile(deps, store, params, request);
      case 'brands.preview.create':
        return await handlePostBrandPreview(deps, store, runtime, params, request);
      case 'brands.preview.get':
        return await handleGetBrandPreviewFile(deps, store, params, request);
      case 'brands.fonts.add':
        return await handlePostBrandFont(deps, store, params, request);
      case 'settings.brands.hiddenBuiltIn.get':
        return await handleGetHiddenBuiltInBrands(deps);
      case 'settings.brands.hiddenBuiltIn.put':
        return await handlePutHiddenBuiltInBrands(deps, request);
      case 'folders.list':
        return await handleListFolders(deps);
      case 'folders.create':
        return await handleCreateFolder(deps, params, request);
      case 'folders.rename':
        return await handleRenameFolder(deps, params, request);
      case 'folders.delete':
        return await handleDeleteFolder(deps, params);
      case 'folders.brands.put':
        return await handleSetFolderBrands(deps, store, params, request);
      case 'folders.overview':
        return await handleFolderOverview(deps, params);
      case 'folders.categories.create':
        return await handleCreateCategory(deps, params, request);
      case 'folders.categories.delete':
        return await handleDeleteCategory(deps, params);
      case 'projects.assets.list':
        return await handleListAssets(deps, store, params);
      case 'projects.assets.upload':
        return await handleUploadAsset(deps, store, params, request, runtime);
      case 'projects.assets.delete':
        return await handleDeleteAsset(deps, store, params, request, runtime);
      case 'projects.generativeShots.create':
        return await handleCreateGenerativeShot(deps, store, params, request);
      case 'projects.generativeShots.quote':
        return await handleQuoteGenerativeShots(deps, store, params, request);
      case 'projects.assets.copy':
        return await handleCopyAsset(deps, store, params, request, runtime);
      case 'projects.inbox.list':
        return await handleListInbox(deps, store, params);
      case 'projects.inbox.upload':
        return await handleUploadToInbox(deps, store, params, request, runtime);
      case 'projects.inbox.delete':
        return await handleDeleteInboxAsset(deps, store, params, runtime);
      case 'projects.inbox.confirm':
        return await handleConfirmInboxAsset(deps, store, params, request, runtime);
      case 'projects.probe':
        return await handleProbeMedia(deps, store, params, request);
      case 'projects.frames':
        return await handleExtractFrames(deps, store, params, request);
      case 'projects.text.get':
        return await handleGetProjectText(deps, store, params, request);
      case 'projects.text.put':
        return await handlePutProjectText(deps, store, params, request);
      case 'projects.music.search':
        return await handleSearchFreeMusic(deps, store, params, request, runtime);
      case 'brands.music.import':
        return await handleImportBrandMusic(deps, store, params, request, runtime);
      case 'projects.music.import':
        return await handleImportMusic(deps, store, params, request, runtime);
      case 'projects.media.search':
        return await handleSearchFreeMedia(deps, store, params, request, runtime);
      case 'projects.media.import':
        return await handleImportMedia(deps, store, params, request, runtime);
      case 'projects.images.preview':
        return await handlePreviewImages(deps, store, params, request);
      case 'projects.timeline.get':
        return await handleGetTimeline(deps, store, params);
      case 'projects.timeline.put':
        return await handlePutTimeline(deps, store, params, request);
      case 'projects.edl.get':
        return await handleGetEditDecisionList(deps, store, params);
      case 'projects.edl.put':
        return await handlePutEditDecisionList(deps, store, params, request);
      case 'projects.files.get':
        return await handleGetArtifact(deps, store, params, request);
      case 'projects.generated.get':
        return await handleGetGenerated(deps, store, params, runtime.jobs);
      case 'projects.storyboard.get':
        return await handleGetStoryboard(deps, store, params);
      case 'projects.storyboard.put':
        return await handlePutStoryboard(deps, store, params, request);
      case 'projects.storyboard.prompts':
        return await handleGetStoryboardPrompts(deps, store, params);
      case 'projects.voice.get':
        return await handleGetVoice(deps, store, params);
      case 'projects.voice.scene.put':
        return await handlePutVoiceScene(deps, store, params, request);
      case 'projects.voice.direction.get':
        return await handleGetVoiceDirection(deps, store, params);
      case 'projects.voice.direction.put':
        return await handlePutVoiceDirection(deps, store, params, request);
      case 'projects.proposal.get':
        return await handleGetProposal(deps, store, params, runtime);
      case 'projects.proposal.put':
        return await handlePutProposal(deps, store, params, request, runtime);
      case 'projects.material-review.get':
        return await handleGetMaterialReview(deps, store, params);
      case 'projects.material-review.put':
        return await handlePutMaterialReview(deps, store, params, request);
      case 'projects.proposal.approve':
        return await handleApproveProposal(deps, store, params, request, runtime);
      case 'motion.brands.list':
        return await handleListMotionBrands(deps, store);
      case 'projects.motion.brief.get':
        return await handleGetMotionBrief(deps, store, params);
      case 'projects.motion.brief.put':
        return await handlePutMotionBrief(deps, store, params, request);
      case 'projects.motion.storyboard.get':
        return await handleGetMotionStoryboard(deps, store, params);
      case 'projects.motion.storyboard.put':
        return await handlePutMotionStoryboard(deps, store, params, request);
      case 'projects.motion.overview.get':
        return await handleGetMotionOverview(deps, store, params, runtime.jobs);
      case 'settings.producer.get':
        return await handleGetProducerSettings(deps, runtime);
      case 'settings.producer.put':
        return await handlePutProducerSettings(deps, runtime, request);
      case 'settings.producer.openrouterModels.get':
        return await handleGetOpenRouterModels(deps, runtime, request);
      case 'settings.producer.openrouterKey.put':
        return await handlePutOpenRouterKey(deps, request);
      case 'settings.producer.openrouterKey.delete':
        return await handleDeleteOpenRouterKey(deps);
      case 'settings.voice.elevenlabs.get':
        return await handleGetElevenLabsSettings(deps);
      case 'settings.voice.elevenlabsKey.put':
        return await handlePutElevenLabsKey(deps, request);
      case 'settings.voice.elevenlabsKey.delete':
        return await handleDeleteElevenLabsKey(deps);
      case 'settings.voice.elevenlabsVoices.put':
        return await handlePutElevenLabsVoices(deps, request);
      case 'settings.gemini.get':
        return await handleGetGeminiSettings(deps);
      case 'settings.gemini.put':
        return await handlePutGeminiSettings(deps, request);
      case 'settings.geminiKey.put':
        return await handlePutGeminiKey(deps, request);
      case 'settings.geminiKey.delete':
        return await handleDeleteGeminiKey(deps);
      case 'folders.pieceProducer.get':
        return await handleGetPieceProducer(deps, store, params, runtime);
      case 'folders.pieceProducer.messages':
        return await handleCreatePieceProducerMessage(deps, store, params, request, runtime);
      case 'folders.pieceProducer.turn.get':
        return await handleGetPieceProducerTurn(params, runtime);
      case 'folders.pieceProducer.turn.cancel':
        return await handleCancelPieceProducerTurn(params, runtime);
      case 'projects.producer.get':
        return await handleGetProducer(deps, store, params, runtime);
      case 'projects.producer.messages':
        return await handleCreateProducerMessage(deps, store, params, request, runtime);
      case 'projects.producer.turn.get':
        return await handleGetProducerTurn(params, runtime);
      case 'projects.producer.turn.cancel':
        return await handleCancelProducerTurn(params, runtime);
      case 'integrations.youtube.get':
        return await handleGetYoutubeIntegration(runtime);
      case 'integrations.youtube.client.put':
        return await handlePutYoutubeClient(runtime, request);
      case 'integrations.youtube.connect':
        return await handleConnectYoutube(runtime);
      case 'integrations.youtube.disconnect':
        return await handleDisconnectYoutube(runtime);
      case 'integrations.youtube.channels.list':
        return await handleListYoutubeChannels(runtime);
      case 'integrations.youtube.channels.disconnect':
        return await handleDisconnectYoutubeChannel(runtime, params);
      case 'integrations.youtube.channels.default':
        return await handleSetDefaultYoutubeChannel(runtime, params);
      case 'integrations.youtube.playlists.list':
        return await handleListYoutubePlaylists(runtime, request);
      case 'integrations.youtube.playlists.create':
        return await handleCreateYoutubePlaylist(runtime, request);
      case 'integrations.youtube.playlists.items.add':
        return await handleAddVideoToYoutubePlaylist(runtime, params, request);
      case 'integrations.youtube.categoryPlaylists.get':
        return await handleGetCategoryPlaylists(deps, runtime);
      case 'integrations.youtube.categoryPlaylists.put':
        return await handlePutCategoryPlaylists(deps, request, runtime);
      case 'integrations.youtube.categoryPlaylists.order':
        return await handleOrderCategoriesByPlaylists(deps, runtime);
      case 'social.images.generate':
        return await handleGeneratePiecePhoto(deps, store, request);
      case 'social.images.put':
        return await handlePutSocialImage(deps, store, params, request);
      case 'social.formats.list':
        return handleListSocialFormats();
      case 'social.connections.list':
        return handleListSocialConnections(deps);
      case 'social.connections.create':
        return await handleCreateSocialConnection(deps, request);
      case 'social.connections.update':
        return await handleUpdateSocialConnection(deps, params, request);
      case 'social.connections.delete':
        return handleDeleteSocialConnection(deps, params);
      case 'social.brands.links.put':
        return await handlePutBrandSocialLink(deps, params, request);
      case 'social.pieces.list':
        return await handleListSocialPieces(deps, store, request);
      case 'social.pieces.create':
        return await handleCreateSocialPiece(deps, store, request);
      case 'social.pieces.detail':
        return await handleGetSocialPiece(deps, store, params);
      case 'social.pieces.patch':
        return await handlePatchSocialPiece(deps, store, params, request);
      case 'social.pieces.delete':
        return await handleDeleteSocialPiece(deps, store, params);
      case 'social.pieces.render':
        return await handleRenderSocialPiece(deps, store, params);
      case 'social.pieces.approve':
        return await handleApproveSocialPiece(deps, store, params, request);
      case 'social.pieces.files.get':
        return await handleGetSocialPieceFile(deps, store, params);
      case 'social.videos.list':
        return await handleListPublishableVideos(deps, store, request, runtime);
      case 'social.schedule.list':
        return await handleGetSocialCalendar(deps, store, request);
      case 'social.schedule.create':
        return await handleCreateScheduleItem(deps, store, request);
      case 'social.schedule.update':
        return await handleUpdateScheduleItem(deps, params, request);
      case 'social.schedule.delete':
        return handleDeleteScheduleItem(deps, params);
      case 'social.schedule.handoff':
        return handleGetScheduleHandoff(deps, store, params);
      case 'social.schedule.confirm':
        return await handleConfirmScheduleItem(deps, params, request);
      case 'social.briefs.list':
        return await handleListSocialBriefs(deps, store, request, runtime);
      case 'social.briefs.create':
        return await handleCreateSocialBrief(deps, store, request, runtime);
      case 'social.briefs.import':
        return await handleImportSocialBriefs(deps, store, request, runtime);
      case 'social.briefs.export':
        return await handleExportSocialBriefs(deps, store, request, runtime);
      case 'social.briefs.detail':
        return await handleGetSocialBrief(deps, store, params, runtime);
      case 'social.briefs.patch':
        return await handlePatchSocialBrief(deps, store, params, request, runtime);
      case 'social.briefs.delete':
        return handleDeleteSocialBrief(deps, params);
      case 'social.rhythm.get':
        return await handleGetSocialRhythm(deps, store, request);
      case 'publishQueue.get':
        return await handleGetPublishQueue(deps, runtime);
      case 'publishQueue.items.create':
        return await handleCreatePublishQueueItem(deps, store, request, runtime);
      case 'publishQueue.items.update':
        return await handleUpdatePublishQueueItem(deps, params, request, runtime);
      case 'publishQueue.items.delete':
        return await handleDeletePublishQueueItem(deps, params, runtime);
      case 'publishQueue.settings.put':
        return await handlePutPublishQueueSettings(deps, request, runtime);
      case 'projects.publish.youtube.options':
        return await handleGetYoutubePublishOptions(deps, store, params, request, runtime);
      case 'projects.publish.youtube.draft':
        return await handleDraftYoutubeMetadata(deps, store, params, request, runtime);
      case 'projects.publish.youtube.channel.get':
        return await handleGetProjectYoutubeChannel(deps, store, params, runtime);
      case 'projects.publish.youtube.channel.put':
        return await handlePutProjectYoutubeChannel(deps, store, params, request, runtime);
      case 'projects.publications.list':
        return await handleListPublications(deps, store, params);
      case 'projects.reviews.get':
        return await handleGetRenderReviews(deps, store, params, request);
      case 'projects.reviews.visual.put':
        return await handlePutVisualReview(deps, store, params, request);
      case 'projects.references.list':
        return await handleListReferences(deps, store, params);
      case 'projects.references.get':
        return await handleGetReference(deps, store, params);
      case 'projects.jobs.create':
        return await handleCreateRenderJob(deps, store, params, request, runtime);
      case 'projects.jobs.list':
        return await handleListRenderJobs(params, runtime);
      case 'jobs.detail':
        return await handleGetRenderJob(params, runtime);
      case 'jobs.cancel':
        return await handleCancelRenderJob(params, runtime);
      case 'jobs.retry':
        return await handleRetryRenderJob(deps, store, params, runtime);
      default:
        return id satisfies never;
    }
}

export function toErrorResponse(cause: unknown, deps: RenderApiDependencies): HttpResponse {
  const error = toErrorPayload(cause);
  deps.logger.error({ event: 'request-failed', detail: { code: error.code } });

  return {
    status: httpStatusFor(error.code),
    headers:
      error.code === 'METHOD_NOT_ALLOWED' && error.expected !== undefined
        ? { 'content-type': JSON_CONTENT_TYPE, allow: error.expected }
        : { 'content-type': JSON_CONTENT_TYPE },
    body: { error },
  };
}
