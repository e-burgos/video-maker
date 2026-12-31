import { SegmentedControl } from '@e-burgos/tucu-ui';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

import { useRenderApi } from '../api/render-api-context';
import type { VideoOrganization } from '../api/render-api-types';
import { ErrorNotice } from '../components/error-notice';
import { FIELD_LABEL_CLASS } from '../components/ui/cl-controls';
import { SearchSelect } from '../components/ui/search-select';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useT } from '../i18n/language-context';
import type { TranslationKey } from '../i18n/messages-en';
import { PublishQueuePage } from './publish-queue-page';
import { SocialPlannerPage } from './social-planner-page';

const AGENDA_TABS = ['calendar', 'youtube'] as const;

type AgendaTab = (typeof AGENDA_TABS)[number];

const ALL_PROJECTS = '__all__';

function toAgendaTab(value: string | null): AgendaTab {
  return AGENDA_TABS.find((tab) => tab === value) ?? 'calendar';
}

function ProjectFilter({
  organization,
  value,
  onChange,
}: {
  organization: VideoOrganization;
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useT();
  return (
    <div className="flex items-center gap-2">
      <span className={FIELD_LABEL_CLASS}>{t('agenda.project')}</span>
      <div className="w-64">
        <SearchSelect
          testId="agenda-project-searcher"
          ariaLabel={t('agenda.project')}
          options={[
            { value: ALL_PROJECTS, name: t('agenda.allProjects') },
            ...organization.folders.map((folder) => ({
              value: folder.id,
              name: folder.name,
              description: (folder.brands ?? []).join(' · '),
            })),
          ]}
          value={value}
          onChange={onChange}
          placeholder={t('agenda.allProjects')}
          noMatchesMessage={t('search.noMatches')}
        />
      </div>
    </div>
  );
}

export function AgendaPage() {
  const client = useRenderApi();
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toAgendaTab(searchParams.get('tab'));
  const projectId = searchParams.get('project') ?? ALL_PROJECTS;
  const loadOrganization = useCallback(() => client.getOrganization(), [client]);
  const organization = useAsyncResource<VideoOrganization>(loadOrganization, 'agenda-organization');

  const update = (next: { tab?: AgendaTab; project?: string }) => {
    const nextTab = next.tab ?? tab;
    const nextProject = next.project ?? projectId;
    setSearchParams(
      {
        ...(nextTab === 'calendar' ? {} : { tab: nextTab }),
        ...(nextProject === ALL_PROJECTS ? {} : { project: nextProject }),
      },
      { replace: true },
    );
  };

  const project = organization.data?.folders.find((folder) => folder.id === projectId) ?? null;
  const brandIds = useMemo(() => (project === null ? undefined : (project.brands ?? [])), [project]);

  return (
    <section data-testid="agenda-page" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="glass-thin max-w-full self-start rounded-[12px] p-[3px]">
          <SegmentedControl
            size="sm"
            semantics="tabs"
            idBase="agenda-tabs"
            aria-label={t('nav.agenda')}
            options={AGENDA_TABS.map((value) => ({
              value,
              label: t(`agenda.tab.${value}` as TranslationKey),
              'data-testid': `agenda-tab-${value}`,
            }))}
            value={tab}
            onChange={(next) => update({ tab: toAgendaTab(next) })}
          />
        </div>
        {tab === 'calendar' && organization.data !== null && (
          <ProjectFilter organization={organization.data} value={projectId} onChange={(value) => update({ project: value })} />
        )}
      </div>

      {organization.error !== null && <ErrorNotice error={organization.error} onRetry={organization.reload} />}

      {tab === 'calendar' && organization.data !== null && (
        <SocialPlannerPage key={projectId} brandIds={brandIds} folders={organization.data.folders} folderId={project?.id ?? null} />
      )}
      {tab === 'youtube' && <PublishQueuePage />}
    </section>
  );
}
