/**
 * Shared Chinese Ink-Wash Rendering Engine (水墨共享引擎)
 * Powers Scenes 3 (Han rubbing), 4 (Tang baimiao), 5 (Song shanshui),
 * 6 (Qingming jiehua & wash), and 9 (Bada Shanren xieyi).
 *
 * Provides Xuan paper & stone rubbing grounds, five-tone ink palette (墨分五色),
 * dry-brush flying-white (飞白), wet-edge bloom wash (晕染), calligraphic strokes,
 * and cinnabar seal stamps (印章).
 */

import { createRng, fbm2D } from './prng.js';
import { drawPaperTexture } from './textures.js';

export const INK_PALETTE = {
  jiao: '#12110f', // 焦墨
  nong: '#22201c', // 浓墨
  zhong: '#3c3933', // 重墨
  dan: '#6d685e', // 淡墨
  qing: '#a59f93', // 清墨
  xuan: '#efe7d6', // 宣纸本色
  xuanAged: '#e3d5b7', // 绢本/旧纸
  cinnabar: '#b63527', // 朱砂印泥
  mineralBlue: '#3c6273', // 石青
  mineralGreen: '#5a7a62', // 石绿
  ochre: '#9e6844', // 赭石
};

/**
 * Render authentic Xuan paper or aged Song/Tang silk ground.
 */
export function drawXuanPaper(ctx, w, h, opts = {}) {
  const {
    seed = 'xuan',
    aged = false,
    baseColor = aged ? INK_PALETTE.xuanAged : INK_PALETTE.xuan,
    warmTint = aged ? '#c4ae82' : '#d6c5a3',
    vignette = 0.14,
  } = opts;

  drawPaperTexture(ctx, w, h, {
    seed,
    baseColor,
    warmTint,
    fiberCount: 340,
    speckCount: 520,
    vignette,
  });

  // Subtle horizontal silk / laid-paper watermark lines
  const rng = createRng(`${seed}_laid`);
  ctx.save();
  ctx.strokeStyle = aged ? 'rgba(110, 86, 52, 0.045)' : 'rgba(130, 112, 82, 0.032)';
  ctx.lineWidth = 0.8;
  for (let y = 8; y < h; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y + rng.range(-0.6, 0.6));
    ctx.lineTo(w, y + rng.range(-0.6, 0.6));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Render Han stone-carving rubbing ground (黑底拓片质感).
 */
export function drawStoneRubbingGround(ctx, w, h, seed = 'han_stone') {
  const rng = createRng(seed);
  ctx.fillStyle = '#181715';
  ctx.fillRect(0, 0, w, h);

  // Stone pitting & ink-dabber cloud mottling
  const step = 10;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const n = fbm2D(x * 0.012, y * 0.012, 303, 4);
      if (n > 0.56) {
        ctx.fillStyle = `rgba(218, 210, 194, ${((n - 0.56) * 0.36).toFixed(3)})`;
        ctx.fillRect(x, y, step, step);
      } else if (n < 0.42) {
        ctx.fillStyle = `rgba(6, 6, 5, ${((0.42 - n) * 0.6).toFixed(3)})`;
        ctx.fillRect(x, y, step, step);
      }
    }
  }

  // Fine white stone speckles & chisel pockmarks
  for (let i = 0; i < 1400; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const rx = rng.range(0.6, 2.2);
    const ry = rng.range(0.5, 1.8);
    ctx.fillStyle = rng.chance(0.65)
      ? `rgba(226, 218, 200, ${rng.range(0.04, 0.16).toFixed(3)})`
      : `rgba(8, 8, 7, ${rng.range(0.15, 0.35).toFixed(3)})`;
    ctx.fillRect(x, y, rx, ry);
  }
}

/**
 * Organic ink-wash bloom (晕染) with feathered wet edge and pigment ring.
 */
