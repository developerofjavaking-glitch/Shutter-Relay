import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, Volume2, VolumeX } from 'lucide-react';
import { CameraViewfinder } from './components/CameraViewfinder.tsx';
import { LockGate } from './components/LockGate.tsx';
import { QueuePanel } from './components/QueuePanel.tsx';
import { BrandLogoMark } from './components/StudioMotionGraphics.tsx';
import { playStudioSound, preloadStudioSounds } from './utils/soundEffects.ts';
import {
  fetchAuthStatus,
  sendQueuedPhoto,
  verifyTelegramBot,
  type AuthStatusResponse,
} from './utils/apiClient.ts';
import {
  clearSentItems,
  computeQueueStats,
  enqueueCapture,
  getNextReadyItem,
  markItemFailed,
  markItemRetryWait,
  markItemSending,
  purgeSentItem,
  removeQueuedItem,
  retryAllFailedItems,
  retryFailedItem,
  type CaptureItem,
} from './utils/captureQueue.ts';
import { COPY, type Locale } from './utils/i18n.ts';
import { purgePhotoFromBrowserStorage } from './utils/storageCleanup.ts';

export default function App() {
  const [locale, setLocale] = useState<Locale>('en');
  const [apiBase, setApiBase] = useState('');
  const [statusLoading, setStatusLoading] = useState(true);
  const [initialCheckDone, setInitialCheckDone] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse>({
    ok: true,
    passwordMode: 'env',
    telegramReady: false,
    telegramBotConfigured: false,
    telegramAdminConfigured: false,
  });

  // Bearer token kept strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState(false);
  const [mobileTab, setMobileTab] = useState<'camera' | 'queue'>('camera');

  const [queue, setQueue] = useState<CaptureItem[]>([]);
  const [deliveredCount, setDeliveredCount] = useState(0);
  const [lastDelivered, setLastDelivered] = useState<{
    seq: number;
    messageId: number | null;
  } | null>(null);
  const [tick, setTick] = useState(0);
  const [statusError, setStatusError] = useState<string | null>(null);
  const nextSeqRef = useRef(1);
  const workerBusyRef = useRef(false);
  const pacingTimerRef = useRef<number | null>(null);
  const soundMutedRef = useRef(soundMuted);
  soundMutedRef.current = soundMuted;

  const t = COPY[locale];

  useEffect(() => {
    preloadStudioSounds();
  }, []);

  const loadStatus = useCallback(async (base: string) => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const status = await fetchAuthStatus(base);
      setAuthStatus(status);
    } catch (err) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      setStatusError(
        base.trim()
          ? `Could not reach the configured backend relay URL${detail}.`
          : `Authentication server is currently unreachable${detail}.`,
      );
    } finally {
      setStatusLoading(false);
      setInitialCheckDone(true);
    }
  }, []);

  useEffect(() => {
    const trimmed = apiBase.trim();
    if (!trimmed) {
      void loadStatus('');
      return;
    }
    if (!/^https?:\/\/.+/i.test(trimmed)) {
      return;
    }
    const timer = window.setTimeout(() => {
      void loadStatus(trimmed);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [apiBase, loadStatus]);

  useEffect(() => {
    if (!authToken || !authStatus.telegramReady) {
      setBotUsername(null);
      return;
    }
    let cancelled = false;
    void verifyTelegramBot(authToken, apiBase)
      .then((res) => {
        if (!cancelled && res.ok && res.botUsername) {
          setBotUsername(res.botUsername);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authToken, authStatus.telegramReady, apiBase]);

  // Periodically nudge queue worker when rate-limited waiting items have a future nextRetryAt
  useEffect(() => {
    const waitingWithDelay = queue.find(
      (item) => item.status === 'waiting' && item.nextRetryAt !== undefined,
    );
    if (!waitingWithDelay?.nextRetryAt) return;

    const delayMs = Math.max(250, waitingWithDelay.nextRetryAt - Date.now() + 50);
    const timer = window.setTimeout(() => setTick((v) => v + 1), delayMs);
    return () => window.clearTimeout(timer);
  }, [queue]);

  // Sequential FIFO queue processor: sends one photo at a time gently to Telegram
  useEffect(() => {
    if (!authToken || workerBusyRef.current) return;

    const nextItem = getNextReadyItem(queue, Date.now());
    if (!nextItem) return;

    workerBusyRef.current = true;
    setQueue((prev) => markItemSending(prev, nextItem.id));

    void (async () => {
      try {
        const { status, data } = await sendQueuedPhoto(
          authToken,
          {
            imageBase64: nextItem.imageBase64,
            caption: nextItem.caption,
            seq: nextItem.seq,
          },
          apiBase,
        );

        if (status === 401) {
          setQueue((prev) => markItemFailed(prev, nextItem.id, data.error || 'Session expired.'));
          setAuthToken(null);
          return;
        }

        if (status === 429 && data.retryAfterSeconds) {
          setQueue((prev) =>
            markItemRetryWait(
              prev,
              nextItem.id,
              (data.retryAfterSeconds ?? 3) * 1000,
              data.error || 'Rate limited',
            ),
          );
          return;
        }

        if (!data.ok) {
          setQueue((prev) =>
            markItemFailed(prev, nextItem.id, data.error || 'Failed to send photo.'),
          );
          return;
        }

        void purgePhotoFromBrowserStorage(nextItem.id, nextItem.previewUrl);

        setQueue((prev) => purgeSentItem(prev, nextItem.id));
        setDeliveredCount((c) => c + 1);
        setLastDelivered({ seq: nextItem.seq, messageId: data.messageId ?? null });
        playStudioSound('telegramSent', soundMutedRef.current);
      } catch {
        setQueue((prev) =>
          markItemFailed(prev, nextItem.id, 'Network error while sending to Telegram.'),
        );
      } finally {
        // Gentle 350ms pacing before picking up the next queued shot
        if (pacingTimerRef.current !== null) {
          window.clearTimeout(pacingTimerRef.current);
        }
        pacingTimerRef.current = window.setTimeout(() => {
          pacingTimerRef.current = null;
          workerBusyRef.current = false;
          setTick((v) => v + 1);
        }, 350);
      }
    })();
  }, [queue, authToken, apiBase, tick]);

  useEffect(() => {
    return () => {
      if (pacingTimerRef.current !== null) {
        window.clearTimeout(pacingTimerRef.current);
      }
    };
  }, []);

  function handleCapture(payload: { previewUrl: string; imageBase64: string; caption: string }) {
    const id =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const seq = nextSeqRef.current;
    nextSeqRef.current += 1;

    setQueue((prev) =>
      enqueueCapture(prev, {
        id,
        previewUrl: payload.previewUrl,
        imageBase64: payload.imageBase64,
        caption: payload.caption,
        seq,
      }),
    );
  }

  function handleLock() {
    setAuthToken(null);
  }

  const stats = computeQueueStats(queue);

  if (!initialCheckDone && statusLoading && !authToken) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-400 flex items-center justify-center text-sm">
        <span>Loading ShutterRelay...</span>
      </div>
    );
  }

  return (
    <>
      {!authToken ? (
        <LockGate
          locale={locale}
          onToggleLocale={() => setLocale((l) => (l === 'en' ? 'bn' : 'en'))}
          soundMuted={soundMuted}
          onToggleSound={() => setSoundMuted((m) => !m)}
          passwordMode={authStatus.passwordMode}
          telegramReady={authStatus.telegramReady}
          telegramBotConfigured={authStatus.telegramBotConfigured}
          telegramAdminConfigured={authStatus.telegramAdminConfigured}
          statusLoading={statusLoading}
          statusError={statusError}
          onRetryStatus={() => void loadStatus(apiBase)}
          apiBase={apiBase}
          onApiBaseChange={setApiBase}
          onUnlocked={(token, nextMode) => {
            setAuthToken(token);
            setAuthStatus((prev) => ({ ...prev, passwordMode: nextMode }));
          }}
        />
      ) : (
        <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
          {/* Strict 3-zone Top Bar Contract */}
          <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-8 border-b border-zinc-800/80">
            {/* Zone 1: Single text wordmark with brand logo */}
            <span className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
              <BrandLogoMark className="w-7 h-7 shrink-0" />
              <span>{t.brand}</span>
            </span>

            {/* Zone 2: Clean single-line nav controls */}
            <nav className="flex items-center gap-3 sm:gap-7 text-xs sm:text-sm text-zinc-400">
              <button
                type="button"
                onClick={() => setSoundMuted((m) => !m)}
                aria-label={soundMuted ? 'Enable sound effects' : 'Mute sound effects'}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px] px-1 flex items-center gap-1.5 cursor-pointer"
              >
                {soundMuted ? (
                  <VolumeX className="w-4 h-4 text-zinc-500" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-rose-400" aria-hidden="true" />
                )}
                <span>{soundMuted ? 'Muted' : 'SFX'}</span>
              </button>
              <button
                type="button"
                onClick={() => setLocale((l) => (l === 'en' ? 'bn' : 'en'))}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px] px-1 cursor-pointer"
              >
                {locale === 'en' ? 'বাংলা' : 'English'}
              </button>
            </nav>

            {/* Zone 3: Single primary Lock action */}
            <button
              type="button"
              onClick={handleLock}
              className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-medium text-zinc-100 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
              <span>{t.lockAction}</span>
            </button>
          </header>

          {/* Studio Main Workspace */}
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 animate-studio-fade">
            {/* Mobile Viewfinder / Queue segmented switcher */}
            <div className="lg:hidden grid grid-cols-2 gap-1 p-1 bg-[#121216] border border-zinc-800/90 rounded-xl">
              <button
                type="button"
                onClick={() => setMobileTab('camera')}
                className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mobileTab === 'camera'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.navCamera}
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('queue')}
                className={`min-h-[44px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                  mobileTab === 'queue'
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {t.navQueue} ({stats.total})
              </button>
            </div>
            {/* Telegram Configuration / Connection Banner */}
            {!authStatus.telegramReady ? (
              <div
                role="status"
                className="rounded-xl bg-amber-950/35 border border-amber-500/30 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-amber-200"
              >
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>{t.telegramMissingBanner}</span>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs text-zinc-400 px-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  <span className="text-zinc-300 font-medium">{t.telegramReadyText}</span>
                  {botUsername && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-zinc-400">@{botUsername}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Admin ID locked</span>
                </div>
              </div>
            )}

            {/* Desktop 2-column studio / Mobile tabbed panels */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className={`lg:col-span-7 ${mobileTab === 'camera' ? 'block' : 'hidden lg:block'}`}>
                <CameraViewfinder
                  locale={locale}
                  soundMuted={soundMuted}
                  waitingCount={stats.waiting}
                  isSending={stats.sending > 0}
                  onCapture={handleCapture}
                />
              </div>

              <div className={`lg:col-span-5 ${mobileTab === 'queue' ? 'block' : 'hidden lg:block'}`}>
                <QueuePanel
                  locale={locale}
                  items={queue}
                  deliveredCount={deliveredCount}
                  lastDelivered={lastDelivered}
                  onRetryItem={(id) => setQueue((prev) => retryFailedItem(prev, id))}
                  onRetryAll={() => setQueue((prev) => retryAllFailedItems(prev))}
                  onRemoveItem={(id) => setQueue((prev) => removeQueuedItem(prev, id))}
                  onClearSent={() => {
                    setQueue((prev) => clearSentItems(prev));
                    setDeliveredCount(0);
                    setLastDelivered(null);
                  }}
                />
              </div>
            </div>
          </main>
        </div>
      )}
    </>
  );
}
