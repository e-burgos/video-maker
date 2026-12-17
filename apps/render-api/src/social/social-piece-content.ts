import { z } from 'zod';

import { PipelineStageError } from '../errors/pipeline-stage-error';
import type { SocialFormat } from './social-formats';

const Text = z.string().trim().min(1);

export const SOCIAL_SLIDE_LAYOUTS = ['cover', 'statement', 'list', 'cta'] as const;

export const SOCIAL_SLIDE_THEMES = ['dark', 'light'] as const;

export const TemplateSlideSchema = z.strictObject({
  kind: z.literal('template'),
  layout: z.enum(SOCIAL_SLIDE_LAYOUTS),
  theme: z.enum(SOCIAL_SLIDE_THEMES).default('dark'),
  eyebrow: Text.max(60).nullable().default(null),
  title: Text.max(140),
  body: Text.max(420).nullable().default(null),
  items: z.array(Text.max(110)).max(6).default([]),
  footer: Text.max(80).nullable().default(null),
});

export const HtmlSlideSchema = z.strictObject({
  kind: z.literal('html'),
  html: Text.max(40_000),
  css: z.string().max(20_000).default(''),
});

export const SOCIAL_IMAGE_FITS = ['cover', 'contain'] as const;

export const ImageSlideSchema = z.strictObject({
  kind: z.literal('image'),
  source: z.string().regex(/^[a-z0-9-]+\.(png|jpe?g|webp)$/u, 'the source returned by the image upload'),
  fit: z.enum(SOCIAL_IMAGE_FITS).default('cover'),
  eyebrow: Text.max(60).nullable().default(null),
  title: Text.max(140).nullable().default(null),
  body: Text.max(300).nullable().default(null),
});

export const SocialSlideSchema = z.discriminatedUnion('kind', [TemplateSlideSchema, HtmlSlideSchema, ImageSlideSchema]);

export const SocialPieceContentSchema = z.strictObject({
  slides: z.array(SocialSlideSchema).min(1),
  caption: z.string().max(5000).default(''),
  hashtags: z.array(z.string().trim().regex(/^#?[\p{L}\p{N}_]+$/u)).default([]),
  firstComment: z.string().max(1250).nullable().default(null),
  altText: z.string().max(1000).nullable().default(null),
  documentTitle: z.string().max(100).nullable().default(null),
});

export type TemplateSlide = z.infer<typeof TemplateSlideSchema>;
export type HtmlSlide = z.infer<typeof HtmlSlideSchema>;
export type ImageSlide = z.infer<typeof ImageSlideSchema>;
export type SocialSlide = z.infer<typeof SocialSlideSchema>;
export type SocialPieceContent = z.infer<typeof SocialPieceContentSchema>;

const PRICE_PATTERN = /(\$\s?\d)|(\b\d[\d.,]*\s?(usd|ars|pesos|d[oó]lares)\b)|(\bu\$s\b)/iu;

function describeIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join('.') || 'content'}: ${issue.message}`).join('; ');
}

export function parseSocialPieceContent(raw: unknown): SocialPieceContent {
  const parsed = SocialPieceContentSchema.safeParse(raw);
  if (!parsed.success) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_INVALID', stage: null, hint: describeIssues(parsed.error) });
  }
  return { ...parsed.data, hashtags: parsed.data.hashtags.map(normalizedHashtag) };
}

function normalizedHashtag(tag: string): string {
  return tag.startsWith('#') ? tag : `#${tag}`;
}

export function formatProblems(content: SocialPieceContent, format: SocialFormat): readonly string[] {
  const problems: string[] = [];
  if (content.slides.length < format.minSlides || content.slides.length > format.maxSlides) {
    problems.push(`${format.id} takes between ${format.minSlides} and ${format.maxSlides} slides; got ${content.slides.length}`);
  }
  if (content.caption.length > format.captionMaxChars) {
    problems.push(`${format.id} caption takes at most ${format.captionMaxChars} characters; got ${content.caption.length}`);
  }
  if (content.hashtags.length > format.maxHashtags) {
    problems.push(`${format.id} takes at most ${format.maxHashtags} hashtags; got ${content.hashtags.length}`);
  }
  if (format.network !== 'linkedin' && content.firstComment !== null) {
    problems.push('firstComment is only used on LinkedIn');
  }
  return problems;
}

export function assertFitsFormat(content: SocialPieceContent, format: SocialFormat): void {
  const problems = formatProblems(content, format);
  if (problems.length > 0) {
    throw new PipelineStageError({ code: 'SOCIAL_PIECE_INVALID', stage: null, resource: format.id, hint: problems.join('; ') });
  }
}

function slideTexts(slide: SocialSlide): readonly string[] {
  if (slide.kind === 'html') {
    return [slide.html.replace(/<[^>]*>/gu, ' ')];
  }
  if (slide.kind === 'image') {
    return [slide.eyebrow ?? '', slide.title ?? '', slide.body ?? ''];
  }
  return [slide.eyebrow ?? '', slide.title, slide.body ?? '', ...slide.items, slide.footer ?? ''];
}

function pieceTexts(content: SocialPieceContent): readonly string[] {
  return [...content.slides.flatMap(slideTexts), content.caption, content.firstComment ?? ''];
}

export function contentWarnings(content: SocialPieceContent): readonly string[] {
  return pieceTexts(content).some((text) => PRICE_PATTERN.test(text)) ? ['The piece mentions a price; the brands publish without prices.'] : [];
}

export function foldedText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function escapedForPattern(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&');
}

function containsPhrase(folded: string, phrase: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapedForPattern(foldedText(phrase.trim()))}(?![\\p{L}\\p{N}])`, 'u').test(folded);
}

export function neverPhraseWarnings(content: SocialPieceContent, never: readonly string[]): readonly string[] {
  const folded = foldedText(pieceTexts(content).join('\n'));
  return never.filter((phrase) => containsPhrase(folded, phrase)).map((phrase) => `Dice "${phrase}", que la marca no usa`);
}

export function composeCaption(content: SocialPieceContent): string {
  const hashtags = content.hashtags.join(' ');
  return [content.caption.trim(), hashtags].filter((part) => part !== '').join('\n\n');
}
