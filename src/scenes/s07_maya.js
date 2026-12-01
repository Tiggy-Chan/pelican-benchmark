/**
 * Scene 07: 玛雅抄本 · Maya Screenfold Codex (c. 1200 CE, Postclassic Dresden Codex style)
 * Time span: 41.0 – 47.0 s (3 bars @ 120 BPM)
 *
 * Lime-coated Amate wild-fig bark paper accordion-fold codex spread complete with vertical
 * screenfold creases, heavy cinnabar-red horizontal & vertical frame dividers, two neat top
 * rows of carved rounded-square Maya glyph blocks, a Postclassic stepped temple with Kukulkan
 * feathered-serpent balustrades & maize flora, stepped-fret (Xicalcoliuhqui) road border along
 * ROAD_Y = 790, a kneeling astronomer priest with crossed sight-sticks, a seated Maya scribe
 * priest in a sweeping emerald Quetzal-feather headdress dipping his reed brush into a conch-shell
 * inkpot, and a LIVE right-hand vertical Maya base-20 dot-and-bar Calendar Count column
 * ("踏板历 · PEDAL CYCLES") stamping +1 on every completed pedal revolution!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeInOutCubic,
  easeOutBack,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  fbm2D,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[6];

const PAL = {
  paper: '#e7d9b8',
  paperLight: '#f3ead0',
  paperWarm: '#d7c399',
  paperDeep: '#b89f6f',
  barkRaw: '#9e7e50',
  red: '#a83022',
  redBright: '#c73b29',
  redDark: '#781d13',
  mayaBlue: '#2e7b8a',
  mayaBlueLight: '#4998a7',
  mayaBluePale: '#8bb8be',
  mayaBlueDark: '#1c5360',
  jade: '#49805a',
  jadeBright: '#619d72',
  jadeDark: '#2c583b',
  ochre: '#d89c36',
  ochreBright: '#ebb54e',
  ochreDark: '#9e6b1d',
  skin: '#c97b49',
  skinShade: '#a45d32',
  ivory: '#f6eed9',
  parchmentTint: '#eee2c3',
  ink: '#1c1814',
  inkSoft: '#3a3026',
};

// Key codex layout coordinates
const CREASE_1_X = 342;
const CREASE_2_X = 762;
const COL_X0 = 768;
const COL_X1 = 984;
const COL_CX = (COL_X0 + COL_X1) * 0.5; // 876
const TOP_DIV_Y = 230;
const DAIS_Y = 488;

/**
 * Draw organic hand-brushed cinnabar-red codex border bar with clean carbon-ink rulings.
 */
