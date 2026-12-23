import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeObjectStorage } from '../__fixtures__/fake-object-storage';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { StoreConfig } from '../config/store-config';
import { toErrorPayload } from '../errors/to-error-payload';
import { appendPieceProducerMessage } from '../piece-producer/piece-producer-store';
import { generatePiecePhoto, parsePiecePhotoInput, showsAmountOf } from './generate-piece-photo';

const STORE = { mediaRoot: '/media' } as StoreConfig;
const YES = 'Sí, generá las 2 fotos por USD 0,07';
const PHOTO = { folderId: 'pruebas', prompt: 'Una barista sirve un café en la barra, luz cálida', aspectRatio: '4:5', approvedUsd: 0.04 };

async function failureOf(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => toErrorPayload(error),
  );
}

async function depsWithLastMessage(text: string | null, shown = 'Genero 1 foto. Total: US$ 0,034. ¿Le doy?') {
  const deps = createFakeRenderApiDependencies(createCallLog());
  await appendPieceProducerMessage(deps, STORE, 'pruebas', { id: 'm0', role: 'assistant', text: shown, createdAt: '2026-12-15T19:59:00.000Z' });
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

  it('refuses a yes to an answer that never showed the price', async () => {
    const deps = await depsWithLastMessage('Sí, dale con esa idea', '¿Te gusta la idea de la barista?');

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: 'Sí, dale con esa idea' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('refuses a new quote request that follows an earlier quote', async () => {
    const request = 'Pedido nuevo, solo cotización y no generes nada: un post con una foto';
    const deps = await depsWithLastMessage(request);

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: request })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });

  it('reads the amounts the producer showed, with comma or dot', () => {
    expect(showsAmountOf('Total: US$ 0,068', 0.034)).toBe(true);
    expect(showsAmountOf('cuesta USD 0.034', 0.0336)).toBe(true);
    expect(showsAmountOf('son 3 fotos', 0.034)).toBe(false);
  });

  it('asks for the API key once the yes is the whole last message', async () => {
    const deps = await depsWithLastMessage(YES);

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: YES })));

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });
});

describe('generatePiecePhoto from an outside client', () => {
  it('takes the quoted yes without a pieces chat and stops at the missing API key', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: YES, approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_NOT_CONFIGURED');
  });

  it('sends the uploaded reference photos to Gemini next to the prompt', async () => {
    const bodies: string[] = [];
    const log = createCallLog();
    const deps = createFakeRenderApiDependencies(log, {
      storage: createFakeObjectStorage(log, { directories: ['/media/social-images'], files: [{ path: '/media/social-images/equipo.png', contents: 'EASY' }] }),
      secretStore: { ...createFakeRenderApiDependencies(log).secretStore, get: async () => 'clave-de-prueba' },
      fetchRemote: async (_url, init) => {
        bodies.push(String(init?.body));
        throw new Error('stop before downloading');
      },
    });

    await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, references: ['equipo.png'], userConfirmation: YES, approvedIn: 'external' })));

    expect((JSON.parse(bodies[0] ?? '{}') as { input: unknown }).input).toEqual([
      { type: 'text', text: PHOTO.prompt },
      { type: 'image', mime_type: 'image/png', data: Buffer.from('EASY').toString('base64') },
    ]);
  });

  it('refuses a reference that is not in the studio before calling Gemini', async () => {
    const log = createCallLog();
    const deps = createFakeRenderApiDependencies(log, { secretStore: { ...createFakeRenderApiDependencies(log).secretStore, get: async () => 'clave-de-prueba' } });

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, references: ['falta.png'], userConfirmation: YES, approvedIn: 'external' })));

    expect(failure?.code).toBe('INVALID_INPUT');
    expect(() => parsePiecePhotoInput({ ...PHOTO, references: ['../../secreto.png'], userConfirmation: YES })).toThrow();
  });

  it('refuses words that do not approve the cost', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await failureOf(generatePiecePhoto(deps, STORE, parsePiecePhotoInput({ ...PHOTO, userConfirmation: 'Cotizame primero, no generes nada', approvedIn: 'external' })));

    expect(failure?.code).toBe('GEMINI_COST_NOT_CONFIRMED');
  });
});
