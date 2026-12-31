import { resolveMediaProject, toAbsolutePath, workPath, writeCatalog } from '@video-maker/auto-montage';
import type { Catalog, MediaProject } from '@video-maker/auto-montage';
import { basename, join } from 'node:path/posix';

import type { StoreConfig } from '../../config/store-config';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { resolveUniqueFileName } from '../../media-search/download-shared';
import type { AssetRole } from '../../store/asset-path';
import { isAssetRole, isPortableFileName, rawDirectoryForRole } from '../../store/asset-path';
import type { CatalogRemoval } from '../../store/catalog-merge';
import { removeCatalogAsset } from '../../store/catalog-merge';
import { ingestAssetIntoCatalog, readCatalogOrThrow } from '../../store/ingest-asset-into-catalog';
import { isValidProjectSlug } from '../../store/project-slug';
import { resolveProjectAssets, toAssetListEntry } from '../../store/project-assets';
import { readStoredTimelineIfPersisted } from '../../store/project-scope';
import {
  describeTimelineAssetReferences,
  findTimelineAssetReferences,
} from '../../store/timeline-asset-references';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { queryFlag } from '../query-flag';
import type { RenderApiRuntime } from '../render-api-runtime';
import type { RouteParams } from '../router';

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function assertValidProjectSlug(slug: string): void {
  if (!isValidProjectSlug(slug)) {
    throw new PipelineStageError({
      code: 'PROJECT_SLUG_INVALID',
      stage: null,
      resource: slug,
      expected: 'a single kebab-case path segment',
    });
  }
}

export async function handleListAssets(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  const projectStat = await deps.storage.stat(project.root);
  if (projectStat === null || projectStat.kind !== 'directory') {
    throw new PipelineStageError({ code: 'PROJECT_NOT_FOUND', stage: null, resource: slug });
  }

  const projectAssets = await resolveProjectAssets(deps.storage, project);

  return jsonResponse(200, {
    slug,
    source: projectAssets.source,
    assets: projectAssets.assets,
    probeFailures: projectAssets.probeFailures,
  });
}

interface AssetTarget {
  readonly role: AssetRole;
  readonly assetId: string;
}

function resolveAssetTarget(params: RouteParams): AssetTarget {
  const role = params.role ?? '';
  const filename = params.filename ?? '';

  if (!isAssetRole(role)) {
    throw new PipelineStageError({
      code: 'ASSET_ROLE_INVALID',
      stage: null,
      resource: role,
      expected: 'aroll, broll, image, audio, voice or logo',
    });
  }

  if (!isPortableFileName(filename)) {
    throw new PipelineStageError({
      code: 'ASSET_PATH_INVALID',
      stage: null,
      resource: filename,
      expected: 'a single portable path segment',
    });
  }

  return { role, assetId: `raw/${rawDirectoryForRole(role)}/${filename}` };
}

export async function handleUploadAsset(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  const { role, assetId } = resolveAssetTarget(params);
  const replace = queryFlag(request.path, 'replace');

  const contentLengthHeader = request.headers['content-length'];
  const contentLength = contentLengthHeader === undefined ? Number.NaN : Number(contentLengthHeader);
  if (contentLengthHeader === undefined || !Number.isFinite(contentLength) || contentLength < 0) {
    throw new PipelineStageError({
      code: 'ASSET_CONTENT_LENGTH_REQUIRED',
      stage: null,
      resource: 'content-length',
    });
  }

  const contentType = request.headers['content-type'];
  if (contentType === undefined || contentType === '') {
    throw new PipelineStageError({
      code: 'ASSET_CONTENT_TYPE_REQUIRED',
      stage: null,
      resource: 'content-type',
    });
  }

  if (contentLength > store.maxUploadBytes) {
    throw new PipelineStageError({
      code: 'ASSET_TOO_LARGE',
      stage: null,
      resource: assetId,
      expected: `at most ${store.maxUploadBytes} bytes`,
    });
  }

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  const absoluteDestination = toAbsolutePath(project, assetId);

  const projectStat = await deps.storage.stat(project.root);
  if (projectStat === null || projectStat.kind !== 'directory') {
    throw new PipelineStageError({ code: 'PROJECT_NOT_FOUND', stage: null, resource: slug });
  }

  return runtime.uploadSerializer.run(slug, async () => {
    const existing = await deps.storage.stat(absoluteDestination);
    if (existing !== null && !replace) {
      throw new PipelineStageError({ code: 'ASSET_ALREADY_EXISTS', stage: null, resource: assetId });
    }

    await deps.storage.ensureDirectory(toAbsolutePath(project, `raw/${rawDirectoryForRole(role)}`));
    const uploadsDirectory = toAbsolutePath(project, workPath('.uploads'));
    await deps.storage.ensureDirectory(uploadsDirectory);

    const outcome = await deps.storage.writeTemporary({
      directory: uploadsDirectory,
      source: request.body.stream(),
      expectedBytes: contentLength,
      limitBytes: store.maxUploadBytes,
    });

    if (outcome.kind === 'limit-exceeded') {
      throw new PipelineStageError({
        code: 'ASSET_TOO_LARGE',
        stage: null,
        resource: assetId,
        expected: `at most ${outcome.limitBytes} bytes`,
      });
    }
    if (outcome.kind === 'aborted') {
      throw new PipelineStageError({ code: 'ASSET_UPLOAD_ABORTED', stage: null, resource: assetId });
    }

    const stillFree = await deps.storage.stat(absoluteDestination);
    if (stillFree !== null && !replace) {
      await deps.storage.removeTemporary(outcome.temporaryPath);
      throw new PipelineStageError({ code: 'ASSET_ALREADY_EXISTS', stage: null, resource: assetId });
    }
    const replacedPath = stillFree === null ? null : await retireReplacedAsset(deps, project, assetId);

    await deps.storage.promoteTemporary(outcome.temporaryPath, absoluteDestination);

    const catalogEntry = await ingestAssetIntoCatalog(deps, { project, assetId, role, absolutePath: absoluteDestination });

    return {
      status: 201,
      headers: { 'content-type': JSON_CONTENT_TYPE, location: `/projects/${slug}/files/${assetId}` },
      body: { ...toAssetListEntry(catalogEntry), ...(replacedPath === null ? {} : { replacedPath }) },
    };
  });
}

