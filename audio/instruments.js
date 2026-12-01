/**
 * Procedural Web Audio Instrument Library (`audio/instruments.js`).
 * Pure synthesis voices for all 20 historical eras + Intro/Outro + bicycle bell & chain + SFX.
 * Zero external audio samples.
 */

import { midiToHz } from './melody.js';

/**
 * Helper to create an ADSR gain envelope cleanly on any AudioContext / OfflineAudioContext.
 */
function makeEnv(ctx, t0, dur, peak, { a = 0.01, d = 0.08, s = 0.65, r = 0.12 } = {}) {
  const g = ctx.createGain();
  const safeStart = Math.max(0, t0);
  const attackEnd = safeStart + Math.max(0.003, a);
  const decayEnd = Math.min(safeStart + dur, attackEnd + d);
  const relStart = Math.max(decayEnd, safeStart + dur);
  const relEnd = relStart + Math.max(0.015, r);

  g.gain.setValueAtTime(0.0001, safeStart);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), attackEnd);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * s), decayEnd);
  g.gain.setValueAtTime(Math.max(0.0002, peak * s), relStart);
  g.gain.exponentialRampToValueAtTime(0.0001, relEnd);
  return { node: g, endTime: relEnd };
}

/**
 * 0. Recurring Percussion: Crisp Bicycle Chain Tick & Brass Bicycle Bell ("ring-ring!")
 */
export function playChainTick(ctx, dest, noiseBuf, t0, gain = 0.05) {
  if (t0 < 0) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(6400, t0);
  bp.Q.setValueAtTime(5.5, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.022);
  src.connect(bp).connect(g).connect(dest);
  src.start(t0, 0.05, 0.03);
}

export function playBicycleBell(ctx, dest, t0, gain = 0.24, doubleStrike = true) {
  if (t0 < 0) return;
  const strikes = doubleStrike ? [0, 0.092] : [0];
  const baseHz = 2349.3; // Crisp D7 brass bicycle dome bell!
  const partials = [
    [1.0, 1.0, 0.95],
    [2.756, 0.42, 0.55],
    [5.404, 0.16, 0.28],
  ];
  for (const dt of strikes) {
    const st = t0 + dt;
    for (const [ratio, amp, dec] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz * ratio, st);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(gain * amp, st + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, st + dec);
      osc.connect(g).connect(dest);
      osc.start(st);
      osc.stop(st + dec + 0.02);
    }
  }
}

/**
 * 1. Solemn Documentary Strings / Romantic Orchestra Strings / Expressionist Shriek
 */
export function playStringNote(ctx, dest, t0, dur, midi, gain = 0.16, opts = {}) {
  if (t0 < 0) return;
  const {
    brightness = 1400,
    attack = 0.12,
    release = 0.28,
    vibratoRate = 5.2,
    vibratoCents = 10,
    detuneSpread = 7,
    glideToMidi = null,
  } = opts;
  const hz = midiToHz(midi);
  const env = makeEnv(ctx, t0, dur, gain, { a: attack, d: 0.12, s: 0.82, r: release });

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(brightness, t0);
  lp.Q.setValueAtTime(1.1, t0);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.setValueAtTime(vibratoRate, t0);
  lfoGain.gain.setValueAtTime(vibratoCents, t0);
  lfo.connect(lfoGain);

  for (const dt of [-detuneSpread, detuneSpread]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(hz, t0);
    if (glideToMidi !== null) {
      osc.frequency.exponentialRampToValueAtTime(midiToHz(glideToMidi), t0 + dur);
    }
    osc.detune.setValueAtTime(dt, t0);
    lfoGain.connect(osc.detune);
    osc.connect(lp);
    osc.start(t0);
    osc.stop(env.endTime + 0.02);
  }
  lfo.start(t0);
  lfo.stop(env.endTime + 0.02);

  lp.connect(env.node).connect(dest);
}

/**
 * 2. Hand Drum / Djembe / Frame Drum / Tanggu / Slit Drum / Tabla
 */
