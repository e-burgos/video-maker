import type { RenderApiDependencies } from '../deps/render-api-dependencies';
import { createYoutubeClient } from './youtube-client';
import type { YoutubeClient } from './youtube-client';
import { createYoutubeOAuth } from './youtube-oauth';
import type { YoutubeOAuth } from './youtube-oauth';

export type YoutubeClientFactory = (channelId: string | null) => YoutubeClient;

export interface YoutubeServices {
  readonly oauth: YoutubeOAuth;
  readonly client: YoutubeClient;
  readonly clientFor: YoutubeClientFactory;
}

export function createYoutubeServices(deps: RenderApiDependencies): YoutubeServices {
  const oauth = createYoutubeOAuth(deps);
  const clientFor: YoutubeClientFactory = (channelId) => createYoutubeClient(deps, oauth.tokenSourceFor(channelId));
  return { oauth, client: clientFor(null), clientFor };
}
