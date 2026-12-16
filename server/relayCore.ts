import crypto from 'node:crypto';

export interface RelayEnvConfig {
  accessPassword?: string;
  telegramBotToken?: string;
  telegramAdminId?: string;
  sessionSecret?: string;
  allowedOrigins?: string[];
}

export interface ClaimedPasswordRecord {
  salt: string;
  hash: string;
}

export interface CoreResponse {
  status: number;
  body: Record<string, unknown>;
}

export interface ParsedImage {
  buffer: Buffer;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  extension: 'jpg' | 'png' | 'webp';
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB decoded limit
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const ALLOWED_MIME_TYPES: Record<string, ParsedImage['extension']> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// Runtime fallback signing key for ephemeral sessions when no env vars are set yet.
const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

// In-memory claimed admin scrypt hash when ACCESS_PASSWORD env var is not configured yet.
let claimedRecord: ClaimedPasswordRecord | null = null;

export function resetClaimedPasswordForTest(): void {
  claimedRecord = null;
}

export function readEnvConfig(env: NodeJS.ProcessEnv = process.env): RelayEnvConfig {
  const accessPassword = (env.ACCESS_PASSWORD || env.APP_PASSWORD || '').trim();
  const rawToken = (env.TELEGRAM_BOT_TOKEN || '').trim();
  // Strip accidental "bot" prefix if pasted as "bot123456:ABC..."
  const telegramBotToken = rawToken.replace(/^bot(?=\d+:)/i, '');
  const telegramAdminId = (env.TELEGRAM_ADMIN_ID || '').trim();
  const sessionSecret = (env.SESSION_SECRET || '').trim();
  const allowedOrigins = (env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return {
    accessPassword: accessPassword || undefined,
    telegramBotToken: telegramBotToken || undefined,
    telegramAdminId: telegramAdminId || undefined,
    sessionSecret: sessionSecret || undefined,
    allowedOrigins: allowedOrigins.length > 0 ? allowedOrigins : undefined,
  };
}

export function resolveCorsHeaders(
  requestOrigin: string | undefined,
  config: RelayEnvConfig,
): Record<string, string> {
  if (!requestOrigin || !config.allowedOrigins || config.allowedOrigins.length === 0) {
    return {};
  }
  const normalizedOrigin = requestOrigin.trim().replace(/\/+$/, '');
  if (!config.allowedOrigins.includes(normalizedOrigin)) {
    return {};
  }
  return {
    'Access-Control-Allow-Origin': normalizedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

function getSigningKey(config: RelayEnvConfig): Buffer {
  if (config.sessionSecret) {
    return crypto.createHash('sha256').update(config.sessionSecret).digest();
  }
  const seed = [config.accessPassword, config.telegramBotToken, config.telegramAdminId]
    .filter(Boolean)
    .join('|');
  if (seed) {
    return crypto.createHash('sha256').update(`shutterrelay:${seed}`).digest();
  }
  return EPHEMERAL_FALLBACK_KEY;
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPasswordScrypt(password: string, saltHex?: string): ClaimedPasswordRecord {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasswordScrypt(password: string, record: ClaimedPasswordRecord): boolean {
  const candidate = crypto.scryptSync(password, record.salt, 64);
  const expected = Buffer.from(record.hash, 'hex');
  if (candidate.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(candidate, expected);
}

export function issueSessionToken(config: RelayEnvConfig, now: number = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({
      iat: now,
      exp: now + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningKey(config))
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  config: RelayEnvConfig,
  now: number = Date.now(),
): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }
  const [payload, sig] = parts;
  if (!payload || !sig) {
    return false;
  }
  const expectedSig = crypto
    .createHmac('sha256', getSigningKey(config))
    .update(payload)
    .digest('base64url');

  const bufSig = Buffer.from(sig);
  const bufExpected = Buffer.from(expectedSig);
  if (bufSig.length !== bufExpected.length || !crypto.timingSafeEqual(bufSig, bufExpected)) {
    return false;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      exp?: number;
    };
    return typeof decoded.exp === 'number' && decoded.exp > now;
  } catch {
    return false;
  }
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader || typeof authHeader !== 'string') {
    return undefined;
  }
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim();
}

export function parseAndValidateImageBase64(rawInput: unknown): ParsedImage {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    throw new Error('Image payload is required.');
  }

  const trimmed = rawInput.trim();
  const dataUrlMatch = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);

  let mimeType: ParsedImage['mimeType'] = 'image/jpeg';
  let extension: ParsedImage['extension'] = 'jpg';
  let base64Body = '';

  if (dataUrlMatch) {
    const rawMime = dataUrlMatch[1].toLowerCase();
    extension = ALLOWED_MIME_TYPES[rawMime] || 'jpg';
    mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : (rawMime as ParsedImage['mimeType']);
    base64Body = dataUrlMatch[2].replace(/\s+/g, '');
  } else {
    throw new Error('Unsupported image format. Expected base64 JPEG, PNG, or WebP.');
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (buffer.length < 32) {
    throw new Error('Captured image is empty or corrupted.');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Captured image exceeds the 8 MB upload limit.');
  }

  return { buffer, mimeType, extension };
}

export function sanitizeCaption(input: unknown): string {
  if (typeof input !== 'string') {
    return '';
  }
  // Strip control characters except newline/tab and cap length to Telegram safe limits
  return input
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim()
    .slice(0, 200);
}

export function handleAuthStatus(config: RelayEnvConfig): CoreResponse {
  const passwordConfigured = Boolean(config.accessPassword);
  const telegramBotConfigured = Boolean(config.telegramBotToken);
  const telegramAdminConfigured = Boolean(config.telegramAdminId);

  return {
    status: 200,
    body: {
      ok: true,
      passwordMode: passwordConfigured ? 'env' : claimedRecord ? 'claimed' : 'unclaimed',
      telegramReady: telegramBotConfigured && telegramAdminConfigured,
      telegramBotConfigured,
      telegramAdminConfigured,
    },
  };
}

export function handleAuthClaim(
  body: Record<string, unknown>,
  config: RelayEnvConfig,
): CoreResponse {
  if (config.accessPassword) {
    return {
      status: 409,
      body: {
        ok: false,
        error: 'Access password is already controlled by environment variables.',
      },
    };
  }
  if (claimedRecord) {
    return {
      status: 409,
      body: {
        ok: false,
        error: 'Access password has already been set for this session.',
      },
    };
  }

  const password = typeof body.password === 'string' ? body.password.trim() : '';
  if (password.length < 4 || password.length > 128) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Passcode must be between 4 and 128 characters.',
      },
    };
  }

