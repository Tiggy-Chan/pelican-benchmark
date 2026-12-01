/**
 * Original Main Melody, Harmony Progression & Shared Audio Utilities (`audio/melody.js`).
 * Master Tempo: 120 BPM (1 beat = 0.5 s, 1 bar = 2.0 s), Master Key: D Major (D4 = MIDI 62).
 * 100% original procedural composition — zero external audio samples.
 */

export const BPM = 120;
export const BEAT = 0.5; // seconds per beat
export const BAR = 2.0; // seconds per 4-beat bar

export function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Deterministic PRNG so offline WAV and live Web Audio produce identical noise/reverb textures.
 */
export function makeAudioRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Original 3-bar (12-beat) Pelican Cycling Main Melody in D Major (MIDI pitches).
 * Format: [beatOffset, durationBeats, midiNote, velocity]
 * Catchy, jaunty, pentatonic-friendly so it translates naturally across all 20 world instruments!
 */
export const MAIN_MELODY = [
  // Bar 1 (Entry, beats 0..4): D5 - E5 - F#5 - A5 | B5 - A5 - F#5 - E5
  [0.0, 0.45, 74, 0.95],
  [0.5, 0.45, 76, 0.82],
  [1.0, 0.7, 78, 0.92],
  [1.75, 0.22, 81, 0.78],
  [2.0, 0.45, 83, 0.96],
  [2.5, 0.45, 81, 0.84],
  [3.0, 0.45, 78, 0.85],
  [3.5, 0.45, 76, 0.8],

  // Bar 2 (Highlight/Gag, beats 4..8): D5 - F#5 - A5 - B5 | D6 - B5 - A5
  [4.0, 0.45, 74, 0.92],
  [4.5, 0.45, 78, 0.85],
  [5.0, 0.7, 81, 0.94],
  [5.75, 0.22, 83, 0.82],
  [6.0, 0.7, 86, 1.0],
  [6.75, 0.22, 83, 0.8],
  [7.0, 0.9, 81, 0.88],

  // Bar 3 (Cadence into next frame, beats 8..12): F#5 - A5 - B5 - A5 | F#5 - E5 - D5 - A4
  [8.0, 0.45, 78, 0.9],
  [8.5, 0.45, 81, 0.84],
  [9.0, 0.45, 83, 0.92],
  [9.5, 0.45, 81, 0.82],
  [10.0, 0.45, 78, 0.88],
  [10.5, 0.45, 76, 0.82],
  [11.0, 0.45, 74, 0.94],
  [11.5, 0.42, 69, 0.76],
];

/**
 * 3-bar Harmonic Chord Progression (MIDI triads/sevenths) in D Major.
 * Format: [beatOffset, durationBeats, rootMidi, chordMidis[]]
 */
export const MAIN_CHORDS = [
  [0.0, 2.0, 50, [62, 66, 69, 73]], // Dmaj7
  [2.0, 2.0, 47, [59, 62, 66, 69]], // Bm7
  [4.0, 2.0, 43, [55, 59, 62, 66]], // Gmaj7
  [6.0, 2.0, 45, [57, 61, 64, 67]], // A7
  [8.0, 1.5, 42, [54, 57, 61, 64]], // F#m7
  [9.5, 1.0, 40, [52, 55, 59, 62]], // Em7
  [10.5, 1.5, 45, [57, 61, 64, 67]], // A7 -> resolves to D!
];

/**
 * Create a reusable white-noise AudioBuffer.
 */
export function createNoiseBuffer(ctx, durationSec = 2.0, seed = 101) {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * durationSec));
  const buf = ctx.createBuffer(2, len, sr);
  const rng = makeAudioRng(seed);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = rng() * 2 - 1;
    }
  }
  return buf;
}

/**
 * Create a smooth stereo algorithmic convolution reverb impulse response.
 */
export function createReverbIR(ctx, seconds = 2.4, decay = 2.6, lpDamp = 0.35, seed = 777) {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  const rng = makeAudioRng(seed);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const raw = (rng() * 2 - 1) * env;
      // Gentle one-pole lowpass damping so tails sound lush and natural
      prev = prev * lpDamp + raw * (1 - lpDamp);
      data[i] = prev * 0.65;
    }
  }
  return buf;
}
