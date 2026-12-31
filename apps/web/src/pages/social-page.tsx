import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { hasBrandRules } from '../api/brand-rules-view';
import { ErrorNotice } from '../components/error-notice';
import { BrandRulesPanel } from '../components/social/brand-rules-panel';
import { SocialApproveModal } from '../components/social/social-approve-modal';
import { SocialBrandSelect } from '../components/social/social-brand-select';
import { SocialConfirmModal } from '../components/social/social-confirm-modal';
import { SocialPieceCard } from '../components/social/social-piece-card';
import { SocialPieceViewer } from '../components/social/social-piece-viewer';
import { NetworkFilter } from '../components/social/network-filter';
import { SocialVideoCard } from '../components/social/social-video-card';
import { SocialVideoViewer } from '../components/social/social-video-viewer';
import { countByNetwork, matchesNetwork, socialVideoCards, videoNetworksOf } from '../api/network-filter';
import { projectHref } from '../api/project-mode';
import { EmptyState, LoadingState } from '../components/ui/status-states';
import { useRenderApi } from '../api/render-api-context';
import type { PublishableVideo, SocialNetwork, SocialPiece, SocialPieceText } from '../api/social-types';
import { useApiAction } from '../hooks/use-api-action';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useSocialBrand } from '../hooks/use-social-brand';
import { useT } from '../i18n/language-context';

type PendingStep = 'approve' | 'delete' | null;

export type SocialPageProps = {
  brandIds?: readonly string[];
  refreshSignal?: number;
  folderId?: string;
};

