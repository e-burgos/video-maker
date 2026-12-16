import {
  catalogPath,
  editDecisionListPath,
  resolveMediaProject,
  timelinePath,
  toAbsolutePath,
} from '@video-maker/auto-montage';
import type { MediaProject } from '@video-maker/auto-montage';
import { isPieceType, PROJECT_MODES, SOCIAL_NETWORKS, UNPLACED_VIDEO } from '@video-maker/local-store';
import { usesFootagePipeline, usesStoryboardPipeline } from '@video-maker/local-store';
import type { PieceType, ProjectMode, PublicationRecord, SocialNetwork } from '@video-maker/local-store';
import type { CaptionTheme } from '@video-maker/timeline-core';
import { join } from 'node:path/posix';

import type { StoreConfig } from '../../config/store-config';
import type { ObjectStorage } from '../../deps/object-storage';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { applyProjectBrand } from '../../brands/apply-project-brand';
import { loadProjectBrandContext } from '../../brands/project-brand-context';
import { createKeyedSerializer } from '../../store/serialize-by-key';
import type { KeyedSerializer } from '../../store/serialize-by-key';
import { assertBrandExists, brandExists } from '../../store/project-brand';
import { isValidProjectSlug } from '../../store/project-slug';
import { ensurePlacement, namedPlacement, readPlacementRequest } from '../../store/ensure-placement';
import type { NamedPlacement } from '../../store/ensure-placement';
import { findCategory, findFolder, placementOf } from '../../store/organization';
import type { Organization, VideoPlacement } from '../../store/organization';
import { directoryHasAnyFile, layoutFlagsFrom } from '../../store/project-layout';
import type { ProjectLayoutFlags } from '../../store/project-layout';
import { countAssetsByRole, resolveProjectAssets } from '../../store/project-assets';
import type { AssetRole } from '../../store/asset-path';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { MAX_JSON_BODY_BYTES, readJsonBody } from '../read-json-body';
import type { RouteParams } from '../router';

export interface ProjectLastPublication {
  readonly platform: string;
  readonly url: string | null;
  readonly status: string;
}

export interface ProjectSummary {
  readonly slug: string;
  readonly mode: ProjectMode;
  readonly brand: string | null;
  readonly title: string | null;
  readonly pieceType: PieceType | null;
  readonly targetNetworks: readonly SocialNetwork[];
  readonly layout: ProjectLayoutFlags;
  readonly lastPublication: ProjectLastPublication | null;
  readonly folder: NamedPlacement['folder'];
  readonly category: NamedPlacement['category'];
}

export interface ProjectDetail extends Omit<ProjectSummary, 'lastPublication' | 'folder' | 'category'> {
  readonly brandMissing: boolean;
  readonly captionTheme: CaptionTheme | null;
  readonly assetSource: 'catalog' | 'raw-scan';
  readonly assetCounts: Readonly<Record<AssetRole, number>>;
}

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function extractSlugFromBody(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return null;
  }
  const candidate = (value as { slug?: unknown }).slug;
  return typeof candidate === 'string' ? candidate : null;
}

function extractModeFromBody(value: unknown): ProjectMode {
  const candidate = (value as { mode?: unknown }).mode;
  if (candidate === undefined) {
    return 'footage';
  }
  if (typeof candidate !== 'string' || !(PROJECT_MODES as readonly string[]).includes(candidate)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      resource: 'mode',
      expected: PROJECT_MODES.join(' or '),
    });
  }
  return candidate as ProjectMode;
}

const MAX_PROJECT_TITLE_LENGTH = 120;

function extractTitleFromBody(value: unknown): string | null {
  const candidate = (value as { title?: unknown }).title;
  if (candidate === undefined || candidate === null) {
    return null;
  }
  if (typeof candidate !== 'string' || candidate.trim().length === 0 || candidate.trim().length > MAX_PROJECT_TITLE_LENGTH) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      resource: 'title',
      expected: `a non-empty title string of at most ${String(MAX_PROJECT_TITLE_LENGTH)} characters or null`,
    });
  }
  return candidate.trim();
}

function extractBrandFromBody(value: unknown): string | null {
  const candidate = (value as { brand?: unknown }).brand;
  if (candidate === undefined || candidate === null) {
    return null;
  }
  if (typeof candidate !== 'string' || candidate.length === 0) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      resource: 'brand',
      expected: 'a brand id string or null',
    });
  }
  return candidate;
}

function extractPieceTypeFromBody(value: unknown): PieceType | null {
  const candidate = (value as { pieceType?: unknown }).pieceType;
  if (candidate === undefined || candidate === null) {
    return null;
  }
  if (!isPieceType(candidate)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      resource: 'pieceType',
      expected: 'ad-spot, brand-story, explainer or null',
    });
  }
  return candidate;
}

