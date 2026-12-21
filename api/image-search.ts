import {
  handleImageSearchRequest,
  type ServerEnv,
} from './_lib/imageSearchCore.ts';

declare const process: { env: ServerEnv };

interface VercelRequestLike {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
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

export default async function handler(req: VercelRequestLike, res: VercelResponseLike) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let query = '';
  let provider = 'all';
  let page = 1;

  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    query = parsed.searchParams.get('q') || '';
    provider = parsed.searchParams.get('provider') || 'all';
    const rawPage = Number(parsed.searchParams.get('page') || '1');
    if (Number.isFinite(rawPage) && rawPage >= 1) page = Math.floor(rawPage);
  }
  if (!query && req.query?.q) {
    query = Array.isArray(req.query.q) ? req.query.q[0] || '' : req.query.q;
  }
  if (req.query?.provider) {
    provider = Array.isArray(req.query.provider)
      ? req.query.provider[0] || 'all'
      : req.query.provider;
  }
  if (req.query?.page) {
    const p = Number(Array.isArray(req.query.page) ? req.query.page[0] : req.query.page);
    if (Number.isFinite(p) && p >= 1) page = Math.floor(p);
  }

  const out = await handleImageSearchRequest({
    query,
    provider,
    page,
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