export function SocialPage({ brandIds, refreshSignal = 0, folderId }: SocialPageProps = {}) {
  const client = useRenderApi();
  const t = useT();
  const navigate = useNavigate();
  const [network, setNetwork] = useState<SocialNetwork | null>(null);
  const selection = useSocialBrand(brandIds);
  const { brand } = selection;
  const brandSocial = selection.brands.find((entry) => entry.id === brand)?.social;
  const loadPieces = useCallback(
    () => (brand === null ? Promise.resolve<SocialPiece[]>([]) : client.listSocialPieces(brand)),
    [client, brand],
  );
  const pieces = useAsyncResource<SocialPiece[]>(loadPieces, `social-pieces-${brand ?? 'none'}`);
  const loadVideos = useCallback(
    () => (folderId === undefined ? Promise.resolve<PublishableVideo[]>([]) : client.listPublishableVideos(folderId)),
    [client, folderId],
  );
  const videos = useAsyncResource<PublishableVideo[]>(loadVideos, `social-videos-${folderId ?? 'none'}`);
  const reloadPieces = pieces.reload;
  useEffect(() => {
    if (refreshSignal > 0) {
      reloadPieces();
    }
  }, [refreshSignal, reloadPieces]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [openVideo, setOpenVideo] = useState<PublishableVideo | null>(null);
  const [step, setStep] = useState<PendingStep>(null);

  const render = useApiAction((id: string) => client.renderSocialPiece(id));
  const approve = useApiAction((id: string, confirmation: string) => client.approveSocialPiece(id, confirmation));
  const remove = useApiAction((id: string) => client.deleteSocialPiece(id));
  const saveText = useApiAction((id: string, text: SocialPieceText) => client.saveSocialPieceText(id, text));

  const list = pieces.data ?? [];
  const videoCards = useMemo(() => socialVideoCards(videos.data ?? [], brand), [videos.data, brand]);
  const networkCounts = useMemo(
    () => countByNetwork([...list.map((piece) => [piece.format.network]), ...videoCards.map(videoNetworksOf)]),
    [list, videoCards],
  );
  const shownPieces = list.filter((piece) => matchesNetwork([piece.format.network], network));
  const shownVideos = videoCards.filter((video) => matchesNetwork(videoNetworksOf(video), network));
  const open = list.find((piece) => piece.id === openId) ?? null;
  const busy = saveText.status === 'pending' || render.status === 'pending' || approve.status === 'pending' || remove.status === 'pending';
  const actionError = saveText.error ?? render.error ?? approve.error ?? remove.error;

  async function savePieceText(piece: SocialPiece, text: SocialPieceText) {
    if ((await saveText.run(piece.id, text)) !== null) {
      pieces.reload();
    }
  }

  async function renderPiece(piece: SocialPiece) {
    if ((await render.run(piece.id)) !== null) {
      pieces.reload();
    }
  }

  async function approvePiece(piece: SocialPiece, confirmation: string) {
    const result = await approve.run(piece.id, confirmation);
    setStep(null);
    if (result !== null) {
      pieces.reload();
    }
  }

  async function deletePiece(piece: SocialPiece) {
    const result = await remove.run(piece.id);
    setStep(null);
    if (result !== null) {
      setOpenId(null);
      pieces.reload();
    }
  }

  return (
    <section data-testid="social-page" className="flex flex-col gap-3">
      {selection.resource.status === 'loading' && selection.resource.data === null && (
        <LoadingState message={t('social.loading')} />
      )}
      {selection.resource.status === 'error' && selection.resource.error !== null && (
        <ErrorNotice error={selection.resource.error} onRetry={selection.resource.reload} />
      )}

      {selection.resource.data !== null && selection.brands.length === 0 && (
        <EmptyState message={t('social.brand.none')} />
      )}

      {brand !== null && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <SocialBrandSelect brands={selection.brands} value={brand} onChange={selection.select} />
            <NetworkFilter
              idBase="social-network-filter"
              counts={networkCounts}
              total={list.length + videoCards.length}
              value={network}
              onChange={setNetwork}
            />
          </div>

          {hasBrandRules(brandSocial) && <BrandRulesPanel social={brandSocial} />}

          {pieces.status === 'loading' && pieces.data === null && <LoadingState message={t('social.loading')} />}
          {pieces.status === 'error' && pieces.error !== null && <ErrorNotice error={pieces.error} onRetry={pieces.reload} />}
          {actionError !== null && <ErrorNotice error={actionError} />}

          {pieces.data !== null && list.length === 0 && videoCards.length === 0 && (
            <div data-testid="social-empty">
              <EmptyState message={t('social.empty')} />
            </div>
          )}

          {list.length + videoCards.length > 0 && shownPieces.length + shownVideos.length === 0 && (
            <p data-testid="social-network-empty" className="text-sm text-[var(--cl-ink-2)]">
              {t('networkFilter.empty')}
            </p>
          )}

          {shownPieces.length + shownVideos.length > 0 && (
            <div data-testid="social-piece-grid" className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
              {shownVideos.map((video) => (
                <SocialVideoCard key={video.slug} video={video} onOpen={setOpenVideo} />
              ))}
              {shownPieces.map((piece) => (
                <SocialPieceCard key={piece.id} piece={piece} onOpen={(selected) => setOpenId(selected.id)} />
              ))}
            </div>
          )}
        </>
      )}

      {openVideo !== null && (
        <SocialVideoViewer
          video={openVideo}
          onClose={() => setOpenVideo(null)}
          onOpenStudio={(selected) => void navigate(projectHref({ slug: selected.slug, mode: selected.mode ?? 'footage' }))}
        />
      )}

      {open !== null && (
        <SocialPieceViewer
          piece={open}
          onClose={() => setOpenId(null)}
          actions={{
            busy,
            rendering: render.status === 'pending',
            savingText: saveText.status === 'pending',
            onSaveText: (piece, text) => void savePieceText(piece, text),
            onRender: (piece) => void renderPiece(piece),
            onApprove: () => setStep('approve'),
            onDelete: () => setStep('delete'),
            onScheduled: () => pieces.reload(),
          }}
        />
      )}

      {open !== null && step === 'approve' && (
        <SocialApproveModal
          piece={open}
          pending={approve.status === 'pending'}
          onCancel={() => setStep(null)}
          onConfirm={(confirmation) => void approvePiece(open, confirmation)}
        />
      )}

      {open !== null && step === 'delete' && (
        <SocialConfirmModal
          testId="social-delete-modal"
          title={t('social.delete.title')}
          body={t('social.delete.body', { title: open.title })}
          confirmLabel={t('social.delete.confirm')}
          pending={remove.status === 'pending'}
          onCancel={() => setStep(null)}
          onConfirm={() => void deletePiece(open)}
        />
      )}
    </section>
  );
}
