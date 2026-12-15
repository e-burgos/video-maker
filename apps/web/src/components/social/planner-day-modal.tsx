import { SegmentedControl } from '@e-burgos/tucu-ui';
import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import type { VideoFolder } from '../../api/render-api-types';
import { useRenderApi } from '../../api/render-api-context';
import type {
  NewSocialScheduleItem,
  PublishableVideo,
  SocialConnection,
  SocialNetwork,
  SocialPiece,
  VideoPlacementOption,
} from '../../api/social-types';
import { formatDayHeader, fromLocalInputValue } from '../../api/social-view';
import { useApiAction } from '../../hooks/use-api-action';
import { useAsyncResource } from '../../hooks/use-async-resource';
import { useLanguage, useT } from '../../i18n/language-context';
import type { TranslationKey } from '../../i18n/messages-en';
import { ErrorNotice } from '../error-notice';
import { Modal } from '../modal';
import {
  HINT_TEXT_CLASS,
  LINK_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXTAREA_CLASS,
} from '../ui/cl-controls';
import { Select } from '../ui/select';

export type PlannerDayModalProps = {
  day: string;
  folders: readonly VideoFolder[];
  initialFolderId: string | null;
  onClose: () => void;
  onPlanned: () => void;
};

type DayTab = 'piece' | 'video';

const DEFAULT_TIME = '19:00';

const videoKey = (video: PublishableVideo): string =>
  `${video.slug}/${video.file}`;

function renderedLabel(renderedAt: string | null): string | null {
  return renderedAt === null ? null : new Date(renderedAt).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' });
}

function aspectLabel(video: PublishableVideo): string {
  const ratio = video.width / video.height;
  if (ratio < 0.7) {
    return '9:16';
  }
  if (ratio < 0.9) {
    return '4:5';
  }
  return ratio > 1.1 ? '16:9' : '1:1';
}

function connectionsFor(
  network: SocialNetwork | null,
  brand: string | null,
  all: readonly SocialConnection[],
): SocialConnection[] {
  return all.filter(
    (connection) =>
      connection.network === network &&
      brand !== null &&
      connection.brands.includes(brand),
  );
}

function placeKey(option: VideoPlacementOption): string {
  return `${option.network}:${option.placement}`;
}

function connectionName(connection: SocialConnection): string {
  return connection.handle === null
    ? connection.label
    : `${connection.label} · ${connection.handle}`;
}

function usePlannable(folder: VideoFolder | null) {
  const client = useRenderApi();
  const loadPieces = useCallback(async () => {
    const brands = folder?.brands ?? [];
    const lists = await Promise.all(
      brands.map((brand) => client.listSocialPieces(brand)),
    );
    return lists
      .flat()
      .filter(
        (piece) =>
          piece.status === 'approved' &&
          piece.renderUpToDate &&
          piece.schedule === null,
      );
  }, [client, folder]);
  const loadVideos = useCallback(
    async () =>
      folder === null ? [] : client.listPublishableVideos(folder.id),
    [client, folder],
  );
  const loadConnections = useCallback(
    async () => client.listSocialConnections(),
    [client],
  );
  return {
    pieces: useAsyncResource<SocialPiece[]>(
      loadPieces,
      `planner-day-pieces-${folder?.id ?? 'none'}`,
    ),
    videos: useAsyncResource<PublishableVideo[]>(
      loadVideos,
      `planner-day-videos-${folder?.id ?? 'none'}`,
    ),
    connections: useAsyncResource(loadConnections, 'planner-day-connections'),
  };
}

