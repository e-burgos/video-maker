import { describe, expect, it } from 'vitest';

import { answerPermissionRequest } from './acp-permission-policy';

const OPTIONS = [
  { optionId: 'yes', kind: 'allow_once' },
  { optionId: 'always', kind: 'allow_always' },
  { optionId: 'no', kind: 'reject_once' },
];
const CONTEXT = { isStudioTool: (name: string) => name === 'create_social_piece', agentDataDir: '/home/u/.gemini/antigravity-cli' };
const ALLOWED = { outcome: { outcome: 'selected', optionId: 'yes' } };
const REJECTED = { outcome: { outcome: 'selected', optionId: 'no' } };

function answer(toolCall: Record<string, unknown>) {
  return answerPermissionRequest({ toolCall, options: OPTIONS }, CONTEXT);
}

describe('answerPermissionRequest', () => {
  it('allows the studio MCP tools once', () => {
    expect(answer({ title: 'MCP Tool create_social_piece', kind: 'execute' })).toEqual(ALLOWED);
  });

  it('rejects MCP tools of other servers', () => {
    expect(answer({ title: 'MCP Tool create_issue', kind: 'execute' })).toEqual(REJECTED);
  });

  it('allows reading the agent own catalog and the image generator', () => {
    expect(answer({ title: 'File /home/u/.gemini/antigravity-cli/mcp/studio/x.json', kind: 'read' })).toEqual(ALLOWED);
    expect(answer({ title: 'Generate image', kind: 'other' })).toEqual(ALLOWED);
  });

  it('rejects shell commands, edits and reads outside the agent folder', () => {
    expect(answer({ title: 'sips generate image.jpg', kind: 'execute' })).toEqual(REJECTED);
    expect(answer({ title: 'Write notes.md', kind: 'edit' })).toEqual(REJECTED);
    expect(answer({ title: 'File /home/u/.ssh/id_rsa', kind: 'read' })).toEqual(REJECTED);
  });

  it('rejects a shell command that a subagent of agy asks to run', () => {
    expect(
      answer({
        sessionUpdate: 'tool_call',
        name: 'run_command',
        args: { CommandLine: 'touch /tmp/marker', toolSummary: 'Create MARKER file' },
        kind: 'execute',
        title: 'touch /tmp/marker',
      }),
    ).toEqual(REJECTED);
  });

  it('rejects the agent image generator when the photos go through the API key', () => {
    expect(answerPermissionRequest({ toolCall: { title: 'Generate image', kind: 'other' }, options: OPTIONS }, { ...CONTEXT, allowNativeImages: false })).toEqual(REJECTED);
  });
});
