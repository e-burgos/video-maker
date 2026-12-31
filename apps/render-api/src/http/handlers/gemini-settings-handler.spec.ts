import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import { requestLine } from '../../__fixtures__/http-request';
import { toErrorPayload } from '../../errors/to-error-payload';
import { handlePutGeminiSettings } from './gemini-settings-handler';

function jsonBody(value: unknown): AsyncGenerator<Uint8Array> {
  return (async function* () {
    yield new TextEncoder().encode(JSON.stringify(value));
  })();
}

function put(value: unknown) {
  return requestLine({ method: 'PUT', path: '/settings/gemini', body: jsonBody(value) });
}

describe('gemini settings handler', () => {
  it('saves engine, model and budget and reports a missing agy console', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const response = await handlePutGeminiSettings(deps, put({ agyPath: '/nope/agy', imageEngine: 'subscription', imageModel: 'gemini-3-pro-image', dailyBudgetUsd: 2.5 }));

    expect(response.body).toMatchObject({
      imageEngine: 'subscription',
      imageModel: 'gemini-3-pro-image',
      videoModel: 'gemini-omni-1.2-flash',
      dailyBudgetUsd: 2.5,
      keyConfigured: false,
      spentTodayUsd: 0,
      subscription: { cliPath: '/nope/agy', installed: false, signedIn: false },
    });
  });

  it('rejects a model outside the catalog', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const failure = await handlePutGeminiSettings(deps, put({ agyPath: '/nope/agy', imageModel: 'dall-e' })).catch((error: unknown) => toErrorPayload(error));

    expect(failure).toMatchObject({ code: 'INVALID_INPUT', resource: 'imageModel' });
  });
});
