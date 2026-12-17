import { parseJsonBody, prepareVercelRequest } from '../_lib/http.js';
import { handleAuthClaim } from '../_lib/relayCore.js';

export default async function handler(req, res) {
  const ctx = prepareVercelRequest(req, res, 'POST');
  if (!ctx) return;
  const body = await parseJsonBody(req);
  const result = handleAuthClaim(body, ctx.config);
  res.status(result.status).json(result.body);
}