export function PlannerDayModal({
  day,
  folders,
  initialFolderId,
  onClose,
  onPlanned,
}: PlannerDayModalProps) {
  const t = useT();
  const { language } = useLanguage();
  const client = useRenderApi();
  const [folderId, setFolderId] = useState<string | null>(
    initialFolderId ?? folders[0]?.id ?? null,
  );
  const folder = folders.find((candidate) => candidate.id === folderId) ?? null;
  const { pieces, videos, connections } = usePlannable(folder);
  const [tab, setTab] = useState<DayTab>('piece');
  const [time, setTime] = useState(DEFAULT_TIME);
  const [pieceId, setPieceId] = useState<string | null>(null);
  const [chosenVideo, setChosenVideo] = useState<string | null>(null);
  const [chosenPlace, setChosenPlace] = useState<string | null>(null);
  const [chosenConnection, setChosenConnection] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const plan = useApiAction((input: NewSocialScheduleItem) =>
    client.createSocialScheduleItem(input),
  );

  const piece =
    (pieces.data ?? []).find((candidate) => candidate.id === pieceId) ?? null;
  const video =
    (videos.data ?? []).find(
      (candidate) => videoKey(candidate) === chosenVideo,
    ) ?? null;
  const place =
    video === null
      ? null
      : (video.placements.find((option) => placeKey(option) === chosenPlace) ??
        video.placements[0] ??
        null);
  const network: SocialNetwork | null =
    tab === 'piece'
      ? (piece?.format.network ?? null)
      : (place?.network ?? null);
  const brand =
    tab === 'piece'
      ? (piece?.brand ?? null)
      : (video?.brand ?? folder?.brands?.[0] ?? null);
  const accounts = useMemo(
    () => connectionsFor(network, brand, connections.data?.connections ?? []),
    [network, brand, connections.data],
  );
  const connectionId =
    chosenConnection !== null &&
    accounts.some((account) => account.id === chosenConnection)
      ? chosenConnection
      : (accounts[0]?.id ?? null);
  const goesToYoutube = tab === 'video' && network === 'youtube';
  const ready =
    connectionId !== null &&
    time !== '' &&
    !goesToYoutube &&
    (tab === 'piece' ? piece !== null : video !== null);

  function input(): NewSocialScheduleItem | null {
    if (connectionId === null || network === null) {
      return null;
    }
    const scheduledAt = fromLocalInputValue(`${day}T${time}`);
    if (tab === 'piece') {
      return piece === null
        ? null
        : { pieceId: piece.id, scheduledAt, connectionId };
    }
    if (video === null || brand === null) {
      return null;
    }
    return {
      video: {
        slug: video.slug,
        file: video.file,
        network,
        ...(place === null ? {} : { placement: place.placement }),
      },
      brand,
      scheduledAt,
      connectionId,
      notes: notes.trim() === '' ? video.title : notes.trim(),
    };
  }

  async function submit() {
    const next = input();
    if (next !== null && (await plan.run(next)) !== null) {
      onPlanned();
    }
  }

  const footer = (
    <>
      <button
        type="button"
        className={SECONDARY_BUTTON_CLASS}
        onClick={onClose}
      >
        {t('planner.item.close')}
      </button>
      <button
        type="button"
        data-testid="planner-day-submit"
        disabled={!ready || plan.status === 'pending'}
        onClick={() => void submit()}
        className={PRIMARY_BUTTON_CLASS}
      >
        {plan.status === 'pending'
          ? t('social.plan.saving')
          : t('social.plan.submit')}
      </button>
    </>
  );

  return (
    <Modal
      title={t('planner.day.title', { day: formatDayHeader(day, language) })}
      testId="planner-day-modal"
      onClose={onClose}
      footer={footer}
      wide
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          {folders.length > 1 && (
            <div className="min-w-[12rem] flex-1">
              <Select
                label={t('planner.day.project')}
                data-testid="planner-day-project"
                size="sm"
                options={folders.map((candidate) => ({
                  value: candidate.id,
                  name: candidate.name,
                }))}
                value={folderId ?? undefined}
                onSelect={(value: string) => setFolderId(value)}
              />
            </div>
          )}
          <label className="flex flex-col gap-1 text-xs text-[var(--cl-ink-2)]">
            {t('planner.day.time')}
            <input
              type="time"
              data-testid="planner-day-time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className={`${TEXTAREA_CLASS} h-10`}
            />
          </label>
        </div>

        <div className="glass-thin self-start rounded-[12px] p-[3px]">
          <SegmentedControl
            size="sm"
            semantics="tabs"
            idBase="planner-day-tabs"
            aria-label={t('planner.day.what')}
            options={(['piece', 'video'] as const).map((value) => ({
              value,
              label: t(`planner.day.tab.${value}` as TranslationKey),
              'data-testid': `planner-day-tab-${value}`,
            }))}
            value={tab}
            onChange={(next) => setTab(next === 'video' ? 'video' : 'piece')}
          />
        </div>

        {tab === 'piece' && (
          <Select
            label={t('planner.day.piece')}
            data-testid="planner-day-piece"
            size="sm"
            options={(pieces.data ?? []).map((candidate) => ({
              value: candidate.id,
              name: candidate.title,
              description: candidate.format.label,
            }))}
            value={pieceId ?? undefined}
            onSelect={(value: string) => setPieceId(value)}
            placeholder={
              pieces.data === null
                ? t('planner.day.loading')
                : pieces.data.length === 0
                  ? t('planner.day.noPieces')
                  : t('planner.day.pickPiece')
            }
            disabled={pieces.data === null || pieces.data.length === 0}
            wrapDescription
          />
        )}

        {tab === 'video' && (
          <>
            <Select
              label={t('planner.day.video')}
              data-testid="planner-day-video"
              size="sm"
              options={(videos.data ?? []).map((candidate) => ({
                value: videoKey(candidate),
                name: `${candidate.title} · ${aspectLabel(candidate)}`,
                description: [renderedLabel(candidate.renderedAt), `${Math.round(candidate.durationSec)} s`, candidate.file].filter((part) => part !== null).join(' · '),
              }))}
              value={chosenVideo ?? undefined}
              onSelect={(value: string) => setChosenVideo(value)}
              placeholder={
                videos.data === null
                  ? t('planner.day.loading')
                  : videos.data.length === 0
                    ? t('planner.day.noVideos')
                    : t('planner.day.pickVideo')
              }
              disabled={videos.data === null || videos.data.length === 0}
              wrapDescription
            />
            {video !== null && (
              <Select
                label={t('planner.day.network')}
                data-testid="planner-day-network"
                size="sm"
                maxMenuHeight="auto"
                options={video.placements.map((option) => ({
                  value: placeKey(option),
                  name: `${t(`planner.network.${option.network}` as TranslationKey)} · ${t(`planner.placement.${option.placement}` as TranslationKey)}`,
                }))}
                value={place === null ? undefined : placeKey(place)}
                onSelect={(value: string) => setChosenPlace(value)}
              />
            )}
            {video !== null && !goesToYoutube && (
              <label className="flex flex-col gap-1 text-xs text-[var(--cl-ink-2)]">
                {t('planner.day.notes')}
                <textarea
                  data-testid="planner-day-notes"
                  rows={4}
                  value={notes}
                  placeholder={video.title}
                  onChange={(event) => setNotes(event.target.value)}
                  className={`${TEXTAREA_CLASS} w-full resize-y`}
                />
              </label>
            )}
          </>
        )}

        {goesToYoutube ? (
          <p data-testid="planner-day-youtube" className={HINT_TEXT_CLASS}>
            {t('planner.day.youtube')}{' '}
            <Link
              to="/agenda?tab=youtube"
              className={LINK_CLASS}
              onClick={onClose}
            >
              {t('planner.day.openYoutube')}
            </Link>
          </p>
        ) : (
          network !== null && (
            <Select
              label={t('social.plan.account')}
              data-testid="planner-day-account"
              size="sm"
              options={accounts.map((account) => ({
                value: account.id,
                name: connectionName(account),
              }))}
              value={connectionId ?? undefined}
              onSelect={(value: string) => setChosenConnection(value)}
              placeholder={
                accounts.length === 0
                  ? t('social.plan.noAccount', { network: t(`planner.network.${network}` as TranslationKey) })
                  : t('social.plan.pickAccount')
              }
              disabled={accounts.length === 0}
            />
          )
        )}

        {!goesToYoutube && (
          <p data-testid="planner-day-hint" className={HINT_TEXT_CLASS}>
            {t('social.plan.hint')}
          </p>
        )}
        {[pieces.error, videos.error, plan.error].map(
          (error, index) =>
            error !== null && <ErrorNotice key={index} error={error} />,
        )}
      </div>
    </Modal>
  );
}
