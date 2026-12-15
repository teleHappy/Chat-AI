import 'server-only';
import type { ZodType } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}
export const privateHeaders = { 'Cache-Control': 'private, no-store' };
export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

export function checkOrigin(request: Request) {
  const configured = process.env.CHAT_APP_ORIGIN;
  const requestUrl = new URL(request.url);
  const origin = request.headers.get('origin');
  if (origin && (configured
    ? origin === new URL(configured).origin
    : process.env.NODE_ENV !== 'production' &&
      (origin === requestUrl.origin || equivalentLoopback(origin, requestUrl)))) return;
  throw new HttpError(403, 'origin', 'Request origin is not allowed.');
}

function equivalentLoopback(origin: string, requestUrl: URL) {
  const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
  try {
    const candidate = new URL(origin);
    return loopback.has(candidate.hostname) && loopback.has(requestUrl.hostname) &&
      candidate.port === requestUrl.port && candidate.protocol === requestUrl.protocol;
  } catch { return false; }
}

export async function body<T>(request: Request, schema: ZodType<T>, limit = 128_000) {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json') || !request.body) {
    throw new HttpError(400, 'invalid_request', 'Send a JSON request.');
  }
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = '';
  while (true) {
    const next = await reader.read();
    if (next.done) break;
    bytes += next.value.byteLength;
    if (bytes > limit) {
      await reader.cancel().catch(() => undefined);
      throw new HttpError(413, 'too_large', 'This request is too large.');
    }
    raw += decoder.decode(next.value, { stream: true });
  }
  let decoded: unknown;
  try { decoded = JSON.parse(raw + decoder.decode()); }
  catch { throw new HttpError(400, 'invalid_request', 'The request could not be read.'); }
  const parsed = schema.safeParse(decoded);
  if (!parsed.success) throw new HttpError(400, 'invalid_request', 'Check the information you entered.');
  return parsed.data;
}

export function errorResponse(error: unknown) {
  if (error instanceof HttpError) return json({ code: error.code, message: error.message }, error.status);
  return json({ code: 'unavailable', message: 'Something went wrong. Please try again.' }, 503);
}
