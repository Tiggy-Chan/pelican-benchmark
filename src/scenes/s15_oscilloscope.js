/**
 * Scene 15: 示波器矢量图 · Oscilloscope Vector (1950s CRT Green Phosphor Display)
 * Time span: 89.0 – 95.0 s (3 bars @ 120 BPM)
 *
 * Authentic 1950s laboratory analog cathode-ray oscillograph:
 * - Matte dark-charcoal crinkle-enamel metal panel (#101512) with corner hex bolts,
 *   ventilation louvers, riveted instrument nameplate, glowing ruby power jewel lamp,
 *   X-Y banana binding posts, and a recessed circular green phosphor CRT screen
 *   with etched graticule grid, center crosshairs, and fine scanlines.
 * - Bottom-right 3 fluted 1950s Bakelite rotary knobs (FREQ X, PHASE, GAIN).
 * - Continuous glowing green 60Hz baseline oscilloscope trace along ROAD_Y = 790
 *   connecting seamlessly at x = 0 and x = 1000.
 * - Special 14 -> 15 electrified shadow reception (localT = 0.0-0.75s, synced to env.electricPulse):
 *   the Nosferatu shadow enters across the left seam surging with phosphor voltage arcs
 *   and dissolves into pure glowing green vector electron-beam traces.
 * - Core Bar 2 Gag: retro technical-manual line-art engineer's hand reaches in from
 *   bottom-right and twists the PHASE knob wildly -> the entire vector pelican & bicycle
 *   morph smoothly into a radiant rotating 3:4 Lissajous curve inside the circular CRT ->
 *   on the exact beat (localT = 3.50s), the hand snaps the knob back to zero and the
 *   Lissajous knot elastically snaps back (easeOutBack) into the calm pedaling pelican!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, createRng, drawEraTitleCard } from '../kit/index.js';
import { BASE_WORLD_SPEED, computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[14];

// Circular CRT geometry cleanly separated from both top-left title card & bottom control bays
const CRT_CX = 500;
const CRT_CY = 474;
const CRT_R = 346;
const CRT_BEZEL_R = 368;

// Bottom-right Bakelite control knobs (completely clear of CRT bezel!)
const KNOBS = [
  { id: 'freq', label: 'FREQ X', x: 650, y: 916, r: 27, restAngle: -0.45 },
  { id: 'phase', label: 'PHASE', x: 778, y: 916, r: 28, restAngle: 0.0 },
  { id: 'gain', label: 'GAIN', x: 906, y: 916, r: 27, restAngle: 0.52 },
];

const PALETTE = {
  chassisDark: '#0c100e',
  chassisMid: '#131916',
  chassisLight: '#1e2722',
  crtCenter: '#0b2b16',
  crtMid: '#06190d',
  crtEdge: '#020905',
  graticule: '#1f6338',
  phosphorBloom: '#16a34a',
  phosphorBeam: '#39ff7a',
  phosphorCore: '#dcffea',
  silkscreen: '#9db6a6',
  jewelRed: '#d93829',
  jewelHot: '#ff7a63',
  handPaper: '#eee8d8',
  handShadow: '#cfc6b0',
  handInk: '#111613',
};

/**
 * Pure deterministic Bar 2 gag choreography state for any localT in [0, 6].
 */
function computeGagState(localT) {
  // 1. Hand reach-in (1.88 -> 2.26), hold/twist (2.26 -> 3.56), pull-out (3.56 -> 4.06)
  let handPresence = 0;
  if (localT >= 1.88 && localT < 2.26) {
    handPresence = easeOutCubic((localT - 1.88) / 0.38);
  } else if (localT >= 2.26 && localT <= 3.56) {
    handPresence = 1;
  } else if (localT > 3.56 && localT < 4.06) {
    handPresence = 1 - easeInOutCubic((localT - 3.56) / 0.50);
  }

  // 2. PHASE knob rotation (radians from calibrated 0° vertical)
  const wiggleAngle = (t) =>
    2.30 + Math.sin((t - 2.72) * 14.0) * 0.44 + Math.sin((t - 2.72) * 6.8) * 0.16;
  const angleAt336 = wiggleAngle(3.36);

  let phaseKnobAngle = 0;
  if (localT >= 2.24 && localT < 2.72) {
    const u = (localT - 2.24) / 0.48;
    phaseKnobAngle = lerp(0, 2.30, easeInOutCubic(u));
  } else if (localT >= 2.72 && localT < 3.36) {
    phaseKnobAngle = wiggleAngle(localT);
  } else if (localT >= 3.36 && localT < 3.50) {
    // Urgent whip back to zero landing right on beat localT = 3.50s!
    const u = (localT - 3.36) / 0.14;
    phaseKnobAngle = lerp(angleAt336, 0, easeInOutCubic(u));
  } else if (localT >= 3.50 && localT < 3.66) {
    // Crisp mechanical detent settle
    const u = (localT - 3.50) / 0.16;
    phaseKnobAngle = -0.11 * Math.sin(u * Math.PI) * (1 - u);
  }

  // 3. Lissajous morph factor:
  //    0.0 = pure pelican vector, 1.0 = pure 3:4 Lissajous curve,
  //    briefly negative (< 0) during easeOutBack snap-back recoil!
  let morph = 0;
  let isSnappingBack = false;
  if (localT >= 2.34 && localT < 2.68) {
    morph = easeInOutCubic((localT - 2.34) / 0.34);
  } else if (localT >= 2.68 && localT < 3.50) {
    morph = 1.0;
  } else if (localT >= 3.50 && localT < 3.80) {
    const u = (localT - 3.50) / 0.30;
    morph = 1.0 - easeOutBack(u, 1.55);
    isSnappingBack = true;
  }

  // Subtle pre-morph frequency shudder right as the knob begins turning
  const preJitter = smoothstep(2.22, 2.38, localT) * (1 - smoothstep(3.52, 3.74, localT));

  // Decaying P1-phosphor ghost of the Lissajous loop right after snap-back (3.50 -> 4.10s)
  const snapAfterglow =
    localT >= 3.50 && localT < 4.12 ? Math.exp(-(localT - 3.50) * 4.5) : 0;

  // Sync unlock indicator active while phase is twisted off zero
  const syncUnlocked = Math.abs(phaseKnobAngle) > 0.18 || morph > 0.08;

  return {
    handPresence,
    phaseKnobAngle,
    morph,
    isSnappingBack,
    preJitter,
    snapAfterglow,
    syncUnlocked,
  };
}

/**
 * Draw a machined slotted hex bolt for the 1950s instrument faceplate.
 */
function drawHexBolt(ctx, cx, cy, r, angle = 0.4) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(1.2, 1.8, r + 3.2, 0, Math.PI * 2);
  ctx.fill();

  const washGrad = ctx.createLinearGradient(-r, -r, r, r);
  washGrad.addColorStop(0, '#515e56');
  washGrad.addColorStop(1, '#1a201d');
  ctx.fillStyle = washGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r + 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(angle);
  const hexGrad = ctx.createLinearGradient(-r, -r, r, r);
  hexGrad.addColorStop(0, '#6a7970');
  hexGrad.addColorStop(0.5, '#3b453f');
  hexGrad.addColorStop(1, '#1c221f');
  ctx.fillStyle = hexGrad;
  ctx.strokeStyle = '#0d110f';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#0a0d0b';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-r * 0.58, 0);
  ctx.lineTo(r * 0.58, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(180, 210, 192, 0.25)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, 1.2);
  ctx.lineTo(r * 0.55, 1.2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a vintage 1950s Bakelite-collared banana binding post (X-IN / Y-IN / GND).
 */
function drawBindingPost(ctx, cx, cy, label, collarColor = '#232926') {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
  ctx.beginPath();
  ctx.arc(2, 3, 14.5, 0, Math.PI * 2);
  ctx.fill();

  const colGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, 14.5);
  colGrad.addColorStop(0, '#444c47');
  colGrad.addColorStop(0.65, collarColor);
  colGrad.addColorStop(1, '#0c0f0d');
  ctx.fillStyle = colGrad;
  ctx.strokeStyle = 'rgba(170, 200, 182, 0.24)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const nutGrad = ctx.createLinearGradient(-8, -8, 8, 8);
  nutGrad.addColorStop(0, '#99ada1');
  nutGrad.addColorStop(0.5, '#4b5951');
  nutGrad.addColorStop(1, '#202623');
  ctx.fillStyle = nutGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 8.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#050706';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 11.5px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(label, 0, 19);

  ctx.restore();
}

/**
 * Draw the static 1950s laboratory oscillograph faceplate, CRT cavity, graticule & panel graphics.
 * Baked once per renderScale via bakeLayer for crisp 4K performance.
 */
