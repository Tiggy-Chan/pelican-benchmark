/**
 * Scene 12: 梵高《星月夜》 · The Starry Night (1889, Post-Impressionist Impasto Oil)
 * Time span: 71.0 – 77.0 s (3 bars @ 120 BPM)
 *
 * Authentic Saint-Rémy-de-Provence oil-on-linen aesthetic:
 * - Coarse woven linen canvas + p5.brush `oil_impasto` twilight underpainting
 * - Monumental swirling sky vortices, sweeping wind-current ribbons, 7 concentric-halo
 *   stars, and bold blazing upper-right crescent moon — ALL rotating in exact 1:1
 *   mechanical lockstep with `pose.wheelAngle` as the pelican cranks the night sky!
 * - Sculpted undulating Alpilles mountains, layered Provençal village with varied pitched
 *   roofs, warm flickering windows & needle church steeple, writhing flame-like dark
 *   cypress on the left, and organic impasto cobbled road connected cleanly to ROAD_Y = 790.
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, lerp, smoothstep } from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  drawEraTitleCard,
  fbm2D,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[11];

const PALETTE = {
  midnight: '#0b1838',
  cobaltDeep: '#13264d',
  prussian: '#1f457d',
  ultramarine: '#29579a',
  cerulean: '#5c92c7',
  skyPale: '#90bfe3',
  iceBlue: '#c8e3f6',
  turquoise: '#2c6f78',
  viridian: '#1e5052',
  lemon: '#f4dc5d',
  lemonPale: '#fbf3b2',
  cadmium: '#f0b12e',
  chromeOrange: '#e0741c',
  burntOrange: '#b84b14',
  cypressBlack: '#0a140f',
  cypressDeep: '#16241d',
  cypressOlive: '#27402e',
  cypressWarm: '#44321e',
  cypressBark: '#5c3c22',
  cream: '#f7f0d2',
  warmWhite: '#fffbe8',
  ochre: '#c99238',
  umber: '#2c1e15',
};

const VORTEX_MAIN = { x: 462, y: 304, size: 492, dir: 1 };
const VORTEX_SUB = { x: 704, y: 368, size: 344, dir: -1 };
const MOON_POS = { x: 874, y: 152, size: 266 };

// Constellation echoing the 1889 canvas with generous breathing room around title plaque & vortices
const STARS = [
  { x: 292, y: 446, r: 64, variant: 'a', phase: 0.2, rate: 1.0, coreR: 13.5, warm: 0.25 }, // Blazing Venus right of cypress
  { x: 486, y: 84, r: 46, variant: 'b', phase: 1.3, rate: 1.0, coreR: 9.0, warm: 0.35 },
  { x: 656, y: 122, r: 54, variant: 'a', phase: 2.5, rate: 1.0, coreR: 11.0, warm: 0.55 },
  { x: 350, y: 184, r: 40, variant: 'b', phase: 3.7, rate: -1.0, coreR: 8.0, warm: 0.15 },
  { x: 892, y: 320, r: 46, variant: 'a', phase: 4.4, rate: 1.0, coreR: 9.2, warm: 0.65 },
  { x: 816, y: 472, r: 40, variant: 'b', phase: 5.2, rate: -1.0, coreR: 8.2, warm: 0.42 },
  { x: 56, y: 242, r: 38, variant: 'b', phase: 0.9, rate: 1.0, coreR: 7.8, warm: 0.28 },
];

// Organic staggered Provençal village windows (warm flickering lights + arched church nave windows)
const VILLAGE_WINDOWS = [
  { x: 274, y: 726, w: 8, h: 10, phase: 0.4, warm: '#f0b12e' },
  { x: 330, y: 710, w: 9, h: 12, phase: 1.7, warm: '#f4dc5d' },
  { x: 348, y: 711, w: 8, h: 11, phase: 2.2, warm: '#e89624' },
  { x: 392, y: 734, w: 9, h: 10, phase: 0.9, warm: '#f4dc5d' },
  { x: 454, y: 718, w: 10, h: 12, phase: 3.1, warm: '#f0b12e' },
  { x: 498, y: 736, w: 8, h: 10, phase: 1.4, warm: '#e89624' },
  { x: 534, y: 722, w: 9, h: 11, phase: 4.3, warm: '#f4dc5d' },
  { x: 583, y: 678, w: 8, h: 18, phase: 2.0, warm: '#fbf2ad', arched: true }, // Church stained-glass windows
  { x: 601, y: 678, w: 8, h: 18, phase: 2.7, warm: '#f4dc5d', arched: true },
  { x: 654, y: 728, w: 9, h: 11, phase: 5.0, warm: '#f0b12e' },
  { x: 706, y: 712, w: 10, h: 12, phase: 0.5, warm: '#f4dc5d' },
  { x: 725, y: 714, w: 8, h: 10, phase: 3.8, warm: '#e89624' },
  { x: 774, y: 734, w: 9, h: 11, phase: 1.9, warm: '#f4dc5d' },
  { x: 838, y: 716, w: 10, h: 12, phase: 4.6, warm: '#f0b12e' },
  { x: 896, y: 732, w: 9, h: 10, phase: 2.4, warm: '#f4dc5d' },
  { x: 944, y: 718, w: 8, h: 11, phase: 5.4, warm: '#e89624' },
];

/**
 * Paint a single thick 3D-ridged Van Gogh impasto oil brushstroke dab.
 * Features cast paint-ridge shadow, sculpted bristle-grooved paint body,
 * and a crisp top-edge specular oil catchlight.
 */
function impastoDab(
  ctx,
  x,
  y,
  len,
  thick,
  angle,
  color,
  { alpha = 0.94, shadow = 'rgba(6, 12, 28, 0.42)', highlight = 'rgba(255, 252, 232, 0.28)', curve = 0 } = {}
) {
  const halfL = len * 0.5;
  const halfT = thick * 0.5;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;

  const traceBody = (ox, oy, scaleT = 1) => {
    const ht = halfT * scaleT;
    ctx.beginPath();
    ctx.moveTo(-halfL + ox, -ht * 0.72 + oy);
    ctx.quadraticCurveTo(ox, -ht + curve + oy, halfL + ox, -ht * 0.65 + oy);
    ctx.quadraticCurveTo(halfL + ht * 0.45 + ox, curve * 0.25 + oy, halfL + ox, ht * 0.68 + oy);
    ctx.quadraticCurveTo(ox, ht + curve + oy, -halfL + ox, ht * 0.72 + oy);
    ctx.quadraticCurveTo(-halfL - ht * 0.45 + ox, curve * 0.25 + oy, -halfL + ox, -ht * 0.72 + oy);
    ctx.closePath();
  };

  if (shadow) {
    traceBody(0.9, 1.45, 1.02);
    ctx.fillStyle = shadow;
    ctx.fill();
  }

  traceBody(0, 0, 1);
  ctx.fillStyle = color;
  ctx.fill();

  if (highlight && thick >= 3.0) {
    ctx.strokeStyle = highlight;
    ctx.lineWidth = Math.max(0.8, thick * 0.2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-halfL * 0.78, -halfT * 0.42);
    ctx.quadraticCurveTo(0, -halfT * 0.52 + curve * 0.8, halfL * 0.78, -halfT * 0.38);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(10, 18, 38, 0.14)';
    ctx.lineWidth = Math.max(0.6, thick * 0.12);
    ctx.beginPath();
    ctx.moveTo(-halfL * 0.7, halfT * 0.12);
    ctx.quadraticCurveTo(0, halfT * 0.16 + curve * 0.8, halfL * 0.7, halfT * 0.1);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Paint a polyline broken into overlapping directional impasto oil strokes.
 */
function impastoPolyline(ctx, pts, { color, highlight = null, shadow = null, thick = 6, step = 14, seed = 1, alpha = 0.95 } = {}) {
  if (!pts || pts.length < 2) return;
  const rng = createRng(seed);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[i + 1];
    const dist = Math.hypot(bx - ax, by - ay);
    if (dist < 0.5) continue;
    const ang = Math.atan2(by - ay, bx - ax);
    const count = Math.max(1, Math.ceil(dist / step));
    for (let k = 0; k < count; k++) {
      const u = (k + 0.5) / count;
      const px = lerp(ax, bx, u) + rng.range(-0.9, 0.9);
      const py = lerp(ay, by, u) + rng.range(-0.9, 0.9);
      const dabLen = Math.min(dist / count + 6.5, step * 1.42) * rng.range(0.88, 1.15);
      const dabThick = thick * rng.range(0.86, 1.16);
      impastoDab(ctx, px, py, dabLen, dabThick, ang + rng.range(-0.07, 0.07), color, {
        alpha,
        shadow: shadow === false ? null : shadow || 'rgba(7, 15, 36, 0.34)',
        highlight: highlight === false ? null : highlight || 'rgba(255, 250, 224, 0.25)',
        curve: rng.range(-1.1, 1.1),
      });
    }
  }
}

/**
 * Coarse woven Saint-Rémy linen oil-canvas ground texture.
 */
function drawWovenLinenGround(ctx, w, h, seed) {
  const rng = createRng(seed);

  ctx.fillStyle = PALETTE.midnight;
  ctx.fillRect(0, 0, w, h);

  // Rich nocturnal twilight sky gradient with luminous cerulean-turquoise horizon band
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 660);
  skyGrad.addColorStop(0.0, '#0b1a3d');
  skyGrad.addColorStop(0.3, '#153166');
  skyGrad.addColorStop(0.64, '#214d8c');
  skyGrad.addColorStop(0.84, '#4e89be');
  skyGrad.addColorStop(0.94, '#79b2d9');
  skyGrad.addColorStop(1.0, '#162f5c');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Coarse woven linen warp & weft grain
  ctx.save();
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(226, 210, 178, 0.048)' : 'rgba(5, 10, 24, 0.062)';
    ctx.fillRect(x, 0, 1.4, h);
  }
  for (let y = 0; y < h; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(226, 210, 178, 0.044)' : 'rgba(5, 10, 24, 0.056)';
    ctx.fillRect(0, y, w, 1.4);
  }
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng.chance(0.5) ? 'rgba(235, 218, 180, 0.055)' : 'rgba(6, 12, 28, 0.075)';
    ctx.fillRect(rng.range(0, w), rng.range(0, h), rng.range(3, 12), rng.range(1.2, 2.2));
  }
  ctx.restore();
}

/**
 * Smooth horizon-respecting sky flow-field angle at (x, y).
 * Swirls dynamically around the two sky vortices above y = 440, then smoothly flattens
 * into undulating horizontal mountain-hugging waves along the Alpilles horizon!
 */
function skyFlowAngle(x, y) {
  // Natural mountain-hugging horizon wave
  const horizVx = 1.0;
  const horizVy = Math.cos(x * 0.009 + 0.4) * 0.24 - Math.sin(x * 0.017) * 0.1;

  // Fade vortex pull smoothly to zero near the Alpilles mountain ridge (eliminates vertical streaks!)
  const swirlWeight = 1 - smoothstep(405, 535, y);

  let vx = horizVx;
  let vy = horizVy;

  if (swirlWeight > 0.01) {
    const dx1 = x - VORTEX_MAIN.x;
    const dy1 = y - VORTEX_MAIN.y;
    const d1 = Math.hypot(dx1, dy1) + 22;
    const w1 = Math.exp(-(d1 * d1) / (2 * 165 * 165)) * 2.5 * swirlWeight;
    vx += (-dy1 / d1) * w1;
    vy += (dx1 / d1) * w1;

    const dx2 = x - VORTEX_SUB.x;
    const dy2 = y - VORTEX_SUB.y;
    const d2 = Math.hypot(dx2, dy2) + 20;
    const w2 = Math.exp(-(d2 * d2) / (2 * 120 * 120)) * 2.1 * swirlWeight;
    vx += (dy2 / d2) * w2;
    vy += (-dx2 / d2) * w2;
  }

  return Math.atan2(vy, vx);
}

