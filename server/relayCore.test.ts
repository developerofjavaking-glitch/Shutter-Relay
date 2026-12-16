import test from 'node:test';
import assert from 'node:assert/strict';
import {
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleSendPhoto,
  readEnvConfig,
  resetClaimedPasswordForTest,
  resolveCorsHeaders,
  verifySessionToken,
  type RelayEnvConfig,
} from './relayCore.ts';

// Minimal valid >32-byte JPEG base64 sample
const SAMPLE_JPEG_BYTES = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(48, 0x42),
  Buffer.from([0xff, 0xd9]),
]);
const SAMPLE_DATA_URL = `data:image/jpeg;base64,${SAMPLE_JPEG_BYTES.toString('base64')}`;

test('auth status reflects env mode when ACCESS_PASSWORD is set', () => {
  resetClaimedPasswordForTest();
  const config: RelayEnvConfig = {
    accessPassword: 'secret-pass-99',
    telegramBotToken: '123:abc',
    telegramAdminId: '99887766',
  };
  const status = handleAuthStatus(config);
  assert.equal(status.status, 200);
  assert.equal(status.body.passwordMode, 'env');
  assert.equal(status.body.telegramReady, true);
});

test('first-run passcode claim works once and locks subsequent claims', () => {
  resetClaimedPasswordForTest();
  const config: RelayEnvConfig = {};

  assert.equal(handleAuthStatus(config).body.passwordMode, 'unclaimed');

  const badClaim = handleAuthClaim({ password: '12' }, config);
  assert.equal(badClaim.status, 400);

  const claimRes = handleAuthClaim({ password: 'my-studio-pass' }, config);
  assert.equal(claimRes.status, 201);
  assert.equal(typeof claimRes.body.token, 'string');
  assert.equal(verifySessionToken(claimRes.body.token as string, config), true);

  const secondClaim = handleAuthClaim({ password: 'attacker-pass' }, config);
  assert.equal(secondClaim.status, 409);

  const wrongLogin = handleAuthLogin({ password: 'wrong' }, config);
  assert.equal(wrongLogin.status, 401);

  const goodLogin = handleAuthLogin({ password: 'my-studio-pass' }, config);
  assert.equal(goodLogin.status, 200);
});

test('env ACCESS_PASSWORD overrides claimed fallback and rejects claim', () => {
  resetClaimedPasswordForTest();
  const config: RelayEnvConfig = { accessPassword: 'env-master-password' };

  const claimAttempt = handleAuthClaim({ password: 'override' }, config);
  assert.equal(claimAttempt.status, 409);

  assert.equal(handleAuthLogin({ password: 'wrong' }, config).status, 401);
  const okLogin = handleAuthLogin({ password: 'env-master-password' }, config);
  assert.equal(okLogin.status, 200);
  assert.equal(okLogin.body.passwordMode, 'env');
});

test('sendPhoto enforces auth, validates image, and sends strictly to TELEGRAM_ADMIN_ID', async () => {
  resetClaimedPasswordForTest();
  const config: RelayEnvConfig = {
    accessPassword: 'pass-1234',
    telegramBotToken: '99999:TEST_TOKEN',
    telegramAdminId: '555444333',
  };

  const unauth = await handleSendPhoto(undefined, { imageBase64: SAMPLE_DATA_URL }, config);
  assert.equal(unauth.status, 401);

  const login = handleAuthLogin({ password: 'pass-1234' }, config);
  const bearer = `Bearer ${login.body.token as string}`;

  const badImage = await handleSendPhoto(bearer, { imageBase64: 'not-an-image' }, config);
  assert.equal(badImage.status, 400);

  let capturedUrl = '';
  let capturedChatId = '';
  const mockFetch: typeof fetch = async (url, init) => {
    capturedUrl = String(url);
    const form = init?.body as FormData;
    capturedChatId = String(form.get('chat_id'));
    return new Response(JSON.stringify({ ok: true, result: { message_id: 421 } }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const sent = await handleSendPhoto(
    bearer,
    { imageBase64: SAMPLE_DATA_URL, caption: 'Shot #1', seq: 1, chatId: 'attacker-chat-id' },
    config,
    mockFetch,
  );

  assert.equal(sent.status, 200);
  assert.equal(sent.body.messageId, 421);
  assert.equal(capturedUrl.includes('sendPhoto'), true);
  // Must ignore client chatId and strictly use TELEGRAM_ADMIN_ID
  assert.equal(capturedChatId, '555444333');
});

test('sendPhoto handles Telegram 429 rate limit cleanly for queue backoff', async () => {
  const config: RelayEnvConfig = {
    accessPassword: 'pass-1234',
    telegramBotToken: '99999:TEST_TOKEN',
    telegramAdminId: '555444333',
  };
  const login = handleAuthLogin({ password: 'pass-1234' }, config);
  const bearer = `Bearer ${login.body.token as string}`;

  const mockRateLimitFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        ok: false,
        error_code: 429,
        description: 'Too Many Requests: retry after 4',
        parameters: { retry_after: 4 },
      }),
      { status: 429, headers: { 'content-type': 'application/json' } },
    );

  const res = await handleSendPhoto(
    bearer,
    { imageBase64: SAMPLE_DATA_URL, seq: 2 },
    config,
    mockRateLimitFetch,
  );

  assert.equal(res.status, 429);
  assert.equal(res.body.code, 'RATE_LIMITED');
  assert.equal(res.body.retryAfterSeconds, 4);
});

test('readEnvConfig strips accidental bot prefix and resolveCorsHeaders enforces allowlist', () => {
  const cfg = readEnvConfig({
    TELEGRAM_BOT_TOKEN: 'bot123456:SECRET_TOKEN',
    ALLOWED_ORIGIN: 'https://my-app.netlify.app/, https://other.vercel.app',
  });
  assert.equal(cfg.telegramBotToken, '123456:SECRET_TOKEN');

  const allowed = resolveCorsHeaders('https://my-app.netlify.app', cfg);
  assert.equal(allowed['Access-Control-Allow-Origin'], 'https://my-app.netlify.app');

  const blocked = resolveCorsHeaders('https://evil.example.com', cfg);
  assert.deepEqual(blocked, {});
});

test('sendPhoto turns Telegram chat not found into actionable /start hint', async () => {
  const config: RelayEnvConfig = {
    accessPassword: 'pass-1234',
    telegramBotToken: '99999:TEST_TOKEN',
    telegramAdminId: '555444333',
  };
  const login = handleAuthLogin({ password: 'pass-1234' }, config);
  const bearer = `Bearer ${login.body.token as string}`;

  const mockChatMissing: typeof fetch = async () =>
    new Response(
      JSON.stringify({ ok: false, error_code: 400, description: 'Bad Request: chat not found' }),
      { status: 400, headers: { 'content-type': 'application/json' } },
    );

  const res = await handleSendPhoto(
    bearer,
    { imageBase64: SAMPLE_DATA_URL, seq: 1 },
    config,
    mockChatMissing,
  );
  assert.equal(res.status, 502);
  assert.match(String(res.body.error), /\/start/);
});
