import type { StoreConfig } from '../../config/store-config';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { generateGenerativeShot, parseGenerativeShotInput, parseShotQuoteInput, quoteGenerativeShots } from '../../gemini/generate-generative-shot';
import { resolveExistingProject } from '../../store/project-scope';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { MAX_JSON_BODY_BYTES, readJsonBody } from '../read-json-body';
import type { RouteParams } from '../router';

export async function handleCreateGenerativeShot(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  const project = await resolveExistingProject(deps, store, slug);
  const body = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (body.kind !== 'parsed') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }
  const result = await generateGenerativeShot(deps, project, slug, parseGenerativeShotInput(body.value));
  return {
    status: 201,
    headers: { 'content-type': JSON_CONTENT_TYPE },
    body: result,
  };
}

export async function handleQuoteGenerativeShots(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
): Promise<HttpResponse> {
  const slug = params.slug ?? '';
  await resolveExistingProject(deps, store, slug);
  const body = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (body.kind !== 'parsed') {
    throw new PipelineStageError({
      code: 'REQUEST_BODY_INVALID_JSON',
      stage: null,
      expected: 'a JSON object',
    });
  }
  const quote = await quoteGenerativeShots(deps, slug, parseShotQuoteInput(body.value));
  return {
    status: 200,
    headers: { 'content-type': JSON_CONTENT_TYPE },
    body: quote,
  };
}
