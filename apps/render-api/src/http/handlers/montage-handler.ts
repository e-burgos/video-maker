import {
  editDecisionListPath,
  timelinePath,
  toAbsolutePath,
  writeEditDecisionList,
  writeTimeline,
} from '@video-maker/auto-montage';
import { EditDecisionListSchema, TimelineSchema, assetReferenceIssues } from '@video-maker/timeline-core';

import type { StoreConfig } from '../../config/store-config';
import { measureTimelineVideoSound } from '../../timeline/measure-timeline-video-sound';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { timelineIssuesExpectation } from '../../errors/translate-engine-error';
import type { RenderApiErrorCode } from '../../errors/render-api-error';
import { assertValidProjectSlug, readStoredTimeline, resolveExistingProject } from '../../store/project-scope';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { MAX_JSON_BODY_BYTES, readJsonBody } from '../read-json-body';
import type { RouteParams } from '../router';

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function parseJsonOrThrow(raw: string, invalidCode: RenderApiErrorCode, resource: string, expected: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new PipelineStageError({ code: invalidCode, stage: null, resource, expected });
  }
}

export async function handleGetTimeline(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  const project = await resolveExistingProject(deps, store, slug);
  const timeline = await readStoredTimeline(deps, project);

  return jsonResponse(200, timeline);
}

export async function handleGetEditDecisionList(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);
  const project = await resolveExistingProject(deps, store, slug);

  const relativePath = editDecisionListPath();
  const absolutePath = toAbsolutePath(project, relativePath);
  const fileStat = await deps.storage.stat(absolutePath);
  if (fileStat === null) {
    throw new PipelineStageError({ code: 'EDL_NOT_FOUND', stage: null, resource: relativePath });
  }

  const raw = await deps.storage.readTextFile(absolutePath);
  const parsedJson = parseJsonOrThrow(
    raw,
    'EDL_INVALID',
    relativePath,
    'a document accepted by EditDecisionListSchema',
  );
  const result = EditDecisionListSchema.safeParse(parsedJson);
  if (!result.success) {
    throw new PipelineStageError({
      code: 'EDL_INVALID',
      stage: null,
      resource: relativePath,
      expected: 'a document accepted by EditDecisionListSchema',
    });
  }

  return jsonResponse(200, result.data);
}

export async function handlePutTimeline(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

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

  const parsed = TimelineSchema.safeParse(bodyResult.value);
  if (!parsed.success) {
    throw new PipelineStageError({
      code: 'TIMELINE_INVALID',
      stage: null,
      resource: timelinePath(),
      expected: 'a document accepted by TimelineSchema',
    });
  }

  const referenceIssues = assetReferenceIssues(parsed.data);
  if (referenceIssues.length > 0) {
    throw new PipelineStageError({
      code: 'INVALID_TIMELINE',
      stage: null,
      resource: timelinePath(),
      expected: timelineIssuesExpectation(referenceIssues),
      details: { issues: referenceIssues },
    });
  }

  const project = await resolveExistingProject(deps, store, slug);
  const timeline = await measureTimelineVideoSound(parsed.data, project, deps.measureVideoSoundLufs);
  const writtenPath = await writeTimeline(project, timeline, {
    writeTextFile: deps.storage.writeTextFile,
    ensureDirectory: deps.storage.ensureDirectory,
  });

  return jsonResponse(200, { slug, path: writtenPath, timeline });
}

export async function handlePutEditDecisionList(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  assertValidProjectSlug(slug);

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

  const parsed = EditDecisionListSchema.safeParse(bodyResult.value);
  if (!parsed.success) {
    throw new PipelineStageError({
      code: 'EDL_INVALID',
      stage: null,
      resource: editDecisionListPath(),
      expected: 'a document accepted by EditDecisionListSchema',
    });
  }

  const project = await resolveExistingProject(deps, store, slug);
  const writtenPath = await writeEditDecisionList(project, parsed.data, {
    writeTextFile: deps.storage.writeTextFile,
    ensureDirectory: deps.storage.ensureDirectory,
  });

  return jsonResponse(200, { slug, path: writtenPath });
}
