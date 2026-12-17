import { prepareVercelRequest } from './_lib/http.js';
import { handleTelegramVerify } from './_lib/relayCore.js';

export default async function handler(req, res) {
  const ctx = prepareVercelRequest(req, res, 'GET');
  if (!ctx) return;
  const result = await handleTelegramVerify(ctx.authHeader, ctx.config);
  res.status(result.status).json(result.body);
}
