import { SOCIAL_CONNECTION_METHODS, SOCIAL_NETWORKS } from '@video-maker/local-store';
import type { SocialConnectionMethod, SocialConnectionRecord, SocialNetwork } from '@video-maker/local-store';
import { z } from 'zod';

import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { PipelineStageError } from '../errors/pipeline-stage-error';
import { toIdentifier } from '../store/organization';

const METHODS_BY_NETWORK: Readonly<Record<SocialNetwork, readonly SocialConnectionMethod[]>> = {
  instagram: ['business-suite'],
  facebook: ['business-suite'],
  linkedin: ['linkedin-page', 'linkedin-profile'],
  whatsapp: ['whatsapp-business'],
  'google-business': ['google-business-profile'],
  youtube: ['youtube-channel'],
};

const Account = z.record(z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/u), z.string().trim().max(300));

export const NewConnectionSchema = z.strictObject({
  network: z.enum(SOCIAL_NETWORKS),
  label: z.string().trim().min(1).max(80),
  handle: z.string().trim().min(1).max(120).nullable().default(null),
  method: z.enum(SOCIAL_CONNECTION_METHODS),
  account: Account.default({}),
});

export const ConnectionPatchSchema = z.strictObject({
  label: z.string().trim().min(1).max(80).optional(),
  handle: z.string().trim().min(1).max(120).nullable().optional(),
  account: Account.optional(),
});

export interface SocialConnectionView extends SocialConnectionRecord {
  readonly brands: readonly string[];
  readonly openUrl: string | null;
}

export interface SocialConnectionsView {
  readonly connections: readonly SocialConnectionView[];
}

function invalid(hint: string, resource: string | null = null): PipelineStageError {
  return new PipelineStageError({ code: 'INVALID_INPUT', stage: null, resource, hint });
}

export function parseWith<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw invalid(parsed.error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; '));
  }
  return parsed.data;
}

export function connectionOpenUrl(connection: Pick<SocialConnectionRecord, 'method' | 'account'>): string | null {
  const { account } = connection;
  if (connection.method === 'business-suite') {
    const business = account.businessId;
    if (business === undefined || business === '') {
      return 'https://business.facebook.com/latest/content_calendar';
    }
    const asset = account.assetId === undefined || account.assetId === '' ? '' : `&asset_id=${encodeURIComponent(account.assetId)}`;
    return `https://business.facebook.com/latest/content_calendar?business_id=${encodeURIComponent(business)}${asset}`;
  }
  return account.pageUrl ?? account.profileUrl ?? account.channelUrl ?? null;
}

function toView(deps: RenderApiDependencies, connection: SocialConnectionRecord): SocialConnectionView {
  const brands = deps.localStore.socialConnections
    .listLinks()
    .filter((link) => link.connectionId === connection.id)
    .map((link) => link.brand);
  return { ...connection, brands, openUrl: connectionOpenUrl(connection) };
}

export function listSocialConnections(deps: RenderApiDependencies): SocialConnectionsView {
  return { connections: deps.localStore.socialConnections.list().map((connection) => toView(deps, connection)) };
}

export function requireConnection(deps: RenderApiDependencies, id: string): SocialConnectionRecord {
  const connection = deps.localStore.socialConnections.get(id);
  if (connection === null) {
    throw new PipelineStageError({ code: 'SOCIAL_CONNECTION_NOT_FOUND', stage: null, resource: id });
  }
  return connection;
}

function uniqueConnectionId(deps: RenderApiDependencies, network: SocialNetwork, label: string): string {
  const base = `${network}-${toIdentifier(label)}`;
  let candidate = base;
  for (let suffix = 2; deps.localStore.socialConnections.get(candidate) !== null; suffix += 1) {
    candidate = `${base}-${String(suffix)}`;
  }
  return candidate;
}

export function createSocialConnection(deps: RenderApiDependencies, raw: unknown): SocialConnectionView {
  const input = parseWith(NewConnectionSchema, raw);
  if (!METHODS_BY_NETWORK[input.network].includes(input.method)) {
    throw invalid(`${input.network} connections use ${METHODS_BY_NETWORK[input.network].join(' or ')}`, input.method);
  }
  const record = deps.localStore.socialConnections.insert({
    ...input,
    id: uniqueConnectionId(deps, input.network, input.label),
    createdAt: deps.clock.nowIso(),
  });
  return toView(deps, record);
}

export function updateSocialConnection(deps: RenderApiDependencies, id: string, raw: unknown): SocialConnectionView {
  requireConnection(deps, id);
  const patch = parseWith(ConnectionPatchSchema, raw);
  deps.localStore.socialConnections.update(id, {
    ...(patch.label === undefined ? {} : { label: patch.label }),
    ...(patch.handle === undefined ? {} : { handle: patch.handle }),
    ...(patch.account === undefined ? {} : { account: patch.account }),
    updatedAt: deps.clock.nowIso(),
  });
  return toView(deps, requireConnection(deps, id));
}

export function deleteSocialConnection(deps: RenderApiDependencies, id: string): void {
  requireConnection(deps, id);
  const active = deps.localStore.socialSchedule
    .list()
    .filter((item) => item.connectionId === id && (item.status === 'planned' || item.status === 'scheduled'));
  if (active.length > 0) {
    throw new PipelineStageError({ code: 'SOCIAL_CONNECTION_IN_USE', stage: null, resource: id, hint: `${String(active.length)} schedule items use it` });
  }
  for (const item of deps.localStore.socialSchedule.list().filter((candidate) => candidate.connectionId === id)) {
    deps.localStore.socialSchedule.remove(item.id);
  }
  deps.localStore.socialConnections.remove(id);
}

export function linkBrandConnection(deps: RenderApiDependencies, brand: string, network: string, connectionId: string | null): SocialConnectionsView {
  const parsedNetwork = parseWith(z.enum(SOCIAL_NETWORKS), network);
  if (connectionId === null) {
    deps.localStore.socialConnections.unlink(brand, parsedNetwork);
    return listSocialConnections(deps);
  }
  const connection = requireConnection(deps, connectionId);
  if (connection.network !== parsedNetwork) {
    throw invalid(`connection ${connection.id} is a ${connection.network} account, not ${parsedNetwork}`, connectionId);
  }
  deps.localStore.socialConnections.link({ brand, network: parsedNetwork, connectionId });
  return listSocialConnections(deps);
}

export function brandConnection(deps: RenderApiDependencies, brand: string, network: SocialNetwork): SocialConnectionRecord | null {
  const link = deps.localStore.socialConnections.linksOfBrand(brand).find((candidate) => candidate.network === network);
  return link === undefined ? null : deps.localStore.socialConnections.get(link.connectionId);
}
