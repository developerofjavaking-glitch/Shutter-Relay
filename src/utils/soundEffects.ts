export type SoundEffectName =
  | 'shutter'
  | 'queueTick'
  | 'telegramSent'
  | 'unlock'
  | 'error';

const SOUND_PATHS: Record<SoundEffectName, string> = {
  shutter: '/sounds/shutter-click.mp3',
  queueTick: '/sounds/queue-tick.mp3',
  telegramSent: '/sounds/telegram-sent.mp3',
  unlock: '/sounds/lock-unlock.mp3',
  error: '/sounds/passcode-error.mp3',
};

const SOUND_VOLUMES: Record<SoundEffectName, number> = {
  shutter: 0.72,
  queueTick: 0.45,
  telegramSent: 0.6,
  unlock: 0.55,
  error: 0.5,
};

const cache = new Map<SoundEffectName, HTMLAudioElement>();

function getBaseAudio(name: SoundEffectName): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(SOUND_PATHS[name]);
    audio.preload = 'auto';
    audio.volume = SOUND_VOLUMES[name];
    cache.set(name, audio);
  }
  return audio;
}

export function preloadStudioSounds(): void {
  for (const name of Object.keys(SOUND_PATHS) as SoundEffectName[]) {
    getBaseAudio(name);
  }
}

export function playStudioSound(name: SoundEffectName, muted: boolean): void {
  if (muted) return;
  const base = getBaseAudio(name);
  if (!base) return;

  try {
    // Clone for overlapping rapid burst shutter clicks without cutting off the previous snap
    const instance = base.cloneNode(true) as HTMLAudioElement;
    instance.volume = SOUND_VOLUMES[name];
    void instance.play().catch(() => undefined);
  } catch {
    // Ignore autoplay or headless audio playback restrictions
  }
}
