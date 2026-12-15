const MCP_TOOL_PREFIX = 'MCP Tool ';
const IMAGE_MARKERS = ['generate image', 'generate_image', 'image generation', 'image-generator', 'imagen'] as const;

type JsonRecord = Record<string, unknown>;

export interface AcpPermissionContext {
  readonly isStudioTool: (name: string) => boolean;
  readonly agentDataDir: string;
  readonly allowNativeImages?: boolean;
}

interface AcpPermissionOption {
  readonly optionId: string;
  readonly kind: string;
}

function options(params: JsonRecord): AcpPermissionOption[] {
  const raw = params['options'];
  return Array.isArray(raw)
    ? raw.flatMap((option: unknown) => {
        const record = option as JsonRecord | null;
        return typeof record?.['optionId'] === 'string' ? [{ optionId: record['optionId'], kind: String(record['kind'] ?? '') }] : [];
      })
    : [];
}

function titleOf(toolCall: JsonRecord): string {
  return typeof toolCall['title'] === 'string' ? toolCall['title'] : '';
}

function isStudioMcpCall(title: string, context: AcpPermissionContext): boolean {
  return title.startsWith(MCP_TOOL_PREFIX) && context.isStudioTool(title.slice(MCP_TOOL_PREFIX.length).trim());
}

function isAgentOwnRead(kind: string, toolCall: JsonRecord, context: AcpPermissionContext): boolean {
  return kind === 'read' && JSON.stringify(toolCall).includes(context.agentDataDir);
}

function isImageGeneration(kind: string, title: string): boolean {
  const lower = title.toLowerCase();
  return kind !== 'execute' && kind !== 'edit' && kind !== 'delete' && IMAGE_MARKERS.some((marker) => lower.includes(marker));
}

export function isAllowedToolCall(toolCall: JsonRecord, context: AcpPermissionContext): boolean {
  const kind = String(toolCall['kind'] ?? '');
  const title = titleOf(toolCall);
  const nativeImages = context.allowNativeImages !== false;
  return isStudioMcpCall(title, context) || isAgentOwnRead(kind, toolCall, context) || (nativeImages && isImageGeneration(kind, title));
}

export function answerPermissionRequest(params: JsonRecord, context: AcpPermissionContext): JsonRecord {
  const toolCall = (params['toolCall'] ?? {}) as JsonRecord;
  const available = options(params);
  const allow = isAllowedToolCall(toolCall, context);
  const pick =
    available.find((option) => option.kind === (allow ? 'allow_once' : 'reject_once')) ??
    available.find((option) => option.kind.startsWith(allow ? 'allow' : 'reject'));
  return pick === undefined ? { outcome: { outcome: 'cancelled' } } : { outcome: { outcome: 'selected', optionId: pick.optionId } };
}