function isSocialNetwork(value: unknown): value is SocialNetwork {
  return typeof value === 'string' && (SOCIAL_NETWORKS as readonly string[]).includes(value);
}

function extractTargetNetworksFromBody(value: unknown): readonly SocialNetwork[] {
  const candidate = (value as { networks?: unknown }).networks;
  if (!Array.isArray(candidate) || !candidate.every(isSocialNetwork)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      resource: 'networks',
      expected: `an array of ${SOCIAL_NETWORKS.join(', ')}`,
    });
  }
  return [...new Set(candidate)];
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

async function computeLayoutFlags(storage: ObjectStorage, project: MediaProject): Promise<ProjectLayoutFlags> {
  const [rawHasFiles, catalog, timeline, edl, outHasFiles] = await Promise.all([
    directoryHasAnyFile(storage, project.rawDir),
    storage.stat(toAbsolutePath(project, catalogPath())),
    storage.stat(toAbsolutePath(project, timelinePath())),
    storage.stat(toAbsolutePath(project, editDecisionListPath())),
    directoryHasAnyFile(storage, project.outDir),
  ]);
  return layoutFlagsFrom({ rawHasFiles, catalog, timeline, edl, outHasFiles });
}

async function buildProjectDetail(
  storage: ObjectStorage,
  project: MediaProject,
  slug: string,
  mode: ProjectMode,
  brand: string | null,
  title: string | null,
  brandMissing: boolean,
  captionTheme: CaptionTheme | null,
  pieceType: PieceType | null = null,
  targetNetworks: readonly SocialNetwork[] = [],
): Promise<ProjectDetail> {
  const layout = await computeLayoutFlags(storage, project);
  const projectAssets = await resolveProjectAssets(storage, project);

  return {
    slug,
    mode,
    brand,
    title,
    pieceType,
    targetNetworks,
    brandMissing,
    captionTheme,
    layout,
    assetSource: projectAssets.source,
    assetCounts: countAssetsByRole(projectAssets.assets),
  };
}

function placementSummary(organization: Organization, slug: string): NamedPlacement {
  const placement = placementOf(organization, slug);
  return namedPlacement(organization, placement.folderId, placement.categoryId);
}

function toLastPublication(record: PublicationRecord | undefined): ProjectLastPublication | null {
  return record === undefined ? null : { platform: record.platform, url: record.url, status: record.status };
}

export async function handleListProjects(
  deps: RenderApiDependencies,
  store: StoreConfig,
): Promise<HttpResponse> {
  const summaries: ProjectSummary[] = [];
  const latestPublications = deps.localStore.publications.latestByProject();
  const organization = deps.localStore.organization.getOrganization();

  for (const record of deps.localStore.projects.list()) {
    const project = resolveMediaProject(join(store.mediaRoot, record.slug));
    const projectStat = await deps.storage.stat(project.root);
    if (projectStat === null || projectStat.kind !== 'directory') {
      continue;
    }
    summaries.push({
      slug: record.slug,
      mode: record.mode,
      brand: record.brand,
      title: record.title,
      pieceType: record.pieceType,
      targetNetworks: record.targetNetworks,
      layout: await computeLayoutFlags(deps.storage, project),
      lastPublication: toLastPublication(latestPublications.get(record.slug)),
      ...placementSummary(organization, record.slug),
    });
  }

  return jsonResponse(200, summaries);
}

export async function handleCreateProject(
  deps: RenderApiDependencies,
  store: StoreConfig,
  _params: RouteParams | undefined,
  request: HttpRequestLine,
  serializer: KeyedSerializer = createKeyedSerializer(),
): Promise<HttpResponse> {
  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);

  if (bodyResult.kind === 'too-large') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_TOO_LARGE',
      stage: null,
      expected: `at most ${MAX_JSON_BODY_BYTES} bytes`,
    });
  }
  if (bodyResult.kind === 'invalid-json' || bodyResult.kind === 'empty') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const slug = extractSlugFromBody(bodyResult.value);
  if (slug === null) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  assertValidProjectSlug(slug);
  const mode = extractModeFromBody(bodyResult.value);
  const brand = extractBrandFromBody(bodyResult.value);
  const title = extractTitleFromBody(bodyResult.value);
  const placementRequest = readPlacementRequest(bodyResult.value);
  if (brand !== null) {
    await assertBrandExists(deps, store, brand);
  }

  const project = resolveMediaProject(join(store.mediaRoot, slug));

  const existing = await deps.storage.stat(project.root);
  if (existing !== null) {
    throw new PipelineStageError({ code: 'PROJECT_ALREADY_EXISTS', stage: null, resource: slug });
  }

  deps.localStore.projects.insert(slug, null, mode, brand, title);
  if (placementRequest !== null) {
    deps.localStore.organization.setPlacement(slug, { ...ensurePlacement(deps.localStore.organization, placementRequest), archived: false });
  }

  const directoriesInOrder = [
    join(project.rawDir, 'aroll'),
    join(project.rawDir, 'broll'),
    join(project.rawDir, 'images'),
    join(project.rawDir, 'audio'),
    join(project.rawDir, 'voice'),
    join(project.rawDir, 'logo'),
    project.workDir,
    project.outDir,
    ...(usesStoryboardPipeline(mode) ? [join(project.root, 'motion')] : []),
  ];
  for (const directory of directoriesInOrder) {
    await deps.storage.ensureDirectory(directory);
  }

  let captionTheme: CaptionTheme | null = null;
  if (usesFootagePipeline(mode) && brand !== null) {
    try {
      captionTheme = (await applyProjectBrand(deps, store, serializer, slug, brand)).captionTheme;
    } catch (cause) {
      deps.localStore.projects.delete(slug);
      await deps.storage.removeDirectory(project.root);
      throw cause;
    }
  }

  const detail = await buildProjectDetail(deps.storage, project, slug, mode, brand, title, false, captionTheme);

  return {
    status: 201,
    headers: { 'content-type': JSON_CONTENT_TYPE, location: `/projects/${slug}` },
    body: detail,
  };
}

