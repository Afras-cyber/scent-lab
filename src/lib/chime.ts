// The new-order chime: two soft notes made with the Web Audio API, so there
// is no sound file to host. Browsers keep audio off until the page has been
// clicked or typed in, so `unlockChime` runs on the first interaction.

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  return context;
}

/** Lets later chimes play. Call from a click or key press. */
export function unlockChime() {
  const ctx = audio();
  if (ctx?.state === "suspended") ctx.resume().catch(() => {});
}

function note(ctx: AudioContext, frequency: number, start: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.25, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + 0.55);
}

/** Plays the chime, or nothing while audio is still locked. */
export function playChime() {
  const ctx = audio();
  if (ctx?.state !== "running") return;
  const now = ctx.currentTime;
  note(ctx, 880, now);
  note(ctx, 1318.5, now + 0.16);
}
