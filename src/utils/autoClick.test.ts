import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAutoIntervalSeconds,
  clampAutoTargetCount,
  computeAutoCountdown,
  DEFAULT_AUTO_INTERVAL_SEC,
  DEFAULT_AUTO_TARGET_COUNT,
} from './autoClick.ts';

test('clampAutoIntervalSeconds enforces bounds and falls back cleanly', () => {
  assert.equal(clampAutoIntervalSeconds(Number.NaN), DEFAULT_AUTO_INTERVAL_SEC);
  assert.equal(clampAutoIntervalSeconds(0), 1);
  assert.equal(clampAutoIntervalSeconds(-5), 1);
  assert.equal(clampAutoIntervalSeconds(4.6), 5);
  assert.equal(clampAutoIntervalSeconds(999), 300);
});

test('clampAutoTargetCount enforces bounds and falls back cleanly', () => {
  assert.equal(clampAutoTargetCount(Number.NaN), DEFAULT_AUTO_TARGET_COUNT);
  assert.equal(clampAutoTargetCount(0), 1);
  assert.equal(clampAutoTargetCount(7.2), 7);
  assert.equal(clampAutoTargetCount(250), 100);
});

test('computeAutoCountdown reports accurate seconds and normalized progress', () => {
  const mid = computeAutoCountdown(13000, 4000, 11000);
  assert.equal(mid.remainingMs, 2000);
  assert.equal(mid.secondsLeft, 2);
  assert.equal(mid.progress, 0.5);

  const done = computeAutoCountdown(13000, 4000, 13500);
  assert.equal(done.remainingMs, 0);
  assert.equal(done.secondsLeft, 0);
  assert.equal(done.progress, 1);
});
