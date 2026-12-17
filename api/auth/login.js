import { parseJsonBody, prepareVercelRequest } from '../_lib/http.js';
import { handleAuthLogin } from '../_lib/relayCore.js';

export default async function handler(req, res) {
  const ctx = prepareVercelRequest(req, res, 'POST');
  if (!ctx) return;
  const body = await parseJsonBody(req);
  const result = handleAuthLogin(body, ctx.config);
  res.status(result.status).json(result.body);
}
