import {
  handleImageImportRequest,
  type ImportImagePayload,
  type ServerEnv,
} from './_lib/imageSearchCore.js';

declare const process: { env: ServerEnv };

interface VercelRequestLike {
  method?: string;
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  [Symbol.asyncIterator](): AsyncIterableIterator<Uint8Array | string>;
}

interface VercelResponseLike {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
}

function readHeader(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string | undefined {
  const val = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(val) ? val[0] : val;
}

async function readJsonBody(req: VercelRequestLike): Promise<ImportImagePayload> {
  if (req.body && typeof req.body === 'object') {
    return req.body as ImportImagePayload;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body) as ImportImagePayload;
  }
  const chunks: string[] = [];
  const decoder = new TextDecoder();
  for await (const chunk of req) {
    if (typeof chunk === 'string') chunks.push(chunk);
    else chunks.push(decoder.decode(chunk, { stream: true }));
  }
  chunks.push(decoder.decode());
  const raw = chunks.join('').trim();
  return raw ? (JSON.parse(raw) as ImportImagePayload) : ({} as ImportImagePayload);
}

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let payload: ImportImagePayload;
  try {
    payload = await readJsonBody(req);
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Invalid JSON request body.' }));
    return;
  }

  const out = await handleImageImportRequest({
    payload,
    authHeader: readHeader(req.headers, 'authorization'),
    env: process.env,
  });

  res.statusCode = out.status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  if (out.headers) {
    for (const [k, v] of Object.entries(out.headers)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(out.body));
}
