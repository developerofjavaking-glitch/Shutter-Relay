import {
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleSendPhoto,
  handleTelegramVerify,
  readEnvConfig,
  resolveCorsHeaders,
} from '../server/relayCore';

interface VercelReq {
  method?: string;
  url?: string;
  query?: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  readableEnded?: boolean;
  on?(event: string, listener: (...args: unknown[]) => void): void;
}

interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): VercelRes;
  json(body: unknown): void;
  end(): void;
}

function resolveApiPath(req: VercelReq): string {
  const rawQueryRoute = req.query?.__route;
  const queryRoute = Array.isArray(rawQueryRoute) ? rawQueryRoute[0] : rawQueryRoute;
  if (typeof queryRoute === 'string' && queryRoute.trim()) {
    const clean = queryRoute.replace(/^\/+/, '').replace(/\/+$/, '');
    return `/${clean}`;
  }
  const rawUrl = req.url || '/';
  const pathname = rawUrl.split('?')[0] || '/';
  const stripped = pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/+$/, '');
  return stripped || '/';
}

async function parseJsonBody(req: VercelReq): Promise<Record<string, unknown>> {
  const existing = req.body;
  if (existing !== undefined && existing !== null) {
    if (typeof existing === 'string') {
      try {
        const parsed = JSON.parse(existing);
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(existing)) {
      try {
        const parsed = JSON.parse(existing.toString('utf8'));
        return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
      } catch {
        return {};
      }
    }
    if (typeof existing === 'object') {
      return existing as Record<string, unknown>;
    }
    return {};
  }

  if (!req.on || req.readableEnded) {
    return {};
  }

  const MAX_BYTES = 5 * 1024 * 1024;
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    req.on?.('data', (chunk: unknown) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      total += buf.length;
      if (total > MAX_BYTES) {
        settled = true;
        resolve({});
        return;
      }
      chunks.push(buf);
    });

    req.on?.('end', () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {});
      } catch {
        resolve({});
      }
    });

    req.on?.('error', () => {
      if (!settled) {
        settled = true;
        resolve({});
      }
    });
  });
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const config = readEnvConfig();
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;

  for (const [key, value] of Object.entries(resolveCorsHeaders(origin, config))) {
    res.setHeader(key, value);
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  const route = resolveApiPath(req);
  const rawAuth = req.headers?.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  if (route === '/auth/status') {
    if (req.method !== 'GET') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const result = handleAuthStatus(config);
    res.status(result.status).json(result.body);
    return;
  }

  if (route === '/auth/claim') {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const body = await parseJsonBody(req);
    const result = handleAuthClaim(body, config);
    res.status(result.status).json(result.body);
    return;
  }

  if (route === '/auth/login') {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const body = await parseJsonBody(req);
    const result = handleAuthLogin(body, config);
    res.status(result.status).json(result.body);
    return;
  }

  if (route === '/send-photo') {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const body = await parseJsonBody(req);
    const result = await handleSendPhoto(authHeader, body, config);
    res.status(result.status).json(result.body);
    return;
  }

  if (route === '/telegram-verify') {
    if (req.method !== 'GET') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const result = await handleTelegramVerify(authHeader, config);
    res.status(result.status).json(result.body);
    return;
  }

  res.status(404).json({ ok: false, error: 'API route not found.' });
}
