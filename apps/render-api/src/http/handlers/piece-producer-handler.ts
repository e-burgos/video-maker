import { describeProducerModel } from '../../config/producer-config';
import type { StoreConfig } from '../../config/store-config';
import { listBrands } from '../../brands/brand-library';
import type { RenderApiDependencies } from '../../deps/render-api-dependencies';
import { PipelineStageError } from '../../errors/pipeline-stage-error';
import { buildPieceProducerPrompt, pieceTurnReminder } from '../../piece-producer/build-piece-producer-prompt';
import { pieceProducerTurnKey, readPieceProducerDocument } from '../../piece-producer/piece-producer-store';
import { startPieceProducerTurn } from '../../piece-producer/run-piece-producer-turn';
import { startGeminiPieceTurn } from '../../piece-producer/run-gemini-piece-turn';
import { readGeminiConfig } from '../../gemini/gemini-settings';
import { listGeminiChatModels } from '../../gemini/gemini-subscription';
import type { ProducerTurnRecord } from '../../producer/producer-turn-registry';
import { assertProducerMessageText } from '../../producer/run-producer-turn';
import { SOCIAL_FORMATS } from '../../social/social-formats';
import { findFolder } from '../../store/organization';
import type { VideoFolder } from '../../store/organization';
import { JSON_CONTENT_TYPE } from '../http-message';
import type { HttpRequestLine, HttpResponse } from '../http-message';
import { MAX_JSON_BODY_BYTES, readJsonBody } from '../read-json-body';
import type { RenderApiRuntime } from '../render-api-runtime';
import type { RouteParams } from '../router';
import { estimateGeminiImageUsd } from '../../gemini/gemini-catalog';

function jsonResponse(status: number, body: unknown): HttpResponse {
  return { status, headers: { 'content-type': JSON_CONTENT_TYPE }, body };
}

function requireFolder(deps: RenderApiDependencies, folderId: string): VideoFolder {
  const folder = findFolder(deps.localStore.organization.getOrganization(), folderId);
  if (folder === null) {
    throw new PipelineStageError({ code: 'FOLDER_NOT_FOUND', stage: null, resource: folderId });
  }
  return folder;
}

function turnOfFolder(runtime: RenderApiRuntime, folderId: string, turnId: string): ProducerTurnRecord {
  const record = runtime.producerTurns.get(turnId);
  if (record.slug !== pieceProducerTurnKey(folderId)) {
    throw new PipelineStageError({
      code: 'PRODUCER_TURN_NOT_FOUND',
      stage: null,
      resource: turnId,
      expected: `a pieces turn of project ${folderId}`,
    });
  }
  return record;
}

async function readMessageBody(request: HttpRequestLine): Promise<Record<string, unknown>> {
  const bodyResult = await readJsonBody(request.body.stream(), MAX_JSON_BODY_BYTES);
  if (bodyResult.kind === 'too-large') {
    throw new PipelineStageError({ code: 'REQUEST_BODY_TOO_LARGE', stage: null, expected: `at most ${MAX_JSON_BODY_BYTES} bytes` });
  }
  if (bodyResult.kind !== 'parsed') {
    throw new PipelineStageError({ code: 'REQUEST_BODY_INVALID_JSON', stage: null, expected: 'a JSON object' });
  }
  return bodyResult.value as Record<string, unknown>;
}

export async function handleGetPieceProducer(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const folderId = params.folderId ?? '';
  requireFolder(deps, folderId);
  const document = await readPieceProducerDocument(deps, store, folderId);
  return jsonResponse(200, {
    slug: folderId,
    messages: document.messages,
    session: document.session,
    activeTurn: runtime.producerTurns.activeFor(pieceProducerTurnKey(folderId)),
    geminiSession: document.geminiSession,
    models: { default: runtime.producer.model, allowed: runtime.producer.models.map(describeProducerModel) },
    gemini: { models: await listGeminiChatModels(deps, readGeminiConfig(deps).agyPath) },
  });
}

export async function handleCreatePieceProducerMessage(
  deps: RenderApiDependencies,
  store: StoreConfig,
  params: RouteParams,
  request: HttpRequestLine,
  runtime: RenderApiRuntime,
): Promise<HttpResponse> {
  const folderId = params.folderId ?? '';
  const folder = requireFolder(deps, folderId);
  const value = await readMessageBody(request);
  const text = assertProducerMessageText(value.text);
  const linked = new Set(folder.brands ?? []);
  const brands = (await listBrands(deps, store))
    .filter((brand) => linked.has(brand.id))
    .map((brand) => ({ id: brand.id, name: brand.name, closingOffer: brand.closingOffer, closingContact: brand.closingContact }));
  const geminiModel = typeof value.model === 'string' && value.model.startsWith('gemini-') ? value.model : null;
  const gemini = readGeminiConfig(deps);
  const photosByApi = gemini.imageEngine === 'api' ? { model: gemini.imageModel, usdPerPhoto: estimateGeminiImageUsd(gemini.imageModel, '1K', 1) } : null;
  const promptContext = { folderName: folder.name, folderId, brands, formats: SOCIAL_FORMATS, engine: geminiModel === null ? ('claude' as const) : ('gemini' as const), photosByApi };
  const systemPrompt = buildPieceProducerPrompt(promptContext);

  if (geminiModel !== null) {
    const startedGemini = await startGeminiPieceTurn(deps, store, runtime.producerTurns, { folderId, text, model: geminiModel, systemPrompt, turnReminder: pieceTurnReminder(promptContext), config: runtime.producer });
    void startedGemini.completed;
    return jsonResponse(202, { slug: folderId, turnId: startedGemini.turnId, startedAt: startedGemini.startedAt, status: 'running' });
  }

  const started = await startPieceProducerTurn(deps, store, runtime.producerTurns, {
    folderId,
    text,
    model: value.model,
    systemPrompt,
    config: runtime.producer,
  });
  void started.completed;

  return jsonResponse(202, { slug: folderId, turnId: started.turnId, startedAt: started.startedAt, status: 'running' });
}

export async function handleGetPieceProducerTurn(params: RouteParams, runtime: RenderApiRuntime): Promise<HttpResponse> {
  return jsonResponse(200, turnOfFolder(runtime, params.folderId ?? '', params.turnId ?? ''));
}

export async function handleCancelPieceProducerTurn(params: RouteParams, runtime: RenderApiRuntime): Promise<HttpResponse> {
  const turnId = params.turnId ?? '';
  turnOfFolder(runtime, params.folderId ?? '', turnId);
  return jsonResponse(202, runtime.producerTurns.requestCancel(turnId));
}