/**
 * Bake the static sky underpainting: coarse woven linen + p5.brush `oil_impasto`
 * + dense directional impasto brushstroke field across the twilight sky.
 */
function getBakedSkyBase(renderScale) {
  return bakeLayer('s12_vangogh_sky_base_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
    drawWovenLinenGround(bctx, w, h, 188901);

    // Real p5.brush `oil_impasto` sweeping sky underpainting (matched clearColor -> zero halo!)
    if (isBrushReady()) {
      const brushSky = bakeBrush(
        's12_vangogh_p5_sky_v3',
        188902,
        renderScale,
        (brush) => {
          const bands = [
            { y: 74, col: '#132a58', wt: 2.2 },
            { y: 152, col: '#1e437a', wt: 2.4 },
            { y: 244, col: '#285a98', wt: 2.5 },
            { y: 344, col: '#235088', wt: 2.4 },
            { y: 446, col: '#3c78ab', wt: 2.4 },
            { y: 522, col: '#6ea7d1', wt: 2.6 },
            { y: 568, col: '#8fc0e2', wt: 2.3 },
          ];
          for (let i = 0; i < bands.length; i++) {
            const b = bands[i];
            brush.set('oil_impasto', b.col, b.wt);
            const pts = [];
            for (let x = -30; x <= 1030; x += 110) {
              const wave = Math.sin(x * 0.0085 + i * 0.85) * 28 + Math.cos(x * 0.017 - i) * 12;
              pts.push([x, b.y + wave, 1.0]);
            }
            brush.spline(pts);
          }

          brush.set('oil_impasto', '#2f6d78', 2.0);
          brush.spline([
            [30, 476, 0.9],
            [310, 444, 1.1],
            [630, 492, 1.0],
            [980, 462, 0.9],
          ]);
        },
        { clearColor: '#13264d' }
      );
      if (brushSky) {
        bctx.save();
        bctx.globalAlpha = 0.7;
        bctx.drawImage(brushSky, 0, 0, w, h);
        bctx.restore();
      }
    }

    // Dense Van Gogh directional short impasto oil dashes across the sky
    const rng = createRng('s12_sky_impasto_field_v3');
    const skyColsHigh = ['#0d1f45', '#142c5e', '#1c3e78', '#255292', '#3569a6'];
    const skyColsMid = ['#163266', '#1f4984', '#2d62a0', '#447bb7', '#296774'];
    const skyColsHorizon = ['#4c86b9', '#6ca4cf', '#8abde2', '#aed4ec', '#3e7e8c'];

    for (let row = 0; row < 44; row++) {
      const baseY = row * 14.6 + rng.range(-3, 3);
      if (baseY > 640) continue;
      for (let col = 0; col < 40; col++) {
        const px = col * 26 + (row % 2) * 13 + rng.range(-5, 5);
        const py = baseY + Math.sin(px * 0.011 + row * 0.25) * 7 + rng.range(-3, 3);
        const ang = skyFlowAngle(px, py) + rng.range(-0.07, 0.07);
        const n = fbm2D(px * 0.006, py * 0.006, 1889, 3);

        let palette = skyColsHigh;
        if (py > 470) palette = skyColsHorizon;
        else if (py > 240) palette = skyColsMid;

        const distMoon = Math.hypot(px - MOON_POS.x, py - MOON_POS.y);
        let colHex = palette[Math.min(palette.length - 1, Math.floor((n * 0.78 + rng.float() * 0.34) * palette.length))];
        if (distMoon < 210 && rng.chance(0.45)) {
          colHex = rng.chance(0.45) ? '#5585ad' : '#7b9999';
        }
        // Iconic glowing pale-cerulean/ice-blue ribbon hugging the Alpilles horizon!
        if (py > 498 && py < 584 && rng.chance(0.58)) {
          colHex = rng.pick(['#7ab2da', '#9bc8e6', '#bce0f4', '#5c9ac5']);
        }

        const len = rng.range(19, 31);
        const thick = rng.range(5.2, 8.6);
        impastoDab(bctx, px, py, len, thick, ang, colHex, {
          alpha: rng.range(0.84, 0.96),
          shadow: 'rgba(6, 14, 34, 0.36)',
          highlight: py > 480 ? 'rgba(248, 252, 255, 0.34)' : 'rgba(176, 214, 248, 0.2)',
          curve: rng.range(-1.5, 1.5),
        });
      }
    }

    // Soft atmospheric moonlight bloom
    const moonBloom = bctx.createRadialGradient(MOON_POS.x, MOON_POS.y, 12, MOON_POS.x, MOON_POS.y, 225);
    moonBloom.addColorStop(0, 'rgba(252, 232, 126, 0.44)');
    moonBloom.addColorStop(0.42, 'rgba(232, 180, 58, 0.16)');
    moonBloom.addColorStop(1, 'rgba(20, 42, 88, 0)');
    bctx.fillStyle = moonBloom;
    bctx.fillRect(MOON_POS.x - 225, MOON_POS.y - 225, 450, 450);
  });
}

/**
 * Bake a monumental Van Gogh swirling impasto spiral vortex sprite with feathered organic
 * edge falloff and rich asymmetrical oil-paint spiral ribbons (turquoise, cerulean, cream,
 * and pale-lemon cosmic wisps) so 1:1 rotation with `pose.wheelAngle` is electric!
 */
function getBakedVortexSprite(key, size, armCount, seed, renderScale, spinSign = 1) {
  return bakeLayer(key, size, size, renderScale, (vctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.46;
    const rng = createRng(seed);

    const coreHaze = vctx.createRadialGradient(cx, cy, 6, cx, cy, maxR * 0.94);
    coreHaze.addColorStop(0, 'rgba(155, 208, 244, 0.34)');
    coreHaze.addColorStop(0.42, 'rgba(54, 118, 178, 0.22)');
    coreHaze.addColorStop(0.75, 'rgba(22, 56, 114, 0.08)');
    coreHaze.addColorStop(1, 'rgba(18, 38, 77, 0)');
    vctx.fillStyle = coreHaze;
    vctx.fillRect(0, 0, w, h);

    // 1. Structural deep cobalt/Prussian/turquoise spiral bed (soft organic edge feather!)
    const baseRings = Math.round(maxR / 10.8);
    for (let ring = 1; ring <= baseRings; ring++) {
      const r = ring * 10.4;
      const edgeFade = 1 - smoothstep(maxR * 0.58, maxR * 0.98, r);
      if (edgeFade <= 0.02) continue;
      const circum = 2 * Math.PI * r;
      const count = Math.max(8, Math.round(circum / 19));
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2 + ring * 0.28 * spinSign;
        const spiralPhase = Math.sin(theta * armCount - r * 0.047 * spinSign);
        const px = cx + Math.cos(theta) * r;
        const py = cy + Math.sin(theta) * r;
        const tangent = theta + (Math.PI * 0.5 - 0.25) * spinSign;

        let col = PALETTE.prussian;
        if (spiralPhase > 0.56) {
          col = rng.pick([PALETTE.skyPale, PALETTE.iceBlue, PALETTE.cerulean]);
        } else if (spiralPhase > 0.1) {
          col = rng.pick([PALETTE.cerulean, PALETTE.ultramarine, PALETTE.turquoise]);
        } else if (spiralPhase < -0.52) {
          col = rng.pick([PALETTE.midnight, PALETTE.cobaltDeep]);
        } else {
          col = rng.pick([PALETTE.cobaltDeep, PALETTE.prussian, PALETTE.ultramarine]);
        }

        const len = rng.range(16, 27) * (0.7 + 0.34 * (r / maxR));
        const thick = rng.range(5.0, 8.4);
        impastoDab(vctx, px, py, len, thick, tangent + rng.range(-0.06, 0.06), col, {
          alpha: edgeFade * rng.range(0.76, 0.94),
          shadow: 'rgba(7, 15, 36, 0.36)',
          highlight: spiralPhase > 0.4 ? 'rgba(255, 253, 240, 0.34)' : 'rgba(165, 212, 248, 0.18)',
          curve: spinSign * rng.range(1.2, 2.5),
        });
      }
    }

    // 2. Asymmetrical bright sweeping Van Gogh spiral arms (cerulean, cream-white & golden star-wisp!)
    for (let arm = 0; arm < armCount; arm++) {
      const armOffset = (arm / armCount) * Math.PI * 2;
      const isGoldenArm = arm === 0;
      const steps = 64;
      for (let s = 3; s < steps; s++) {
        const u = s / steps;
        const r = 9 + u * (maxR * 0.9);
        const theta = armOffset + u * Math.PI * 3.1 * spinSign;
        const edgeFade = (1 - smoothstep(0.66, 0.98, u)) * smoothstep(0.0, 0.1, u);

        for (let lane = -1; lane <= 1; lane++) {
          const rr = r + lane * 8.2 + rng.range(-1.6, 1.6);
          const px = cx + Math.cos(theta) * rr;
          const py = cy + Math.sin(theta) * rr;
          const tangent = theta + (Math.PI * 0.5 - 0.27) * spinSign;

          let col;
          if (lane === 0) {
            col = isGoldenArm
              ? u < 0.62
                ? rng.pick([PALETTE.lemonPale, PALETTE.cream, PALETTE.lemon])
                : rng.pick([PALETTE.iceBlue, PALETTE.cream])
              : rng.pick([PALETTE.iceBlue, PALETTE.cream, PALETTE.skyPale]);
          } else if (lane === -1) {
            col = isGoldenArm
              ? rng.pick([PALETTE.skyPale, PALETTE.cerulean, '#72b0c6'])
              : rng.pick([PALETTE.cerulean, PALETTE.turquoise]);
          } else {
            col = rng.pick([PALETTE.cobaltDeep, PALETTE.midnight]);
          }

          const len = rng.range(16, 28) * (0.68 + 0.42 * u);
          const thick = (lane === 0 ? rng.range(6.2, 9.2) : rng.range(4.6, 7.4)) * (0.78 + 0.28 * (1 - u * 0.3));
          impastoDab(vctx, px, py, len, thick, tangent, col, {
            alpha: edgeFade * (lane === 0 ? 0.95 : 0.84),
            shadow: 'rgba(6, 14, 34, 0.4)',
            highlight: lane === 0 ? 'rgba(255, 255, 240, 0.42)' : 'rgba(170, 215, 248, 0.2)',
            curve: spinSign * 2.1,
          });
        }
      }
    }

    // 3. Swirling luminous core eye
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      const r = 5.5 + (k % 3) * 4.2;
      impastoDab(
        vctx,
        cx + Math.cos(a) * r,
        cy + Math.sin(a) * r,
        12.5,
        5.2,
        a + Math.PI * 0.5 * spinSign,
        k % 2 === 0 ? PALETTE.cream : PALETTE.skyPale,
        { alpha: 0.94, curve: spinSign * 1.8 }
      );
    }
  });
}

/**
 * Bake a concentric-halo impasto star sprite (rotates in lockstep with `pose.wheelAngle`).
 */
