import { Buffer } from 'node:buffer';

import type { z } from 'zod';

import type { StudioApiClient } from '../client/studio-api-client';
import { StudioToolRuntimeError } from '../errors/studio-tool-runtime-error';
import type { StudioToolHandler, StudioToolHandlerResult } from '../handlers/studio-tool-handlers';
import { SOCIAL_TOOLS } from './social-tool-definitions';
import type { SocialToolName } from './social-tool-definitions';

const RENDER_TIMEOUT_MS = 5 * 60_000;
const PHOTO_TIMEOUT_MS = 6 * 60_000;
const MAX_IMAGES_RETURNED = 10;

type Body = Record<string, unknown>;

function parseWith(schema: z.ZodTypeAny, raw: unknown): Body {
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new StudioToolRuntimeError('INVALID_INPUT', result.error.issues.map((issue) => `${issue.path.join('.') || 'input'}: ${issue.message}`).join('; '));
  }
  return result.data as Body;
}

function asRecord(value: unknown): Body {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Body) : {};
}

function segment(value: unknown): string {
  return encodeURIComponent(String(value));
}

function withoutKey(body: Body, key: string): Body {
  return Object.fromEntries(Object.entries(body).filter(([name]) => name !== key));
}

function queryString(body: Body): string {
  const params = new URLSearchParams(Object.entries(body).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
  const text = params.toString();
  return text === '' ? '' : `?${text}`;
}

function imageFilesOf(piece: Body): readonly string[] {
  const files = Array.isArray(piece.files) ? piece.files.filter((file): file is string => typeof file === 'string') : [];
  return files.filter((file) => /\.(jpe?g|png)$/iu.test(file)).slice(0, MAX_IMAGES_RETURNED);
}

function fileRoute(pieceId: string, file: string): string {
  const prefix = `social/${pieceId}/`;
  const relative = file.startsWith(prefix) ? file.slice(prefix.length) : file;
  return `/social/pieces/${segment(pieceId)}/files/${relative.split('/').map(encodeURIComponent).join('/')}`;
}

async function renderedPiece(client: StudioApiClient, pieceId: string): Promise<StudioToolHandlerResult> {
  const piece = asRecord(await client.sendJson('POST', `/social/pieces/${segment(pieceId)}/render`, {}, RENDER_TIMEOUT_MS));
  const images = await Promise.all(
    imageFilesOf(piece).map(async (file) => {
      const { mimeType, bytes } = await client.readBytes(fileRoute(pieceId, file));
      return { mimeType, base64: Buffer.from(bytes).toString('base64') };
    }),
  );
  return { data: piece, images };
}

function isLocalImageSlide(value: unknown): value is { readonly kind: 'image'; readonly path: string } {
  const slide = asRecord(value);
  return slide.kind === 'image' && typeof slide.path === 'string';
}

function hasLocalImagePath(value: unknown): value is { readonly path: string } {
  return typeof asRecord(value).path === 'string';
}

async function withUploadedPath(client: StudioApiClient, slide: { readonly path: string }): Promise<unknown> {
  const { source } = asRecord(await client.uploadSocialImage({ filePath: slide.path }));
  return { ...Object.fromEntries(Object.entries(slide).filter(([key]) => key !== 'path')), source };
}

async function uploadedSlide(client: StudioApiClient, slide: unknown): Promise<unknown> {
  return isLocalImageSlide(slide) ? withUploadedPath(client, slide) : slide;
}

async function uploadedChanges(client: StudioApiClient, changes: unknown): Promise<unknown> {
  return hasLocalImagePath(changes) ? withUploadedPath(client, changes) : changes;
}

async function uploadedSlides(client: StudioApiClient, slides: unknown): Promise<unknown> {
  return Array.isArray(slides) ? Promise.all(slides.map((slide) => uploadedSlide(client, slide))) : slides;
}

async function withUploadedReferences(client: StudioApiClient, body: Body): Promise<Body> {
  if (!Array.isArray(body.referenceImages)) return body;
  const uploads = await Promise.all(body.referenceImages.map((filePath) => client.uploadSocialImage({ filePath: String(filePath) })));
  return { ...withoutKey(body, 'referenceImages'), references: uploads.map((upload) => asRecord(upload).source) };
}

async function withUploadedImages(client: StudioApiClient, body: Body): Promise<Body> {
  const content = asRecord(body.content);
  const insertSlides = Array.isArray(body.insertSlides)
    ? await Promise.all(body.insertSlides.map(async (entry) => ({ ...asRecord(entry), slide: await uploadedSlide(client, asRecord(entry).slide) })))
    : undefined;
  const slideChanges = Array.isArray(body.slideChanges)
    ? await Promise.all(body.slideChanges.map(async (entry) => ({ ...asRecord(entry), changes: await uploadedChanges(client, asRecord(entry).changes) })))
    : undefined;
  return {
    ...body,
    ...(body.content === undefined ? {} : { content: { ...content, slides: await uploadedSlides(client, content.slides) } }),
    ...(body.slides === undefined ? {} : { slides: await uploadedSlides(client, body.slides) }),
    ...(insertSlides === undefined ? {} : { insertSlides }),
    ...(slideChanges === undefined ? {} : { slideChanges }),
  };
}

export type CostApprovalChannel = 'chat' | 'external';

export function createSocialToolHandlers(clientFor: () => Promise<StudioApiClient>, approvalChannel: CostApprovalChannel = 'chat'): Readonly<Record<SocialToolName, StudioToolHandler>> {
  const input = (name: SocialToolName, raw: unknown): Body => parseWith(SOCIAL_TOOLS[name].input, raw);
  const data = async (request: (client: StudioApiClient) => Promise<unknown>): Promise<StudioToolHandlerResult> => ({ data: asRecord(await request(await clientFor())) });

  return {
    list_social_formats: async (raw) => {
      input('list_social_formats', raw);
      return data((client) => client.getJson('/social/formats'));
    },
    list_social_connections: async (raw) => {
      input('list_social_connections', raw);
      return data((client) => client.getJson('/social/connections'));
    },
    create_social_connection: async (raw) => {
      const body = input('create_social_connection', raw);
      return data((client) => client.sendJson('POST', '/social/connections', body));
    },
    link_brand_social: async (raw) => {
      const { brand, network, connectionId } = input('link_brand_social', raw);
      return data((client) => client.sendJson('PUT', `/social/brands/${segment(brand)}/links/${segment(network)}`, { connectionId }));
    },
    list_social_pieces: async (raw) => {
      const body = input('list_social_pieces', raw);
      return data((client) => client.getJson(`/social/pieces${queryString(body)}`));
    },
    generate_piece_photo: async (raw) => {
      const body = { ...input('generate_piece_photo', raw), approvedIn: approvalChannel };
      return data(async (client) => client.sendJson('POST', '/social/images/generate', await withUploadedReferences(client, body), PHOTO_TIMEOUT_MS));
    },
    create_social_piece: async (raw) => {
      const body = input('create_social_piece', raw);
      return data(async (client) => client.sendJson('POST', '/social/pieces', await withUploadedImages(client, body)));
    },
    patch_social_piece: async (raw) => {
      const body = input('patch_social_piece', raw);
      return data(async (client) => client.sendJson('PATCH', `/social/pieces/${segment(body.pieceId)}`, withoutKey(await withUploadedImages(client, body), 'pieceId')));
    },
    render_social_piece: async (raw) => {
      const { pieceId } = input('render_social_piece', raw);
      return renderedPiece(await clientFor(), String(pieceId));
    },
    approve_social_piece: async (raw) => {
      const body = input('approve_social_piece', raw);
      return data((client) => client.sendJson('POST', `/social/pieces/${segment(body.pieceId)}/approve`, withoutKey(body, 'pieceId')));
    },
    schedule_social_item: async (raw) => {
      const body = input('schedule_social_item', raw);
      return data((client) => client.sendJson('POST', '/social/schedule', body));
    },
    list_social_schedule: async (raw) => {
      const body = input('list_social_schedule', raw);
      return data((client) => client.getJson(`/social/schedule${queryString(body)}`));
    },
    update_social_schedule_item: async (raw) => {
      const body = input('update_social_schedule_item', raw);
      return data((client) => client.sendJson('PATCH', `/social/schedule/${segment(body.itemId)}`, withoutKey(body, 'itemId')));
    },
    get_social_handoff: async (raw) => {
      const { itemId } = input('get_social_handoff', raw);
      return data((client) => client.getJson(`/social/schedule/${segment(itemId)}/handoff`));
    },
    confirm_social_scheduled: async (raw) => {
      const body = input('confirm_social_scheduled', raw);
      return data((client) => client.sendJson('POST', `/social/schedule/${segment(body.itemId)}/confirm`, withoutKey(body, 'itemId')));
    },
    list_social_briefs: async (raw) => {
      const { unscheduled, ...body } = input('list_social_briefs', raw);
      return data((client) => client.getJson(`/social/briefs${queryString({ ...body, ...(unscheduled === true ? { unscheduled: '1' } : {}) })}`));
    },
    create_social_brief: async (raw) => {
      const body = input('create_social_brief', raw);
      return data((client) => client.sendJson('POST', '/social/briefs', body));
    },
    update_social_brief: async (raw) => {
      const body = input('update_social_brief', raw);
      return data((client) => client.sendJson('PATCH', `/social/briefs/${segment(body.briefId)}`, withoutKey(body, 'briefId')));
    },
    import_social_briefs: async (raw) => {
      const body = input('import_social_briefs', raw);
      return data((client) => client.sendJson('POST', '/social/briefs/import', body));
    },
    export_social_briefs: async (raw) => {
      const body = input('export_social_briefs', raw);
      return data((client) => client.getJson(`/social/briefs/export${queryString(body)}`));
    },
    get_social_rhythm: async (raw) => {
      const body = input('get_social_rhythm', raw);
      return data((client) => client.getJson(`/social/rhythm${queryString(body)}`));
    },
  };
}
