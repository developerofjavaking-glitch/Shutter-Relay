import { useCallback, useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import {
  Aperture,
  Camera,
  Flashlight,
  Grid3X3,
  ImagePlus,
  Minus,
  Play,
  Plus,
  RefreshCw,
  Square,
  Timer,
} from 'lucide-react';
import {
  clampAutoIntervalSeconds,
  clampAutoTargetCount,
  computeAutoCountdown,
  DEFAULT_AUTO_INTERVAL_SEC,
  DEFAULT_AUTO_TARGET_COUNT,
  MAX_AUTO_INTERVAL_SEC,
  MAX_AUTO_TARGET_COUNT,
  MIN_AUTO_INTERVAL_SEC,
  MIN_AUTO_TARGET_COUNT,
} from '../utils/autoClick.ts';
import { COPY, type Locale } from '../utils/i18n.ts';
import { playStudioSound } from '../utils/soundEffects.ts';
import { FocusReticleSvg, IrisShutterSvg, RelayPipelineSvg } from './StudioMotionGraphics.tsx';

interface CameraViewfinderProps {
  locale: Locale;
  soundMuted: boolean;
  waitingCount: number;
  isSending: boolean;
  onCapture: (payload: { previewUrl: string; imageBase64: string; caption: string }) => void;
}

const SAMPLE_FRAME_URL = '/src/assets/images/sample_street_frame_1797440309077.jpg';

export function CameraViewfinder({
  locale,
  soundMuted,
  waitingCount,
  isSending,
  onCapture,
}: CameraViewfinderProps) {
  const t = COPY[locale];
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraReqIdRef = useRef(0);
  const sampleImageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraState, setCameraState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [showGrid, setShowGrid] = useState(true);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [flashTriggerKey, setFlashTriggerKey] = useState(0);
  const [shutterPressed, setShutterPressed] = useState(false);
  const [caption, setCaption] = useState('');
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [focusPoint, setFocusPoint] = useState<{ x: number; y: number; key: number } | null>(null);
  const [dispatchThumb, setDispatchThumb] = useState<{ src: string; key: number } | null>(null);
  const [sampleFailed, setSampleFailed] = useState(false);

  // Auto Click Mode state: user sets delay time (sec) and photo amount (pics)
  const [autoClickEnabled, setAutoClickEnabled] = useState(false);
  const [autoIntervalInput, setAutoIntervalInput] = useState(String(DEFAULT_AUTO_INTERVAL_SEC));
  const [autoCountInput, setAutoCountInput] = useState(String(DEFAULT_AUTO_TARGET_COUNT));
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoShotsTaken, setAutoShotsTaken] = useState(0);
  const [autoTotalShots, setAutoTotalShots] = useState(DEFAULT_AUTO_TARGET_COUNT);
  const [autoSecondsLeft, setAutoSecondsLeft] = useState(0);
  const [autoProgress, setAutoProgress] = useState(0);
  const [autoCompletedNotice, setAutoCompletedNotice] = useState(false);

  const triggerSingleCaptureRef = useRef<() => void>(() => {});
  const autoMetaRef = useRef<{
    intervalMs: number;
    targetCount: number;
    shotsTaken: number;
    nextShotAt: number;
  }>({
    intervalMs: DEFAULT_AUTO_INTERVAL_SEC * 1000,
    targetCount: DEFAULT_AUTO_TARGET_COUNT,
    shotsTaken: 0,
    nextShotAt: 0,
  });

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      const reqId = ++cameraReqIdRef.current;
      stopStream();
      setCameraState('loading');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (reqId === cameraReqIdRef.current) {
          setCameraState('unavailable');
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        // Abort if unmounted or user flipped camera again while getUserMedia was pending
        if (reqId !== cameraReqIdRef.current) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          if (video.readyState < 1) {
            await new Promise<void>((resolve) => {
              const done = () => {
                video.removeEventListener('loadedmetadata', done);
                resolve();
              };
              video.addEventListener('loadedmetadata', done, { once: true });
              window.setTimeout(done, 1200);
            });
          }
          if (reqId !== cameraReqIdRef.current) {
            stopStream();
            return;
          }
          await video.play().catch(() => undefined);
        }

        if (reqId === cameraReqIdRef.current) {
          setCameraState('ready');
        }
      } catch {
        if (reqId === cameraReqIdRef.current) {
          setCameraState('unavailable');
        }
      }
    },
    [stopStream],
  );

  useEffect(() => {
    void startCamera(facingMode);
    return () => {
      cameraReqIdRef.current += 1;
      stopStream();
    };
  }, [facingMode, startCamera, stopStream]);

  function triggerOpticalPulse(previewSrc?: string) {
    setShutterPressed(true);
    setFlashTriggerKey((k) => k + 1);
    playStudioSound('shutter', soundMuted);
    if (isSending || waitingCount > 0) {
      window.setTimeout(() => playStudioSound('queueTick', soundMuted), 95);
    }
    if (previewSrc) {
      const key = Date.now() + Math.random();
      setDispatchThumb({ src: previewSrc, key });
      window.setTimeout(() => {
        setDispatchThumb((cur) => (cur?.key === key ? null : cur));
      }, 600);
    }
    window.setTimeout(() => setShutterPressed(false), 180);
  }

  function encodeCanvasJpegUnderLimit(canvas: HTMLCanvasElement, initialQuality = 0.88): string {
    const MAX_BASE64_CHARS = 3_200_000;
    let quality = initialQuality;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_BASE64_CHARS && quality > 0.5) {
      quality = Math.max(0.5, quality - 0.12);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    return dataUrl;
  }

  function handleLiveSnap() {
    const video = videoRef.current;
    if (!video || cameraState !== 'ready' || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    const canvas = document.createElement('canvas');
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageBase64 = encodeCanvasJpegUnderLimit(canvas, 0.88);
    setCaptureError(null);
    triggerOpticalPulse(imageBase64);
    onCapture({
      previewUrl: imageBase64,
      imageBase64,
      caption,
    });
  }

  async function handleSnapSampleFrame() {
    triggerOpticalPulse();

    let img = sampleImageRef.current;
    if (!img) {
      img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = SAMPLE_FRAME_URL;
      sampleImageRef.current = img;
    }

    if (!img.complete) {
      await new Promise<void>((resolve) => {
        img!.addEventListener('load', () => resolve(), { once: true });
        img!.addEventListener('error', () => resolve(), { once: true });
      });
    }

    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 960;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    } else {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, '#18181b');
      grad.addColorStop(1, '#27272a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, 72, 0, Math.PI * 2);
      ctx.fill();
    }

    const stamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    ctx.fillStyle = 'rgba(9, 9, 11, 0.72)';
    ctx.fillRect(24, canvas.height - 64, 190, 40);
    ctx.fillStyle = '#f4f4f5';
    ctx.font = '600 18px monospace';
    ctx.fillText(stamp, 38, canvas.height - 38);

    const imageBase64 = canvas.toDataURL('image/jpeg', 0.88);
    setCaptureError(null);
    triggerOpticalPulse(imageBase64);
    onCapture({
      previewUrl: imageBase64,
      imageBase64,
      caption,
    });
  }

  triggerSingleCaptureRef.current = () => {
    if (cameraState === 'ready') {
      handleLiveSnap();
    } else {
      void handleSnapSampleFrame();
    }
  };

  const stopAutoClick = useCallback(() => {
    setAutoRunning(false);
    setAutoProgress(0);
    setAutoSecondsLeft(0);
  }, []);

  function startAutoClick() {
    const safeInterval = clampAutoIntervalSeconds(Number(autoIntervalInput));
    const safeCount = clampAutoTargetCount(Number(autoCountInput));
    setAutoIntervalInput(String(safeInterval));
    setAutoCountInput(String(safeCount));
    setAutoCompletedNotice(false);
    setAutoTotalShots(safeCount);
    setAutoShotsTaken(0);
    setAutoSecondsLeft(safeInterval);
    setAutoProgress(0);

    const intervalMs = safeInterval * 1000;
    autoMetaRef.current = {
      intervalMs,
      targetCount: safeCount,
      shotsTaken: 0,
      nextShotAt: Date.now() + intervalMs,
    };
    setAutoRunning(true);
  }

  function handleToggleAutoClickMode() {
    if (autoClickEnabled) {
      stopAutoClick();
      setAutoCompletedNotice(false);
      setAutoClickEnabled(false);
    } else {
      setAutoCompletedNotice(false);
      setAutoClickEnabled(true);
    }
  }

  function adjustInterval(delta: number) {
    const current = clampAutoIntervalSeconds(Number(autoIntervalInput));
    setAutoIntervalInput(String(clampAutoIntervalSeconds(current + delta)));
  }

  function adjustCount(delta: number) {
    const current = clampAutoTargetCount(Number(autoCountInput));
    setAutoCountInput(String(clampAutoTargetCount(current + delta)));
  }

  useEffect(() => {
    if (!autoRunning) return;

    const timer = window.setInterval(() => {
      const meta = autoMetaRef.current;
      const now = Date.now();
      const countdown = computeAutoCountdown(meta.nextShotAt, meta.intervalMs, now);

      if (now >= meta.nextShotAt) {
        meta.shotsTaken += 1;
        setAutoShotsTaken(meta.shotsTaken);
        triggerSingleCaptureRef.current();

        if (meta.shotsTaken >= meta.targetCount) {
          setAutoRunning(false);
          setAutoProgress(0);
          setAutoSecondsLeft(0);
          setAutoCompletedNotice(true);
          return;
        }

        meta.nextShotAt = Date.now() + meta.intervalMs;
        setAutoSecondsLeft(Math.ceil(meta.intervalMs / 1000));
        setAutoProgress(0);
        return;
      }

      setAutoSecondsLeft(Math.max(1, countdown.secondsLeft));
      setAutoProgress(countdown.progress);
    }, 100);

    return () => window.clearInterval(timer);
  }, [autoRunning]);

  async function compressImageFileToJpeg(file: File): Promise<string> {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = objectUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Unsupported or unreadable image file.'));
      });

      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return encodeCanvasJpegUnderLimit(canvas, 0.86);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setCaptureError(null);
    for (const file of files) {
      try {
        const compressedBase64 = await compressImageFileToJpeg(file);
        triggerOpticalPulse();
        onCapture({
          previewUrl: compressedBase64,
          imageBase64: compressedBase64,
          caption,
        });
      } catch (err) {
        setCaptureError(err instanceof Error ? err.message : 'Unable to read selected image.');
      }
    }
  }

  function handleViewfinderTap(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setFocusPoint({ x, y, key: Date.now() });
  }

  return (
    <section
      aria-label="Camera Viewfinder"
      className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-5"
    >
      {/* Viewfinder Top Telemetry Strip (unboxed, tabular) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs text-zinc-400 whitespace-nowrap">
          <img
            src="/assets/shutter-aperture.gif"
            alt=""
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded-md object-cover border border-zinc-700/80 shrink-0"
          />
          <Camera className="w-3.5 h-3.5 text-rose-500 shrink-0" aria-hidden="true" />
          <span className="font-medium text-zinc-200">{t.cameraLive}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {cameraState === 'ready'
              ? facingMode === 'environment'
                ? 'REAR'
                : 'FRONT'
              : cameraState === 'loading'
                ? 'INIT'
                : 'SAMPLE'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            aria-pressed={showGrid}
            aria-label={t.gridOverlay}
            className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              showGrid
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.gridOverlay}</span>
          </button>

          <button
            type="button"
            onClick={() => setFlashEnabled((f) => !f)}
            aria-pressed={flashEnabled}
            aria-label={t.screenFlash}
            className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              flashEnabled
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
            }`}
          >
            <Flashlight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.screenFlash}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
            }
            aria-label={t.flipCamera}
            className="min-h-[40px] px-2.5 sm:px-3 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.flipCamera}</span>
          </button>
        </div>
      </div>

      {/* Optical Frame Viewport */}
      <div
        onClick={handleViewfinderTap}
        data-testid="viewfinder-stage"
        className={`relative w-full aspect-[4/3] bg-black rounded-xl overflow-hidden border transition-colors ${
          flashEnabled ? 'border-amber-200/70' : 'border-zinc-800'
        }`}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${
            facingMode === 'user' ? '-scale-x-100' : ''
          } ${cameraState === 'ready' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        />

        {/* Unavailable / Fallback Viewfinder Stage */}
        {cameraState !== 'ready' && (
          <div className="absolute inset-0 flex flex-col justify-end">
            {!sampleFailed ? (
              <img
                src={SAMPLE_FRAME_URL}
                alt="Architectural daylight sample viewfinder frame"
                referrerPolicy="no-referrer"
                onError={() => setSampleFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-zinc-900 via-zinc-950 to-black" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/30" />
            {/* Animated optical calibration sweep */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-transparent via-rose-500/15 to-transparent pointer-events-none animate-optical-scan"
            />

            <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-md">
                <h2 className="font-display text-lg sm:text-xl font-semibold text-white mb-1">
                  {cameraState === 'loading' ? 'Starting Camera...' : t.cameraUnavailableTitle}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {t.cameraUnavailableHint}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleSnapSampleFrame();
                  }}
                  className="min-h-[44px] px-4 py-2 bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white text-xs font-medium rounded-xl transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Aperture className="w-4 h-4" aria-hidden="true" />
                  <span>{t.snapSampleFrame}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Rule-of-thirds optical grid */}
        {showGrid && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3"
          >
            <div className="border-r border-b border-white/10" />
            <div className="border-r border-b border-white/10" />
            <div className="border-b border-white/10" />
            <div className="border-r border-b border-white/10" />
            <div className="border-r border-b border-white/10" />
            <div className="border-b border-white/10" />
            <div className="border-r border-white/10" />
            <div className="border-r border-white/10" />
            <div />
          </div>
        )}

        {/* Corner framing brackets */}
        <div aria-hidden="true" className="absolute inset-3 pointer-events-none">
          <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white/40 rounded-tl-sm" />
          <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white/40 rounded-tr-sm" />
          <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white/40 rounded-bl-sm" />
          <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white/40 rounded-br-sm" />
        </div>

        {/* Tap focus reticle */}
        {focusPoint && (
          <div
            key={focusPoint.key}
            aria-hidden="true"
            style={{ left: `${focusPoint.x}%`, top: `${focusPoint.y}%` }}
            className="absolute pointer-events-none animate-focus-reticle"
          >
            <FocusReticleSvg className="w-16 h-16" />
          </div>
        )}

        {/* Optical shutter vignette snap + flash overlay */}
        {flashTriggerKey > 0 && (
          <>
            <div
              key={`vignette-${flashTriggerKey}`}
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_36%,rgba(0,0,0,0.88)_100%)] animate-shutter-vignette"
            />
            <div
              key={`flash-${flashTriggerKey}`}
              aria-hidden="true"
              className={`absolute inset-0 pointer-events-none animate-shutter-flash ${
                flashEnabled ? 'bg-amber-50' : 'bg-white'
              }`}
            />
          </>
        )}

        {/* Auto Click Live Countdown HUD */}
        {autoRunning && (
          <div
            aria-live="polite"
            data-testid="auto-click-hud"
            className="absolute top-4 left-4 z-20 rounded-xl bg-[#09090B]/90 backdrop-blur-sm border border-rose-500/40 px-3.5 py-2 flex items-center gap-3 text-xs font-mono tabular-nums text-zinc-100 pointer-events-none"
          >
            <Timer className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
            <span>
              {autoSecondsLeft}s
            </span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>
              {autoShotsTaken} / {autoTotalShots} {t.autoClickPicsUnit}
            </span>
          </div>
        )}

        {/* Flying captured frame preview dispatching toward queue */}
        {dispatchThumb && (
          <div
            key={dispatchThumb.key}
            aria-hidden="true"
            onAnimationEnd={() =>
              setDispatchThumb((cur) => (cur?.key === dispatchThumb.key ? null : cur))
            }
            className="absolute bottom-4 right-4 w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 border-white/85 shadow-2xl pointer-events-none animate-frame-dispatch"
          >
            <img src={dispatchThumb.src} alt="" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* Live Animated Camera -> Queue -> Telegram Pipeline */}
      <RelayPipelineSvg isSending={isSending} waitingCount={waitingCount} locale={locale} />

      {/* Caption & Shutter Ergonomic Control Deck */}
      <div className="space-y-4">
        {captureError && (
          <p
            role="alert"
            className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/30 rounded-xl px-3.5 py-2.5"
          >
            {captureError}
          </p>
        )}

        <div className="flex items-center gap-2.5 min-w-0">
          <label htmlFor="shot-caption" className="sr-only">
            {t.captionPlaceholder}
          </label>
          <input
            id="shot-caption"
            type="text"
            maxLength={200}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={t.captionPlaceholder}
            className="min-w-0 flex-1 h-11 bg-[#09090B] border border-zinc-800 focus:border-zinc-600 focus:outline-none rounded-xl px-3.5 text-sm text-zinc-100 placeholder:text-zinc-500"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-medium text-zinc-200 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            <span>{t.uploadPhoto}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleAutoClickMode}
              aria-pressed={autoClickEnabled}
              data-testid="auto-click-mode-toggle"
              className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                autoClickEnabled
                  ? 'bg-rose-600/15 border-rose-500/50 text-rose-200'
                  : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700/80 text-zinc-200'
              }`}
            >
              <Timer
                className={`w-4 h-4 ${autoClickEnabled ? 'text-rose-400' : 'text-zinc-400'}`}
                aria-hidden="true"
              />
              <span>{t.autoClickMode}</span>
              {autoClickEnabled && (
                <span className="font-mono tabular-nums text-zinc-300">
                  · {clampAutoIntervalSeconds(Number(autoIntervalInput))}s /{' '}
                  {clampAutoTargetCount(Number(autoCountInput))}
                </span>
              )}
            </button>

            {!autoClickEnabled && (
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs hidden sm:block">
                {t.burstHint}
              </p>
            )}
          </div>

          {/* Primary tactile shutter button (single shot, or Start/Stop when Auto Click Mode is on) */}
          <div className="flex items-center gap-3 shrink-0">
            {(isSending || waitingCount > 0) && (
              <span className="text-xs font-mono tabular-nums text-amber-400">
                {waitingCount > 0 ? `+${waitingCount} ${t.waitingLabel}` : t.sendingLabel}
              </span>
            )}
            <div className="relative flex items-center justify-center">
              {autoRunning && (
                <svg
                  viewBox="0 0 76 76"
                  aria-hidden="true"
                  className="absolute -inset-1.5 w-[76px] h-[76px] -rotate-90 pointer-events-none"
                >
                  <circle
                    cx="38"
                    cy="38"
                    r="35"
                    fill="none"
                    stroke="rgba(225,29,72,0.22)"
                    strokeWidth="3"
                  />
                  <circle
                    cx="38"
                    cy="38"
                    r="35"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 35}
                    strokeDashoffset={2 * Math.PI * 35 * (1 - autoProgress)}
                    className="transition-[stroke-dashoffset] duration-100 linear"
                  />
                </svg>
              )}
              <button
                type="button"
                onClick={() => {
                  if (autoClickEnabled) {
                    if (autoRunning) {
                      stopAutoClick();
                    } else {
                      startAutoClick();
                    }
                    return;
                  }
                  if (cameraState === 'ready') {
                    handleLiveSnap();
                  } else {
                    void handleSnapSampleFrame();
                  }
                }}
                aria-label={
                  autoClickEnabled
                    ? autoRunning
                      ? t.autoClickStop
                      : t.autoClickStart
                    : t.shutterAria
                }
                data-testid="shutter-button"
                className={`w-16 h-16 rounded-full border-4 p-1 flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-500 ${
                  autoRunning
                    ? 'border-amber-400'
                    : 'border-zinc-300'
                } ${shutterPressed ? 'scale-90' : 'hover:scale-105 active:scale-90'}`}
              >
                <span className="w-full h-full rounded-full bg-rose-600 hover:bg-rose-500 transition-colors flex items-center justify-center text-white">
                  {autoRunning ? (
                    <span className="font-mono tabular-nums text-sm font-semibold">
                      {autoSecondsLeft}s
                    </span>
                  ) : (
                    <IrisShutterSvg closed={shutterPressed} className="w-8 h-8" />
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Auto Click Mode Configuration Deck */}
        {autoClickEnabled && (
          <div
            data-testid="auto-click-panel"
            className="rounded-xl bg-[#09090B]/90 border border-zinc-800/90 p-3.5 sm:p-4 space-y-3.5 animate-queue-enter"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">{t.autoClickMode}</span>
                <span aria-hidden="true" className="mx-1.5">
                  ·
                </span>
                <span>{t.autoClickHint}</span>
              </div>
              {autoCompletedNotice && !autoRunning && (
                <span className="text-xs font-mono text-emerald-400 tabular-nums">
                  {t.autoClickDone} ({autoTotalShots} {t.autoClickPicsUnit})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Time Delay Input (seconds) */}
              <div className="rounded-xl bg-[#121216] border border-zinc-800/90 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="auto-interval-input"
                    className="text-xs font-medium text-zinc-300"
                  >
                    {t.autoClickIntervalLabel}
                  </label>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {t.autoClickSecondsUnit}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={autoRunning}
                    onClick={() => adjustInterval(-1)}
                    aria-label="Decrease delay time"
                    className="min-w-[40px] min-h-[40px] rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700/80 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <input
                    id="auto-interval-input"
                    data-testid="auto-interval-input"
                    type="number"
                    min={MIN_AUTO_INTERVAL_SEC}
                    max={MAX_AUTO_INTERVAL_SEC}
                    step={1}
                    disabled={autoRunning}
                    value={autoIntervalInput}
                    onChange={(e) => setAutoIntervalInput(e.target.value)}
                    onBlur={() =>
                      setAutoIntervalInput(
                        String(clampAutoIntervalSeconds(Number(autoIntervalInput))),
                      )
                    }
                    className="min-w-0 flex-1 h-10 bg-[#09090B] border border-zinc-800 focus:border-rose-500 focus:outline-none rounded-lg px-3 text-center text-sm font-mono tabular-nums text-white disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled={autoRunning}
                    onClick={() => adjustInterval(1)}
                    aria-label="Increase delay time"
                    className="min-w-[40px] min-h-[40px] rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700/80 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  {[2, 3, 5, 10].map((sec) => {
                    const active = Number(autoIntervalInput) === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        disabled={autoRunning}
                        onClick={() => setAutoIntervalInput(String(sec))}
                        className={`flex-1 min-h-[32px] rounded-md text-[11px] font-mono tabular-nums transition-colors cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'bg-zinc-800 text-white'
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
                        }`}
                      >
                        {sec}s
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo Amount Input (count) */}
              <div className="rounded-xl bg-[#121216] border border-zinc-800/90 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="auto-count-input"
                    className="text-xs font-medium text-zinc-300"
                  >
                    {t.autoClickAmountLabel}
                  </label>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {t.autoClickPicsUnit}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={autoRunning}
                    onClick={() => adjustCount(-1)}
                    aria-label="Decrease photo amount"
                    className="min-w-[40px] min-h-[40px] rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700/80 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <input
                    id="auto-count-input"
                    data-testid="auto-count-input"
                    type="number"
                    min={MIN_AUTO_TARGET_COUNT}
                    max={MAX_AUTO_TARGET_COUNT}
                    step={1}
                    disabled={autoRunning}
                    value={autoCountInput}
                    onChange={(e) => setAutoCountInput(e.target.value)}
                    onBlur={() =>
                      setAutoCountInput(String(clampAutoTargetCount(Number(autoCountInput))))
                    }
                    className="min-w-0 flex-1 h-10 bg-[#09090B] border border-zinc-800 focus:border-rose-500 focus:outline-none rounded-lg px-3 text-center text-sm font-mono tabular-nums text-white disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled={autoRunning}
                    onClick={() => adjustCount(1)}
                    aria-label="Increase photo amount"
                    className="min-w-[40px] min-h-[40px] rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-45 border border-zinc-700/80 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  {[3, 5, 10, 20].map((cnt) => {
                    const active = Number(autoCountInput) === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        disabled={autoRunning}
                        onClick={() => setAutoCountInput(String(cnt))}
                        className={`flex-1 min-h-[32px] rounded-md text-[11px] font-mono tabular-nums transition-colors cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'bg-zinc-800 text-white'
                            : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60'
                        }`}
                      >
                        {cnt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <div className="text-xs font-mono tabular-nums text-zinc-400">
                {autoRunning
                  ? `${autoShotsTaken} / ${autoTotalShots} ${t.autoClickPicsUnit} · ${autoSecondsLeft}s`
                  : `${clampAutoIntervalSeconds(Number(autoIntervalInput))} ${t.autoClickSecondsUnit} × ${clampAutoTargetCount(Number(autoCountInput))} ${t.autoClickPicsUnit}`}
              </div>

              <button
                type="button"
                data-testid="auto-click-action-btn"
                onClick={() => {
                  if (autoRunning) {
                    stopAutoClick();
                  } else {
                    startAutoClick();
                  }
                }}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  autoRunning
                    ? 'bg-zinc-800 hover:bg-zinc-700 text-white border border-zinc-600'
                    : 'bg-rose-600 hover:bg-rose-500 text-white'
                }`}
              >
                {autoRunning ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>{t.autoClickStop}</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>{t.autoClickStart}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