function getBakedStarHaloSprite(variant, size, seed, renderScale) {
  return bakeLayer(`s12_vangogh_star_${variant}_v3`, size, size, renderScale, (sctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.45;
    const rng = createRng(seed);

    const glow = sctx.createRadialGradient(cx, cy, 4, cx, cy, maxR);
    glow.addColorStop(0, 'rgba(255, 246, 186, 0.88)');
    glow.addColorStop(0.32, 'rgba(244, 210, 74, 0.48)');
    glow.addColorStop(0.68, 'rgba(136, 184, 224, 0.22)');
    glow.addColorStop(1, 'rgba(30, 66, 128, 0)');
    sctx.fillStyle = glow;
    sctx.fillRect(0, 0, w, h);

    const rings = [
      { r: maxR * 0.86, count: 22, cols: ['#5c92c7', '#8dbbe0', '#d8e4b6'], thick: 5.0, len: 14, alpha: 0.72 },
      { r: maxR * 0.67, count: 18, cols: ['#dce5b2', '#f4dc5d', '#98c4e4'], thick: 5.8, len: 15, alpha: 0.88 },
      { r: maxR * 0.48, count: 14, cols: ['#f4dc5d', '#f0b12e', '#fbf2ad'], thick: 6.4, len: 15, alpha: 0.95 },
      { r: maxR * 0.29, count: 10, cols: ['#fff8cc', '#f4dc5d', '#f7f0d2'], thick: 6.8, len: 13, alpha: 0.98 },
    ];

    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.34;
        const asym = 1 + 0.08 * Math.sin(a * (variant === 'a' ? 3 : 4));
        const px = cx + Math.cos(a) * ring.r * asym;
        const py = cy + Math.sin(a) * ring.r * asym;
        const tangent = a + Math.PI * 0.5 - 0.14;
        const col = ring.cols[(i + ri) % ring.cols.length];
        impastoDab(sctx, px, py, ring.len * rng.range(0.85, 1.18), ring.thick * rng.range(0.86, 1.15), tangent, col, {
          alpha: ring.alpha,
          shadow: 'rgba(16, 36, 78, 0.32)',
          highlight: 'rgba(255, 255, 236, 0.45)',
          curve: 1.4,
        });
      }
    }

    const spokes = variant === 'a' ? 5 : 4;
    for (let k = 0; k < spokes; k++) {
      const a = (k / spokes) * Math.PI * 2 + 0.3;
      const rMid = maxR * 0.56;
      impastoDab(
        sctx,
        cx + Math.cos(a) * rMid,
        cy + Math.sin(a) * rMid,
        maxR * 0.36,
        4.6,
        a,
        k % 2 === 0 ? PALETTE.lemonPale : PALETTE.cadmium,
        { alpha: 0.72, shadow: 'rgba(20, 42, 86, 0.2)', highlight: 'rgba(255, 255, 240, 0.5)' }
      );
    }
  });
}

/**
 * Bake the blazing golden concentric halo sprite for the upper-right Crescent Moon.
 * Cooler pale-lemon inner aura gives high-contrast framing for the bold orange-gold crescent!
 */
function getBakedMoonHaloSprite(size, renderScale) {
  return bakeLayer('s12_vangogh_moon_halo_v3', size, size, renderScale, (mctx, w, h) => {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = w * 0.46;
    const rng = createRng('s12_moon_halo_v3');

    const grad = mctx.createRadialGradient(cx, cy, 14, cx, cy, maxR);
    grad.addColorStop(0, 'rgba(255, 248, 198, 0.86)');
    grad.addColorStop(0.45, 'rgba(244, 214, 92, 0.44)');
    grad.addColorStop(0.78, 'rgba(156, 178, 128, 0.22)');
    grad.addColorStop(1, 'rgba(25, 56, 108, 0)');
    mctx.fillStyle = grad;
    mctx.fillRect(0, 0, w, h);

    // Outer rings in lemon, pale gold & cerulean-chartreuse (keeping the center clear for the bold orange crescent!)
    const rings = [
      { r: maxR * 0.9, count: 32, cols: ['#699ec9', '#b2cb9e', '#e8dc88'], thick: 6.0, len: 18, alpha: 0.78 },
      { r: maxR * 0.75, count: 28, cols: ['#f4dc5d', '#fbf3b2', '#dfd06c'], thick: 6.8, len: 19, alpha: 0.9 },
      { r: maxR * 0.59, count: 22, cols: ['#f0b12e', '#f4dc5d', '#fbf3b2'], thick: 7.2, len: 18, alpha: 0.94 },
      { r: maxR * 0.44, count: 16, cols: ['#fbf3b2', '#f7ec94', '#f4dc5d'], thick: 6.6, len: 15, alpha: 0.9 },
    ];

    for (let ri = 0; ri < rings.length; ri++) {
      const ring = rings[ri];
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + ri * 0.26;
        const asym = 1 + 0.055 * Math.sin(a * 3);
        const px = cx + Math.cos(a) * ring.r * asym;
        const py = cy + Math.sin(a) * ring.r * asym;
        const tangent = a + Math.PI * 0.5 - 0.1;
        const col = ring.cols[(i + ri) % ring.cols.length];
        impastoDab(mctx, px, py, ring.len * rng.range(0.88, 1.15), ring.thick * rng.range(0.88, 1.14), tangent, col, {
          alpha: ring.alpha,
          shadow: 'rgba(84, 52, 16, 0.22)',
          highlight: 'rgba(255, 254, 236, 0.48)',
          curve: 1.8,
        });
      }
    }
  });
}

/**
 * Draw the bold, iconic Van Gogh golden-orange Crescent Moon perched atop its spinning halo.
 * Crisp sickle silhouette cupped against a pale lunar cavity so it reads instantly at any size!
 */
function drawCrescentMoonCore(ctx, cx, cy, beatPulse) {
  ctx.save();
  ctx.translate(cx, cy);

  // Luminous lemon-white inner cavity glow
  const glowR = 44 + beatPulse * 4;
  const g = ctx.createRadialGradient(-4, -4, 4, 0, 0, glowR);
  g.addColorStop(0, 'rgba(255, 253, 224, 0.85)');
  g.addColorStop(0.55, 'rgba(244, 220, 96, 0.34)');
  g.addColorStop(1, 'rgba(244, 220, 96, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Subtle muted twilight-ochre lunar cavity disc (gives dramatic silhouette contrast to the sickle!)
  ctx.fillStyle = 'rgba(136, 128, 72, 0.34)';
  ctx.beginPath();
  ctx.arc(-5, -5, 24, 0, Math.PI * 2);
  ctx.fill();

  // Bold sweeping crescent moon body (authentic Van Gogh tilted C-sickle with tapered horns!)
  const traceCrescent = () => {
    ctx.beginPath();
    ctx.arc(0, 0, 35, -0.78, 2.38, false);
    ctx.arc(-8, -7, 26, 2.15, -0.58, true);
    ctx.closePath();
  };

  // Burnt-orange deep oil shadow edge on outer rim
  ctx.save();
  ctx.translate(1.2, 1.8);
  traceCrescent();
  ctx.fillStyle = 'rgba(148, 56, 10, 0.52)';
  ctx.fill();
  ctx.restore();

  // Main rich chrome-orange & cadmium-gold crescent fill
  traceCrescent();
  const cGrad = ctx.createLinearGradient(-18, -22, 32, 28);
  cGrad.addColorStop(0, '#f4bc2e');
  cGrad.addColorStop(0.55, '#e87d1a');
  cGrad.addColorStop(1, '#c85212');
  ctx.fillStyle = cGrad;
  ctx.fill();

  // Thick sculpted impasto strokes following the curved spine of the crescent!
  const spineAngles = [-0.62, -0.28, 0.06, 0.4, 0.74, 1.08, 1.42, 1.76, 2.1];
  for (let i = 0; i < spineAngles.length; i++) {
    const a = spineAngles[i];
    const midWeight = Math.sin((i / (spineAngles.length - 1)) * Math.PI);
    const rOuter = 27.5 + midWeight * 2.5;
    const rInner = 22.0 + midWeight * 1.5;
    const tang = a + Math.PI * 0.5;

    impastoDab(ctx, Math.cos(a) * rOuter, Math.sin(a) * rOuter, 12.5, 5.2 + midWeight * 2.6, tang, i % 2 === 0 ? PALETTE.chromeOrange : '#d96416', {
      alpha: 0.96,
      shadow: 'rgba(118, 42, 8, 0.35)',
      highlight: 'rgba(255, 240, 172, 0.48)',
      curve: 1.5,
    });
    impastoDab(ctx, Math.cos(a) * rInner, Math.sin(a) * rInner, 10.5, 4.0 + midWeight * 1.8, tang, i % 3 === 0 ? PALETTE.lemonPale : PALETTE.cadmium, {
      alpha: 0.95,
      shadow: null,
      highlight: 'rgba(255, 255, 240, 0.62)',
      curve: 1.2,
    });
  }

  ctx.restore();
}

/**
 * Draw the live flowing Van Gogh wind ribbons sweeping seamlessly into Vortex #1's
 * left wind intake and gliding beneath the double-vortex wave toward the right horizon,
 * advancing continuously in lockstep with `spin = pose.wheelAngle`!
 */
function drawDynamicSkyStreamers(ctx, spin, bar2Glow) {
  // Graceful horizontal S-current entering cleanly between the cypress & Venus into Vortex #1
  const sampleIntakeRibbon = (u, off) => {
    const x = lerp(176, 368, u);
    const y = 342 - Math.sin(u * Math.PI * 0.85) * 34 - u * 26 + off;
    return { x, y };
  };

  // Lower-sweeping S-ribbon gliding beneath Vortex #1 and cradling the underside of Vortex #2
  const sampleLowerRibbon = (u, off) => {
    const x = lerp(195, 955, u);
    const y =
      478 +
      Math.sin(u * Math.PI * 1.85 - 0.55) * 32 -
      Math.exp(-Math.pow((u - 0.36) / 0.22, 2)) * 22 +
      Math.exp(-Math.pow((u - 0.72) / 0.2, 2)) * 34 +
      off;
    return { x, y };
  };

  ctx.save();
  const ribbons = [
    { fn: sampleIntakeRibbon, lanes: [-14, 0, 14], count: 10, speed: 0.06 },
    { fn: sampleLowerRibbon, lanes: [-18, -4, 10, 24], count: 24, speed: 0.044 },
  ];

  for (let ri = 0; ri < ribbons.length; ri++) {
    const rb = ribbons[ri];
    for (let li = 0; li < rb.lanes.length; li++) {
      const off = rb.lanes[li];
      for (let i = 0; i < rb.count; i++) {
        const rawU = (i / rb.count + spin * rb.speed + li * 0.08 + ri * 0.15) % 1;
        const u = rawU < 0 ? rawU + 1 : rawU;
        const p0 = rb.fn(u, off);
        const p1 = rb.fn(Math.min(1, u + 0.015), off);
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);

        const edgeFade = smoothstep(0.0, 0.14, u) * (1 - smoothstep(0.84, 1.0, u));
        const isBright = li === 1;
        const col =
          isBright && (i + li) % 3 === 0
            ? bar2Glow > 0.2
              ? PALETTE.lemonPale
              : PALETTE.cream
            : isBright
              ? PALETTE.iceBlue
              : li === 0
                ? PALETTE.skyPale
                : PALETTE.cerulean;

        impastoDab(ctx, p0.x, p0.y, 22 + (i % 3) * 4, isBright ? 6.8 : 5.6, ang, col, {
          alpha: edgeFade * (0.68 + bar2Glow * 0.2),
          shadow: 'rgba(8, 18, 42, 0.3)',
          highlight: 'rgba(255, 253, 236, 0.34)',
          curve: (ri === 0 ? -1 : 1) * 1.4,
        });
      }
    }
  }
  ctx.restore();
}

/**
 * Draw sculpted undulating Alpilles mountains with bold ultramarine shadows
 * and radiant turquoise-cerulean moonlit wave crests.
 */