  claimedRecord = hashPasswordScrypt(password);
  const token = issueSessionToken(config);

  return {
    status: 201,
    body: {
      ok: true,
      token,
      passwordMode: 'claimed',
    },
  };
}

export function handleAuthLogin(
  body: Record<string, unknown>,
  config: RelayEnvConfig,
): CoreResponse {
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password) {
    return {
      status: 400,
      body: { ok: false, error: 'Please enter your access passcode.' },
    };
  }

  if (config.accessPassword) {
    const valid = timingSafeCompareStrings(password, config.accessPassword);
    if (!valid) {
      return {
        status: 401,
        body: { ok: false, error: 'Incorrect passcode.' },
      };
    }
    return {
      status: 200,
      body: {
        ok: true,
        token: issueSessionToken(config),
        passwordMode: 'env',
      },
    };
  }

  if (!claimedRecord) {
    return {
      status: 409,
      body: {
        ok: false,
        code: 'PASSCODE_NOT_SET',
        error: 'No passcode has been set yet. Create one first.',
      },
    };
  }

  if (!verifyPasswordScrypt(password, claimedRecord)) {
    return {
      status: 401,
      body: { ok: false, error: 'Incorrect passcode.' },
    };
  }

  return {
    status: 200,
    body: {
      ok: true,
      token: issueSessionToken(config),
      passwordMode: 'claimed',
    },
  };
}

export type FetchImpl = typeof fetch;

