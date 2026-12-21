import { ASSET_ROLES, BRAND_FILE_KINDS } from '@video-maker/studio-capabilities/constants';
import { z } from 'zod';

import type { StudioToolName } from '../contract/tool-names';
import { STUDIO_GUIDE_SECTIONS } from './studio-guide';
import { ProjectModeSchema } from '../contract/tool-schemas';

export const EXTERNAL_ONLY_TOOL_NAMES = [
  'describe_studio',
  'studio_status',
  'get_capabilities',
  'list_projects',
  'list_folders',
  'create_project',
  'place_project',
  'upload_asset',
  'list_brands',
  'get_brand',
  'create_brand',
  'update_brand',
  'upload_brand_file',
  'import_brand_music',
] as const;

export type ExternalOnlyToolName = (typeof EXTERNAL_ONLY_TOOL_NAMES)[number];

export const EXTERNAL_EXCLUDED_TOOL_NAMES: readonly StudioToolName[] = ['queue_publication', 'draft_publication', 'generate_generative_shot'];

export const NON_PROJECT_SCOPED_TOOL_NAMES: readonly StudioToolName[] = ['list_voices', 'get_motion_brands'];

export const EXTERNAL_ASSET_ROLES = ASSET_ROLES;
export const EXTERNAL_BRAND_FILE_KINDS = BRAND_FILE_KINDS;

export const ProjectSlugSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/u, 'slug must be kebab-case: lowercase letters and digits separated by single hyphens')
  .describe('The video project this call applies to (the slug from list_projects or create_project)');

const BrandIdSchema = z.string().min(1).describe('The brand id');
const TargetNetworkSchema = z.enum(['instagram', 'facebook', 'linkedin', 'whatsapp', 'google-business', 'youtube']);
const PlacementReferenceSchema = z.string().trim().min(1).max(60);
const LocalFilePathSchema = z.string().min(1).describe('Absolute path of a file on this machine (for example in the repository you are working in)');
const FileNameSchema = z.string().min(1).regex(/^[^/\\]+$/u, 'a plain file name without folders').optional();

const AnyObject = z.looseObject({});

export interface ExternalToolDefinition {
  readonly description: string;
  readonly input: z.ZodObject;
  readonly output: z.ZodTypeAny;
}

