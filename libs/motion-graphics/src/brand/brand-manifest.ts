import { z } from 'zod';

import { MotionStudioError } from '../errors/motion-studio-error';
import { formatIssuePath } from '../storyboard/parse-motion-storyboard';
import { LOGO_BUMPER_BACKGROUNDS, LOGO_BUMPER_REVEALS } from '@video-maker/timeline-core';

import { BrandTrackSchema } from './brand-music';

const Text = z.string().trim().min(1);
const HexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/u);
const IsoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u);
const SocialNetwork = z.enum(['instagram', 'facebook', 'linkedin', 'whatsapp', 'google-business', 'youtube']);
const Point = z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)]);

const BrandPaletteSchema = z.strictObject({
  background: HexColor,
  accent: HexColor,
  accent2: HexColor,
  text: HexColor,
  highlight: HexColor.describe('Highlight color for walkthrough boxes, clicks and accent words; defaults to accent2').optional(),
  cta: HexColor.describe('Background of the call-to-action button; defaults to the accent gradient').optional(),
  progress: HexColor.describe('Color of the progress bar; defaults to the accent gradient').optional(),
  danger: HexColor.describe('Color for errors and the bad side of comparisons').optional(),
});
export const BrandBumpersSchema = z.strictObject({
  backgrounds: z.array(z.enum(LOGO_BUMPER_BACKGROUNDS)).min(1).describe('Animated backgrounds the intro and outro rotate between').optional(),
  reveals: z.array(z.enum(LOGO_BUMPER_REVEALS)).min(1).describe('Logo reveals the intro and outro rotate between').optional(),
  outroCaption: Text.max(60).describe('Text typed under the outro logo; defaults to the brand url').optional(),
});
export const YOUTUBE_CHANNEL_REFERENCE = /^(UC[A-Za-z0-9_-]{22}|@[A-Za-z0-9._-]{3,30})$/u;
const BrandPublishSchema = z.strictObject({
  youtube: z
    .strictObject({
      channel: z
        .string()
        .trim()
        .regex(YOUTUBE_CHANNEL_REFERENCE)
        .describe('YouTube channel the brand videos publish to: the channel id (UC…) or the handle (@…)'),
      descriptionFooter: Text.max(1000).describe('Text appended once to every YouTube description of the brand (signature, landing links)').optional(),
      tags: z.array(Text.max(40)).max(10).describe('Tags added first to every YouTube draft of the brand').optional(),
    })
    .optional(),
});
const BrandTypographySchema = z.strictObject({ display: Text, body: Text, mono: Text.optional() });
export const BRAND_TOKEN_NAME = /^--mg-[a-z0-9-]+$/u;

