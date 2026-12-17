import { type Locale } from '../utils/i18n.ts';

/**
 * ShutterRelay brand emblem combining a 6-blade mechanical shutter iris with a relay paper-plane dart.
 */
export function BrandLogoMark({ className = 'w-7 h-7' }: { className?: string }) {
  const blades = [0, 60, 120, 180, 240, 300];
  return (
    <svg viewBox="0 0 128 128" fill="none" aria-hidden="true" className={className}>
      <rect x="4" y="4" width="120" height="120" rx="28" fill="#141418" stroke="#27272A" strokeWidth="4" />
      <circle cx="64" cy="64" r="40" stroke="#E11D48" strokeOpacity="0.75" strokeWidth="3.5" />
      <circle cx="64" cy="64" r="32" stroke="#52525B" strokeWidth="1.8" strokeDasharray="4 6" />
      {blades.map((angle, idx) => (
        <path
          key={angle}
          d="M64 34 L77 52 L59 50 Z"
          fill={idx % 2 === 0 ? '#27272A' : '#1F1F26'}
          stroke="#71717A"
          strokeWidth="1.6"
          strokeLinejoin="round"
          transform={`rotate(${angle} 64 64)`}
        />
      ))}
      <circle cx="64" cy="64" r="12" fill="#09090B" stroke="#E11D48" strokeWidth="3" />
      <circle cx="64" cy="64" r="5" fill="#E11D48" />
      <path
        d="M106 22 L76 34 L86 39 L99 29 L90 42 L91 51 L97 44 L103 49 Z"
        fill="#FAFAFA"
        stroke="#09090B"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface IrisShutterSvgProps {
  closed?: boolean;
  className?: string;
}

/**
 * Mechanical 8-blade camera iris SVG that twists and contracts smoothly on capture or unlock.
 */
export function IrisShutterSvg({ closed = false, className = 'w-7 h-7' }: IrisShutterSvgProps) {
  const blades = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        closed ? 'scale-75 rotate-45' : 'scale-100 rotate-0'
      }`}
    >
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.5" />
      <circle
        cx="32"
        cy="32"
        r="25"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      <g
        className={`origin-center transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          closed ? 'scale-[0.68] rotate-[32deg]' : 'scale-100 rotate-0'
        }`}
      >
        {blades.map((angle, idx) => (
          <path
            key={angle}
            d="M32 6 L47 24 L29 21.5 Z"
            fill="currentColor"
            fillOpacity={closed ? 0.95 : idx % 2 === 0 ? 0.78 : 0.64}
            stroke="rgba(9,9,11,0.78)"
            strokeWidth="1.2"
            strokeLinejoin="round"
            transform={`rotate(${angle} 32 32)`}
          />
        ))}
      </g>
      <circle
        cx="32"
        cy="32"
        r={closed ? 4.5 : 10.5}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeOpacity="0.88"
        className="transition-all duration-200"
      />
    </svg>
  );
}

/**
 * Precision optical autofocus bracket SVG for tap-to-focus inside the viewfinder.
 */
export function FocusReticleSvg({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {/* Four crisp L-shaped AF brackets */}
      <path d="M10 22 V10 H22" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 10 H54 V22" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 42 V54 H22" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M42 54 H54 V42" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Center AE/AF precision crosshair */}
      <circle cx="32" cy="32" r="9" stroke="#FBBF24" strokeOpacity="0.55" strokeWidth="1.2" />
      <line x1="32" y1="20" x2="32" y2="25" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.2" />
      <line x1="32" y1="39" x2="32" y2="44" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.2" />
      <line x1="20" y1="32" x2="25" y2="32" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.2" />
      <line x1="39" y1="32" x2="44" y2="32" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="2" fill="#F59E0B" />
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
    <div className="rounded-xl bg-[#09090B]/85 border border-zinc-800/80 px-4 py-3">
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

      <svg viewBox="0 0 360 56" fill="none" className="w-full h-12" aria-hidden="true">
        <defs>
          <linearGradient id="pipeLeftGrad" x1="48" y1="28" x2="162" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="pipeRightGrad" x1="198" y1="28" x2="312" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {/* Base tracks */}
        <path
          d="M 48 28 H 162"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 198 28 H 312"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Animated light-packet lines */}
        <path
          d="M 48 28 H 162"
          stroke={active ? 'url(#pipeLeftGrad)' : '#52525b'}
          strokeWidth="2.2"
          strokeLinecap="round"
          className={active ? 'animate-signal-flow' : ''}
        />
        <path
          d="M 198 28 H 312"
          stroke={isSending ? 'url(#pipeRightGrad)' : active ? '#f59e0b' : '#52525b'}
          strokeWidth="2.2"
          strokeLinecap="round"
          className={isSending ? 'animate-signal-flow' : ''}
        />

        {/* Traveling glowing data packets */}
        {active && (
          <g className="animate-packet-glide">
            <circle cx="56" cy="28" r="5" fill="#F59E0B" fillOpacity="0.25" />
            <circle cx="56" cy="28" r="2.6" fill="#FBBF24" />
          </g>
        )}
        {isSending && (
          <g className="animate-packet-glide">
            <circle cx="206" cy="28" r="5.5" fill="#10B981" fillOpacity="0.25" />
            <circle cx="206" cy="28" r="2.8" fill="#34D399" />
          </g>
        )}

        {/* Node 1: Camera Lens */}
        <g transform="translate(12, 10)">
          <rect
            x="0"
            y="0"
            width="36"
            height="36"
            rx="10"
            fill="#18181b"
            stroke={active ? 'rgba(225,29,72,0.55)' : 'rgba(255,255,255,0.15)'}
          />
          <circle cx="18" cy="18" r="8.5" stroke="#f4f4f5" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="3.4" fill="#e11d48" />
        </g>

        {/* Node 2: Sequential FIFO Queue Stack */}
        <g transform="translate(162, 10)">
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
        <g transform="translate(312, 10)">
          <rect
            x="0"
            y="0"
            width="36"
            height="36"
            rx="10"
            fill="#18181b"
            stroke={isSending ? '#10b981' : 'rgba(255,255,255,0.15)'}
          />
          <path
            d="M25.5 11.5 L10 18 L15.5 20.2 L22.5 14.8 L17.3 21.3 L17.5 26 L20.8 22.4 L24.2 24.8 Z"
            fill={isSending ? '#34d399' : '#e4e4e7'}
            className={isSending ? 'animate-plane-float' : ''}
          />
        </g>
      </svg>
    </div>
  );
}

/**
 * Animated SVG empty-state darkroom illustration for the Delivery Queue.
 */
export function QueueEmptySvg() {
  return (
    <svg viewBox="0 0 200 132" fill="none" className="w-44 h-28 mb-2" aria-hidden="true">
      {/* Subtle dual orbital calibration rings */}
      <circle
        cx="100"
        cy="66"
        r="52"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
        strokeDasharray="4 6"
        className="origin-center animate-slow-orbit"
      />
      <circle
        cx="100"
        cy="66"
        r="38"
        stroke="rgba(225,29,72,0.22)"
        strokeWidth="1.2"
        strokeDasharray="12 8"
        className="origin-center animate-reverse-orbit"
      />

      {/* Dashed relay trajectory arc */}
      <path
        d="M114 54 Q 134 32, 148 36"
        stroke="rgba(245,158,11,0.45)"
        strokeWidth="1.2"
        strokeDasharray="3 4"
        strokeLinecap="round"
      />

      {/* Layered film frame stack */}
      <rect
        x="48"
        y="46"
        width="58"
        height="44"
        rx="7"
        fill="#18181b"
        stroke="rgba(255,255,255,0.12)"
      />
      <rect
        x="57"
        y="38"
        width="58"
        height="44"
        rx="7"
        fill="#09090b"
        stroke="rgba(255,255,255,0.22)"
      />
      {/* Sprocket perforations on top frame */}
      <rect x="63" y="42" width="4" height="2.5" rx="1" fill="#3f3f46" />
      <rect x="71" y="42" width="4" height="2.5" rx="1" fill="#3f3f46" />
      <rect x="97" y="42" width="4" height="2.5" rx="1" fill="#3f3f46" />
      <rect x="105" y="42" width="4" height="2.5" rx="1" fill="#3f3f46" />

      <circle cx="74" cy="55" r="4.2" fill="#e11d48" fillOpacity="0.9" />
      <path
        d="M64 74 L77 61 L87 69 L95 59 L108 74 Z"
        fill="#27272a"
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Floating Telegram paper plane */}
      <g className="animate-plane-float">
        <path
          d="M150 28 L116 42 L127 47 L143 36 L131 50 L132 60 L139 52 L146 58 Z"
          fill="#e11d48"
        />
      </g>
    </svg>
  );
}

/**
 * Animated SVG draw-in checkmark with confirmation ripple ring for delivered Telegram frames.
 */
export function AnimatedCheckSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 22" fill="none" className={className} aria-hidden="true">
      <circle
        cx="11"
        cy="11"
        r="8.5"
        stroke="currentColor"
        strokeOpacity="0.35"
        strokeWidth="1.3"
        className="origin-center animate-check-ring"
      />
      <circle cx="11" cy="11" r="8.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.4" />
      <path
        d="M7 11.3 L9.8 14.1 L15.2 8.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-check-draw"
      />
    </svg>
  );
}

/**
 * Animated rotating rangefinder calibration reticle overlay for the Lock Gate camera lens showcase.
 */
export function LensReticleOverlaySvg() {
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      aria-hidden="true"
      className="w-60 h-60 pointer-events-none opacity-55"
    >
      {/* Outer degree tick ring */}
      <g className="origin-center animate-slow-orbit">
        <circle cx="130" cy="130" r="118" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        {ticks.map((deg) => {
          const major = deg % 90 === 0;
          return (
            <line
              key={deg}
              x1="130"
              y1={major ? '8' : '12'}
              x2="130"
              y2="18"
              stroke={major ? 'rgba(225,29,72,0.75)' : 'rgba(255,255,255,0.28)'}
              strokeWidth={major ? '1.6' : '1'}
              transform={`rotate(${deg} 130 130)`}
            />
          );
        })}
      </g>

      {/* Counter-rotating crimson/amber vernier arc */}
      <circle
        cx="130"
        cy="130"
        r="92"
        stroke="rgba(225,29,72,0.52)"
        strokeWidth="1.3"
        strokeDasharray="26 16 6 16"
        className="origin-center animate-reverse-orbit"
      />

      {/* Breathing central optical ring & crosshairs */}
      <g className="origin-center animate-reticle-breathe">
        <circle cx="130" cy="130" r="52" stroke="rgba(255,255,255,0.26)" strokeWidth="1.1" />
        <line x1="130" y1="68" x2="130" y2="82" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" />
        <line x1="130" y1="178" x2="130" y2="192" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" />
        <line x1="68" y1="130" x2="82" y2="130" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" />
        <line x1="178" y1="130" x2="192" y2="130" stroke="rgba(255,255,255,0.5)" strokeWidth="1.3" />
      </g>
    </svg>
  );
}
