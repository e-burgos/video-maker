import type { TranslationKey } from '../../i18n/messages-en';

export type SidebarIcon = 'Film' | 'Clapperboard' | 'LayoutTemplate' | 'Palette' | 'Send' | 'Share2' | 'CalendarDays' | 'Settings' | 'BookOpen' | 'Info';

export type SidebarItem = {
  to: string;
  testId: string;
  labelKey: TranslationKey;
  icon: SidebarIcon;
  end?: boolean;
  activePrefix?: string;
};

export type SidebarSection = {
  id: string;
  labelKey: TranslationKey;
  items: readonly SidebarItem[];
};

export const SIDEBAR_SECTIONS: readonly SidebarSection[] = [
  {
    id: 'produce',
    labelKey: 'nav.section.produce',
    items: [
      { to: '/', testId: 'videos-nav', labelKey: 'nav.videos', icon: 'Film', end: true },
      { to: '/producer', testId: 'producer-nav', labelKey: 'nav.producer', icon: 'Clapperboard', activePrefix: '/projects/' },
      { to: '/pieces', testId: 'piece-producer-nav', labelKey: 'nav.pieceProducer', icon: 'LayoutTemplate' },
      { to: '/brands', testId: 'brands-nav', labelKey: 'nav.brands', icon: 'Palette' },
    ],
  },
  {
    id: 'output',
    labelKey: 'nav.section.output',
    items: [
      { to: '/agenda', testId: 'agenda-nav', labelKey: 'nav.agenda', icon: 'CalendarDays' },
    ],
  },
  {
    id: 'system',
    labelKey: 'nav.section.system',
    items: [
      { to: '/settings', testId: 'settings-nav', labelKey: 'nav.settings', icon: 'Settings' },
      { to: '/learn', testId: 'guide-nav', labelKey: 'nav.learn', icon: 'BookOpen' },
      { to: '/about', testId: 'about-nav', labelKey: 'nav.about', icon: 'Info' },
    ],
  },
];

export type VideoStep = {
  path: string;
  labelKey: TranslationKey;
  titleKey: TranslationKey;
  end?: boolean;
  motionOnly?: boolean;
};

export const VIDEO_STEPS: readonly VideoStep[] = [
  { path: '', labelKey: 'nav.productor', titleKey: 'toolbar.title.producer', end: true },
  { path: '/motion', labelKey: 'nav.motion', titleKey: 'toolbar.title.motion', motionOnly: true },
  { path: '/library', labelKey: 'nav.library', titleKey: 'toolbar.title.library' },
  { path: '/storyboard', labelKey: 'nav.storyboard', titleKey: 'toolbar.title.storyboard' },
  { path: '/voice', labelKey: 'nav.voice', titleKey: 'toolbar.title.voice' },
  { path: '/preview', labelKey: 'nav.preview', titleKey: 'toolbar.title.preview' },
];

export type StepStatus = 'pending' | 'ok' | 'warn';

export function stepsForMode(isMotion: boolean): readonly VideoStep[] {
  return VIDEO_STEPS.filter((step) => isMotion || step.motionOnly !== true);
}

export function videoStepPath(slug: string, step: VideoStep): string {
  return `/projects/${encodeURIComponent(slug)}${step.path}`;
}

export function projectSlugFromPathname(pathname: string): string | null {
  const match = /^\/projects\/([^/]+)(?:\/|$)/.exec(pathname);
  return match === null ? null : decodeURIComponent(match[1] as string);
}

export type ToolbarHeading = { titleKey: TranslationKey; subtitleKey: TranslationKey | null };

const TOP_LEVEL_HEADINGS: readonly { prefix: string; heading: ToolbarHeading }[] = [
  { prefix: '/pieces', heading: { titleKey: 'nav.pieceProducer', subtitleKey: 'toolbar.subtitle.pieceProducer' } },
  { prefix: '/producer', heading: { titleKey: 'toolbar.title.producer', subtitleKey: 'toolbar.subtitle.producerPicker' } },
  { prefix: '/agenda', heading: { titleKey: 'nav.agenda', subtitleKey: 'toolbar.subtitle.agenda' } },
  { prefix: '/brands', heading: { titleKey: 'toolbar.title.brands', subtitleKey: 'toolbar.subtitle.brands' } },
  { prefix: '/publish-queue', heading: { titleKey: 'toolbar.title.publishQueue', subtitleKey: 'toolbar.subtitle.publishQueue' } },
  { prefix: '/social/planner', heading: { titleKey: 'toolbar.title.socialPlanner', subtitleKey: 'toolbar.subtitle.socialPlanner' } },
  { prefix: '/social', heading: { titleKey: 'toolbar.title.social', subtitleKey: 'toolbar.subtitle.social' } },
  { prefix: '/settings', heading: { titleKey: 'toolbar.title.settings', subtitleKey: 'toolbar.subtitle.settings' } },
  { prefix: '/learn', heading: { titleKey: 'toolbar.title.learn', subtitleKey: 'toolbar.subtitle.learn' } },
  { prefix: '/about', heading: { titleKey: 'toolbar.title.about', subtitleKey: 'toolbar.subtitle.about' } },
  { prefix: '/guide', heading: { titleKey: 'toolbar.title.learn', subtitleKey: 'toolbar.subtitle.learn' } },
];

const VIDEOS_HEADING: ToolbarHeading = { titleKey: 'toolbar.title.videos', subtitleKey: 'toolbar.subtitle.videos' };

function activeVideoStep(pathname: string): VideoStep {
  const rest = pathname.replace(/^\/projects\/[^/]+/, '').replace(/\/$/, '');
  return VIDEO_STEPS.find((step) => step.path === rest) ?? (VIDEO_STEPS[0] as VideoStep);
}

export function toolbarHeadingFor(pathname: string): ToolbarHeading {
  const slug = projectSlugFromPathname(pathname);
  if (slug !== null) {
    return { titleKey: activeVideoStep(pathname).titleKey, subtitleKey: null };
  }
  const topLevel = TOP_LEVEL_HEADINGS.find(({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return topLevel?.heading ?? VIDEOS_HEADING;
}
