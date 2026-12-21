import { z } from 'zod';

import { MediaAssetSchema, TimelineSchema, assetReferenceIssues, canonicalMaterialPath } from '@video-maker/timeline-core';
import type { MaterialReview, MediaAsset, SceneVisualReview, Timeline, TimelineBumpers } from '@video-maker/timeline-core';
import type { RenderApiQueuePublicationRequest, RenderApiRenderReview } from '../client/render-api-client';

import { PATCH_TIMELINE_SECTIONS, STUDIO_TOOLS } from '../contract/tool-schemas';
import type { PatchTimelineInput, PatchTimelineSection } from '../contract/tool-schemas';
import type { StudioToolName } from '../contract/tool-names';
import { StudioToolRuntimeError } from '../errors/studio-tool-runtime-error';
import { channelFilter, publicationTarget } from './publication-channel';
import type { RenderApiClient } from '../client/render-api-client';

export const DEFAULT_WAIT_FOR_JOB_POLL_INTERVAL_MS = 2000;
export const RECENT_JOBS_LIMIT = 5;
export const ELEVENLABS_CREDITS_NOTE = 'usa créditos de ElevenLabs';

const TERMINAL_JOB_STATES: ReadonlySet<string> = new Set(['succeeded', 'failed', 'canceled']);
const PENDING_REVIEW_WAIT_MS = 180_000;
const RECENT_JOBS_FOR_PENDING_REVIEW = 10;
const JOB_KINDS_THAT_TAKE_MODEL: ReadonlySet<string> = new Set(['voice', 'storyboard']);

interface StartJobRequest extends Record<string, unknown> {
  readonly kind: string;
  readonly sample?: unknown;
  readonly phase?: unknown;
  readonly skipProposal?: unknown;
}

function isFullRender(job: StartJobRequest): boolean {
  if (job.sample !== undefined) {
    return false;
  }
  return job.kind === 'render' || (job.kind === 'motion' && job.phase !== 'storyboard');
}

function withoutSkipProposal(job: StartJobRequest): Record<string, unknown> {
  return Object.fromEntries(Object.entries(job).filter(([key]) => key !== 'skipProposal'));
}

function visualReviewStateOf(review: RenderApiRenderReview): 'not-applicable' | 'pending' | 'recorded' {
  if (review.visualReview !== undefined) {
    return 'recorded';
  }
  return (review.sceneFrames ?? []).length > 0 ? 'pending' : 'not-applicable';
}

function countVerdict(review: MaterialReview, verdict: 'fits' | 'doubtful' | 'unfit'): number {
  return review.items.filter((item) => item.verdict === verdict).length;
}

const MATERIAL_HINT =
  'view_images every image of the project (get_project_overview lists them) and every brand photo (brand:<key>) you plan to use, ' +
  'then call review_material with what each one really shows and whether it fits the idea, and the gaps the idea has; then propose again.';

function isEmptyList(value: unknown): boolean {
  return !Array.isArray(value) || value.length === 0;
}

function assertMaterialReviewIsNotEmpty(draft: Readonly<Record<string, unknown>>): void {
  if (isEmptyList(draft.items) && isEmptyList(draft.gaps)) {
    throw new StudioToolRuntimeError(
      'INVALID_INPUT',
      'an empty material review is not a review: list every image you viewed (project images and the brand photos you intend to use, after view_images) in items, and what the idea needs that the project does not bring (screen captures, product photos) in gaps',
    );
  }
}

async function assertMaterialReviewed(client: RenderApiClient): Promise<void> {
  const [review, assets] = await Promise.all([client.getMaterialReview(), client.listProjectAssets()]);
  if (review === null) {
    throw new StudioToolRuntimeError('MATERIAL_NOT_REVIEWED', `this project has no material review yet: ${MATERIAL_HINT}`);
  }
  const reviewed = new Set(review.items.map((item) => canonicalMaterialPath(item.file)));
  const missing = assets
    .filter((asset) => asset.role === 'image')
    .map((asset) => canonicalMaterialPath(asset.path))
    .filter((path) => !reviewed.has(path));
  if (missing.length > 0) {
    throw new StudioToolRuntimeError('MATERIAL_NOT_REVIEWED', `the material review does not cover ${missing.join(', ')}: ${MATERIAL_HINT}`);
  }
}