const BrandManifestShape = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  name: Text,
  spokenName: Text.describe('How the voice must write the brand name to pronounce it right'),
  tagline: Text,
  taglineAccent: Text.optional(),
  url: Text.optional(),
  logo: Text,
  isotipo: Text.optional(),
  css: Text.optional(),
  palette: BrandPaletteSchema.optional(),
  tokens: z.record(z.string().regex(BRAND_TOKEN_NAME), Text).optional(),
  typography: BrandTypographySchema.optional(),
  producerModel: Text.describe('Model alias the studio producer uses for videos of this brand (for example opus); a model picked in the turn wins').optional(),
  fonts: z.array(z.strictObject({ family: Text, file: Text, weight: Text.optional(), unicodeRange: Text.optional() })).min(1),
  devices: z.record(
    z.string(),
    z.strictObject({
      name: Text,
      image: Text,
      kind: z.enum(['counter', 'box', 'screen']),
      screen: z.strictObject({ polygon: z.array(Point).length(4), skew: z.number().optional(), rotate: z.number().optional(), aspect: z.number().positive().optional() }).optional(),
      retired: z.boolean().optional(),
      plate: z.boolean().optional(),
      spokenName: Text.optional(),
    }),
  ),
  images: z.record(z.string(), z.union([Text, z.strictObject({ file: Text, caption: Text })])),
  music: z.array(BrandTrackSchema),
  bumpers: BrandBumpersSchema.optional(),
  musicFrom: z.string().regex(/^[a-z][a-z0-9-]*$/u).describe('Brand whose music bank this brand also uses; only a sub-brand of the same owner, never the bank of an unrelated company').optional(),
  voice: z.strictObject({ id: Text, lengthScale: z.number().min(0.7).max(1.4) }),
  publish: BrandPublishSchema.describe('Where the brand videos are published').optional(),
  social: z
    .strictObject({
      closingOffer: Text.max(80)
        .describe('Offer the social pieces may name only in the closing slide and at the end of the caption, never a price or a discount amount (for example "Primer mes gratis")')
        .optional(),
      closingContact: Text.max(120)
        .describe('How the audience reaches the brand, written as it goes in the closing slide and at the end of the caption (for example "WhatsApp 11 3802-5216 · displayads.com.ar")')
        .optional(),
      planLabel: Text.max(80).describe('Name of the brand in the sales plan (the "ml" value of its pieces, for example "IA Gestión · Webs")').optional(),
      slogan: Text.max(120).describe('Brand slogan for the social pieces').optional(),
      whatsapp: z.strictObject({ number: Text.max(40), link: Text.max(200) }).describe('WhatsApp number as written and its wa.me link').optional(),
      website: Text.max(200).describe('Website of the brand').optional(),
      publishFrom: IsoDay.describe('Day (YYYY-MM-DD) the brand starts publishing; earlier weeks do not count for the weekly targets').optional(),
      crossPost: z
        .array(z.strictObject({ from: SocialNetwork, to: SocialNetwork }))
        .describe('Every item planned on "from" is also planned on "to" at the same time (for example Instagram to Facebook)')
        .optional(),
      weeklyTargets: z
        .array(z.strictObject({ network: SocialNetwork, count: z.number().int().min(0).max(50), videos: z.number().int().min(0).max(50).optional(), formats: z.array(Text.max(40)).optional() }))
        .describe('Posts per week the brand aims for on each network')
        .optional(),
      rules: z
        .strictObject({
          never: z.array(Text.max(120)).describe('Words or phrases the pieces never use; a piece that says one gets a warning').optional(),
          noPromise: z.array(Text.max(160)).describe('Things the pieces never promise').optional(),
          notes: z.array(Text.max(300)).describe('Other rules of the brand for its pieces').optional(),
        })
        .optional(),
      reels: z
        .strictObject({
          maxSeconds: z.number().int().positive().max(600).optional(),
          structure: z.array(Text.max(80)).optional(),
          voice: Text.max(120).optional(),
          visuals: Text.max(200).optional(),
        })
        .describe('How the brand reels are made')
        .optional(),
      utm: z
        .strictObject({ medium: Text.max(60), campaign: Text.max(80).optional(), content: Text.max(80).optional() })
        .describe('UTM tags for the links of the brand pieces')
        .optional(),
    })
    .describe('Rules for the social pieces of the brand')
    .optional(),
});

export const BrandManifestSchema = BrandManifestShape.superRefine((brand, ctx) => {
  if (brand.css === undefined && brand.palette === undefined) {
    ctx.addIssue({ code: 'custom', path: ['palette'], message: 'a brand needs "css" or "palette"' });
  }
  const families = new Set(brand.fonts.map((font) => font.family));
  for (const [role, family] of Object.entries(brand.typography ?? {}) as Array<[string, string | undefined]>) {
    if (family !== undefined && !families.has(family)) ctx.addIssue({ code: 'custom', path: ['typography', role], message: `font family "${family}" is not in "fonts"` });
  }
});

export type BrandManifest = z.infer<typeof BrandManifestSchema>;
export const brandIsotipo = (brand: BrandManifest): string => brand.isotipo ?? brand.logo;
export const brandCssFile = (brand: BrandManifest): string => brand.css ?? 'brand.css';

export function parseBrandManifest(raw: unknown): BrandManifest {
  const result = BrandManifestSchema.safeParse(raw);
  if (result.success) return result.data;
  const lines = result.error.issues.slice(0, 6).map((issue) => `${formatIssuePath(issue.path) || 'brand'}: ${issue.message}`);
  throw new MotionStudioError('BRAND_INVALID', `brand.json is invalid:\n  ${lines.join('\n  ')}`);
}

export function brandImageFile(brand: BrandManifest, key: string): string | undefined {
  const image = brand.images[key];
  return typeof image === 'string' ? image : image?.file;
}

export function brandImageCaption(brand: BrandManifest, key: string): string | undefined {
  const image = brand.images[key];
  return typeof image === 'string' ? undefined : image?.caption;
}

export function activeDeviceIds(brand: BrandManifest): string[] {
  return Object.entries(brand.devices)
    .filter(([, device]) => device.retired !== true)
    .map(([id]) => id);
}
