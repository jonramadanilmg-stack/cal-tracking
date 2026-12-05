import type { IncomingMessage, ServerResponse } from 'node:http';

export interface VercelLikeRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

export interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  json?: (payload: unknown) => void;
}

const MAX_BODY_BYTES = 16 * 1024 * 1024;

export function sendJson(res: VercelLikeResponse, statusCode: number, payload: unknown): void {
  try {
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      const statusRes = res.status(statusCode);
      if (statusRes && typeof statusRes.json === 'function') {
        statusRes.json(payload);
        return;
      }
      res.json(payload);
      return;
    }

    const body = JSON.stringify(payload);
    res.statusCode = statusCode;
    if (typeof res.setHeader === 'function') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    if (typeof res.end === 'function') {
      res.end(body);
    }
  } catch (err) {
    console.error('[sendJson error]', err);
    try {
      res.statusCode = statusCode;
      res.end(JSON.stringify(payload));
    } catch {
      // ignore secondary failure
    }
  }
}

export async function readJsonBody(req: VercelLikeRequest): Promise<Record<string, unknown>> {
  let preParsed: unknown;
  try {
    preParsed = req.body;
  } catch {
    preParsed = undefined;
  }

  if (preParsed !== undefined && preParsed !== null) {
    if (typeof preParsed === 'string') {
      try {
        const parsed = JSON.parse(preParsed);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(preParsed)) {
      try {
        const parsed = JSON.parse(preParsed.toString('utf8'));
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    }
    if (typeof preParsed === 'object') {
      return preParsed as Record<string, unknown>;
    }
    return {};
  }

  if (typeof req[Symbol.asyncIterator] !== 'function' || req.readableEnded || req.destroyed) {
    return {};
  }

  try {
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        throw new Error('Request payload exceeds maximum allowed size.');
      }
      chunks.push(buf);
    }

    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) return {};

    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
