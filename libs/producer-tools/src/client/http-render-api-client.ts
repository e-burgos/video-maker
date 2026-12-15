import type { MaterialReview, ReferenceBrief } from '@video-maker/timeline-core';

import { STUDIO_TOOL_ERROR_CODES } from '../contract/tool-errors';
import type { StudioToolErrorCode } from '../contract/tool-errors';
import { StudioToolRuntimeError } from '../errors/studio-tool-runtime-error';
import type {
  RenderApiAssetEntry,
  RenderApiClient,
  RenderApiExtractedFrame,
  RenderApiFileBytes,
  RenderApiFreeMediaResult,
  RenderApiImagePreview,
  RenderApiJob,
  RenderApiJobSummary,
  RenderApiMotionBrand,
  RenderApiMusicResult,
  RenderApiPendingAsset,
  RenderApiProbeResult,
  RenderApiProjectDetail,
  RenderApiProposalState,
  RenderApiPublicationDraft,
  RenderApiPublicationRecord,
  RenderApiPublishQueue,
  RenderApiQueuedPublication,
  RenderApiReferenceSummary,
  RenderApiRenderReview,
  RenderApiVoice,
} from './render-api-client';

export const DEFAULT_HTTP_RENDER_API_CLIENT_TIMEOUT_MS = 30_000;
const GENERATIVE_SHOT_TIMEOUT_MS = 16 * 60_000;
export const STUDIO_TOKEN_HEADER = 'x-studio-token';
const PRODUCER_SCRIPT_PATH = 'work/producer/script.txt';
const TIME_MARK_PATTERN = /^\s*\[\d{1,2}:\d{2}/mu;
const ABSOLUTE_PATH_PATTERN = /\/(?:Users|home|var|tmp|private)\/[^\s'"]+/gu;

export interface HttpRenderApiClientOptions {
  readonly apiUrl: string;
  readonly slug: string;
  readonly timeoutMs?: number;
  readonly fetchImpl?: typeof fetch;
  readonly accessToken?: string;
}

function isKnownStudioErrorCode(code: string): code is StudioToolErrorCode {
  return (STUDIO_TOOL_ERROR_CODES as readonly string[]).includes(code);
}

type ErrorContext = 'start-job' | 'default';

const MOTION_VALIDATION_ERROR_CODES: ReadonlySet<string> = new Set([
  'BRIEF_INVALID',
  'STORYBOARD_INVALID',
  'BRAND_NOT_FOUND',
]);
const MOTION_MISSING_DOCUMENT_ERROR_CODES: ReadonlySet<string> = new Set([
  'BRIEF_NOT_FOUND',
  'STORYBOARD_NOT_FOUND',
  'STORYBOARD_MISSING',
]);

function mapRenderApiErrorCode(code: string, context: ErrorContext): StudioToolErrorCode {
  if (isKnownStudioErrorCode(code)) {
    return code;
  }
  if (code === 'MATERIAL_REVIEW_INVALID' || code === 'VISUAL_REVIEW_INVALID') {
    return 'INVALID_INPUT';
  }
  if (code === 'REVIEW_NOT_FOUND') {
    return 'FILE_NOT_FOUND';
  }
  if (code === 'REFERENCE_NOT_FOUND') {
    return 'FILE_NOT_FOUND';
  }
  if (code === 'REVIEW_FILE_INVALID') {
    return 'INVALID_INPUT';
  }
  if (code === 'TIMELINE_NOT_FOUND') {
    return 'FILE_NOT_FOUND';
  }
  if (code === 'ASSET_ALREADY_EXISTS') {
    return 'ASSET_EXISTS';
  }
  if (code === 'PROJECT_NOT_FOUND') {
    return 'FILE_NOT_FOUND';
  }
  if (code === 'PROJECT_ALREADY_EXISTS' || code === 'PROJECT_SLUG_INVALID' || code === 'BRAND_FILE_INVALID' || code === 'BRAND_MANIFEST_INVALID') {
    return 'INVALID_INPUT';
  }
  if (code === 'RENDER_JOB_NOT_FOUND') {
    return 'JOB_NOT_FOUND';
  }
  if (code === 'RENDER_JOB_NOT_CANCELABLE') {
    return 'JOB_REJECTED';
  }
  if (MOTION_VALIDATION_ERROR_CODES.has(code)) {
    return 'INVALID_INPUT';
  }
  if (MOTION_MISSING_DOCUMENT_ERROR_CODES.has(code)) {
    return context === 'start-job' ? 'JOB_REJECTED' : 'FILE_NOT_FOUND';
  }
  return context === 'start-job' ? 'JOB_REJECTED' : 'STUDIO_UNAVAILABLE';
}

function redactAbsolutePaths(text: string): string {
  return text.replace(ABSOLUTE_PATH_PATTERN, '<path>');
}

interface RenderApiErrorPayloadShape {
  readonly code?: unknown;
  readonly hint?: unknown;
  readonly message?: unknown;
  readonly expected?: unknown;
}

function describeErrorPayload(payload: RenderApiErrorPayloadShape | null, status: number): string {
  if (typeof payload?.hint === 'string') {
    return payload.hint;
  }
  const message = typeof payload?.message === 'string' ? payload.message : `render API answered ${status}`;
  return typeof payload?.expected === 'string' ? `${message} ${payload.expected}` : message;
}

function extractErrorPayload(body: unknown): RenderApiErrorPayloadShape | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }
  const error = (body as Record<string, unknown>).error;
  return typeof error === 'object' && error !== null ? (error as RenderApiErrorPayloadShape) : null;
}

