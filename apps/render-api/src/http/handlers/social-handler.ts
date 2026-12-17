import { join, normalize } from 'node:path/posix';

import type { StoreConfig } from '../../config/store-config';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import {
  createSocialConnection,
  deleteSocialConnection,
  linkBrandConnection,
  listSocialConnections,
  updateSocialConnection,
} from '../../social/social-connections-service';
import { SOCIAL_FORMATS } from '../../social/social-formats';
import {
  approveSocialPiece,
  createSocialPiece,
  deleteSocialPiece,
  getSocialPiece,
  listSocialPieces,
  patchSocialPiece,
  renderSocialPieceById,
  requirePiece,
  withBrandWarnings,
} from '../../social/social-pieces-service';
import { listPublishableVideos } from '../../social/publishable-videos';
import { saveSocialImage } from '../../social/social-images';
import { sampleFileClassifierFor } from '../../jobs/sample-files';
import type { RenderApiRuntime } from '../render-api-runtime';
import { socialPieceDirectory } from '../../social/social-piece-renderer';
import {
  confirmScheduled,
  createScheduleItem,
  deleteScheduleItem,
  scheduleHandoff,
  socialCalendar,
  updateScheduleItem,
} from '../../social/social-schedule-service';
import { contentTypeFor } from '../content-type-for';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { queryValue } from '../query-value';
import { readJsonObjectBody } from '../read-json-object-body';
import type { RouteParams } from '../router';
import { generatePiecePhoto, parsePiecePhotoInput } from '../../gemini/generate-piece-photo';
import { exportSocialBriefs } from '../../social/social-brief-export';
import { importSocialBriefs } from '../../social/social-brief-import';
import { briefViewContext, createSocialBrief, deleteSocialBrief, getSocialBrief, listSocialBriefs, patchSocialBrief } from '../../social/social-briefs-service';
import type { BriefViewContext } from '../../social/social-briefs-service';
import { socialRhythm } from '../../social/social-rhythm';

function json(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function optionalQuery(request: HttpRequestLine, name: string): Record<string, string> {
  const value = queryValue(request.path, name);
  return value === null || value === '' ? {} : { [name]: value };
}

export async function handlePutSocialImage(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const header = request.headers['content-length'];
  const contentLength = header === undefined ? Number.NaN : Number(header);
  if (!Number.isFinite(contentLength) || contentLength < 0) {
    throw new PipelineStageError({ code: 'ASSET_CONTENT_LENGTH_REQUIRED', stage: null, resource: 'content-length' });
  }
  return json(201, await saveSocialImage(deps, store, { name: params.name ?? '', contentLength, body: request.body.stream() }));
}

export async function handleGeneratePiecePhoto(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, await generatePiecePhoto(deps, store, parsePiecePhotoInput(await readJsonObjectBody(request))));
}

export function handleListSocialFormats(): HttpResponse {
  return json(200, { formats: SOCIAL_FORMATS });
}

export function handleListSocialConnections(deps: RenderApiDependencies): HttpResponse {
  return json(200, listSocialConnections(deps));
}

export async function handleCreateSocialConnection(deps: RenderApiDependencies, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, createSocialConnection(deps, await readJsonObjectBody(request)));
}

export async function handleUpdateSocialConnection(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, updateSocialConnection(deps, params.connectionId ?? '', await readJsonObjectBody(request)));
}

export function handleDeleteSocialConnection(deps: RenderApiDependencies, params: RouteParams): HttpResponse {
  deleteSocialConnection(deps, params.connectionId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export async function handlePutBrandSocialLink(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  const body = await readJsonObjectBody(request);
  const connectionId = typeof body.connectionId === 'string' && body.connectionId !== '' ? body.connectionId : null;
  return json(200, linkBrandConnection(deps, params.brand ?? '', params.network ?? '', connectionId));
}

export async function handleListSocialPieces(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  const brand = queryValue(request.path, 'brand');
  return json(200, { pieces: await listSocialPieces(deps, store, brand === null || brand === '' ? undefined : brand) });
}

export async function handleCreateSocialPiece(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, await createSocialPiece(deps, store, await readJsonObjectBody(request)));
}

export async function handleGetSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  return json(200, await getSocialPiece(deps, store, params.pieceId ?? ''));
}

export async function handlePatchSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, await withBrandWarnings(deps, store, patchSocialPiece(deps, params.pieceId ?? '', await readJsonObjectBody(request))));
}

export async function handleDeleteSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  await deleteSocialPiece(deps, store, params.pieceId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export async function handleRenderSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  return json(200, await renderSocialPieceById(deps, store, params.pieceId ?? ''));
}