function drawRedCodexBar(ctx, x, y, w, h, seed = 701, opts = {}) {
  const { strokeSides = 'all' } = opts;
  const rng = createRng(seed);
  ctx.save();

  ctx.fillStyle = PAL.red;
  ctx.fillRect(x, y, w, h);

  // Subtle mineral cinnabar pigment wash variation along the brush stroke
  const isHoriz = w >= h;
  const steps = Math.max(4, Math.floor((isHoriz ? w : h) / 28));
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(120, 24, 14, ${rng.range(0.08, 0.2).toFixed(3)})`
      : `rgba(214, 78, 52, ${rng.range(0.06, 0.16).toFixed(3)})`;
    if (isHoriz) {
      ctx.fillRect(x + t * w, y + 1, w / steps + 4, h - 2);
    } else {
      ctx.fillRect(x + 1, y + t * h, w - 2, h / steps + 4);
    }
  }

  // Crisp carbon-ink edge rulings
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  if (strokeSides === 'all') {
    ctx.strokeRect(x, y, w, h);
  } else if (strokeSides === 'horiz') {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.moveTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  } else if (strokeSides === 'vert') {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw authentic lime-coated Amate wild-fig bark paper texture.
 */
function drawAmateBarkPaper(ctx, w, h) {
  const rng = createRng('maya_amate_bark_paper_1200ce_v2');

  // Base white-lime stucco wash over warm bark paper
  ctx.fillStyle = PAL.paper;
  ctx.fillRect(0, 0, w, h);

  // Soft cloudy lime-stucco thickness & aging blotches
  for (let i = 0; i < 48; i++) {
    const cx = rng.range(-40, w + 40);
    const cy = rng.range(-40, h + 40);
    const r = rng.range(90, 295);
    const col = rng.chance(0.45)
      ? PAL.paperLight
      : rng.chance(0.58)
        ? PAL.paperWarm
        : PAL.paperDeep;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col + '44');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Characteristic beaten Amate bark fiber lattice (predominantly horizontal & shallow diagonal strands)
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 560; i++) {
    const x = rng.range(-20, w + 20);
    const y = rng.range(0, h);
    const len = rng.range(18, 78);
    const ang = rng.chance(0.76) ? rng.range(-0.18, 0.18) : rng.range(-1.4, 1.4);
    const dark = rng.chance(0.56);
    ctx.strokeStyle = dark
      ? `rgba(118, 88, 48, ${rng.range(0.055, 0.145).toFixed(3)})`
      : `rgba(255, 248, 228, ${rng.range(0.14, 0.28).toFixed(3)})`;
    ctx.lineWidth = rng.range(0.6, 1.85);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang) * len * 0.5,
      y + Math.sin(ang) * len * 0.5 + rng.range(-2.5, 2.5),
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  // Subtle horizontal stone-beater ridge texture beneath the lime coat
  for (let y = 12; y < h; y += 22) {
    ctx.strokeStyle = 'rgba(136, 108, 66, 0.048)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 64) {
      const wy = y + (fbm2D(x * 0.005, y * 0.02, 1201, 2) - 0.5) * 6;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Small weathered lime-gesso spall flakes near page margins & folds revealing raw bark underneath
  const spalls = [
    [16, 195, 18, 12, 0.25],
    [12, 540, 22, 15, -0.2],
    [339, 108, 11, 24, 0.05],
    [344, 412, 10, 28, -0.04],
    [760, 274, 11, 26, 0.06],
    [764, 620, 9, 22, -0.05],
    [986, 165, 16, 14, 0.3],
    [988, 690, 20, 14, -0.25],
    [480, 990, 26, 12, 0.1],
  ];
  for (const [cx, cy, rx, ry, rot] of spalls) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(132, 98, 56, 0.24)';
    ctx.strokeStyle = 'rgba(82, 58, 28, 0.20)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const rr = rng.range(0.72, 1.18);
      const px = Math.cos(a) * rx * rr;
      const py = Math.sin(a) * ry * rr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Mineral lime-powder speckles & tiny bark inclusions
  for (let i = 0; i < 1600; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const sz = rng.range(0.6, 2.1);
    ctx.fillStyle = rng.chance(0.58)
      ? `rgba(74, 52, 28, ${rng.range(0.04, 0.13).toFixed(3)})`
      : `rgba(255, 250, 236, ${rng.range(0.06, 0.18).toFixed(3)})`;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();
}

/**
 * Draw authentic accordion-fold screenfold vertical crease shadows & lime-gesso fold micro-cracks.
 */
function drawScreenfoldCreases(ctx, w, h, intensity = 1.0) {
  const rng = createRng('maya_screenfold_creases_1200_v2');
  const creases = [
    { x: CREASE_1_X, dir: 1, widthL: 24, widthR: 28, dark: 0.27 },
    { x: CREASE_2_X, dir: -1, widthL: 26, widthR: 22, dark: 0.25 },
  ];

  ctx.save();
  for (const c of creases) {
    const grad = ctx.createLinearGradient(c.x - c.widthL, 0, c.x + c.widthR, 0);
    if (c.dir > 0) {
      grad.addColorStop(0, 'rgba(58, 38, 16, 0)');
      grad.addColorStop(0.42, `rgba(68, 44, 18, ${(c.dark * 0.55 * intensity).toFixed(3)})`);
      grad.addColorStop(0.49, `rgba(42, 26, 10, ${(c.dark * intensity).toFixed(3)})`);
      grad.addColorStop(0.52, `rgba(255, 248, 228, ${(0.24 * intensity).toFixed(3)})`);
      grad.addColorStop(0.64, `rgba(255, 246, 224, ${(0.08 * intensity).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(58, 38, 16, 0)');
    } else {
      grad.addColorStop(0, 'rgba(58, 38, 16, 0)');
      grad.addColorStop(0.38, `rgba(255, 248, 228, ${(0.14 * intensity).toFixed(3)})`);
      grad.addColorStop(0.48, `rgba(42, 26, 10, ${(c.dark * intensity).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(68, 44, 18, ${(c.dark * 0.52 * intensity).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(58, 38, 16, 0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(c.x - c.widthL, 0, c.widthL + c.widthR, h);

    // Crisp organic vertical fold crackle line
    ctx.strokeStyle = `rgba(54, 34, 14, ${(0.35 * intensity).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 14) {
      const jx = c.x + rng.range(-1.1, 1.1);
      if (y === 0) ctx.moveTo(jx, y);
      else ctx.lineTo(jx, y);
    }
    ctx.stroke();

    // Fine white-lime highlight edge right alongside the fold crease
    ctx.strokeStyle = `rgba(255, 250, 236, ${(0.28 * intensity).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(c.x + c.dir * 2.0, 0);
    ctx.lineTo(c.x + c.dir * 2.0, h);
    ctx.stroke();

    // Small lateral lime-gesso stress fissures radiating off the crease
    if (intensity > 0.5) {
      ctx.strokeStyle = `rgba(68, 44, 18, ${(0.22 * intensity).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      for (let k = 0; k < 20; k++) {
        const fy = rng.range(24, h - 24);
        const side = rng.chance(0.5) ? 1 : -1;
        const flen = rng.range(4, 13);
        ctx.beginPath();
        ctx.moveTo(c.x, fy);
        ctx.lineTo(c.x + side * flen, fy + rng.range(-4, 4));
        ctx.stroke();
      }
    }
  }

  // Gentle screenfold page-edge curl shading at far left & right margins
  const leftEdge = ctx.createLinearGradient(0, 0, 20, 0);
  leftEdge.addColorStop(0, `rgba(48, 30, 12, ${(0.24 * intensity).toFixed(3)})`);
  leftEdge.addColorStop(1, 'rgba(48, 30, 12, 0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 20, h);

  const rightEdge = ctx.createLinearGradient(w - 20, 0, w, 0);
  rightEdge.addColorStop(0, 'rgba(48, 30, 12, 0)');
  rightEdge.addColorStop(1, `rgba(48, 30, 12, ${(0.24 * intensity).toFixed(3)})`);
  ctx.fillStyle = rightEdge;
  ctx.fillRect(w - 20, 0, 20, h);

  ctx.restore();
}

/**
 * Draw an original Postclassic rounded-square carved Maya glyph block (cartouche).
 */
function drawMayaGlyphBlock(ctx, type, x, y, w, h) {
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const r = Math.min(w, h) * 0.24;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer carved glyph cartouche rounded square
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, r);
  ctx.fill();
  ctx.stroke();

  // Inner concentric codex glyph frame
  ctx.strokeStyle = PAL.inkSoft;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.roundRect(x + 6.5, y + 6.5, w - 13, h - 13, r * 0.72);
  ctx.stroke();

  // Small affix beads along top rim (authentic Maya glyph superfix structure!)
  ctx.fillStyle = PAL.ochre;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  for (const bx of [cx - w * 0.22, cx, cx + w * 0.22]) {
    ctx.beginPath();
    ctx.arc(bx, y + 7.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.translate(cx, cy + 2.5);
  const s = Math.min(w, h) / 68;
  ctx.scale(s, s);

  switch (type) {
    case 'serpent': {
      ctx.fillStyle = PAL.jade;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.bezierCurveTo(-20, -14, 0, -20, 16, -12);
      ctx.lineTo(20, -2);
      ctx.lineTo(4, 2);
      ctx.lineTo(18, 12);
      ctx.lineTo(-18, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ochreBright;
      ctx.beginPath();
      ctx.arc(-2, -6, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(-1, -6, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.red;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(8, 5);
      ctx.quadraticCurveTo(18, 5, 19, 13);
      ctx.stroke();
      break;
    }
    case 'kin': {
      ctx.fillStyle = PAL.ochre;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
        ctx.beginPath();
        ctx.ellipse(0, -12, 5.2, 9.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = PAL.red;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'pelicanGlyph': {
      ctx.fillStyle = PAL.mayaBlue;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(-9, -3, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ochreBright;
      ctx.beginPath();
      ctx.moveTo(-1, -9);
      ctx.lineTo(20, -4);
      ctx.lineTo(18, 2);
      ctx.quadraticCurveTo(8, 17, -4, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ivory;
      ctx.beginPath();
      ctx.arc(-8, -5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(-7.5, -5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.red;
      ctx.beginPath();
      ctx.arc(-14, 3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'ik': {
      ctx.fillStyle = PAL.mayaBlue;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-16, -13);
      ctx.lineTo(16, -13);
      ctx.lineTo(16, -4);
      ctx.lineTo(6, -4);
      ctx.lineTo(6, 15);
      ctx.lineTo(-6, 15);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-16, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = PAL.red;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(-13, 8, 5, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(13, 8, 5, Math.PI * -0.4, Math.PI);
      ctx.stroke();
      break;
    }
    case 'ahau': {
      ctx.fillStyle = PAL.ochreBright;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.roundRect(-17, -15, 34, 30, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.red;
      ctx.fillRect(-15, -14, 30, 6);
      ctx.strokeRect(-15, -14, 30, 6);
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(-7, -1, 2.8, 0, Math.PI * 2);
      ctx.arc(7, -1, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 8, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'wheelGlyph': {
      ctx.fillStyle = PAL.red;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5);
        ctx.stroke();
      }
      ctx.fillStyle = PAL.mayaBlue;
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'imix': {
      ctx.fillStyle = PAL.jade;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(-16, -14, 32, 28, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ivory;
      ctx.fillRect(-10, -13, 20, 10);
      ctx.strokeRect(-10, -13, 20, 10);
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -3);
        ctx.lineTo(i * 6, 14);
        ctx.stroke();
      }
      ctx.fillStyle = PAL.red;
      ctx.beginPath();
      ctx.arc(0, -8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lamat': {
      ctx.fillStyle = PAL.mayaBlue;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(6, -6);
      ctx.lineTo(16, 0);
      ctx.lineTo(6, 6);
      ctx.lineTo(0, 16);
      ctx.lineTo(-6, 6);
      ctx.lineTo(-16, 0);
      ctx.lineTo(-6, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ochreBright;
      for (const [dx, dy] of [
        [-11, -11],
        [11, -11],
        [-11, 11],
        [11, 11],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'kawak': {
      ctx.fillStyle = PAL.mayaBlueLight;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(-8, -5, 7, 0, Math.PI * 2);
      ctx.arc(8, -5, 7, 0, Math.PI * 2);
      ctx.arc(0, 7, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ochre;
      for (const [dx, dy] of [
        [-8, -5],
        [8, -5],
        [0, 7],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'kan': {
      ctx.fillStyle = PAL.ochreBright;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.bezierCurveTo(15, -14, 17, 10, 0, 16);
      ctx.bezierCurveTo(-17, 10, -15, -14, 0, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(11, -2);
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.fillStyle = PAL.jade;
      ctx.beginPath();
      ctx.arc(-5.5, 6, 3, 0, Math.PI * 2);
      ctx.arc(5.5, 6, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'muluk': {
      ctx.fillStyle = PAL.jade;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.red;
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'scroll':
    default: {
      ctx.fillStyle = PAL.red;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-16, 10);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-4, -8);
      ctx.lineTo(-4, -14);
      ctx.lineTo(16, -14);
      ctx.lineTo(16, 12);
      ctx.lineTo(-16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = PAL.ivory;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(4, 0, 6.2, 0, Math.PI * 1.5);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

/**
 * Draw the Top 2-Row Codex Glyph Register (y = 26 .. 226).
 * Includes subtle red rubrication frame under the Title Card slot so entry (+0.0s) looks purposeful!
 */
function drawTopGlyphRegister(ctx) {
  ctx.save();

  ctx.fillStyle = 'rgba(246, 238, 214, 0.34)';
  ctx.fillRect(16, 26, CREASE_2_X - 20, TOP_DIV_Y - 26);

  // Delicate red rubrication guide cartouche sitting cleanly behind where the Era Title Card fades in!
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(28, 34, 300, 98);
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.24)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(34, 40, 288, 86);

  // Subtle decorative horizontal red ruling lines inside Title Card bay for +0.0s entry polish
  ctx.beginPath();
  ctx.moveTo(48, 82);
  ctx.lineTo(308, 82);
  ctx.moveTo(48, 105);
  ctx.lineTo(256, 105);
  ctx.stroke();

  // Fine red codex grid rulings dividing the glyph rows & columns
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.44)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(22, 140);
  ctx.lineTo(CREASE_1_X - 8, 140);
  ctx.moveTo(CREASE_1_X + 10, 127);
  ctx.lineTo(CREASE_2_X - 8, 127);
  ctx.stroke();

  // Left Leaf — Row 2 (4 glyphs tucked cleanly below the Era Title Card)
  const leftRow2 = ['serpent', 'wheelGlyph', 'pelicanGlyph', 'kin'];
  for (let i = 0; i < leftRow2.length; i++) {
    drawMayaGlyphBlock(ctx, leftRow2[i], 30 + i * 76, 147, 68, 68);
  }

  // Center Leaf — 2 full neat rows x 5 columns of carved rounded-square Maya glyph blocks
  const centerRow1 = ['kin', 'serpent', 'pelicanGlyph', 'ik', 'ahau'];
  const centerRow2 = ['imix', 'lamat', 'wheelGlyph', 'kan', 'muluk'];
  const gx0 = 357;
  for (let col = 0; col < 5; col++) {
    const gx = gx0 + col * 78;
    if (col > 0) {
      ctx.strokeStyle = 'rgba(168, 48, 34, 0.30)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gx - 4, 30);
      ctx.lineTo(gx - 4, TOP_DIV_Y - 4);
      ctx.stroke();
    }
    drawMayaGlyphBlock(ctx, centerRow1[col], gx, 35, 70, 82);
    drawMayaGlyphBlock(ctx, centerRow2[col], gx, 134, 70, 82);
  }

  ctx.restore();
}

/**
 * Draw authentic Maya Celestial Sky-Band directly beneath the horizontal red register divider.
 */
function drawCelestialSkyBand(ctx) {
  const x0 = 19;
  const x1 = CREASE_2_X - 6;
  const y0 = TOP_DIV_Y + 9;
  const h = 30;
  const cellW = 62;

  ctx.save();
  ctx.fillStyle = PAL.ivory;
  ctx.fillRect(x0, y0, x1 - x0, h);

  const cellColors = [PAL.mayaBlue, PAL.ochre, PAL.red, PAL.jade];
  let idx = 0;
  for (let x = x0; x < x1 - 4; x += cellW) {
    const cw = Math.min(cellW, x1 - x);
    const col = cellColors[idx % cellColors.length];
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.86;
    ctx.fillRect(x + 2, y0 + 2, cw - 4, h - 4);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y0, cw, h);

    const cx = x + cw * 0.5;
    const cy = y0 + h * 0.5;
    if (cw > 36) {
      ctx.strokeStyle = PAL.ivory;
      ctx.fillStyle = PAL.ivory;
      ctx.lineWidth = 1.9;
      if (idx % 4 === 0) {
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy - 7);
        ctx.lineTo(cx + 12, cy + 7);
        ctx.moveTo(cx + 12, cy - 7);
        ctx.lineTo(cx - 12, cy + 7);
        ctx.stroke();
      } else if (idx % 4 === 1) {
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (idx % 4 === 2) {
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy - 5);
        ctx.lineTo(cx - 10, cy + 5);
        ctx.moveTo(cx + 10, cy - 5);
        ctx.lineTo(cx + 10, cy + 5);
        ctx.moveTo(cx - 10, cy);
        ctx.lineTo(cx + 10, cy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(cx - 7, cy, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 7, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    idx++;
  }

  // Hanging codex cloud-volute pendants along left & center sky-band (kept clear of Scribe plumes on right!)
  ctx.strokeStyle = 'rgba(46, 123, 138, 0.48)';
  ctx.fillStyle = 'rgba(139, 184, 190, 0.24)';
  ctx.lineWidth = 1.6;
  for (const x of [96, 218, 458]) {
    ctx.beginPath();
    ctx.moveTo(x - 32, y0 + h + 1);
    ctx.quadraticCurveTo(x - 16, y0 + h + 16, x, y0 + h + 8);
    ctx.quadraticCurveTo(x + 16, y0 + h + 16, x + 32, y0 + h + 1);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw Ceremonial Maya Solar Wheel / Kinich Ahau Sun Medallion in upper-left sky (x = 128, y = 374)
 * plus Postclassic Stepped Temple Pyramid with Kukulkan Serpent Balustrades, Stylized Maize Flora,
 * and Right-Side Stepped Archive Dais with Carved Feathered-Serpent Relief Panel.
 */
function drawMayaArchitectureAndFlora(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // --- 0. Ceremonial Codex Solar Emblem (Kinich Ahau) in Upper-Left Sky (x = 128, y = 378) ---
  ctx.save();
  ctx.translate(128, 378);
  // 8 alternating ochre & terracotta ray triangles
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(216, 156, 54, 0.45)' : 'rgba(168, 48, 34, 0.36)';
    ctx.strokeStyle = 'rgba(58, 48, 38, 0.56)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, -32);
    ctx.lineTo(0, -49);
    ctx.lineTo(8, -32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Outer Maya Blue calendar ring
  ctx.fillStyle = 'rgba(46, 123, 138, 0.34)';
  ctx.strokeStyle = 'rgba(58, 48, 38, 0.65)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Inner warm ochre solar disc with 4 K'in petals
  ctx.fillStyle = 'rgba(235, 181, 78, 0.56)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.65)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2 + Math.PI / 4);
    ctx.beginPath();
    ctx.ellipse(0, -11, 4.2, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(168, 48, 34, 0.62)';
  ctx.beginPath();
  ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // --- 1. Background Postclassic Maya Stepped Pyramid (Chichen / Puuc Codex Elevation) ---
  const pyrCX = 326;
  const baseY = ROAD_Y;
  const tiers = [
    { w: 326, y0: 660, y1: baseY, fill: '#dfd0a6' },
    { w: 268, y0: 575, y1: 660, fill: '#e4d5ad' },
    { w: 212, y0: 495, y1: 575, fill: '#e8d9b2' },
    { w: 160, y0: 424, y1: 495, fill: '#ecdeb8' },
  ];

  for (const t of tiers) {
    const x0 = pyrCX - t.w * 0.5;
    const h = t.y1 - t.y0;
    ctx.fillStyle = t.fill;
    ctx.strokeStyle = 'rgba(42, 34, 26, 0.72)';
    ctx.lineWidth = 2.1;
    ctx.fillRect(x0, t.y0, t.w, h);
    ctx.strokeRect(x0, t.y0, t.w, h);

    // Subtle coursed limestone masonry block joints
    ctx.strokeStyle = 'rgba(58, 48, 38, 0.18)';
    ctx.lineWidth = 1.0;
    const midY = t.y0 + h * 0.56;
    ctx.beginPath();
    ctx.moveTo(x0 + 2, midY);
    ctx.lineTo(x0 + t.w - 2, midY);
    ctx.stroke();

    // Classic Maya recessed ochre cornice molding strip along top of each tier
    ctx.fillStyle = 'rgba(216, 156, 54, 0.36)';
    ctx.strokeStyle = 'rgba(42, 34, 26, 0.68)';
    ctx.lineWidth = 1.8;
    ctx.fillRect(x0 - 4, t.y0, t.w + 8, 11);
    ctx.strokeRect(x0 - 4, t.y0, t.w + 8, 11);

    // Recessed Puuc decorative panels on terrace flanks with Maya Blue corner accent
    const panelW = (t.w - 90) * 0.5;
    if (panelW > 20) {
      ctx.fillStyle = 'rgba(46, 123, 138, 0.12)';
      ctx.strokeStyle = 'rgba(46, 123, 138, 0.42)';
      ctx.lineWidth = 1.4;
      ctx.fillRect(x0 + 10, t.y0 + 20, panelW - 14, h - 30);
      ctx.strokeRect(x0 + 10, t.y0 + 20, panelW - 14, h - 30);
      ctx.fillRect(x0 + t.w - panelW + 4, t.y0 + 20, panelW - 14, h - 30);
      ctx.strokeRect(x0 + t.w - panelW + 4, t.y0 + 20, panelW - 14, h - 30);
    }
  }

  // Grand central temple staircase with twin sloped balustrades (alfardas)
  ctx.fillStyle = '#e7d8b2';
  ctx.strokeStyle = 'rgba(42, 34, 26, 0.76)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(pyrCX - 46, baseY);
  ctx.lineTo(pyrCX - 28, 424);
  ctx.lineTo(pyrCX + 28, 424);
  ctx.lineTo(pyrCX + 46, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal stair steps
  ctx.strokeStyle = 'rgba(58, 48, 38, 0.46)';
  ctx.lineWidth = 1.4;
  for (let sy = 438; sy < baseY; sy += 15) {
    const frac = (sy - 424) / (baseY - 424);
    const halfW = lerp(26, 44, frac);
    ctx.beginPath();
    ctx.moveTo(pyrCX - halfW, sy);
    ctx.lineTo(pyrCX + halfW, sy);
    ctx.stroke();
  }

  // Cinnabar Balustrade rails & Carved Kukulkan Feathered-Serpent Base Heads!
  ctx.fillStyle = 'rgba(168, 48, 34, 0.46)';
  ctx.strokeStyle = 'rgba(42, 34, 26, 0.76)';
  ctx.lineWidth = 1.9;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(pyrCX + dir * 28, 424);
    ctx.lineTo(pyrCX + dir * 37, 424);
    ctx.lineTo(pyrCX + dir * 58, baseY);
    ctx.lineTo(pyrCX + dir * 46, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sculpted Kukulkan serpent-head stone block flanking the stair foot
    const shX = pyrCX + dir * 60;
    ctx.fillStyle = 'rgba(73, 128, 90, 0.48)';
    ctx.beginPath();
    ctx.roundRect(shX - 11, baseY - 24, 22, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.ochreBright;
    ctx.beginPath();
    ctx.arc(shX + dir * 2, baseY - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Upper Sanctuary Temple atop pyramid (y = 336 .. 424)
  ctx.fillStyle = '#efe2c0';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.3;
  ctx.fillRect(pyrCX - 58, 346, 116, 78);
  ctx.strokeRect(pyrCX - 58, 346, 116, 78);

  // Maya Blue upper temple frieze & crisp stepped-fret carvings
  ctx.fillStyle = 'rgba(46, 123, 138, 0.72)';
  ctx.fillRect(pyrCX - 65, 336, 130, 26);
  ctx.strokeRect(pyrCX - 65, 336, 130, 26);

  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 1.8;
  for (let fx = pyrCX - 54; fx <= pyrCX + 44; fx += 24) {
    ctx.strokeRect(fx, 342, 12, 14);
  }

  // Stepped Temple Roof Comb (cresteria) in cinnabar, jade & ochre
  ctx.fillStyle = 'rgba(168, 48, 34, 0.72)';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(pyrCX - 42, 336);
  ctx.lineTo(pyrCX - 42, 314);
  ctx.lineTo(pyrCX - 22, 314);
  ctx.lineTo(pyrCX - 22, 296);
  ctx.lineTo(pyrCX + 22, 296);
  ctx.lineTo(pyrCX + 22, 314);
  ctx.lineTo(pyrCX + 42, 314);
  ctx.lineTo(pyrCX + 42, 336);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ochreBright;
  ctx.beginPath();
  ctx.arc(pyrCX, 316, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.jade;
  ctx.beginPath();
  ctx.arc(pyrCX, 316, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Recessed temple doorway with dark interior & carved cinnabar sapodilla lintel
  ctx.fillStyle = 'rgba(42, 32, 24, 0.70)';
  ctx.fillRect(pyrCX - 20, 370, 40, 54);
  ctx.strokeStyle = PAL.ink;
  ctx.strokeRect(pyrCX - 20, 370, 40, 54);
  ctx.fillStyle = PAL.red;
  ctx.fillRect(pyrCX - 27, 362, 54, 9);
  ctx.strokeRect(pyrCX - 27, 362, 54, 9);

  // --- 2. Stylized Dresden Codex Sacred Maize & Cacao Botanical Scrolls ---
  const drawCodexMaizePlant = (bx, by, scale = 1, flip = 1) => {
    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(flip * scale, scale);

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -95, 6, -190);
    ctx.stroke();
    ctx.strokeStyle = PAL.jade;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const leaves = [
      { sy: -48, dx: -50, dy: -22, ctrlY: -36 },
      { sy: -82, dx: 52, dy: -24, ctrlY: -44 },
      { sy: -124, dx: -54, dy: -32, ctrlY: -50 },
      { sy: -156, dx: 44, dy: -26, ctrlY: -42 },
    ];
    for (const lf of leaves) {
      ctx.fillStyle = PAL.jade;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(0, lf.sy);
      ctx.quadraticCurveTo(lf.dx * 0.55, lf.sy + lf.ctrlY, lf.dx, lf.sy + lf.dy);
      ctx.quadraticCurveTo(lf.dx * 0.48, lf.sy + lf.ctrlY + 18, 0, lf.sy + 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const cobs = [
      { cx: -14, cy: -102, rot: -0.45 },
      { cx: 16, cy: -142, rot: 0.42 },
    ];
    for (const c of cobs) {
      ctx.save();
      ctx.translate(c.cx, c.cy);
      ctx.rotate(c.rot);
      ctx.fillStyle = PAL.ochreBright;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.1;
      for (let ky = -10; ky <= 10; ky += 5) {
        ctx.beginPath();
        ctx.moveTo(-6, ky);
        ctx.lineTo(6, ky);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.fillStyle = PAL.red;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.9;
    for (const ang of [-0.5, 0, 0.5]) {
      ctx.save();
      ctx.translate(6, -190);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -13, 4.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  drawCodexMaizePlant(48, ROAD_Y, 1.12, 1);
  drawCodexMaizePlant(518, ROAD_Y, 0.88, -1);

  // --- 3. Right-Side Stepped Maya Scribe Archive Dais & Carved Feathered-Serpent Relief Base ---
  ctx.fillStyle = '#e2d2a8';
  ctx.strokeStyle = PAL.inkSoft;
  ctx.lineWidth = 2.3;
  ctx.fillRect(584, DAIS_Y + 24, 170, ROAD_Y - (DAIS_Y + 24));
  ctx.strokeRect(584, DAIS_Y + 24, 170, ROAD_Y - (DAIS_Y + 24));

  // Stepped masonry plinth at bottom of dais
  ctx.fillStyle = '#d4bf90';
  ctx.fillRect(576, ROAD_Y - 20, 178, 20);
  ctx.strokeRect(576, ROAD_Y - 20, 178, 20);

  // Recessed Maya Blue Feathered-Serpent & Calendar-Scroll Bas-Relief Tablet (museum richness, soft background contrast!)
  const tabX = 602;
  const tabY = DAIS_Y + 42;
  const tabW = 134;
  const tabH = 212;
  ctx.fillStyle = 'rgba(46, 123, 138, 0.25)';
  ctx.strokeStyle = 'rgba(28, 83, 96, 0.65)';
  ctx.lineWidth = 2.0;
  ctx.fillRect(tabX, tabY, tabW, tabH);
  ctx.strokeRect(tabX, tabY, tabW, tabH);

  // Inner carved border & stepped corner brackets
  ctx.strokeStyle = 'rgba(58, 48, 38, 0.44)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(tabX + 8, tabY + 8, tabW - 16, tabH - 16);

  // Stylized undulating Feathered-Serpent S-band relief down the tablet center
  const tCX = tabX + tabW * 0.5;
  ctx.strokeStyle = 'rgba(73, 128, 90, 0.52)';
  ctx.lineWidth = 9.0;
  ctx.beginPath();
  ctx.moveTo(tCX, tabY + 26);
  ctx.bezierCurveTo(tCX + 38, tabY + 58, tCX - 38, tabY + 106, tCX + 22, tabY + 146);
  ctx.quadraticCurveTo(tCX + 36, tabY + 168, tCX, tabY + 186);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(58, 48, 38, 0.48)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tCX, tabY + 26);
  ctx.bezierCurveTo(tCX + 38, tabY + 58, tCX - 38, tabY + 106, tCX + 22, tabY + 146);
  ctx.quadraticCurveTo(tCX + 36, tabY + 168, tCX, tabY + 186);
  ctx.stroke();

  // Carved ochre solar medallion & step-scroll nodes on relief tablet
  const medY = tabY + 106;
  ctx.fillStyle = 'rgba(216, 156, 54, 0.42)';
  ctx.strokeStyle = 'rgba(58, 48, 38, 0.56)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(tCX, medY, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(tCX + Math.cos(a) * 11, medY + Math.sin(a) * 11);
    ctx.lineTo(tCX + Math.cos(a) * 26, medY + Math.sin(a) * 26);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(168, 48, 34, 0.42)';
  ctx.beginPath();
  ctx.arc(tCX, medY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Twin carved corner scrolls at top & bottom of relief panel
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.46)';
  ctx.lineWidth = 1.7;
  for (const sy of [tabY + 34, tabY + tabH - 34]) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(tCX + dir * 32, sy, 8, 0, Math.PI * 1.45);
      ctx.stroke();
    }
  }

  // Ornate Maya Red & Turquoise Stepped Dais Cornice Top (y = DAIS_Y .. DAIS_Y + 26)
  ctx.fillStyle = PAL.red;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.fillRect(566, DAIS_Y, 190, 14);
  ctx.strokeRect(566, DAIS_Y, 190, 14);

  ctx.fillStyle = PAL.mayaBlue;
  ctx.fillRect(574, DAIS_Y + 14, 182, 13);
  ctx.strokeRect(574, DAIS_Y + 14, 182, 13);

  ctx.fillStyle = PAL.ochreBright;
  for (let dx = 586; dx <= 744; dx += 26) {
    ctx.beginPath();
    ctx.arc(dx, DAIS_Y + 20.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Ceremonial Clay Copal Incense Brazier resting at left foot of dais (x = 556, y = ROAD_Y)
  ctx.save();
  ctx.translate(556, ROAD_Y);
  ctx.fillStyle = PAL.ochre;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-10, -16);
  ctx.lineTo(10, -16);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.moveTo(-20, -34);
  ctx.lineTo(20, -34);
  ctx.lineTo(13, -15);
  ctx.lineTo(-13, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ochreBright;
  ctx.beginPath();
  ctx.moveTo(-11, -34);
  ctx.quadraticCurveTo(0, -49, 11, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw continuous Bottom Road Baseline (ROAD_Y = 790), Polychrome Stepped-Fret
 * (Xicalcoliuhqui) Border (y = 810..878), and Lower Codex Almanac Foot Strip (y = 888..986).
 * Strictly seamless at x = 0 and x = 1000!
 */
function drawBottomSteppedFretRegister(ctx, w, h) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Crisp continuous ink & cinnabar codex ground baseline aligned precisely to ROAD_Y = 790
  ctx.fillStyle = PAL.paperLight;
  ctx.fillRect(0, ROAD_Y - 1, w, 4);

  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, ROAD_Y, w, 3.6);

  ctx.fillStyle = PAL.red;
  ctx.fillRect(0, ROAD_Y + 3.6, w, 16.4);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 810, w, 2.6);

  // 2. Authentic Continuous Maya Stepped-Fret (Xicalcoliuhqui / Greca) Border (y = 812.6 .. 878)
  const bandY = 812.6;
  const bandH = 65.4;
  ctx.fillStyle = PAL.ivory;
  ctx.fillRect(0, bandY, w, bandH);

  const tileW = 100;
  const repeats = Math.ceil(w / tileW);
  for (let i = 0; i < repeats; i++) {
    const x0 = i * tileW;
    const isAlt = i % 2 === 1;
    const primary = isAlt ? PAL.red : PAL.mayaBlue;
    const secondary = isAlt ? PAL.ochre : PAL.jade;

    ctx.fillStyle = primary;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x0, bandY + bandH);
    ctx.lineTo(x0, bandY + 44);
    ctx.lineTo(x0 + 14, bandY + 44);
    ctx.lineTo(x0 + 14, bandY + 26);
    ctx.lineTo(x0 + 28, bandY + 26);
    ctx.lineTo(x0 + 28, bandY + 10);
    ctx.lineTo(x0 + 50, bandY + 10);
    ctx.lineTo(x0 + 50, bandY + bandH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.ochreBright;
    ctx.fillRect(x0 + 34, bandY + 32, 10, 24);
    ctx.strokeRect(x0 + 34, bandY + 32, 10, 24);

    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(x0 + 50, bandY);
    ctx.lineTo(x0 + 100, bandY);
    ctx.lineTo(x0 + 100, bandY + 46);
    ctx.lineTo(x0 + 70, bandY + 46);
    ctx.lineTo(x0 + 70, bandY + 26);
    ctx.lineTo(x0 + 84, bandY + 26);
    ctx.lineTo(x0 + 84, bandY + 34);
    ctx.lineTo(x0 + 78, bandY + 34);
    ctx.lineTo(x0 + 78, bandY + 38);
    ctx.lineTo(x0 + 91, bandY + 38);
    ctx.lineTo(x0 + 91, bandY + 12);
    ctx.lineTo(x0 + 58, bandY + 12);
    ctx.lineTo(x0 + 58, bandY + 56);
    ctx.lineTo(x0 + 100, bandY + 56);
    ctx.lineTo(x0 + 100, bandY + bandH);
    ctx.lineTo(x0 + 50, bandY + bandH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Heavy lower cinnabar divider rail below stepped fret (y = 878 .. 890)
  drawRedCodexBar(ctx, 0, 878, w, 12, 709, { strokeSides: 'horiz' });

  // 3. Lower Codex Marginalia & Almanac Medallion Strip (y = 890 .. 984)
  ctx.fillStyle = 'rgba(215, 195, 153, 0.42)';
  ctx.fillRect(0, 890, w, 94);

  const footGlyphs = ['imix', 'ik', 'kan', 'kawak', 'kin', 'wheelGlyph', 'ahau', 'lamat', 'muluk', 'serpent'];
  for (let i = 0; i < 10; i++) {
    const fx = 16 + i * 98;
    drawMayaGlyphBlock(ctx, footGlyphs[i], fx, 902, 58, 68);

    const mx = fx + 78;
    ctx.fillStyle = i % 2 === 0 ? PAL.red : PAL.ink;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(mx - 12, 944, 24, 9, 4.5);
    ctx.fill();
    ctx.stroke();

    const dots = (i % 4) + 1;
    const dotSpan = (dots - 1) * 7.5;
    for (let d = 0; d < dots; d++) {
      ctx.beginPath();
      ctx.arc(mx - dotSpan * 0.5 + d * 7.5, 932, 2.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawRedCodexBar(ctx, 0, 984, w, 11, 712, { strokeSides: 'horiz' });

  ctx.restore();
}

/**
 * Draw authentic Dresden Codex stylized Maya Zero Shell (0) glyph.
 */
function drawMayaZeroShell(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Elongated almond/olive shell outer body
  ctx.fillStyle = PAL.red;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-48, 2);
  ctx.bezierCurveTo(-42, -24, 42, -24, 48, 2);
  ctx.bezierCurveTo(38, 22, -38, 22, -48, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner cream shell-lip cavity
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-36, 4);
  ctx.bezierCurveTo(-28, -12, 28, -12, 36, 4);
  ctx.bezierCurveTo(26, 15, -26, 15, -36, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Three iconic incised shell petal lobes
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  for (const lx of [-17, 0, 17]) {
    ctx.beginPath();
    ctx.moveTo(lx, -10);
    ctx.quadraticCurveTo(lx + 1, 1, lx, 11);
    ctx.stroke();
  }

  // Central Maya Blue ceremonial bead & flanking ochre dots
  ctx.fillStyle = PAL.mayaBlue;
  ctx.beginPath();
  ctx.arc(0, -14, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ochreBright;
  ctx.beginPath();
  ctx.arc(-26, -10, 3.3, 0, Math.PI * 2);
  ctx.arc(26, -10, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Clean inset "= 0" readout at bottom-right of shell cell
  ctx.fillStyle = PAL.mayaBlueDark;
  ctx.font = '700 13.5px "Menlo", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('= 0', 78, 32);

  ctx.restore();
}

/**
 * Draw the static architectural structure of the Right-Hand Vertical Calendar Count Column
 * (x = 768 .. 984, y = 26 .. 790) into the baked codex layer.
 */
function drawCalendarColumnStatic(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const inX = COL_X0 + 10;
  const inW = COL_X1 - COL_X0 - 20; // 196 px

  // Warm parchment-toned Amate stucco backing inside column (integrated naturally with the folio!)
  ctx.fillStyle = 'rgba(238, 226, 195, 0.72)';
  ctx.fillRect(inX, 26, inW, ROAD_Y - 26);

  // --- Section 1: Header Cartouche ("踏板历 · PEDAL CYCLES", y = 27 .. 107) ---
  ctx.fillStyle = PAL.red;
  ctx.fillRect(inX, 27, inW, 80);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(inX, 27, inW, 80);

  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.roundRect(inX + 8, 34, inW - 16, 66, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  for (const bx of [inX + 18, inX + inW - 18]) {
    ctx.beginPath();
    ctx.arc(bx, 45, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAL.ink;
  ctx.font = '700 26px "Songti SC", "STSong", serif';
  ctx.fillText('踏板历', COL_CX, 57);

  ctx.fillStyle = PAL.red;
  ctx.font = '700 13.5px "Menlo", "Georgia", sans-serif';
  ctx.fillText('PEDAL CYCLES', COL_CX, 85);

  drawRedCodexBar(ctx, inX, 108, inW, 7, 723, { strokeSides: 'horiz' });

  // --- Section 2: 20s Positional Tier (Shell = 0, y = 115 .. 204) ---
  ctx.fillStyle = 'rgba(46, 123, 138, 0.14)';
  ctx.fillRect(inX, 115, inW, 89);

  ctx.fillStyle = PAL.mayaBlueDark;
  ctx.font = '700 12px "Menlo", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('×20', inX + 8, 121);

  drawMayaZeroShell(ctx, COL_CX, 161, 1.05);

  drawRedCodexBar(ctx, inX, 204, inW, 7, 724, { strokeSides: 'horiz' });

  // --- Section 3: Active 1s Positional Tier (y = 211 .. 430) ---
  // Warm aged lime-stucco recessed panel with faint authentic horizontal rubrication guide hairlines
  ctx.fillStyle = 'rgba(244, 234, 206, 0.76)';
  ctx.fillRect(inX, 211, inW, 219);

  ctx.strokeStyle = 'rgba(168, 48, 34, 0.14)';
  ctx.lineWidth = 1.0;
  for (const gy of [258, 304, 350]) {
    ctx.beginPath();
    ctx.moveTo(inX + 12, gy);
    ctx.lineTo(inX + inW - 12, gy);
    ctx.stroke();
  }

  ctx.fillStyle = PAL.red;
  ctx.font = '700 12px "Menlo", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('×1', inX + 8, 218);

  // Legend key footer strip inside 1s box (y = 396 .. 426)
  ctx.strokeStyle = 'rgba(168, 48, 34, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(inX + 8, 396);
  ctx.lineTo(inX + inW - 8, 396);
  ctx.stroke();

  ctx.fillStyle = PAL.red;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(inX + 16, 412, 4.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.inkSoft;
  ctx.font = '700 12.5px "Menlo", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('=1', inX + 24, 413);

  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.roundRect(inX + 54, 408.5, 21, 7, 3.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.inkSoft;
  ctx.fillText('=5', inX + 79, 413);

  drawRedCodexBar(ctx, inX, 430, inW, 7, 725, { strokeSides: 'horiz' });

  // --- Section 4: Pedal-Phase Solar Dial Bay (y = 437 .. 526) ---
  ctx.fillStyle = 'rgba(216, 156, 54, 0.14)';
  ctx.fillRect(inX, 437, inW, 89);

  drawRedCodexBar(ctx, inX, 526, inW, 7, 726, { strokeSides: 'horiz' });

  // --- Section 5: Lower Almanac Prophecy Day-Sign Column (y = 533 .. 790) ---
  ctx.fillStyle = 'rgba(46, 123, 138, 0.10)';
  ctx.fillRect(inX, 533, inW, ROAD_Y - 533);

  const lowerSigns = ['wheelGlyph', 'pelicanGlyph', 'serpent'];
  for (let i = 0; i < 3; i++) {
    const gy = 547 + i * 79;
    ctx.fillStyle = PAL.red;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(inX + 14, gy + 44, 44, 11, 5.5);
    ctx.fill();
    ctx.stroke();
    for (let d = 0; d < i + 1; d++) {
      ctx.beginPath();
      ctx.arc(inX + 22 + d * 14, gy + 30, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    drawMayaGlyphBlock(ctx, lowerSigns[i], inX + 76, gy, 106, 68);
  }

  // Continuous clean heavy cinnabar vertical framing rails on left & right of column
  drawRedCodexBar(ctx, COL_X0, 26, 9, ROAD_Y - 26, 721, { strokeSides: 'vert' });
  drawRedCodexBar(ctx, COL_X1 - 9, 26, 9, ROAD_Y - 26, 722, { strokeSides: 'vert' });

  ctx.restore();
}

/**
 * Compute layout geometry for the live Maya Base-20 dot-and-bar counter so both the counter
 * and the Scribe Priest's reed brush target the exact active dot/bar height!
 */
function computeCounterState(localT) {
  const safeT = Math.max(0, localT);
  const completedRevs = Math.floor(safeT + 1e-4);
  const count = completedRevs + 7; // 7 -> 8 -> 9 -> 10 (2 bars!) -> 11 -> 12 -> 13
  const frac = safeT - Math.floor(safeT + 1e-4);

  const bars = Math.floor(count / 5);
  const dots = count % 5;

  const barH = 28;
  const barGap = 15;
  const dotR = 14.5;
  const dotRowGap = 24;

  // Vertically center the active stack around y = 308 inside [228 .. 388]
  const barsTotalH = bars > 0 ? bars * barH + (bars - 1) * barGap : 0;
  const stackH = barsTotalH + (dots > 0 ? dotRowGap + dotR * 2 : 0);
  const centerY = 308;
  const bottomY = centerY + stackH * 0.5;
  const baseBarY = bottomY - barH * 0.5;
  const topBarY = baseBarY - (bars - 1) * (barH + barGap);
  const dotY = bars > 0 ? topBarY - barH * 0.5 - dotRowGap - dotR * 0.35 : centerY;

  // Exact Y coordinate of the most recently painted numeral stroke (for scribe brush targeting!)
  const activeMarkY = dots > 0 ? dotY : topBarY;

  return {
    count,
    frac,
    bars,
    dots,
    barH,
    barGap,
    dotR,
    baseBarY,
    dotY,
    activeMarkY,
  };
}

/**
 * Draw LIVE Maya Base-20 Dot-and-Bar Pedal Counter + Rotating Solar Pedal-Phase Dial!
 */
function drawLiveMayaCounter(ctx, localT, pedalAngle) {
  const state = computeCounterState(localT);
  const { count, frac, bars, dots, barH, barGap, dotR, baseBarY, dotY, activeMarkY } = state;

  // Sharp red-ink stamp pop right when a new pedal cycle completes (first 0.44 s of each cycle!)
  const stampT = clamp(frac / 0.44, 0, 1);
  const stampPulse = Math.pow(1 - stampT, 2.0);
  const stampPopScale = 1 + (easeOutBack(clamp(frac / 0.24, 0, 1), 2.1) - 1) * 0.28 + stampPulse * 0.14;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft warm vermilion-ink stamp aura centered right on the freshly painted numeral stroke!
  if (stampPulse > 0.02) {
    const aura = ctx.createRadialGradient(COL_CX, activeMarkY, 8, COL_CX, activeMarkY, 92);
    aura.addColorStop(0, `rgba(199, 59, 41, ${(0.28 * stampPulse).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(199, 59, 41, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(COL_X0 + 10, 212, 196, 184);
  }

  const barW = 142;

  // Draw Maya Horizontal Bars (5 each)
  for (let b = 0; b < bars; b++) {
    const by = baseBarY - b * (barH + barGap);
    const isNewestBar = dots === 0 && b === bars - 1;
    const sc = isNewestBar ? stampPopScale : 1.0;

    ctx.save();
    ctx.translate(COL_CX, by);
    ctx.scale(sc, sc);

    if (isNewestBar && stampPulse > 0.03) {
      ctx.strokeStyle = `rgba(199, 59, 41, ${(0.72 * stampPulse).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(
        -barW * 0.5 - 6 - (1 - stampPulse) * 8,
        -barH * 0.5 - 6 - (1 - stampPulse) * 6,
        barW + 12 + (1 - stampPulse) * 16,
        barH + 12 + (1 - stampPulse) * 12,
        16
      );
      ctx.stroke();
    }

    ctx.fillStyle = isNewestBar && stampPulse > 0.2 ? PAL.redBright : PAL.red;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.roundRect(-barW * 0.5, -barH * 0.5, barW, barH, barH * 0.46);
    ctx.fill();
    ctx.stroke();

    // Inner incised Maya bar end-ornaments & central ceremonial jewel
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-barW * 0.5 + 17, -barH * 0.5 + 3);
    ctx.lineTo(-barW * 0.5 + 17, barH * 0.5 - 3);
    ctx.moveTo(barW * 0.5 - 17, -barH * 0.5 + 3);
    ctx.lineTo(barW * 0.5 - 17, barH * 0.5 - 3);
    ctx.stroke();

    ctx.fillStyle = PAL.ivory;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Draw Maya Dots (1 each) neatly centered in a horizontal row above the top bar
  if (dots > 0) {
    const dotSpacing = 38;
    const startX = COL_CX - ((dots - 1) * dotSpacing) * 0.5;

    for (let d = 0; d < dots; d++) {
      const dx = startX + d * dotSpacing;
      const isNewestDot = d === dots - 1;
      const sc = isNewestDot ? stampPopScale : 1.0;

      ctx.save();
      ctx.translate(dx, dotY);
      ctx.scale(sc, sc);

      if (isNewestDot && stampPulse > 0.03) {
        ctx.strokeStyle = `rgba(199, 59, 41, ${(0.76 * stampPulse).toFixed(3)})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(0, 0, dotR + 5 + (1 - stampPulse) * 11, 0, Math.PI * 2);
        ctx.stroke();

        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          const r0 = dotR + 6;
          const r1 = dotR + 13 + (1 - stampPulse) * 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.stroke();
        }
      }

      ctx.fillStyle = isNewestDot && stampPulse > 0.2 ? PAL.redBright : PAL.red;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PAL.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  // Crisp live numeric readout at bottom-right of 1s box ("= 10") pulsing subtly on each stamp!
  const inX = COL_X0 + 10;
  const inW = COL_X1 - COL_X0 - 20;
  ctx.save();
  ctx.translate(inX + inW - 10, 413);
  const badgeScale = 1 + stampPulse * 0.14;
  ctx.scale(badgeScale, badgeScale);
  ctx.fillStyle = stampPulse > 0.25 ? PAL.redBright : PAL.ink;
  ctx.font = '700 18.5px "Menlo", "Georgia", serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(`= ${count}`, 0, 0);
  ctx.restore();

  // --- Live Rotating Maya Solar Pedal-Phase Dial (centered at COL_CX, 481) ---
  const dialCX = COL_CX;
  const dialCY = 481;
  const dialR = 30;

  ctx.save();
  ctx.translate(dialCX, dialCY);

  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, dialR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  for (let q = 0; q < 4; q++) {
    const a = -Math.PI * 0.5 + (q * Math.PI) / 2;
    const isTop = q === 0;
    ctx.fillStyle = isTop
      ? stampPulse > 0.25
        ? PAL.redBright
        : PAL.red
      : PAL.mayaBlue;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (dialR - 5), Math.sin(a) * (dialR - 5), isTop ? 4.4 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const handAng = pedalAngle - Math.PI * 0.5;
  ctx.save();
  ctx.rotate(handAng);
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(0, -(dialR - 9));
  ctx.stroke();

  ctx.fillStyle = PAL.ochreBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -(dialR - 5));
  ctx.lineTo(-5, -(dialR - 14));
  ctx.lineTo(5, -(dialR - 14));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = PAL.jade;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.inkSoft;
  ctx.font = '700 12px "PingFang SC", "Menlo", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('1 圈', -dialR - 10, 0);

  ctx.fillStyle = stampPulse > 0.25 ? PAL.redBright : PAL.red;
  ctx.textAlign = 'left';
  ctx.fillText('+1 ●', dialR + 10, 0);

  ctx.restore();
  ctx.restore();
}

/**
 * Draw the Seated Maya Scribe Priest (Aj Tz'ib) atop his jaguar-pelt cushion on the archive dais
 * (x = 674, y = DAIS_Y), wearing a sweeping emerald Quetzal-feather headdress & jade earspool,
 * dipping his feathered reed brush into a conch-shell inkpot and aiming directly at each newly
 * stamped Maya dot or bar in the Calendar Count column!
 */
function drawSeatedScribePriest(ctx, x, y, localT, globalT) {
  const state = computeCounterState(localT);
  const { frac, activeMarkY } = state;

  // Expressive cyclical scribe motion synced 1:1 to every 1.0s pedal revolution
  let reachBlend = 0; // 1 = painting active mark in column, 0 = dipping in conch inkpot
  if (frac < 0.22) {
    reachBlend = 1 - smoothstep(0.14, 0.22, frac) * 0.2;
  } else if (frac < 0.52) {
    reachBlend = lerp(0.8, 0.0, easeInOutCubic((frac - 0.22) / 0.3));
  } else if (frac < 0.88) {
    reachBlend = lerp(0.0, 0.78, easeInOutCubic((frac - 0.52) / 0.36));
  } else {
    reachBlend = lerp(0.78, 1.0, smoothstep(0.88, 1.0, frac));
  }

  const headTilt = lerp(0.15, -0.05, reachBlend) + Math.sin(globalT * 3.14) * 0.02;
  const plumeWave = Math.sin(globalT * 2.8) * 3.2;

  // Target Y in scribe-local coordinates for painting the exact active dot/bar height!
  const paintLocalY = clamp(activeMarkY - y + 18, -142, -96);

  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // --- 1. Spotted Jaguar-Pelt Scribe Cushion resting on Dais (y = 0) ---
  ctx.fillStyle = PAL.ochre;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-64, -18, 128, 18, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  for (const [rx, ry] of [
    [-44, -9],
    [-22, -7],
    [0, -10],
    [22, -7],
    [44, -9],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- 2. Crossed Legs & Ceremonial White/Vermilion Cotton Loincloth (Ex) ---
  ctx.fillStyle = PAL.skin;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-22, -23, 30, 12, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(10, -21, 32, 11.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-30, -48);
  ctx.lineTo(20, -48);
  ctx.lineTo(26, -18);
  ctx.lineTo(-34, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  ctx.fillRect(-10, -46, 20, 28);
  ctx.strokeRect(-10, -46, 20, 28);
  ctx.fillStyle = PAL.red;
  ctx.fillRect(-6, -40, 12, 16);
  ctx.strokeRect(-6, -40, 12, 16);

  // --- 3. Back (Left) Arm holding Cut-Conch-Shell Vermilion Inkpot ---
  ctx.fillStyle = PAL.skinShade;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(4, -84);
  ctx.quadraticCurveTo(22, -62, 42, -56);
  ctx.lineTo(42, -45);
  ctx.quadraticCurveTo(16, -48, -2, -72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cut Conch-Shell Red-Ink Palette
  ctx.save();
  ctx.translate(49, -53);
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.bezierCurveTo(-12, -13, 14, -14, 18, -2);
  ctx.bezierCurveTo(14, 10, -10, 11, -14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(16, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.redBright;
  ctx.beginPath();
  ctx.ellipse(0, -2, 9.5, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // --- 4. Upright Torso & Ceremonial Jade Beaded Pectoral Collar ---
  ctx.fillStyle = PAL.skin;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-26, -48);
  ctx.quadraticCurveTo(-28, -82, -14, -100);
  ctx.lineTo(14, -98);
  ctx.quadraticCurveTo(20, -76, 16, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  ctx.beginPath();
  ctx.moveTo(-24, -96);
  ctx.quadraticCurveTo(0, -76, 22, -94);
  ctx.lineTo(16, -104);
  ctx.quadraticCurveTo(0, -92, -16, -104);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.jadeBright;
  for (let bx = -16; bx <= 16; bx += 8) {
    ctx.beginPath();
    ctx.arc(bx, -90 + Math.abs(bx) * -0.22, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // --- 5. Head, Profile Face, Jade Earspool & Sweeping Emerald Quetzal-Feather Headdress ---
  // Sculpted gracefully so the highest quetzal plume clears the Celestial Sky-Band with generous air-gap!
  ctx.save();
  ctx.translate(0, -106);
  ctx.rotate(headTilt);

  const plumes = [
    { len: 124, arch: -44, endY: -24, col: PAL.jadeDark, w: 9.0 },
    { len: 138, arch: -58, endY: -38, col: PAL.jade, w: 10.0 },
    { len: 132, arch: -72, endY: -54, col: PAL.jadeBright, w: 9.2 },
    { len: 112, arch: -82, endY: -69, col: PAL.jade, w: 8.2 },
    { len: 86, arch: -82, endY: -80, col: PAL.jadeBright, w: 7.2 },
  ];
  for (let i = 0; i < plumes.length; i++) {
    const p = plumes[i];
    const wave = plumeWave * (0.6 + i * 0.14);
    ctx.fillStyle = p.col;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(-p.len * 0.46, p.arch - p.w + wave * 0.5, -p.len, p.endY + wave);
    ctx.quadraticCurveTo(-p.len * 0.43, p.arch + p.w + wave * 0.5, -6, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.ochreBright;
    ctx.beginPath();
    ctx.arc(-p.len + 7, p.endY + wave, 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Carved Jade & Gold Serpent-Snout Priest Headdress Diadem
  ctx.fillStyle = PAL.mayaBlue;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-24, -18);
  ctx.bezierCurveTo(-28, -42, 4, -50, 26, -34);
  ctx.lineTo(30, -24);
  ctx.lineTo(14, -22);
  ctx.lineTo(-18, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.red;
  ctx.fillRect(-14, -34, 24, 9);
  ctx.strokeRect(-14, -34, 24, 9);
  ctx.fillStyle = PAL.ochreBright;
  ctx.beginPath();
  ctx.arc(16, -30, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Classic Maya noble profile head
  ctx.fillStyle = PAL.skin;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-15, -16);
  ctx.lineTo(10, -24);
  ctx.lineTo(24, -10);
  ctx.lineTo(17, -4);
  ctx.lineTo(19, 1);
  ctx.lineTo(15, 5);
  ctx.quadraticCurveTo(0, 12, -13, 4);
  ctx.quadraticCurveTo(-20, -6, -15, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Focused Maya almond eye
  ctx.fillStyle = PAL.ivory;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(8, -13, 5.2, 2.9, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(10, -13, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Iconic Jade Earspool
  ctx.fillStyle = PAL.jadeBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-8, -5, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.arc(-8, -5, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // --- 6. Front (Right) Arm & Feathered Reed Brush actively painting the Calendar Count Column! ---
  const shoulder = { x: -4, y: -86 };
  const handTarget = {
    x: lerp(34, 67, reachBlend),
    y: lerp(-72, paintLocalY, reachBlend),
  };
  const elbow = {
    x: lerp(7, 29, reachBlend),
    y: lerp(-58, (shoulder.y + paintLocalY) * 0.5 + 16, reachBlend),
  };

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 14.5;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(handTarget.x, handTarget.y);
  ctx.stroke();

  ctx.strokeStyle = PAL.skin;
  ctx.lineWidth = 9.5;
  ctx.stroke();

  // Jade wrist cuff bracelet
  ctx.fillStyle = PAL.jadeBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.9;
  ctx.save();
  ctx.translate(lerp(elbow.x, handTarget.x, 0.78), lerp(elbow.y, handTarget.y, 0.78));
  ctx.rotate(Math.atan2(handTarget.y - elbow.y, handTarget.x - elbow.x));
  ctx.fillRect(-4, -6.5, 8, 13);
  ctx.strokeRect(-4, -6.5, 8, 13);
  ctx.restore();

  // Maya Split-Reed Stylus / Brush (dips cleanly into conch inkwell or aims straight at active mark!)
  const brushAngle = lerp(0.88, -0.34, reachBlend);
  ctx.save();
  ctx.translate(handTarget.x, handTarget.y);
  ctx.rotate(brushAngle);

  ctx.fillStyle = PAL.ochreBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-24, -2.5, 62, 5, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.jade;
  ctx.beginPath();
  ctx.ellipse(-28, 0, 9, 3.6, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fresh vermilion-soaked bristle tip!
  ctx.fillStyle = PAL.redBright;
  ctx.beginPath();
  ctx.moveTo(37, -3.5);
  ctx.quadraticCurveTo(50, 0, 37, 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Hand fingers clasping the reed brush
  ctx.fillStyle = PAL.skin;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(handTarget.x, handTarget.y, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a Kneeling Maya Astronomer Priest on the left side of the road (x = 116, y = ROAD_Y)
 * peering through authentic crossed Maya sight-sticks tracking the pelican's pedal crank!
 */
function drawKneelingAstronomer(ctx, x, y, pelicanLocalX, globalT) {
  const targetX = clamp(pelicanLocalX, 155, 880);
  const dx = targetX - (x + 20);
  const dy = ROAD_Y - 56 - (y - 96);
  const aimAngle = clamp(Math.atan2(dy, dx), -0.35, 0.35);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.92, 0.92);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = PAL.skinShade;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-32, -4);
  ctx.lineTo(14, -4);
  ctx.lineTo(18, -32);
  ctx.lineTo(-16, -42);
  ctx.lineTo(-34, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-18, -50);
  ctx.lineTo(18, -50);
  ctx.lineTo(22, -16);
  ctx.lineTo(-14, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  ctx.fillRect(-4, -48, 12, 32);
  ctx.strokeRect(-4, -48, 12, 32);

  ctx.fillStyle = PAL.skin;
  ctx.beginPath();
  ctx.moveTo(-16, -48);
  ctx.quadraticCurveTo(-18, -78, -6, -98);
  ctx.lineTo(18, -94);
  ctx.quadraticCurveTo(22, -72, 16, -48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.ellipse(6, -92, 16, 6, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.translate(8, -104);
  ctx.rotate(aimAngle * 0.45);

  ctx.fillStyle = PAL.jade;
  ctx.beginPath();
  ctx.moveTo(-12, -18);
  ctx.quadraticCurveTo(-36, -34, -52, -22 + Math.sin(globalT * 2.5) * 2);
  ctx.quadraticCurveTo(-32, -18, -10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.ellipse(-2, -16, 17, 10, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.red;
  ctx.fillRect(-14, -18, 25, 5);
  ctx.strokeRect(-14, -18, 25, 5);

  ctx.fillStyle = PAL.skin;
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(8, -18);
  ctx.lineTo(20, -6);
  ctx.lineTo(14, 0);
  ctx.lineTo(13, 8);
  ctx.quadraticCurveTo(-2, 12, -12, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(8, -8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.mayaBlue;
  ctx.beginPath();
  ctx.arc(-6, -1, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(6, -84);
  ctx.lineTo(28, -76);
  ctx.lineTo(46, -86 + aimAngle * 14);
  ctx.stroke();
  ctx.strokeStyle = PAL.skin;
  ctx.lineWidth = 7.5;
  ctx.stroke();

  ctx.save();
  ctx.translate(48, -86 + aimAngle * 14);
  ctx.rotate(aimAngle);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(-4, -22);
  ctx.lineTo(8, 22);
  ctx.moveTo(8, -22);
  ctx.lineTo(-4, 22);
  ctx.stroke();
  ctx.strokeStyle = PAL.ochreBright;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = PAL.red;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(2, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw animated copal incense smoke scrolls rising gently from the clay brazier beside the dais.
 */
function drawCopalSmokeScrolls(ctx, bx, by, globalT) {
  ctx.save();
  ctx.strokeStyle = 'rgba(46, 123, 138, 0.48)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const phase = (globalT * 0.55 + i * 0.5) % 1;
    const sy = by - 48 - phase * 70;
    const sx = bx + Math.sin(phase * Math.PI * 2 + i) * 9;
    const alpha = Math.sin(phase * Math.PI) * 0.58;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(sx, sy, 6 + phase * 5, 0.2, Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Era-Native Maya Screenfold Codex Pelican & Solar-Calendar Bicycle!
 */
function drawMayaPelicanBike(ctx, pose, x, y, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawCodexTube = (x1, y1, x2, y2, width, fillCol) => {
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = width + 4.4;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = fillCol;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  const drawMayaCalendarWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(wheelAngle);

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.ochreBright;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3.6, 0, Math.PI * 2);
    ctx.stroke();

    const teeth = 16;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      const innerR = isMajor ? r - 11.5 : r - 8.5;
      ctx.fillStyle = isMajor ? PAL.red : PAL.mayaBlue;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(r - 4.8, -2.8);
      ctx.lineTo(innerR, -1.6);
      ctx.lineTo(innerR, 1.6);
      ctx.lineTo(r - 4.8, 2.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, r - 11.5, 0, Math.PI * 2);
    ctx.stroke();

    const spokes = 8;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 12), Math.sin(a) * (r - 12));
      ctx.stroke();

      ctx.strokeStyle = i % 2 === 0 ? PAL.ochreBright : PAL.mayaBlueLight;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.fillStyle = PAL.jade;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.red;
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  const drawMayaLeg = (leg, isFar) => {
    const col = isFar ? PAL.skinShade : PAL.ochre;
    drawCodexTube(leg.root.x, leg.root.y, leg.mid.x, leg.mid.y, 4.4, col);
    drawCodexTube(leg.mid.x, leg.mid.y, leg.end.x, leg.end.y, 4.0, col);

    ctx.fillStyle = PAL.jade;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(leg.end.x - 1, leg.end.y - 4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFar ? PAL.skinShade : PAL.red;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 6, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 13, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 8, leg.end.y + 6);
    ctx.lineTo(leg.end.x - 7, leg.end.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  ctx.fillStyle = 'rgba(28, 24, 20, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5 - jumpY / scale, 84, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1. Far leg & far crank
  drawMayaLeg(pelican.legFar, true);
  drawCodexTube(bike.bb.x, bike.bb.y, bike.pedalFar.x, bike.pedalFar.y, 3.0, PAL.ochreDark);

  // 2. Far wing behind body
  ctx.save();
  ctx.fillStyle = PAL.mayaBlueDark;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x - 8, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x - 2,
    pelican.wingFar.mid.y + 10,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.lineTo(pelican.wingFar.end.x + 2, pelican.wingFar.end.y - 6);
  ctx.quadraticCurveTo(
    pelican.wingFar.root.x + 6,
    pelican.wingFar.root.y - 8,
    pelican.wingFar.root.x - 8,
    pelican.wingFar.root.y
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 3. Solar-Calendar Toothed Wheels
  drawMayaCalendarWheel(bike.rearWheel);
  drawMayaCalendarWheel(bike.frontWheel);

  // 4. Chain & Ceremonial K'in Solar Chainring
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 5.5);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 5.5);
  ctx.stroke();

  ctx.fillStyle = PAL.ochreBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 12.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Ornate Maya Blue & Cinnabar-Red Bicycle Frame
  drawCodexTube(bike.rearWheel.x, bike.rearWheel.y, bike.bb.x, bike.bb.y, 4.2, PAL.mayaBlue);
  drawCodexTube(bike.bb.x, bike.bb.y, bike.seatCluster.x, bike.seatCluster.y, 4.8, PAL.mayaBlue);
  drawCodexTube(bike.seatCluster.x, bike.seatCluster.y, bike.rearWheel.x, bike.rearWheel.y, 4.0, PAL.red);
  drawCodexTube(bike.seatCluster.x, bike.seatCluster.y, bike.headTop.x, bike.headTop.y, 5.2, PAL.mayaBlue);
  drawCodexTube(bike.headTop.x, bike.headTop.y, bike.headBottom.x, bike.headBottom.y, 5.2, PAL.red);
  drawCodexTube(bike.headBottom.x, bike.headBottom.y, bike.bb.x, bike.bb.y, 5.2, PAL.mayaBlue);
  drawCodexTube(bike.headTop.x, bike.headTop.y, bike.frontWheel.x, bike.frontWheel.y, 4.6, PAL.red);

  // Subtle decorative ochre codex diamond studs along top tube & down tube
  const midTop = {
    x: (bike.seatCluster.x + bike.headTop.x) * 0.5,
    y: (bike.seatCluster.y + bike.headTop.y) * 0.5,
  };
  const midDown = {
    x: (bike.headBottom.x + bike.bb.x) * 0.5,
    y: (bike.headBottom.y + bike.bb.y) * 0.5,
  };
  for (const pt of [midTop, midDown]) {
    ctx.fillStyle = PAL.ochreBright;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (const pt of [bike.seatCluster, bike.headTop, bike.headBottom]) {
    ctx.fillStyle = PAL.ochreBright;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  drawCodexTube(bike.seatCluster.x, bike.seatCluster.y, bike.saddle.x + 2, bike.saddle.y, 3.2, PAL.ochre);
  drawCodexTube(bike.headTop.x, bike.headTop.y, bike.stemTop.x, bike.stemTop.y, 3.4, PAL.ochre);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 7.4;
  ctx.beginPath();
  ctx.moveTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();
  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  // Jaguar-spotted ochre Maya saddle
  ctx.fillStyle = PAL.ochreBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 16, 5.8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.arc(bike.saddle.x + dx, bike.saddle.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jade & Gold ceremonial bicycle bell
  ctx.fillStyle = PAL.jadeBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. Maya Codex Pelican
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.9;

  // Polychrome Tail Feathers
  const tailFeathers = [
    { dy: -7, dx: -2, col: PAL.jade },
    { dy: 0, dx: 2, col: PAL.red },
    { dy: 7, dx: 0, col: PAL.ochreBright },
  ];
  for (const tf of tailFeathers) {
    ctx.fillStyle = tf.col;
    ctx.beginPath();
    ctx.moveTo(pelican.tailBase.x + 8, pelican.tailBase.y - 4 + tf.dy * 0.6);
    ctx.quadraticCurveTo(
      pelican.tailTip.x - 6,
      pelican.tailTip.y + tf.dy,
      pelican.tailTip.x + tf.dx,
      pelican.tailTip.y + tf.dy + 6
    );
    ctx.lineTo(pelican.tailBase.x + 5, pelican.tailBase.y + 6 + tf.dy * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Plump Pelican Torso
  ctx.fillStyle = PAL.ivory;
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
  ctx.stroke();

  ctx.strokeStyle = 'rgba(28, 24, 20, 0.34)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(pelican.chest.x - 4 + i * 5, pelican.chest.y + 4 + i * 5, 6.5, 0.2, Math.PI * 0.85);
    ctx.stroke();
  }

  // Graceful S-Curved Neck
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.9;
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 5);
  ctx.bezierCurveTo(
    pelican.neckMid.x - 13,
    pelican.neckMid.y + 6,
    pelican.head.x - 14,
    pelican.head.y + 12,
    pelican.head.x - 9,
    pelican.head.y + 2
  );
  ctx.lineTo(pelican.head.x + 9, pelican.head.y + 3);
  ctx.bezierCurveTo(
    pelican.head.x + 3,
    pelican.head.y + 18,
    pelican.neckMid.x + 6,
    pelican.neckMid.y + 8,
    pelican.neckBase.x + 9,
    pelican.neckBase.y + 5
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ceremonial Maya Blue & Jade Beaded Neck Collar
  ctx.fillStyle = PAL.mayaBlue;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 10, pelican.neckBase.y + 2);
  ctx.quadraticCurveTo(pelican.neckBase.x + 2, pelican.neckBase.y + 17, pelican.neckBase.x + 13, pelican.neckBase.y + 2);
  ctx.lineTo(pelican.neckBase.x + 9, pelican.neckBase.y - 4);
  ctx.quadraticCurveTo(pelican.neckBase.x + 1, pelican.neckBase.y + 7, pelican.neckBase.x - 8, pelican.neckBase.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ochreBright;
  for (const dx of [-5, 1, 7]) {
    ctx.beginPath();
    ctx.arc(pelican.neckBase.x + dx, pelican.neckBase.y + 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Signature Pelican Gular Pouch
  ctx.fillStyle = '#f2bc4c';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.8;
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
  ctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.red;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 8, pelican.beakLowBase.y + 3);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x + 2,
    pelican.pouchCtrl1.y - 6,
    pelican.pouchCtrl2.x - 4,
    pelican.pouchCtrl2.y - 6,
    pelican.beakLowTip.x - 10,
    pelican.beakLowTip.y + 2
  );
  ctx.stroke();

  // Upper Hooked Pelican Bill
  ctx.fillStyle = PAL.ochre;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.quadraticCurveTo(
    (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
    pelican.beakTopBase.y - 2,
    pelican.beakTip.x,
    pelican.beakTip.y
  );
  ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
  ctx.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
  ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTip.x - 9, pelican.beakTip.y - 1);
  ctx.lineTo(pelican.beakTip.x, pelican.beakTip.y);
  ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
  ctx.lineTo(pelican.beakTip.x - 7, pelican.beakTip.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Miniature Quetzal-Feather Crest
  const crestWave = Math.sin(globalT * 5.2) * 2.2;
  const head = pelican.head;
  const qPlumes = [
    { cx: -22, cy: -22, ex: -44, ey: -16 + crestWave, col: PAL.jadeDark },
    { cx: -24, cy: -31, ex: -48, ey: -28 + crestWave * 1.2, col: PAL.jadeBright },
    { cx: -16, cy: -34, ex: -34, ey: -36 + crestWave * 0.9, col: PAL.jade },
  ];
  for (const qp of qPlumes) {
    ctx.fillStyle = qp.col;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(head.x - 4, head.y - 10);
    ctx.quadraticCurveTo(head.x + qp.cx, head.y + qp.cy - 4, head.x + qp.ex, head.y + qp.ey);
    ctx.quadraticCurveTo(head.x + qp.cx + 3, head.y + qp.cy + 5, head.x - 2, head.y - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.ochreBright;
    ctx.beginPath();
    ctx.arc(head.x + qp.ex + 2, head.y + qp.ey, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pelican Head Crown
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(head.x, head.y, 14.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Small cinnabar brow band
  ctx.fillStyle = PAL.red;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(head.x - 13, head.y - 6);
  ctx.quadraticCurveTo(head.x - 1, head.y - 16, head.x + 11, head.y - 10);
  ctx.lineTo(head.x + 9, head.y - 5);
  ctx.quadraticCurveTo(head.x - 1, head.y - 11, head.x - 12, head.y - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive Maya Codex Almond Eye
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(ex - 6.2, ey);
  ctx.quadraticCurveTo(ex, ey - 5.0, ex + 6.2, ey);
  ctx.quadraticCurveTo(ex, ey + 4.4, ex - 6.2, ey);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(ex + 1.0, ey - 0.2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + 1.9, ey - 1.0, 0.85, 0, Math.PI * 2);
  ctx.fill();

  // Miniature Jade Earspool & Pendant Bead worn cleanly on the pelican's cheek
  ctx.fillStyle = PAL.jadeBright;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(head.x - 6.4, head.y + 3.0, 4.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.mayaBlue;
  ctx.beginPath();
  ctx.arc(head.x - 6.4, head.y + 3.0, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.ochreBright;
  ctx.beginPath();
  ctx.arc(head.x - 6.4, head.y + 9.2, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Near Wing with Maya Blue shoulder patch & jade codex primary feathers
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 17, pelican.wingNear.root.y + 5);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 14,
    pelican.wingNear.mid.y + 16,
    pelican.wingNear.end.x + 2,
    pelican.wingNear.end.y + 3
  );
  ctx.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 5);
  ctx.quadraticCurveTo(
    pelican.wingNear.root.x + 6,
    pelican.wingNear.root.y - 11,
    pelican.wingNear.root.x - 17,
    pelican.wingNear.root.y + 5
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.mayaBlue;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(pelican.wingNear.root.x - 5, pelican.wingNear.root.y + 1, 9.5, 5.8, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.jade;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 7);
  ctx.lineTo(pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 9);
  ctx.moveTo(pelican.wingNear.root.x - 2, pelican.wingNear.root.y + 4);
  ctx.lineTo(pelican.wingNear.mid.x + 3, pelican.wingNear.mid.y + 6);
  ctx.stroke();

  ctx.restore();

  // 7. Near leg + Golden Crank & Turquoise Codex Pedal on top
  drawMayaLeg(pelican.legNear, false);
  drawCodexTube(bike.bb.x, bike.bb.y, bike.pedalNear.x, bike.pedalNear.y, 3.4, PAL.ochreBright);

  ctx.fillStyle = PAL.mayaBlue;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.fillRect(bike.pedalNear.x - 7, bike.pedalNear.y - 2.8, 14, 5.6);
  ctx.strokeRect(bike.pedalNear.x - 7, bike.pedalNear.y - 2.8, 14, 5.6);

  ctx.restore();
}

/**
 * Draw Crisp Codex Red-Framed Era Title Card in Top-Left Quiet Bay (x = 26..330, y = 32..134).
 */
function drawMayaTitleCard(ctx, meta, localT) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const x = 26;
  const y = 32;
  const cardW = 304;
  const cardH = 102;
  const slideX = (1 - fadeIn) * -14;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.translate(x + slideX, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.fillStyle = 'rgba(42, 24, 10, 0.22)';
  ctx.fillRect(3, 4, cardW, cardH);

  ctx.fillStyle = PAL.red;
  ctx.fillRect(0, 0, cardW, cardH);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(0, 0, cardW, cardH);

  ctx.fillStyle = 'rgba(246, 238, 217, 0.96)';
  ctx.fillRect(7, 7, cardW - 14, cardH - 14);
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(7, 7, cardW - 14, cardH - 14);

  const segH = (cardH - 18) / 3;
  const segCols = [PAL.mayaBlue, PAL.ochre, PAL.jade];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = segCols[i];
    ctx.fillRect(9, 9 + i * segH, 8, segH);
  }
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.strokeRect(9, 9, 8, cardH - 18);

  ctx.fillStyle = PAL.red;
  ctx.beginPath();
  ctx.roundRect(24, 15, 34, 30, 6);
  ctx.fill();
  ctx.stroke();

  const numBadge = String(meta.index).padStart(2, '0');
  ctx.fillStyle = PAL.ivory;
  ctx.font = '700 17px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(numBadge, 41, 30.5);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = PAL.ink;
  ctx.font = '700 30px "Songti SC", "STSong", serif';
  ctx.fillText(meta.cn, 66, 13);

  ctx.fillStyle = PAL.mayaBlueDark;
  ctx.font = 'italic 600 16.5px "Georgia", serif';
  ctx.fillText(meta.en, 26, 51);

  ctx.fillStyle = PAL.red;
  ctx.font = '700 14.5px "Menlo", "PingFang SC", sans-serif';
  ctx.fillText(meta.era, 26, 73);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked 4K Dresden Codex Amate bark-paper spread
    const codexPage = bakeLayer('s07_maya_codex_page_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      drawAmateBarkPaper(bctx, w, h);

      // Subtle analog mineral wash patina via p5.brush (clean multiply blend, zero white halos!)
      if (isBrushReady()) {
        const brushLayer = bakeBrush(
          's07_maya_p5brush_v2',
          1207,
          renderScale,
          (brush) => {
            brush.noStroke();
            brush.fill('#c7ab72', 38);
            brush.circle(210, 360, 300);
            brush.fill('#b8975d', 34);
            brush.circle(640, 440, 320);
            brush.fill('#a8844c', 30);
            brush.circle(860, 680, 270);
            brush.noFill();
          },
          { clearColor: PAL.paper }
        );
        if (brushLayer) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.34;
          bctx.drawImage(brushLayer, 0, 0, w, h);
          bctx.restore();
        }
      }

      drawMayaArchitectureAndFlora(bctx);
      drawTopGlyphRegister(bctx);
      drawCelestialSkyBand(bctx);

      // Right-Hand Vertical Red-Framed Calendar Count Column
      drawCalendarColumnStatic(bctx);

      // Cleanly joined heavy cinnabar-red outer & divider rails (no stray overlapping strokes!)
      drawRedCodexBar(bctx, 0, 14, w, 12, 701, { strokeSides: 'horiz' });
      drawRedCodexBar(bctx, 10, 26, 9, ROAD_Y - 26, 702, { strokeSides: 'vert' });
      drawRedCodexBar(bctx, 19, TOP_DIV_Y, COL_X0 - 19, 9, 703, { strokeSides: 'horiz' });

      // Continuous ROAD_Y = 790 baseline + Polychrome Stepped-Fret Border + Lower Codex Foot Strip
      drawBottomSteppedFretRegister(bctx, w, h);

      // Screenfold Accordion Vertical Crease Shadows & Leaf-Edge Patina
      drawScreenfoldCreases(bctx, w, h, 1.0);

      // Warm museum manuscript vignette
      const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, 310, w * 0.5, h * 0.5, 740);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(46, 28, 12, 0.24)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, w, h);
    });

    ctx.drawImage(codexPage, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Continuous Pelican + Bicycle pose (1 pedal revolution = 2 beats = 1.0 s)
    const pose = computePelicanPose(globalT, {
      scale: 1.2,
      headNod: -0.35 * beat.beatPulse,
    });

    // 3. LIVE Maya Base-20 Dot-and-Bar Pedal Counter + Rotating Solar Dial in Right Column
    drawLiveMayaCounter(ctx, localT, pose.pedalAngle);

    // 4. Subtle animated copal incense scrolls & Background Kneeling Maya Astronomer Priest
    drawCopalSmokeScrolls(ctx, 556, ROAD_Y, globalT);
    drawKneelingAstronomer(ctx, 116, ROAD_Y, pelicanLocalX, globalT);

    // 5. Seated Maya Scribe Priest atop his Archive Dais dipping & painting each live dot/bar
    drawSeatedScribePriest(ctx, 674, DAIS_Y, localT, globalT);

    // 6. Era-Native Maya Codex Pelican + Solar-Calendar Bicycle riding seamlessly along ROAD_Y
    drawMayaPelicanBike(ctx, pose, pelicanLocalX, ROAD_Y, globalT);

    // 7. Subtle baked Amate bark-paper & accordion-fold integration veil so painted figures fuse into the folio
    const foldVeil = bakeLayer('s07_maya_fold_veil_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (vctx, w, h) => {
      const rng = createRng('maya_codex_veil_1200_v2');
      drawScreenfoldCreases(vctx, w, h, 0.34);

      for (let i = 0; i < 540; i++) {
        const px = rng.range(0, w);
        const py = rng.range(24, ROAD_Y + 6);
        const sz = rng.range(0.7, 2.0);
        vctx.fillStyle = rng.chance(0.55)
          ? 'rgba(235, 220, 184, 0.22)'
          : 'rgba(84, 58, 28, 0.13)';
        vctx.fillRect(px, py, sz, sz);
      }
    });
    ctx.drawImage(foldVeil, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 8. Crisp Codex Red-Framed Era Title Card in Top-Left Bay
    drawMayaTitleCard(ctx, META, localT);
  },
};