function drawAlpillesMountains(ctx, rng) {
  const ridgeFar = (x) =>
    556 -
    Math.sin(x * 0.0066 + 0.45) * 38 -
    Math.sin(x * 0.0152 - 0.8) * 22 -
    Math.cos(x * 0.028) * 7;

  const ridgeNear = (x) =>
    602 -
    Math.sin(x * 0.0082 - 0.35) * 34 -
    Math.cos(x * 0.0185 + 1.05) * 18 -
    Math.sin(x * 0.035) * 6;

  ctx.save();

  // Far Alpilles peaks
  ctx.beginPath();
  ctx.moveTo(0, 740);
  for (let x = 0; x <= 1000; x += 10) ctx.lineTo(x, ridgeFar(x));
  ctx.lineTo(1000, 740);
  ctx.closePath();
  const farGrad = ctx.createLinearGradient(0, 505, 0, 665);
  farGrad.addColorStop(0, '#2c5a98');
  farGrad.addColorStop(0.45, '#193568');
  farGrad.addColorStop(1, '#102247');
  ctx.fillStyle = farGrad;
  ctx.fill();

  for (let band = 0; band < 5; band++) {
    const dy = band * 12 + 5;
    for (let x = 8; x <= 992; x += 21) {
      const y0 = ridgeFar(x) + dy;
      const y1 = ridgeFar(x + 14) + dy;
      const ang = Math.atan2(y1 - y0, 14);
      const slopeRight = y1 > y0; // Right-facing moonlit crest!
      const col =
        band === 0
          ? slopeRight
            ? rng.pick(['#92c4e6', '#b8dcf2', '#6fa7d4'])
            : rng.pick(['#467bb4', '#6399ca', '#2e5d99'])
          : band === 1
            ? rng.pick(['#29579a', '#3a70ad', '#1f457d'])
            : rng.pick(['#152d5c', '#1c3b72', '#102246']);
      impastoDab(ctx, x, y0, rng.range(18, 28), rng.range(5.2, 8.2), ang, col, {
        alpha: 0.93,
        shadow: 'rgba(6, 13, 30, 0.45)',
        highlight: band === 0 ? 'rgba(232, 246, 255, 0.38)' : 'rgba(130, 178, 224, 0.16)',
        curve: rng.range(-1.4, 1.4),
      });
    }
  }

  // Near rolling hills with thick dark Prussian outline
  ctx.beginPath();
  ctx.moveTo(0, 760);
  for (let x = 0; x <= 1000; x += 10) ctx.lineTo(x, ridgeNear(x));
  ctx.lineTo(1000, 760);
  ctx.closePath();
  ctx.fillStyle = '#102042';
  ctx.fill();

  for (let band = 0; band < 6; band++) {
    const dy = band * 13 + 5;
    for (let x = 6; x <= 994; x += 20) {
      const y0 = ridgeNear(x) + dy;
      const y1 = ridgeNear(x + 12) + dy;
      const ang = Math.atan2(y1 - y0, 12);
      const col =
        band === 0
          ? rng.pick(['#0a1530', '#183668', '#447cb2'])
          : band < 3
            ? rng.pick(['#132852', '#1b3b72', '#20497c'])
            : rng.pick(['#0f1f40', '#162d54', '#16374b']);
      impastoDab(ctx, x, y0, rng.range(17, 27), rng.range(5.4, 8.6), ang, col, {
        alpha: 0.95,
        shadow: 'rgba(4, 9, 22, 0.48)',
        highlight: band === 0 ? 'rgba(165, 206, 242, 0.28)' : 'rgba(95, 146, 200, 0.14)',
        curve: rng.range(-1.5, 1.5),
      });
    }
  }
  ctx.restore();
}

/**
 * Draw billowing dark viridian-green & teal Provençal olive groves along the foothills.
 */
function drawOliveFoothills(ctx, rng) {
  const clusters = [
    { x: 242, y: 660, rx: 58, ry: 28 },
    { x: 344, y: 650, rx: 70, ry: 30 },
    { x: 454, y: 662, rx: 64, ry: 26 },
    { x: 546, y: 666, rx: 52, ry: 24 },
    { x: 662, y: 654, rx: 74, ry: 31 },
    { x: 778, y: 660, rx: 68, ry: 29 },
    { x: 896, y: 650, rx: 80, ry: 33 },
    { x: 984, y: 660, rx: 52, ry: 26 },
  ];

  ctx.save();
  for (const c of clusters) {
    ctx.fillStyle = '#112524';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 28; i++) {
      const a = rng.range(0, Math.PI * 2);
      const rad = Math.sqrt(rng.float());
      const px = c.x + Math.cos(a) * c.rx * rad * 0.92;
      const py = c.y + Math.sin(a) * c.ry * rad * 0.92;
      const col = rng.pick([PALETTE.cypressDeep, PALETTE.cypressOlive, PALETTE.viridian, '#17383d', '#2e5c54']);
      impastoDab(ctx, px, py, rng.range(12, 22), rng.range(4.8, 7.6), a + Math.PI * 0.45, col, {
        alpha: 0.92,
        shadow: 'rgba(5, 14, 14, 0.45)',
        highlight: 'rgba(130, 194, 178, 0.16)',
        curve: rng.range(-1.6, 1.6),
      });
    }
  }
  ctx.restore();
}

/**
 * Draw the picturesque, organically staggered Provençal village of Saint-Rémy
 * with varied cottage silhouettes, hipped/gabled roofs, cozy nestled cypresses,
 * warm glowing windows, and the iconic slender church steeple piercing into the sky!
 */
