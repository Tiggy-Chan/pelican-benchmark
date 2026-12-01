/**
 * Scene 18 (Vaporwave) Authentic 4-Step Slowed 1980s Mallsoft Cassette Tape Pipeline (`audio/vaporwave.js`).
 *
 * Implements EVERY exact requirement from `prompt.md`:
 * 1. Synthesize original 1980s smooth jazz / mallsoft source material via `OfflineAudioContext` into an `AudioBuffer`:
 *    - FM Electric Piano playing Maj7 / Min9 chords
 *    - Warm Fretless Bass
 *    - FM Saxophone blowing a silky variation of the main melody
 *    - Soft Gated-Reverb 80s Drums
 *    - Source Tempo: 151.2 BPM | Source Key: +4 semitones above master key D -> F# Major!
 * 2. Tape Playback Processing:
 *    - `playbackRate = 0.7937` (simultaneously drops pitch -4 semitones F# -> D AND slows 151.2 -> 120.0 BPM!)
 *    - 4.0-second lush high-wet stereo reverb (`ConvolverNode`)
 *    - ~4 kHz lowpass filter (muffled warm cassette highs)
 *    - ~0.5 Hz LFO modulating `detune` (±16 cents) for dreamy analog cassette wow/flutter
 *    - Delicate cassette tape hiss layer
 * 3. Entry Tape Slow-Down (`1.0 -> 0.7937` on entering Scene 18) & Exit Tape Speed-Up (`0.7937 -> 1.0` landing on strong beat entering Scene 19)
 * 4. Bar 2 Gag: slice a half-beat (`0.25 s` playback) segment and loop it 4 times (needle-skip / tape-stutter!), then resume cleanly on beat!
 */

import { MAIN_MELODY, createNoiseBuffer, createReverbIR, midiToHz } from './melody.js';

export const VAPOR_SOURCE_BPM = 151.2;
export const VAPOR_TRANSPOSE_SEMITONES = 4; // +4 semitones above D -> F# Major
export const VAPOR_TAPE_RATE = 0.7937; // 2^(-4/12) ~= 0.7937005 -> 151.2 * 0.7937 = 120.007 BPM!

const sourceBufferCache = new Map();

/**
 * DX7-style FM Electric Piano voice (carrier + bell-tine modulator).
 */
function fmEPiano(ctx, dest, t0, dur, midi, gain = 0.12) {
  const hz = midiToHz(midi);
  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  carrier.type = 'sine';
  mod.type = 'sine';
  carrier.frequency.setValueAtTime(hz, t0);
  mod.frequency.setValueAtTime(hz * 14, t0); // Classic glassy DX7 tine shimmer

  modGain.gain.setValueAtTime(hz * 1.4, t0);
  modGain.gain.exponentialRampToValueAtTime(hz * 0.08, t0 + 0.14);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.008);
  env.gain.exponentialRampToValueAtTime(gain * 0.45, t0 + 0.18);
  env.gain.setValueAtTime(gain * 0.42, t0 + dur);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.35);

  mod.connect(modGain).connect(carrier.frequency);
  carrier.connect(env).connect(dest);
  carrier.start(t0);
  mod.start(t0);
  carrier.stop(t0 + dur + 0.38);
  mod.stop(t0 + dur + 0.38);
}

/**
 * Smooth 80s Fretless Bass (warm triangle + sine glide).
 */
function fretlessBass(ctx, dest, t0, dur, midi, gain = 0.24) {
  const hz = midiToHz(midi);
  const o = ctx.createOscillator();
  o.type = 'triangle';
  o.frequency.setValueAtTime(hz * 0.96, t0);
  o.frequency.exponentialRampToValueAtTime(hz, t0 + 0.05);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(620, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.setValueAtTime(gain * 0.85, t0 + dur);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.12);
  o.connect(lp).connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.15);
}

/**
 * Silky 80s FM Saxophone lead blowing our main melody variation!
 */
