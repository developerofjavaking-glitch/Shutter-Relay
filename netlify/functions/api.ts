import {
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleSendPhoto,
  handleTelegramVerify,
  readEnvConfig,
  resolveCorsHeaders,
} from '../../server/relayCore.ts';

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '');

  const config = readEnvConfig();
  const corsHeaders = resolveCorsHeaders(req.headers.get('origin') ?? undefined, config);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const authHeader = req.headers.get('authorization') ?? undefined;

  let body: Record<string, unknown> = {};
  if (req.method === 'POST') {
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }
  }

  let result;
  if (req.method === 'GET' && path === '/auth/status') {
    result = handleAuthStatus(config);
  } else if (req.method === 'POST' && path === '/auth/claim') {
    result = handleAuthClaim(body, config);
  } else if (req.method === 'POST' && path === '/auth/login') {
    result = handleAuthLogin(body, config);
  } else if (req.method === 'POST' && path === '/send-photo') {
    result = await handleSendPhoto(authHeader, body, config);
  } else if (req.method === 'GET' && path === '/telegram-verify') {
    result = await handleTelegramVerify(authHeader, config);
  } else {
    result = { status: 404, body: { ok: false, error: 'Route not found.' } };
  }

  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}
