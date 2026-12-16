import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { REFERENCES_DIR } from './build-references';
import type { GeneratedFile } from './build-references';

export const STUDIO_GUIDE_SOURCE = 'docs/studio/como-funciona-el-studio.md';
export const STUDIO_GUIDE_MODULE = 'libs/producer-tools/src/external/studio-guide.generated.ts';

export function buildStudioGuideReferences(workspaceRoot: string): GeneratedFile[] {
  const guide = readFileSync(join(workspaceRoot, STUDIO_GUIDE_SOURCE), 'utf8');
  return [
    { relativePath: `${REFERENCES_DIR}/studio-guide.md`, contents: guide },
    { relativePath: STUDIO_GUIDE_MODULE, contents: `export const STUDIO_GUIDE = ${JSON.stringify(guide)};\n` },
  ];
}
