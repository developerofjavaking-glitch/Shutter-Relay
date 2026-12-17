import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, Server, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { claimInitialPasscode, loginWithPasscode } from '../utils/apiClient.ts';
import { COPY, type Locale } from '../utils/i18n.ts';
import { playStudioSound } from '../utils/soundEffects.ts';
import {
  BrandLogoMark,
  IrisShutterSvg,
  LensReticleOverlaySvg,
} from './StudioMotionGraphics.tsx';

interface LockGateProps {
  locale: Locale;
  onToggleLocale: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  passwordMode: 'env' | 'claimed' | 'unclaimed';
  telegramReady: boolean;
  telegramBotConfigured: boolean;
  telegramAdminConfigured: boolean;
  statusLoading: boolean;
  statusError: string | null;
  onRetryStatus: () => void;
  apiBase: string;
  onApiBaseChange: (nextBase: string) => void;
  onUnlocked: (token: string, nextMode: 'env' | 'claimed') => void;
}

const HERO_LENS_IMG = '/src/assets/images/studio_lens_lock_1797440308434.jpg';

export function LockGate({
  locale,
  onToggleLocale,
  soundMuted,
  onToggleSound,
  passwordMode,
  telegramReady,
  telegramBotConfigured,
  telegramAdminConfigured,
  statusLoading,
  statusError,
  onRetryStatus,
  apiBase,
  onApiBaseChange,
  onUnlocked,
}: LockGateProps) {
  const t = COPY[locale];
  const isClaimMode = passwordMode === 'unclaimed';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [showRelayEndpoint, setShowRelayEndpoint] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const trimmed = password.trim();
    if (isClaimMode) {
      if (trimmed.length < 4) {
        playStudioSound('error', soundMuted);
        setErrorMessage(t.minLengthError);
        setShakeKey((k) => k + 1);
        return;
      }
      if (trimmed !== confirmPassword.trim()) {
        playStudioSound('error', soundMuted);
        setErrorMessage(t.mismatchError);
        setShakeKey((k) => k + 1);
        return;
      }
    } else if (!password) {
      playStudioSound('error', soundMuted);
      setErrorMessage(t.passcodePlaceholder);
      setShakeKey((k) => k + 1);
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = isClaimMode
        ? await claimInitialPasscode(trimmed, apiBase)
        : await loginWithPasscode(password, apiBase);

      if (!res.ok || !res.token) {
        playStudioSound('error', soundMuted);
        setErrorMessage(res.error || 'Authentication failed.');
        setShakeKey((k) => k + 1);
        setSubmitting(false);
        return;
      }

      playStudioSound('unlock', soundMuted);
      onUnlocked(res.token, res.passwordMode ?? (isClaimMode ? 'claimed' : 'env'));
    } catch {
      playStudioSound('error', soundMuted);
      setErrorMessage('Unable to reach authentication server.');
      setShakeKey((k) => k + 1);
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Minimal 3-zone header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8 border-b border-zinc-800/80">
        <span className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          <BrandLogoMark className="w-7 h-7 shrink-0" />
          <span>{t.brand}</span>
        </span>

        <nav className="flex items-center gap-4 sm:gap-6 text-sm text-zinc-400">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundMuted ? 'Enable sound effects' : 'Mute sound effects'}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] px-1 flex items-center gap-1.5 cursor-pointer"
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4 text-zinc-500" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{soundMuted ? 'Muted' : 'SFX'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleLocale}
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[44px] px-1 font-medium cursor-pointer"
          >
            {locale === 'en' ? 'বাংলা' : 'English'}
          </button>
        </nav>

        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400 whitespace-nowrap shrink-0">
          <ShieldCheck className="w-4 h-4 text-rose-500" aria-hidden="true" />
          <span>{passwordMode === 'env' ? 'Env Guard' : 'Session Guard'}</span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-10 lg:py-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch animate-studio-fade">
          {/* Left column: Passcode gate form */}
          <section className="lg:col-span-6 bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 text-xs text-zinc-400 tracking-wide mb-4">
                <Lock className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                <span>{passwordMode === 'env' ? 'ACCESS_PASSWORD' : 'Initial Passcode Setup'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {statusLoading
                    ? 'Checking Relay...'
                    : statusError
                      ? 'Relay Offline'
                      : telegramReady
                        ? 'Bot Ready'
                        : !telegramBotConfigured && !telegramAdminConfigured
                          ? 'Bot Env Pending'
                          : !telegramBotConfigured
                            ? 'Bot Token Missing'
                            : 'Admin ID Missing'}
                </span>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-3"
                style={{ textWrap: 'balance' }}
              >
                {isClaimMode ? t.lockTitleClaim : t.lockTitleEnv}
              </h1>

              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed mb-8">
                {isClaimMode ? t.lockSubtitleClaim : t.lockSubtitleEnv}
              </p>

              {statusError && (
                <div
                  role="alert"
                  className="mb-5 text-xs sm:text-sm text-amber-200 bg-amber-950/40 border border-amber-500/30 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <span>{statusError}</span>
                  <button
                    type="button"
                    onClick={onRetryStatus}
                    className="text-xs font-medium text-amber-300 hover:text-white underline underline-offset-4 shrink-0 cursor-pointer"
                  >
                    {t.retryBtn}
                  </button>
                </div>
              )}

              <form
                key={shakeKey}
                onSubmit={handleSubmit}
                className={`space-y-5 ${errorMessage ? 'animate-passcode-shake' : ''}`}
              >
                <div>
                  <label
                    htmlFor="studio-passcode"
                    className="block text-sm font-medium text-zinc-200 mb-2"
                  >
                    {t.passcodeLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="studio-passcode"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isClaimMode ? 'new-password' : 'current-password'}
                      autoFocus
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder={t.passcodePlaceholder}
                      className="w-full h-12 bg-[#09090B] border border-zinc-700/80 focus:border-rose-500 focus:outline-none rounded-xl pl-4 pr-12 text-base text-white placeholder:text-zinc-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isClaimMode && (
                  <div>
                    <label
                      htmlFor="studio-passcode-confirm"
                      className="block text-sm font-medium text-zinc-200 mb-2"
                    >
                      {t.confirmPasscodeLabel}
                    </label>
                    <input
                      id="studio-passcode-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder={t.confirmPasscodePlaceholder}
                      className="w-full h-12 bg-[#09090B] border border-zinc-700/80 focus:border-rose-500 focus:outline-none rounded-xl px-4 text-base text-white placeholder:text-zinc-500 transition-colors"
                    />
                  </div>
                )}

                {errorMessage && (
                  <p
                    role="alert"
                    className="text-sm text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-xl px-4 py-3"
                  >
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 bg-rose-600 hover:bg-rose-500 active:scale-[0.99] disabled:opacity-60 text-white font-medium rounded-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <IrisShutterSvg closed={submitting} className="w-5 h-5" />
                  <span>
                    {submitting
                      ? isClaimMode
                        ? t.claimingButton
                        : t.unlockingButton
                      : isClaimMode
                        ? t.claimButton
                        : t.unlockButton}
                  </span>
                </button>
              </form>
            </div>

            <div className="mt-8 pt-6 border-t border-zinc-800/80 space-y-3">
              <p className="text-xs text-zinc-400 leading-relaxed">{t.envTipNotice}</p>

              <div>
                <button
                  type="button"
                  onClick={() => setShowRelayEndpoint((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors py-1"
                >
                  <Server className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {showRelayEndpoint
                      ? 'Hide custom backend relay URL'
                      : 'Static host (Netlify Drop)? Set backend relay URL'}
                  </span>
                </button>

                {showRelayEndpoint && (
                  <div className="mt-2">
                    <label htmlFor="relay-url-input" className="sr-only">
                      Backend Relay URL
                    </label>
                    <input
                      id="relay-url-input"
                      type="url"
                      value={apiBase}
                      onChange={(e) => onApiBaseChange(e.target.value)}
                      placeholder="https://your-relay.vercel.app"
                      className="w-full h-10 bg-[#09090B] border border-zinc-800 focus:border-zinc-600 focus:outline-none rounded-lg px-3 text-xs font-mono text-zinc-200 placeholder:text-zinc-600"
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Right column: Hardware lens visual showcase */}
          <aside className="lg:col-span-6 rounded-2xl overflow-hidden border border-zinc-800/90 bg-[#121216] relative min-h-[280px] lg:min-h-[520px]">
            {!imgFailed ? (
              <img
                src={HERO_LENS_IMG}
                alt="Matte black manual camera lens barrel in dark studio lighting"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-black p-8">
                <div className="w-36 h-36 rounded-full border border-zinc-700 flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full border border-rose-500/60" />
                </div>
              </div>
            )}

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <LensReticleOverlaySvg />
            </div>

            <div className="absolute top-4 right-4 w-16 h-16 rounded-2xl overflow-hidden border border-zinc-700/80 bg-[#09090B]/95 shadow-xl pointer-events-none">
              <img
                src="/assets/shutter-aperture.gif"
                alt="Animated camera aperture loop"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent pointer-events-none" />

            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 space-y-4">
              <div className="rounded-xl overflow-hidden border border-zinc-800/90 bg-[#09090B]/95 px-2.5 py-2">
                <img
                  src="/assets/telegram-relay.gif"
                  alt="Animated camera to Telegram queue relay"
                  referrerPolicy="no-referrer"
                  className="w-full h-14 object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-mono text-zinc-300 tracking-wide mb-1">
                  f/0.95 · Sequential FIFO Queue · Admin-Only Bot Relay
                </p>
                <p className="text-sm text-zinc-300 max-w-md leading-relaxed">
                  {locale === 'en'
                    ? 'Rapid captures enter a resilient upload queue and transmit one-by-one directly to your private Telegram admin chat.'
                    : 'দ্রুত তোলা ছবিগুলো কিউ-তে সাজানো হয়ে একের পর এক সরাসরি আপনার প্রাইভেট টেলিগ্রাম অ্যাডমিন চ্যাটে পৌঁছে যাবে।'}
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
