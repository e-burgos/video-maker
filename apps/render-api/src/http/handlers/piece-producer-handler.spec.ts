import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import type { StoreConfig } from '../../config/store-config';
import { toErrorPayload } from '../../errors/to-error-payload';
import { createRenderApiRuntime } from '../render-api-runtime';
import { handleGetPieceProducer, handleGetPieceProducerTurn } from './piece-producer-handler';

const STORE: StoreConfig = {
  mediaRoot: '/media',
  dbPath: '/media/.studio/studio.db',
  maxUploadBytes: 2_147_483_648,
  objectStore: 'fs',
  motionAssetsRoot: '/assets',
  brandsRoot: '/brands',
};

function setup() {
  const deps = createFakeRenderApiDependencies(createCallLog());
  return { deps, runtime: createRenderApiRuntime(deps) };
}

async function caughtCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return toErrorPayload(error).code;
  }
  throw new Error('expected a failure');
}

describe('piece producer handler', () => {
  it('starts an empty conversation for an existing project', async () => {
    const { deps, runtime } = setup();
    deps.localStore.organization.createFolder('optica', 'Óptica');

    const response = await handleGetPieceProducer(deps, STORE, { folderId: 'optica' }, runtime);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ slug: 'optica', messages: [], session: null, activeTurn: null });
  });

  it('answers 404 for a project that does not exist', async () => {
    const { deps, runtime } = setup();

    expect(await caughtCode(handleGetPieceProducer(deps, STORE, { folderId: 'ghost' }, runtime))).toBe('FOLDER_NOT_FOUND');
  });

  it('does not expose a turn of another project', async () => {
    const { deps, runtime } = setup();
    runtime.producerTurns.reserve('pieces:otro', 't1', '2026-12-15T12:00:00.000Z', 'opus');

    expect(await caughtCode(handleGetPieceProducerTurn({ folderId: 'optica', turnId: 't1' }, runtime))).toBe('PRODUCER_TURN_NOT_FOUND');
  });
});
