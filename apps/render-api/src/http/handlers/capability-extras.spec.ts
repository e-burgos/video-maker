import { describe, expect, it } from 'vitest';

import { createCallLog } from '../../__fixtures__/call-log';
import { createFakeRenderApiDependencies } from '../../__fixtures__/fake-render-api-dependencies';
import { GEMINI_SECRET_NAME } from '../../gemini/gemini-settings';
import { describeCapabilityExtras } from './capability-extras';

describe('describeCapabilityExtras', () => {
  it('lists the social formats, the rules of every mode and Gemini without its key', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());

    const extras = await describeCapabilityExtras(deps);

    expect(Object.keys(extras.projectModeRules)).toEqual(['footage', 'motion', '3d', 'generative']);
    expect(extras.social.formats.map((format) => format.id)).toContain('instagram-carousel');
    expect(extras.gemini.keyConfigured).toBe(false);
    expect(extras.gemini.videoModels[0]?.usdPerSecond['720p']).toBe(0.07);
    expect(extras.gemini.videoShots).toMatchObject({ minSeconds: 3, maxSeconds: 15 });
  });

  it('says the key is set without exposing it', async () => {
    const deps = createFakeRenderApiDependencies(createCallLog());
    await deps.secretStore.set(GEMINI_SECRET_NAME, 'secret-value');

    const extras = await describeCapabilityExtras(deps);

    expect(extras.gemini.keyConfigured).toBe(true);
    expect(JSON.stringify(extras)).not.toContain('secret-value');
  });
});
