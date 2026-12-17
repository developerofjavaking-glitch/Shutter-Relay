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

export type FetchImpl = typeof fetch;

export function resetClaimedPasswordForTest(): void;
export function readEnvConfig(env?: NodeJS.ProcessEnv): RelayEnvConfig;
export function resolveCorsHeaders(
  requestOrigin: string | undefined,
  config: RelayEnvConfig,
): Record<string, string>;
export function issueSessionToken(config: RelayEnvConfig, now?: number): string;
export function verifySessionToken(
  token: string | undefined | null,
  config: RelayEnvConfig,
  now?: number,
): boolean;
export function extractBearerToken(authHeader: string | undefined): string | undefined;
export function parseAndValidateImageBase64(rawInput: unknown): ParsedImage;
export function sanitizeCaption(input: unknown): string;
export function handleAuthStatus(config: RelayEnvConfig): CoreResponse;
export function handleAuthClaim(
  body: Record<string, unknown>,
  config: RelayEnvConfig,
): CoreResponse;
export function handleAuthLogin(
  body: Record<string, unknown>,
  config: RelayEnvConfig,
): CoreResponse;
export function handleSendPhoto(
  authHeader: string | undefined,
  body: Record<string, unknown>,
  config: RelayEnvConfig,
  fetchImpl?: FetchImpl,
): Promise<CoreResponse>;
export function handleTelegramVerify(
  authHeader: string | undefined,
  config: RelayEnvConfig,
  fetchImpl?: FetchImpl,
): Promise<CoreResponse>;