export async function handleApproveSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, await withBrandWarnings(deps, store, approveSocialPiece(deps, params.pieceId ?? '', await readJsonObjectBody(request))));
}

export async function handleGetSocialPieceFile(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  const pieceId = params.pieceId ?? '';
  requirePiece(deps, pieceId);
  const relative = normalize(params.path ?? '');
  if (relative.startsWith('..') || relative.startsWith('/') || relative.includes('/../')) {
    throw new PipelineStageError({ code: 'ASSET_PATH_INVALID', stage: null, resource: relative });
  }
  const absolutePath = join(socialPieceDirectory(store, pieceId), relative);
  const fileStat = await deps.storage.stat(absolutePath);
  if (fileStat === null || fileStat.kind !== 'file') {
    throw new PipelineStageError({ code: 'ARTIFACT_NOT_FOUND', stage: null, resource: relative });
  }
  return {
    status: 200,
    headers: { 'content-type': contentTypeFor(relative), 'content-length': String(fileStat.sizeBytes), 'cache-control': 'no-store' },
    body: undefined,
    stream: () => deps.storage.openReadStream(absolutePath),
  };
}

export async function handleGetSocialCalendar(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, await socialCalendar(deps, store, { ...optionalQuery(request, 'brand'), ...optionalQuery(request, 'from'), ...optionalQuery(request, 'to') }));
}

export async function handleCreateScheduleItem(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, await createScheduleItem(deps, store, await readJsonObjectBody(request)));
}

export async function handleUpdateScheduleItem(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, updateScheduleItem(deps, params.itemId ?? '', await readJsonObjectBody(request)));
}

export function handleDeleteScheduleItem(deps: RenderApiDependencies, params: RouteParams): HttpResponse {
  deleteScheduleItem(deps, params.itemId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export function handleGetScheduleHandoff(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): HttpResponse {
  return json(200, scheduleHandoff(deps, store, params.itemId ?? ''));
}

export async function handleConfirmScheduleItem(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, confirmScheduled(deps, params.itemId ?? '', await readJsonObjectBody(request)));
}

export async function handleListPublishableVideos(
  deps: RenderApiDependencies,
  store: StoreConfig,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const folderId = queryValue(request.path, 'folder');
  if (folderId === null || folderId === '') {
    throw new PipelineStageError({ code: 'INVALID_INPUT', stage: null, resource: 'folder', expected: 'the project folder id' });
  }
  return json(200, { videos: await listPublishableVideos(deps, store, folderId, (slug) => sampleFileClassifierFor(runtime.jobs, slug)) });
}

function briefContext(deps: RenderApiDependencies, store: StoreConfig, runtime: RenderApiRuntime): BriefViewContext {
  return briefViewContext(deps, store, (slug) => sampleFileClassifierFor(runtime.jobs, slug));
}

export async function handleListSocialBriefs(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine, runtime: RenderApiRuntime): Promise<HttpResponse> {
  const query = { ...optionalQuery(request, 'brand'), ...optionalQuery(request, 'unscheduled') };
  return json(200, { briefs: await listSocialBriefs(deps, briefContext(deps, store, runtime), query) });
}

export async function handleCreateSocialBrief(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine, runtime: RenderApiRuntime): Promise<HttpResponse> {
  return json(201, { brief: await createSocialBrief(deps, store, briefContext(deps, store, runtime), await readJsonObjectBody(request)) });
}

export async function handleGetSocialBrief(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams, runtime: RenderApiRuntime): Promise<HttpResponse> {
  return json(200, { brief: await getSocialBrief(deps, briefContext(deps, store, runtime), params.briefId ?? '') });
}

export async function handlePatchSocialBrief(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const brief = await patchSocialBrief(deps, store, briefContext(deps, store, runtime), params.briefId ?? '', await readJsonObjectBody(request));
  return json(200, { brief });
}

export function handleDeleteSocialBrief(deps: RenderApiDependencies, params: RouteParams): HttpResponse {
  deleteSocialBrief(deps, params.briefId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export async function handleImportSocialBriefs(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine, runtime: RenderApiRuntime): Promise<HttpResponse> {
  return json(200, await importSocialBriefs(deps, store, briefContext(deps, store, runtime), await readJsonObjectBody(request)));
}

export async function handleExportSocialBriefs(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine, runtime: RenderApiRuntime): Promise<HttpResponse> {
  return json(200, await exportSocialBriefs(deps, briefContext(deps, store, runtime), optionalQuery(request, 'brand')));
}

export async function handleGetSocialRhythm(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, await socialRhythm(deps, store, optionalQuery(request, 'week')));
}