function fmSaxophone(ctx, dest, t0, dur, midi, gain = 0.19) {
  const hz = midiToHz(midi);
  const carrier = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  const vib = ctx.createOscillator();
  const vibGain = ctx.createGain();

  carrier.type = 'sine';
  mod.type = 'sine';
  carrier.frequency.setValueAtTime(hz * 0.985, t0);
  carrier.frequency.exponentialRampToValueAtTime(hz, t0 + 0.045);
  mod.frequency.setValueAtTime(hz * 3.0, t0); // Warm woody odd-harmonic reed timbre

  modGain.gain.setValueAtTime(hz * 0.85, t0);
  modGain.gain.linearRampToValueAtTime(hz * 1.45, t0 + Math.min(0.14, dur * 0.4));
  modGain.gain.exponentialRampToValueAtTime(hz * 0.7, t0 + dur);

  vib.frequency.setValueAtTime(5.6, t0);
  vibGain.gain.setValueAtTime(14, t0);
  vib.connect(vibGain).connect(carrier.detune);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(3200, t0);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.045);
  g.gain.setValueAtTime(gain * 0.88, t0 + dur);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.14);

  mod.connect(modGain).connect(carrier.frequency);
  carrier.connect(lp).connect(g).connect(dest);
  carrier.start(t0);
  mod.start(t0);
  vib.start(t0);
  carrier.stop(t0 + dur + 0.16);
  mod.stop(t0 + dur + 0.16);
  vib.stop(t0 + dur + 0.16);
}

/**
 * Soft 80s Gated-Reverb Snare & Warm Kick.
 */
function gatedSnare(ctx, dest, noiseBuf, t0, gain = 0.18) {
  const n = ctx.createBufferSource();
  n.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1850, t0);
  bp.Q.setValueAtTime(0.9, t0);
  const g = ctx.createGain();
  // Iconic 80s gated reverb plateau then sharp cutoff!
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.006);
  g.gain.setValueAtTime(gain * 0.72, t0 + 0.13);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.175);
  n.connect(bp).connect(g).connect(dest);
  n.start(t0, 0.05, 0.2);

  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(210, t0);
  body.frequency.exponentialRampToValueAtTime(115, t0 + 0.08);
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(gain * 0.5, t0);
  bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  body.connect(bg).connect(dest);
  body.start(t0);
  body.stop(t0 + 0.1);
}

function softKick(ctx, dest, t0, gain = 0.28) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(122, t0);
  o.frequency.exponentialRampToValueAtTime(48, t0 + 0.1);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + 0.2);
}

/**
 * Step 1: Render the original 151.2 BPM (+4 semitones) 80s Smooth Jazz source track into an AudioBuffer.
 * Cached once per sampleRate so live & offline rendering share the exact same buffer!
 */
export async function getVaporwaveSourceBuffer(sampleRate = 48000) {
  if (sourceBufferCache.has(sampleRate)) {
    return sourceBufferCache.get(sampleRate);
  }

  const beatSec = 60 / VAPOR_SOURCE_BPM; // ~0.396825 s
  const totalBeats = 16; // 4 bars at 151.2 BPM (~6.35 s source -> ~8.0 s slowed at 0.7937x!)
  const duration = totalBeats * beatSec + 1.0;

  const off = new OfflineAudioContext(2, Math.ceil(duration * sampleRate), sampleRate);
  const noiseBuf = createNoiseBuffer(off, 1.5, 1988);

  const bus = off.createGain();
  bus.gain.setValueAtTime(0.95, 0);
  bus.connect(off.destination);

  // Lush 80s Maj7 / Min9 Smooth Jazz Chords transposed +4 semitones (F#maj7 -> D#m9 -> Bmaj7 -> C#9)
  const jazzChords = [
    [0.0, 2.0, 54, [66, 70, 73, 77, 80]], // F#maj9
    [2.0, 2.0, 51, [63, 66, 70, 73, 77]], // D#m9
    [4.0, 2.0, 47, [59, 63, 66, 70, 73]], // Bmaj9
    [6.0, 2.0, 49, [61, 65, 68, 71, 75]], // C#9
    [8.0, 2.0, 54, [66, 70, 73, 77, 80]], // F#maj9
    [10.0, 2.0, 49, [61, 65, 68, 71, 75]], // C#9
    [12.0, 4.0, 54, [66, 70, 73, 77, 80]], // F#maj9 tail
  ];

  for (const [bStart, bDur, bassMidi, chordMidis] of jazzChords) {
    const t0 = bStart * beatSec;
    const dur = bDur * beatSec;
    // Slight rolled FM Electric Piano voicings
    chordMidis.forEach((m, idx) => {
      fmEPiano(off, bus, t0 + idx * 0.018, dur * 0.92, m, 0.072);
    });
    // Syncopated 80s fretless bass
    fretlessBass(off, bus, t0, beatSec * 0.9, bassMidi, 0.25);
    fretlessBass(off, bus, t0 + beatSec * 1.5, beatSec * 0.45, bassMidi + 7, 0.2);
  }

  // Silky FM Saxophone playing a smooth-jazz variation of our main melody (+4 semitones!)
  for (const [bStart, bDur, midi, vel] of MAIN_MELODY) {
    const t0 = bStart * beatSec;
    const dur = Math.max(0.14, bDur * beatSec * 1.08);
    // Drop octave by 12 so tenor/alto FM sax sits lushly in mid-register!
    fmSaxophone(off, bus, t0, dur, midi + VAPOR_TRANSPOSE_SEMITONES - 12, 0.17 * vel);
  }

  // Soft 80s gated-reverb drum groove across all 16 beats
  for (let b = 0; b < totalBeats; b++) {
    const t0 = b * beatSec;
    if (b % 2 === 0) softKick(off, bus, t0, 0.27);
    if (b % 2 === 1) gatedSnare(off, bus, noiseBuf, t0, 0.17);
    // Subtle shaker/hi-hat 8th pulse
    const n = off.createBufferSource();
    n.buffer = noiseBuf;
    const hp = off.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7500, t0);
    const hg = off.createGain();
    hg.gain.setValueAtTime(0.035, t0);
    hg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
    n.connect(hp).connect(hg).connect(bus);
    n.start(t0, 0.2, 0.06);
  }

  const rendered = await off.startRendering();
  sourceBufferCache.set(sampleRate, rendered);
  return rendered;
}

