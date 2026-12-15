import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { StoreConfig } from '../config/store-config';
import { toErrorPayload } from '../errors/to-error-payload';
import { appendPieceProducerMessage } from '../piece-producer/piece-producer-store';
import { generatePiecePhoto, parsePiecePhotoInput } from './generate-piece-photo';

const STORE = { mediaRoot: '/media' } as StoreConfig;
const YES = 'Sí, generá las 2 fotos por USD 0,07';
const PHOTO = { folderId: 'pruebas', prompt: 'Una barista sirve un café en la barra, luz cálida', aspectRatio: '4:5', approvedUsd: 0.04 };

async function failureOf(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => toErrorPayload(error),
  );
}

async function depsWithLastMessage(text: string | null) {
  const deps = createFakeRenderApiDependencies(createCallLog());
  if (text !== null) {
    await appendPieceProducerMessage(deps, STORE, 'pruebas', { id: 'm1', role: 'user', text, createdAt: '2026-12-15T20:00:00.000Z' });
  }
  return deps;
}

describe('parsePiecePhotoInput', () => {
  it('defaults the size to 1K and rejects an aspect ratio Gemini does not offer', () => {
    expect(parsePiecePhotoInput({ ...PHOTO, userConfirmation: YES }).size).toBe('1K');
    expect(() => parsePiecePhotoInput({ ...PHOTO, aspectRatio: '7:3', userConfirmation: YES })).toThrow();
  });
});

describe('generatePiecePhoto', () => {
  it('refuses when the user never answered in the pieces chat', async () => {
    const deps = await depsWithLastMessage(null);

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: YES })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a word cut out of the last message', async () => {
    const deps = await depsWithLastMessage(YES);

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: 'Sí' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('asks for the API key once the yes is the whole last message', async () => {
    const deps = await depsWithLastMessage(YES);

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: YES })));

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });
});
