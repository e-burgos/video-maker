import { Readable } from 'node:stream';

import { describe, expect, it } from 'vitest';

import { createCallLog } from '../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../__fixtures__/fake-render-api-dependencies';
import type { StoreConfig } from '../config/store-config';
import { saveSocialImage } from './social-images';

const STORE = { mediaRoot: '/media', brandsRoot: '/brands' } as StoreConfig;

describe('saveSocialImage', () => {
  it('rejects an empty file and a file that is not an image', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    await expect(saveSocialImage(deps, STORE, { name: 'vacia.png', contentLength: 0, body: Readable.from([]) })).rejects.toMatchObject({
      code: 'SOCIAL_PIECE_INVALID',
      expected: 'a non-empty image file',
    });
    await expect(saveSocialImage(deps, STORE, { name: 'notas.txt', contentLength: 4, body: Readable.from(['hola']) })).rejects.toMatchObject({
      code: 'SOCIAL_PIECE_INVALID',
    });
  });
});
