import type { McpResourceRegistration } from '../mcp/studio-mcp-server';
import { STUDIO_GUIDE_URI, studioGuide } from './studio-guide';

export const STUDIO_GUIDE_RESOURCE: McpResourceRegistration = {
  name: 'studio-guide',
  uri: STUDIO_GUIDE_URI,
  title: 'Cómo funciona Video Maker Studio',
  description: 'The end-to-end guide of the studio: architecture, models, videos, social pieces, networks and this MCP',
  mimeType: 'text/markdown',
  read: () => studioGuide(),
};
