import { readEnvConfig, resolveCorsHeaders } from './relayCore.js';

export function prepareVercelRequest(req, res, allowedMethod) {
  const config = readEnvConfig();
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;

  for (const [key, value] of Object.entries(resolveCorsHeaders(origin, config))) {
    res.setHeader(key, value);
  }
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return null;
  }

  if (req.method !== allowedMethod) {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return null;
  }

  const rawAuth = req.headers?.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;

  return { config, authHeader };
}

export async function parseJsonBody(req) {
  const existing = req.body;
  if (existing !== undefined && existing !== null) {
    if (typeof existing === 'string') {
      try {
        const parsed = JSON.parse(existing);
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(existing)) {
      try {
        const parsed = JSON.parse(existing.toString('utf8'));
        return parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        return {};
      }
    }
    if (typeof existing === 'object') {
      return existing;
    }
    return {};
  }

  if (!req.on || req.readableEnded) {
    return {};
  }

  const MAX_BYTES = 5 * 1024 * 1024;
  return new Promise((resolve) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk) => {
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

    req.on('end', () => {
      if (settled) return;
      settled = true;
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === 'object' ? parsed : {});
      } catch {
        resolve({});
      }
    });

    req.on('error', () => {
      if (!settled) {
        settled = true;
        resolve({});
      }
    });
  });
}