export function playHandDrum(ctx, dest, noiseBuf, t0, { freq = 115, endFreq = 58, dur = 0.22, gain = 0.34, slap = 0.18 } = {}) {
  if (t0 < 0) return;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), t0 + dur * 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);

  if (slap > 0 && noiseBuf) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, t0);
    bp.Q.setValueAtTime(2.2, t0);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.linearRampToValueAtTime(gain * slap, t0 + 0.003);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    n.connect(bp).connect(ng).connect(dest);
    n.start(t0, 0.1, 0.07);
  }
}

/**
 * 3. Saharan Vocal Formant Chant (dual parallel bandpass vocal-tract formants)
 */
export function playVocalChant(ctx, dest, t0, dur, midi, gain = 0.18, vowel = 'ah') {
  if (t0 < 0) return;
  const formants = vowel === 'oh' ? [450, 950] : [730, 1220];
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(midiToHz(midi), t0);

  const vib = ctx.createOscillator();
  const vg = ctx.createGain();
  vib.frequency.setValueAtTime(4.8, t0);
  vg.gain.setValueAtTime(14, t0);
  vib.connect(vg).connect(osc.detune);

  const env = makeEnv(ctx, t0, dur, gain, { a: 0.06, d: 0.08, s: 0.78, r: 0.16 });
  for (const f of formants) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(f, t0);
    bp.Q.setValueAtTime(6.0, t0);
    osc.connect(bp).connect(env.node);
  }
  env.node.connect(dest);
  osc.start(t0);
  vib.start(t0);
  osc.stop(env.endTime + 0.02);
  vib.stop(env.endTime + 0.02);
}

/**
 * 4. Plucked Strings: Egyptian Harp, Tang Pipa, Song Guqin, Mughal Sitar, Edo Shamisen
 */
export function playPluck(ctx, dest, t0, dur, midi, gain = 0.22, style = 'harp') {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';

  let decay = Math.max(0.28, dur * 1.4);
  if (style === 'harp') {
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(hz * 2, t0);
    filt.frequency.setValueAtTime(Math.min(5200, hz * 6), t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(400, hz * 1.4), t0 + 0.45);
    decay = 0.95;
  } else if (style === 'pipa') {
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(hz * 2.003, t0);
    filt.frequency.setValueAtTime(Math.min(7200, hz * 9), t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(550, hz * 1.8), t0 + 0.22);
    decay = 0.45;
  } else if (style === 'guqin') {
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(hz * 0.97, t0);
    osc.frequency.exponentialRampToValueAtTime(hz, t0 + 0.085); // Authentic guqin 滑音 slide!
    osc2.frequency.setValueAtTime(hz * 2, t0);
    filt.frequency.setValueAtTime(Math.min(2600, hz * 4.5), t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(260, hz * 1.2), t0 + 0.85);
    decay = 1.45;
  } else if (style === 'sitar') {
    osc.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(hz * 0.985, t0);
    osc.frequency.exponentialRampToValueAtTime(hz, t0 + 0.045);
    osc2.frequency.setValueAtTime(hz * 1.006, t0);
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(Math.min(4200, hz * 3.8), t0);
    filt.Q.setValueAtTime(2.6, t0);
    decay = 0.85;
  } else if (style === 'shamisen') {
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(hz * 1.004, t0);
    filt.frequency.setValueAtTime(Math.min(6200, hz * 8), t0);
    filt.frequency.exponentialRampToValueAtTime(Math.max(500, hz * 1.6), t0 + 0.16);
    decay = 0.34;
  }

  if (style !== 'guqin' && style !== 'sitar') {
    osc.frequency.setValueAtTime(hz, t0);
  }

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(style === 'sitar' ? 0.55 : 0.28, t0);

  osc.connect(filt);
  osc2.connect(g2).connect(filt);
  filt.connect(g).connect(dest);
  osc.start(t0);
  osc2.start(t0);
  osc.stop(t0 + decay + 0.02);
  osc2.stop(t0 + decay + 0.02);
}

/**
 * 5. Metallic Percussion & Bells: Han Bianzhong (编钟), Javanese Gamelan (甘美兰), Gong (锣)
 */
