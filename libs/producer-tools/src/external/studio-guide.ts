import { STUDIO_GUIDE } from './studio-guide.generated';

export const STUDIO_GUIDE_SECTIONS = ['overview', 'models', 'videos', 'pieces', 'networks', 'mcp'] as const;

export type StudioGuideSection = (typeof STUDIO_GUIDE_SECTIONS)[number];

export const STUDIO_GUIDE_URI = 'video-maker://studio-guide';

const CHAPTER_HEADING = /^## /mu;

function splitGuide(guide: string): { readonly intro: string; readonly chapters: readonly string[] } {
  const [intro = '', ...rest] = guide.split(CHAPTER_HEADING);
  return { intro: intro.trim(), chapters: rest.map((chapter) => `## ${chapter.trim()}`) };
}

export function studioGuide(section?: StudioGuideSection, guide: string = STUDIO_GUIDE): string {
  if (section === undefined) return guide;
  const { intro, chapters } = splitGuide(guide);
  const chapter = chapters[STUDIO_GUIDE_SECTIONS.indexOf(section)] ?? '';
  return `${intro}\n\n${chapter}\n`;
}
