import {
  AlertCircle,
  Clock,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { computeQueueStats, type CaptureItem } from '../utils/captureQueue.ts';
import { COPY, type Locale } from '../utils/i18n.ts';
import { AnimatedCheckSvg, QueueEmptySvg } from './StudioMotionGraphics.tsx';

interface QueuePanelProps {
  locale: Locale;
  items: CaptureItem[];
  onRetryItem: (id: string) => void;
  onRetryAll: () => void;
  onRemoveItem: (id: string) => void;
  onClearSent: () => void;
}

export function QueuePanel({
  locale,
  items,
  onRetryItem,
  onRetryAll,
  onRemoveItem,
  onClearSent,
}: QueuePanelProps) {
  const t = COPY[locale];
  const stats = computeQueueStats(items);

  return (
    <section
      aria-label={t.queueTitle}
      data-testid="queue-panel"
      className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-4 sm:p-6 flex flex-col h-full min-h-[420px]"
    >
      {/* Header & clean unboxed tabular summary */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">{t.queueTitle}</h2>
          <div className="flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums mt-1">
            <span className={stats.sending > 0 ? 'text-rose-400' : ''}>
              {stats.sending} {t.sendingLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className={stats.waiting > 0 ? 'text-amber-400' : ''}>
              {stats.waiting} {t.waitingLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span className={stats.sent > 0 ? 'text-emerald-400' : ''}>
              {stats.sent} {t.sentLabel}
            </span>
            {stats.failed > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-rose-400">
                  {stats.failed} {t.failedLabel}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {stats.failed > 0 && (
            <button
              type="button"
              onClick={onRetryAll}
              className="min-h-[36px] px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.retryAllBtn}</span>
            </button>
          )}
          {stats.sent > 0 && (
            <button
              type="button"
              onClick={onClearSent}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-zinc-400 hover:text-white hover:bg-zinc-800/70 transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.clearSentBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Animated Relay GIF during active queue transfer */}
      {(stats.sending > 0 || stats.waiting > 0) && (
        <div className="mt-3 rounded-xl overflow-hidden border border-zinc-800 bg-[#09090B] px-3 py-1.5">
          <img
            src="/assets/telegram-relay.gif"
            alt="Transmitting photo queue to Telegram admin"
            referrerPolicy="no-referrer"
            className="w-full h-11 object-contain"
          />
        </div>
      )}

      {/* Queue List */}
      <div className="flex-1 overflow-y-auto pt-4 space-y-3 max-h-[540px] pr-1">
        {items.length === 0 ? (
          <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center px-6 py-10">
            <QueueEmptySvg />
            <h3 className="font-display text-base font-medium text-zinc-200 mb-1.5">
              {t.queueEmptyTitle}
            </h3>
            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">{t.queueEmptyBody}</p>
          </div>
        ) : (
          items.map((item) => {
            const timeLabel = new Date(item.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            return (
              <article
                key={item.id}
                data-testid={`queue-item-${item.seq}`}
                data-status={item.status}
                className="animate-queue-enter relative overflow-hidden rounded-xl bg-[#09090B] border border-zinc-800/90 p-3 flex items-center gap-3.5"
              >
                {/* Thumbnail */}
                <img
                  src={item.previewUrl}
                  alt={`Capture frame #${item.seq}`}
                  className="w-14 h-14 rounded-lg object-cover bg-zinc-900 shrink-0"
                />

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-400">
                    <span className="text-zinc-200 font-semibold">#{item.seq}</span>
                    <span aria-hidden="true">·</span>
                    <span>{timeLabel}</span>
                    {item.telegramMessageId && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>msg {item.telegramMessageId}</span>
                      </>
                    )}
                  </div>

                  {item.caption && (
                    <p className="text-xs text-zinc-300 truncate mt-0.5">{item.caption}</p>
                  )}

                  {/* Explicit semantic status with icon + text (never hue-only) */}
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                    {item.status === 'sending' && (
                      <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
                        <Send className="w-3.5 h-3.5 animate-plane-float" aria-hidden="true" />
                        <span>{t.sendingLabel}...</span>
                      </span>
                    )}
                    {item.status === 'waiting' && (
                      <span className="inline-flex items-center gap-1.5 text-amber-400 font-medium">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {item.errorMessage ? `${t.rateLimitNote}` : t.waitingLabel}
                        </span>
                      </span>
                    )}
                    {item.status === 'sent' && (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                        <AnimatedCheckSvg className="w-4 h-4" />
                        <span>{t.sentLabel}</span>
                      </span>
                    )}
                    {item.status === 'failed' && (
                      <span className="inline-flex items-start gap-1.5 text-rose-400 leading-snug">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="line-clamp-2">{item.errorMessage || t.failedLabel}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1 shrink-0">
                  {item.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => onRetryItem(item.id)}
                      aria-label={`${t.retryBtn} #${item.seq}`}
                      className="min-h-[40px] px-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.retryBtn}</span>
                    </button>
                  )}
                  {item.status !== 'sending' && (
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`${t.removeBtn} #${item.seq}`}
                      className="min-w-[40px] min-h-[40px] rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition-colors flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Animated progress shimmer on active sending item */}
                {item.status === 'sending' && (
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-zinc-800 overflow-hidden"
                  >
                    <div className="w-1/2 h-full bg-rose-500 animate-upload-sweep" />
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
