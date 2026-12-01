/**
 * Unified Real-Time + Offline Procedural Web Audio Soundtrack Engine (`audio/engine.js`).
 *
 * Schedules all 137.0 seconds (2:17 @ 120 BPM) of 《鹈鹕测试》 identically onto:
 * - Browser `AudioContext` (live preview player with Play / Pause / Scrub / Mute)
 * - `OfflineAudioContext` (48 kHz 16-bit stereo WAV export for 4K MP4 muxing!)
 */

import { INTRO_DURATION, SCENES_END, SCENE_DURATION, TOTAL_DURATION, clamp } from '../src/beat/timeline.js';
import {
  playBicycleBell,
  playCameraFlashSfx,
  playChainTick,
  playChipNoise,
  playChipNote,
  playElectricZap,
  playFlute,
  playHandDrum,
  playMetalBell,
  playModernKick,
  playOriginal1UpSfx,
  playOriginalChatPing,
  playOriginalCoinSfx,
  playOscilloscopeBeep,
  playPiano,
  playPipeOrgan,
  playPluck,
  playStringNote,
  playSynthPad,
  playSynthPluck,
  playVocalChant,
  playWindowNudgeSfx,
  playWoodHit,
} from './instruments.js';
import { BEAT, MAIN_CHORDS, MAIN_MELODY, createNoiseBuffer, createReverbIR, midiToHz } from './melody.js';
import { getVaporwaveSourceBuffer, scheduleVaporwaveScene } from './vaporwave.js';

/**
 * Schedule the entire 137.0s soundtrack starting from film time `offsetSec` onto `ctx`.
 */
