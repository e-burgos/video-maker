import { buildStudioMcpLaunchCommand } from '@video-maker/producer-tools';

export interface ProducerMcpConfigInput {
  readonly repoRoot: string;
  readonly apiUrl: string;
  readonly project: string | null;
  readonly model: string;
  readonly accessToken?: string;
  readonly compiledEntryPath?: string;
}

export function buildProducerMcpConfigJson(input: ProducerMcpConfigInput): string {
  const launch = buildStudioMcpLaunchCommand(input);
  return JSON.stringify({
    mcpServers: {
      studio: {
        command: launch.command,
        args: launch.args,
        env: launch.env,
      },
    },
  });
}
