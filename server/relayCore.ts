export type {
  ClaimedPasswordRecord,
  CoreResponse,
  FetchImpl,
  ParsedImage,
  RelayEnvConfig,
} from '../api/_lib/relayCore.js';

export {
  extractBearerToken,
  handleAuthClaim,
  handleAuthLogin,
  handleAuthStatus,
  handleSendPhoto,
  handleTelegramVerify,
  issueSessionToken,
  parseAndValidateImageBase64,
  readEnvConfig,
  resetClaimedPasswordForTest,
  resolveCorsHeaders,
  sanitizeCaption,
  verifySessionToken,
} from '../api/_lib/relayCore.js';
