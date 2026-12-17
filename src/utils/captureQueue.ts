export type CaptureStatus = 'waiting' | 'sending' | 'sent' | 'failed';

export interface CaptureItem {
  id: string;
  seq: number;
  previewUrl: string;
  imageBase64: string;
  caption: string;
  createdAt: number;
  status: CaptureStatus;
  attempts: number;
  nextRetryAt?: number;
  errorMessage?: string;
  telegramMessageId?: number | null;
  sentAt?: number;
}

export interface NewCaptureInput {
  id: string;
  previewUrl: string;
  imageBase64: string;
  caption: string;
  seq?: number;
  createdAt?: number;
}

export interface QueueStats {
  total: number;
  waiting: number;
  sending: number;
  sent: number;
  failed: number;
}

export function enqueueCapture(
  queue: readonly CaptureItem[],
  input: NewCaptureInput,
): CaptureItem[] {
  const maxSeq = queue.reduce((max, item) => (item.seq > max ? item.seq : max), 0);
  const nextItem: CaptureItem = {
    id: input.id,
    seq: input.seq ?? maxSeq + 1,
    previewUrl: input.previewUrl,
    imageBase64: input.imageBase64,
    caption: input.caption.trim().slice(0, 200),
    createdAt: input.createdAt ?? Date.now(),
    status: 'waiting',
    attempts: 0,
  };
  return [...queue, nextItem];
}

export function getNextReadyItem(
  queue: readonly CaptureItem[],
  now: number = Date.now(),
): CaptureItem | undefined {
  // Enforce strict sequential one-at-a-time Telegram delivery
  const isAlreadySending = queue.some((item) => item.status === 'sending');
  if (isAlreadySending) {
    return undefined;
  }
  const firstWaiting = queue.find((item) => item.status === 'waiting');
  if (!firstWaiting) {
    return undefined;
  }
  if (firstWaiting.nextRetryAt !== undefined && firstWaiting.nextRetryAt > now) {
    return undefined;
  }
  return firstWaiting;
}

export function markItemSending(queue: readonly CaptureItem[], id: string): CaptureItem[] {
  return queue.map((item) =>
    item.id === id
      ? {
          ...item,
          status: 'sending',
          attempts: item.attempts + 1,
          nextRetryAt: undefined,
          errorMessage: undefined,
        }
      : item,
  );
}

export function markItemSent(
  queue: readonly CaptureItem[],
  id: string,
  telegramMessageId: number | null,
  sentAt: number = Date.now(),
): CaptureItem[] {
  return queue.map((item) =>
    item.id === id
      ? {
          ...item,
          status: 'sent',
          telegramMessageId,
          sentAt,
          nextRetryAt: undefined,
          errorMessage: undefined,
        }
      : item,
  );
}

export function markItemRetryWait(
  queue: readonly CaptureItem[],
  id: string,
  retryAfterMs: number,
  errorMessage: string,
  now: number = Date.now(),
): CaptureItem[] {
  return queue.map((item) =>
    item.id === id
      ? {
          ...item,
          status: 'waiting',
          nextRetryAt: now + Math.max(500, retryAfterMs),
          errorMessage,
        }
      : item,
  );
}

export function markItemFailed(
  queue: readonly CaptureItem[],
  id: string,
  errorMessage: string,
): CaptureItem[] {
  return queue.map((item) =>
    item.id === id
      ? {
          ...item,
          status: 'failed',
          nextRetryAt: undefined,
          errorMessage,
        }
      : item,
  );
}

export function retryFailedItem(queue: readonly CaptureItem[], id: string): CaptureItem[] {
  return queue.map((item) =>
    item.id === id && item.status === 'failed'
      ? {
          ...item,
          status: 'waiting',
          nextRetryAt: undefined,
          errorMessage: undefined,
        }
      : item,
  );
}

export function retryAllFailedItems(queue: readonly CaptureItem[]): CaptureItem[] {
  return queue.map((item) =>
    item.status === 'failed'
      ? {
          ...item,
          status: 'waiting',
          nextRetryAt: undefined,
          errorMessage: undefined,
        }
      : item,
  );
}

export function removeQueuedItem(queue: readonly CaptureItem[], id: string): CaptureItem[] {
  return queue.filter((item) => !(item.id === id && item.status !== 'sending'));
}

export function clearSentItems(queue: readonly CaptureItem[]): CaptureItem[] {
  return queue.filter((item) => item.status !== 'sent');
}

/**
 * Scrubs image payload references and immediately removes the sent photo from the queue.
 */
export function purgeSentItem(queue: readonly CaptureItem[], id: string): CaptureItem[] {
  return queue
    .map((item) =>
      item.id === id
        ? { ...item, previewUrl: '', imageBase64: '', caption: '' }
        : item,
    )
    .filter((item) => item.id !== id);
}

export function computeQueueStats(queue: readonly CaptureItem[]): QueueStats {
  let waiting = 0;
  let sending = 0;
  let sent = 0;
  let failed = 0;

  for (const item of queue) {
    if (item.status === 'waiting') waiting += 1;
    else if (item.status === 'sending') sending += 1;
    else if (item.status === 'sent') sent += 1;
    else if (item.status === 'failed') failed += 1;
  }

  return {
    total: queue.length,
    waiting,
    sending,
    sent,
    failed,
  };
}