function drawOscilloscopeChassis(ctx, w, h) {
  const rng = createRng('s15_oscilloscope_chassis_1958_v2');

  // 1. Matte dark-charcoal metal faceplate base gradient (subtle top-left lab light)
  const metalGrad = ctx.createRadialGradient(260, 180, 40, 520, 520, 820);
  metalGrad.addColorStop(0, '#1c2420');
  metalGrad.addColorStop(0.45, '#121815');
  metalGrad.addColorStop(1, '#090d0b');
  ctx.fillStyle = metalGrad;
  ctx.fillRect(0, 0, w, h);

  // Brushed-steel micro-streaks & crinkle-enamel speckles
  ctx.save();
  for (let i = 0; i < 480; i++) {
    const y = rng.range(0, h);
    const x = rng.range(0, w);
    const len = rng.range(24, 140);
    ctx.strokeStyle = rng.chance(0.52)
      ? `rgba(190, 225, 205, ${rng.range(0.012, 0.032).toFixed(3)})`
      : `rgba(0, 0, 0, ${rng.range(0.04, 0.1).toFixed(3)})`;
    ctx.lineWidth = rng.range(0.6, 1.3);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  for (let i = 0; i < 1600; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const s = rng.range(0.8, 2.0);
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(175, 205, 188, ${rng.range(0.015, 0.042).toFixed(3)})`
      : `rgba(0, 0, 0, ${rng.range(0.06, 0.16).toFixed(3)})`;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();

  // Outer recessed instrument panel border groove
  ctx.save();
  ctx.strokeStyle = 'rgba(180, 215, 195, 0.13)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, w - 30, h - 30);
  ctx.restore();

  // 2. Side rack-mount ventilation louvers (left & right vertical margins)
  const drawLouvers = (x0, y0, count, slotW) => {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ly = y0 + i * 16;
      ctx.fillStyle = '#050806';
      ctx.beginPath();
      ctx.roundRect(x0, ly, slotW, 6.5, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(165, 200, 178, 0.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + 2, ly + 7.5);
      ctx.lineTo(x0 + slotW - 2, ly + 7.5);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawLouvers(36, 218, 9, 44);
  drawLouvers(36, 548, 7, 44);
  drawLouvers(920, 218, 9, 44);
  drawLouvers(920, 548, 7, 44);

  // 3. Top-right riveted engraved 1950s laboratory nameplate & toggle switch base
  ctx.save();
  // Brushed aluminum riveted nameplate plaque
  const plateGrad = ctx.createLinearGradient(738, 32, 954, 78);
  plateGrad.addColorStop(0, 'rgba(34, 44, 38, 0.92)');
  plateGrad.addColorStop(1, 'rgba(16, 22, 19, 0.92)');
  ctx.fillStyle = plateGrad;
  ctx.strokeStyle = 'rgba(155, 188, 168, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(738, 32, 214, 46, 4);
  ctx.fill();
  ctx.stroke();
  // Tiny plaque corner rivets
  for (const [rx, ry] of [
    [745, 39],
    [945, 39],
    [745, 71],
    [945, 71],
  ]) {
    ctx.fillStyle = '#6c7e73';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(184, 214, 196, 0.90)';
  ctx.font = '700 12px "Menlo", "SF Mono", monospace';
  ctx.fillText('CATHODE-RAY OSCILLOGRAPH', 845, 40);
  ctx.fillStyle = 'rgba(136, 170, 150, 0.78)';
  ctx.font = '600 10.5px "Menlo", "SF Mono", monospace';
  ctx.fillText('MODEL 515-B · X-Y VECTOR', 845, 58);

  // Metallic bat-handle POWER toggle switch (at 858, 118, switched UP = ON)
  ctx.save();
  ctx.translate(858, 118);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(2, 3, 14, 0, Math.PI * 2);
  ctx.fill();
  const swRing = ctx.createLinearGradient(-12, -12, 12, 12);
  swRing.addColorStop(0, '#8ba094');
  swRing.addColorStop(0.5, '#3b4840');
  swRing.addColorStop(1, '#1a201d');
  ctx.fillStyle = swRing;
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a0d0b';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  const batGrad = ctx.createLinearGradient(-6, -24, 6, -4);
  batGrad.addColorStop(0, '#d8e6dd');
  batGrad.addColorStop(0.5, '#7c9285');
  batGrad.addColorStop(1, '#2e3832');
  ctx.fillStyle = batGrad;
  ctx.beginPath();
  ctx.moveTo(-2.8, 0);
  ctx.lineTo(-5.2, -19);
  ctx.arc(0, -19, 5.2, Math.PI, 0);
  ctx.lineTo(2.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 10px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ON', 0, -35);
  ctx.fillText('LINE', 0, 17);
  ctx.restore();

  // Pilot lamp label (glowing ruby jewel rendered live at (928, 118))
  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 10px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('POWER', 928, 135);
  ctx.restore();

  // 4. Bottom-left recessed input bay (X-IN / Y-IN / GND binding posts & calibration trimmer)
  ctx.save();
  ctx.strokeStyle = 'rgba(145, 178, 158, 0.28)';
  ctx.fillStyle = 'rgba(6, 10, 8, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(38, 858, 344, 114, 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#121815';
  ctx.fillRect(54, 850, 154, 16);
  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 11px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('X-Y DEFLECTION INPUT', 60, 858);

  drawBindingPost(ctx, 88, 914, 'X-IN', '#2c3530');
  drawBindingPost(ctx, 162, 914, 'Y-IN', '#2c3530');
  drawBindingPost(ctx, 236, 914, 'GND', '#1d221f');

  // Recessed calibration trimmer slot
  ctx.save();
  ctx.translate(318, 904);
  ctx.fillStyle = '#080c0a';
  ctx.strokeStyle = 'rgba(155, 188, 168, 0.30)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#799182';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(6, 4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 10.5px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CAL 1V', 0, 22);
  ctx.restore();

  // Center stamped serial plate cleanly between left & right bays
  ctx.fillStyle = 'rgba(145, 178, 158, 0.48)';
  ctx.font = '600 10px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SER. 1958-15', 490, 912);
  ctx.fillText('60 CPS · P1', 490, 928);
  ctx.restore();

  // 5. Bottom-right control bay housing the 3 rotary knobs (FREQ X, PHASE, GAIN)
  //    Cleanly positioned below the CRT bezel with header centered-right for 0% overlap!
  ctx.save();
  ctx.strokeStyle = 'rgba(145, 178, 158, 0.30)';
  ctx.fillStyle = 'rgba(6, 10, 8, 0.46)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(592, 858, 374, 114, 8);
  ctx.fill();
  ctx.stroke();

  // Header sits cleanly on left-top edge of bay (leaving space above PHASE knob 100% clear for Δφ! callout)
  ctx.fillStyle = '#121815';
  ctx.fillRect(606, 850, 128, 16);
  ctx.fillStyle = PALETTE.silkscreen;
  ctx.font = '700 10.5px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TIMEBASE · PHASE', 670, 858);

  // Calibrated dial scale tick arcs around each of the 3 knobs
  for (const k of KNOBS) {
    ctx.save();
    ctx.translate(k.x, k.y);
    const tickR0 = k.r + 6.5;
    const tickR1 = k.r + 12;
    for (let i = -5; i <= 5; i++) {
      const a = -Math.PI * 0.5 + (i / 5) * 2.22;
      const isMajor = i === 0 || Math.abs(i) === 5;
      ctx.strokeStyle =
        i === 0 ? 'rgba(90, 240, 140, 0.78)' : 'rgba(155, 188, 168, 0.46)';
      ctx.lineWidth = isMajor ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * tickR0, Math.sin(a) * tickR0);
      ctx.lineTo(
        Math.cos(a) * (isMajor ? tickR1 + 2 : tickR1),
        Math.sin(a) * (isMajor ? tickR1 + 2 : tickR1)
      );
      ctx.stroke();
    }

    ctx.fillStyle = k.id === 'phase' ? '#d8f2e1' : PALETTE.silkscreen;
    ctx.font = '700 11.5px "Menlo", "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(k.label, 0, k.r + 14);
    ctx.restore();
  }
  ctx.restore();

  // 6. Huge Recessed Circular CRT Bezel & Curved Green Phosphor Screen
  ctx.save();

  // Outer drop shadow of cast-metal viewing bezel onto faceplate
  const bezelShadow = ctx.createRadialGradient(
    CRT_CX + 6,
    CRT_CY + 10,
    CRT_BEZEL_R - 18,
    CRT_CX + 6,
    CRT_CY + 10,
    CRT_BEZEL_R + 26
  );
  bezelShadow.addColorStop(0, 'rgba(0, 0, 0, 0.80)');
  bezelShadow.addColorStop(0.6, 'rgba(0, 0, 0, 0.34)');
  bezelShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bezelShadow;
  ctx.beginPath();
  ctx.arc(CRT_CX + 6, CRT_CY + 10, CRT_BEZEL_R + 26, 0, Math.PI * 2);
  ctx.fill();

  // Outer cast-aluminum bezel flange ring
  const flangeGrad = ctx.createLinearGradient(
    CRT_CX - CRT_BEZEL_R,
    CRT_CY - CRT_BEZEL_R,
    CRT_CX + CRT_BEZEL_R,
    CRT_CY + CRT_BEZEL_R
  );
  flangeGrad.addColorStop(0, '#46544c');
  flangeGrad.addColorStop(0.35, '#252e29');
  flangeGrad.addColorStop(0.75, '#131815');
  flangeGrad.addColorStop(1, '#2f3a34');
  ctx.fillStyle = flangeGrad;
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_BEZEL_R, 0, Math.PI * 2);
  ctx.fill();

  // Crisp specular ring along bezel outer rim
  ctx.strokeStyle = 'rgba(182, 218, 196, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_BEZEL_R - 1, -Math.PI * 0.9, Math.PI * 0.1);
  ctx.stroke();

  // 4 bezel retaining screws at 45-degree diagonals
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 0.25 + i * Math.PI * 0.5;
    const sx = CRT_CX + Math.cos(a) * (CRT_BEZEL_R - 9.5);
    const sy = CRT_CY + Math.sin(a) * (CRT_BEZEL_R - 9.5);
    ctx.fillStyle = '#090d0b';
    ctx.beginPath();
    ctx.arc(sx, sy, 5.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d6e64';
    ctx.beginPath();
    ctx.arc(sx - 0.5, sy - 0.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111613';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx - 2.5, sy - 1.5);
    ctx.lineTo(sx + 2.5, sy + 1.5);
    ctx.stroke();
  }

  // Deep recessed matte-black rubber/anodized inner viewing hood
  const hoodGrad = ctx.createLinearGradient(
    CRT_CX - CRT_R,
    CRT_CY - CRT_R,
    CRT_CX + CRT_R,
    CRT_CY + CRT_R
  );
  hoodGrad.addColorStop(0, '#090c0a');
  hoodGrad.addColorStop(0.5, '#141a17');
  hoodGrad.addColorStop(1, '#26312b');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R + 12, 0, Math.PI * 2);
  ctx.fill();

  // Clip strictly inside circular phosphor glass aperture
  ctx.save();
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R, 0, Math.PI * 2);
  ctx.clip();

  // Curved dark P1 green phosphor base
  const crtGrad = ctx.createRadialGradient(
    CRT_CX,
    CRT_CY - 16,
    24,
    CRT_CX,
    CRT_CY,
    CRT_R + 16
  );
  crtGrad.addColorStop(0, PALETTE.crtCenter);
  crtGrad.addColorStop(0.55, PALETTE.crtMid);
  crtGrad.addColorStop(0.88, '#031008');
  crtGrad.addColorStop(1, PALETTE.crtEdge);
  ctx.fillStyle = crtGrad;
  ctx.fillRect(CRT_CX - CRT_R, CRT_CY - CRT_R, CRT_R * 2, CRT_R * 2);

  // Subtle etched polar phase calibration rings
  ctx.strokeStyle = 'rgba(42, 138, 74, 0.16)';
  ctx.lineWidth = 1.0;
  ctx.setLineDash([4, 6]);
  for (const pr of [128, 256]) {
    ctx.beginPath();
    ctx.arc(CRT_CX, CRT_CY, pr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Etched illuminated dark-green graticule coordinate grid (64px major divisions)
  const div = 64;
  ctx.strokeStyle = 'rgba(44, 152, 82, 0.30)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    const gx = CRT_CX + i * div;
    const gy = CRT_CY + i * div;
    ctx.moveTo(gx, CRT_CY - CRT_R);
    ctx.lineTo(gx, CRT_CY + CRT_R);
    ctx.moveTo(CRT_CX - CRT_R, gy);
    ctx.lineTo(CRT_CX + CRT_R, gy);
  }
  ctx.stroke();

  // Brighter central X & Y crosshairs
  ctx.strokeStyle = 'rgba(66, 214, 118, 0.50)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(CRT_CX - CRT_R, CRT_CY);
  ctx.lineTo(CRT_CX + CRT_R, CRT_CY);
  ctx.moveTo(CRT_CX, CRT_CY - CRT_R);
  ctx.lineTo(CRT_CX, CRT_CY + CRT_R);
  ctx.stroke();

  // Fine calibration subdivision ticks along both central axes
  const subStep = div / 5;
  ctx.strokeStyle = 'rgba(72, 224, 124, 0.58)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let k = -26; k <= 26; k++) {
    if (k === 0) continue;
    const isMajor = k % 5 === 0;
    const tickHalf = isMajor ? 8.5 : 4.2;
    const ox = CRT_CX + k * subStep;
    const oy = CRT_CY + k * subStep;
    ctx.moveTo(ox, CRT_CY - tickHalf);
    ctx.lineTo(ox, CRT_CY + tickHalf);
    ctx.moveTo(CRT_CX - tickHalf, oy);
    ctx.lineTo(CRT_CX + tickHalf, oy);
  }
  ctx.stroke();

  // Tiny etched graticule scale numerals along axes
  ctx.fillStyle = 'rgba(74, 212, 122, 0.46)';
  ctx.font = '600 10.5px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const n of [-4, -2, 2, 4]) {
    ctx.fillText(`${n > 0 ? '+' : ''}${n}`, CRT_CX + n * div, CRT_CY + 11);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (const n of [-4, -2, 2, 4]) {
    ctx.fillText(`${n < 0 ? '+' : '-'}${Math.abs(n)}`, CRT_CX + 11, CRT_CY + n * div);
  }

  // Faint horizontal CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let sy = CRT_CY - CRT_R; sy <= CRT_CY + CRT_R; sy += 3.5) {
    ctx.fillRect(CRT_CX - CRT_R, sy, CRT_R * 2, 1.35);
  }

  // Subtle green phosphor micro-grain inside CRT
  for (let i = 0; i < 900; i++) {
    const a = rng.range(0, Math.PI * 2);
    const rad = Math.sqrt(rng.float()) * CRT_R;
    const px = CRT_CX + Math.cos(a) * rad;
    const py = CRT_CY + Math.sin(a) * rad;
    ctx.fillStyle = `rgba(68, 240, 128, ${rng.range(0.015, 0.045).toFixed(3)})`;
    ctx.fillRect(px, py, 1.4, 1.4);
  }

  ctx.restore(); // End CRT clip
  ctx.restore(); // End CRT bezel group

  // 7. Four corner hex bolts framing the metal instrument panel
  drawHexBolt(ctx, 26, 26, 8.5, 0.35);
  drawHexBolt(ctx, w - 26, 26, 8.5, 1.15);
  drawHexBolt(ctx, 26, h - 26, 8.5, 2.05);
  drawHexBolt(ctx, w - 26, h - 26, 8.5, 0.85);
}

/**
 * Baked curved CRT glass specular highlight & recessed inner rim shadow overlay.
 * Composited ON TOP of the electron beam so the glowing traces sit physically behind curved glass!
 */
function drawCrtGlassOverlay(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R, 0, Math.PI * 2);
  ctx.clip();

  const rimGrad = ctx.createRadialGradient(
    CRT_CX,
    CRT_CY,
    CRT_R - 46,
    CRT_CX,
    CRT_CY,
    CRT_R + 4
  );
  rimGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  rimGrad.addColorStop(0.68, 'rgba(0, 8, 3, 0.26)');
  rimGrad.addColorStop(1, 'rgba(0, 0, 0, 0.76)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(CRT_CX - CRT_R, CRT_CY - CRT_R, CRT_R * 2, CRT_R * 2);

  // Convex glass specular crescent along upper-left dome
  const specGrad = ctx.createRadialGradient(
    CRT_CX - 150,
    CRT_CY - 160,
    10,
    CRT_CX - 115,
    CRT_CY - 130,
    235
  );
  specGrad.addColorStop(0, 'rgba(210, 255, 226, 0.11)');
  specGrad.addColorStop(0.45, 'rgba(180, 240, 202, 0.04)');
  specGrad.addColorStop(1, 'rgba(180, 240, 202, 0)');
  ctx.fillStyle = specGrad;
  ctx.beginPath();
  ctx.ellipse(CRT_CX - 130, CRT_CY - 145, 195, 118, -0.58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(185, 245, 205, 0.14)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R - 4, -Math.PI * 0.85, -Math.PI * 0.28);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a fluted 1950s Bakelite rotary knob with metallic cap & crisp white pointer line.
 */
function drawBakeliteKnob(ctx, cx, cy, r, angle, highlight = 0) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.beginPath();
  ctx.arc(3, 5, r + 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0e1210';
  ctx.strokeStyle =
    highlight > 0.05
      ? `rgba(72, 255, 136, ${(0.28 + highlight * 0.58).toFixed(3)})`
      : 'rgba(155, 185, 165, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.rotate(angle);

  // 10 classic fluted Bakelite lobes around circumference
  const flutes = 10;
  ctx.fillStyle = '#181e1b';
  ctx.strokeStyle = '#070908';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < flutes * 4; i++) {
    const a = (i / (flutes * 4)) * Math.PI * 2;
    const rad = r - 1.6 + Math.cos(a * flutes) * 2.0;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const bodyGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.32, 2, 0, 0, r);
  bodyGrad.addColorStop(0, '#3e4943');
  bodyGrad.addColorStop(0.55, '#1b221e');
  bodyGrad.addColorStop(1, '#090c0a');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r - 4.2, 0, Math.PI * 2);
  ctx.fill();

  const capGrad = ctx.createLinearGradient(-r * 0.45, -r * 0.45, r * 0.45, r * 0.45);
  capGrad.addColorStop(0, '#9eb3a6');
  capGrad.addColorStop(0.5, '#4b5a51');
  capGrad.addColorStop(1, '#232b26');
  ctx.fillStyle = capGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.46, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 1950s recessed white enamel pointer line pointing to 12 o'clock at angle = 0
  ctx.strokeStyle = '#f5fbf7';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.32);
  ctx.lineTo(0, -r + 3.0);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the live pulsing ruby-red 1950s power jewel lamp & PHASE sync warning LED.
 */
function drawIndicatorLamps(ctx, globalT, beat, electricPulse, syncUnlocked) {
  // 1. Main top-right faceted red power pilot jewel at (928, 118)
  const lx = 928;
  const ly = 118;
  const hum = 0.88 + Math.sin(globalT * 24) * 0.04 + beat.beatPulse * 0.08 + electricPulse * 0.16;

  ctx.save();
  const halo = ctx.createRadialGradient(lx, ly, 2, lx, ly, 38);
  halo.addColorStop(0, `rgba(255, 76, 52, ${(0.58 * hum).toFixed(3)})`);
  halo.addColorStop(0.45, `rgba(217, 56, 41, ${(0.24 * hum).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(217, 56, 41, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lx, ly, 38, 0, Math.PI * 2);
  ctx.fill();

  const ringGrad = ctx.createLinearGradient(lx - 13, ly - 13, lx + 13, ly + 13);
  ringGrad.addColorStop(0, '#9db2a5');
  ringGrad.addColorStop(0.5, '#46544c');
  ringGrad.addColorStop(1, '#1a201d');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(lx, ly, 12.5, 0, Math.PI * 2);
  ctx.fill();

  const rubyGrad = ctx.createRadialGradient(lx - 2.5, ly - 2.5, 1, lx, ly, 9.5);
  rubyGrad.addColorStop(0, '#ffd4c8');
  rubyGrad.addColorStop(0.32, PALETTE.jewelHot);
  rubyGrad.addColorStop(0.75, PALETTE.jewelRed);
  rubyGrad.addColorStop(1, '#5c110a');
  ctx.fillStyle = rubyGrad;
  ctx.beginPath();
  ctx.arc(lx, ly, 9.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 250, 244, 0.86)';
  ctx.beginPath();
  ctx.arc(lx - 3, ly - 3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // 2. PHASE SYNC status indicator lamp neatly inside upper-left corner of control bay (614, 876)
  const sx = 614;
  const sy = 876;
  const blink = syncUnlocked ? 0.55 + 0.45 * Math.sin(globalT * 26) : 0.9;
  const sColor = syncUnlocked ? '#ff5138' : '#39ff7a';
  const sGlow = ctx.createRadialGradient(sx, sy, 1, sx, sy, syncUnlocked ? 22 : 12);
  sGlow.addColorStop(
    0,
    syncUnlocked
      ? `rgba(255, 82, 56, ${(0.78 * blink).toFixed(3)})`
      : 'rgba(57, 255, 122, 0.42)'
  );
  sGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sGlow;
  ctx.beginPath();
  ctx.arc(sx, sy, syncUnlocked ? 22 : 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#252e29';
  ctx.beginPath();
  ctx.arc(sx, sy, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = sColor;
  ctx.globalAlpha = blink;
  ctx.beginPath();
  ctx.arc(sx, sy, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw crisp unclipped live green-phosphor oscilloscope telemetry inside the upper CRT arc,
 * well clear of both the curved glass rim and the Lissajous figure!
 */
function drawCrtTelemetry(ctx, localT, gag, electricPulse) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R - 8, 0, Math.PI * 2);
  ctx.clip();

  const warmup = smoothstep(0.0, 0.42, localT) * 0.85 + 0.15 + electricPulse * 0.25;
  ctx.globalAlpha = clamp(warmup, 0, 1);

  // Top-center line 1: Oscilloscope mode banner
  ctx.font = '600 11.5px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(84, 245, 142, 0.62)';
  ctx.fillText('X-Y VECTOR · 60.0 CPS', CRT_CX, CRT_CY - CRT_R + 34);

  // Top-center line 2: Live PHASE & SYNC readout (wide clear arc above Lissajous!)
  const deg = Math.round((gag.phaseKnobAngle * 180) / Math.PI);
  const absDeg = String(Math.abs(deg)).padStart(3, '0');
  const degStr = `${deg >= 0 ? '+' : '-'}${absDeg}°`;
  ctx.font = '700 12.5px "Menlo", "SF Mono", monospace';
  if (gag.syncUnlocked) {
    ctx.fillStyle = '#c8ffdc';
    ctx.fillText(`PHASE ${degStr} · 3:4 LISSAJOUS [UNLOCK]`, CRT_CX, CRT_CY - CRT_R + 58);
  } else {
    ctx.fillStyle = 'rgba(84, 240, 138, 0.74)';
    ctx.fillText('PHASE +000° · SYNC LOCKED', CRT_CX, CRT_CY - CRT_R + 58);
  }

  // Side channel sensitivity tags safely tucked inside circular glass arc
  ctx.font = '600 10.5px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = 'rgba(72, 224, 126, 0.50)';
  ctx.textAlign = 'left';
  ctx.fillText('CH-X: 1.0V/DIV', CRT_CX - 224, CRT_CY - 208);
  ctx.textAlign = 'right';
  ctx.fillText('CH-Y: 1.0V/DIV', CRT_CX + 224, CRT_CY - 208);

  ctx.restore();
}

/**
 * Draw the continuous glowing green 60Hz baseline oscilloscope trace along ROAD_Y = 790
 * across the entire [0..1000] width so left/right edges connect seamlessly at exact y = 790!
 */
function drawBaselineTrace(ctx, globalT, localT, pelicanLocalX, gag, electricPulse) {
  const steps = 160;
  const pts = new Array(steps + 1);
  const morphAmt = clamp(gag.morph, 0, 1);

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * PANEL_SIZE;
    // Taper smoothly to exact 0 at x = 0 and x = 1000 for seamless frame-crossing road continuity!
    const edgeTaper = smoothstep(0, 56, x) * smoothstep(PANEL_SIZE, PANEL_SIZE - 56, x);

    // Gentle 60Hz vacuum-tube hum + harmonic micro-shimmer
    let wave =
      Math.sin(x * 0.042 - globalT * 11.5) * 1.85 +
      Math.sin(x * 0.115 + globalT * 21.0) * 0.65;

    // Subtle localized capacitive ripple beneath bicycle wheels when riding along road
    const wheelDist = Math.abs(x - pelicanLocalX);
    if (wheelDist < 120 && morphAmt < 0.8) {
      const wheelFactor = Math.exp(-(wheelDist * wheelDist) / 2600) * (1 - morphAmt);
      wave += Math.sin((x - pelicanLocalX) * 0.24) * 2.4 * wheelFactor;
    }

    // FM phase-warble distortion on baseline during Bar 2 wrong-knob Lissajous gag!
    if (morphAmt > 0.01 || gag.preJitter > 0.01) {
      const chaos = Math.max(morphAmt, gag.preJitter * 0.65);
      const centerMask = smoothstep(140, 320, x) * smoothstep(860, 680, x);
      wave +=
        (Math.sin(x * 0.095 + globalT * 31.0 + gag.phaseKnobAngle * 3.0) * 7.2 +
          Math.sin(x * 0.23 - globalT * 46.0) * 3.2) *
        chaos *
        centerMask;
    }

    // 14 -> 15 electrified seam entry voltage ripple near x = 0..280
    if (electricPulse > 0.01) {
      const seamMask = Math.exp(-x / 190);
      wave += Math.sin(x * 0.28 + globalT * 62.0) * 10.5 * electricPulse * seamMask;
    }

    pts[i] = { x, y: ROAD_Y + wave * edgeTaper };
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  const boost = 1 + electricPulse * 0.48 + morphAmt * 0.2;
  tracePath();
  ctx.strokeStyle = PALETTE.phosphorBloom;
  ctx.globalAlpha = clamp(0.32 * boost, 0, 0.75);
  ctx.lineWidth = 10.5;
  ctx.stroke();

  tracePath();
  ctx.strokeStyle = PALETTE.phosphorBeam;
  ctx.globalAlpha = clamp(0.84 * boost, 0, 1);
  ctx.lineWidth = 3.2;
  ctx.stroke();

  tracePath();
  ctx.strokeStyle = PALETTE.phosphorCore;
  ctx.globalAlpha = 0.94;
  ctx.lineWidth = 1.35;
  ctx.stroke();

  // Scanning electron beam bright spot sweeping continuously left -> right along the trace
  const scanIdx = Math.floor(((globalT * 0.85) % 1) * steps);
  const sp = pts[scanIdx];
  const dotGlow = ctx.createRadialGradient(sp.x, sp.y, 0.5, sp.x, sp.y, 16);
  dotGlow.addColorStop(0, 'rgba(235, 255, 244, 0.95)');
  dotGlow.addColorStop(0.35, 'rgba(57, 255, 122, 0.52)');
  dotGlow.addColorStop(1, 'rgba(22, 163, 74, 0)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = dotGlow;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Sample the entire skeletal Pelican + Bicycle rig (from computePelicanPose)
 * into a dense, deterministic ordered vector point loop suitable for both
 * crisp CRT electron-beam rendering AND smooth morphing into a 3:4 Lissajous curve!
 */
function samplePelicanVectorPoints(pose, drawX, drawY) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;
  const pts = [];

  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const tx = (lx, ly) => drawX + (lx * cosT - ly * sinT) * scale;
  const ty = (lx, ly) => drawY + jumpY + (lx * sinT + ly * cosT) * scale;

  const pushPt = (lx, ly, connect, weight = 1.0) => {
    pts.push({ x: tx(lx, ly), y: ty(lx, ly), connect, weight });
  };

  const addSegment = (ax, ay, bx, by, steps, weight = 1.0, cont = false) => {
    for (let i = cont ? 1 : 0; i <= steps; i++) {
      const u = i / steps;
      pushPt(lerp(ax, bx, u), lerp(ay, by, u), cont || i > 0, weight);
    }
  };

  const addQuad = (p0, p1, p2, steps, weight = 1.0, cont = false) => {
    for (let i = cont ? 1 : 0; i <= steps; i++) {
      const u = i / steps;
      const iu = 1 - u;
      const x = iu * iu * p0.x + 2 * iu * u * p1.x + u * u * p2.x;
      const y = iu * iu * p0.y + 2 * iu * u * p1.y + u * u * p2.y;
      pushPt(x, y, cont || i > 0, weight);
    }
  };

  const addCubic = (p0, p1, p2, p3, steps, weight = 1.0, cont = false) => {
    for (let i = cont ? 1 : 0; i <= steps; i++) {
      const u = i / steps;
      const iu = 1 - u;
      const x =
        iu * iu * iu * p0.x +
        3 * iu * iu * u * p1.x +
        3 * iu * u * u * p2.x +
        u * u * u * p3.x;
      const y =
        iu * iu * iu * p0.y +
        3 * iu * iu * u * p1.y +
        3 * iu * u * u * p2.y +
        u * u * u * p3.y;
      pushPt(x, y, cont || i > 0, weight);
    }
  };

  const addCircle = (cx, cy, rad, steps, startA = 0, weight = 1.0) => {
    for (let i = 0; i <= steps; i++) {
      const a = startA + (i / steps) * Math.PI * 2;
      pushPt(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, i > 0, weight);
    }
  };

  // 1. Rear wheel tire rim, inner rim ring, hub & 4 rotating diametric vector spokes
  addCircle(bike.rearWheel.x, bike.rearWheel.y, r, 34, wheelAngle, 1.0);
  addCircle(bike.rearWheel.x, bike.rearWheel.y, r - 4.2, 24, wheelAngle, 0.52);
  addCircle(bike.rearWheel.x, bike.rearWheel.y, 4.5, 8, wheelAngle, 0.85);
  for (let s = 0; s < 4; s++) {
    const a = wheelAngle + (s / 4) * Math.PI;
    const dx = Math.cos(a) * (r - 4);
    const dy = Math.sin(a) * (r - 4);
    addSegment(
      bike.rearWheel.x - dx,
      bike.rearWheel.y - dy,
      bike.rearWheel.x + dx,
      bike.rearWheel.y + dy,
      2,
      0.56
    );
  }

  // 2. Chainring & chain lines
  addCircle(bike.bb.x, bike.bb.y, 11, 12, 0, 0.72);
  addSegment(bike.bb.x, bike.bb.y - 10, bike.rearWheel.x, bike.rearWheel.y - 4, 2, 0.55);
  addSegment(bike.bb.x, bike.bb.y + 10, bike.rearWheel.x, bike.rearWheel.y + 4, 2, 0.55);

  // 3. Bicycle diamond frame, seatpost, saddle, fork, handlebars & bell
  addSegment(bike.rearWheel.x, bike.rearWheel.y, bike.bb.x, bike.bb.y, 4, 0.96, false);
  addSegment(bike.bb.x, bike.bb.y, bike.seatCluster.x, bike.seatCluster.y, 4, 0.96, true);
  addSegment(bike.seatCluster.x, bike.seatCluster.y, bike.rearWheel.x, bike.rearWheel.y, 5, 0.96, true);

  addSegment(bike.seatCluster.x, bike.seatCluster.y, bike.headTop.x, bike.headTop.y, 5, 1.0, false);
  addSegment(bike.headTop.x, bike.headTop.y, bike.headBottom.x, bike.headBottom.y, 2, 1.0, true);
  addSegment(bike.headBottom.x, bike.headBottom.y, bike.bb.x, bike.bb.y, 5, 1.0, true);

  addSegment(bike.headTop.x, bike.headTop.y, bike.frontWheel.x, bike.frontWheel.y, 5, 0.96, false);

  addSegment(bike.seatCluster.x, bike.seatCluster.y, bike.saddle.x + 2, bike.saddle.y, 2, 0.85, false);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pushPt(bike.saddle.x + Math.cos(a) * 14, bike.saddle.y + Math.sin(a) * 4.5, i > 0, 0.88);
  }

  addSegment(bike.headTop.x, bike.headTop.y, bike.stemTop.x, bike.stemTop.y, 3, 0.92, false);
  addQuad(
    bike.stemTop,
    { x: bike.stemTop.x - 4, y: bike.stemTop.y - 4 },
    bike.handleGrip,
    5,
    0.92,
    true
  );
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    pushPt(bike.bell.x + Math.cos(a) * 5, bike.bell.y + Math.sin(a) * 5, i > 0, 0.8);
  }

  // 4. Front wheel tire rim, inner rim ring, hub & 4 rotating diametric vector spokes
  addCircle(bike.frontWheel.x, bike.frontWheel.y, r, 34, wheelAngle, 1.0);
  addCircle(bike.frontWheel.x, bike.frontWheel.y, r - 4.2, 24, wheelAngle, 0.52);
  addCircle(bike.frontWheel.x, bike.frontWheel.y, 4.5, 8, wheelAngle, 0.85);
  for (let s = 0; s < 4; s++) {
    const a = wheelAngle + (s / 4) * Math.PI;
    const dx = Math.cos(a) * (r - 4);
    const dy = Math.sin(a) * (r - 4);
    addSegment(
      bike.frontWheel.x - dx,
      bike.frontWheel.y - dy,
      bike.frontWheel.x + dx,
      bike.frontWheel.y + dy,
      2,
      0.56
    );
  }

  // 5. Far crank & far leg (subtle depth hierarchy)
  addSegment(bike.bb.x, bike.bb.y, bike.pedalFar.x, bike.pedalFar.y, 2, 0.60);
  addSegment(pelican.legFar.root.x, pelican.legFar.root.y, pelican.legFar.mid.x, pelican.legFar.mid.y, 3, 0.64, false);
  addSegment(pelican.legFar.mid.x, pelican.legFar.mid.y, pelican.legFar.end.x, pelican.legFar.end.y, 3, 0.64, true);
  addSegment(pelican.legFar.end.x - 5, pelican.legFar.end.y, pelican.legFar.end.x + 11, pelican.legFar.end.y + 2, 2, 0.64, false);

  // 6. Near crank & near leg + webbed foot
  addSegment(bike.bb.x, bike.bb.y, bike.pedalNear.x, bike.pedalNear.y, 2, 0.88);
  addSegment(pelican.legNear.root.x, pelican.legNear.root.y, pelican.legNear.mid.x, pelican.legNear.mid.y, 4, 0.94, false);
  addSegment(pelican.legNear.mid.x, pelican.legNear.mid.y, pelican.legNear.end.x, pelican.legNear.end.y, 4, 0.94, true);
  addSegment(pelican.legNear.end.x - 5, pelican.legNear.end.y - 1, pelican.legNear.end.x + 12, pelican.legNear.end.y + 1, 2, 0.9, false);
  addSegment(pelican.legNear.end.x + 12, pelican.legNear.end.y + 1, pelican.legNear.end.x + 7, pelican.legNear.end.y + 5, 1, 0.9, true);
  addSegment(pelican.legNear.end.x + 7, pelican.legNear.end.y + 5, pelican.legNear.end.x - 5, pelican.legNear.end.y + 3, 2, 0.9, true);

  // 7. Pelican tail feathers + plump curved torso
  addSegment(pelican.tailBase.x + 6, pelican.tailBase.y - 8, pelican.tailTip.x, pelican.tailTip.y, 3, 0.96, false);
  addSegment(pelican.tailTip.x, pelican.tailTip.y, pelican.tailTip.x + 6, pelican.tailTip.y + 8, 2, 0.96, true);
  addSegment(pelican.tailTip.x + 6, pelican.tailTip.y + 8, pelican.tailTip.x + 2, pelican.tailTip.y + 15, 2, 0.96, true);
  addSegment(pelican.tailTip.x + 2, pelican.tailTip.y + 15, pelican.tailBase.x + 4, pelican.tailBase.y + 10, 3, 0.96, true);

  addCubic(
    { x: pelican.tailBase.x + 2, y: pelican.tailBase.y },
    { x: pelican.tailBase.x + 10, y: pelican.chest.y - 26 },
    { x: pelican.chest.x + 12, y: pelican.chest.y - 22 },
    { x: pelican.chest.x + 16, y: pelican.chest.y + 2 },
    14,
    1.0,
    false
  );
  addCubic(
    { x: pelican.chest.x + 16, y: pelican.chest.y + 2 },
    { x: pelican.chest.x + 12, y: pelican.hip.y + 12 },
    { x: pelican.hip.x - 14, y: pelican.hip.y + 10 },
    { x: pelican.tailBase.x + 2, y: pelican.tailBase.y },
    14,
    1.0,
    true
  );

  // 8. Near wing + feather rib vector lines + far wing
  addQuad(
    { x: pelican.wingNear.root.x - 16, y: pelican.wingNear.root.y + 4 },
    { x: pelican.wingNear.mid.x - 14, y: pelican.wingNear.mid.y + 15 },
    { x: pelican.wingNear.end.x + 2, y: pelican.wingNear.end.y + 3 },
    8,
    0.96,
    false
  );
  addSegment(
    pelican.wingNear.end.x + 2,
    pelican.wingNear.end.y + 3,
    pelican.wingNear.end.x + 3,
    pelican.wingNear.end.y - 4,
    2,
    0.96,
    true
  );
  addQuad(
    { x: pelican.wingNear.end.x + 3, y: pelican.wingNear.end.y - 4 },
    { x: pelican.wingNear.root.x + 6, y: pelican.wingNear.root.y - 10 },
    { x: pelican.wingNear.root.x - 16, y: pelican.wingNear.root.y + 4 },
    8,
    0.96,
    true
  );
  addSegment(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 6, pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 7, 3, 0.66);
  addQuad(pelican.wingFar.root, { x: pelican.wingFar.mid.x, y: pelican.wingFar.mid.y + 6 }, pelican.wingFar.end, 5, 0.60);

  // 9. Graceful S-curved neck (back & front contour)
  addCubic(
    { x: pelican.neckBase.x - 7, y: pelican.neckBase.y + 4 },
    { x: pelican.neckMid.x - 13, y: pelican.neckMid.y + 6 },
    { x: pelican.head.x - 14, y: pelican.head.y + 12 },
    { x: pelican.head.x - 9, y: pelican.head.y + 2 },
    10,
    1.0,
    false
  );
  addCubic(
    { x: pelican.head.x + 9, y: pelican.head.y + 3 },
    { x: pelican.head.x + 3, y: pelican.head.y + 18 },
    { x: pelican.neckMid.x + 6, y: pelican.neckMid.y + 8 },
    { x: pelican.neckBase.x + 9, y: pelican.neckBase.y + 4 },
    10,
    1.0,
    false
  );

  // 10. Head crown, crest wisps & eye reticle + calm pupil dot
  addCircle(pelican.head.x, pelican.head.y, 14.5, 16, -0.4, 1.0);
  addQuad(
    pelican.crest[0],
    { x: pelican.crest[1].x + 2, y: pelican.crest[1].y - 4 },
    pelican.crest[1],
    4,
    0.9
  );
  addSegment(pelican.crest[0].x - 1, pelican.crest[0].y + 4, pelican.crest[2].x, pelican.crest[2].y, 3, 0.86);
  addCircle(pelican.eye.x, pelican.eye.y, 4.0, 8, 0, 1.0);
  addCircle(pelican.eye.x + 1.1, pelican.eye.y - 0.2, 1.4, 6, 0, 1.0);

  // 11. Long hooked upper bill
  addQuad(
    pelican.beakTopBase,
    { x: (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52, y: pelican.beakTopBase.y - 2 },
    pelican.beakTip,
    10,
    1.0,
    false
  );
  addSegment(pelican.beakTip.x, pelican.beakTip.y, pelican.beakHook.x, pelican.beakHook.y, 2, 1.0, true);
  addSegment(pelican.beakHook.x, pelican.beakHook.y, pelican.beakTip.x - 4, pelican.beakTip.y + 4, 2, 1.0, true);
  addSegment(pelican.beakTip.x - 4, pelican.beakTip.y + 4, pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5, 8, 0.94, true);

  // 12. Signature bouncing gular pouch + subtle inner contour rib + lower bill rim
  addCubic(
    pelican.beakLowBase,
    pelican.pouchCtrl1,
    pelican.pouchCtrl2,
    pelican.beakLowTip,
    16,
    1.0,
    false
  );
  addSegment(pelican.beakLowTip.x, pelican.beakLowTip.y, pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6, 8, 0.85, true);
  addQuad(
    { x: pelican.beakLowBase.x + 8, y: pelican.beakLowBase.y + 2 },
    { x: (pelican.pouchCtrl1.x + pelican.pouchCtrl2.x) * 0.48, y: pelican.pouchCtrl1.y - 7 },
    { x: pelican.beakLowTip.x - 10, y: pelican.beakLowTip.y + 2 },
    8,
    0.58
  );

  return pts;
}

/**
 * Compute morphed electron-beam coordinates blending smoothly between the sampled Pelican+Bike
 * vector points and a radiant rotating 3:4 Lissajous curve inside the circular CRT!
 */
function buildMorphedVectorPoints(globalT, localT, pelicanLocalX, beatPulse, electricPulse) {
  const gag = computeGagState(localT);
  const pose = computePelicanPose(globalT, { scale: 1.18 });
  const basePts = samplePelicanVectorPoints(pose, pelicanLocalX, ROAD_Y);
  const n = basePts.length;

  const morphRaw = gag.morph;
  const morphClamped = clamp(morphRaw, 0, 1);

  // Lissajous phase rotates smoothly driven by both time and the engineer's twisted PHASE knob!
  const phi = (localT - 2.34) * 3.7 + gag.phaseKnobAngle * 1.12;
  const lissA = 212 + beatPulse * 14;
  const lissB = 190 + beatPulse * 11;

  // Analog electron-beam scan jitter (periodic in theta so the closed Lissajous loop has ZERO seam!)
  const jitterMag = 0.40 + gag.preJitter * 1.55 + electricPulse * 2.2;
  const swirlEnv = Math.sin(morphClamped * Math.PI);

  const pelCx = pelicanLocalX + 4;
  const pelCy = ROAD_Y - 102;
  const cx = lerp(pelCx, CRT_CX, morphClamped);
  const cy = lerp(pelCy, CRT_CY, morphClamped);

  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const bp = basePts[i];
    const theta = (i / (n - 1)) * Math.PI * 2;

    // 3:4 harmonic Lissajous figure: x = A sin(3θ + φ), y = B sin(4θ)
    const lx = CRT_CX + lissA * Math.sin(3 * theta + phi);
    const ly = CRT_CY + lissB * Math.sin(4 * theta);

    let x;
    let y;
    if (morphRaw >= 0) {
      x = lerp(bp.x, lx, morphClamped);
      y = lerp(bp.y, ly, morphClamped);

      // Coherent electromagnetic spiral torque so mid-morph (+2.5s) stays graceful & recognizable!
      if (swirlEnv > 0.002) {
        const dx = x - cx;
        const dy = y - cy;
        const ang = swirlEnv * (0.34 + 0.16 * Math.sin(3 * theta + phi * 0.5));
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        x = cx + dx * ca - dy * sa;
        y = cy + dx * sa + dy * ca;
      }
    } else {
      // Crisp easeOutBack elastic spring recoil right after 3.50s snap-back!
      const recoil = -morphRaw;
      const springScale = 1 + recoil * 0.52;
      const harmonicRip = Math.sin(theta * 7 + globalT * 38) * recoil * 11;
      x = pelCx + (bp.x - pelCx) * springScale + harmonicRip;
      y = pelCy + (bp.y - pelCy) * springScale + Math.cos(theta * 5 + globalT * 34) * recoil * 9;
    }

    // Periodic analog CRT deflection micro-ripple (matches seamlessly at theta = 0 and 2π)
    const jx = Math.sin(globalT * 73.1 + Math.sin(theta) * 5.2 + Math.cos(theta * 2) * 3.1) * jitterMag;
    const jy = Math.cos(globalT * 67.3 + Math.cos(theta) * 5.2 + Math.sin(theta * 2) * 3.1) * jitterMag;

    out[i] = {
      x: x + jx,
      y: y + jy,
      connect: bp.connect,
      weight: lerp(bp.weight, 1.0, morphClamped),
    };
  }

  return { pts: out, pose, gag, phi, lissA, lissB };
}

/**
 * Stroke a sampled vector point array with authentic phosphor CRT beam glow.
 * Keeps mid-morph strokes super clean and knits seamlessly into an unbroken Lissajous ribbon at peak!
 */
function strokeOscilloscopeVector(ctx, pts, morphClamped, opts) {
  const { color, lineWidth, alpha, includeSecondary = true } = opts;

  const n = pts.length;
  if (n < 2 || alpha <= 0.004) return;

  // Delay flyback bridge lines until late in the morph so mid-morph (+2.5s) stays crisp & readable!
  const bridgeAlpha = smoothstep(0.46, 0.88, morphClamped);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  ctx.globalAlpha = alpha;
  ctx.beginPath();
  let penDown = false;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (!includeSecondary && p.weight < 0.78 && morphClamped < 0.25) {
      penDown = false;
      continue;
    }
    if (!p.connect || !penDown) {
      ctx.moveTo(p.x, p.y);
      penDown = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();

  if (bridgeAlpha > 0.01) {
    ctx.globalAlpha = alpha * bridgeAlpha;
    ctx.beginPath();
    for (let i = 1; i < n; i++) {
      if (!pts[i].connect) {
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw the special 14 -> 15 electrified Nosferatu shadow reception (localT = 0.0 - 0.75s):
 * - Dark Nosferatu shadow interior silhouette evaporating into pure green phosphor wireframe
 * - High-voltage jagged green Lichtenberg spark arcs leaping from left seam (x = 0)
 * - CRT cathode-warmup horizontal phosphor ignition surge across the circular glass
 */
function drawElectrifiedEntryEffects(ctx, pose, pelicanLocalX, globalT, electricPulse) {
  if (electricPulse <= 0.01) return;

  ctx.save();

  // 1. Intense green phosphor seam bloom & CRT cathode-warmup horizontal sweep
  ctx.globalCompositeOperation = 'lighter';
  const entryX = Math.max(0, pelicanLocalX + 26);
  const seamFlash = ctx.createRadialGradient(
    entryX,
    ROAD_Y - 105,
    14,
    entryX,
    ROAD_Y - 105,
    275
  );
  seamFlash.addColorStop(0, `rgba(145, 255, 185, ${(0.48 * electricPulse).toFixed(3)})`);
  seamFlash.addColorStop(0.42, `rgba(38, 224, 102, ${(0.25 * electricPulse).toFixed(3)})`);
  seamFlash.addColorStop(1, 'rgba(22, 163, 74, 0)');
  ctx.fillStyle = seamFlash;
  ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);

  // Horizontal CRT electron-gun ignition flare inside circular glass
  const bandY = CRT_CY + Math.sin(globalT * 42) * 28 * electricPulse;
  const bandGrad = ctx.createLinearGradient(0, bandY - 96, 0, bandY + 96);
  bandGrad.addColorStop(0, 'rgba(57, 255, 122, 0)');
  bandGrad.addColorStop(0.5, `rgba(70, 255, 136, ${(0.24 * electricPulse).toFixed(3)})`);
  bandGrad.addColorStop(1, 'rgba(57, 255, 122, 0)');
  ctx.fillStyle = bandGrad;
  ctx.beginPath();
  ctx.arc(CRT_CX, CRT_CY, CRT_R, 0, Math.PI * 2);
  ctx.fill();

  // 2. Jagged electric voltage arcs crackling from left frame seam x = 0 onto the entering pelican!
  const rng = createRng(Math.floor(globalT * 60) * 31 + 1514);
  for (let k = 0; k < 7; k++) {
    const startY = ROAD_Y - 218 + k * 35 + rng.range(-8, 8);
    const endX = clamp(pelicanLocalX + rng.range(24, 145), 28, 310);
    const endY = startY + rng.range(-28, 28);

    const drawArc = () => {
      ctx.beginPath();
      ctx.moveTo(0, startY);
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        ctx.lineTo(
          lerp(0, endX, u) + rng.range(-9, 9),
          lerp(startY, endY, u) + rng.range(-16, 16) * electricPulse
        );
      }
      ctx.lineTo(endX, endY);
    };

    drawArc();
    ctx.strokeStyle = PALETTE.phosphorBloom;
    ctx.globalAlpha = 0.50 * electricPulse;
    ctx.lineWidth = 8.5;
    ctx.stroke();

    drawArc();
    ctx.strokeStyle = PALETTE.phosphorCore;
    ctx.globalAlpha = 0.92 * electricPulse;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // 3. Fading dark Nosferatu shadow silhouette interior (torso + neck + head + pouch)
  //    evaporating smoothly into transparent CRT wireframe lines as electricPulse decays!
  ctx.globalCompositeOperation = 'source-over';
  const { pelican, scale, tilt } = pose;
  ctx.save();
  ctx.translate(pelicanLocalX, ROAD_Y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = `rgba(3, 18, 8, ${(0.68 * electricPulse).toFixed(3)})`;
  // Torso shadow core
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 10,
    pelican.chest.y - 26,
    pelican.chest.x + 12,
    pelican.chest.y - 22,
    pelican.chest.x + 16,
    pelican.chest.y + 2
  );
  ctx.bezierCurveTo(
    pelican.chest.x + 12,
    pelican.hip.y + 12,
    pelican.hip.x - 14,
    pelican.hip.y + 10,
    pelican.tailBase.x + 2,
    pelican.tailBase.y
  );
  ctx.closePath();
  ctx.fill();
  // Head & gular pouch shadow core
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x,
    pelican.pouchCtrl1.y,
    pelican.pouchCtrl2.x,
    pelican.pouchCtrl2.y,
    pelican.beakLowTip.x,
    pelican.beakLowTip.y
  );
  ctx.lineTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw radiant 3:4 Lissajous phosphor aura, travelling electron-beam head,
 * and decaying P1-phosphor afterglow lingering inside the CRT glass after the 3.50s snap-back!
 */
function drawLissajousBeamAccents(ctx, localT, gag, phi, lissA, lissB, morphClamped) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (morphClamped > 0.05) {
    // Rich green CRT phosphor center glow
    const aura = ctx.createRadialGradient(CRT_CX, CRT_CY, 18, CRT_CX, CRT_CY, 315);
    aura.addColorStop(0, `rgba(57, 255, 122, ${(0.22 * morphClamped).toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(22, 163, 74, ${(0.10 * morphClamped).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(CRT_CX, CRT_CY, CRT_R, 0, Math.PI * 2);
    ctx.fill();

    // Hot travelling electron-beam head zipping along the 3:4 Lissajous curve!
    const headTheta = (localT * 8.4) % (Math.PI * 2);
    const hx = CRT_CX + lissA * Math.sin(3 * headTheta + phi);
    const hy = CRT_CY + lissB * Math.sin(4 * headTheta);
    const headGlow = ctx.createRadialGradient(hx, hy, 1, hx, hy, 28);
    headGlow.addColorStop(0, `rgba(244, 255, 248, ${(0.96 * morphClamped).toFixed(3)})`);
    headGlow.addColorStop(0.35, `rgba(57, 255, 122, ${(0.68 * morphClamped).toFixed(3)})`);
    headGlow.addColorStop(1, 'rgba(22, 163, 74, 0)');
    ctx.fillStyle = headGlow;
    ctx.beginPath();
    ctx.arc(hx, hy, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Decaying P1-phosphor ghost of the collapsed Lissajous curve lingering right after 3.50s snap-back!
  if (gag.snapAfterglow > 0.015) {
    const snapPhi = (3.49 - 2.34) * 3.7 + 0.12;
    const steps = 140;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const th = (i / steps) * Math.PI * 2;
      const sx = CRT_CX + 210 * Math.sin(3 * th + snapPhi);
      const sy = CRT_CY + 188 * Math.sin(4 * th);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.strokeStyle = PALETTE.phosphorBloom;
    ctx.globalAlpha = 0.28 * gag.snapAfterglow;
    ctx.lineWidth = 7.5;
    ctx.stroke();

    ctx.strokeStyle = PALETTE.phosphorBeam;
    ctx.globalAlpha = 0.44 * gag.snapAfterglow;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Subtle crisp phosphor shockwave ring radiating outward right at the 3.50s snap beat
    const ringAge = clamp((localT - 3.50) / 0.34, 0, 1);
    if (ringAge < 1) {
      const ringR = lerp(24, 200, easeOutCubic(ringAge));
      ctx.strokeStyle = PALETTE.phosphorBeam;
      ctx.globalAlpha = (1 - ringAge) * 0.42;
      ctx.lineWidth = 2.6 * (1 - ringAge) + 0.8;
      ctx.beginPath();
      ctx.arc(CRT_CX + 85 * ringAge, lerp(CRT_CY, ROAD_Y - 102, ringAge), ringR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw crisp retro 1950s technical-manual pen-and-ink line-art Engineer's Hand
 * reaching in diagonally from bottom-right to pinch & twist the PHASE knob's rim
 * (leaving the knob's white pointer line clearly visible between thumb and forefinger!).
 */
function drawEngineerHand(ctx, localT, gag) {
  if (gag.handPresence <= 0.005) return;

  const phaseKnob = KNOBS[1]; // Middle knob: PHASE at (778, 916)
  const reach = gag.handPresence;

  // Hand slides smoothly along a sleek diagonal from bottom-right into the PHASE knob
  const offX = 215 * (1 - reach);
  const offY = 74 * (1 - reach);

  // Subtle realistic wrist twist coupled to knob angle (stays naturally diagonal, never drops off-bottom!)
  const wristRot = clamp(gag.phaseKnobAngle * 0.14 - 0.12, -0.22, 0.28);
  // Subtle micro finger-pinch tension when twisting hard
  const pinchShift = Math.sin(gag.phaseKnobAngle * 1.4) * 3.0;

  ctx.save();

  // 1. Crisp 1950s instruction-manual curved motion arrows flanking the PHASE knob during twist/snap!
  if (reach > 0.70 && (Math.abs(gag.phaseKnobAngle) > 0.10 || (localT >= 3.34 && localT <= 3.68))) {
    const arrowAlpha = smoothstep(0.70, 0.95, reach) * 0.96;
    ctx.save();
    ctx.translate(phaseKnob.x, phaseKnob.y);
    ctx.globalAlpha = arrowAlpha;

    const isReversing = localT >= 3.35;
    const arcR = 44;
    const aStart = -Math.PI * 0.88;
    const aEnd = -Math.PI * 0.14;
    const arcCol = isReversing ? '#5cff96' : '#ffe37a';

    // Crisp dashed curved twist arc over top of PHASE knob
    ctx.strokeStyle = arcCol;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, arcR, aStart, aEnd);
    ctx.stroke();
    ctx.setLineDash([]);

    // Technical arrowhead indicating CW twist or urgent CCW snap-back!
    const tipA = isReversing ? aStart : aEnd;
    const dir = isReversing ? -1 : 1;
    const tx = Math.cos(tipA) * arcR;
    const ty = Math.sin(tipA) * arcR;
    const tangA = tipA + dir * Math.PI * 0.5;
    ctx.fillStyle = arcCol;
    ctx.beginPath();
    ctx.moveTo(tx + Math.cos(tangA) * 8, ty + Math.sin(tangA) * 8);
    ctx.lineTo(tx + Math.cos(tangA + 2.45) * 9.5, ty + Math.sin(tangA + 2.45) * 9.5);
    ctx.lineTo(tx + Math.cos(tangA - 2.45) * 9.5, ty + Math.sin(tangA - 2.45) * 9.5);
    ctx.closePath();
    ctx.fill();

    // Small crisp dark-backed callout badge cleanly perched above the control bay border!
    const labelTxt = isReversing ? 'ZERO!' : 'Δφ!';
    ctx.font = '700 12.5px "Menlo", "SF Mono", monospace';
    const badgeW = isReversing ? 52 : 38;
    ctx.fillStyle = 'rgba(10, 15, 12, 0.92)';
    ctx.strokeStyle = arcCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-badgeW * 0.5, -arcR - 25, badgeW, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = arcCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelTxt, 0, -arcR - 16);
    ctx.restore();
  }

  // 2. Transform to the PHASE knob pinch pivot (offset slightly down-right so knob pointer stays visible!)
  ctx.translate(phaseKnob.x + offX, phaseKnob.y + offY);
  ctx.rotate(wristRot);
  ctx.scale(0.90, 0.90);

  // Soft cast drop shadow onto dark faceplate
  ctx.save();
  ctx.translate(6, 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
  ctx.beginPath();
  ctx.moveTo(4, -36);
  ctx.bezierCurveTo(46, -40, 86, -18, 128, 6);
  ctx.lineTo(290, 82);
  ctx.lineTo(246, 178);
  ctx.lineTo(86, 84);
  ctx.bezierCurveTo(38, 64, -10, 52, -22, 30);
  ctx.bezierCurveTo(-18, 18, 22, 16, 26, -6);
  ctx.bezierCurveTo(14, -16, -12, -20, -14, -29);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  const strokeInk = PALETTE.handInk;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Helper: fill, parallel manual-engraving hatch, and dark India-ink outline
  const drawManualShape = (pathFn, fill, hatchLines = []) => {
    ctx.save();
    pathFn(ctx);
    ctx.fillStyle = fill;
    ctx.fill();

    if (hatchLines.length > 0) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(18, 24, 20, 0.34)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of hatchLines) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
      }
      ctx.stroke();
      ctx.restore();
    }

    pathFn(ctx);
    ctx.strokeStyle = strokeInk;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  };

  // A. Tucked ring & pinky fingers curled gracefully underneath the palm
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(42, 42);
      c.bezierCurveTo(34, 58, 56, 68, 82, 58);
      c.lineTo(96, 40);
      c.closePath();
    },
    PALETTE.handShadow,
    [
      [44, 54, 70, 44],
      [52, 60, 78, 50],
      [62, 63, 86, 53],
    ]
  );

  // B. Curled middle finger resting neatly behind the right rim of the knob
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(32, 18);
      c.bezierCurveTo(22, 32, 32, 48, 56, 48);
      c.bezierCurveTo(76, 48, 92, 36, 102, 24);
      c.lineTo(86, 6);
      c.closePath();
    },
    '#dfd8c4',
    [
      [34, 38, 60, 29],
      [42, 44, 68, 35],
      [52, 48, 76, 39],
    ]
  );

  // C. Main back of hand + sleek index finger hooking cleanly over TOP-RIGHT rim of knob
  //    (Leaves center of knob [r < 22] open so the spinning white pointer line stays 100% legible!)
  const palmHatches = [];
  for (let i = 0; i < 8; i++) {
    palmHatches.push([66 + i * 10, 50 + i * 4, 96 + i * 10, 30 + i * 4]);
  }
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(142, 16);
      // Graceful back of hand curving up to index knuckle
      c.bezierCurveTo(106, -4, 76, -32, 40, -38);
      // Index finger curving over the top rim of the fluted Bakelite knob
      c.bezierCurveTo(18, -42, -2, -37 + pinchShift, -12, -28 + pinchShift);
      c.bezierCurveTo(-18, -22 + pinchShift, -12, -14 + pinchShift, -1, -17 + pinchShift);
      c.bezierCurveTo(14, -21, 28, -24, 42, -12);
      // Inner C-webbing open around right edge of knob (x ~ 28..44) so knob shines clearly!
      c.bezierCurveTo(52, -2, 50, 22, 44, 38);
      c.bezierCurveTo(64, 54, 90, 68, 120, 82);
      c.closePath();
    },
    PALETTE.handPaper,
    palmHatches
  );

  // D. Opposing thumb arching cleanly up around the LOWER-LEFT rim of the fluted knob!
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(64, 48);
      c.bezierCurveTo(32, 54, 0, 48, -16, 34 - pinchShift);
      c.bezierCurveTo(-24, 26 - pinchShift, -18, 16 - pinchShift, -6, 18 - pinchShift);
      c.bezierCurveTo(8, 20, 20, 28, 42, 26);
      c.bezierCurveTo(56, 25, 68, 34, 64, 48);
      c.closePath();
    },
    PALETTE.handPaper,
    [
      [-6, 38, 18, 31],
      [4, 44, 28, 36],
      [16, 48, 40, 40],
      [28, 50, 52, 43],
    ]
  );

  // Crisp technical-manual ink lines: nails, knuckles, wrist tendons + green CRT rim highlight
  ctx.save();
  ctx.strokeStyle = strokeInk;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Index nail & knuckle creases
  ctx.moveTo(-10, -26 + pinchShift);
  ctx.quadraticCurveTo(-5, -31 + pinchShift, 1, -29 + pinchShift);
  ctx.moveTo(14, -36);
  ctx.lineTo(12, -26);
  ctx.moveTo(36, -34);
  ctx.lineTo(32, -22);
  // Thumb nail & joint crease
  ctx.moveTo(-15, 29 - pinchShift);
  ctx.quadraticCurveTo(-13, 22 - pinchShift, -6, 23 - pinchShift);
  ctx.moveTo(6, 36);
  ctx.lineTo(12, 27);
  ctx.stroke();

  // Delicate metacarpal tendon lines on back of hand
  ctx.strokeStyle = 'rgba(18, 23, 20, 0.42)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(64, -14);
  ctx.lineTo(106, 10);
  ctx.moveTo(66, 2);
  ctx.lineTo(108, 28);
  ctx.stroke();

  // Soft green CRT phosphor rim-bounce along upper edge facing screen
  ctx.strokeStyle = 'rgba(72, 255, 136, 0.44)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-11, -30 + pinchShift);
  ctx.bezierCurveTo(4, -40, 26, -42, 46, -36);
  ctx.bezierCurveTo(76, -28, 104, -6, 134, 12);
  ctx.stroke();
  ctx.restore();

  // E. 1950s Crisp White Dress-Shirt Cuff + Cufflink + Tailored Lab Jacket Sleeve
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(130, 6);
      c.lineTo(158, 18);
      c.lineTo(130, 92);
      c.lineTo(102, 78);
      c.closePath();
    },
    '#f6f2e8',
    [
      [114, 64, 138, 58],
      [110, 74, 134, 68],
    ]
  );

  // Brass/steel cufflink stud
  ctx.fillStyle = '#2d3832';
  ctx.strokeStyle = strokeInk;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(130, 64, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outer lab-coat sleeve extending cleanly out bottom-right corner
  const sleeveHatches = [];
  for (let i = 0; i < 12; i++) {
    sleeveHatches.push([138 + i * 13, 92 + i * 6, 190 + i * 13, 62 + i * 6]);
  }
  drawManualShape(
    (c) => {
      c.beginPath();
      c.moveTo(154, 12);
      c.lineTo(335, 92);
      c.lineTo(286, 198);
      c.lineTo(120, 98);
      c.closePath();
    },
    '#d6d1c2',
    sleeveHatches
  );

  ctx.strokeStyle = 'rgba(18, 23, 20, 0.52)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(146, 56);
  ctx.lineTo(285, 130);
  ctx.stroke();

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;
    const electricPulse = env.electricPulse || 0;

    // 1. Baked 4K 1950s analog oscillograph faceplate + circular CRT screen + graticule
    const chassis = bakeLayer(
      's15_osc_chassis_v3',
      PANEL_SIZE,
      PANEL_SIZE,
      renderScale,
      (bctx, w, h) => {
        drawOscilloscopeChassis(bctx, w, h);
      }
    );
    ctx.drawImage(chassis, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Compute Bar 2 gag choreography & live morphed electron-beam geometry
    const { pts, pose, gag, phi, lissA, lissB } = buildMorphedVectorPoints(
      globalT,
      localT,
      pelicanLocalX,
      beat.beatPulse,
      electricPulse
    );
    const morphClamped = clamp(gag.morph, 0, 1);

    // 3. Live CRT phosphor telemetry readouts (neatly inside upper curved glass arc)
    drawCrtTelemetry(ctx, localT, gag, electricPulse);

    // 4. Special 14 -> 15 electrified Nosferatu shadow entry surges & seam arcs (localT = 0..0.75s)
    drawElectrifiedEntryEffects(ctx, pose, pelicanLocalX, globalT, electricPulse);

    // 5. Continuous glowing green 60Hz baseline oscilloscope trace along ROAD_Y = 790 (edge-to-edge!)
    drawBaselineTrace(ctx, globalT, localT, pelicanLocalX, gag, electricPulse);

    // 6. Lissajous phosphor aura, travelling beam dot & post-snap decaying P1 afterglow
    drawLissajousBeamAccents(ctx, localT, gag, phi, lissA, lissB, morphClamped);

    // 7. Three time-lagged fading phosphor persistence ghost trails (5 tight echoes during electric entry!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const echoSpecs =
      electricPulse > 0.08
        ? [
            { dt: 0.23, alpha: 0.14, color: '#147a38', width: 5.5 },
            { dt: 0.165, alpha: 0.21, color: '#169644', width: 4.8 },
            { dt: 0.11, alpha: 0.29, color: '#22c45d', width: 4.0 },
            { dt: 0.06, alpha: 0.39, color: '#30e870', width: 3.4 },
            { dt: 0.028, alpha: 0.49, color: '#52ff8e', width: 2.8 },
          ]
        : morphClamped > 0.35
          ? [
              { dt: 0.135, alpha: 0.16, color: '#147c3a', width: 5.2 },
              { dt: 0.080, alpha: 0.29, color: '#1eb854', width: 3.9 },
              { dt: 0.036, alpha: 0.45, color: '#33eb72', width: 2.9 },
            ]
          : [
              { dt: 0.205, alpha: 0.14, color: '#137838', width: 4.8 },
              { dt: 0.125, alpha: 0.26, color: '#1eb854', width: 3.8 },
              { dt: 0.055, alpha: 0.42, color: '#33eb72', width: 2.8 },
            ];

    for (const echo of echoSpecs) {
      const eLocalT = Math.max(0, localT - echo.dt);
      const eGlobalT = globalT - echo.dt;
      const ePelX = pelicanLocalX - echo.dt * BASE_WORLD_SPEED;
      const eData = buildMorphedVectorPoints(eGlobalT, eLocalT, ePelX, beat.beatPulse * 0.5, 0);
      strokeOscilloscopeVector(ctx, eData.pts, clamp(eData.gag.morph, 0, 1), {
        color: echo.color,
        lineWidth: echo.width,
        alpha: echo.alpha,
        includeSecondary: false,
      });
    }

    // 8. Live Electron-Beam Pelican + Bicycle (or radiant 3:4 Lissajous curve!)
    //    Multi-layered phosphor bloom: wide outer #16a34a + mid #39ff7a + hot white-green core #dcffea
    const beamBoost = 1 + electricPulse * 0.44 + morphClamped * 0.22;

    strokeOscilloscopeVector(ctx, pts, morphClamped, {
      color: PALETTE.phosphorBloom,
      lineWidth: 11.0 + electricPulse * 4.5,
      alpha: clamp(0.36 * beamBoost, 0, 0.78),
      includeSecondary: true,
    });

    strokeOscilloscopeVector(ctx, pts, morphClamped, {
      color: PALETTE.phosphorBeam,
      lineWidth: 4.1 + electricPulse * 1.2,
      alpha: clamp(0.88 * beamBoost, 0, 1),
      includeSecondary: true,
    });

    strokeOscilloscopeVector(ctx, pts, morphClamped, {
      color: PALETTE.phosphorCore,
      lineWidth: 1.7 + electricPulse * 0.45,
      alpha: 0.96,
      includeSecondary: true,
    });

    // Subtle incandescent electron dwell hotspots at wheel hubs, eye & beak tip when in pelican mode
    if (morphClamped < 0.45) {
      const hotAlpha = (1 - morphClamped / 0.45) * 0.85;
      const { bike, pelican, scale, tilt } = pose;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const spots = [bike.rearWheel, bike.frontWheel, bike.bb, pelican.eye, pelican.beakTip];
      for (const sp of spots) {
        const sx = pelicanLocalX + (sp.x * cosT - sp.y * sinT) * scale;
        const sy = ROAD_Y + (sp.x * sinT + sp.y * cosT) * scale;
        const sg = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, 9.5);
        sg.addColorStop(0, `rgba(236, 255, 245, ${hotAlpha.toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(57, 255, 122, ${(hotAlpha * 0.45).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(22, 163, 74, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 9. Baked convex CRT glass specular dome & inner bezel shadow overlay (embeds trace behind glass!)
    const glassOverlay = bakeLayer(
      's15_osc_glass_v2',
      PANEL_SIZE,
      PANEL_SIZE,
      renderScale,
      (gctx) => {
        drawCrtGlassOverlay(gctx);
      }
    );
    ctx.drawImage(glassOverlay, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 10. Live indicator lamps (pulsing ruby power jewel + PHASE SYNC status LED)
    drawIndicatorLamps(ctx, globalT, beat, electricPulse, gag.syncUnlocked);

    // 11. Three classic fluted 1950s Bakelite rotary knobs (FREQ X, PHASE, GAIN)
    for (const k of KNOBS) {
      const knobAngle = k.id === 'phase' ? k.restAngle + gag.phaseKnobAngle : k.restAngle;
      const hl = k.id === 'phase' ? clamp(Math.abs(gag.phaseKnobAngle) * 0.5, 0, 1) : 0;
      drawBakeliteKnob(ctx, k.x, k.y, k.r, knobAngle, hl);
    }

    // 12. Retro technical-manual line-art Engineer's Hand reaching in to twist PHASE knob!
    drawEngineerHand(ctx, localT, gag);

    // 13. Top-left 1950s laboratory green-phosphor monospace Era Title Card
    if (localT > 0.1) {
      const cardFade = clamp((localT - 0.1) / 0.42, 0, 1);
      ctx.save();
      ctx.globalAlpha = cardFade * 0.32;
      const titleGlow = ctx.createRadialGradient(170, 86, 16, 170, 86, 175);
      titleGlow.addColorStop(0, 'rgba(57, 255, 122, 0.55)');
      titleGlow.addColorStop(1, 'rgba(22, 163, 74, 0)');
      ctx.fillStyle = titleGlow;
      ctx.fillRect(10, 10, 340, 170);
      ctx.restore();
    }
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(5, 22, 11, 0.90)',
      border: 'rgba(57, 255, 122, 0.56)',
      accent: PALETTE.phosphorBeam,
      titleColor: PALETTE.phosphorCore,
      subColor: '#6af59b',
      cnFont: '700 28px "PingFang SC", "Hiragino Sans GB", sans-serif',
      enFont: '600 14.5px "Menlo", "SF Mono", monospace',
      eraFont: '700 14.5px "Menlo", "SF Mono", monospace',
      x: 38,
      y: 34,
    });
  },
};
