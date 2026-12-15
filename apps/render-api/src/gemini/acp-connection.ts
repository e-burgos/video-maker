import { spawn } from 'node:child_process';

type JsonRecord = Record<string, unknown>;

export interface AcpNotification {
  readonly method: string;
  readonly params: JsonRecord;
}

export interface AcpConnection {
  readonly call: (method: string, params: JsonRecord) => Promise<JsonRecord>;
  readonly notify: (method: string, params: JsonRecord) => void;
  readonly close: () => void;
  readonly exited: Promise<number | null>;
}

export interface AcpHandlers {
  readonly onNotification: (notification: AcpNotification) => void;
  readonly onRequest: (method: string, params: JsonRecord) => JsonRecord | null;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseLine(line: string): JsonRecord | null {
  try {
    const parsed: unknown = JSON.parse(line);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export class AcpRequestError extends Error {
  constructor(
    readonly method: string,
    readonly detail: string,
  ) {
    super(`${method}: ${detail}`);
  }
}

export function openAcpConnection(binary: string, args: readonly string[], cwd: string, handlers: AcpHandlers): AcpConnection {
  const child = spawn(binary, [...args], { cwd, stdio: ['pipe', 'pipe', 'pipe'] });
  const pending = new Map<number, { resolve: (value: JsonRecord) => void; reject: (error: Error) => void }>();
  let nextId = 0;
  let buffer = '';

  function write(message: JsonRecord): void {
    if (!child.stdin.destroyed) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...message })}\n`);
    }
  }

  function handleMessage(message: JsonRecord): void {
    const id = message['id'];
    const method = message['method'];
    if (typeof method === 'string' && id !== undefined) {
      const params = isRecord(message['params']) ? message['params'] : {};
      const result = handlers.onRequest(method, params);
      write(result === null ? { id, error: { code: -32601, message: `${method} is not supported by the studio` } } : { id, result });
      return;
    }
    if (typeof method === 'string') {
      handlers.onNotification({ method, params: isRecord(message['params']) ? message['params'] : {} });
      return;
    }
    if (typeof id === 'number' && pending.has(id)) {
      const waiter = pending.get(id);
      pending.delete(id);
      const error = message['error'];
      if (isRecord(error)) {
        waiter?.reject(new AcpRequestError(String(id), typeof error['message'] === 'string' ? error['message'] : 'ACP error'));
      } else {
        waiter?.resolve(isRecord(message['result']) ? message['result'] : {});
      }
    }
  }

  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk: string) => {
    buffer += chunk;
    let newline = buffer.indexOf('\n');
    while (newline >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line !== '') {
        const parsed = parseLine(line);
        if (parsed !== null) {
          handleMessage(parsed);
        }
      }
      newline = buffer.indexOf('\n');
    }
  });
  child.stderr.resume();

  const exited = new Promise<number | null>((resolve) => {
    child.on('close', (code) => {
      for (const waiter of pending.values()) {
        waiter.reject(new AcpRequestError('process', 'agy terminó antes de responder'));
      }
      pending.clear();
      resolve(code);
    });
    child.on('error', () => resolve(null));
  });

  return {
    call: (method, params) =>
      new Promise((resolve, reject) => {
        nextId += 1;
        pending.set(nextId, { resolve, reject: (error) => reject(new AcpRequestError(method, error.message)) });
        write({ id: nextId, method, params });
      }),
    notify: (method, params) => write({ method, params }),
    close: () => {
      child.stdin.end();
      child.kill('SIGTERM');
    },
    exited,
  };
}