export function drawInkWash(ctx, cx, cy, rx, ry, opts = {}) {
  const {
    color = INK_PALETTE.dan,
    alpha = 0.24,
    seed = 'wash',
    lobes = 22,
    roughness = 0.24,
    edgeRing = true,
  } = opts;

  const rng = createRng(seed);
  const pts = [];
  for (let i = 0; i < lobes; i++) {
    const ang = (i / lobes) * Math.PI * 2;
    const jitter = 1 + rng.range(-roughness, roughness);
    pts.push([cx + Math.cos(ang) * rx * jitter, cy + Math.sin(ang) * ry * jitter]);
  }

  const traceSmooth = (scale = 1) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[(i - 1 + pts.length) % pts.length];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const mx1 = cx + ((p0[0] + p1[0]) * 0.5 - cx) * scale;
      const my1 = cy + ((p0[1] + p1[1]) * 0.5 - cy) * scale;
      const mx2 = cx + ((p1[0] + p2[0]) * 0.5 - cx) * scale;
      const my2 = cy + ((p1[1] + p2[1]) * 0.5 - cy) * scale;
      const px = cx + (p1[0] - cx) * scale;
      const py = cy + (p1[1] - cy) * scale;
      if (i === 0) ctx.moveTo(mx1, my1);
      ctx.quadraticCurveTo(px, py, mx2, my2);
    }
    ctx.closePath();
  };

  ctx.save();
  // Three soft bleeding strata
  for (let layer = 0; layer < 3; layer++) {
    const s = 1.06 - layer * 0.08;
    traceSmooth(s);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha * (0.42 + layer * 0.22);
    ctx.fill();
  }

  // Subtle dried-ink pigment ring along outer border
  if (edgeRing) {
    traceSmooth(1.01);
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * 0.45;
    ctx.lineWidth = Math.max(1.2, Math.min(rx, ry) * 0.035);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Expressive calligraphic ink stroke supporting 5 traditional modes:
 * - 'baimiao': continuous iron-wire / orchid-leaf ink line with smooth pressure taper
 * - 'xieyi': bold expressive stroke with dry-brush flying-white (飞白) bristles
 * - 'shanshui': rough textured mountain contour stroke (皴笔)
 * - 'jiehua': crisp ruled architectural line with slight ink modulation
 * - 'rubbing': chiseled white relief line on dark stone
 */
export function drawInkStroke(ctx, points, opts = {}) {
  if (!points || points.length < 2) return;
  const {
    mode = 'baimiao',
    color = mode === 'rubbing' ? '#e7dfd0' : INK_PALETTE.nong,
    width = 3,
    alpha = 0.92,
    seed = 'stroke',
    dryness = mode === 'xieyi' ? 0.55 : mode === 'shanshui' ? 0.42 : 0.08,
    taperStart = true,
    taperEnd = true,
  } = opts;

  const rng = createRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (mode === 'jiehua') {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0], points[i][1]);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  const bristles = mode === 'xieyi' ? 6 : mode === 'shanshui' ? 4 : mode === 'rubbing' ? 2 : 1;

  for (let b = 0; b < bristles; b++) {
    const bFrac = bristles === 1 ? 0 : (b / (bristles - 1) - 0.5) * 2;
    const offsetMag = bFrac * width * 0.42;

    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const segLen = Math.hypot(dx, dy) || 1;
      const nx = -dy / segLen;
      const ny = dx / segLen;

      const u = (i + 0.5) / (points.length - 1);
      let pressure = 1;
      if (taperStart && u < 0.16) pressure *= 0.35 + (u / 0.16) * 0.65;
      if (taperEnd && u > 0.8) pressure *= 0.25 + ((1 - u) / 0.2) * 0.75;

      // Flying-white (飞白) bristle skips when dry
      if (b > 0 && rng.chance(dryness * (0.4 + u * 0.8))) {
        continue;
      }

      const jitter = mode === 'rubbing' ? rng.range(-0.9, 0.9) : rng.range(-0.35, 0.35);
      const ox = nx * (offsetMag + jitter);
      const oy = ny * (offsetMag + jitter);

      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * (b === 0 ? 1 : rng.range(0.35, 0.85));
      ctx.lineWidth = Math.max(
        0.7,
        (bristles === 1 ? width : width * rng.range(0.24, 0.56)) * pressure
      );
      ctx.beginPath();
      ctx.moveTo(p0[0] + ox, p0[1] + oy);
      ctx.lineTo(p1[0] + ox, p1[1] + oy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Traditional red cinnabar square seal stamp (朱文/白文印章).
 */
export function drawSealStamp(ctx, x, y, chars = '鹈鹕测试', opts = {}) {
  const { size = 44, style = 'baiwen', color = INK_PALETTE.cinnabar, seed = 'seal' } = opts;
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rng.range(-0.04, 0.04));

  const half = size * 0.5;
  if (style === 'baiwen') {
    // Solid red seal with carved white characters
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.86;
    ctx.beginPath();
    ctx.roundRect(-half, -half, size, size, 3);
    ctx.fill();
    ctx.fillStyle = '#f3ebd8';
  } else {
    // Red border + red characters (朱文)
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, size * 0.075);
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.roundRect(-half, -half, size, size, 3);
    ctx.stroke();
    ctx.fillStyle = color;
  }

  // Traditional 2x2 vertical seal layout (top-right, bottom-right, top-left, bottom-left)
  const list = Array.from(chars).slice(0, 4);
  const fs = size * 0.38;
  ctx.font = `700 ${fs}px "Songti SC", "STSong", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const offsets = [
    [size * 0.21, -size * 0.2],
    [size * 0.21, size * 0.21],
    [-size * 0.21, -size * 0.2],
    [-size * 0.21, size * 0.21],
  ];
  list.forEach((ch, idx) => {
    const [ox, oy] = offsets[idx];
    ctx.fillText(ch, ox, oy);
  });

  // Subtle carved stone wear chips
  ctx.fillStyle = '#efe7d6';
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 12; i++) {
    ctx.fillRect(rng.range(-half, half), rng.range(-half, half), rng.range(1, 2.2), rng.range(1, 2.2));
  }

  ctx.restore();
}