export async function handleGetProject(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  const existing = await deps.storage.stat(project.root);
  if (existing === null || existing.kind !== 'directory') {
    throw new PipelineStageError({ code: 'PROJECT_NOT_FOUND', stage: null, resource: slug });
  }

  return jsonResponse(200, await describeStoredProject(deps, store, project, slug));
}

async function readBrandCaptionTheme(
  deps: RenderApiDependencies,
  store: StoreConfig,
  brand: string,
): Promise<CaptionTheme | null> {
  try {
    return (await loadProjectBrandContext(deps, store, brand)).captionTheme;
  } catch (cause) {
    if (cause instanceof PipelineStageError && cause.code === 'BRAND_MANIFEST_INVALID') {
      return null;
    }
    throw cause;
  }
}

async function describeStoredProject(
  deps: RenderApiDependencies,
  store: StoreConfig,
  project: MediaProject,
  slug: string,
): Promise<ProjectDetail> {
  const record = deps.localStore.projects.get(slug);
  const brand = record?.brand ?? null;
  const brandMissing = brand !== null && !(await brandExists(deps, store, brand));
  const mode = record?.mode ?? 'footage';
  const captionTheme =
    usesFootagePipeline(mode) && brand !== null && !brandMissing ? await readBrandCaptionTheme(deps, store, brand) : null;
  return buildProjectDetail(
    deps.storage,
    project,
    slug,
    mode,
    brand,
    record?.title ?? null,
    brandMissing,
    captionTheme,
    record?.pieceType ?? null,
    record?.targetNetworks ?? [],
  );
}

export async function handlePutProjectBrand(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  serializer: KeyedSerializer = createKeyedSerializer(),
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  await assertProjectDirectoryExists(deps, project, slug);

  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (bodyResult.kind === 'too-large') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_TOO_LARGE',
      stage: null,
      expected: `at most ${MAX_JSON_BODY_BYTES} bytes`,
    });
  }
  if (bodyResult.kind !== 'parsed' || typeof bodyResult.value !== 'object' || bodyResult.value === null || Array.isArray(bodyResult.value)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const brand = extractBrandFromBody(bodyResult.value);
  if (brand !== null) {
    await assertBrandExists(deps, store, brand);
  }

  if (!deps.localStore.projects.exists(slug)) {
    deps.localStore.projects.insert(slug, deps.clock.nowIso());
  }
  if (usesFootagePipeline(deps.localStore.projects.get(slug)?.mode)) {
    await applyProjectBrand(deps, store, serializer, slug, brand);
  }
  deps.localStore.projects.setBrand(slug, brand);

  return jsonResponse(200, await describeStoredProject(deps, store, project, slug));
}

