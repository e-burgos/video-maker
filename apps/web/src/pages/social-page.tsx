import { useCallback, useEffect, useState } from 'react';

import { ErrorNotice } from '../components/error-notice';
import { SocialApproveModal } from '../components/social/social-approve-modal';
import { SocialBrandSelect } from '../components/social/social-brand-select';
import { SocialConfirmModal } from '../components/social/social-confirm-modal';
import { SocialPieceCard } from '../components/social/social-piece-card';
import { SocialPieceViewer } from '../components/social/social-piece-viewer';
import { EmptyState, LoadingState } from '../components/ui/status-states';
import { useRenderApi } from '../api/render-api-context';
import type { SocialPiece, SocialPieceText } from '../api/social-types';
import { useApiAction } from '../hooks/use-api-action';
import { useAsyncResource } from '../hooks/use-async-resource';
import { useSocialBrand } from '../hooks/use-social-brand';
import { useT } from '../i18n/language-context';

type PendingStep = 'approve' | 'delete' | null;

export function SocialPage({ brandIds, refreshSignal = 0 }: { brandIds?: readonly string[]; refreshSignal?: number } = {}) {
  const client = useRenderApi();
  const t = useT();
  const selection = useSocialBrand(brandIds);
  const { brand } = selection;
  const loadPieces = useCallback(
    () => (brand === null ? Promise.resolve<SocialPiece[]>([]) : client.listSocialPieces(brand)),
    [client, brand],
  );
  const pieces = useAsyncResource<SocialPiece[]>(loadPieces, `social-pieces-${brand ?? 'none'}`);
  const reloadPieces = pieces.reload;
  useEffect(() => {
    if (refreshSignal > 0) {
      reloadPieces();
    }
  }, [refreshSignal, reloadPieces]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [step, setStep] = useState<PendingStep>(null);

  const render = useApiAction((id: string) => client.renderSocialPiece(id));
  const approve = useApiAction((id: string, confirmation: string) => client.approveSocialPiece(id, confirmation));
  const remove = useApiAction((id: string) => client.deleteSocialPiece(id));
  const saveText = useApiAction((id: string, text: SocialPieceText) => client.saveSocialPieceText(id, text));

  const list = pieces.data ?? [];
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
          <SocialBrandSelect brands={selection.brands} value={brand} onChange={selection.select} />

          {pieces.status === 'loading' && pieces.data === null && <LoadingState message={t('social.loading')} />}
          {pieces.status === 'error' && pieces.error !== null && <ErrorNotice error={pieces.error} onRetry={pieces.reload} />}
          {actionError !== null && <ErrorNotice error={actionError} />}

          {pieces.data !== null && list.length === 0 && (
            <div data-testid="social-empty">
              <EmptyState message={t('social.empty')} />
            </div>
          )}

          {list.length > 0 && (
            <div data-testid="social-piece-grid" className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
              {list.map((piece) => (
                <SocialPieceCard key={piece.id} piece={piece} onOpen={(selected) => setOpenId(selected.id)} />
              ))}
            </div>
          )}
        </>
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
