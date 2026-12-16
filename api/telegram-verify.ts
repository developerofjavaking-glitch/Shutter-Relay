import { handleTelegramVerify, readEnvConfig, resolveCorsHeaders } from '../server/relayCore.ts';

interface VercelReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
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
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }
  const rawAuth = req.headers.authorization;
  const authHeader = Array.isArray(rawAuth) ? rawAuth[0] : rawAuth;
  const result = await handleTelegramVerify(authHeader, config);
  res.status(result.status).json(result.body);
}