const REPLACED_ASSETS_DIRECTORY = 'replaced';

async function retireReplacedAsset(deps: RenderApiDependencies, project: MediaProject, assetId: string): Promise<string> {
  const directory = toAbsolutePath(project, workPath(REPLACED_ASSETS_DIRECTORY));
  await deps.storage.ensureDirectory(directory);
  const fileName = await resolveUniqueFileName(deps.storage, directory, basename(assetId));
  const replacedPath = workPath(REPLACED_ASSETS_DIRECTORY, fileName);
  await deps.storage.copyFile(toAbsolutePath(project, assetId), toAbsolutePath(project, replacedPath));
  await deps.storage.removeFile(toAbsolutePath(project, assetId));
  await applyCatalogRemoval(deps, project, await readCatalogOrThrow(deps, project, true), assetId);
  return replacedPath;
}

async function applyCatalogRemoval(
  deps: RenderApiDependencies,
  project: MediaProject,
  catalog: Catalog | null,
  assetId: string,
): Promise<CatalogRemoval | null> {
  if (catalog === null) {
    return null;
  }

  const removal = removeCatalogAsset(catalog, assetId);
  if (!removal.entryRemoved && removal.removedTranscriptPaths.length === 0) {
    return removal;
  }

  for (const transcriptPath of removal.removedTranscriptPaths) {
    await deps.storage.removeFile(toAbsolutePath(project, transcriptPath));
  }

  await writeCatalog(project, removal.catalog, {
    writeTextFile: deps.storage.writeTextFile,
    ensureDirectory: deps.storage.ensureDirectory,
  });

  return removal;
}

export async function handleDeleteAsset(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  const { role, assetId } = resolveAssetTarget(params);
  const force = queryFlag(request.path, 'force');

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  const projectStat = await deps.storage.stat(project.root);
  if (projectStat === null || projectStat.kind !== 'directory') {
    throw new PipelineStageError({ code: 'PROJECT_NOT_FOUND', stage: null, resource: slug });
  }

  const absolutePath = toAbsolutePath(project, assetId);

  return runtime.uploadSerializer.run(slug, async () => {
    const existing = await deps.storage.stat(absolutePath);
    if (existing === null || existing.kind !== 'file') {
      throw new PipelineStageError({ code: 'ASSET_NOT_FOUND', stage: null, resource: assetId });
    }

    const catalog = await readCatalogOrThrow(deps, project, true);
    const timeline = await readStoredTimelineIfPersisted(deps, project);
    const timelineReferences = findTimelineAssetReferences(timeline, assetId);

    if (timelineReferences.length > 0 && !force) {
      throw new PipelineStageError({
        code: 'ASSET_IN_USE',
        stage: null,
        resource: assetId,
        expected: 'an asset the stored timeline does not reference',
        hint: describeTimelineAssetReferences(timelineReferences),
      });
    }

    await deps.storage.removeFile(absolutePath);
    const removal = await applyCatalogRemoval(deps, project, catalog, assetId);

    return jsonResponse(200, {
      slug,
      deleted: {
        path: assetId,
        role,
        catalogEntryRemoved: removal?.entryRemoved ?? false,
        removedArtifacts: removal?.removedTranscriptPaths ?? [],
      },
      timelineReferences,
    });
  });
}
