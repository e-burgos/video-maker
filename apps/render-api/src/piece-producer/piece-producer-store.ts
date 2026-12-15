import { join } from 'node:path';

import type { StoreConfig } from '../config/store-config';
import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import type { ProducerMessage, ProducerSession } from '../producer/producer-documents';

export interface PieceProducerDocument {
  readonly messages: readonly ProducerMessage[];
  readonly session: ProducerSession | null;
  readonly geminiSession: ProducerSession | null;
}

const EMPTY_DOCUMENT: PieceProducerDocument = { messages: [], session: null, geminiSession: null };

export function pieceProducerDirectory(store: StoreConfig): string {
  return join(store.mediaRoot, 'social', 'producer');
}

function documentPath(store: StoreConfig, folderId: string): string {
  return join(pieceProducerDirectory(store), `${folderId}.json`);
}

export function pieceProducerTurnKey(folderId: string): string {
  return `pieces:${folderId}`;
}

export async function readPieceProducerDocument(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
): Promise<PieceProducerDocument> {
  const path = documentPath(store, folderId);
  if ((await deps.storage.stat(path)) === null) {
    return EMPTY_DOCUMENT;
  }
  const parsed = JSON.parse(await deps.storage.readTextFile(path)) as Partial<PieceProducerDocument>;
  return { messages: Array.isArray(parsed.messages) ? parsed.messages : [], session: parsed.session ?? null, geminiSession: parsed.geminiSession ?? null };
}

async function writePieceProducerDocument(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
  document: PieceProducerDocument,
): Promise<void> {
  await deps.storage.ensureDirectory(pieceProducerDirectory(store));
  await deps.storage.writeTextFile(documentPath(store, folderId), `${JSON.stringify(document, null, 2)}\n`);
}

export async function appendPieceProducerMessage(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
  message: ProducerMessage,
): Promise<void> {
  const current = await readPieceProducerDocument(deps, store, folderId);
  await writePieceProducerDocument(deps, store, folderId, { ...current, messages: [...current.messages, message] });
}

export async function writePieceProducerSession(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
  session: ProducerSession,
): Promise<void> {
  const current = await readPieceProducerDocument(deps, store, folderId);
  await writePieceProducerDocument(deps, store, folderId, { ...current, session });
}

export async function writePieceProducerGeminiSession(
  deps: RenderApiDependencies,
  store: StoreConfig,
  folderId: string,
  geminiSession: ProducerSession,
): Promise<void> {
  const current = await readPieceProducerDocument(deps, store, folderId);
  await writePieceProducerDocument(deps, store, folderId, { ...current, geminiSession });
}