export function playMetalBell(ctx, dest, t0, midi, gain = 0.2, style = 'bianzhong') {
  if (t0 < 0) return;
  const f0 = midiToHz(midi);
  let partials;
  let dec;
  if (style === 'gamelan') {
    // Authentic Javanese ombak paired-detuned shimmer!
    partials = [
      [1.0, 0.75],
      [1.009, 0.72],
      [2.01, 0.26],
      [2.93, 0.14],
    ];
    dec = 1.15;
  } else if (style === 'gong') {
    partials = [
      [1.0, 0.9],
      [1.41, 0.45],
      [2.13, 0.28],
      [2.88, 0.18],
    ];
    dec = 1.9;
  } else {
    // Han bronze chime bell (编钟)
    partials = [
      [1.0, 0.85],
      [2.38, 0.35],
      [3.76, 0.16],
    ];
    dec = 1.35;
  }

  for (const [ratio, amp] of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0 * ratio, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain * amp, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
    osc.connect(g).connect(dest);
    osc.start(t0);
    osc.stop(t0 + dec + 0.02);
  }
}

/**
 * 6. Wind Instruments: Dizi Bamboo Flute (笛子), Maya Ocarina (陶笛), Bada Xiao (箫)
 */
export function playFlute(ctx, dest, noiseBuf, t0, dur, midi, gain = 0.2, style = 'dizi') {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const osc = ctx.createOscillator();
  osc.type = style === 'dizi' ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(hz, t0);

  // Subtle expressive pitch attack & vibrato
  const vib = ctx.createOscillator();
  const vg = ctx.createGain();
  vib.frequency.setValueAtTime(style === 'dizi' ? 5.8 : 4.2, t0);
  vg.gain.setValueAtTime(style === 'ocarina' ? 8 : 15, t0);
  vib.connect(vg).connect(osc.detune);

  const env = makeEnv(ctx, t0, dur, gain, {
    a: style === 'xiao' ? 0.09 : 0.035,
    d: 0.06,
    s: 0.8,
    r: style === 'xiao' ? 0.28 : 0.12,
  });

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(style === 'dizi' ? 3800 : style === 'ocarina' ? 2200 : 1850, t0);

  osc.connect(lp).connect(env.node).connect(dest);
  osc.start(t0);
  vib.start(t0);
  osc.stop(env.endTime + 0.02);
  vib.stop(env.endTime + 0.02);

  // Breath air chiff noise
  if (noiseBuf) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(5500, hz * 2.5), t0);
    bp.Q.setValueAtTime(3.2, t0);
    const ng = makeEnv(ctx, t0, dur, gain * (style === 'xiao' ? 0.28 : 0.16), { a: 0.03, d: 0.05, s: 0.5, r: 0.12 });
    n.connect(bp).connect(ng.node).connect(dest);
    n.start(t0, 0.2, Math.min(1.8, dur + 0.25));
  }
}

/**
 * 7. Woodblock / Clappers / Maya Slit Drum (木鼓 / 拍子木 / 梆子)
 */