export function studioErrorFromResponse(status: number, body: unknown, context: ErrorContext = 'default'): StudioToolRuntimeError {
  const payload = extractErrorPayload(body);
  const code = mapRenderApiErrorCode(typeof payload?.code === 'string' ? payload.code : 'UNKNOWN', context);
  return new StudioToolRuntimeError(code, redactAbsolutePaths(describeErrorPayload(payload, status)));
}

function joinProjectPath(basePath: string): string {
  return basePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function createHttpRenderApiClient(options: HttpRenderApiClientOptions): RenderApiClient {
  const apiUrl = options.apiUrl.replace(/\/$/u, '');
  const slug = options.slug;
  const timeoutMs = options.timeoutMs ?? DEFAULT_HTTP_RENDER_API_CLIENT_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const accessToken = options.accessToken;

  function requestHeaders(hasBody: boolean): Readonly<Record<string, string>> | undefined {
    const headers: Record<string, string> = {};
    if (hasBody) {
      headers['content-type'] = 'application/json';
    }
    if (accessToken !== undefined) {
      headers[STUDIO_TOKEN_HEADER] = accessToken;
    }
    return Object.keys(headers).length === 0 ? undefined : headers;
  }

  async function raw(
    method: string,
    path: string,
    body: unknown,
    context: ErrorContext,
    requestTimeoutMs: number = timeoutMs,
  ): Promise<{ readonly response: Response; readonly json: unknown }> {
    let response: Response;
    try {
      const headers = requestHeaders(body !== undefined);
      response = await fetchImpl(`${apiUrl}${path}`, {
        method,
        ...(headers === undefined ? {} : { headers }),
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(requestTimeoutMs),
      });
    } catch {
      throw new StudioToolRuntimeError('STUDIO_UNAVAILABLE', 'could not reach the render API');
    }

    let json: unknown = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }

    if (!response.ok) {
      throw studioErrorFromResponse(response.status, json, context);
    }

    return { response, json };
  }

  async function request(method: string, path: string, body?: unknown, context: ErrorContext = 'default'): Promise<unknown> {
    const { json } = await raw(method, path, body, context);
    return json;
  }

  return {
    getProjectDetail: async () => (await request('GET', `/projects/${slug}`)) as RenderApiProjectDetail,

    listProjectAssets: async () => {
      const json = (await request('GET', `/projects/${slug}/assets`)) as { assets: readonly RenderApiAssetEntry[] };
      return json.assets;
    },

    listPendingAssets: async (): Promise<readonly RenderApiPendingAsset[]> => {
      const json = (await request('GET', `/projects/${slug}/inbox`)) as {
        assets: readonly { id: string; fileName: string; proposedRole: string; proposalReason: string }[];
      };
      return json.assets.map((asset) => ({
        id: asset.id,
        fileName: asset.fileName,
        proposedRole: asset.proposedRole,
        proposalReason: asset.proposalReason,
      }));
    },

    listRecentJobs: async (limit) => {
      const json = (await request('GET', `/projects/${slug}/jobs`)) as { jobs: readonly RenderApiJobSummary[] };
      return [...json.jobs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },

    readProducerScriptState: async () => {
      try {
        const { json } = await raw(
          'GET',
          `/projects/${slug}/text?path=${encodeURIComponent(PRODUCER_SCRIPT_PATH)}`,
          undefined,
          'default',
        );
        const content = (json as { content: string }).content;
        return TIME_MARK_PATTERN.test(content) ? 'timed' : 'plain';
      } catch (cause) {
        if (cause instanceof StudioToolRuntimeError && cause.code === 'FILE_NOT_FOUND') {
          return 'none';
        }
        throw cause;
      }
    },

    probeMedia: async (path) => (await request('POST', `/projects/${slug}/probe`, { path })) as RenderApiProbeResult,

    extractFrames: async (path, atSeconds) => {
      const json = (await request('POST', `/projects/${slug}/frames`, { path, atSeconds })) as {
        frames: readonly RenderApiExtractedFrame[];
      };
      return json.frames;
    },

    readFileBytes: async (path): Promise<RenderApiFileBytes> => {
      let response: Response;
      try {
        const headers = requestHeaders(false);
        response = await fetchImpl(`${apiUrl}/projects/${slug}/files/${joinProjectPath(path)}`, {
          method: 'GET',
          ...(headers === undefined ? {} : { headers }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch {
        throw new StudioToolRuntimeError('STUDIO_UNAVAILABLE', 'could not reach the render API');
      }

      if (!response.ok) {
        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        const errorPayload = extractErrorPayload(payload);
        const code = mapRenderApiErrorCode(typeof errorPayload?.code === 'string' ? errorPayload.code : 'UNKNOWN', 'default');
        const rawHint = describeErrorPayload(errorPayload, response.status);
        throw new StudioToolRuntimeError(code, redactAbsolutePaths(rawHint));
      }

      const arrayBuffer = await response.arrayBuffer();
      return { bytes: new Uint8Array(arrayBuffer), mimeType: response.headers.get('content-type') ?? 'application/octet-stream' };
    },

    readProjectText: async (path) =>
      (await request('GET', `/projects/${slug}/text?path=${encodeURIComponent(path)}`)) as {
        path: string;
        content: string;
      },

    writeProjectText: async (path, content) =>
      (await request('PUT', `/projects/${slug}/text`, { path, content })) as { path: string; bytes: number },

    copyAsset: async (from, role, filename) =>
      (await request('POST', `/projects/${slug}/assets/copy`, { from, role, filename })) as { path: string },

    listVoices: async () => {
      const json = (await request('GET', '/voices')) as { voices: readonly RenderApiVoice[] };
      const defaultVoice = json.voices.find((voice) => voice.isDefault) ?? json.voices[0];
      return { voices: json.voices, defaultVoiceId: defaultVoice?.id ?? '' };
    },

    createJob: async (body) => (await request('POST', `/projects/${slug}/jobs`, body, 'start-job')) as RenderApiJob,

    getJob: async (jobId) => (await request('GET', `/jobs/${encodeURIComponent(jobId)}`)) as RenderApiJob,

    cancelJob: async (jobId) => (await request('DELETE', `/jobs/${encodeURIComponent(jobId)}`)) as RenderApiJob,

    getTimeline: async () => request('GET', `/projects/${slug}/timeline`),

    putTimeline: async (timeline) => {
      await request('PUT', `/projects/${slug}/timeline`, timeline);
    },

    searchFreeMusic: async (mood, maxResults) => {
      const json = (await request(
        'GET',
        `/projects/${slug}/music/search?mood=${encodeURIComponent(mood)}&maxResults=${maxResults}`,
      )) as { results: readonly RenderApiMusicResult[] };
      return json.results;
    },

    importMusic: async (resultId) =>
      (await request('POST', `/projects/${slug}/music/import`, { resultId })) as {
        path: string;
        credit: Record<string, unknown>;
      },

    searchFreeMedia: async (query, kind, maxResults) => {
      const json = (await request(
        'GET',
        `/projects/${slug}/media/search?query=${encodeURIComponent(query)}&kind=${kind}&maxResults=${maxResults}`,
      )) as { results: readonly RenderApiFreeMediaResult[] };
      return json.results;
    },

    importMedia: async (resultId) =>
      (await request('POST', `/projects/${slug}/media/import`, { resultId })) as {
        path: string;
        credit: Record<string, unknown>;
      },

    previewImages: async (paths) => {
      const json = (await request('POST', `/projects/${slug}/images/preview`, { paths })) as {
        previews: readonly RenderApiImagePreview[];
      };
      return json.previews;
    },

    putVisualReview: async (file, scenes) =>
      (await request('PUT', `/projects/${slug}/reviews/visual?file=${encodeURIComponent(file)}`, { scenes })) as RenderApiRenderReview,

    getRenderReview: async (file) => {
      if (file !== undefined) {
        return (await request('GET', `/projects/${slug}/reviews?file=${encodeURIComponent(file)}`)) as RenderApiRenderReview;
      }
      const listing = (await request('GET', `/projects/${slug}/reviews`)) as {
        reviews: readonly { file: string; createdAt: string }[];
      };
      const latest = [...listing.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      if (latest === undefined) {
        return null;
      }
      return (await request('GET', `/projects/${slug}/reviews?file=${encodeURIComponent(latest.file)}`)) as RenderApiRenderReview;
    },

    listReferences: async () => {
      const json = (await request('GET', `/projects/${slug}/references`)) as {
        references: readonly RenderApiReferenceSummary[];
      };
      return json.references;
    },

    getReference: async (name) =>
      (await request('GET', `/projects/${slug}/references/${encodeURIComponent(name)}`)) as ReferenceBrief,

    getProposalState: async () => {
      const json = (await request('GET', `/projects/${slug}/proposal`)) as { proposal: RenderApiProposalState | null };
      return json.proposal === null ? null : { status: json.proposal.status, ...(json.proposal.approvedConceptId === undefined ? {} : { approvedConceptId: json.proposal.approvedConceptId }) };
    },

    putProposal: async (draft) => {
      const json = (await request('PUT', `/projects/${slug}/proposal`, draft)) as { proposal: { concepts: readonly unknown[] } };
      return { concepts: json.proposal.concepts.length };
    },

    approveProposal: async (conceptId) => {
      const json = (await request('POST', `/projects/${slug}/proposal/approve`, { conceptId })) as { proposal: RenderApiProposalState };
      return { status: json.proposal.status, ...(json.proposal.approvedConceptId === undefined ? {} : { approvedConceptId: json.proposal.approvedConceptId }) };
    },

    getMaterialReview: async () => {
      const json = (await request('GET', `/projects/${slug}/material-review`)) as { review: MaterialReview | null };
      return json.review;
    },

    putMaterialReview: async (draft) => {
      const json = (await request('PUT', `/projects/${slug}/material-review`, draft)) as { review: MaterialReview };
      return json.review;
    },

    listMotionBrands: async () => {
      const json = await request('GET', '/motion/brands');
      const brands = Array.isArray(json) ? json : (json as { brands: unknown }).brands;
      return brands as readonly RenderApiMotionBrand[];
    },

    getMotionBrief: async () =>
      (await request('GET', `/projects/${slug}/motion/brief`)) as Record<string, unknown>,

    putMotionBrief: async (brief) => {
      await request('PUT', `/projects/${slug}/motion/brief`, brief);
    },

    getMotionStoryboard: async () =>
      (await request('GET', `/projects/${slug}/motion/storyboard`)) as Record<string, unknown>,

    putMotionStoryboard: async (storyboard) => {
      await request('PUT', `/projects/${slug}/motion/storyboard`, storyboard);
    },

    putVoiceDirection: async (input) => {
      await request('PUT', `/projects/${slug}/voice/direction`, input);
    },

    listPublishableFiles: async () => {
      const json = (await request('GET', `/projects/${slug}/publish/youtube/options`)) as { files: readonly { path: string }[] };
      return json.files.map((file) => file.path);
    },

    draftPublication: async (file, channel) =>
      (await request('POST', `/projects/${slug}/publish/youtube/draft`, {
        file,
        ...(channel === undefined ? {} : { channelId: channel }),
      })) as RenderApiPublicationDraft,

    listPublications: async () =>
      (await request('GET', `/projects/${slug}/publications`)) as readonly RenderApiPublicationRecord[],

    getPublishQueue: async () => {
      const queue = (await request('GET', '/publish-queue')) as RenderApiPublishQueue;
      return { ...queue, items: queue.items.filter((item) => item.slug === slug) };
    },

    quoteGenerativeShots: async (shots) => (await request('POST', `/projects/${slug}/generative-shots/quote`, { shots })) as Readonly<Record<string, unknown>>,

    createGenerativeShot: async (shotRequest) =>
      (await raw('POST', `/projects/${slug}/generative-shots`, shotRequest, 'default', GENERATIVE_SHOT_TIMEOUT_MS)).json as Readonly<Record<string, unknown>>,

    queuePublication: async (publication) =>
      (await request('POST', '/publish-queue/items', { slug, ...publication })) as RenderApiQueuedPublication,
  };
}
