import { prepareVercelRequest } from '../_lib/http.js';
import { handleAuthStatus } from '../_lib/relayCore.js';

export default async function handler(req, res) {
  const ctx = prepareVercelRequest(req, res, 'GET');
  if (!ctx) return;
  const result = handleAuthStatus(ctx.config);
  res.status(result.status).json(result.body);
}