export function playWoodHit(ctx, dest, t0, freq = 680, gain = 0.22, dur = 0.09) {
  if (t0 < 0) return;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.86, t0 + dur);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(freq * 1.4, t0);
  bp.Q.setValueAtTime(4.0, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(bp).connect(g).connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/**
 * 8. Keyboards & Organs: Silent-Film Piano, Gothic Pipe Organ, Clean Modern Piano, 2000s MIDI Bell-Piano
 */
export function playPiano(ctx, dest, t0, dur, midi, gain = 0.22, style = 'clean') {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const detuneList = style === 'honky' ? [-11, 13] : style === 'midi' ? [0] : [-2.5, 2.5];
  const env = makeEnv(ctx, t0, dur, gain, {
    a: 0.006,
    d: style === 'midi' ? 0.16 : 0.24,
    s: style === 'clean' ? 0.42 : 0.35,
    r: style === 'clean' ? 0.36 : 0.18,
  });

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(style === 'midi' ? 4800 : Math.min(6000, hz * 7), t0);
  lp.frequency.exponentialRampToValueAtTime(Math.max(600, hz * 1.8), t0 + Math.max(0.25, dur));

  for (const dt of detuneList) {
    const o1 = ctx.createOscillator();
    o1.type = style === 'midi' ? 'triangle' : 'sawtooth';
    o1.frequency.setValueAtTime(hz, t0);
    o1.detune.setValueAtTime(dt, t0);
    o1.connect(lp);
    o1.start(t0);
    o1.stop(env.endTime + 0.02);

    if (style === 'clean' || style === 'midi') {
      const o2 = ctx.createOscillator();
      o2.type = 'sine';
      o2.frequency.setValueAtTime(hz * 2, t0);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(style === 'midi' ? 0.45 : 0.22, t0);
      o2.connect(hg).connect(lp);
      o2.start(t0);
      o2.stop(env.endTime + 0.02);
    }
  }
  lp.connect(env.node).connect(dest);
}

export function playPipeOrgan(ctx, dest, t0, dur, midi, gain = 0.14) {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const env = makeEnv(ctx, t0, dur, gain, { a: 0.06, d: 0.05, s: 0.9, r: 0.24 });
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1600, t0);
  for (const [mult, amp] of [
    [0.5, 0.55],
    [1.0, 0.8],
    [2.0, 0.32],
    [3.0, 0.15],
  ]) {
    const osc = ctx.createOscillator();
    osc.type = mult === 1.0 ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(hz * mult, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(amp, t0);
    osc.connect(g).connect(lp);
    osc.start(t0);
    osc.stop(env.endTime + 0.02);
  }
  lp.connect(env.node).connect(dest);
}

/**
 * 9. 1950s Oscilloscope Sine Beep, Tube Hum, Electric Zap & Lissajous FM Warp
 */
export function playOscilloscopeBeep(ctx, dest, t0, dur, midi, gain = 0.22, warp = false) {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(hz, t0);

  if (warp) {
    // Wild FM/pitch warp locked to the 3:4 Lissajous curve twist!
    const fm = ctx.createOscillator();
    const fmg = ctx.createGain();
    fm.frequency.setValueAtTime(14, t0);
    fm.frequency.linearRampToValueAtTime(28, t0 + dur);
    fmg.gain.setValueAtTime(hz * 0.42, t0);
    fm.connect(fmg).connect(osc.frequency);
    fm.start(t0);
    fm.stop(t0 + dur + 0.05);
  }

  const env = makeEnv(ctx, t0, dur, gain, { a: 0.008, d: 0.03, s: 0.85, r: 0.05 });
  osc.connect(env.node).connect(dest);
  osc.start(t0);
  osc.stop(env.endTime + 0.02);
}

export function playElectricZap(ctx, dest, noiseBuf, t0, gain = 0.26) {
  if (t0 < 0) return;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(140, t0);
  osc.frequency.exponentialRampToValueAtTime(1850, t0 + 0.14);
  osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.32);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
  osc.connect(g).connect(dest);
  osc.start(t0);
  osc.stop(t0 + 0.36);

  if (noiseBuf) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400, t0);
    hp.Q.setValueAtTime(2.5, t0);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(gain * 0.65, t0);
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
    n.connect(hp).connect(ng).connect(dest);
    n.start(t0, 0, 0.25);
  }
}

/**
 * 10. Authentic 4-Channel 8-Bit Chiptune (2x Square, 1x Triangle, 1x Noise) + Original Coin & 1UP
 */
export function playChipNote(ctx, dest, t0, dur, midi, gain = 0.14, wave = 'square') {
  if (t0 < 0) return;
  const osc = ctx.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(midiToHz(midi), t0);
  const env = makeEnv(ctx, t0, dur, gain, { a: 0.004, d: 0.02, s: 0.82, r: 0.02 });
  osc.connect(env.node).connect(dest);
  osc.start(t0);
  osc.stop(env.endTime + 0.015);
}

