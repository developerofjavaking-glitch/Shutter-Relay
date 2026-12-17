export const MIN_AUTO_INTERVAL_SEC = 1;
export const MAX_AUTO_INTERVAL_SEC = 300;
export const DEFAULT_AUTO_INTERVAL_SEC = 3;

export const MIN_AUTO_TARGET_COUNT = 1;
export const MAX_AUTO_TARGET_COUNT = 100;
export const DEFAULT_AUTO_TARGET_COUNT = 5;

export function clampAutoIntervalSeconds(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_AUTO_INTERVAL_SEC;
  return Math.min(MAX_AUTO_INTERVAL_SEC, Math.max(MIN_AUTO_INTERVAL_SEC, Math.round(value)));
}

export function clampAutoTargetCount(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_AUTO_TARGET_COUNT;
  return Math.min(MAX_AUTO_TARGET_COUNT, Math.max(MIN_AUTO_TARGET_COUNT, Math.round(value)));
}

export function computeAutoCountdown(nextShotAt: number, intervalMs: number, now: number): {
  remainingMs: number;
  secondsLeft: number;
  progress: number;
} {
  const safeIntervalMs = Math.max(1000, intervalMs);
  const remainingMs = Math.max(0, nextShotAt - now);
  const secondsLeft = remainingMs === 0 ? 0 : Math.ceil(remainingMs / 1000);
  const progress = Math.min(1, Math.max(0, 1 - remainingMs / safeIntervalMs));
  return { remainingMs, secondsLeft, progress };
}
