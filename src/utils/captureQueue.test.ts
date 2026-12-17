import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSentItems,
  computeQueueStats,
  enqueueCapture,
  getNextReadyItem,
  markItemFailed,
  markItemRetryWait,
  markItemSending,
  markItemSent,
  purgeSentItem,
  removeQueuedItem,
  retryAllFailedItems,
  retryFailedItem,
  type CaptureItem,
} from './captureQueue.ts';

test('rapid burst captures enqueue sequentially and process strictly one by one', () => {
  let queue: CaptureItem[] = [];
  queue = enqueueCapture(queue, {
    id: 'a',
    previewUrl: 'blob:1',
    imageBase64: 'data:image/jpeg;base64,AAA',
    caption: 'Shot one',
    createdAt: 1000,
  });
  queue = enqueueCapture(queue, {
    id: 'b',
    previewUrl: 'blob:2',
    imageBase64: 'data:image/jpeg;base64,BBB',
    caption: 'Shot two',
    createdAt: 1050,
  });
  queue = enqueueCapture(queue, {
    id: 'c',
    previewUrl: 'blob:3',
    imageBase64: 'data:image/jpeg;base64,CCC',
    caption: '',
    createdAt: 1100,
  });

  assert.deepEqual(computeQueueStats(queue), {
    total: 3,
    waiting: 3,
    sending: 0,
    sent: 0,
    failed: 0,
  });

  const first = getNextReadyItem(queue, 1200);
  assert.equal(first?.id, 'a');
  assert.equal(first?.seq, 1);

  queue = markItemSending(queue, 'a');
  // While 'a' is sending, getNextReadyItem must return undefined so 'b' and 'c' stay waiting
  assert.equal(getNextReadyItem(queue, 1200), undefined);
  assert.deepEqual(computeQueueStats(queue), {
    total: 3,
    waiting: 2,
    sending: 1,
    sent: 0,
    failed: 0,
  });

  queue = markItemSent(queue, 'a', 777, 1500);
  const second = getNextReadyItem(queue, 1500);
  assert.equal(second?.id, 'b');
  assert.equal(second?.seq, 2);
});

test('rate-limit backoff keeps item and subsequent items waiting in FIFO order until nextRetryAt passes', () => {
  let queue: CaptureItem[] = [];
  queue = enqueueCapture(queue, {
    id: 'x',
    previewUrl: 'blob:x',
    imageBase64: 'data:image/jpeg;base64,XXX',
    caption: '',
    createdAt: 1000,
  });
  queue = enqueueCapture(queue, {
    id: 'y',
    previewUrl: 'blob:y',
    imageBase64: 'data:image/jpeg;base64,YYY',
    caption: '',
    createdAt: 1050,
  });

  queue = markItemSending(queue, 'x');
  queue = markItemRetryWait(queue, 'x', 3000, 'Rate limited', 2000);

  assert.equal(getNextReadyItem(queue, 3500), undefined);
  assert.equal(getNextReadyItem(queue, 5000)?.id, 'x');
});

test('failed items can be retried individually or in batch and sent items can be cleared', () => {
  let queue: CaptureItem[] = [];
  queue = enqueueCapture(queue, {
    id: '1',
    previewUrl: 'blob:1',
    imageBase64: 'data:image/jpeg;base64,111',
    caption: '',
  });
  queue = enqueueCapture(queue, {
    id: '2',
    previewUrl: 'blob:2',
    imageBase64: 'data:image/jpeg;base64,222',
    caption: '',
  });

  queue = markItemSending(queue, '1');
  queue = markItemSent(queue, '1', 101);
  queue = markItemSending(queue, '2');
  queue = markItemFailed(queue, '2', 'Network error');

  assert.equal(computeQueueStats(queue).failed, 1);
  queue = retryFailedItem(queue, '2');
  assert.equal(computeQueueStats(queue).waiting, 1);

  queue = markItemFailed(queue, '2', 'Offline');
  queue = retryAllFailedItems(queue);
  assert.equal(computeQueueStats(queue).waiting, 1);

  queue = removeQueuedItem(queue, '2');
  assert.equal(queue.length, 1);

  queue = clearSentItems(queue);
  assert.equal(queue.length, 0);
});

test('purgeSentItem removes sent photo immediately while explicit seq preserves numbering', () => {
  let queue: CaptureItem[] = [];
  queue = enqueueCapture(queue, {
    id: 'p1',
    previewUrl: 'data:image/jpeg;base64,AAA',
    imageBase64: 'data:image/jpeg;base64,AAA',
    caption: 'First',
    seq: 1,
  });

  queue = markItemSending(queue, 'p1');
  queue = purgeSentItem(queue, 'p1');
  assert.equal(queue.length, 0);

  queue = enqueueCapture(queue, {
    id: 'p2',
    previewUrl: 'data:image/jpeg;base64,BBB',
    imageBase64: 'data:image/jpeg;base64,BBB',
    caption: 'Second',
    seq: 2,
  });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].seq, 2);
});