export function playChipNoise(ctx, dest, noiseBuf, t0, dur = 0.06, gain = 0.12, cutoff = 3200) {
  if (t0 < 0 || !noiseBuf) return;
  const n = ctx.createBufferSource();
  n.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(cutoff, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(hp).connect(g).connect(dest);
  n.start(t0, 0.15, dur + 0.02);
}

export function playOriginalCoinSfx(ctx, dest, t0, gain = 0.18) {
  // 100% original crisp two-step D-major pentatonic chirp (A5 -> D6, distinct from Mario B5->E6!)
  if (t0 < 0) return;
  playChipNote(ctx, dest, t0, 0.055, 81, gain, 'square');
  playChipNote(ctx, dest, t0 + 0.058, 0.14, 86, gain * 0.92, 'square');
}

export function playOriginal1UpSfx(ctx, dest, t0, gain = 0.18) {
  // Original celebratory 4-note ascending arpeggio fanfare (D5-F#5-A5-D6)
  if (t0 < 0) return;
  const notes = [74, 78, 81, 86];
  notes.forEach((m, i) => playChipNote(ctx, dest, t0 + i * 0.068, 0.08, m, gain, 'square'));
}

/**
 * 11. 2000s Original Chat Ping & Retro Window-Nudge Rattle
 */
export function playOriginalChatPing(ctx, dest, t0, gain = 0.16, high = false) {
  if (t0 < 0) return;
  const base = high ? 1174.66 : 880.0; // D6 / A5 glassy woody ping
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(base, t0);
  o.frequency.exponentialRampToValueAtTime(base * 1.25, t0 + 0.045);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + 0.16);
}

export function playWindowNudgeSfx(ctx, dest, t0, gain = 0.24) {
  if (t0 < 0) return;
  // Tactile retro spring buzz rattle (5 quick pulses!)
  for (let i = 0; i < 5; i++) {
    const st = t0 + i * 0.058;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(160 + (i % 2) * 55, st);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * (1 - i * 0.14), st);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.05);
    o.connect(g).connect(dest);
    o.start(st);
    o.stop(st + 0.055);
  }
}

/**
 * 12. Modern Pop Kick/Hat/Pluck & Clean Synth Pad (Scenes 19 & 20)
 */
export function playModernKick(ctx, dest, t0, gain = 0.36) {
  if (t0 < 0) return;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(138, t0);
  o.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
  o.connect(g).connect(dest);
  o.start(t0);
  o.stop(t0 + 0.24);
}

export function playSynthPluck(ctx, dest, t0, dur, midi, gain = 0.18) {
  if (t0 < 0) return;
  const hz = midiToHz(midi);
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(hz, t0);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(7000, hz * 8), t0);
  lp.frequency.exponentialRampToValueAtTime(Math.max(420, hz * 1.4), t0 + 0.18);
  const env = makeEnv(ctx, t0, dur, gain, { a: 0.006, d: 0.12, s: 0.35, r: 0.14 });
  o.connect(lp).connect(env.node).connect(dest);
  o.start(t0);
  o.stop(env.endTime + 0.02);
}

export function playSynthPad(ctx, dest, t0, dur, midis, gain = 0.075) {
  if (t0 < 0) return;
  const env = makeEnv(ctx, t0, dur, gain, { a: 0.28, d: 0.2, s: 0.8, r: 0.45 });
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1600, t0);
  for (const m of midis) {
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(midiToHz(m), t0);
    o.connect(lp);
    o.start(t0);
    o.stop(env.endTime + 0.02);
  }
  lp.connect(env.node).connect(dest);
}

/**
 * 13. Outro Press-Conference Camera Flash Shutter Pop!
 */
export function playCameraFlashSfx(ctx, dest, noiseBuf, t0, gain = 0.26) {
  if (t0 < 0 || !noiseBuf) return;
  // Crisp mechanical shutter click
  const n = ctx.createBufferSource();
  n.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2800, t0);
  bp.Q.setValueAtTime(1.8, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
  n.connect(bp).connect(g).connect(dest);
  n.start(t0, 0.3, 0.06);

  // Subtle classic strobe capacitor recharge whine
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(1900, t0 + 0.04);
  o.frequency.exponentialRampToValueAtTime(4600, t0 + 0.28);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t0 + 0.04);
  og.gain.linearRampToValueAtTime(gain * 0.14, t0 + 0.08);
  og.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.30);
  o.connect(og).connect(dest);
  o.start(t0 + 0.04);
  o.stop(t0 + 0.32);
}