/**
 * Steps 2, 3, and 4: Schedule the slowed cassette tape playback with 4s lush reverb, 4kHz LPF,
 * 0.5Hz detune wow/flutter, tape hiss, entry slow-down, bar-2 half-beat 4x stutter, and exit speed-up!
 */
export function scheduleVaporwaveScene(ctx, dest, sourceBuf, noiseBuf, toCtxTime, sceneStartT = 107.0) {
  const sceneEndT = sceneStartT + 6.0;
  const ctxStart = toCtxTime(sceneStartT);
  const ctxEnd = toCtxTime(sceneEndT);
  if (ctxEnd <= 0) return;

  // Tape processing chain: 4kHz LPF -> dry + high-wet 4.2s lush reverb -> scene envelope -> dest
  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.setValueAtTime(4000, Math.max(0, ctxStart)); // ~4 kHz cassette muffled highs!
  lpf.Q.setValueAtTime(0.85, Math.max(0, ctxStart));

  const conv = ctx.createConvolver();
  conv.buffer = createReverbIR(ctx, 4.2, 2.1, 0.42, 1989); // 4.2s lush mallsoft reverb!

  const dryGain = ctx.createGain();
  const wetGain = ctx.createGain();
  dryGain.gain.setValueAtTime(0.38, Math.max(0, ctxStart));
  wetGain.gain.setValueAtTime(0.76, Math.max(0, ctxStart)); // High wet ratio!

  const sceneGain = ctx.createGain();
  const fadeInStart = Math.max(0, ctxStart);
  sceneGain.gain.setValueAtTime(0.0001, fadeInStart);
  sceneGain.gain.linearRampToValueAtTime(0.95, fadeInStart + 0.08);
  if (ctxEnd > 0.05) {
    sceneGain.gain.setValueAtTime(0.95, Math.max(fadeInStart + 0.1, ctxEnd - 0.04));
    sceneGain.gain.linearRampToValueAtTime(0.0001, ctxEnd + 0.35);
  }

  lpf.connect(dryGain).connect(sceneGain);
  lpf.connect(conv).connect(wetGain).connect(sceneGain);
  sceneGain.connect(dest);

  // 0.5 Hz cassette wow/flutter LFO modulating detune (±18 cents)
  const wowLfo = ctx.createOscillator();
  const wowGain = ctx.createGain();
  wowLfo.type = 'sine';
  wowLfo.frequency.setValueAtTime(0.5, Math.max(0, ctxStart));
  wowGain.gain.setValueAtTime(18, Math.max(0, ctxStart));
  wowLfo.connect(wowGain);
  wowLfo.start(Math.max(0, ctxStart));
  wowLfo.stop(ctxEnd + 0.5);

  // Subtle cassette tape hiss layer
  if (noiseBuf) {
    const hiss = ctx.createBufferSource();
    hiss.buffer = noiseBuf;
    hiss.loop = true;
    const hBp = ctx.createBiquadFilter();
    hBp.type = 'bandpass';
    hBp.frequency.setValueAtTime(3200, Math.max(0, ctxStart));
    hBp.Q.setValueAtTime(0.8, Math.max(0, ctxStart));
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.016, Math.max(0, ctxStart));
    hiss.connect(hBp).connect(hGain).connect(sceneGain);
    hiss.start(Math.max(0, ctxStart));
    hiss.stop(ctxEnd + 0.08);
  }

  // Helper to spawn a sliced playback segment cleanly even when seeking mid-scene
  function playTapeSegment(filmT0, filmT1, srcOffset, rateSetupFn) {
    const s0 = toCtxTime(filmT0);
    const s1 = toCtxTime(filmT1);
    if (s1 <= 0) return;

    const src = ctx.createBufferSource();
    src.buffer = sourceBuf;
    wowGain.connect(src.detune);

    const segGain = ctx.createGain();
    const startAt = Math.max(0, s0);
    const trim = startAt - s0;
    const dur = s1 - startAt;
    if (dur <= 0.005) return;

    const actualOffset = Math.max(0, Math.min(sourceBuf.duration - 0.05, srcOffset + trim * VAPOR_TAPE_RATE));
    rateSetupFn(src.playbackRate, s0, s1);

    // Click-free micro crossfade (6ms) at slice boundaries
    segGain.gain.setValueAtTime(0.0001, startAt);
    segGain.gain.linearRampToValueAtTime(1.0, startAt + 0.006);
    segGain.gain.setValueAtTime(1.0, Math.max(startAt + 0.007, s1 - 0.006));
    segGain.gain.linearRampToValueAtTime(0.0001, s1);

    src.connect(segGain).connect(lpf);
    src.start(startAt, actualOffset, dur + 0.02);
  }

  // Segment A (localT 0.00 -> 2.50s): Entry tape slow-down (1.0 -> 0.7937x), then lush slowed groove!
  playTapeSegment(sceneStartT, sceneStartT + 2.5, 0.0, (rate, s0) => {
    const tBase = Math.max(0, s0);
    rate.setValueAtTime(1.0, tBase);
    rate.exponentialRampToValueAtTime(VAPOR_TAPE_RATE, Math.max(tBase + 0.01, s0 + 0.42));
    rate.setValueAtTime(VAPOR_TAPE_RATE, Math.max(tBase + 0.02, s0 + 0.43));
  });

  // Segment B (Bar 2 Gag: localT 2.50 -> 3.50s): Half-beat (0.25s) slice looped 4 times (needle-skip stutter!)
  const skipSourceOffset = 2.5 * VAPOR_TAPE_RATE; // Exact moment in source buffer at beat 5
  for (let rep = 0; rep < 4; rep++) {
    const f0 = sceneStartT + 2.5 + rep * 0.25;
    const f1 = f0 + 0.25;
    playTapeSegment(f0, f1, skipSourceOffset, (rate, s0) => {
      rate.setValueAtTime(VAPOR_TAPE_RATE, Math.max(0, s0));
    });
  }

  // Segment C (localT 3.50 -> 6.00s): Resumes cleanly on beat, then ramps tape speed back up (0.7937 -> 1.0x)
  // landing squarely on the strong beat entering Scene 19!
  playTapeSegment(sceneStartT + 3.5, sceneStartT + 6.0, 3.5 * VAPOR_TAPE_RATE, (rate, s0, s1) => {
    const rampStart = Math.max(0, s1 - 0.34);
    rate.setValueAtTime(VAPOR_TAPE_RATE, Math.max(0, s0));
    rate.setValueAtTime(VAPOR_TAPE_RATE, rampStart);
    rate.exponentialRampToValueAtTime(1.0, Math.max(rampStart + 0.01, s1));
  });
}
