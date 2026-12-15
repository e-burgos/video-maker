import { z } from 'zod';

export const SOCIAL_TOOL_NAMES = [
  'list_social_formats',
  'list_social_connections',
  'create_social_connection',
  'link_brand_social',
  'list_social_pieces',
  'generate_piece_photo',
  'create_social_piece',
  'patch_social_piece',
  'render_social_piece',
  'approve_social_piece',
  'schedule_social_item',
  'list_social_schedule',
  'update_social_schedule_item',
  'get_social_handoff',
  'confirm_social_scheduled',
] as const;

export type SocialToolName = (typeof SOCIAL_TOOL_NAMES)[number];

export interface SocialToolDefinition {
  readonly description: string;
  readonly input: z.ZodObject;
  readonly output: z.ZodTypeAny | undefined;
}

const SocialNetworkSchema = z.enum(['instagram', 'facebook', 'linkedin', 'whatsapp', 'google-business', 'youtube']);
const IdSchema = z.string().trim().min(1);
const BrandIdSchema = IdSchema.describe('Brand id from list_brands (one brand per project or product line)');
const IsoDateSchema = z.string().min(1).describe('ISO 8601 date-time with offset, for example 2027-01-05T19:00:00-03:00');
const AnyObject = z.looseObject({});

const TemplateSlideSchema = z.strictObject({
  kind: z.literal('template'),
  layout: z.enum(['cover', 'statement', 'list', 'cta']).describe('cover: hook slide; statement: one idea with body; list: up to 6 numbered items; cta: closing call to action'),
  theme: z.enum(['dark', 'light']).optional().describe('dark (brand background, default) or light'),
  eyebrow: z.string().max(60).nullable().optional().describe('Short label above the title'),
  title: z.string().min(1).max(140).describe('Main text; wrap words in *asterisks* to paint them with the accent color'),
  body: z.string().max(420).nullable().optional(),
  items: z.array(z.string().max(110)).max(6).optional(),
  footer: z.string().max(80).nullable().optional().describe('Call-to-action button text, for example the site or "Escribinos por WhatsApp"'),
});

const HtmlSlideSchema = z.strictObject({
  kind: z.literal('html'),
  html: z.string().min(1).describe('Free HTML for the slide body; CSS variables --bg --fg --accent --accent2 --highlight and the brand fonts are available; the brand logo footer is added'),
  css: z.string().optional(),
});

const ImageSlideSchema = z.strictObject({
  kind: z.literal('image'),
  path: z.string().min(1).describe('Absolute path of a finished design (PNG, JPG or WebP) on this machine, ideally at the format size; it is uploaded and shown full bleed, without the brand footer'),
  fit: z.enum(['cover', 'contain']).optional().describe('cover (default) fills the frame cropping the excess; contain shows it whole'),
  eyebrow: z.string().nullable().optional().describe('Short label over the photo, like "Paso 3"'),
  title: z.string().nullable().optional().describe('Headline set over the photo with the brand font, a dark gradient, the logo and the slide counter; put the hook here instead of drawing it inside the photo'),
  body: z.string().nullable().optional().describe('One short line under the title'),
});

const SlideSchema = z.union([TemplateSlideSchema, HtmlSlideSchema, ImageSlideSchema]);

const ContentSchema = z.strictObject({
  slides: z.array(SlideSchema).min(1),
  caption: z.string().optional().describe('Post text, hook in the first line, without hashtags'),
  hashtags: z.array(z.string()).optional(),
  firstComment: z.string().nullable().optional().describe('LinkedIn only: the first comment, where the link goes'),
  altText: z.string().nullable().optional(),
  documentTitle: z.string().nullable().optional().describe('LinkedIn document title'),
});

