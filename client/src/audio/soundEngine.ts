// Lazily-created Web Audio singleton, mirroring the socket.ts module-singleton pattern.
// All sound is synthesized in code (no audio files) and only ever plays on the host screen.

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let unlocked = false;
let muted = false;

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.1;
const SECONDS_PER_STEP = 0.35;

// A simple I - vi - IV - V progression in C, arpeggiated two notes per chord.
const MUSIC_PATTERN: number[] = [
  261.63, 329.63, // C major: C4, E4
  220.0, 261.63, // A minor: A3, C4
  349.23, 440.0, // F major: F4, A4
  392.0, 493.88, // G major: G4, B4
];

let musicPlaying = false;
let schedulerTimerId: ReturnType<typeof setInterval> | null = null;
let nextNoteTime = 0;
let stepIndex = 0;

function ensureContext(): void {
  if (ctx) return;
  ctx = new AudioContext();
  masterGain = ctx.createGain();
  masterGain.gain.value = muted ? 0 : 1;
  masterGain.connect(ctx.destination);
}

export function unlockAudio(): void {
  ensureContext();
  ctx!.resume().catch(() => {});
  unlocked = true;
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  if (ctx && masterGain) {
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(muted ? 0 : 1, now + 0.05);
  }
  return muted;
}

function playTone(
  freq: number,
  startTime: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.2,
): void {
  if (!unlocked || !ctx || !masterGain) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;

  const attack = Math.min(0.02, duration / 4);
  const release = Math.max(duration - attack, 0.02);
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + attack);
  gain.gain.linearRampToValueAtTime(0, startTime + attack + release);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(startTime);
  osc.stop(startTime + attack + release + 0.02);
  osc.onended = () => {
    osc.disconnect();
    gain.disconnect();
  };
}

export function playPickClaimed(): void {
  if (!unlocked || !ctx) return;
  const t = ctx.currentTime;
  playTone(659.25, t, 0.08, 'triangle', 0.22); // E5
  playTone(987.77, t + 0.07, 0.12, 'triangle', 0.22); // B5
}

export function playRoundStart(): void {
  if (!unlocked || !ctx) return;
  const t = ctx.currentTime;
  playTone(523.25, t, 0.12, 'square', 0.15); // C5
  playTone(659.25, t + 0.12, 0.12, 'square', 0.15); // E5
  playTone(783.99, t + 0.24, 0.18, 'square', 0.15); // G5
}

export function playRoundEnd(): void {
  if (!unlocked || !ctx) return;
  const t = ctx.currentTime;
  playTone(392.0, t, 0.14, 'triangle', 0.18); // G4
  playTone(329.63, t + 0.13, 0.14, 'triangle', 0.18); // E4
  playTone(261.63, t + 0.26, 0.22, 'triangle', 0.18); // C4
}

export function playGameEnd(): void {
  if (!unlocked || !ctx) return;
  const t = ctx.currentTime;
  playTone(523.25, t, 0.12, 'square', 0.16); // C5
  playTone(659.25, t + 0.12, 0.12, 'square', 0.16); // E5
  playTone(783.99, t + 0.24, 0.12, 'square', 0.16); // G5
  playTone(1046.5, t + 0.36, 0.3, 'square', 0.18); // C6
  // sustained resolving chord underneath the final note
  playTone(523.25, t + 0.36, 0.9, 'sine', 0.1);
  playTone(659.25, t + 0.36, 0.9, 'sine', 0.1);
  playTone(783.99, t + 0.36, 0.9, 'sine', 0.1);
}

export function playCountdownTick(): void {
  if (!unlocked || !ctx) return;
  playTone(880, ctx.currentTime, 0.05, 'sine', 0.12);
}

export function playUiClick(): void {
  if (!unlocked || !ctx) return;
  playTone(600, ctx.currentTime, 0.03, 'square', 0.08);
}

function scheduleStep(index: number, time: number): void {
  const freq = MUSIC_PATTERN[index % MUSIC_PATTERN.length];
  playTone(freq, time, SECONDS_PER_STEP * 0.9, 'triangle', 0.06);
}

function schedulerTick(): void {
  if (!ctx) return;
  while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
    scheduleStep(stepIndex, nextNoteTime);
    nextNoteTime += SECONDS_PER_STEP;
    stepIndex = (stepIndex + 1) % MUSIC_PATTERN.length;
  }
}

export function startMusic(): void {
  if (!unlocked || !ctx || musicPlaying) return;
  musicPlaying = true;
  nextNoteTime = ctx.currentTime;
  stepIndex = 0;
  schedulerTick();
  schedulerTimerId = setInterval(schedulerTick, LOOKAHEAD_MS);
}

export function stopMusic(): void {
  if (!musicPlaying) return;
  musicPlaying = false;
  if (schedulerTimerId !== null) {
    clearInterval(schedulerTimerId);
    schedulerTimerId = null;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) {
      ctx.suspend().catch(() => {});
    } else if (unlocked) {
      ctx.resume().catch(() => {});
      nextNoteTime = Math.max(nextNoteTime, ctx.currentTime);
    }
  });
}
