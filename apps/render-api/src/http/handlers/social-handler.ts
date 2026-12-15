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
  listSocialPieces,
  patchSocialPiece,
  renderSocialPieceById,
  requirePiece,
  toPieceView,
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

export function handleListSocialPieces(deps: RenderApiDependencies, request: HttpRequestLine): HttpResponse {
  const brand = queryValue(request.path, 'brand');
  return json(200, { pieces: listSocialPieces(deps, brand === null || brand === '' ? undefined : brand) });
}

export async function handleCreateSocialPiece(deps: RenderApiDependencies, store: StoreConfig, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, await createSocialPiece(deps, store, await readJsonObjectBody(request)));
}

export function handleGetSocialPiece(deps: RenderApiDependencies, params: RouteParams): HttpResponse {
  return json(200, toPieceView(deps, requirePiece(deps, params.pieceId ?? '')));
}

export async function handlePatchSocialPiece(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, patchSocialPiece(deps, params.pieceId ?? '', await readJsonObjectBody(request)));
}

export async function handleDeleteSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  await deleteSocialPiece(deps, store, params.pieceId ?? '');
  return { status: 204, headers: {}, body: undefined };
}

export async function handleRenderSocialPiece(deps: RenderApiDependencies, store: StoreConfig, params: RouteParams): Promise<HttpResponse> {
  return json(200, await renderSocialPieceById(deps, store, params.pieceId ?? ''));
}

export async function handleApproveSocialPiece(deps: RenderApiDependencies, params: RouteParams, request: HttpRequestLine): Promise<HttpResponse> {
  return json(200, approveSocialPiece(deps, params.pieceId ?? '', await readJsonObjectBody(request)));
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

export function handleGetSocialCalendar(deps: RenderApiDependencies, request: HttpRequestLine): HttpResponse {
  return json(200, socialCalendar(deps, { ...optionalQuery(request, 'brand'), ...optionalQuery(request, 'from'), ...optionalQuery(request, 'to') }));
}

export async function handleCreateScheduleItem(deps: RenderApiDependencies, request: HttpRequestLine): Promise<HttpResponse> {
  return json(201, createScheduleItem(deps, await readJsonObjectBody(request)));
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