export const EXTERNAL_ONLY_TOOLS: Readonly<Record<ExternalOnlyToolName, ExternalToolDefinition>> = {
  describe_studio: {
    description:
      'Explain how the Video Maker studio works end to end, in Spanish: architecture and how it runs, the AI models and engines of each part (video producer, piece producer, Gemini photos and video shots, voices) with prices, the four video modes and how a video is made, the social formats and how a piece is made, how pieces and videos reach each network (only YouTube publishes by itself; the rest is a manual handoff) and what this MCP offers. Read it before answering any question about the studio or planning work in it; pass `section` to read one chapter: overview, models, videos, pieces, networks or mcp. Needs no running studio.',
    input: z.strictObject({
      section: z.enum(STUDIO_GUIDE_SECTIONS).describe('One chapter of the guide; omit it for the whole guide').optional(),
    }),
    output: z.looseObject({ guide: z.string(), sections: z.array(z.string()) }),
  },
  studio_status: {
    description:
      'Say which Video Maker studio this session is connected to (apiUrl, where it was found: desktop app, dev studio or environment), its version and whether its engine, binaries and producer are healthy. `outdated` lists the animations and scene kinds this MCP knows but the studio lacks (the app needs an update); when it is not null, do not use them. Call it first; if it fails, ask the user to open the Video Maker app.',
    input: z.strictObject({}),
    output: z.looseObject({ apiUrl: z.string(), source: z.string(), version: z.string(), status: z.string() }),
  },
  get_capabilities: {
    description:
      'List what the studio engine can do today: output formats, project modes and the rules of each (projectModeRules), montage presets and transitions, motion scene kinds, exits and title styles, bumper backgrounds and reveals, text overlay kinds and variants, the sound effects bank, voices, job kinds, asset roles, the social formats (social.formats) and Gemini: whether the key is set, the image and video models with their USD prices, the shot limits, the daily budget and what was spent today (gemini). Read it before writing a brief, a storyboard or a piece instead of assuming; for how the studio works as a whole, call describe_studio.',
    input: z.strictObject({}),
    output: AnyObject,
  },
  list_projects: {
    description: 'List the video projects of the studio (slug, mode, brand, title, folder and category where the video lives, layout flags and last publication).',
    input: z.strictObject({}),
    output: z.looseObject({ projects: z.array(z.unknown()) }),
  },
  create_project: {
    description:
      'Create a new video project. `slug` is kebab-case and unique; `mode` is footage (montage of recordings, default) motion (animated video made from a brief and storyboard) or 3d (real 3D video made with three.js: set, light, camera, objects and people; same brief and storyboard flow as motion); `brand` is a brand id from list_brands. `folder` and `category` say where the video lives in the studio and are required: call list_folders first and reuse an existing folder and category; a new one is created only when none fits (ask the user before inventing one). Fails when the slug exists.',
    input: z.strictObject({
      slug: ProjectSlugSchema,
      mode: ProjectModeSchema.optional(),
      brand: z.string().min(1).optional().describe('Brand id to apply to the project'),
      title: z.string().min(1).max(120).optional(),
      folder: PlacementReferenceSchema.describe('Folder (the business or product line, for example «IA Gestión») by id or name'),
      category: PlacementReferenceSchema.describe('Category inside the folder (the series, for example «Contable - Tutoriales» or «Reels») by id or name'),
    }),
    output: AnyObject,
  },
  list_folders: {
    description: 'List the folders of the studio with their categories (id and name), and where each video is placed. Read it before create_project or place_project to reuse the existing organization.',
    input: z.strictObject({}),
    output: AnyObject,
  },
  place_project: {
    description:
      'Move an existing video to a folder and category (by id or name; missing ones are created). Use it to file videos that were left without a folder. Pass `networks` with the social networks the video is meant for (for example a 9:16 reel for instagram and facebook): a video aimed at any network other than youtube then shows up as a card in the folder Redes tab and is filtered by network there and in Videos. Networks where the video is already in the social schedule count on their own.',
    input: z.strictObject({
      slug: ProjectSlugSchema,
      folder: PlacementReferenceSchema.describe('Folder by id or name'),
      category: PlacementReferenceSchema.describe('Category inside the folder by id or name'),
      networks: z
        .array(TargetNetworkSchema)
        .optional()
        .describe('Target social networks of the video; replaces the stored list. Omit to keep it as is'),
    }),
    output: AnyObject,
  },
  upload_asset: {
    description:
      'Upload a local file into a project as raw material: it lands in raw/<role>/<filename> and is cataloged. `role` is aroll (main footage or screen recording), broll, image, audio (music), voice (narration), logo or reference. Fails when that filename already exists in the project, unless `replace` is true: then the old file moves to work/replaced/ and leaves the catalog, so the next montage uses only the new one (a new take of the same recording).',
    input: z.strictObject({
      slug: ProjectSlugSchema,
      role: z.enum(EXTERNAL_ASSET_ROLES),
      filePath: LocalFilePathSchema,
      filename: FileNameSchema.describe('Name to store it under; defaults to the local file name'),
      replace: z.boolean().optional().describe('Replace a file with the same name: the old one is kept in work/replaced/ and removed from the catalog'),
    }),
    output: AnyObject,
  },
  list_brands: {
    description: 'List the brands the studio has (built-in and user-made).',
    input: z.strictObject({}),
    output: AnyObject,
  },
  get_brand: {
    description: 'Read one brand: its manifest (colors, fonts, tone, music) and the files it carries.',
    input: z.strictObject({ id: BrandIdSchema }),
    output: AnyObject,
  },
  create_brand: {
    description:
      'Create a user brand from a name (optionally with an id, or duplicating another brand with duplicateFrom). Then fill it in with update_brand and upload_brand_file.',
    input: z.strictObject({
      name: z.string().min(1),
      id: z.string().min(1).optional(),
      duplicateFrom: z.string().min(1).optional().describe('Id of an existing brand to start from'),
    }),
    output: AnyObject,
  },
  update_brand: {
    description:
      'Replace the manifest of a user brand. Send the whole manifest as read with get_brand (same `id`); files it references must already be uploaded with upload_brand_file. Built-in brands cannot be changed.',
    input: z.strictObject({ id: BrandIdSchema, manifest: z.record(z.string(), z.unknown()).describe('The complete brand manifest') }),
    output: AnyObject,
  },
  upload_brand_file: {
    description:
      'Upload a local file into a user brand: kind is logo, image, font, music or device. The studio validates the extension for the kind.',
    input: z.strictObject({
      id: BrandIdSchema,
      kind: z.enum(EXTERNAL_BRAND_FILE_KINDS),
      filePath: LocalFilePathSchema,
      name: FileNameSchema.describe('Name to store it under; defaults to the local file name'),
    }),
    output: AnyObject,
  },
  import_brand_music: {
    description:
      'Add a free-licensed track found with search_free_music to the music bank of a user brand, without downloading anything yourself: the studio downloads it (mp3, wav or m4a only), stores it in the brand and appends the track to the manifest with its credit and license. `slug` is the project whose search_free_music call returned `resultId` (valid for one hour); `bpm` and `mood` are yours to estimate. Afterwards the track id works in the brief `music` field.',
    input: z.strictObject({
      id: BrandIdSchema,
      slug: ProjectSlugSchema,
      resultId: z.string().min(1).describe('resultId from a search_free_music result (not a brand bank one)'),
      bpm: z.number().positive().describe('Tempo of the track in beats per minute'),
      mood: z.string().min(1).describe('A few words describing the track, used to match it to a video'),
      trackId: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/u).optional().describe('Id for the track in the brand bank; defaults to a slug of its title'),
      videoTypes: z.array(z.enum(['tutorial', 'product', 'vertical', 'institutional'])).min(1).optional().describe('Video types the track suits'),
    }),
    output: AnyObject,
  },
};