export async function handlePutProjectPieceType(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  await assertProjectDirectoryExists(deps, project, slug);

  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (bodyResult.kind !== 'parsed' || typeof bodyResult.value !== 'object' || bodyResult.value === null || Array.isArray(bodyResult.value)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const pieceType = extractPieceTypeFromBody(bodyResult.value);
  if (!deps.localStore.projects.exists(slug)) {
    deps.localStore.projects.insert(slug, deps.clock.nowIso());
  }
  deps.localStore.projects.setPieceType(slug, pieceType);

  return jsonResponse(200, await describeStoredProject(deps, store, project, slug));
}

export async function handlePutProjectNetworks(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  await assertProjectDirectoryExists(deps, project, slug);

  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (bodyResult.kind !== 'parsed' || typeof bodyResult.value !== 'object' || bodyResult.value === null || Array.isArray(bodyResult.value)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const networks = extractTargetNetworksFromBody(bodyResult.value);
  if (!deps.localStore.projects.exists(slug)) {
    deps.localStore.projects.insert(slug, deps.clock.nowIso());
  }
  deps.localStore.projects.setTargetNetworks(slug, networks);

  return jsonResponse(200, await describeStoredProject(deps, store, project, slug));
}

function extractPlacementFromBody(value: unknown): {
  folderId: string | null;
  categoryId: string | null;
  archived: boolean | null;
} {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const { folderId, categoryId, archived } = value as {
    folderId?: unknown;
    categoryId?: unknown;
    archived?: unknown;
  };

  const readOptionalId = (candidate: unknown, field: string): string | null => {
    if (candidate === undefined || candidate === null) {
      return null;
    }
    if (typeof candidate !== 'string') {
      throw new PipelineStageError({
        code: 'VIDEO_PLACEMENT_INVALID',
        stage: null,
        resource: field,
        expected: 'a string identifier or null',
      });
    }
    return candidate;
  };

  if (archived !== undefined && typeof archived !== 'boolean') {
    throw new PipelineStageError({
      code: 'VIDEO_PLACEMENT_INVALID',
      stage: null,
      resource: 'archived',
      expected: 'a boolean',
    });
  }

  return {
    folderId: readOptionalId(folderId, 'folderId'),
    categoryId: readOptionalId(categoryId, 'categoryId'),
    archived: archived === undefined ? null : archived,
  };
}

function readArchived(value: unknown): boolean | null {
  const archived = (value as { archived?: unknown }).archived;
  return typeof archived === 'boolean' ? archived : null;
}

function assertPlacementExists(
  organization: Organization,
  folderId: string | null,
  categoryId: string | null,
): void {
  if (folderId === null) {
    if (categoryId !== null) {
      throw new PipelineStageError({
        code: 'VIDEO_PLACEMENT_INVALID',
        stage: null,
        resource: categoryId,
        expected: 'no category when the video belongs to no folder',
      });
    }
    return;
  }

  const folder = findFolder(organization, folderId);
  if (folder === null) {
    throw new PipelineStageError({ code: 'FOLDER_NOT_FOUND', stage: null, resource: folderId });
  }
  if (categoryId !== null && findCategory(folder, categoryId) === null) {
    throw new PipelineStageError({
      code: 'FOLDER_CATEGORY_NOT_FOUND',
      stage: null,
      resource: `${folderId}/${categoryId}`,
    });
  }
}

async function isRecordWithoutDirectory(deps: RenderApiDependencies, project: MediaProject, slug: string): Promise<boolean> {
  return deps.localStore.projects.exists(slug) && (await deps.storage.stat(project.root)) === null;
}

async function assertProjectDirectoryExists(
  deps: RenderApiDependencies,
  project: MediaProject,
  slug: string,
): Promise<void> {
  const existing = await deps.storage.stat(project.root);
  if (existing === null || existing.kind !== 'directory') {
    throw new PipelineStageError({ code: 'PROJECT_NOT_FOUND', stage: null, resource: slug });
  }
}

export async function handlePutProjectPlacement(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  await assertProjectDirectoryExists(deps, project, slug);

  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (bodyResult.kind === 'too-large') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_TOO_LARGE',
      stage: null,
      expected: `at most ${MAX_JSON_BODY_BYTES} bytes`,
    });
  }
  if (bodyResult.kind !== 'parsed') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }

  const named = readPlacementRequest(bodyResult.value);
  const requested = named === null ? extractPlacementFromBody(bodyResult.value) : { ...ensurePlacement(deps.localStore.organization, named), archived: readArchived(bodyResult.value) };
  const current = deps.localStore.organization.getOrganization();
  assertPlacementExists(current, requested.folderId, requested.categoryId);

  const placement: VideoPlacement = {
    folderId: requested.folderId,
    categoryId: requested.categoryId,
    archived: requested.archived ?? placementOf(current, slug).archived,
  };
  deps.localStore.organization.setPlacement(slug, placement);

  return jsonResponse(200, { slug, placement });
}

export async function handleDeleteProject(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

  const project = resolveMediaProject(join(store.mediaRoot, slug));
  if (await isRecordWithoutDirectory(deps, project, slug)) {
    deps.localStore.organization.setPlacement(slug, UNPLACED_VIDEO);
    deps.localStore.projects.delete(slug);
    return jsonResponse(200, { slug, deleted: true });
  }
  await assertProjectDirectoryExists(deps, project, slug);

  await deps.storage.removeDirectory(project.root);
  deps.localStore.projects.delete(slug);

  return jsonResponse(200, { slug, deleted: true });
}