export async function scheduleSoundtrack(ctx, offsetSec = 0, masterOut = null) {
  const sr = ctx.sampleRate;
  const vaporBuf = await getVaporwaveSourceBuffer(sr);
  const noiseBuf = createNoiseBuffer(ctx, 2.0, 2026);
  const baseCtxTime = ctx instanceof OfflineAudioContext ? 0 : ctx.currentTime + 0.04;
  const toT = (filmT) => baseCtxTime + (filmT - offsetSec);

  // Master bus with gentle hall reverb send + soft limiter/compressor so output never clips
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-10, baseCtxTime);
  comp.knee.setValueAtTime(14, baseCtxTime);
  comp.ratio.setValueAtTime(4.0, baseCtxTime);
  comp.attack.setValueAtTime(0.005, baseCtxTime);
  comp.release.setValueAtTime(0.14, baseCtxTime);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.88, baseCtxTime);
  comp.connect(masterGain).connect(masterOut || ctx.destination);

  // Shared subtle room reverb bus
  const roomConv = ctx.createConvolver();
  roomConv.buffer = createReverbIR(ctx, 1.9, 2.8, 0.35, 303);
  const roomSend = ctx.createGain();
  roomSend.gain.setValueAtTime(0.24, baseCtxTime);
  roomSend.connect(roomConv).connect(comp);

  const dry = comp;
  const wet = roomSend;

  function route(node) {
    node.connect(dry);
    node.connect(wet);
    return node;
  }

  const bus = route(ctx.createGain());
  bus.gain.setValueAtTime(1.0, baseCtxTime);

  // =========================================================================
  // 0. INTRO (0.0 – 5.0 s): Solemn documentary low strings + strong-beat hit at 2.0s + bell into 5.0s
  // =========================================================================
  if (offsetSec < INTRO_DURATION + 0.5) {
    // Deep solemn cello & contrabass drone chord (D2, A2, F#3 -> D2, A2, D3)
    playStringNote(ctx, bus, toT(0.0), 4.6, 38, 0.24, { brightness: 680, attack: 0.4, release: 0.45 });
    playStringNote(ctx, bus, toT(0.0), 4.6, 45, 0.18, { brightness: 760, attack: 0.5, release: 0.45 });
    playStringNote(ctx, bus, toT(0.45), 1.5, 54, 0.13, { brightness: 920, attack: 0.25, release: 0.3 });

    // Strong-beat dramatic documentary punctuation on "——早在自行车被发明之前。" (t = 2.0s!)
    playHandDrum(ctx, bus, noiseBuf, toT(2.0), { freq: 86, endFreq: 42, dur: 0.45, gain: 0.36, slap: 0.08 });
    playStringNote(ctx, bus, toT(2.0), 2.7, 50, 0.17, { brightness: 1100, attack: 0.04, release: 0.35 });
    playStringNote(ctx, bus, toT(2.0), 2.7, 57, 0.13, { brightness: 1050, attack: 0.08, release: 0.35 });

    // Rising anticipation chain ticks & single crisp bicycle bell leading into Scene 1!
    for (let k = 0; k < 4; k++) {
      playChainTick(ctx, dry, noiseBuf, toT(4.0 + k * 0.25), 0.07);
    }
    playBicycleBell(ctx, bus, toT(4.78), 0.22, true);
  }

  // =========================================================================
  // 1..20. TWENTY ART-HISTORY ERAS (5.0 – 125.0 s, 6.0 s = 3 bars each)
  // =========================================================================
  for (let idx = 0; idx < 20; idx++) {
    const eraNum = idx + 1;
    const sT = INTRO_DURATION + idx * SCENE_DURATION;
    const eT = sT + SCENE_DURATION;
    if (offsetSec > eT + 0.5) continue;

    // Subtle recurring bicycle chain rhythmic pulse (soft mechanical glue on non-ambient eras)
    if (![5, 9, 14, 15, 18].includes(eraNum)) {
      for (let b = 0; b < 12; b++) {
        playChainTick(ctx, dry, noiseBuf, toT(sT + b * BEAT + 0.25), 0.032);
      }
    }
    // Gentle brass bell accent on key era milestones (Scenes 1, 6, 11, 16)
    if ([6, 11].includes(eraNum)) {
      playBicycleBell(ctx, bus, toT(sT), 0.14, false);
    }

    // --- 01 撒哈拉岩画: Hand drums + vocal formant chant ---
    if (eraNum === 1) {
      for (let b = 0; b < 12; b++) {
        const t = sT + b * BEAT;
        playHandDrum(ctx, bus, noiseBuf, toT(t), {
          freq: b % 2 === 0 ? 112 : 178,
          endFreq: b % 2 === 0 ? 58 : 115,
          dur: 0.24,
          gain: b % 4 === 0 ? 0.52 : 0.36,
          slap: b % 2 === 1 ? 0.36 : 0.14,
        });
        if (b % 2 === 1) {
          playHandDrum(ctx, bus, noiseBuf, toT(t + 0.25), { freq: 210, endFreq: 140, dur: 0.14, gain: 0.26, slap: 0.38 });
        }
      }
      playVocalChant(ctx, bus, toT(sT), 5.8, 50, 0.22, 'oh');
      playVocalChant(ctx, bus, toT(sT), 5.8, 57, 0.15, 'ah');
      MAIN_MELODY.forEach(([b, d, m, v], k) => {
        playVocalChant(ctx, bus, toT(sT + b * BEAT), d * BEAT * 1.1, m - 12, 0.34 * v, k % 3 === 0 ? 'oh' : 'ah');
      });
    }

    // --- 02 埃及壁画: Arched Egyptian harp (gracious pause shimmer in Bar 2!) ---
    else if (eraNum === 2) {
      for (const [b, d, root, ch] of MAIN_CHORDS) {
        ch.forEach((m, i) => {
          playPluck(ctx, bus, toT(sT + b * BEAT + i * 0.055), d * BEAT, m, 0.11, 'harp');
        });
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, root, 0.18, 'harp');
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        // Subtle Hijaz exotic flavor + Bar-2 dignified half-time pose shimmer
        const exoticM = m === 76 ? 75 : m;
        if (b >= 4.0 && b < 8.0 && b % 1.0 !== 0) return; // Breath/hold during Egyptian freeze pose!
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT * 1.4, exoticM, 0.22 * v, 'harp');
      });
    }

    // --- 03 汉画像石拓片: Han bronze chime bells (编钟) + ceremonial drum ---
    else if (eraNum === 3) {
      for (let b = 0; b < 12; b += 2) {
        playHandDrum(ctx, bus, noiseBuf, toT(sT + b * BEAT), {
          freq: 92,
          endFreq: 48,
          dur: 0.36,
          gain: b % 4 === 0 ? 0.34 : 0.22,
          slap: 0.08,
        });
      }
      for (const [b, , root] of MAIN_CHORDS) {
        playMetalBell(ctx, bus, toT(sT + b * BEAT), root + 12, 0.14, 'bianzhong');
      }
      MAIN_MELODY.forEach(([b, , m, v]) => {
        playMetalBell(ctx, bus, toT(sT + b * BEAT), m, 0.17 * v, 'bianzhong');
      });
    }

    // --- 04 唐代白描: Tang Pipa (琵琶) + Bar-2 wind whoosh ---
    else if (eraNum === 4) {
      for (const [b, d, root, ch] of MAIN_CHORDS) {
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, root + 12, 0.28, 'pipa');
        playPluck(ctx, bus, toT(sT + b * BEAT + 0.25), d * BEAT * 0.7, ch[0], 0.18, 'pipa');
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.38 * v, 'pipa');
        // Fast Tang pipa tremolo (轮指) ornament on Bar-2 high notes!
        if (b >= 4 && b < 8 && d >= 0.65) {
          for (let r = 1; r <= 3; r++) {
            playPluck(ctx, bus, toT(sT + b * BEAT + r * 0.085), 0.16, m, 0.24 * v, 'pipa');
          }
        }
      });
      // Airy silk-ribbon wind gust across Bar 2
      const wt = toT(sT + 1.8);
      if (wt >= 0) {
        const wn = ctx.createBufferSource();
        wn.buffer = noiseBuf;
        const wbp = ctx.createBiquadFilter();
        wbp.type = 'bandpass';
        wbp.frequency.setValueAtTime(520, wt);
        wbp.frequency.exponentialRampToValueAtTime(1650, wt + 1.1);
        wbp.frequency.exponentialRampToValueAtTime(480, wt + 2.4);
        wbp.Q.setValueAtTime(3.2, wt);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.0001, wt);
        wg.gain.linearRampToValueAtTime(0.11, wt + 0.9);
        wg.gain.exponentialRampToValueAtTime(0.0001, wt + 2.5);
        wn.connect(wbp).connect(wg).connect(bus);
        wn.start(wt, 0.1, 2.6);
      }
    }

    // --- 05 宋代山水: Song Guqin (古琴) sparse silk strings & harmonics ---
    else if (eraNum === 5) {
      for (const [b, d, root] of MAIN_CHORDS) {
        if (b % 4 === 0) playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, root, 0.22, 'guqin');
      }
      // Spacious poetic phrasing mirroring colossal peak & mountain mist
      MAIN_MELODY.forEach(([b, d, m, v], k) => {
        if (k % 2 === 1 && b < 8) return;
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT * 1.8, m - 12, 0.24 * v, 'guqin');
      });
      // Delicate high harmonic overtone chime when camera zooms in at localT = 2.0s!
      playMetalBell(ctx, bus, toT(sT + 2.0), 86, 0.09, 'bianzhong');
    }

    // --- 06 清明上河图: Bamboo Flute (笛子) + Festive Drum & Gong (锣鼓) ---
    else if (eraNum === 6) {
      for (let b = 0; b < 12; b++) {
        const t = sT + b * BEAT;
        if (b % 2 === 0) {
          playHandDrum(ctx, bus, noiseBuf, toT(t), { freq: 135, endFreq: 72, dur: 0.16, gain: 0.25, slap: 0.22 });
        } else {
          playWoodHit(ctx, bus, toT(t), 920, 0.17, 0.06);
        }
        if (b === 0 || b === 4 || b === 8) {
          playMetalBell(ctx, bus, toT(t), 69, 0.14, 'gong');
        }
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playFlute(ctx, bus, noiseBuf, toT(sT + b * BEAT), d * BEAT, m, 0.2 * v, 'dizi');
      });
    }

    // --- 07 玛雅抄本: Clay Ocarina (陶笛) + Wooden Slit Drum (木鼓) + pedal-count wood tap ---
    else if (eraNum === 7) {
      for (let b = 0; b < 12; b++) {
        const t = sT + b * BEAT;
        // Two-tone teponaztli wooden slit drum (D4 / A3)
        playWoodHit(ctx, bus, toT(t), b % 2 === 0 ? 440 : 587.3, 0.24, 0.13);
        if (b % 2 === 0) {
          playHandDrum(ctx, bus, noiseBuf, toT(t), { freq: 118, endFreq: 80, dur: 0.18, gain: 0.24, slap: 0.1 });
        }
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playFlute(ctx, bus, noiseBuf, toT(sT + b * BEAT), d * BEAT, m, 0.21 * v, 'ocarina');
      });
    }

    // --- 08 莫卧儿细密画: Sitar (西塔琴) + Tabla (塔布拉鼓) + Tanpura D-A drone ---
    else if (eraNum === 8) {
      playStringNote(ctx, bus, toT(sT), 5.8, 38, 0.11, { brightness: 1100, attack: 0.15, vibratoCents: 3 });
      playStringNote(ctx, bus, toT(sT), 5.8, 45, 0.08, { brightness: 1300, attack: 0.15, vibratoCents: 3 });
      for (let b = 0; b < 12; b++) {
        const t = sT + b * BEAT;
        // Tabla bayan (pitched bass) + dayan (bright harmonic tap)
        playHandDrum(ctx, bus, noiseBuf, toT(t), {
          freq: b % 2 === 0 ? 155 : 295,
          endFreq: b % 2 === 0 ? 110 : 285,
          dur: 0.18,
          gain: 0.28,
          slap: 0.22,
        });
        playWoodHit(ctx, bus, toT(t + 0.25), 587, 0.12, 0.06);
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.2 * v, 'sitar');
      });
    }

    // --- 09 八大山人写意: Solitary Xiao Flute (箫) with vast poetic rests! ---
    else if (eraNum === 9) {
      const sparseXiao = [
        [0.0, 1.4, 62, 0.9],
        [2.0, 1.6, 69, 0.95],
        [4.5, 1.8, 74, 0.85], // Aloof gaze during Bar-2 white-eye roll!
        [8.0, 1.5, 66, 0.88],
        [10.0, 1.6, 62, 0.82],
      ];
      for (const [b, d, m, v] of sparseXiao) {
        playFlute(ctx, bus, noiseBuf, toT(sT + b * BEAT), d * BEAT, m, 0.25 * v, 'xiao');
      }
    }

    // --- 10 爪哇皮影戏: Javanese Gamelan (甘美兰) shimmering bronze metallophones + deep gong ---
    else if (eraNum === 10) {
      // Deep gong ageng on bar downbeats
      for (const b of [0, 4, 8]) {
        playMetalBell(ctx, bus, toT(sT + b * BEAT), 38, 0.28, 'gong');
      }
      // Kendhang puppet cue drums
      for (let b = 0; b < 12; b++) {
        playHandDrum(ctx, bus, noiseBuf, toT(sT + b * BEAT), {
          freq: b % 2 === 0 ? 130 : 240,
          endFreq: b % 2 === 0 ? 85 : 190,
          dur: 0.14,
          gain: 0.18,
          slap: 0.26,
        });
      }
      // Slendro-inflected sparkling bronze saron/gender melody
      MAIN_MELODY.forEach(([b, , m, v]) => {
        playMetalBell(ctx, bus, toT(sT + b * BEAT), m, 0.16 * v, 'gamelan');
        if (b % 1.0 === 0) playMetalBell(ctx, bus, toT(sT + b * BEAT + 0.25), m - 12, 0.09 * v, 'gamelan');
      });
    }

    // --- 11 浮世绘: Edo Shamisen (三味线) + Hyoshigi wooden clappers (拍子木) ---
    else if (eraNum === 11) {
      for (let b = 0; b < 12; b += 2) {
        playWoodHit(ctx, bus, toT(sT + b * BEAT), 1380, 0.34, 0.05); // Crisp hyoshigi clack!
        playHandDrum(ctx, bus, noiseBuf, toT(sT + b * BEAT + 0.5), { freq: 165, endFreq: 110, dur: 0.14, gain: 0.24, slap: 0.25 });
      }
      for (const [b, d, root] of MAIN_CHORDS) {
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, root + 12, 0.3, 'shamisen');
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.38 * v, 'shamisen');
      });
    }

    // --- 12 梵高《星月夜》: Swirling Lush Romantic Strings ---
    else if (eraNum === 12) {
      for (const [b, d, root, ch] of MAIN_CHORDS) {
        playStringNote(ctx, bus, toT(sT + b * BEAT), d * BEAT, root, 0.15, { brightness: 950, attack: 0.08 });
        ch.slice(0, 3).forEach((m, i) => {
          playStringNote(ctx, bus, toT(sT + b * BEAT + i * 0.12), d * BEAT * 0.8, m, 0.065, {
            brightness: 1700,
            attack: 0.08,
            vibratoRate: 5.8,
            vibratoCents: 14,
          });
        });
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playStringNote(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.14 * v, {
          brightness: 2600,
          attack: 0.05,
          release: 0.16,
          vibratoCents: 16,
        });
      });
    }

    // --- 13 蒙克《呐喊》: Agitated Strings -> Sudden Out-of-Tune Shriek in Bar 2! ---
    else if (eraNum === 13) {
      for (const [b, d, root] of MAIN_CHORDS) {
        playStringNote(ctx, bus, toT(sT + b * BEAT), d * BEAT, root, 0.16, {
          brightness: 1100,
          attack: 0.04,
          detuneSpread: b >= 4 && b < 8 ? 28 : 10,
        });
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        if (b >= 4.0 && b < 8.0) return; // Replaced by the startled out-of-tune violin shriek!
        playStringNote(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.14 * v, {
          brightness: 2400,
          attack: 0.03,
          detuneSpread: 14,
        });
      });
      // Bar 2 (localT 2.0 -> 4.0s): Piercing out-of-tune Expressionist string shriek!!
      playStringNote(ctx, bus, toT(sT + 2.0), 1.65, 80, 0.16, {
        brightness: 4400,
        attack: 0.06,
        release: 0.25,
        vibratoRate: 9.5,
        vibratoCents: 48,
        detuneSpread: 42,
        glideToMidi: 91.4, // Deliberately microtonally out-of-tune!
      });
      playStringNote(ctx, bus, toT(sT + 2.06), 1.55, 74.6, 0.13, {
        brightness: 3800,
        attack: 0.08,
        release: 0.25,
        vibratoRate: 8.8,
        vibratoCents: 55,
        detuneSpread: 38,
        glideToMidi: 84.7, // Clashing tritone/quarter-tone dissonance!
      });
    }

    // --- 14 《诺斯费拉图》: Silent-Film Upright Piano + Gothic Pipe Organ (minor/ominous inflection!) ---
    else if (eraNum === 14) {
      const organChords = [
        [0, 4, [38, 50, 53, 57]], // Dm
        [4, 4, [34, 46, 50, 53]], // Bb
        [8, 4, [33, 45, 49, 55]], // A7
      ];
      for (const [b, d, midis] of organChords) {
        for (const m of midis) playPipeOrgan(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.075);
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        // Minor-key gothic silent-cinema twist (F# -> F natural, B -> Bb)
        const gothicM = m === 78 ? 77 : m === 83 ? 82 : m;
        playPiano(ctx, bus, toT(sT + b * BEAT), d * BEAT, gothicM, 0.21 * v, 'honky');
      });
      // Special 14 -> 15 Electrified Shadow Transition Zap right on Frame 15 downbeat (t = 89.0s)!
      playElectricZap(ctx, bus, noiseBuf, toT(eT - 0.04), 0.26);
    }

    // --- 15 示波器矢量图: Pure Sine Beep + 60Hz Tube Hum + Bar-2 Lissajous Pitch Warp! ---
    else if (eraNum === 15) {
      // Warm 60 Hz + 120 Hz analog vacuum-tube hum bed
      const ht0 = Math.max(0, toT(sT));
      const ht1 = toT(eT);
      if (ht1 > 0) {
        for (const [freq, amp] of [
          [60, 0.08],
          [120, 0.035],
        ]) {
          const hum = ctx.createOscillator();
          hum.type = 'sine';
          hum.frequency.setValueAtTime(freq, ht0);
          const hg = ctx.createGain();
          hg.gain.setValueAtTime(amp, ht0);
          hg.gain.setValueAtTime(amp, Math.max(ht0 + 0.01, ht1 - 0.04));
          hg.gain.linearRampToValueAtTime(0.0001, ht1 + 0.02);
          hum.connect(hg).connect(dry);
          hum.start(ht0);
          hum.stop(ht1 + 0.04);
        }
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        const noteLocalT = b * BEAT;
        const isLissajous = noteLocalT >= 2.4 && noteLocalT < 3.5;
        playOscilloscopeBeep(ctx, dry, toT(sT + noteLocalT), d * BEAT, m, 0.2 * v, isLissajous);
      });
      // Crisp snap-back ping when engineer twists knob back at localT = 3.5s!
      playOscilloscopeBeep(ctx, dry, toT(sT + 3.5), 0.14, 86, 0.24, false);
    }

    // --- 16 8-bit 像素游戏: 4-Channel Chiptune (2x Square, 1x Triangle, 1x Noise) + Coins & 1UP! ---
    else if (eraNum === 16) {
      // Channel 1 (Square Lead): Main melody
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playChipNote(ctx, dry, toT(sT + b * BEAT), d * BEAT * 0.9, m, 0.14 * v, 'square');
      });
      // Channel 2 (Square Harmony Arpeggios): classic 16th-note NES chord shimmer
      for (const [b, d, , ch] of MAIN_CHORDS) {
        const steps = Math.floor(d * 4);
        for (let k = 0; k < steps; k++) {
          const noteM = ch[k % ch.length];
          playChipNote(ctx, dry, toT(sT + b * BEAT + k * 0.125), 0.1, noteM, 0.065, 'square');
        }
      }
      // Channel 3 (Triangle Bass): punchy octave bassline
      for (const [b, d, root] of MAIN_CHORDS) {
        const steps = Math.floor(d * 2);
        for (let k = 0; k < steps; k++) {
          playChipNote(ctx, dry, toT(sT + b * BEAT + k * 0.25), 0.22, root + (k % 2 === 1 ? 12 : 0), 0.2, 'triangle');
        }
      }
      // Channel 4 (Noise Drums)
      for (let b = 0; b < 12; b++) {
        playChipNoise(ctx, dry, noiseBuf, toT(sT + b * BEAT), 0.055, b % 2 === 1 ? 0.13 : 0.06, b % 2 === 1 ? 1800 : 6200);
      }
      // Original Coin Pickup SFX across the mid-air pit jump + 1UP fanfare squarely on strong beat localT = 3.0s!
      playOriginalCoinSfx(ctx, dry, toT(sT + 2.35), 0.16);
      playOriginalCoinSfx(ctx, dry, toT(sT + 2.68), 0.16);
      playOriginal1UpSfx(ctx, dry, toT(sT + 3.0), 0.19);
    }

    // --- 17 早期聊天窗口: 2000s MIDI Ringtone + Original Message Ping Percussion + Window Nudge! ---
    else if (eraNum === 17) {
      for (const [b, d, root] of MAIN_CHORDS) {
        playPiano(ctx, bus, toT(sT + b * BEAT), d * BEAT, root + 12, 0.14, 'midi');
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playPiano(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.19 * v, 'midi');
      });
      // Original message ping beeps used rhythmically as percussion!
      for (let b = 0; b < 12; b++) {
        if (b % 2 === 1) playOriginalChatPing(ctx, dry, toT(sT + b * BEAT), 0.13, b % 4 === 3);
      }
      // Window Nudge rattle synced to Bar-2 strong beats (localT = 2.0s & 3.0s!)
      playWindowNudgeSfx(ctx, dry, toT(sT + 2.0), 0.26);
      playWindowNudgeSfx(ctx, dry, toT(sT + 3.0), 0.26);
    }

    // --- 18 蒸汽波: Exact 4-Step Slowed 151.2 BPM -> 120 BPM Cassette Tape Pipeline! ---
    else if (eraNum === 18) {
      scheduleVaporwaveScene(ctx, dry, vaporBuf, noiseBuf, toT, sT);
    }

    // --- 19 竖屏短视频: Punchy Modern Short-Video Pop Beat ---
    else if (eraNum === 19) {
      for (let b = 0; b < 12; b++) {
        const t = sT + b * BEAT;
        // Tight four-on-the-floor / pop-trap kick + snappy clap + hi-hat
        playModernKick(ctx, dry, toT(t), 0.36);
        if (b % 2 === 1) playChipNoise(ctx, dry, noiseBuf, toT(t), 0.08, 0.18, 1600);
        playChipNoise(ctx, dry, noiseBuf, toT(t + 0.25), 0.03, 0.07, 7200);
      }
      for (const [b, d, root] of MAIN_CHORDS) {
        playSynthPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, root, 0.2);
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playSynthPluck(ctx, bus, toT(sT + b * BEAT), d * BEAT, m, 0.2 * v);
      });
    }

    // --- 20 代码美学: Clean Piano + Shimmering Synth Pads + Mechanical Key Clicks ---
    else if (eraNum === 20) {
      for (const [b, d, root, ch] of MAIN_CHORDS) {
        playSynthPad(ctx, bus, toT(sT + b * BEAT), d * BEAT, [root, ...ch], 0.068);
        playPiano(ctx, bus, toT(sT + b * BEAT), d * BEAT, root + 12, 0.15, 'clean');
      }
      MAIN_MELODY.forEach(([b, d, m, v]) => {
        playPiano(ctx, bus, toT(sT + b * BEAT), d * BEAT * 1.15, m, 0.22 * v, 'clean');
      });
      // Delicate rhythmic mechanical-keyboard taps synced to SVG code lines typing out (0..4.2s)
      for (let k = 0; k < 24; k++) {
        playChainTick(ctx, dry, noiseBuf, toT(sT + k * 0.175), 0.035);
      }
    }
  }

  // =========================================================================
  // OUTRO (125.0 – 137.0 s): Full-Ensemble Tutti -> Fade during Zoom + Flash Pops -> Lone Closing Bell!
  // =========================================================================
  if (offsetSec < TOTAL_DURATION) {
    // Bars 1–3 (125.0 -> 131.5s): All-era grand ensemble tutti fading gracefully as camera zooms into Cell 21!
    const outroGroup = ctx.createGain();
    const oStart = Math.max(0, toT(SCENES_END));
    const fadeStart = Math.max(oStart + 0.05, toT(SCENES_END + 3.5));
    const fadeEnd = Math.max(fadeStart + 0.05, toT(SCENES_END + 7.2));

    outroGroup.gain.setValueAtTime(1.0, oStart);
    outroGroup.gain.setValueAtTime(1.0, fadeStart);
    outroGroup.gain.exponentialRampToValueAtTime(0.0001, fadeEnd);
    outroGroup.connect(bus);

    // Grand multi-era ensemble playing the 3-bar theme + gentle bar-4 fade cadence
    for (const [b, d, root, ch] of MAIN_CHORDS) {
      playStringNote(ctx, outroGroup, toT(SCENES_END + b * BEAT), d * BEAT, root, 0.17, { brightness: 1200, attack: 0.08 });
      playSynthPad(ctx, outroGroup, toT(SCENES_END + b * BEAT), d * BEAT, ch, 0.06);
      playPluck(ctx, outroGroup, toT(SCENES_END + b * BEAT), d * BEAT, root + 12, 0.15, 'harp');
    }
    MAIN_MELODY.forEach(([b, d, m, v], k) => {
      const t = toT(SCENES_END + b * BEAT);
      playPiano(ctx, outroGroup, t, d * BEAT, m, 0.16 * v, 'clean');
      playStringNote(ctx, outroGroup, t, d * BEAT, m, 0.1 * v, { brightness: 2600, attack: 0.04 });
      if (k % 2 === 0) playFlute(ctx, outroGroup, noiseBuf, t, d * BEAT, m, 0.1 * v, 'dizi');
      if (k % 3 === 0) playMetalBell(ctx, outroGroup, t, m, 0.08 * v, 'gamelan');
    });
    // Celebratory percussion across Bars 1–2 (125..129s)
    for (let b = 0; b < 8; b++) {
      playModernKick(ctx, outroGroup, toT(SCENES_END + b * BEAT), 0.22);
      if (b % 2 === 1) playWoodHit(ctx, outroGroup, toT(SCENES_END + b * BEAT), 1100, 0.12, 0.05);
    }

    // Camera flash shutter pops squarely on strong beats during Cell 21 zoom-in (outroT = 4.0, 5.0, 6.0, 7.0s!)
    for (const ft of [4.0, 5.0, 6.0, 7.0]) {
      playCameraFlashSfx(ctx, bus, noiseBuf, toT(SCENES_END + ft), 0.44);
    }

    // FINAL BEAT: Deadpan silence over empty chair, then ONE crisp lone bicycle bell as pelican zips behind!
    playBicycleBell(ctx, bus, toT(SCENES_END + 10.35), 0.34, true);
  }
}

