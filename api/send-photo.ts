import { handleSendPhoto, readEnvConfig, resolveCorsHeaders } from '../server/relayCore.ts';

interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
}
interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): { json(body: unknown): void; end(): void };
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const config = readEnvConfig();
  const rawOrigin = req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
  for (const [k, v] of Object.entries(resolveCorsHeaders(origin, config))) {
    res.setHeader(k, v);
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const result = await handleSendPhoto(authHeader, body, config);
  res.status(result.status).json(result.body);
}
