import { type Locale } from '../utils/i18n.ts';

interface IrisShutterSvgProps {
  closed?: boolean;
  className?: string;
}

/**
 * Mechanical 8-blade camera iris SVG that twists and contracts smoothly on capture.
 */
export function IrisShutterSvg({ closed = false, className = 'w-7 h-7' }: IrisShutterSvgProps) {
  const blades = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} transition-transform duration-200 ease-out ${
        closed ? 'scale-75 rotate-45' : 'scale-100 rotate-0'
      }`}
    >
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
      <g
        className={`origin-center transition-transform duration-200 ${
          closed ? 'scale-[0.72] rotate-[28deg]' : 'scale-100 rotate-0'
        }`}
      >
        {blades.map((angle) => (
          <path
            key={angle}
            d="M32 6 L46 24 L29 22 Z"
            fill="currentColor"
            fillOpacity={closed ? 0.92 : 0.72}
            stroke="rgba(9,9,11,0.7)"
            strokeWidth="1.2"
            transform={`rotate(${angle} 32 32)`}
          />
        ))}
      </g>
      <circle
        cx="32"
        cy="32"
        r={closed ? 5 : 10}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeOpacity="0.8"
        className="transition-all duration-200"
      />
    </svg>
  );
}

interface RelayPipelineSvgProps {
  isSending: boolean;
  waitingCount: number;
  locale: Locale;
}

/**
 * Live animated SVG pipeline diagram illustrating Camera -> Waiting Queue -> Admin Telegram Bot.
 */
export function RelayPipelineSvg({ isSending, waitingCount, locale }: RelayPipelineSvgProps) {
  const active = isSending || waitingCount > 0;

  return (
    <div className="rounded-xl bg-[#09090B]/80 border border-zinc-800/80 px-4 py-3">
      <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400 mb-2">
        <span>{locale === 'bn' ? 'লাইভ রিলে ফ্লো' : 'Relay Pipeline'}</span>
        <span className="font-mono tabular-nums text-zinc-300">
          {isSending
            ? locale === 'bn'
              ? 'পাঠানো হচ্ছে...'
              : 'Transmitting...'
            : waitingCount > 0
              ? `${waitingCount} ${locale === 'bn' ? 'অপেক্ষায়' : 'Queued'}`
              : locale === 'bn'
                ? 'প্রস্তুত'
                : 'Standby'}
        </span>
      </div>

      <svg
        viewBox="0 0 360 54"
        fill="none"
        className="w-full h-11"
        aria-hidden="true"
      >
        {/* Base tracks */}
        <path
          d="M 48 27 C 92 27, 118 27, 156 27"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 204 27 C 244 27, 270 27, 312 27"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Animated light-packet lines */}
        <path
          d="M 48 27 C 92 27, 118 27, 156 27"
          stroke={active ? '#f59e0b' : '#52525b'}
          strokeWidth="2.2"
          strokeLinecap="round"
          className={active ? 'animate-signal-flow' : ''}
        />
        <path
          d="M 204 27 C 244 27, 270 27, 312 27"
          stroke={isSending ? '#e11d48' : active ? '#f59e0b' : '#52525b'}
          strokeWidth="2.2"
          strokeLinecap="round"
          className={isSending ? 'animate-signal-flow' : ''}
        />

        {/* Node 1: Camera Lens */}
        <g transform="translate(12, 9)">
          <rect
            x="0"
            y="0"
            width="36"
            height="36"
            rx="10"
            fill="#18181b"
            stroke="rgba(255,255,255,0.15)"
          />
          <circle cx="18" cy="18" r="8" stroke="#f4f4f5" strokeWidth="1.6" />
          <circle cx="18" cy="18" r="3.2" fill="#e11d48" />
        </g>

        {/* Node 2: Sequential FIFO Queue Stack */}
        <g transform="translate(162, 9)">
          <rect
            x="0"
            y="0"
            width="36"
            height="36"
            rx="10"
            fill="#18181b"
            stroke={waitingCount > 0 ? '#f59e0b' : 'rgba(255,255,255,0.15)'}
          />
          <rect
            x="9"
            y="10"
            width="18"
            height="3.5"
            rx="1.5"
            fill={waitingCount >= 1 || isSending ? '#f59e0b' : '#71717a'}
          />
          <rect
            x="9"
            y="16.5"
            width="18"
            height="3.5"
            rx="1.5"
            fill={waitingCount >= 2 ? '#f59e0b' : '#52525b'}
          />
          <rect
            x="9"
            y="23"
            width="18"
            height="3.5"
            rx="1.5"
            fill={waitingCount >= 3 ? '#f59e0b' : '#3f3f46'}
          />
        </g>

        {/* Node 3: Telegram Admin Paper Plane */}
        <g transform="translate(312, 9)">
          <rect
            x="0"
            y="0"
            width="36"
            height="36"
            rx="10"
            fill="#18181b"
            stroke={isSending ? '#e11d48' : 'rgba(255,255,255,0.15)'}
          />
          <path
            d="M25.5 11.5 L10 18 L15.5 20.2 L22.5 14.8 L17.3 21.3 L17.5 26 L20.8 22.4 L24.2 24.8 Z"
            fill={isSending ? '#fb7185' : '#e4e4e7'}
            className={isSending ? 'animate-plane-float' : ''}
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Animated SVG empty-state studio illustration for the Delivery Queue.
 */
export function QueueEmptySvg() {
  return (
    <svg viewBox="0 0 180 120" fill="none" className="w-40 h-28 mb-2" aria-hidden="true">
      {/* Subtle orbital frame ring */}
      <circle
        cx="90"
        cy="60"
        r="46"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth="1"
        strokeDasharray="4 6"
        className="origin-center animate-slow-orbit"
      />
      <circle
        cx="90"
        cy="60"
        r="34"
        stroke="rgba(225,29,72,0.18)"
        strokeWidth="1"
        strokeDasharray="10 8"
        className="origin-center animate-reverse-orbit"
      />

      {/* Film frame stack */}
      <rect
        x="48"
        y="40"
        width="54"
        height="42"
        rx="6"
        fill="#18181b"
        stroke="rgba(255,255,255,0.12)"
      />
      <rect
        x="56"
        y="34"
        width="54"
        height="42"
        rx="6"
        fill="#09090b"
        stroke="rgba(255,255,255,0.2)"
      />
      <circle cx="72" cy="50" r="4" fill="#e11d48" fillOpacity="0.85" />
      <path
        d="M62 68 L74 56 L84 64 L92 54 L104 68 Z"
        fill="#27272a"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Floating Telegram paper plane */}
      <g className="animate-plane-float">
        <path
          d="M132 32 L102 44 L112 49 L126 39 L116 52 L117 61 L123 54 L129 59 Z"
          fill="#e11d48"
        />
      </g>
    </svg>
  );
}

/**
 * Animated SVG draw-in checkmark for delivered Telegram frames.
 */
export function AnimatedCheckSvg({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" />
      <path
        d="M6.2 10.3 L8.9 13 L14 7.4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-check-draw"
      />
    </svg>
  );
}

/**
 * Animated rotating calibration reticle overlay for the Lock Gate camera lens showcase.
 */
export function LensReticleOverlaySvg() {
  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className="w-56 h-56 pointer-events-none opacity-45"
    >
      <circle
        cx="120"
        cy="120"
        r="108"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1"
        strokeDasharray="3 9"
        className="origin-center animate-slow-orbit"
      />
      <circle
        cx="120"
        cy="120"
        r="84"
        stroke="rgba(225,29,72,0.45)"
        strokeWidth="1.2"
        strokeDasharray="24 18 6 18"
        className="origin-center animate-reverse-orbit"
      />
      <circle cx="120" cy="120" r="46" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
      <line x1="120" y1="62" x2="120" y2="74" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <line x1="120" y1="166" x2="120" y2="178" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <line x1="62" y1="120" x2="74" y2="120" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <line x1="166" y1="120" x2="178" y2="120" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
    </svg>
  );
}