async function assertProposalApproved(client: RenderApiClient): Promise<void> {
  const proposal = await client.getProposalState();
  if (proposal?.status === 'approved') {
    return;
  }
  throw new StudioToolRuntimeError(
    'PROPOSAL_NOT_APPROVED',
    proposal === null
      ? 'this project has no production proposal yet: present 2 or 3 approaches with propose_production, then ask the user to approve one, in the chat (approve_production) or in the studio (the Proposal card), before any full render. A sample (job.sample = {seconds: 8 to 20}) is not blocked.'
      : 'the production proposal is still pending: when the user already approved it or asked for the full render in the chat, call approve_production quoting that message; otherwise ask them to approve one of its concepts, in the chat or in the studio (the Proposal card), before any full render. A sample (job.sample = {seconds: 8 to 20}) is not blocked.',
  );
}

async function readReferenceBriefOrExplain(client: RenderApiClient, name: string): Promise<unknown> {
  try {
    return await client.getReference(name);
  } catch (cause) {
    if (cause instanceof StudioToolRuntimeError && cause.code === 'FILE_NOT_FOUND') {
      throw new StudioToolRuntimeError(
        'FILE_NOT_FOUND',
        `the reference "${name}" was never analysed; start_job {"kind":"reference","file":"raw/reference/${name}.mp4"} (use the real file name with its extension) and wait_for_job until it succeeds`,
      );
    }
    throw cause;
  }
}

export interface StudioToolHandlerResult {
  readonly data: unknown;
  readonly images?: readonly { readonly mimeType: string; readonly base64: string }[];
}

export type StudioToolHandler = (input: unknown) => Promise<StudioToolHandlerResult>;

export interface StudioToolHandlersOptions {
  readonly client: RenderApiClient;
  readonly model?: string;
  readonly clock?: () => number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly pollIntervalMs?: number;
}

function parseInput<T>(schema: z.ZodTypeAny, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new StudioToolRuntimeError('INVALID_INPUT', z.prettifyError(result.error));
  }
  return result.data as T;
}