function drawProvencalVillage(ctx, rng) {
  ctx.save();

  const bedGrad = ctx.createLinearGradient(0, 676, 0, 770);
  bedGrad.addColorStop(0, '#0f1f3a');
  bedGrad.addColorStop(1, '#142646');
  ctx.fillStyle = bedGrad;
  ctx.fillRect(0, 682, PANEL_SIZE, 92);

  // Painterly Provençal cottage with optional side-hipped roof & chimney
  const drawCottage = ({ x, y, w, h, roofH, wallCol, roofCol, style = 'gable', tilt = 0, chimney = false, seed }) => {
    const crng = createRng(seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // Wall block
    ctx.fillStyle = wallCol;
    ctx.fillRect(-w * 0.5, -h, w, h);

    for (let wx = -w * 0.4; wx <= w * 0.4; wx += 9) {
      impastoDab(ctx, wx, -h * 0.5 + crng.range(-3, 3), h * 0.72, 5.0, Math.PI * 0.5 + crng.range(-0.07, 0.07), wallCol, {
        alpha: 0.9,
        highlight: 'rgba(182, 210, 240, 0.16)',
      });
    }

    // Optional stone chimney
    if (chimney) {
      ctx.fillStyle = '#182b4d';
      ctx.fillRect(w * 0.18, -h - roofH * 0.85, 7, roofH * 0.65);
      ctx.strokeStyle = '#081228';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(w * 0.18, -h - roofH * 0.85, 7, roofH * 0.65);
    }

    // Roof silhouette (either steep gable or Provençal side-sloped trapezoidal roof!)
    ctx.fillStyle = roofCol;
    ctx.beginPath();
    if (style === 'hip') {
      ctx.moveTo(-w * 0.56, -h + 2);
      ctx.lineTo(-w * 0.28, -h - roofH);
      ctx.lineTo(w * 0.34, -h - roofH);
      ctx.lineTo(w * 0.58, -h + 2);
    } else {
      ctx.moveTo(-w * 0.58, -h + 2);
      ctx.lineTo(0, -h - roofH);
      ctx.lineTo(w * 0.58, -h + 2);
    }
    ctx.closePath();
    ctx.fill();

    // Moonlit roof highlight strokes
    const roofHi = roofCol === '#4d372c' ? '#8c694a' : '#5e8ec2';
    impastoPolyline(
      ctx,
      style === 'hip'
        ? [
            [-w * 0.28, -h - roofH],
            [w * 0.34, -h - roofH],
            [w * 0.56, -h + 1],
          ]
        : [
            [-w * 0.56, -h + 1],
            [0, -h - roofH],
            [w * 0.56, -h + 1],
          ],
      { color: roofHi, thick: 3.6, step: 11, seed: seed + 3, alpha: 0.78 }
    );

    // Bold Van Gogh dark cobalt contours
    ctx.strokeStyle = '#081228';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(-w * 0.5, -h, w, h);
    ctx.beginPath();
    if (style === 'hip') {
      ctx.moveTo(-w * 0.56, -h + 2);
      ctx.lineTo(-w * 0.28, -h - roofH);
      ctx.lineTo(w * 0.34, -h - roofH);
      ctx.lineTo(w * 0.58, -h + 2);
    } else {
      ctx.moveTo(-w * 0.58, -h + 2);
      ctx.lineTo(0, -h - roofH);
      ctx.lineTo(w * 0.58, -h + 2);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  };

  // Back-tier hillside cottages (higher, varied silhouettes & muted terracotta/slate roofs)
  const backHouses = [
    { x: 338, y: 734, w: 62, h: 46, roofH: 22, wallCol: '#2b4d7e', roofCol: '#1b3560', style: 'hip', tilt: -0.02, chimney: true, seed: 501 },
    { x: 454, y: 738, w: 56, h: 44, roofH: 25, wallCol: '#315486', roofCol: '#4d372c', style: 'gable', tilt: 0.02, chimney: false, seed: 502 },
    { x: 534, y: 742, w: 48, h: 38, roofH: 20, wallCol: '#244170', roofCol: '#172d54', style: 'hip', tilt: -0.015, chimney: true, seed: 503 },
    { x: 716, y: 734, w: 66, h: 46, roofH: 23, wallCol: '#2d5082', roofCol: '#4d372c', style: 'hip', tilt: 0.015, chimney: true, seed: 504 },
    { x: 840, y: 736, w: 62, h: 44, roofH: 24, wallCol: '#264576', roofCol: '#182e56', style: 'gable', tilt: -0.02, chimney: false, seed: 505 },
    { x: 944, y: 740, w: 56, h: 42, roofH: 21, wallCol: '#2b4a78', roofCol: '#1b335c', style: 'hip', tilt: 0.01, chimney: true, seed: 506 },
  ];
  for (const h of backHouses) drawCottage(h);

  // Iconic Saint-Rémy Church & Needle Steeple (hero landmark between the two swirling vortices!)
  const cx = 592;
  const baseY = 746;

  // Sloped side aisle / transept wings
  ctx.fillStyle = '#1d3763';
  ctx.beginPath();
  ctx.moveTo(cx - 46, baseY);
  ctx.lineTo(cx - 46, baseY - 54);
  ctx.lineTo(cx - 24, baseY - 68);
  ctx.lineTo(cx + 24, baseY - 68);
  ctx.lineTo(cx + 46, baseY - 52);
  ctx.lineTo(cx + 46, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#081228';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Main church nave & pitched slate roof
  ctx.fillStyle = '#294c82';
  ctx.fillRect(cx - 28, baseY - 86, 56, 86);
  ctx.fillStyle = '#1a345f';
  ctx.beginPath();
  ctx.moveTo(cx - 35, baseY - 84);
  ctx.lineTo(cx, baseY - 114);
  ctx.lineTo(cx + 35, baseY - 84);
  ctx.closePath();
  ctx.fill();

  // Tapered stone bell tower with arched belfry louver
  ctx.fillStyle = '#2e578f';
  ctx.beginPath();
  ctx.moveTo(cx - 15, baseY - 102);
  ctx.lineTo(cx - 12, baseY - 178);
  ctx.lineTo(cx + 12, baseY - 178);
  ctx.lineTo(cx + 15, baseY - 102);
  ctx.closePath();
  ctx.fill();

  // Dark arched belfry opening
  ctx.fillStyle = '#0c1b3b';
  ctx.beginPath();
  ctx.roundRect(cx - 5, baseY - 158, 10, 20, [5, 5, 0, 0]);
  ctx.fill();

  // Slender iconic needle spire piercing straight up to y = 428!
  ctx.fillStyle = '#1b3b6e';
  ctx.beginPath();
  ctx.moveTo(cx - 16, baseY - 176);
  ctx.lineTo(cx, 428);
  ctx.lineTo(cx + 16, baseY - 176);
  ctx.closePath();
  ctx.fill();

  // Sculpted cerulean moonlight catchlight on right slope of spire & dark cobalt left edge
  impastoPolyline(
    ctx,
    [
      [cx + 13, baseY - 176],
      [cx + 1, 434],
    ],
    { color: '#8ac0e8', thick: 3.6, step: 14, seed: 550, alpha: 0.92 }
  );
  impastoPolyline(
    ctx,
    [
      [cx - 13, baseY - 176],
      [cx - 1, 434],
    ],
    { color: '#0d1e42', thick: 4.0, step: 14, seed: 551, alpha: 0.96 }
  );
  for (let i = -1; i <= 1; i++) {
    impastoDab(ctx, cx + i * 7, baseY - 132, 48, 4.8, Math.PI * 0.5, i === 1 ? '#548ac0' : '#25487b', {
      alpha: 0.88,
      highlight: 'rgba(198, 228, 250, 0.28)',
    });
  }

  ctx.strokeStyle = '#081228';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(cx - 28, baseY - 86, 56, 86);
  ctx.beginPath();
  ctx.moveTo(cx - 16, baseY - 176);
  ctx.lineTo(cx, 428);
  ctx.lineTo(cx + 16, baseY - 176);
  ctx.closePath();
  ctx.stroke();

  // Delicate cross finial at top of steeple
  ctx.strokeStyle = '#b4daf4';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx, 430);
  ctx.lineTo(cx, 412);
  ctx.moveTo(cx - 5.5, 418);
  ctx.lineTo(cx + 5.5, 418);
  ctx.stroke();

  // Front-tier nestled cottages (slightly lower & closer to road verge, varied widths)
  const frontHouses = [
    { x: 274, y: 750, w: 54, h: 36, roofH: 20, wallCol: '#213a66', roofCol: '#152748', style: 'gable', tilt: 0.015, chimney: false, seed: 511 },
    { x: 392, y: 754, w: 58, h: 34, roofH: 19, wallCol: '#1e355e', roofCol: '#142646', style: 'hip', tilt: -0.015, chimney: false, seed: 512 },
    { x: 498, y: 754, w: 46, h: 32, roofH: 18, wallCol: '#264372', roofCol: '#453129', style: 'gable', tilt: 0.02, chimney: false, seed: 513 },
    { x: 656, y: 752, w: 56, h: 36, roofH: 21, wallCol: '#233e6c', roofCol: '#16294c', style: 'gable', tilt: -0.01, chimney: true, seed: 514 },
    { x: 774, y: 754, w: 58, h: 34, roofH: 19, wallCol: '#1f3761', roofCol: '#142545', style: 'hip', tilt: 0.018, chimney: false, seed: 515 },
    { x: 896, y: 752, w: 54, h: 34, roofH: 20, wallCol: '#24406e', roofCol: '#453129', style: 'gable', tilt: -0.015, chimney: false, seed: 516 },
  ];
  for (const h of frontHouses) drawCottage(h);

  // Small dark hillside cypresses & village trees tucked naturally between cottages!
  const miniTrees = [
    { x: 306, y: 748, h: 52, w: 15 },
    { x: 425, y: 750, h: 44, w: 14 },
    { x: 628, y: 750, h: 56, w: 16 },
    { x: 686, y: 748, h: 42, w: 14 },
    { x: 806, y: 750, h: 50, w: 15 },
    { x: 924, y: 750, h: 46, w: 14 },
  ];
  for (const t of miniTrees) {
    ctx.fillStyle = PALETTE.cypressBlack;
    ctx.beginPath();
    ctx.moveTo(t.x - t.w * 0.55, t.y);
    ctx.quadraticCurveTo(t.x - t.w * 0.65, t.y - t.h * 0.55, t.x, t.y - t.h);
    ctx.quadraticCurveTo(t.x + t.w * 0.65, t.y - t.h * 0.55, t.x + t.w * 0.55, t.y);
    ctx.closePath();
    ctx.fill();
    impastoDab(ctx, t.x + 2, t.y - t.h * 0.45, t.h * 0.65, 5.2, -Math.PI * 0.5, PALETTE.cypressOlive, {
      alpha: 0.85,
      highlight: 'rgba(105, 160, 175, 0.2)',
    });
  }

  // Warm glowing Provençal cottage & church windows baked in
  for (const win of VILLAGE_WINDOWS) {
    const wg = ctx.createRadialGradient(win.x, win.y, 1, win.x, win.y, 17);
    wg.addColorStop(0, 'rgba(255, 224, 96, 0.68)');
    wg.addColorStop(0.5, 'rgba(232, 146, 36, 0.22)');
    wg.addColorStop(1, 'rgba(232, 146, 36, 0)');
    ctx.fillStyle = wg;
    ctx.fillRect(win.x - 17, win.y - 17, 34, 34);

    ctx.fillStyle = win.warm;
    ctx.beginPath();
    if (win.arched) {
      ctx.roundRect(win.x - win.w * 0.5, win.y - win.h * 0.5, win.w, win.h, [win.w * 0.5, win.w * 0.5, 0, 0]);
    } else {
      ctx.rect(win.x - win.w * 0.5, win.y - win.h * 0.5, win.w, win.h);
    }
    ctx.fill();

    ctx.fillStyle = PALETTE.warmWhite;
    ctx.fillRect(win.x - win.w * 0.28, win.y - win.h * 0.28, win.w * 0.56, win.h * 0.5);
    ctx.strokeStyle = '#0c1830';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Low stone garden wall & roadside greenery separating village from ROAD_Y
  for (let x = 215; x < 995; x += 24) {
    const col = rng.pick([PALETTE.cypressDeep, '#1a3638', '#1c3259', '#2b4738', '#334d6e']);
    impastoDab(ctx, x + rng.range(-4, 4), 754 + rng.range(-4, 4), rng.range(16, 26), rng.range(6, 9.5), rng.range(-0.18, 0.18), col, {
      alpha: 0.94,
    });
  }

  ctx.restore();
}

/**
 * Draw the towering, writhing flame-like dark cypress tree on the left roadside verge.
 * Built from sinuous S-curved flickering tongues of deep emerald-black, olive-green,
 * warm burnt-umber bark veins, and moonlit turquoise rim highlights — stopping gracefully
 * at y = 152 right below the top-left gallery plaque!
 */
function drawFlameCypress(ctx, rng) {
  ctx.save();

  // Sinuous multi-tongued flame silhouette (authentic Van Gogh writhing dark fire!)
  const drawHeroFlame = () => {
    ctx.beginPath();
    ctx.moveTo(86, 774);
    ctx.bezierCurveTo(72, 690, 96, 616, 74, 534);
    ctx.bezierCurveTo(60, 484, 86, 444, 78, 396);
    ctx.bezierCurveTo(70, 344, 114, 304, 108, 250);
    ctx.bezierCurveTo(104, 212, 130, 182, 146, 152); // Primary flame tip cleanly below title card (y=136)
    ctx.bezierCurveTo(156, 186, 174, 224, 162, 266);
    // Right-curling secondary flame lick!
    ctx.bezierCurveTo(186, 278, 206, 262, 208, 294);
    ctx.bezierCurveTo(210, 326, 182, 352, 184, 386);
    // Broad undulating lower flame swell
    ctx.bezierCurveTo(214, 412, 226, 448, 206, 496);
    ctx.bezierCurveTo(228, 536, 222, 600, 204, 654);
    ctx.bezierCurveTo(220, 700, 212, 744, 198, 774);
    ctx.closePath();
  };

  // Left-flanking twin sinuous flame shoot
  const drawLeftFlame = () => {
    ctx.beginPath();
    ctx.moveTo(38, 774);
    ctx.bezierCurveTo(30, 696, 54, 622, 42, 546);
    ctx.bezierCurveTo(32, 474, 66, 422, 62, 356);
    ctx.bezierCurveTo(60, 318, 76, 294, 88, 276);
    ctx.bezierCurveTo(96, 326, 108, 384, 104, 456);
    ctx.bezierCurveTo(116, 548, 118, 662, 110, 774);
    ctx.closePath();
  };

  drawLeftFlame();
  ctx.fillStyle = PALETTE.cypressBlack;
  ctx.fill();

  drawHeroFlame();
  ctx.fillStyle = PALETTE.cypressDeep;
  ctx.fill();

  // Pack writhing vertical & S-curved impasto oil strokes inside the hero cypress!
  ctx.save();
  drawHeroFlame();
  ctx.clip();

  const cols = [PALETTE.cypressBlack, PALETTE.cypressDeep, PALETTE.cypressOlive, PALETTE.cypressWarm, PALETTE.cypressBark, '#142a22', '#213c2c'];
  for (let i = 0; i < 290; i++) {
    const py = rng.range(158, 770);
    const hRatio = (py - 150) / 620;
    const halfSpan = lerp(14, 72, Math.pow(hRatio, 0.7));
    const spineX = 146 + Math.sin(py * 0.022) * 18;
    const px = spineX + rng.range(-halfSpan, halfSpan);
    const waveAng = -Math.PI * 0.5 + Math.cos(py * 0.024 + (px - spineX) * 0.038) * 0.42;
    const isRightRim = px > spineX + halfSpan * 0.44;
    const isBarkVein = Math.abs(px - spineX) < 12 && rng.chance(0.32);

    const col = isRightRim && rng.chance(0.45)
      ? '#316068'
      : isBarkVein
        ? rng.pick([PALETTE.cypressWarm, PALETTE.cypressBark])
        : rng.pick(cols);

    impastoDab(ctx, px, py, rng.range(20, 40), rng.range(5.4, 9.8), waveAng, col, {
      alpha: 0.94,
      shadow: 'rgba(3, 8, 6, 0.56)',
      highlight: isRightRim ? 'rgba(140, 200, 228, 0.3)' : isBarkVein ? 'rgba(168, 126, 72, 0.22)' : 'rgba(92, 130, 84, 0.16)',
      curve: rng.range(-3.0, 3.0),
    });
  }
  ctx.restore();

  // Left twin flame strokes
  ctx.save();
  drawLeftFlame();
  ctx.clip();
  for (let i = 0; i < 110; i++) {
    const py = rng.range(282, 770);
    const px = 76 + Math.sin(py * 0.022) * 12 + rng.range(-34, 30);
    const waveAng = -Math.PI * 0.5 + Math.cos(py * 0.026) * 0.38;
    impastoDab(ctx, px, py, rng.range(18, 34), rng.range(5.0, 8.8), waveAng, rng.pick(cols), {
      alpha: 0.94,
      shadow: 'rgba(3, 8, 6, 0.55)',
      highlight: 'rgba(84, 120, 78, 0.15)',
      curve: rng.range(-2.6, 2.6),
    });
  }
  ctx.restore();

  // Flickering outer flame licks curling dynamically out into the twilight air!
  const licks = [
    { pts: [[146, 152], [136, 194], [116, 246]], col: PALETTE.cypressOlive },
    { pts: [[206, 276], [190, 326], [180, 376]], col: '#2c545b' },
    { pts: [[216, 444], [202, 502], [218, 562]], col: '#2d575e' },
    { pts: [[88, 276], [70, 338], [56, 404]], col: PALETTE.cypressOlive },
    { pts: [[74, 496], [56, 558], [68, 622]], col: PALETTE.cypressWarm },
  ];
  for (let li = 0; li < licks.length; li++) {
    impastoPolyline(ctx, licks[li].pts, {
      color: licks[li].col,
      thick: 5.8,
      step: 13,
      seed: 710 + li,
      alpha: 0.9,
    });
  }

  ctx.restore();
}

/**
 * Draw the impasto cobalt-and-ochre cobbled village night road aligned cleanly to
 * ROAD_Y = 790 at both x = 0 and x = 1000, seamlessly blending into sweeping undulating
 * Van Gogh hillside foreground brushwork (ZERO hard horizontal ruler seam!).
 */
function drawProvencalRoadAndForeground(ctx, rng) {
  ctx.save();

  // Continuous cobbled lane base straddling ROAD_Y = 790
  const roadGrad = ctx.createLinearGradient(0, 756, 0, 858);
  roadGrad.addColorStop(0.0, '#16294d');
  roadGrad.addColorStop(0.28, '#264170');
  roadGrad.addColorStop(0.55, '#34517d');
  roadGrad.addColorStop(0.82, '#22385c');
  roadGrad.addColorStop(1.0, '#122234');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 756, PANEL_SIZE, 104);

  // Moonlight-dappled Provençal cobblestones along ROAD_Y = 790
  for (let row = 0; row < 7; row++) {
    const ry = 763 + row * 12.0;
    const isWheelLane = row >= 1 && row <= 4;
    for (let x = -6; x <= 1006; x += 21) {
      // Locks dead-level at x = 0 and x = 1000 for seamless gallery frame crossing
      const edgeLock = Math.sin((clamp(x, 0, 1000) / 1000) * Math.PI);
      const y = ry + Math.sin(x * 0.015) * 2.4 * edgeLock + rng.range(-2.0, 2.0);
      const col = isWheelLane
        ? rng.chance(0.46)
          ? rng.pick(['#987f47', '#bf9c4a', '#7c7150', '#5882b2'])
          : rng.pick(['#2d4d80', '#3d6499', '#223d6c'])
        : rng.pick(['#1d3560', '#274475', '#325487', '#182d52']);

      impastoDab(ctx, x + (row % 2) * 10, y, rng.range(18, 28), rng.range(5.4, 8.5), rng.range(-0.08, 0.08), col, {
        alpha: 0.94,
        shadow: 'rgba(6, 12, 26, 0.44)',
        highlight: isWheelLane ? 'rgba(250, 232, 160, 0.28)' : 'rgba(148, 186, 226, 0.16)',
        curve: rng.range(-0.9, 0.9),
      });
    }
  }

  // Luminous ochre-gold & cerulean wheel-track sheen at ROAD_Y = 790
  impastoPolyline(
    ctx,
    [
      [0, ROAD_Y + 3],
      [250, ROAD_Y + 4],
      [500, ROAD_Y + 2],
      [750, ROAD_Y + 4],
      [1000, ROAD_Y + 3],
    ],
    { color: '#d4aa4c', thick: 4.6, step: 17, seed: 820, alpha: 0.68 }
  );

  // Foreground sweeping Van Gogh Provençal hillside below road (y = 842..1000)
  // Soft undulating silhouette so there is ZERO flat horizontal cut!
  const vergeY = (x) => 842 + Math.sin(x * 0.011 + 0.6) * 8 + Math.cos(x * 0.025) * 4;

  ctx.beginPath();
  ctx.moveTo(0, PANEL_SIZE);
  for (let x = 0; x <= PANEL_SIZE; x += 16) ctx.lineTo(x, vergeY(x));
  ctx.lineTo(PANEL_SIZE, PANEL_SIZE);
  ctx.closePath();
  const fgGrad = ctx.createLinearGradient(0, 836, 0, PANEL_SIZE);
  fgGrad.addColorStop(0, '#162c38');
  fgGrad.addColorStop(0.45, '#102130');
  fgGrad.addColorStop(1, '#08121f');
  ctx.fillStyle = fgGrad;
  ctx.fill();

  // Rhythmic sweeping hillside wave-bands (deep cobalt furrows, cypress-olive waves, golden ochre ridges!)
  for (let band = 0; band < 12; band++) {
    const baseOff = band * 14.2 + 4;
    const isOchreRidge = band === 3 || band === 8;
    const isTealWave = band === 1 || band === 6;
    for (let x = -8; x <= 1008; x += 22) {
      const y0 = vergeY(x) + baseOff + Math.sin(x * 0.014 + band * 0.7) * 9;
      const y1 = vergeY(x + 18) + baseOff + Math.sin((x + 18) * 0.014 + band * 0.7) * 9;
      const ang = Math.atan2(y1 - y0, 18) + rng.range(-0.08, 0.08);
      if (y0 > PANEL_SIZE + 14) continue;

      let col;
      if (isOchreRidge && rng.chance(0.58)) {
        col = rng.pick(['#7e6c38', '#a3873e', '#5d532c']);
      } else if (isTealWave && rng.chance(0.55)) {
        col = rng.pick(['#214b56', '#2b616b', '#1b3d54']);
      } else {
        col = rng.pick([PALETTE.cypressDeep, PALETTE.cypressOlive, '#122645', '#193556', '#0e1d36']);
      }

      impastoDab(ctx, x + (band % 2) * 11, y0, rng.range(22, 36), rng.range(6.4, 10.6), ang, col, {
        alpha: 0.95,
        shadow: 'rgba(3, 7, 16, 0.52)',
        highlight: isOchreRidge ? 'rgba(232, 206, 120, 0.2)' : 'rgba(130, 178, 192, 0.14)',
        curve: rng.range(-1.8, 1.8),
      });
    }
  }

  // Organic roadside grass blades & wild ochre stones feathering the road verge (kept strictly below y = 838!)
  for (let x = 10; x < 995; x += 28) {
    const vy = vergeY(x) + rng.range(-4, 6);
    impastoDab(ctx, x, vy, rng.range(16, 26), rng.range(5.5, 8.8), rng.range(-0.35, 0.25), rng.pick([PALETTE.cypressOlive, '#264a46', '#6b6542', '#1c385a']), {
      alpha: 0.94,
      shadow: 'rgba(4, 10, 20, 0.45)',
    });
  }

  // Left-corner low cypress root shrubs anchoring the lower-left frame (strictly below y = 862!)
  for (let i = 0; i < 24; i++) {
    const px = rng.range(4, 150);
    const py = rng.range(864, 995);
    impastoDab(ctx, px, py, rng.range(22, 38), rng.range(7, 11), -Math.PI * 0.4 + rng.range(-0.25, 0.25), rng.pick([PALETTE.cypressBlack, PALETTE.cypressDeep, PALETTE.cypressOlive]), {
      alpha: 0.96,
      shadow: 'rgba(2, 5, 5, 0.6)',
      curve: rng.range(-2, 2),
    });
  }

  ctx.restore();
}

/**
 * Bake the static Saint-Rémy landscape overlay (transparent above sky horizon/steeple/cypress).
 */
function getBakedLandscape(renderScale) {
  return bakeLayer('s12_vangogh_landscape_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (lctx) => {
    const rng = createRng('s12_saint_remy_landscape_v3');
    drawAlpillesMountains(lctx, rng);
    drawOliveFoothills(lctx, rng);
    drawProvencalVillage(lctx, rng);
    drawFlameCypress(lctx, rng);
    drawProvencalRoadAndForeground(lctx, rng);
  });
}

/**
 * Subtle warm candle flicker in Provençal windows + living wind-flicker on cypress flame tips.
 */
function drawLiveVillageAndCypress(ctx, globalT, beatPulse) {
  ctx.save();

  for (const win of VILLAGE_WINDOWS) {
    const flicker = 0.6 + 0.26 * Math.sin(globalT * 5.0 + win.phase) + beatPulse * 0.22;
    const rad = 16 + beatPulse * 4.5;
    const g = ctx.createRadialGradient(win.x, win.y, 1, win.x, win.y, rad);
    g.addColorStop(0, `rgba(255, 240, 152, ${(0.48 * flicker).toFixed(3)})`);
    g.addColorStop(0.55, `rgba(240, 174, 46, ${(0.18 * flicker).toFixed(3)})`);
    g.addColorStop(1, 'rgba(240, 174, 46, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(win.x, win.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle wind-flicker on the top flame tongue & right lateral tongue of the cypress
  const sway = Math.sin(globalT * 3.1) * 4.8;
  impastoDab(ctx, 146 + sway * 0.75, 160, 26, 7.6, -Math.PI * 0.5 + sway * 0.04, PALETTE.cypressDeep, {
    alpha: 0.94,
    shadow: 'rgba(3, 8, 6, 0.45)',
    highlight: 'rgba(116, 172, 198, 0.26)',
    curve: sway * 0.5,
  });
  impastoDab(ctx, 147 + sway, 146, 18, 5.2, -Math.PI * 0.48 + sway * 0.05, PALETTE.cypressOlive, {
    alpha: 0.92,
    shadow: 'rgba(3, 8, 6, 0.4)',
    highlight: 'rgba(140, 192, 218, 0.28)',
    curve: sway * 0.55,
  });
  impastoDab(ctx, 207 + sway * 0.6, 282, 20, 6.2, -Math.PI * 0.35 + sway * 0.03, '#254a4d', {
    alpha: 0.88,
    shadow: 'rgba(3, 8, 6, 0.4)',
    highlight: 'rgba(130, 188, 216, 0.24)',
    curve: sway * 0.4,
  });

  ctx.restore();
}

/**
 * Dynamic golden-and-cerulean impasto starlight wakes spraying off the spinning wheels
 * and curling upward into the night breeze — visually connecting the bicycle's rotation
 * straight to the swirling Van Gogh cosmos!
 */
function drawStarlightWheelWake(ctx, pose, x, y, bar2Glow) {
  const { bike, wheelAngle, scale, wheelRadius } = pose;
  const rearX = x + bike.rearWheel.x * scale;
  const rearY = y + bike.rearWheel.y * scale;
  const frontX = x + bike.frontWheel.x * scale;
  const frontY = y + bike.frontWheel.y * scale;
  const R = wheelRadius * scale;

  ctx.save();

  // Spiraling impasto starlight ribbon curling upward off the rear wheel!
  const sparkCount = 24;
  for (let i = 0; i < sparkCount; i++) {
    const phase = ((wheelAngle * 0.42 + i / sparkCount) % 1 + 1) % 1;
    const distBack = phase * (175 + bar2Glow * 95);
    const swirlCurl = Math.sin(phase * Math.PI * 3.8 + i * 0.9) * (14 + phase * 12);
    const liftUp = Math.pow(phase, 1.32) * (135 + bar2Glow * 105) + swirlCurl;
    const sx = rearX - 16 - distBack;
    const sy = rearY + 12 - liftUp;
    const ang = -0.35 - phase * 0.65 + Math.cos(phase * 10 + i) * 0.3;
    const fade = smoothstep(0.0, 0.14, phase) * (1 - smoothstep(0.58, 1.0, phase));
    const isGold = i % 3 !== 0;
    const col = isGold
      ? i % 2 === 0
        ? PALETTE.lemon
        : PALETTE.cadmium
      : i % 6 === 0
        ? PALETTE.cream
        : PALETTE.skyPale;

    impastoDab(ctx, sx, sy, lerp(18, 9, phase), lerp(6.2, 3.2, phase), ang, col, {
      alpha: fade * (0.74 + bar2Glow * 0.24),
      shadow: 'rgba(10, 22, 52, 0.3)',
      highlight: 'rgba(255, 255, 240, 0.5)',
      curve: 1.6,
    });
  }

  // Luminous concentric impasto starburst arcs hugging both spinning wheels!
  for (const [wx, wy, dirOff] of [
    [rearX, rearY, 0],
    [frontX, frontY, 1.4],
  ]) {
    const haloDots = 12;
    for (let k = 0; k < haloDots; k++) {
      const a = wheelAngle + (k / haloDots) * Math.PI * 2 + dirOff;
      const rr = R + 7.5 + (k % 2) * 4.0;
      const px = wx + Math.cos(a) * rr;
      const py = wy + Math.sin(a) * rr;
      if (py > ROAD_Y + 6) continue;
      impastoDab(
        ctx,
        px,
        py,
        12.5 + bar2Glow * 3.5,
        3.8 + bar2Glow * 0.9,
        a + Math.PI * 0.5,
        k % 2 === 0 ? PALETTE.lemonPale : PALETTE.skyPale,
        {
          alpha: 0.52 + bar2Glow * 0.34,
          shadow: null,
          highlight: 'rgba(255, 255, 240, 0.5)',
          curve: 1.1,
        }
      );
    }
  }

  ctx.restore();
}

/**
 * Fill a pelican body region with bold, unmistakable Post-Impressionist broken impasto
 * brushstrokes and a painterly cobalt/Prussian contour stroke.
 */
function paintImpastoForm(
  ctx,
  tracePath,
  { baseFill, strokeColors, contourColor = '#0f2554', contourWidth = 3.2, bounds, dabs = 34, angleBase = -0.2, seed = 1 }
) {
  const rng = createRng(seed);

  ctx.save();
  tracePath(ctx);
  ctx.fillStyle = baseFill;
  ctx.fill();

  ctx.save();
  ctx.clip();
  for (let i = 0; i < dabs; i++) {
    const px = rng.range(bounds.x0, bounds.x1);
    const py = rng.range(bounds.y0, bounds.y1);
    const col = rng.pick(strokeColors);
    impastoDab(ctx, px, py, rng.range(9, 17), rng.range(3.6, 6.2), angleBase + rng.range(-0.35, 0.35), col, {
      alpha: rng.range(0.82, 0.96),
      shadow: 'rgba(14, 34, 76, 0.28)',
      highlight: 'rgba(255, 254, 238, 0.4)',
      curve: rng.range(-1.1, 1.1),
    });
  }
  ctx.restore();

  // Painterly double-pass broken cobalt contour (organic oil brushstroke edge, not flat vector!)
  tracePath(ctx);
  ctx.strokeStyle = contourColor;
  ctx.lineWidth = contourWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.setLineDash([11, 5, 16, 4]);
  ctx.strokeStyle = '#254e8d';
  ctx.lineWidth = contourWidth * 0.55;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

/**
 * Era-native Post-Impressionist Thick Impasto Oil Pelican + Starry-Spoked Bicycle renderer.
 * Consumes exact skeleton joints from `computePelicanPose(globalT, { scale: 1.24 })`.
 */
function drawVanGoghPelican(ctx, pose, x, y, bar2Glow) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Indigo painted contact shadow + warm golden starlight reflection pool on road
  ctx.save();
  ctx.fillStyle = 'rgba(7, 16, 38, 0.46)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 88, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  const glowPool = ctx.createRadialGradient(0, -18, 8, 0, -18, 96);
  glowPool.addColorStop(0, `rgba(246, 218, 96, ${(0.22 + bar2Glow * 0.16).toFixed(3)})`);
  glowPool.addColorStop(1, 'rgba(246, 218, 96, 0)');
  ctx.fillStyle = glowPool;
  ctx.beginPath();
  ctx.ellipse(0, 2, 96, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Luminous starry-spoked Post-Impressionist bicycle wheel!
  const drawStarryWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    const wg = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.94);
    wg.addColorStop(0, `rgba(255, 246, 178, ${(0.46 + bar2Glow * 0.24).toFixed(3)})`);
    wg.addColorStop(0.55, 'rgba(92, 146, 199, 0.18)');
    wg.addColorStop(1, 'rgba(20, 44, 92, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();

    // 10 radiant golden-and-sky-blue impasto star-spokes rotating at exact `wheelAngle`
    const spokeCount = 10;
    for (let i = 0; i < spokeCount; i++) {
      const a = wheelAngle + (i / spokeCount) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      impastoDab(ctx, Math.cos(a) * (r * 0.5), Math.sin(a) * (r * 0.5), r - 5.5, isMajor ? 3.1 : 2.2, a, isMajor ? PALETTE.lemon : PALETTE.skyPale, {
        alpha: isMajor ? 0.95 : 0.82,
        shadow: 'rgba(12, 24, 54, 0.35)',
        highlight: 'rgba(255, 255, 240, 0.52)',
      });
    }

    // Concentric golden & cerulean impasto rim dashes
    const rimDabs = 16;
    for (let i = 0; i < rimDabs; i++) {
      const a = wheelAngle + (i / rimDabs) * Math.PI * 2;
      impastoDab(ctx, Math.cos(a) * (r - 2.6), Math.sin(a) * (r - 2.6), 9.6, 3.2, a + Math.PI * 0.5, i % 2 === 0 ? PALETTE.cadmium : PALETTE.skyPale, {
        alpha: 0.94,
        shadow: null,
        highlight: 'rgba(255, 255, 232, 0.48)',
      });
    }

    // Midnight-cobalt tire contour + cerulean highlight strokes
    ctx.strokeStyle = PALETTE.midnight;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = wheelAngle + (i / 12) * Math.PI * 2 + 0.15;
      impastoDab(ctx, Math.cos(a) * r, Math.sin(a) * r, 10.5, 2.8, a + Math.PI * 0.5, i % 3 === 0 ? PALETTE.cerulean : PALETTE.prussian, {
        alpha: 0.88,
        shadow: null,
        highlight: 'rgba(196, 224, 244, 0.35)',
      });
    }

    // Blazing miniature-star golden hub
    ctx.fillStyle = PALETTE.cadmium;
    ctx.beginPath();
    ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.warmWhite;
    ctx.beginPath();
    ctx.arc(-0.8, -0.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.midnight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  };

  // Impasto pelican leg & webbed foot
  const drawImpastoLeg = (leg, isFar, seedBase) => {
    const baseCol = isFar ? '#b5611a' : PALETTE.chromeOrange;
    const hiCol = isFar ? '#d98a2b' : PALETTE.cadmium;
    impastoPolyline(
      ctx,
      [
        [leg.root.x, leg.root.y],
        [leg.mid.x, leg.mid.y],
        [leg.end.x, leg.end.y],
      ],
      { color: baseCol, thick: 5.4, step: 9, seed: seedBase, alpha: 0.96 }
    );
    impastoPolyline(
      ctx,
      [
        [leg.root.x - 1, leg.root.y - 1],
        [leg.mid.x - 1, leg.mid.y - 1],
        [leg.end.x - 1, leg.end.y - 1],
      ],
      { color: hiCol, thick: 2.4, step: 10, seed: seedBase + 10, alpha: 0.88 }
    );
    ctx.save();
    ctx.fillStyle = baseCol;
    ctx.strokeStyle = '#0f234d';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7, leg.end.y + 5.5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far leg & crank
  drawImpastoLeg(pelican.legFar, true, 1201);
  impastoPolyline(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalFar.x, bike.pedalFar.y],
    ],
    { color: PALETTE.prussian, thick: 3.6, step: 8, seed: 1204 }
  );

  // 2. Far wing behind body
  impastoPolyline(
    ctx,
    [
      [pelican.wingFar.root.x, pelican.wingFar.root.y],
      [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 5],
      [pelican.wingFar.end.x, pelican.wingFar.end.y],
    ],
    { color: '#c8d6e4', thick: 6.2, step: 9, seed: 1208 }
  );

  // 3. Starry spoked wheels
  drawStarryWheel(bike.rearWheel);
  drawStarryWheel(bike.frontWheel);

  // 4. Chain & chainring
  ctx.save();
  ctx.strokeStyle = PALETTE.ochre;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#6c98c8';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();
  ctx.restore();

  // 5. Glowing Ochre-Gold & Ultramarine Impasto Bicycle Diamond Frame
  const frameSegs = [
    [
      [bike.rearWheel.x, bike.rearWheel.y],
      [bike.bb.x, bike.bb.y],
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.rearWheel.x, bike.rearWheel.y],
    ],
    [
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.headTop.x, bike.headTop.y],
      [bike.headBottom.x, bike.headBottom.y],
      [bike.bb.x, bike.bb.y],
    ],
    [
      [bike.headTop.x, bike.headTop.y],
      [bike.frontWheel.x, bike.frontWheel.y],
    ],
  ];
  for (let i = 0; i < frameSegs.length; i++) {
    impastoPolyline(ctx, frameSegs[i], { color: '#132d63', thick: 6.8, step: 11, seed: 1300 + i });
    impastoPolyline(ctx, frameSegs[i], { color: PALETTE.cadmium, thick: 4.5, step: 10, seed: 1310 + i });
    impastoPolyline(ctx, frameSegs[i], { color: PALETTE.lemonPale, thick: 2.1, step: 12, seed: 1320 + i, alpha: 0.8 });
  }

  impastoPolyline(
    ctx,
    [
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.saddle.x + 2, bike.saddle.y],
    ],
    { color: PALETTE.skyPale, thick: 3.6, step: 8, seed: 1330 }
  );
  impastoPolyline(
    ctx,
    [
      [bike.headTop.x, bike.headTop.y],
      [bike.stemTop.x, bike.stemTop.y],
      [bike.handleGrip.x, bike.handleGrip.y],
    ],
    { color: PALETTE.cerulean, thick: 4.0, step: 8, seed: 1331 }
  );

  // Burnt-umber leather saddle & golden bell
  ctx.save();
  ctx.fillStyle = '#5c3318';
  ctx.strokeStyle = '#0f234d';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15.5, 5.2, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  impastoDab(ctx, bike.saddle.x - 1, bike.saddle.y - 1.5, 16, 2.8, -0.06, '#a8692c', { alpha: 0.88, shadow: null });

  ctx.fillStyle = PALETTE.lemon;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Pelican Tail + Plump Cream-Lemon-Cerulean Impasto Torso!
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
      c.lineTo(pelican.tailTip.x - 2, pelican.tailTip.y);
      c.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
      c.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 15);
      c.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
      c.bezierCurveTo(
        pelican.hip.x - 12,
        pelican.hip.y + 11,
        pelican.chest.x + 12,
        pelican.hip.y + 12,
        pelican.chest.x + 17,
        pelican.chest.y + 2
      );
      c.bezierCurveTo(
        pelican.chest.x + 12,
        pelican.chest.y - 24,
        pelican.tailBase.x + 10,
        pelican.chest.y - 26,
        pelican.tailBase.x + 6,
        pelican.tailBase.y - 8
      );
      c.closePath();
    },
    {
      baseFill: PALETTE.cream,
      strokeColors: [PALETTE.warmWhite, PALETTE.lemonPale, PALETTE.lemon, '#98c4e5', '#689fd0', PALETTE.cream],
      contourColor: '#102657',
      contourWidth: 3.1,
      bounds: { x0: pelican.tailTip.x - 2, x1: pelican.chest.x + 18, y0: pelican.chest.y - 25, y1: pelican.hip.y + 13 },
      dabs: 54,
      angleBase: -0.18,
      seed: 1401,
    }
  );
  // Vivid sky-blue underside shadow strokes + sunlit lemon back ridge
  impastoDab(ctx, pelican.hip.x + 7, pelican.hip.y + 4, 24, 5.8, 0.1, '#588ec4', { alpha: 0.78, shadow: null });
  impastoDab(ctx, pelican.tailTip.x + 9, pelican.tailTip.y + 7, 17, 4.8, -0.35, '#4274ac', { alpha: 0.82, shadow: null });
  impastoDab(ctx, pelican.chest.x - 10, pelican.chest.y - 16, 22, 5.2, -0.15, PALETTE.lemon, { alpha: 0.78, shadow: null });

  // 7. Graceful S-Curved Neck
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 5);
      c.bezierCurveTo(
        pelican.neckMid.x - 13,
        pelican.neckMid.y + 6,
        pelican.head.x - 14,
        pelican.head.y + 12,
        pelican.head.x - 9,
        pelican.head.y + 2
      );
      c.lineTo(pelican.head.x + 9, pelican.head.y + 3);
      c.bezierCurveTo(
        pelican.head.x + 3,
        pelican.head.y + 18,
        pelican.neckMid.x + 6,
        pelican.neckMid.y + 8,
        pelican.neckBase.x + 9,
        pelican.neckBase.y + 4
      );
      c.closePath();
    },
    {
      baseFill: PALETTE.cream,
      strokeColors: [PALETTE.warmWhite, PALETTE.lemonPale, '#8bbbe0', PALETTE.lemon, PALETTE.cream],
      contourColor: '#102657',
      contourWidth: 2.9,
      bounds: { x0: pelican.neckMid.x - 14, x1: pelican.head.x + 12, y0: pelican.head.y, y1: pelican.neckBase.y + 8 },
      dabs: 28,
      angleBase: -1.35,
      seed: 1412,
    }
  );

  // 8. Radiant Cadmium-Yellow & Burnt-Orange Gular Pouch!
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
      c.bezierCurveTo(
        pelican.pouchCtrl1.x,
        pelican.pouchCtrl1.y,
        pelican.pouchCtrl2.x,
        pelican.pouchCtrl2.y,
        pelican.beakLowTip.x,
        pelican.beakLowTip.y
      );
      c.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
      c.closePath();
    },
    {
      baseFill: PALETTE.cadmium,
      strokeColors: [PALETTE.lemon, PALETTE.cadmium, PALETTE.chromeOrange, '#f8e678', '#d46316'],
      contourColor: '#132854',
      contourWidth: 2.8,
      bounds: {
        x0: pelican.beakLowBase.x,
        x1: pelican.beakLowTip.x,
        y0: pelican.beakLowBase.y - 6,
        y1: pelican.pouchCtrl1.y + 4,
      },
      dabs: 32,
      angleBase: 0.12,
      seed: 1425,
    }
  );

  // Upper Hooked Bill
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
      c.quadraticCurveTo(
        (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
        pelican.beakTopBase.y - 2,
        pelican.beakTip.x,
        pelican.beakTip.y
      );
      c.lineTo(pelican.beakHook.x, pelican.beakHook.y);
      c.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
      c.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
      c.closePath();
    },
    {
      baseFill: PALETTE.chromeOrange,
      strokeColors: [PALETTE.chromeOrange, PALETTE.cadmium, PALETTE.lemon, '#c95c16'],
      contourColor: '#132854',
      contourWidth: 2.7,
      bounds: {
        x0: pelican.beakTopBase.x,
        x1: pelican.beakHook.x + 2,
        y0: pelican.beakTopBase.y - 4,
        y1: pelican.beakHook.y + 2,
      },
      dabs: 20,
      angleBase: 0.08,
      seed: 1438,
    }
  );

  // 9. Head Crown + Wispy Impasto Crest + Expressive Starlit Eye
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.arc(pelican.head.x, pelican.head.y, 14.8, 0, Math.PI * 2);
    },
    {
      baseFill: PALETTE.warmWhite,
      strokeColors: [PALETTE.warmWhite, PALETTE.lemonPale, PALETTE.lemon, '#9ec8e8'],
      contourColor: '#102657',
      contourWidth: 2.9,
      bounds: { x0: pelican.head.x - 15, x1: pelican.head.x + 15, y0: pelican.head.y - 15, y1: pelican.head.y + 15 },
      dabs: 18,
      angleBase: -0.25,
      seed: 1450,
    }
  );
  impastoPolyline(
    ctx,
    [
      [pelican.crest[0].x, pelican.crest[0].y],
      [pelican.crest[1].x, pelican.crest[1].y],
    ],
    { color: PALETTE.lemon, thick: 4.2, step: 7, seed: 1452 }
  );
  impastoPolyline(
    ctx,
    [
      [pelican.crest[0].x - 1, pelican.crest[0].y + 4],
      [pelican.crest[2].x, pelican.crest[2].y],
    ],
    { color: PALETTE.skyPale, thick: 3.4, step: 7, seed: 1453 }
  );

  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.save();
  ctx.fillStyle = PALETTE.lemonPale;
  ctx.strokeStyle = '#0c1b42';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0c1b42';
  ctx.beginPath();
  ctx.arc(ex + 1.1, ey - 0.2, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + 1.8, ey - 1.1, 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 10. Near Wing (bold Post-Impressionist cream, cerulean & ultramarine flight strokes!)
  paintImpastoForm(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.wingNear.root.x - 17, pelican.wingNear.root.y + 4);
      c.quadraticCurveTo(
        pelican.wingNear.mid.x - 14,
        pelican.wingNear.mid.y + 16,
        pelican.wingNear.end.x + 2,
        pelican.wingNear.end.y + 3
      );
      c.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4);
      c.quadraticCurveTo(
        pelican.wingNear.root.x + 6,
        pelican.wingNear.root.y - 10,
        pelican.wingNear.root.x - 17,
        pelican.wingNear.root.y + 4
      );
      c.closePath();
    },
    {
      baseFill: '#e8e5d0',
      strokeColors: [PALETTE.cream, PALETTE.skyPale, '#5b92c8', PALETTE.lemon, '#2e5c96'],
      contourColor: '#102657',
      contourWidth: 3.0,
      bounds: {
        x0: pelican.wingNear.root.x - 18,
        x1: pelican.wingNear.end.x + 5,
        y0: pelican.wingNear.root.y - 11,
        y1: pelican.wingNear.mid.y + 17,
      },
      dabs: 34,
      angleBase: 0.22,
      seed: 1466,
    }
  );
  impastoPolyline(
    ctx,
    [
      [pelican.wingNear.root.x - 11, pelican.wingNear.root.y + 7],
      [pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 8],
    ],
    { color: PALETTE.prussian, thick: 3.4, step: 7, seed: 1470 }
  );

  // 11. Near Leg + Near Crank & Pedal
  drawImpastoLeg(pelican.legNear, false, 1480);
  impastoPolyline(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalNear.x, bike.pedalNear.y],
    ],
    { color: PALETTE.cerulean, thick: 3.8, step: 8, seed: 1488 }
  );
  ctx.save();
  ctx.fillStyle = PALETTE.midnight;
  ctx.strokeStyle = PALETTE.cadmium;
  ctx.lineWidth = 1.4;
  ctx.fillRect(bike.pedalNear.x - 6, bike.pedalNear.y - 2.2, 12, 4.4);
  ctx.strokeRect(bike.pedalNear.x - 6, bike.pedalNear.y - 2.2, 12, 4.4);
  ctx.restore();

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // Exact skeletal kinematics (`pose.wheelAngle` drives the entire starry cosmos!)
    const pose = computePelicanPose(globalT, { scale: 1.24 });
    const spin = pose.wheelAngle;

    // Bar-2 golden cosmic climax boost (localT 2.0..4.0s)
    const bar2Glow = smoothstep(1.5, 2.35, localT) * (1 - smoothstep(3.85, 4.75, localT));

    // 1. Baked coarse woven linen canvas + p5.brush `oil_impasto` & horizon-respecting impasto sky
    const skyBase = getBakedSkyBase(renderScale);
    ctx.drawImage(skyBase, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. CORE GAG — Monumental swirling starry vortices rotating in 1:1 lockstep with `pose.wheelAngle`!
    const vortexMain = getBakedVortexSprite('s12_vangogh_vortex_main_v3', VORTEX_MAIN.size, 3, 188911, renderScale, 1);
    const vortexSub = getBakedVortexSprite('s12_vangogh_vortex_sub_v3', VORTEX_SUB.size, 2, 188922, renderScale, -1);

    ctx.save();
    ctx.translate(VORTEX_MAIN.x, VORTEX_MAIN.y);
    ctx.rotate(spin * VORTEX_MAIN.dir);
    ctx.drawImage(vortexMain, -VORTEX_MAIN.size * 0.5, -VORTEX_MAIN.size * 0.5, VORTEX_MAIN.size, VORTEX_MAIN.size);
    ctx.restore();

    ctx.save();
    ctx.translate(VORTEX_SUB.x, VORTEX_SUB.y);
    ctx.rotate(spin * VORTEX_SUB.dir + 0.85);
    ctx.drawImage(vortexSub, -VORTEX_SUB.size * 0.5, -VORTEX_SUB.size * 0.5, VORTEX_SUB.size, VORTEX_SUB.size);
    ctx.restore();

    // 3. Live flowing Van Gogh sky wind ribbons advancing seamlessly with `pose.wheelAngle`
    drawDynamicSkyStreamers(ctx, spin, bar2Glow);

    // 4. Blazing upper-right Crescent Moon with concentric impasto halo rotating with `pose.wheelAngle`!
    const moonHalo = getBakedMoonHaloSprite(MOON_POS.size, renderScale);
    ctx.save();
    ctx.translate(MOON_POS.x, MOON_POS.y);
    ctx.rotate(spin);
    const moonPulseScale = 1 + beat.beatPulse * 0.03 + bar2Glow * 0.028;
    ctx.scale(moonPulseScale, moonPulseScale);
    ctx.drawImage(moonHalo, -MOON_POS.size * 0.5, -MOON_POS.size * 0.5, MOON_POS.size, MOON_POS.size);
    ctx.restore();
    drawCrescentMoonCore(ctx, MOON_POS.x, MOON_POS.y, beat.beatPulse);

    // 5. Seven radiant concentric-halo stars — every halo spinning in 1:1 lockstep with `pose.wheelAngle`!
    const starHaloA = getBakedStarHaloSprite('a', 180, 188931, renderScale);
    const starHaloB = getBakedStarHaloSprite('b', 180, 188932, renderScale);

    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      const sprite = s.variant === 'a' ? starHaloA : starHaloB;
      const pulse = 1 + beat.beatPulse * 0.045 + bar2Glow * 0.04;
      const drawSize = s.r * 2.15 * pulse;

      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(spin * s.rate + s.phase);
      ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();

      ctx.save();
      const coreR = s.coreR * (1 + beat.beatPulse * 0.08);
      ctx.fillStyle = s.warm > 0.45 ? PALETTE.cadmium : PALETTE.lemon;
      ctx.beginPath();
      ctx.arc(s.x, s.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.warmWhite;
      ctx.beginPath();
      ctx.arc(s.x - coreR * 0.14, s.y - coreR * 0.14, coreR * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Baked Saint-Rémy landscape (Alpilles mountains, olive groves, staggered village + church steeple,
    //    writhing flame-like dark cypress on left, organic cobbled road & sweeping hillside below ROAD_Y = 790)
    const landscape = getBakedLandscape(renderScale);
    ctx.drawImage(landscape, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 7. Live cozy window candle shimmer & flickering cypress flame tips
    drawLiveVillageAndCypress(ctx, globalT, beat.beatPulse);

    // 8. Golden-cerulean impasto starlight wakes spraying off the spinning bicycle wheels!
    drawStarlightWheelWake(ctx, pose, pelicanLocalX, ROAD_Y, bar2Glow);

    // 9. Era-native Post-Impressionist Thick Impasto Pelican & Bicycle riding along ROAD_Y = 790
    drawVanGoghPelican(ctx, pose, pelicanLocalX, ROAD_Y, bar2Glow);

    // 10. Subtle museum-varnish vignette grounding the canvas edges
    ctx.save();
    const vig = ctx.createRadialGradient(500, 470, 320, 500, 500, 730);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 11, 26, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);
    ctx.restore();

    // 11. Top-left deep Prussian-blue & gilded gallery plaque Era Title Card
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(13, 28, 60, 0.88)',
      border: 'rgba(240, 194, 84, 0.82)',
      accent: PALETTE.cadmium,
      titleColor: '#fdf6dc',
      subColor: 'rgba(245, 224, 152, 0.92)',
      cnFont: '700 31px "Songti SC", "STSong", serif',
      enFont: 'italic 600 17px "Georgia", serif',
      eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
      x: 34,
      y: 30,
    });
  },
};
