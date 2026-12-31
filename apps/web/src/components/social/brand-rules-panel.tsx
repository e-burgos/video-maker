import { useState } from 'react';
import type { ReactNode } from 'react';

import { hasLongRules } from '../../api/brand-rules-view';
import type { BrandSocial } from '../../api/brand-types';
import { useT } from '../../i18n/language-context';
import { LINK_CLASS, PANEL_CLASS, PANEL_HEADING_CLASS, SECONDARY_BUTTON_SMALL_CLASS } from '../ui/cl-controls';
import { NETWORK_LABEL_KEY } from './network-label';

function RuleGroup({ label, testId, children }: { label: string; testId: string; children: ReactNode }) {
  return (
    <div data-testid={testId} className="flex min-w-0 flex-col gap-1">
      <h4 className="m-0 text-xs font-semibold uppercase tracking-wide text-[var(--cl-ink-3)]">{label}</h4>
      {children}
    </div>
  );
}

function RuleList({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 text-sm text-[var(--cl-ink)]">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Summary({ social }: { social: BrandSocial }) {
  const t = useT();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {social.slogan !== undefined && (
        <RuleGroup label={t('brandRules.slogan')} testId="brand-rules-slogan">
          <p className="m-0 text-sm text-[var(--cl-ink)]">{social.slogan}</p>
        </RuleGroup>
      )}
      {social.whatsapp !== undefined && (
        <RuleGroup label={t('brandRules.whatsapp')} testId="brand-rules-whatsapp">
          <a href={social.whatsapp.link} target="_blank" rel="noreferrer" className={`${LINK_CLASS} text-sm`}>
            {social.whatsapp.number}
          </a>
        </RuleGroup>
      )}
      {social.website !== undefined && (
        <RuleGroup label={t('brandRules.website')} testId="brand-rules-website">
          <p className="m-0 text-sm text-[var(--cl-ink)]">{social.website}</p>
        </RuleGroup>
      )}
      {social.weeklyTargets.length > 0 && (
        <RuleGroup label={t('brandRules.weekly')} testId="brand-rules-weekly">
          <RuleList items={social.weeklyTargets.map((target) => t('brandRules.weekly.item', { network: t(NETWORK_LABEL_KEY[target.network]), count: target.count }))} />
        </RuleGroup>
      )}
    </div>
  );
}

function ReelRules({ reels }: { reels: BrandSocial['reels'] }) {
  const t = useT();
  const lines = [
    ...(reels.maxSeconds === undefined ? [] : [t('brandRules.reels.maxSeconds', { seconds: reels.maxSeconds })]),
    ...(reels.voice === undefined ? [] : [`${t('brandRules.reels.voice')}: ${reels.voice}`]),
    ...(reels.visuals === undefined ? [] : [`${t('brandRules.reels.visuals')}: ${reels.visuals}`]),
  ];

  if (lines.length === 0 && reels.structure.length === 0) {
    return null;
  }
  return (
    <RuleGroup label={t('brandRules.reels')} testId="brand-rules-reels">
      <RuleList items={lines} />
      {reels.structure.length > 0 && (
        <>
          <p className="m-0 text-xs text-[var(--cl-ink-3)]">{t('brandRules.reels.structure')}</p>
          <RuleList items={reels.structure} />
        </>
      )}
    </RuleGroup>
  );
}

function Details({ social }: { social: BrandSocial }) {
  const t = useT();
  const { never, noPromise, notes } = social.rules;
  const crossPost = social.crossPost.map((link) => t('brandRules.crossPost.item', { from: t(NETWORK_LABEL_KEY[link.from]), to: t(NETWORK_LABEL_KEY[link.to]) }));

  return (
    <div data-testid="brand-rules-details" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {crossPost.length > 0 && (
        <RuleGroup label={t('brandRules.crossPost')} testId="brand-rules-cross-post">
          <RuleList items={crossPost} />
        </RuleGroup>
      )}
      {never.length > 0 && (
        <RuleGroup label={t('brandRules.never')} testId="brand-rules-never">
          <RuleList items={never} />
        </RuleGroup>
      )}
      {noPromise.length > 0 && (
        <RuleGroup label={t('brandRules.noPromise')} testId="brand-rules-no-promise">
          <RuleList items={noPromise} />
        </RuleGroup>
      )}
      {notes.length > 0 && (
        <RuleGroup label={t('brandRules.notes')} testId="brand-rules-notes">
          <RuleList items={notes} />
        </RuleGroup>
      )}
      <ReelRules reels={social.reels} />
    </div>
  );
}

export function BrandRulesPanel({ social }: { social: BrandSocial }) {
  const t = useT();
  const long = hasLongRules(social);
  const [expanded, setExpanded] = useState(!long);

  return (
    <section data-testid="brand-rules-panel" data-expanded={expanded} className={PANEL_CLASS}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={PANEL_HEADING_CLASS}>{t('brandRules.title')}</h3>
        {long && (
          <button type="button" data-testid="brand-rules-toggle" aria-expanded={expanded} onClick={() => setExpanded((current) => !current)} className={SECONDARY_BUTTON_SMALL_CLASS}>
            {expanded ? t('brandRules.collapse') : t('brandRules.expand')}
          </button>
        )}
      </div>
      <Summary social={social} />
      {expanded && <Details social={social} />}
    </section>
  );
}