function parseOutput<T>(schema: z.ZodTypeAny, output: unknown): T {
  const result = schema.safeParse(output);
  if (!result.success) {
    throw new StudioToolRuntimeError(
      'STUDIO_UNAVAILABLE',
      'the render API answered a shape this tool does not know how to report',
    );
  }
  return result.data as T;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function captionWordTexts(timeline: Timeline): readonly string[] {
  return timeline.tracks.captions.flatMap((clip) => clip.words.map((word) => word.text));
}

function captionWordsChanged(previous: Timeline, next: Timeline): boolean {
  const previousWords = captionWordTexts(previous);
  const nextWords = captionWordTexts(next);
  return (
    previousWords.length !== nextWords.length || previousWords.some((text, index) => text !== nextWords[index])
  );
}

function parsePutTimelineTimeline(rawTimeline: unknown): Timeline {
  let candidate = rawTimeline;
  if (typeof rawTimeline === 'string') {
    try {
      candidate = JSON.parse(rawTimeline);
    } catch {
      throw new StudioToolRuntimeError('INVALID_INPUT', 'timeline was a string that is not valid JSON');
    }
  }
  const result = TimelineSchema.safeParse(candidate);
  if (!result.success) {
    throw new StudioToolRuntimeError('INVALID_INPUT', z.prettifyError(result.error));
  }
  return result.data;
}

async function getExistingTimelineOrNull(client: RenderApiClient): Promise<Timeline | null> {
  let existing: unknown;
  try {
    existing = await client.getTimeline();
  } catch (cause) {
    if (cause instanceof StudioToolRuntimeError && cause.code === 'FILE_NOT_FOUND') {
      return null;
    }
    throw cause;
  }
  const result = TimelineSchema.safeParse(existing);
  return result.success ? result.data : null;
}

function referencedLogoAssetIds(timeline: Timeline): string[] {
  const ids = [timeline.logo?.assetId, timeline.bumpers?.intro?.logoAssetId, timeline.bumpers?.outro?.logoAssetId];
  return ids.filter((id): id is string => id !== undefined && !timeline.assets.some((asset) => asset.id === id));
}

async function withMissingProjectLogos(client: RenderApiClient, timeline: Timeline): Promise<Timeline> {
  const missing = [...new Set(referencedLogoAssetIds(timeline))];
  if (missing.length === 0) {
    return timeline;
  }
  const entries = await client.listProjectAssets();
  const found = missing.flatMap((id): MediaAsset[] => {
    const entry = entries.find((candidate) => candidate.role === 'logo' && candidate.path === id);
    const parsed = MediaAssetSchema.safeParse(entry?.media);
    return parsed.success ? [parsed.data] : [];
  });
  return found.length === 0 ? timeline : { ...timeline, assets: [...timeline.assets, ...found] };
}

function patchTimelineSummary(sections: readonly PatchTimelineSection[]): string {
  return `Updated ${sections.join(', ')}.`;
}

function reviewSummaryFields(review: RenderApiRenderReview) {
  const { file, status, createdAt, metrics, findings, sceneFrames, visualReview } = review;
  return {
    file,
    status,
    createdAt,
    metrics,
    findings,
    ...(sceneFrames === undefined ? {} : { sceneFrames }),
    ...(visualReview === undefined ? {} : { visualReview }),
  };
}

type BriefRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is BriefRecord => typeof value === 'object' && value !== null && !Array.isArray(value);
const imageRefOf = (file: unknown): string => (typeof file === 'string' && file.startsWith('images/') ? file : `images/${String(file)}`);
const MEASURED_BY_PRODUCER = 'producer';

function boxesByImageAndName(brief: BriefRecord): Map<string, BriefRecord> {
  const found = new Map<string, BriefRecord>();
  const images = Array.isArray(brief['images']) ? brief['images'] : [];
  for (const image of images) {
    if (!isRecord(image) || !Array.isArray(image['boxes'])) continue;
    for (const box of image['boxes']) if (isRecord(box)) found.set(`${imageRefOf(image['file'])}\u0000${String(box['name'])}`, box);
  }
  return found;
}

function hasBoxes(brief: BriefRecord): boolean {
  return Array.isArray(brief['images']) && brief['images'].some((image) => isRecord(image) && Array.isArray(image['boxes']) && image['boxes'].length > 0);
}

function reconcileBox(box: BriefRecord, image: string, previous: BriefRecord | undefined, nowIso: string): BriefRecord {
  if (box['source'] !== 'measured') {
    if (previous?.['source'] !== 'measured' || box['source'] === 'given') return box;
    return { ...box, source: 'measured', measuredBy: previous['measuredBy'], measuredAt: previous['measuredAt'] };
  }
  if (previous !== undefined && previous['source'] !== 'measured') {
    throw new StudioToolRuntimeError(
      'INVALID_INPUT',
      `box "${String(box['name'])}" of ${image} is given and cannot be replaced by a measured one: keep the given box, or use another name for yours`);
  }
  return {
    ...box,
    measuredBy: box['measuredBy'] ?? previous?.['measuredBy'] ?? MEASURED_BY_PRODUCER,
    measuredAt: box['measuredAt'] ?? previous?.['measuredAt'] ?? nowIso,
  };
}

async function stampMeasuredBoxes(client: RenderApiClient, brief: BriefRecord, nowIso: string): Promise<BriefRecord> {
  if (!hasBoxes(brief)) return brief;
  const stored = await client.getMotionBrief().catch(() => ({}));
  const previousBoxes = boxesByImageAndName(stored);
  const images = (brief['images'] as unknown[]).map((image) => {
    if (!isRecord(image) || !Array.isArray(image['boxes'])) return image;
    const ref = imageRefOf(image['file']);
    const boxes = image['boxes'].map((box) => (isRecord(box) ? reconcileBox(box, ref, previousBoxes.get(`${ref}\u0000${String(box['name'])}`), nowIso) : box));
    return { ...image, boxes };
  });
  return { ...brief, images };
}

function bumpersKeepingStyle(
  patched: TimelineBumpers | null,
  current: TimelineBumpers | undefined,
): TimelineBumpers | undefined {
  if (patched === null) {
    return undefined;
  }
  const style = patched.style === undefined ? current?.style : { ...current?.style, ...patched.style };
  return style === undefined ? patched : { ...patched, style };
}

export function createStudioToolHandlers(
  options: StudioToolHandlersOptions,
): Readonly<Record<StudioToolName, StudioToolHandler>> {
  const { client, model } = options;
  const clock = options.clock ?? (() => Date.now());
  const sleep = options.sleep ?? defaultSleep;
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_WAIT_FOR_JOB_POLL_INTERVAL_MS;

  function withOutput(name: StudioToolName, data: unknown): StudioToolHandlerResult {
    return { data: parseOutput(STUDIO_TOOLS[name].output, data) };
  }

  async function pollJobUntilSettled(jobId: string, deadline: number) {
    let job = await client.getJob(jobId);
    while (!TERMINAL_JOB_STATES.has(job.state) && clock() < deadline) {
      await sleep(pollIntervalMs);
      job = await client.getJob(jobId);
    }
    return job;
  }

  async function waitForPendingReview(): Promise<boolean> {
    const jobs = await client.listRecentJobs(RECENT_JOBS_FOR_PENDING_REVIEW);
    const pending = jobs.find((job) => job.kind === 'review' && !TERMINAL_JOB_STATES.has(job.state));
    if (pending === undefined) return false;
    await pollJobUntilSettled(pending.id, clock() + PENDING_REVIEW_WAIT_MS);
    return true;
  }

  const handlers: Record<StudioToolName, StudioToolHandler> = {
    get_project_overview: async (rawInput) => {
      parseInput(STUDIO_TOOLS.get_project_overview.input, rawInput);

      const [detail, assets, pendingAssets, recentJobs, script] = await Promise.all([
        client.getProjectDetail(),
        client.listProjectAssets(),
        client.listPendingAssets(),
        client.listRecentJobs(RECENT_JOBS_LIMIT),
        client.readProducerScriptState(),
      ]);

      return withOutput('get_project_overview', {
        slug: detail.slug,
        title: detail.slug,
        mode: detail.mode ?? 'footage',
        assets: assets.map((asset) => ({
          path: asset.path,
          role: asset.role,
          durationMs: asset.media?.durationMs ?? null,
        })),
        pendingAssets: pendingAssets.map((asset) => ({
          assetId: asset.id,
          fileName: asset.fileName,
          proposedRole: asset.proposedRole,
          proposalReason: asset.proposalReason,
        })),
        hasTimeline: detail.layout.timeline,
        script,
        recentJobs: recentJobs.map((job) => ({ jobId: job.id, kind: job.kind, status: job.state })),
      });
    },

    probe_media: async (rawInput) => {
      const input = parseInput<{ path: string }>(STUDIO_TOOLS.probe_media.input, rawInput);
      const result = await client.probeMedia(input.path);
      return withOutput('probe_media', result);
    },

    extract_frames: async (rawInput) => {
      const input = parseInput<{ path: string; atSeconds: readonly number[] }>(
        STUDIO_TOOLS.extract_frames.input,
        rawInput,
      );
      const frames = await client.extractFrames(input.path, input.atSeconds);
      const images = await Promise.all(
        frames.map(async (frame) => {
          const file = await client.readFileBytes(frame.path);
          return { mimeType: file.mimeType, base64: Buffer.from(file.bytes).toString('base64') };
        }),
      );
      return { data: parseOutput(STUDIO_TOOLS.extract_frames.output, { frames }), images };
    },

    list_voices: async (rawInput) => {
      parseInput(STUDIO_TOOLS.list_voices.input, rawInput);
      const { voices, defaultVoiceId } = await client.listVoices();
      return withOutput('list_voices', {
        voices: voices.map((voice) => ({
          id: voice.id,
          label: voice.label,
          language: voice.language.code,
          quality: voice.quality ?? 'unknown',
          description: voice.description,
          engine: voice.engine ?? 'piper',
          ...(voice.engine === 'elevenlabs' ? { note: ELEVENLABS_CREDITS_NOTE } : {}),
        })),
        defaultVoiceId,
      });
    },

    read_project_text: async (rawInput) => {
      const input = parseInput<{ path: string }>(STUDIO_TOOLS.read_project_text.input, rawInput);
      const result = await client.readProjectText(input.path);
      return withOutput('read_project_text', result);
    },

    write_project_text: async (rawInput) => {
      const input = parseInput<{ path: string; content: string }>(STUDIO_TOOLS.write_project_text.input, rawInput);
      const result = await client.writeProjectText(input.path, input.content);
      return withOutput('write_project_text', result);
    },

    copy_asset: async (rawInput) => {
      const input = parseInput<{ from: string; role: string; filename: string }>(
        STUDIO_TOOLS.copy_asset.input,
        rawInput,
      );
      const result = await client.copyAsset(input.from, input.role, input.filename);
      return withOutput('copy_asset', result);
    },

    start_job: async (rawInput) => {
      const { job: jobInput } = parseInput<{ job: StartJobRequest }>(STUDIO_TOOLS.start_job.input, rawInput);
      if (isFullRender(jobInput) && jobInput.skipProposal !== true) {
        await assertProposalApproved(client);
      }
      const requestBody = withoutSkipProposal(jobInput);
      const body: Record<string, unknown> = JOB_KINDS_THAT_TAKE_MODEL.has(jobInput.kind) && model !== undefined
        ? { ...requestBody, model }
        : requestBody;
      const job = await client.createJob(body);
      return withOutput('start_job', { jobId: job.id, kind: job.kind, status: job.state });
    },

    wait_for_job: async (rawInput) => {
      const input = parseInput<{ jobId: string; timeoutSeconds: number }>(STUDIO_TOOLS.wait_for_job.input, rawInput);
      const job = await pollJobUntilSettled(input.jobId, clock() + input.timeoutSeconds * 1000);

      return withOutput('wait_for_job', {
        jobId: job.id,
        kind: job.kind,
        status: job.state,
        progress: (job.progress ?? {}) as Record<string, unknown>,
        result: (job.report ?? null) as Record<string, unknown> | null,
        error: job.error ?? null,
      });
    },

    cancel_job: async (rawInput) => {
      const input = parseInput<{ jobId: string }>(STUDIO_TOOLS.cancel_job.input, rawInput);
      const job = await client.cancelJob(input.jobId);
      return withOutput('cancel_job', { jobId: job.id, status: job.state });
    },

    get_timeline: async (rawInput) => {
      parseInput(STUDIO_TOOLS.get_timeline.input, rawInput);
      const timeline = await client.getTimeline();
      return withOutput('get_timeline', { timeline });
    },

    put_timeline: async (rawInput) => {
      const input = parseInput<{ timeline: unknown; editCaptions?: boolean }>(
        STUDIO_TOOLS.put_timeline.input,
        rawInput,
      );
      const nextTimeline = parsePutTimelineTimeline(input.timeline);

      if (input.editCaptions !== true) {
        const previousTimeline = await getExistingTimelineOrNull(client);
        if (previousTimeline !== null && captionWordsChanged(previousTimeline, nextTimeline)) {
          throw new StudioToolRuntimeError(
            'INVALID_INPUT',
            'put_timeline would change caption words already saved for this project (for example, lost ' +
              'accents). Use patch_timeline for the logo, intro/outro plates, music level or caption style ' +
              'instead, or pass editCaptions: true only if the user explicitly asked to change the caption text.',
          );
        }
      }

      await client.putTimeline(nextTimeline);
      return withOutput('put_timeline', { saved: true });
    },

    patch_timeline: async (rawInput) => {
      const input = parseInput<PatchTimelineInput>(STUDIO_TOOLS.patch_timeline.input, rawInput);

      const currentRaw = await client.getTimeline();
      const current = parseOutput<Timeline>(TimelineSchema, currentRaw);

      const patched: Timeline = {
        ...current,
        ...(input.logo !== undefined ? { logo: input.logo ?? undefined } : {}),
        ...(input.bumpers !== undefined ? { bumpers: bumpersKeepingStyle(input.bumpers, current.bumpers) } : {}),
        ...(input.audioMix !== undefined ? { audioMix: input.audioMix } : {}),
        ...(input.captionStyle !== undefined ? { captionStyle: input.captionStyle ?? undefined } : {}),
        ...(input.safeZone !== undefined ? { safeZone: input.safeZone ?? undefined } : {}),
        ...(input.music !== undefined ? { tracks: { ...current.tracks, music: input.music } } : {}),
        ...(input.textOverlays !== undefined ? { textOverlays: input.textOverlays ?? undefined } : {}),
      };

      const validated = TimelineSchema.safeParse(patched);
      if (!validated.success) {
        throw new StudioToolRuntimeError('INVALID_INPUT', z.prettifyError(validated.error));
      }

      const withProjectLogos = await withMissingProjectLogos(client, validated.data);
      const referenceIssues = assetReferenceIssues(withProjectLogos);
      if (referenceIssues.length > 0) {
        throw new StudioToolRuntimeError(
          'INVALID_INPUT',
          `patch_timeline would leave the timeline invalid: ${referenceIssues
            .map((issue) => `${issue.code} (${issue.path}): ${issue.message}`)
            .join(' ')} Upload the logo to the project first (upload_asset with role logo); a logo already uploaded is added to the timeline by itself.`,
        );
      }

      await client.putTimeline(withProjectLogos);

      const changed = PATCH_TIMELINE_SECTIONS.filter((section) => input[section] !== undefined);
      return withOutput('patch_timeline', { changed, summary: patchTimelineSummary(changed) });
    },

    search_free_music: async (rawInput) => {
      const input = parseInput<{ mood: string; maxResults: number }>(STUDIO_TOOLS.search_free_music.input, rawInput);
      const results = await client.searchFreeMusic(input.mood, input.maxResults);
      return withOutput('search_free_music', { results });
    },

    import_music: async (rawInput) => {
      const input = parseInput<{ resultId: string }>(STUDIO_TOOLS.import_music.input, rawInput);
      const result = await client.importMusic(input.resultId);
      return withOutput('import_music', result);
    },

    search_free_media: async (rawInput) => {
      const input = parseInput<{ query: string; kind: 'video' | 'image'; maxResults: number }>(
        STUDIO_TOOLS.search_free_media.input,
        rawInput,
      );
      const results = await client.searchFreeMedia(input.query, input.kind, input.maxResults);
      return withOutput('search_free_media', { results });
    },

    import_media: async (rawInput) => {
      const input = parseInput<{ resultId: string }>(STUDIO_TOOLS.import_media.input, rawInput);
      const result = await client.importMedia(input.resultId);
      return withOutput('import_media', result);
    },

    view_images: async (rawInput) => {
      const input = parseInput<{ paths: readonly string[] }>(STUDIO_TOOLS.view_images.input, rawInput);
      const previews = await client.previewImages(input.paths);
      const images = await Promise.all(
        previews.map(async (preview) => {
          const file = await client.readFileBytes(preview.previewPath);
          return { mimeType: file.mimeType, base64: Buffer.from(file.bytes).toString('base64') };
        }),
      );
      return { data: parseOutput(STUDIO_TOOLS.view_images.output, { previews }), images };
    },

    get_render_review: async (rawInput) => {
      const input = parseInput<{ file?: string }>(STUDIO_TOOLS.get_render_review.input, rawInput);
      await waitForPendingReview();
      const review = await client.getRenderReview(input.file);
      if (review === null) {
        throw new StudioToolRuntimeError(
          'FILE_NOT_FOUND',
          'that render has not been reviewed: every full render or motion video is reviewed by a job of kind review that starts right after it; list the recent jobs and wait for it',
        );
      }
      return withOutput('get_render_review', { ...reviewSummaryFields(review), visualReviewState: visualReviewStateOf(review) });
    },

    record_visual_review: async (rawInput) => {
      const input = parseInput<{ file?: string; scenes: readonly SceneVisualReview[] }>(STUDIO_TOOLS.record_visual_review.input, rawInput);
      const file = input.file ?? (await client.getRenderReview(undefined))?.file;
      if (file === undefined) {
        throw new StudioToolRuntimeError('FILE_NOT_FOUND', 'there is no reviewed render yet: render the video and read get_render_review first');
      }
      const report = await client.putVisualReview(file, input.scenes);
      return withOutput('record_visual_review', {
        saved: true,
        file: report.file,
        status: report.status,
        scenes: input.scenes.length,
        flaggedScenes: report.findings.filter((finding) => finding.check === 'visual-review').length,
        criticalFindings: report.findings.filter((finding) => finding.severity === 'critical').map((finding) => finding.message),
      });
    },

    get_reference_brief: async (rawInput) => {
      const input = parseInput<{ name?: string }>(STUDIO_TOOLS.get_reference_brief.input, rawInput);
      const references = await client.listReferences();
      if (input.name === undefined) {
        return withOutput('get_reference_brief', { references, brief: null });
      }
      return withOutput('get_reference_brief', { references, brief: await readReferenceBriefOrExplain(client, input.name) });
    },

    review_material: async (rawInput) => {
      const draft = parseInput<Record<string, unknown>>(STUDIO_TOOLS.review_material.input, rawInput);
      assertMaterialReviewIsNotEmpty(draft);
      const review = await client.putMaterialReview(draft);
      return withOutput('review_material', {
        saved: true,
        items: review.items.length,
        fits: countVerdict(review, 'fits'),
        doubtful: countVerdict(review, 'doubtful'),
        unfit: countVerdict(review, 'unfit'),
        gaps: review.gaps.length,
      });
    },

    propose_production: async (rawInput) => {
      const draft = parseInput<Record<string, unknown>>(STUDIO_TOOLS.propose_production.input, rawInput);
      await assertMaterialReviewed(client);
      const saved = await client.putProposal(draft);
      return withOutput('propose_production', { saved: true, status: 'pending', concepts: saved.concepts });
    },

    approve_production: async (rawInput) => {
      const { conceptId, userConfirmation } = parseInput<{ conceptId: string; userConfirmation: string }>(STUDIO_TOOLS.approve_production.input, rawInput);
      if (userConfirmation.trim().length === 0) {
        throw new StudioToolRuntimeError('INVALID_INPUT', 'falta la confirmación del usuario: citá textual el mensaje del chat donde aprueba la propuesta o pide el render completo');
      }
      const approved = await client.approveProposal(conceptId);
      return withOutput('approve_production', { status: 'approved', approvedConceptId: approved.approvedConceptId ?? conceptId });
    },

    draft_publication: async (rawInput) => {
      const input = parseInput<{ file?: string; channel?: string }>(STUDIO_TOOLS.draft_publication.input, rawInput);
      const file = input.file ?? (await client.listPublishableFiles())[0];
      if (file === undefined) {
        throw new StudioToolRuntimeError('FILE_NOT_FOUND', 'este proyecto no tiene ningún render completo en out/ para publicar: renderizá el video primero');
      }
      const draft = await client.draftPublication(file, input.channel);
      return withOutput('draft_publication', {
        file,
        title: draft.title,
        description: draft.description,
        tags: [...draft.tags],
        ...publicationTarget(draft.target ?? null),
      });
    },

    list_publications: async (rawInput) => {
      const input = parseInput<{ channel?: string }>(STUDIO_TOOLS.list_publications.input, rawInput);
      const [publications, queue] = await Promise.all([client.listPublications(), client.getPublishQueue()]);
      const inChannel = channelFilter(input.channel);
      return withOutput('list_publications', {
        publications: publications.filter((publication) => inChannel(publication.channel ?? null)),
        queue: {
          paused: queue.settings.paused,
          dailyLimit: queue.settings.dailyLimit,
          publishedLast24h: queue.publishedLast24h,
          nextAttemptAt: queue.nextAttemptAt,
          items: queue.items.filter((item) => inChannel(item.channel ?? null)).map((item) => ({
            id: item.id,
            file: item.file,
            title: typeof item.metadata?.title === 'string' ? item.metadata.title : null,
            status: item.status,
            url: item.url,
            nextAttemptAt: item.nextAttemptAt,
            lastError: item.lastError?.message ?? null,
            channel: item.channel ?? null,
          })),
        },
      });
    },

    queue_publication: async (rawInput) => {
      const { userConfirmation, channel, ...publication } = parseInput<
        { userConfirmation: string; channel?: string } & RenderApiQueuePublicationRequest
      >(STUDIO_TOOLS.queue_publication.input, rawInput);
      if (userConfirmation.trim().length === 0) {
        throw new StudioToolRuntimeError(
          'INVALID_INPUT',
          'falta la confirmación del usuario: pedile un «sí» explícito a esta propuesta de publicación y citá su mensaje textual en userConfirmation',
        );
      }
      const queued = await client.queuePublication(channel === undefined ? publication : { ...publication, channelId: channel });
      const queue = await client.getPublishQueue();
      return withOutput('queue_publication', {
        item: queued.item,
        alreadyPublished: queued.alreadyPublished,
        queuePaused: queue.settings.paused,
      });
    },

    quote_generative_shots: async (rawInput) => {
      const { shots } = parseInput<{ shots: { seconds: number; resolution: string }[] }>(STUDIO_TOOLS.quote_generative_shots.input, rawInput);
      return withOutput('quote_generative_shots', await client.quoteGenerativeShots(shots));
    },

    generate_generative_shot: async (rawInput) => {
      const shot = parseInput<Record<string, unknown> & { userConfirmation: string }>(STUDIO_TOOLS.generate_generative_shot.input, rawInput);
      if (shot.userConfirmation.trim().length === 0) {
        throw new StudioToolRuntimeError('INVALID_INPUT', 'falta la confirmación del usuario: mostrale el costo con quote_generative_shots y citá textual su «sí»');
      }
      return withOutput('generate_generative_shot', await client.createGenerativeShot(shot));
    },

    get_motion_brands: async (rawInput) => {
      parseInput(STUDIO_TOOLS.get_motion_brands.input, rawInput);
      const brands = await client.listMotionBrands();
      return withOutput('get_motion_brands', { brands });
    },

    read_motion_brief: async (rawInput) => {
      parseInput(STUDIO_TOOLS.read_motion_brief.input, rawInput);
      const brief = await client.getMotionBrief();
      return withOutput('read_motion_brief', { brief });
    },

    write_motion_brief: async (rawInput) => {
      const input = parseInput<{ brief: Record<string, unknown> }>(STUDIO_TOOLS.write_motion_brief.input, rawInput);
      const brief = await stampMeasuredBoxes(client, input.brief, new Date(clock()).toISOString());
      await client.putMotionBrief(brief);
      return withOutput('write_motion_brief', { saved: true });
    },

    read_motion_storyboard: async (rawInput) => {
      parseInput(STUDIO_TOOLS.read_motion_storyboard.input, rawInput);
      const storyboard = await client.getMotionStoryboard();
      return withOutput('read_motion_storyboard', { storyboard });
    },

    write_motion_storyboard: async (rawInput) => {
      const input = parseInput<{ storyboard: Record<string, unknown> }>(STUDIO_TOOLS.write_motion_storyboard.input, rawInput);
      await client.putMotionStoryboard(input.storyboard);
      return withOutput('write_motion_storyboard', { saved: true });
    },

    set_voice_direction: async (rawInput) => {
      const input = parseInput<Record<string, unknown>>(STUDIO_TOOLS.set_voice_direction.input, rawInput);
      await client.putVoiceDirection(input);
      return withOutput('set_voice_direction', { saved: true });
    },
  };

  return handlers;
}
