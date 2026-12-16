import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const WORKSPACE_ROOT = join(__dirname, '..', '..', '..');
const PLUGIN_ID = 'video-maker@video-maker';

export const VERSIONED_FILES = [
  ['libs', 'producer-tools', 'npm', 'package.json'],
  ['plugins', 'video-maker', '.claude-plugin', 'plugin.json'],
] as const;

const MARKETPLACE_FILE = ['.claude-plugin', 'marketplace.json'] as const;

interface PluginInstallation {
  readonly scope: string;
  readonly projectPath?: string;
}

interface MarketplaceManifest {
  plugins: { name: string; version?: string }[];
}

export function bumpPatch(version: string): string {
  const parts = version.split('.').map(Number);
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) {
    throw new Error(`Versión inválida: ${version}`);
  }
  const [major, minor, patch] = parts as [number, number, number];
  return `${major}.${minor}.${patch + 1}`;
}

export function withVersion<T extends { version?: string }>(manifest: T, version: string): T {
  return { ...manifest, version };
}

export function withMarketplaceVersion(manifest: MarketplaceManifest, pluginName: string, version: string): MarketplaceManifest {
  return {
    ...manifest,
    plugins: manifest.plugins.map((entry) => (entry.name === pluginName ? withVersion(entry, version) : entry)),
  };
}

export function projectsToUpdate(installations: readonly PluginInstallation[], pathExists: (path: string) => boolean): string[] {
  const paths = installations
    .filter((installation) => installation.scope === 'project' && installation.projectPath !== undefined)
    .map((installation) => installation.projectPath as string)
    .filter(pathExists);
  return [...new Set(paths)];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function bumpAllVersions(): string {
  const pluginManifestPath = join(WORKSPACE_ROOT, ...VERSIONED_FILES[1]);
  const next = bumpPatch(readJson<{ version: string }>(pluginManifestPath).version);
  VERSIONED_FILES.forEach((segments) => {
    const path = join(WORKSPACE_ROOT, ...segments);
    writeJson(path, withVersion(readJson<{ version: string }>(path), next));
  });
  const marketplacePath = join(WORKSPACE_ROOT, ...MARKETPLACE_FILE);
  writeJson(marketplacePath, withMarketplaceVersion(readJson<MarketplaceManifest>(marketplacePath), 'video-maker', next));
  return next;
}

function installedProjects(): string[] {
  const registry = readJson<{ plugins: Record<string, PluginInstallation[]> }>(join(homedir(), '.claude', 'plugins', 'installed_plugins.json'));
  return projectsToUpdate(registry.plugins[PLUGIN_ID] ?? [], existsSync);
}

function run(command: string, args: string[], cwd: string): void {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function updatePlugin(scope: 'user' | 'project', cwd: string): void {
  run('claude', ['plugin', 'update', PLUGIN_ID, '-s', scope, '-y'], cwd);
}

function main(): void {
  const version = bumpAllVersions();
  console.log(`Plugin y MCP pasan a ${version}`);
  run('pnpm', ['nx', 'run', 'producer-tools:pack-mcp', '--skip-nx-cache'], WORKSPACE_ROOT);
  updatePlugin('user', WORKSPACE_ROOT);
  installedProjects().forEach((project) => updatePlugin('project', project));
  console.log('Listo: reiniciá las sesiones de Claude Code o reconectá el MCP con /mcp.');
}

if (require.main === module) {
  main();
}