export async function handleSendPhoto(
  authHeader: string | undefined,
  body: Record<string, unknown>,
  config: RelayEnvConfig,
  fetchImpl: FetchImpl = fetch,
): Promise<CoreResponse> {
  const token = extractBearerToken(authHeader);
  if (!verifySessionToken(token, config)) {
    return {
      status: 401,
      body: { ok: false, code: 'UNAUTHORIZED', error: 'Session expired or unauthorized.' },
    };
  }

  if (!config.telegramBotToken || !config.telegramAdminId) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'TELEGRAM_NOT_CONFIGURED',
        error: 'TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_ID environment variables must be configured.',
      },
    };
  }

  let parsedImage: ParsedImage;
  try {
    parsedImage = parseAndValidateImageBase64(body.imageBase64);
  } catch (err) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'INVALID_IMAGE',
        error: err instanceof Error ? err.message : 'Invalid image payload.',
      },
    };
  }

  const caption = sanitizeCaption(body.caption);
  const seq = typeof body.seq === 'number' && Number.isFinite(body.seq) ? body.seq : undefined;

  const formData = new FormData();
  formData.append('chat_id', config.telegramAdminId);
  const blob = new Blob([new Uint8Array(parsedImage.buffer)], { type: parsedImage.mimeType });
  formData.append('photo', blob, `capture-${seq ?? Date.now()}.${parsedImage.extension}`);
  if (caption) {
    formData.append('caption', caption);
  }

  try {
    const response = await fetchImpl(
      `https://api.telegram.org/bot${encodeURIComponent(config.telegramBotToken)}/sendPhoto`,
      {
        method: 'POST',
        body: formData,
      },
    );

    const payload = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      error_code?: number;
      description?: string;
      parameters?: { retry_after?: number };
      result?: { message_id?: number };
    };

    if (response.status === 429 || payload.error_code === 429) {
      const retryAfterSeconds = payload.parameters?.retry_after ?? 3;
      return {
        status: 429,
        body: {
          ok: false,
          code: 'RATE_LIMITED',
          retryAfterSeconds,
          error: `Telegram rate limit reached. Retrying in ${retryAfterSeconds}s.`,
        },
      };
    }

    if (!response.ok || !payload.ok) {
      const desc = payload.description || 'Telegram Bot API rejected the photo upload.';
      const friendlyError = /chat not found|bot was blocked/i.test(desc)
        ? 'Admin chat not reachable. Open your bot in Telegram and send /start once, then retry.'
        : desc;
      return {
        status: 502,
        body: {
          ok: false,
          code: 'TELEGRAM_REJECTED',
          error: friendlyError,
        },
      };
    }

    return {
      status: 200,
      body: {
        ok: true,
        messageId: payload.result?.message_id ?? null,
        deliveredAt: Date.now(),
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        code: 'NETWORK_ERROR',
        error: 'Unable to reach Telegram Bot API. Will retry.',
      },
    };
  }
}

export async function handleTelegramVerify(
  authHeader: string | undefined,
  config: RelayEnvConfig,
  fetchImpl: FetchImpl = fetch,
): Promise<CoreResponse> {
  const token = extractBearerToken(authHeader);
  if (!verifySessionToken(token, config)) {
    return {
      status: 401,
      body: { ok: false, code: 'UNAUTHORIZED', error: 'Unauthorized.' },
    };
  }

  if (!config.telegramBotToken || !config.telegramAdminId) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'TELEGRAM_NOT_CONFIGURED',
        error: 'TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_ID must be set in environment variables.',
      },
    };
  }

  try {
    const res = await fetchImpl(
      `https://api.telegram.org/bot${encodeURIComponent(config.telegramBotToken)}/getMe`,
    );
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      description?: string;
      result?: { username?: string; first_name?: string };
    };
    if (!res.ok || !data.ok) {
      return {
        status: 502,
        body: {
          ok: false,
          error: data.description || 'Invalid TELEGRAM_BOT_TOKEN.',
        },
      };
    }
    return {
      status: 200,
      body: {
        ok: true,
        botUsername: data.result?.username || null,
        botName: data.result?.first_name || null,
        adminConfigured: true,
      },
    };
  } catch {
    return {
      status: 502,
      body: { ok: false, error: 'Failed to contact Telegram API.' },
    };
  }
}
