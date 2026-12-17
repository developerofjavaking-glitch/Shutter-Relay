export interface AuthStatusResponse {
  ok: boolean;
  passwordMode: 'env' | 'claimed' | 'unclaimed';
  telegramReady: boolean;
  telegramBotConfigured: boolean;
  telegramAdminConfigured: boolean;
}

export interface AuthTokenResponse {
  ok: boolean;
  token?: string;
  passwordMode?: 'env' | 'claimed';
  error?: string;
  code?: string;
}

export interface SendPhotoResponse {
  ok: boolean;
  messageId?: number | null;
  deliveredAt?: number;
  code?: string;
  retryAfterSeconds?: number;
  error?: string;
}

export interface TelegramVerifyResponse {
  ok: boolean;
  botUsername?: string | null;
  botName?: string | null;
  adminConfigured?: boolean;
  error?: string;
}

function resolveApiBase(overrideBase?: string): string {
  const raw = (overrideBase ?? import.meta.env.VITE_API_BASE_URL ?? '').trim();
  return raw.replace(/\/+$/, '');
}

export async function fetchAuthStatus(apiBase?: string): Promise<AuthStatusResponse> {
  const res = await fetch(`${resolveApiBase(apiBase)}/api/auth/status`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    throw new Error(`Status check failed (HTTP ${res.status})`);
  }
  if (!contentType.includes('application/json')) {
    throw new Error('Authentication API returned an unexpected non-JSON response.');
  }
  const data = (await res.json()) as Partial<AuthStatusResponse>;
  if (typeof data?.ok !== 'boolean' || typeof data?.telegramReady !== 'boolean') {
    throw new Error('Authentication API returned an invalid status payload.');
  }
  return data as AuthStatusResponse;
}

export async function loginWithPasscode(
  password: string,
  apiBase?: string,
): Promise<AuthTokenResponse> {
  const res = await fetch(`${resolveApiBase(apiBase)}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  return (await res.json().catch(() => ({
    ok: false,
    error: `HTTP ${res.status}`,
  }))) as AuthTokenResponse;
}

export async function claimInitialPasscode(
  password: string,
  apiBase?: string,
): Promise<AuthTokenResponse> {
  const res = await fetch(`${resolveApiBase(apiBase)}/api/auth/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  return (await res.json().catch(() => ({
    ok: false,
    error: `HTTP ${res.status}`,
  }))) as AuthTokenResponse;
}

export async function sendQueuedPhoto(
  token: string,
  payload: { imageBase64: string; caption: string; seq: number },
  apiBase?: string,
): Promise<{ status: number; data: SendPhotoResponse }> {
  const res = await fetch(`${resolveApiBase(apiBase)}/api/send-photo`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({
    ok: false,
    error: `HTTP ${res.status}`,
  }))) as SendPhotoResponse;
  return { status: res.status, data };
}

export async function verifyTelegramBot(
  token: string,
  apiBase?: string,
): Promise<TelegramVerifyResponse> {
  const res = await fetch(`${resolveApiBase(apiBase)}/api/telegram-verify`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  return (await res.json().catch(() => ({
    ok: false,
    error: `HTTP ${res.status}`,
  }))) as TelegramVerifyResponse;
}
