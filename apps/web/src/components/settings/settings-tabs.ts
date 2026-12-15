import type { TranslationKey } from '../../i18n/messages-en';

export const SETTINGS_TABS = ['producer', 'voice', 'gemini', 'youtube', 'social', 'agents', 'appearance'] as const;

export type SettingsTab = (typeof SETTINGS_TABS)[number];

export const SETTINGS_TABS_ID_BASE = 'settings-tabs';

export const SETTINGS_TAB_LABEL: Readonly<Record<SettingsTab, TranslationKey>> = {
  producer: 'settings.tab.producer',
  voice: 'settings.tab.voice',
  gemini: 'settings.tab.gemini',
  youtube: 'settings.tab.youtube',
  social: 'settings.tab.social',
  agents: 'settings.tab.agents',
  appearance: 'settings.tab.appearance',
};