export const SOCIAL_TOOLS: Readonly<Record<SocialToolName, SocialToolDefinition>> = {
  list_social_formats: {
    description:
      'List the social formats the studio renders (Instagram feed, carousel and story; Facebook feed, multi-photo and story; LinkedIn image and PDF document) with size, slide count, caption and hashtag limits and guidance. Read it before create_social_piece.',
    input: z.strictObject({}),
    output: AnyObject,
  },
  list_social_connections: {
    description:
      'List the social accounts (connections) and the brands that share each one. One connection serves several brands: the four IA Gestión lines publish on the same Instagram, Facebook and LinkedIn.',
    input: z.strictObject({}),
    output: AnyObject,
  },
  create_social_connection: {
    description:
      'Register a social account. Instagram and Facebook use method business-suite (account.businessId and account.assetId of the Meta Business Suite portfolio); LinkedIn uses linkedin-page (account.pageUrl, the admin page) or linkedin-profile (account.profileUrl). No password or token is ever stored: publishing happens in the user Chrome session.',
    input: z.strictObject({
      network: SocialNetworkSchema,
      label: z.string().min(1).max(80),
      handle: z.string().min(1).max(120).nullable().optional(),
      method: z.enum(['business-suite', 'linkedin-page', 'linkedin-profile', 'whatsapp-business', 'google-business-profile', 'youtube-channel']),
      account: z.record(z.string(), z.string()).optional(),
    }),
    output: AnyObject,
  },
  link_brand_social: {
    description: 'Say which connection a brand publishes with on a network (connectionId null unlinks). Several brands can link the same connection.',
    input: z.strictObject({ brand: BrandIdSchema, network: SocialNetworkSchema, connectionId: IdSchema.nullable() }),
    output: AnyObject,
  },
  list_social_pieces: {
    description: 'List the social pieces, optionally of one brand, with status (draft, in-review, approved), format, rendered files and warnings.',
    input: z.strictObject({ brand: BrandIdSchema.optional() }),
    output: AnyObject,
  },
  generate_piece_photo: {
    description:
      'Generate ONE realistic photo for a piece with the owner Gemini API key and return its absolute path, to use as an image slide. It spends real money: call it ONLY after telling the user how many photos and their price and after their yes, copying their last message whole in `userConfirmation`. The photo carries no text; the slide fields set the words over it.',
    input: z.strictObject({
      folderId: IdSchema.describe('The project id given in your instructions'),
      prompt: z.string().min(1).max(4000).describe('What the photo shows: scene, people, light, brand colors in props; never text or logos'),
      aspectRatio: z.enum(['1:1', '4:5', '3:4', '9:16', '16:9', '4:3', '3:2', '2:3', '21:9', '5:4', '4:1', '1:4']).describe('The aspect ratio of the piece format'),
      size: z.enum(['1K', '2K', '4K']).optional().describe('1K (default) is enough for social pieces'),
      approvedUsd: z.number().positive().describe('Price of this photo the user approved'),
      userConfirmation: z.string().min(1).max(500),
    }),
    output: AnyObject,
  },
  create_social_piece: {
    description:
      'Create a social piece (draft) for a brand in one format with its slides and post text. Every slide must carry a visual idea and the brands publish without prices. A design already made elsewhere goes in as an image slide with its local path. Then call render_social_piece and show the images to the user.',
    input: z.strictObject({ brand: BrandIdSchema, format: IdSchema.describe('Format id from list_social_formats'), title: z.string().min(1).max(120), content: ContentSchema }),
    output: AnyObject,
  },
  patch_social_piece: {
    description:
      'Change part of a piece without resending it: caption, hashtags, firstComment, altText, documentTitle, title, `slideChanges` [{index (1-based), changes}], `insertSlides` [{at (1-based), slide}], `removeSlides` [index], or `slides` to replace them all. Any change drops the approval and the render.',
    input: z.strictObject({
      pieceId: IdSchema,
      title: z.string().min(1).max(120).optional(),
      caption: z.string().optional(),
      hashtags: z.array(z.string()).optional(),
      firstComment: z.string().nullable().optional(),
      altText: z.string().nullable().optional(),
      documentTitle: z.string().nullable().optional(),
      slides: z.array(SlideSchema).optional(),
      slideChanges: z.array(z.strictObject({ index: z.number().int().min(1), changes: z.record(z.string(), z.unknown()) })).optional(),
      insertSlides: z.array(z.strictObject({ at: z.number().int().min(1), slide: SlideSchema })).optional(),
      removeSlides: z.array(z.number().int().min(1)).optional(),
    }),
    output: AnyObject,
  },
  render_social_piece: {
    description:
      'Render the piece to its final files (one JPG per slide, or a PDF plus page previews for a LinkedIn document) and return the images so you can check them: text inside the frame, contrast, logo, no prices. A slide whose text does not fit fails with SOCIAL_PIECE_INVALID: shorten it. Show the result to the user before asking for approval.',
    input: z.strictObject({ pieceId: IdSchema }),
    output: undefined,
  },
  approve_social_piece: {
    description:
      'Approve the rendered piece. Call it ONLY after the user said yes to this exact version in the chat, and quote that message in `userConfirmation`. Fails when the render is older than the content.',
    input: z.strictObject({ pieceId: IdSchema, userConfirmation: z.string().min(1).max(500) }),
    output: AnyObject,
  },
  schedule_social_item: {
    description:
      'Put a piece (or a rendered video, with video {slug, file, network}) in the brand planner at a date and time. The connection is the one linked to the brand for that network unless connectionId says otherwise. This only plans it in the studio: nothing is published.',
    input: z.strictObject({
      pieceId: IdSchema.optional(),
      video: z.strictObject({ slug: IdSchema, file: IdSchema.describe('Project-relative file, for example out/reel.mp4'), network: SocialNetworkSchema }).optional(),
      brand: BrandIdSchema.optional().describe('Required for a video'),
      scheduledAt: IsoDateSchema,
      connectionId: IdSchema.optional(),
      notes: z.string().max(500).nullable().optional(),
    }),
    output: AnyObject,
  },
  list_social_schedule: {
    description:
      'Read the planner: social items of a brand (or all) between two dates, plus that brand YouTube publications for context. Each social item says `ready` (approved and rendered) and `outOfSync` (changed after it was scheduled in the network).',
    input: z.strictObject({ brand: BrandIdSchema.optional(), from: IsoDateSchema.optional(), to: IsoDateSchema.optional() }),
    output: AnyObject,
  },
  update_social_schedule_item: {
    description:
      'Move an item (scheduledAt), change its notes, or set its status: cancelled, planned (to hand it off again) or published (with externalUrl once it is live).',
    input: z.strictObject({
      itemId: IdSchema,
      scheduledAt: IsoDateSchema.optional(),
      notes: z.string().max(500).nullable().optional(),
      status: z.enum(['cancelled', 'planned', 'published']).optional(),
      externalUrl: z.string().url().nullable().optional(),
    }),
    output: AnyObject,
  },
  get_social_handoff: {
    description:
      'Everything needed to schedule one approved item in the network from Chrome: where to open (Business Suite planner or the LinkedIn page), local date and time (Buenos Aires), post type, caption with hashtags, first comment, alt text and the absolute paths of the files to upload. Follow the video-maker-social skill recipe; never press "Publish now".',
    input: z.strictObject({ itemId: IdSchema }),
    output: AnyObject,
  },
  confirm_social_scheduled: {
    description:
      'Record that the item is now scheduled in the network (after you saw it in the Business Suite planner or in LinkedIn scheduled posts). The studio remembers the version and time it scheduled and flags the item when either changes.',
    input: z.strictObject({ itemId: IdSchema, externalUrl: z.string().url().nullable().optional() }),
    output: AnyObject,
  },
};
