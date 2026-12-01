/**
 * Procedural tactile surface generators (paper, sandstone, plaster, film grain, scanlines).
 * Deterministic and resolution-aware.
 */

import { createRng, fbm2D } from './prng.js';

export function drawPaperTexture(ctx, w, h, opts = {}) {
  const {
    seed = 'paper',
    baseColor = '#f2ead8',
    warmTint = '#dfcfaf',
    fiberCount = 260,
    speckCount = 650,
    vignette = 0.18,
  } = opts;

  const rng = createRng(seed);

  // Warm archival paper base
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  // Soft cloudy tonal blotches (age patina)
  for (let i = 0; i < 24; i++) {
    const cx = rng.range(0, w);
    const cy = rng.range(0, h);
    const r = rng.range(w * 0.12, w * 0.35);
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, warmTint + '2e');
    grad.addColorStop(1, warmTint + '00');
    ctx.fillStyle = grad;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Subtle pulp fibers
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < fiberCount; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const len = rng.range(6, 26);
    const ang = rng.range(0, Math.PI * 2);
    const dark = rng.chance(0.55);
    ctx.strokeStyle = dark ? 'rgba(92, 74, 52, 0.085)' : 'rgba(255, 250, 240, 0.24)';
    ctx.lineWidth = rng.range(0.5, 1.4);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.35) * len * 0.5,
      y + Math.sin(ang + 0.35) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  // Fine mineral specks
  for (let i = 0; i < speckCount; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const r = rng.range(0.4, 1.5);
    ctx.fillStyle = rng.chance(0.7)
      ? `rgba(82, 65, 44, ${rng.range(0.03, 0.11).toFixed(3)})`
      : `rgba(170, 145, 110, ${rng.range(0.04, 0.12).toFixed(3)})`;
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();

  // Gentle edge vignette
  if (vignette > 0) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const g = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.35, cx, cy, Math.hypot(cx, cy));
    g.addColorStop(0, 'rgba(60, 42, 22, 0)');
    g.addColorStop(1, `rgba(60, 42, 22, ${vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}

export function drawSandstoneTexture(ctx, w, h, opts = {}) {
  const {
    seed = 4000,
    baseColor = '#c5925d',
    darkColor = '#84502b',
    lightColor = '#dfb887',
    cracks = 12,
  } = opts;

  const rng = createRng(seed);
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);

  // Smooth organic sedimentary sandstone strata (no blocky grid squares at 4K!)
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const sy = rng.range(-40, h + 40);
    const bandH = rng.range(16, 68);
    const isLight = i % 2 === 0;
    const g = ctx.createLinearGradient(0, sy - bandH, 0, sy + bandH);
    const col = isLight ? lightColor : darkColor;
    g.addColorStop(0, col + '00');
    g.addColorStop(0.5, col + (isLight ? '26' : '2c'));
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, sy - bandH);
    for (let x = 0; x <= w; x += 80) {
      const wave = (fbm2D(x * 0.004, i * 0.7, seed, 3) - 0.5) * 44;
      ctx.lineTo(x, sy - bandH + wave);
    }
    for (let x = w; x >= 0; x -= 80) {
      const wave = (fbm2D(x * 0.004, i * 0.7 + 1.3, seed, 3) - 0.5) * 44;
      ctx.lineTo(x, sy + bandH + wave);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Soft cloudy mineral patina patches
  for (let i = 0; i < 36; i++) {
    const cx = rng.range(0, w);
    const cy = rng.range(0, h);
    const r = rng.range(70, 230);
    const col = rng.chance(0.5) ? lightColor : darkColor;
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    rg.addColorStop(0, col + '28');
    rg.addColorStop(1, col + '00');
    ctx.fillStyle = rg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  ctx.restore();

  // Granular sandstone pits
  for (let i = 0; i < 1600; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const sz = rng.range(0.8, 2.8);
    ctx.fillStyle = rng.chance(0.55) ? 'rgba(58, 30, 14, 0.14)' : 'rgba(246, 224, 188, 0.13)';
    ctx.fillRect(x, y, sz, sz * rng.range(0.6, 1.4));
  }

  // Rock wall fissures
  ctx.save();
  ctx.lineCap = 'round';
  for (let c = 0; c < cracks; c++) {
    let x = rng.range(0, w);
    let y = rng.range(0, h);
    let ang = rng.range(-0.6, 0.6) + (rng.chance(0.5) ? 0 : Math.PI * 0.5);
    const segs = rng.int(8, 20);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      ang += rng.range(-0.35, 0.35);
      x += Math.cos(ang) * rng.range(12, 34);
      y += Math.sin(ang) * rng.range(12, 34);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(46, 23, 10, 0.28)';
    ctx.lineWidth = rng.range(1.0, 2.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242, 212, 168, 0.16)';
    ctx.lineWidth = 1;
    ctx.translate(1.2, 1.2);
    ctx.stroke();
    ctx.translate(-1.2, -1.2);
  }
  ctx.restore();
}

export function drawFilmGrain(ctx, w, h, frameSeed, intensity = 0.08) {
  const rng = createRng(`grain_${frameSeed}`);
  ctx.save();
  for (let i = 0; i < 420; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const s = rng.range(1, 3);
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(255,255,255,${(intensity * rng.float()).toFixed(3)})`
      : `rgba(0,0,0,${(intensity * 1.2 * rng.float()).toFixed(3)})`;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
}
