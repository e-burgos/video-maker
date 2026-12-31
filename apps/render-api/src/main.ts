import { tmpdir } from 'node:os';

import { readProducerConfig } from './config/producer-config';
import { readRemotionConfig } from './config/remotion-config';
import { readServerConfig } from './config/server-config';
import { readStoreConfig } from './config/store-config';
import { createNodeRenderApiDependencies } from './deps/node-render-api-dependencies';
import { readGeminiConfig } from './gemini/gemini-settings';
import { cachedGeminiSubscription } from './gemini/gemini-subscription';
import { toErrorPayload } from './errors/to-error-payload';
import { isRenderApiError } from './errors/render-api-error';
import { publishStudioDiscovery } from './discovery/publish-studio-discovery';
import { createRenderApiServer } from './http/create-render-api-server';
import { killOrphanableChromeChildren } from './process/kill-orphan-chrome';
import { killProcessGroup } from './process/kill-process-group';
import { startParentWatchdog } from './process/parent-watchdog';
import { importLegacyMedia } from './store/import-legacy-media';

const SHUTDOWN_SIGNALS = ['SIGINT', 'SIGTERM'] as const;
const CONFIG_EXIT_CODE = 78;

function isServerConfigError(cause: unknown): boolean {
  return isRenderApiError(cause) && cause.code === 'SERVER_CONFIG_INVALID';
}

async function main(): Promise<void> {
  const config = readServerConfig(process.env);
  const store = readStoreConfig(process.env, process.cwd());
  const deps = createNodeRenderApiDependencies(process.env, store);

  await deps.preloadEngineModules();

  const producer = readProducerConfig(
    process.env,
    process.cwd(),
    `http://${config.host}:${config.port}${config.webRoot === null ? '' : '/api'}`,
    tmpdir(),
  );
  const server = createRenderApiServer(deps, config, store, producer);

  const importReport = await importLegacyMedia(deps, store);
  process.stdout.write(`${JSON.stringify({ event: 'legacy-media-import', ...importReport })}\n`);

  const address = await server.listen();
  void cachedGeminiSubscription(deps, readGeminiConfig(deps).agyPath).catch(() => undefined);

  process.stdout.write(`${JSON.stringify({ event: 'listening', host: address.host, port: address.port })}\n`);

  const withdrawDiscovery = await publishStudioDiscovery({
    env: process.env,
    apiUrl: `http://${config.host}:${address.port}${config.webRoot === null ? '' : '/api'}`,
    token: config.accessToken,
    pid: process.pid,
    now: () => new Date(),
  }).catch((cause: unknown) => {
    process.stderr.write(`${JSON.stringify({ event: 'discovery-file-failed', error: toErrorPayload(cause) })}\n`);
    return async () => undefined;
  });

  const remotion = readRemotionConfig(process.env);

  async function shutDownAfterParentGone(): Promise<void> {
    await withdrawDiscovery();
    await killOrphanableChromeChildren({
      parentPid: process.pid,
      browserExecutablePath: remotion.browserExecutable,
      killProcessGroup,
    });
    killProcessGroup(process.pid, 'SIGKILL');
  }

  const stopWatchdog = startParentWatchdog(process.env, () => {
    void shutDownAfterParentGone();
  });

  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => {
      stopWatchdog();
      void withdrawDiscovery()
        .then(() => server.close())
        .then(() => {
          process.exitCode = 0;
        });
    });
  }
}

void main().catch((cause: unknown) => {
  process.stderr.write(`${JSON.stringify({ event: 'startup-failed', error: toErrorPayload(cause) })}\n`);
  process.exitCode = isServerConfigError(cause) ? CONFIG_EXIT_CODE : 1;
});