/**
 * Render the entire 137.0 s stereo soundtrack via OfflineAudioContext and encode to 16-bit PCM WAV.
 */
export async function renderSoundtrackWav(sampleRate = 48000) {
  const numSamples = Math.ceil(TOTAL_DURATION * sampleRate);
  const off = new OfflineAudioContext(2, numSamples, sampleRate);
  await scheduleSoundtrack(off, 0, off.destination);
  const buffer = await off.startRendering();

  const chL = buffer.getChannelData(0);
  const chR = buffer.getChannelData(1);

  // Measure peak & normalize gently if needed (headroom -1 dBFS)
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < chL.length; i++) {
    const al = Math.abs(chL[i]);
    const ar = Math.abs(chR[i]);
    if (al > peak) peak = al;
    if (ar > peak) peak = ar;
    sumSq += chL[i] * chL[i] + chR[i] * chR[i];
  }
  const scale = peak > 0.92 ? 0.92 / peak : 1.0;
  const rms = Math.sqrt(sumSq / (chL.length * 2)) * scale;

  // Encode standard 44-byte RIFF WAVE 16-bit signed stereo PCM
  const dataBytes = chL.length * 2 * 2;
  const wav = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(wav);
  const writeStr = (offByte, s) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offByte + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true); // Byte rate
  view.setUint16(32, 4, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let pos = 44;
  for (let i = 0; i < chL.length; i++) {
    const l = clamp(chL[i] * scale, -1, 1);
    const r = clamp(chR[i] * scale, -1, 1);
    view.setInt16(pos, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    pos += 2;
    view.setInt16(pos, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    pos += 2;
  }

  return {
    wav,
    duration: buffer.duration,
    sampleRate,
    peakDb: 20 * Math.log10(Math.max(1e-6, peak * scale)),
    rmsDb: 20 * Math.log10(Math.max(1e-6, rms)),
  };
}

/**
 * Interactive Browser Preview Audio Controller (`LiveAudioPlayer`).
 * Supports instant Play, Pause, Seek, and Mute with sample-accurate clock sync!
 */
export class LiveAudioPlayer {
  constructor() {
    this.ctx = null;
    this.gainNode = null;
    this.muted = false;
    this.playing = false;
    this.startFilmT = 0;
    this.startCtxT = 0;
    this._sessionId = 0;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.02);
    }
  }

  async start(filmT) {
    this.stop();
    const mySession = ++this._sessionId;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.muted ? 0 : 1, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Pre-schedule full soundtrack from filmT
    await scheduleSoundtrack(ctx, filmT, masterGain);
    if (mySession !== this._sessionId) {
      try {
        ctx.close();
      } catch (_) {}
      return;
    }

    this.ctx = ctx;
    this.gainNode = masterGain;
    this.startFilmT = filmT;
    this.startCtxT = ctx.currentTime + 0.04;
    this.playing = true;
  }

  getFilmTime() {
    if (!this.playing || !this.ctx) return this.startFilmT;
    return clamp(this.startFilmT + Math.max(0, this.ctx.currentTime - this.startCtxT), 0, TOTAL_DURATION);
  }

  stop() {
    this._sessionId++;
    this.playing = false;
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch (_) {}
      this.ctx = null;
      this.gainNode = null;
    }
  }
}
