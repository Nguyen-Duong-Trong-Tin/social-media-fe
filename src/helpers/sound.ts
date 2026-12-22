let audioContext: AudioContext | null = null;

/** A sound the browser held back longer than this is dropped, not played late. */
const MAX_DELAY_MS = 500;

const scheduleTone = (
  ctx: AudioContext,
  frequency: number,
  durationMs: number,
  volume: number,
  delayMs: number,
) => {
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.frequency.value = frequency;
  gainNode.gain.value = volume;

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  const start = ctx.currentTime + delayMs / 1000;
  oscillator.start(start);
  oscillator.stop(start + durationMs / 1000);
};

export const playTone = (
  frequency: number,
  durationMs: number,
  volume = 0.08,
  delayMs = 0,
) => {
  try {
    audioContext ??= new AudioContext();
    const ctx = audioContext;

    if (ctx.state === "running") {
      scheduleTone(ctx, frequency, durationMs, volume, delayMs);
      return;
    }

    // Browsers block sound until the user has interacted with the page
    const askedAt = Date.now();
    ctx
      .resume()
      .then(() => {
        if (Date.now() - askedAt < MAX_DELAY_MS) {
          scheduleTone(ctx, frequency, durationMs, volume, delayMs);
        }
      })
      .catch(() => undefined);
  } catch {
    // ignore audio errors
  }
};

/** Rings until the returned function is called. */
export const startRingtone = (type: "incoming" | "outgoing") => {
  const frequency = type === "incoming" ? 520 : 420;
  const interval = window.setInterval(() => {
    playTone(frequency, 350);
  }, 1200);

  return () => window.clearInterval(interval);
};

export type ChimeKind = "join" | "leave" | "knock" | "message" | "hand";

/** Notes of each chime, played one after the other. */
const CHIMES: Record<ChimeKind, number[]> = {
  join: [523, 659],
  leave: [659, 523],
  knock: [784, 784],
  message: [880],
  hand: [587, 880],
};

const NOTE_MS = 120;
const CHIME_VOLUME = 0.04;

export const playChime = (kind: ChimeKind) =>
  CHIMES[kind].forEach((frequency, index) =>
    playTone(frequency, NOTE_MS, CHIME_VOLUME, index * (NOTE_MS + 40)),
  );
