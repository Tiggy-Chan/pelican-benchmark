/**
 * Scene 03: 汉画像石拓片 · Han Stone Rubbing (c. 100 CE, Eastern Han Wu Liang Shrine / Nanyang style)
 * Time span: 17.0 – 23.0 s (3 bars @ 120 BPM)
 *
 * Uses the shared Chinese Ink Engine (`src/kit/ink.js`):
 * `drawStoneRubbingGround`, `drawInkStroke` (`mode: 'rubbing'`), and `drawSealStamp`.
 *
 * Deep mottled ink-black carved limestone rubbing with chiseled white relief lines,
 * Eastern Han lozenge/sawtooth decorative borders, upper register billowing cloud-scrolls,
 * paired auspicious birds, solar emblem, celestial constellation, and stately Han twin
 * watchtowers (双阙). Along ROAD_Y = 790 marches an imperial Eastern Han chariot-and-horse
 * procession (车马出行图) stepping on the 120 BPM beat — with our stone-carved pelican-on-bicycle
 * seamlessly mixed right into the procession while the chariot dignitary turns his head to stare!
 * Strictly monochrome stone & ink except for the collector's cinnabar seal stamp (鹈鹕测试).
 */

import { BEAT_SEC, PANEL_SIZE, ROAD_Y, SCENES_META, lerp, smoothstep } from '../beat/timeline.js';
import {
  INK_PALETTE,
  bakeLayer,
  createRng,
  drawEraTitleCard,
  drawInkStroke,
  drawSealStamp,
  drawStoneRubbingGround,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[2];

const HAN = {
  inkBlack: '#171614',
  inkDeep: '#100f0d',
  inkGrey: '#2d2b28',
  stoneWhite: '#e7dfd0',
  reliefIvory: '#e5ddd0',
  paperAsh: '#bfb6a4',
  paperMuted: '#b5ac9a',
  cinnabar: INK_PALETTE.cinnabar, // #b63527 — used ONLY for the collector's seal stamp
};

// ---------------------------------------------------------------------------
// Curve sampling & Eastern Han stone-carving rubbing primitives
// ---------------------------------------------------------------------------

function sampleQuad(p0, p1, p2, steps = 10) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push([
      mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
      mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1],
    ]);
  }
  return pts;
}

function sampleCubic(p0, p1, p2, p3, steps = 12) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;
    pts.push([
      mt2 * mt * p0[0] + 3 * mt2 * t * p1[0] + 3 * mt * t2 * p2[0] + t2 * t * p3[0],
      mt2 * mt * p0[1] + 3 * mt2 * t * p1[1] + 3 * mt * t2 * p2[1] + t2 * t * p3[1],
    ]);
  }
  return pts;
}

function sampleArc(cx, cy, rx, ry, a0, a1, steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pts;
}

/**
 * Chiseled white-line stone-rubbing stroke via shared Ink Engine (`mode: 'rubbing'`).
 */
function rubStroke(ctx, pts, opts = {}) {
  const {
    color = HAN.stoneWhite,
    width = 2.6,
    alpha = 0.92,
    seed = 'han_rub',
    taperStart = false,
    taperEnd = false,
    dryness = 0.09,
  } = opts;
  drawInkStroke(ctx, pts, {
    mode: 'rubbing',
    color,
    width,
    alpha,
    seed,
    dryness,
    taperStart,
    taperEnd,
  });
}

/**
 * Render an Eastern Han shallow-relief carved silhouette:
 * 1) Opaque deep-ink stone mask so background/underlying strokes stay cleanly occluded.
 * 2) Mottled pale stone-relief wash (`#e5ddd0` / `#bfb6a4`) clipped inside the silhouette.
 * 3) Deterministic ink-dabber pitting speckles + optional parallel Han diagonal chisel hatching.
 */
function drawReliefBody(ctx, traceFn, bounds, opts = {}) {
  const {
    reliefColor = HAN.reliefIvory,
    reliefAlpha = 0.25,
    maskColor = HAN.inkBlack,
    seed = 'relief',
    hatch = false,
    hatchSpacing = 6.5,
    hatchAngle = -0.58,
    hatchAlpha = 0.42,
    hatchWidth = 1.15,
    pitting = 26,
  } = opts;

  const [bx, by, bw, bh] = bounds;
  const rng = createRng(seed);

  ctx.save();
  traceFn(ctx);
  if (maskColor) {
    ctx.fillStyle = maskColor;
    ctx.fill();
  }

  ctx.save();
  ctx.clip();

  // Soft mottled shallow-relief pale stone tone
  if (reliefAlpha > 0) {
    ctx.fillStyle = reliefColor;
    ctx.globalAlpha = reliefAlpha;
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);

    // Subtle uneven ink-dabber clouds across the flat carved surface
    for (let i = 0; i < 6; i++) {
      const cx = bx + rng.range(0, bw);
      const cy = by + rng.range(0, bh);
      const rad = rng.range(Math.min(bw, bh) * 0.16, Math.max(bw, bh) * 0.34);
      ctx.fillStyle = rng.chance(0.55) ? HAN.inkBlack : HAN.stoneWhite;
      ctx.globalAlpha = rng.range(0.05, 0.14);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Classic Eastern Han parallel diagonal incised chisel hatching (平行斜线阴刻纹)
  if (hatch) {
    ctx.strokeStyle = HAN.stoneWhite;
    ctx.globalAlpha = hatchAlpha;
    ctx.lineWidth = hatchWidth;
    ctx.lineCap = 'round';
    const cosA = Math.cos(hatchAngle);
    const sinA = Math.sin(hatchAngle);
    const diag = Math.hypot(bw, bh) + 20;
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.5;
    for (let d = -diag * 0.6; d <= diag * 0.6; d += hatchSpacing) {
      const ox = cx - sinA * d;
      const oy = cy + cosA * d;
      const j = rng.range(-0.6, 0.6);
      ctx.beginPath();
      ctx.moveTo(ox - cosA * diag * 0.55, oy - sinA * diag * 0.55 + j);
      ctx.lineTo(ox + cosA * diag * 0.55, oy + sinA * diag * 0.55 + j);
      ctx.stroke();
    }
  }

  // Fine limestone pitting & rubbing speckling
  for (let i = 0; i < pitting; i++) {
    const px = bx + rng.range(0, bw);
    const py = by + rng.range(0, bh);
    ctx.fillStyle = rng.chance(0.65) ? HAN.inkDeep : HAN.stoneWhite;
    ctx.globalAlpha = rng.range(0.08, 0.28);
    ctx.fillRect(px, py, rng.range(0.9, 2.4), rng.range(0.8, 2.0));
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw a Han-style spiral cloud-scroll puff (蹄下卷云 / 车轮祥云) carved in pale stone relief.
 */
function drawMiniCloudPuff(ctx, x, y, scale, alpha, seed) {
  if (alpha <= 0.03) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  const curlPts = sampleCubic([-20, 2], [-8, -11], [9, -11], [15, -2], 9);
  rubStroke(ctx, curlPts, { color: HAN.stoneWhite, width: 2.1, alpha: 0.82, seed: `${seed}_a`, taperEnd: true });

  const innerSpiral = sampleArc(9, -1, 5.8, 4.6, -0.3, Math.PI * 1.4, 9);
  rubStroke(ctx, innerSpiral, { color: HAN.paperAsh, width: 1.5, alpha: 0.75, seed: `${seed}_b` });

  const tailPts = sampleQuad([-20, 2], [-28, 5], [-36, 0], 6);
  rubStroke(ctx, tailPts, { color: HAN.paperAsh, width: 1.5, alpha: 0.6, seed: `${seed}_c`, taperEnd: true });

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Baked Eastern Han Stone Rubbing Background (Borders, Clouds, Birds, 双阙)
// ---------------------------------------------------------------------------

/**
 * Draw a horizontal Han diamond-lozenge frieze (菱形连纹带).
 */
function drawLozengeBand(ctx, y0, height, cellW, seed) {
  const cy = y0 + height * 0.5;
  const halfH = height * 0.44;
  const rng = createRng(seed);

  ctx.save();
  for (let x = -cellW * 0.5; x < PANEL_SIZE + cellW; x += cellW) {
    const cx = x + cellW * 0.5;
    const hw = cellW * 0.48;

    ctx.fillStyle = HAN.reliefIvory;
    ctx.globalAlpha = rng.range(0.08, 0.17);
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfH * 0.62);
    ctx.lineTo(cx + hw * 0.62, cy);
    ctx.lineTo(cx, cy + halfH * 0.62);
    ctx.lineTo(cx - hw * 0.62, cy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = HAN.stoneWhite;
    ctx.globalAlpha = rng.range(0.64, 0.86);
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfH);
    ctx.lineTo(cx + hw, cy);
    ctx.lineTo(cx, cy + halfH);
    ctx.lineTo(cx - hw, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = HAN.paperAsh;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, cy - halfH * 0.5);
    ctx.lineTo(cx + hw * 0.5, cy);
    ctx.lineTo(cx, cy + halfH * 0.5);
    ctx.lineTo(cx - hw * 0.5, cy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = HAN.stoneWhite;
    ctx.globalAlpha = 0.74;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw a horizontal Han sawtooth / chevron band (锯齿纹带).
 */
function drawSawtoothBand(ctx, y0, height, toothW, invert, seed) {
  const rng = createRng(seed);
  ctx.save();
  const baseY = invert ? y0 : y0 + height;
  const tipY = invert ? y0 + height : y0;

  for (let x = 0; x < PANEL_SIZE + toothW; x += toothW) {
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + toothW * 0.5, tipY);
    ctx.lineTo(x + toothW, baseY);
    ctx.closePath();

    ctx.fillStyle = HAN.reliefIvory;
    ctx.globalAlpha = rng.range(0.16, 0.28);
    ctx.fill();

    ctx.strokeStyle = HAN.stoneWhite;
    ctx.globalAlpha = rng.range(0.56, 0.78);
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw billowing, calligraphic Eastern Han swirling cloud-scroll ribbons (汉代连绵卷云气纹)
 * with bold spiral volute heads (如意云头) and sinuous vapor tendrils.
 */
function drawHanCloudScroll(ctx, cx, cy, scale, flipX, seed, alphaMul = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * flipX, scale);
  ctx.globalAlpha = alphaMul;

  // Sweeping upper & lower undulating ribbon contours enclosing mottled pale stone relief
  const topEdge = sampleCubic([-168, 16], [-92, -40], [18, 36], [156, -18], 24);
  const botEdge = sampleCubic([-152, 28], [-82, -16], [16, 52], [138, -2], 22);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(topEdge[0][0], topEdge[0][1]);
  for (let i = 1; i < topEdge.length; i++) ctx.lineTo(topEdge[i][0], topEdge[i][1]);
  for (let i = botEdge.length - 1; i >= 0; i--) ctx.lineTo(botEdge[i][0], botEdge[i][1]);
  ctx.closePath();
  ctx.fillStyle = HAN.reliefIvory;
  ctx.globalAlpha = 0.16 * alphaMul;
  ctx.fill();
  ctx.restore();

  rubStroke(ctx, topEdge, { color: HAN.stoneWhite, width: 2.6, alpha: 0.78 * alphaMul, seed: `${seed}_m`, taperStart: true, taperEnd: true });
  rubStroke(ctx, botEdge, { color: HAN.paperAsh, width: 1.75, alpha: 0.62 * alphaMul, seed: `${seed}_s`, taperStart: true, taperEnd: true });

  // Four lush Han cloud volute spiral heads (云头涡卷) branching organically off the sweeping wave
  const curls = [
    [-112, -4, 24, 18, -Math.PI * 0.25, Math.PI * 1.55, 1],
    [-34, -18, 28, 20, -Math.PI * 0.35, Math.PI * 1.65, 1],
    [42, 22, 27, 19, Math.PI * 0.65, Math.PI * 2.55, -1],
    [118, -14, 22, 16, -Math.PI * 0.3, Math.PI * 1.45, 1],
  ];
  curls.forEach(([vx, vy, rx, ry, a0, a1], idx) => {
    // Subtle mottled pale stone glow inside each spiral volute head
    ctx.save();
    ctx.fillStyle = HAN.reliefIvory;
    ctx.globalAlpha = 0.15 * alphaMul;
    ctx.beginPath();
    ctx.ellipse(vx, vy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const spiral = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = a0 + (a1 - a0) * u;
      const shrink = 1 - u * 0.66;
      spiral.push([vx + Math.cos(a) * rx * shrink, vy + Math.sin(a) * ry * shrink]);
    }
    rubStroke(ctx, spiral, { color: HAN.stoneWhite, width: 2.3, alpha: 0.8 * alphaMul, seed: `${seed}_c${idx}`, taperEnd: true });
  });

  // Sweeping Han cloud-vapor tail plumes (飘逸云尾)
  rubStroke(ctx, sampleCubic([-76, -18], [-38, -46], [8, -42], [44, -22], 12), {
    color: HAN.paperAsh,
    width: 1.65,
    alpha: 0.6 * alphaMul,
    seed: `${seed}_w1`,
    taperStart: true,
    taperEnd: true,
  });
  rubStroke(ctx, sampleCubic([-6, 26], [36, 48], [84, 44], [124, 20], 12), {
    color: HAN.paperAsh,
    width: 1.65,
    alpha: 0.6 * alphaMul,
    seed: `${seed}_w2`,
    taperStart: true,
    taperEnd: true,
  });

  ctx.restore();
}

/**
 * Draw an Eastern Han carved constellation motif (汉代连星宿纹 — connected circular stars).
 */
function drawHanConstellation(ctx, stars, seed) {
  ctx.save();
  for (let i = 0; i < stars.length - 1; i++) {
    rubStroke(ctx, [stars[i], stars[i + 1]], {
      color: HAN.paperAsh,
      width: 1.1,
      alpha: 0.44,
      seed: `${seed}_l${i}`,
    });
  }
  stars.forEach(([sx, sy], i) => {
    ctx.fillStyle = HAN.inkBlack;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    rubStroke(ctx, sampleArc(sx, sy, 4.2, 4.2, 0, Math.PI * 2, 10), {
      color: HAN.stoneWhite,
      width: 1.5,
      alpha: 0.72,
      seed: `${seed}_s${i}`,
    });
  });
  ctx.restore();
}

/**
 * Draw an Eastern Han flying auspicious bird (简笔朱雀 / 鸿雁) with parallel wing hatching.
 */
function drawHanAuspiciousBird(ctx, cx, cy, scale, rot, seed) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-42, 4);
      c.quadraticCurveTo(-18, -14, 16, -8);
      c.quadraticCurveTo(32, -16, 44, -18);
      c.lineTo(54, -15);
      c.lineTo(42, -9);
      c.quadraticCurveTo(26, 2, 10, 10);
      c.quadraticCurveTo(-16, 14, -42, 4);
      c.closePath();
    },
    [-46, -24, 104, 42],
    { reliefAlpha: 0.3, seed: `${seed}_body`, hatch: true, hatchSpacing: 6.5, hatchAlpha: 0.36, pitting: 14 }
  );

  // Upper soaring wing (swept upward with Han diagonal hatching)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-6, -4);
      c.bezierCurveTo(-24, -34, -44, -44, -64, -36);
      c.quadraticCurveTo(-40, -16, -26, -6);
      c.closePath();
    },
    [-66, -46, 66, 46],
    { reliefAlpha: 0.36, seed: `${seed}_wingU`, hatch: true, hatchSpacing: 5.4, hatchAngle: -0.78, hatchAlpha: 0.56, pitting: 10 }
  );

  // Lower trailing wing
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(4, 6);
      c.bezierCurveTo(-10, 26, -26, 36, -44, 34);
      c.quadraticCurveTo(-24, 20, -12, 8);
      c.closePath();
    },
    [-48, 4, 58, 36],
    { reliefAlpha: 0.24, seed: `${seed}_wingL`, hatch: true, hatchSpacing: 5.4, hatchAngle: 0.65, hatchAlpha: 0.44, pitting: 8 }
  );

  rubStroke(ctx, sampleQuad([-42, 4], [-14, -14], [18, -8], 10), { width: 2.3, seed: `${seed}_o1` });
  rubStroke(ctx, sampleQuad([18, -8], [34, -18], [54, -15], 8), { width: 2.2, seed: `${seed}_o2`, taperEnd: true });
  rubStroke(ctx, sampleQuad([46, -12], [22, 8], [-42, 4], 12), { width: 2.1, seed: `${seed}_o3` });
  rubStroke(ctx, sampleCubic([-6, -4], [-24, -34], [-44, -44], [-64, -36], 10), { width: 2.3, seed: `${seed}_o4` });
  rubStroke(ctx, sampleQuad([-64, -36], [-40, -16], [-22, -4], 8), { width: 1.9, seed: `${seed}_o5` });
  rubStroke(ctx, sampleCubic([4, 6], [-10, 26], [-26, 36], [-44, 34], 10), { width: 2.0, seed: `${seed}_o6` });

  // Flowing twin phoenix/crane tail plumes + head crest
  rubStroke(ctx, sampleCubic([-40, 4], [-68, 0], [-86, -12], [-104, -6], 10), { width: 1.9, alpha: 0.84, seed: `${seed}_t1`, taperEnd: true });
  rubStroke(ctx, sampleCubic([-38, 7], [-66, 14], [-82, 22], [-98, 16], 10), { width: 1.7, alpha: 0.74, seed: `${seed}_t2`, taperEnd: true });
  rubStroke(ctx, sampleQuad([36, -17], [28, -28], [16, -29], 6), { width: 1.6, alpha: 0.82, seed: `${seed}_cr`, taperEnd: true });

  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.arc(38, -14, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw Eastern Han Solar Disc with Three-Legged Crow silhouette (金乌日轮).
 */
function drawHanSunEmblem(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = HAN.reliefIvory;
  ctx.globalAlpha = 0.16;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  rubStroke(ctx, sampleArc(0, 0, r, r, 0, Math.PI * 2, 24), { width: 2.4, alpha: 0.86, seed: 'sun_outer' });
  rubStroke(ctx, sampleArc(0, 0, r * 0.78, r * 0.78, 0, Math.PI * 2, 20), { color: HAN.paperAsh, width: 1.4, alpha: 0.64, seed: 'sun_inner' });

  rubStroke(ctx, sampleQuad([-11, 3], [-2, -6], [10, -4], 7), { width: 1.8, alpha: 0.84, seed: 'crow_b' });
  rubStroke(ctx, sampleQuad([-3, -2], [-10, -13], [-14, -9], 6), { width: 1.6, alpha: 0.78, seed: 'crow_w1' });
  rubStroke(ctx, sampleQuad([1, -2], [8, -13], [13, -8], 6), { width: 1.6, alpha: 0.78, seed: 'crow_w2' });
  rubStroke(ctx, [[0, 2], [-3, 10]], { width: 1.2, alpha: 0.72, seed: 'crow_l1' });
  rubStroke(ctx, [[3, 2], [4, 10]], { width: 1.2, alpha: 0.72, seed: 'crow_l2' });

  ctx.restore();
}

/**
 * Draw Eastern Han Twin Watchtowers (汉代双阙 — Mother Tower 母阙 + Child Tower 子阙)
 * standing proudly on the right side of the upper register (`baseY = 462`).
 */
function drawHanTwinWatchtowers(ctx, baseX, baseY) {
  ctx.save();
  ctx.translate(baseX, baseY);

  const drawQueTower = (tx, bodyW, bodyH, roofW, roofH, isMother, seed) => {
    ctx.save();
    ctx.translate(tx, 0);

    // 1) Stepped carved stone plinth (阙基)
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.rect(-bodyW * 0.66, -24, bodyW * 1.32, 24);
        c.rect(-bodyW * 0.56, -40, bodyW * 1.12, 16);
      },
      [-bodyW * 0.7, -42, bodyW * 1.4, 44],
      { reliefAlpha: 0.25, seed: `${seed}_base`, pitting: 16 }
    );
    rubStroke(ctx, [[-bodyW * 0.66, 0], [-bodyW * 0.66, -24], [bodyW * 0.66, -24], [bodyW * 0.66, 0]], { width: 2.3, seed: `${seed}_b1` });
    rubStroke(ctx, [[-bodyW * 0.56, -24], [-bodyW * 0.56, -40], [bodyW * 0.56, -40], [bodyW * 0.56, -24]], { width: 2.1, seed: `${seed}_b2` });

    // 2) Tapered stone shaft (阙身) with incised pilasters & geometric panels
    const topY = -40 - bodyH;
    const topHalf = bodyW * 0.44;
    const botHalf = bodyW * 0.5;
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(-botHalf, -40);
        c.lineTo(-topHalf, topY);
        c.lineTo(topHalf, topY);
        c.lineTo(botHalf, -40);
        c.closePath();
      },
      [-botHalf - 2, topY - 2, botHalf * 2 + 4, bodyH + 4],
      { reliefAlpha: 0.2, seed: `${seed}_shaft`, hatch: true, hatchSpacing: 11, hatchAngle: 1.57, hatchAlpha: 0.18, pitting: 24 }
    );
    rubStroke(ctx, [[-botHalf, -40], [-topHalf, topY], [topHalf, topY], [botHalf, -40]], { width: 2.4, seed: `${seed}_sh` });

    const midY = -40 - bodyH * 0.52;
    rubStroke(ctx, [[-topHalf * 0.68, topY + 18], [topHalf * 0.68, topY + 18], [topHalf * 0.68, midY + 16], [-topHalf * 0.68, midY + 16], [-topHalf * 0.68, topY + 18]], {
      color: HAN.paperAsh,
      width: 1.6,
      alpha: 0.72,
      seed: `${seed}_pan1`,
    });
    const panCY = (topY + 18 + midY + 16) * 0.5;
    rubStroke(ctx, [[0, topY + 26], [topHalf * 0.5, panCY], [0, midY + 8], [-topHalf * 0.5, panCY], [0, topY + 26]], {
      color: HAN.stoneWhite,
      width: 1.4,
      alpha: 0.66,
      seed: `${seed}_dia`,
    });
    rubStroke(ctx, [[-topHalf * 0.45, -40], [-topHalf * 0.45, -40 - bodyH * 0.34], [topHalf * 0.45, -40 - bodyH * 0.34], [topHalf * 0.45, -40]], {
      color: HAN.paperAsh,
      width: 1.6,
      alpha: 0.68,
      seed: `${seed}_door`,
    });

    // 3) Stepped Han Dougong bracket layer (斗拱层)
    const brkY = topY - 22;
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(-topHalf - 16, brkY);
        c.lineTo(topHalf + 16, brkY);
        c.lineTo(topHalf + 4, topY);
        c.lineTo(-topHalf - 4, topY);
        c.closePath();
      },
      [-topHalf - 18, brkY - 2, (topHalf + 18) * 2, 26],
      { reliefAlpha: 0.28, seed: `${seed}_brk`, pitting: 10 }
    );
    rubStroke(ctx, [[-topHalf - 16, brkY], [topHalf + 16, brkY]], { width: 2.3, seed: `${seed}_bk1` });
    rubStroke(ctx, [[-topHalf - 10, brkY + 10], [topHalf + 10, brkY + 10]], { color: HAN.paperAsh, width: 1.8, seed: `${seed}_bk2` });
    const blocks = isMother ? [-topHalf - 8, -topHalf * 0.42, topHalf * 0.42, topHalf + 8] : [-topHalf - 6, 0, topHalf + 6];
    blocks.forEach((bx, i) => {
      rubStroke(ctx, [[bx, brkY], [bx, topY]], { color: HAN.stoneWhite, width: 2.0, seed: `${seed}_bl${i}` });
    });

    // 4) Flaring Eastern Han Hip-and-Gable Tiled Roof (庑殿顶) with cylindrical tile ribs (筒瓦)
    const eaveY = brkY - 2;
    const ridgeY = eaveY - roofH;
    const ridgeHalf = roofW * 0.25;
    const eaveHalf = roofW * 0.5;
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(-eaveHalf, eaveY + 4);
        c.quadraticCurveTo(-eaveHalf * 0.55, eaveY - roofH * 0.36, -ridgeHalf, ridgeY);
        c.lineTo(ridgeHalf, ridgeY);
        c.quadraticCurveTo(eaveHalf * 0.55, eaveY - roofH * 0.36, eaveHalf, eaveY + 4);
        c.quadraticCurveTo(0, eaveY - 4, -eaveHalf, eaveY + 4);
        c.closePath();
      },
      [-eaveHalf - 4, ridgeY - 4, roofW + 8, roofH + 14],
      { reliefAlpha: 0.35, seed: `${seed}_roof`, pitting: 18 }
    );

    rubStroke(ctx, sampleQuad([-eaveHalf - 4, eaveY + 2], [-eaveHalf * 0.52, eaveY - roofH * 0.32], [-ridgeHalf, ridgeY], 9), { width: 2.6, seed: `${seed}_rL` });
    rubStroke(ctx, sampleQuad([eaveHalf + 4, eaveY + 2], [eaveHalf * 0.52, eaveY - roofH * 0.32], [ridgeHalf, ridgeY], 9), { width: 2.6, seed: `${seed}_rR` });
    rubStroke(ctx, [[-ridgeHalf - 5, ridgeY - 2], [ridgeHalf + 5, ridgeY - 2]], { width: 3.0, seed: `${seed}_ridge` });
    rubStroke(ctx, [[-eaveHalf - 4, eaveY + 3], [eaveHalf + 4, eaveY + 3]], { width: 2.4, seed: `${seed}_eave` });

    const tileCols = isMother ? 9 : 7;
    for (let i = 1; i < tileCols; i++) {
      const u = i / tileCols;
      const rx = lerp(-ridgeHalf, ridgeHalf, u);
      const ex = lerp(-eaveHalf + 8, eaveHalf - 8, u);
      rubStroke(ctx, [[rx, ridgeY + 2], [ex, eaveY + 1]], { color: HAN.paperAsh, width: 1.35, alpha: 0.72, seed: `${seed}_t${i}` });
    }

    rubStroke(ctx, sampleQuad([-ridgeHalf, ridgeY - 2], [-ridgeHalf - 9, ridgeY - 12], [-ridgeHalf - 3, ridgeY - 17], 6), { width: 2.1, seed: `${seed}_fL` });
    rubStroke(ctx, sampleQuad([ridgeHalf, ridgeY - 2], [ridgeHalf + 9, ridgeY - 12], [ridgeHalf + 3, ridgeY - 17], 6), { width: 2.1, seed: `${seed}_fR` });

    // Perched roof phoenix (阙顶朱雀) atop Mother Tower!
    if (isMother) {
      const py = ridgeY - 4;
      rubStroke(ctx, sampleQuad([-8, py], [-2, py - 14], [10, py - 24], 7), { width: 2.1, seed: `${seed}_ph1` });
      rubStroke(ctx, sampleQuad([10, py - 24], [18, py - 27], [22, py - 23], 5), { width: 1.8, seed: `${seed}_ph2` });
      rubStroke(ctx, sampleCubic([-5, py - 8], [-18, py - 24], [-30, py - 18], [-34, py - 6], 8), { width: 1.9, seed: `${seed}_ph3`, taperEnd: true });
      rubStroke(ctx, sampleQuad([-2, py - 11], [-14, py - 32], [-22, py - 26], 6), { width: 1.7, seed: `${seed}_ph4` });
    }

    ctx.restore();
  };

  // Connected low stone screen wall between Mother & Child watchtowers
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.rect(-108, -74, 108, 74);
    },
    [-110, -76, 112, 78],
    { reliefAlpha: 0.14, seed: 'que_wall', pitting: 14 }
  );
  rubStroke(ctx, [[-105, -74], [5, -74]], { color: HAN.paperAsh, width: 2.0, seed: 'que_wallTop' });

  drawQueTower(-92, 54, 128, 104, 34, false, 'child_que');
  drawQueTower(18, 76, 196, 148, 48, true, 'mother_que');

  ctx.restore();
}

/**
 * Draw Eastern Han vertical stone cartouche inscription (榜题) — 「车马出行图」.
 */
function drawHanCartouche(ctx, cx, topY, chars, seed) {
  const w = 36;
  const h = chars.length * 29 + 20;
  ctx.save();
  ctx.translate(cx, topY);

  ctx.fillStyle = HAN.inkDeep;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(-w * 0.5, 0, w, h);
  ctx.globalAlpha = 1;

  rubStroke(ctx, [[-w * 0.5, 0], [w * 0.5, 0], [w * 0.5, h], [-w * 0.5, h], [-w * 0.5, 0]], {
    color: HAN.stoneWhite,
    width: 2.0,
    alpha: 0.84,
    seed: `${seed}_frame`,
  });
  rubStroke(ctx, [[-w * 0.5 + 4, 4], [w * 0.5 - 4, 4], [w * 0.5 - 4, h - 4], [-w * 0.5 + 4, h - 4], [-w * 0.5 + 4, 4]], {
    color: HAN.paperAsh,
    width: 1.0,
    alpha: 0.54,
    seed: `${seed}_inner`,
  });

  ctx.fillStyle = HAN.stoneWhite;
  ctx.globalAlpha = 0.88;
  ctx.font = '700 22px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  Array.from(chars).forEach((ch, idx) => {
    ctx.fillText(ch, 0, 24 + idx * 29);
  });

  const rng = createRng(`${seed}_wear`);
  ctx.fillStyle = HAN.inkBlack;
  ctx.globalAlpha = 0.34;
  for (let i = 0; i < 24; i++) {
    ctx.fillRect(rng.range(-w * 0.4, w * 0.4), rng.range(6, h - 6), rng.range(0.8, 2.0), rng.range(0.8, 1.8));
  }

  ctx.restore();
}

/**
 * Draw carved Han wave-scrolls & auspicious swimming carp (水波游鱼基座) in the lower plinth.
 */
function drawLowerWaveFishFrieze(ctx, y0, height) {
  const cy = y0 + height * 0.54;
  ctx.save();

  for (let x = 20; x < PANEL_SIZE; x += 62) {
    const wave = sampleCubic([x - 28, cy + 12], [x - 10, cy - 18], [x + 14, cy - 16], [x + 26, cy + 4], 9);
    rubStroke(ctx, wave, { color: HAN.paperAsh, width: 1.8, alpha: 0.64, seed: `lw_${x}` });
    const crest = sampleArc(x + 6, cy - 4, 6.5, 5.5, -0.4, Math.PI * 1.25, 7);
    rubStroke(ctx, crest, { color: HAN.stoneWhite, width: 1.5, alpha: 0.62, seed: `lc_${x}` });
  }

  const fishPositions = [180, 502, 824];
  fishPositions.forEach((fx, idx) => {
    ctx.save();
    ctx.translate(fx, cy - 2);
    ctx.scale(0.95, 0.95);

    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(32, 0);
        c.quadraticCurveTo(10, -14, -22, -4);
        c.lineTo(-38, -13);
        c.lineTo(-31, 0);
        c.lineTo(-38, 13);
        c.lineTo(-22, 4);
        c.quadraticCurveTo(10, 14, 32, 0);
        c.closePath();
      },
      [-40, -16, 74, 32],
      { reliefAlpha: 0.3, seed: `fish_${idx}`, hatch: true, hatchSpacing: 6, hatchAngle: -0.65, hatchAlpha: 0.44, pitting: 8 }
    );

    rubStroke(ctx, sampleQuad([32, 0], [10, -14], [-22, -4], 8), { width: 2.0, seed: `fo1_${idx}` });
    rubStroke(ctx, sampleQuad([32, 0], [10, 14], [-22, 4], 8), { width: 2.0, seed: `fo2_${idx}` });
    rubStroke(ctx, [[-22, -4], [-38, -13], [-31, 0], [-38, 13], [-22, 4]], { width: 1.8, seed: `fo3_${idx}` });
    rubStroke(ctx, sampleArc(14, 0, 5, 8, -1.2, 1.2, 6), { color: HAN.stoneWhite, width: 1.4, seed: `fg_${idx}` });
    ctx.fillStyle = HAN.stoneWhite;
    ctx.beginPath();
    ctx.arc(21, -2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  ctx.restore();
}

/**
 * Bake the static Eastern Han stone-carving rubbing slab at native renderScale.
 */
function getHanBackground(renderScale) {
  return bakeLayer('s03_han_stone_rubbing_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
    // 1. Shared Ink Engine black stone-rubbing ground
    drawStoneRubbingGround(bctx, w, h, 's03_han_stone_100ce');

    const rng = createRng('s03_han_chisel_patina');

    // 2. Subtle hand-chiseled vertical/oblique stone-dressing striations (剔地细凿纹)
    bctx.save();
    bctx.strokeStyle = HAN.stoneWhite;
    bctx.lineWidth = 0.85;
    for (let i = 0; i < 720; i++) {
      const sx = rng.range(0, w);
      const sy = rng.range(54, 790);
      const len = rng.range(12, 34);
      const tilt = rng.range(-0.14, 0.14);
      bctx.globalAlpha = rng.range(0.022, 0.058);
      bctx.beginPath();
      bctx.moveTo(sx, sy);
      bctx.lineTo(sx + tilt * len, sy + len);
      bctx.stroke();
    }

    // Soft organic ink-dabber cloud pressure variations (拓包扑墨浓淡)
    for (let i = 0; i < 18; i++) {
      const cx = rng.range(40, w - 40);
      const cy = rng.range(60, h - 60);
      const rad = rng.range(70, 175);
      const grad = bctx.createRadialGradient(cx, cy, 8, cx, cy, rad);
      if (rng.chance(0.5)) {
        grad.addColorStop(0, 'rgba(225, 217, 200, 0.055)');
        grad.addColorStop(1, 'rgba(225, 217, 200, 0)');
      } else {
        grad.addColorStop(0, 'rgba(5, 5, 4, 0.18)');
        grad.addColorStop(1, 'rgba(5, 5, 4, 0)');
      }
      bctx.fillStyle = grad;
      bctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    bctx.restore();

    // 3. Weathered limestone slab vertical seam & subtle antique fissures (石板拼缝裂纹)
    const seamPts = [];
    for (let y = 0; y <= h; y += 22) {
      seamPts.push([652 + Math.sin(y * 0.024) * 3.2 + rng.range(-1.4, 1.4), y]);
    }
    rubStroke(bctx, seamPts, { color: HAN.paperMuted, width: 1.4, alpha: 0.24, seed: 'slab_seam' });
    rubStroke(
      bctx,
      [
        [118, 464],
        [136, 434],
        [148, 396],
        [142, 358],
        [162, 318],
      ],
      { color: HAN.paperMuted, width: 1.1, alpha: 0.2, seed: 'stone_crack', taperEnd: true }
    );

    // 4. Top Han Decorative Border (y = 0..56)
    rubStroke(bctx, [[0, 10], [w, 10]], { width: 2.4, alpha: 0.78, seed: 'top_l1' });
    rubStroke(bctx, [[0, 15], [w, 15]], { color: HAN.paperAsh, width: 1.3, alpha: 0.64, seed: 'top_l2' });
    drawLozengeBand(bctx, 16, 22, 36, 'top_loz');
    rubStroke(bctx, [[0, 39], [w, 39]], { color: HAN.paperAsh, width: 1.4, alpha: 0.68, seed: 'top_l3' });
    drawSawtoothBand(bctx, 40, 11, 20, true, 'top_saw');
    rubStroke(bctx, [[0, 53], [w, 53]], { width: 2.3, alpha: 0.84, seed: 'top_l4' });

    // 5. Upper Celestial Register (y = 56..462): Sun, Constellation, Billowing Cloud-Scrolls, Auspicious Birds, Cartouche, Twin Watchtowers
    drawHanSunEmblem(bctx, 492, 108, 27);

    // Ancient Eastern Han celestial star constellation (北斗连星纹) in quiet upper-center sky
    drawHanConstellation(
      bctx,
      [
        [562, 86],
        [594, 96],
        [626, 88],
        [656, 104],
        [692, 96],
      ],
      'han_stars'
    );

    // Billowing, sinuous Eastern Han cloud-scroll waves sweeping dynamically across the celestial register
    // (positioned cleanly below y = 198 on the left so the Title Card sits over quiet dark stone!)
    drawHanCloudScroll(bctx, 212, 266, 0.92, 1, 'cloud_L1');
    drawHanCloudScroll(bctx, 466, 326, 1.0, -1, 'cloud_M1');
    drawHanCloudScroll(bctx, 246, 394, 0.96, -1, 'cloud_L2');
    drawHanCloudScroll(bctx, 518, 418, 0.78, 1, 'cloud_M2');

    // Paired flying Han auspicious birds (比翼朱雀 / 鸿雁)
    drawHanAuspiciousBird(bctx, 424, 216, 0.94, -0.1, 'bird_1');
    drawHanAuspiciousBird(bctx, 568, 180, 0.84, -0.05, 'bird_2');

    // Carved vertical stone cartouche inscription (榜题)
    drawHanCartouche(bctx, 686, 168, '车马出行图', 'han_bangti');

    // Grand Eastern Han Twin Watchtowers (双阙) anchored at y = 462 on the right
    drawHanTwinWatchtowers(bctx, 862, 462);

    // 6. Middle Register Divider Band (y = 462..486) separating Celestial & Procession registers
    rubStroke(bctx, [[0, 462], [w, 462]], { width: 2.6, alpha: 0.88, seed: 'mid_d1' });
    rubStroke(bctx, [[0, 467], [w, 467]], { color: HAN.paperAsh, width: 1.3, alpha: 0.62, seed: 'mid_d2' });
    bctx.save();
    for (let x = 10; x < w; x += 24) {
      bctx.strokeStyle = HAN.stoneWhite;
      bctx.globalAlpha = 0.62;
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.arc(x, 474, 3.3, 0, Math.PI * 2);
      bctx.stroke();

      bctx.strokeStyle = HAN.paperAsh;
      bctx.globalAlpha = 0.48;
      bctx.beginPath();
      bctx.moveTo(x + 7, 474);
      bctx.lineTo(x + 17, 474);
      bctx.stroke();
    }
    bctx.restore();
    rubStroke(bctx, [[0, 481], [w, 481]], { color: HAN.paperAsh, width: 1.3, alpha: 0.62, seed: 'mid_d3' });
    rubStroke(bctx, [[0, 486], [w, 486]], { width: 2.5, alpha: 0.86, seed: 'mid_d4' });

    // Subtle low-contrast carved atmospheric cloud-wisps tucked high in quiet sky above the procession
    drawHanCloudScroll(bctx, 378, 509, 0.42, 1, 'proc_wisp1', 0.28);
    drawHanCloudScroll(bctx, 882, 509, 0.4, -1, 'proc_wisp2', 0.28);

    // Crisp continuous ground datum line right along ROAD_Y = 790 (seamlessly connects x=0..1000!)
    rubStroke(bctx, [[0, 790], [w, 790]], { color: HAN.stoneWhite, width: 3.4, alpha: 0.94, seed: 'road_main' });
    rubStroke(bctx, [[0, 797], [w, 797]], { color: HAN.paperAsh, width: 1.8, alpha: 0.72, seed: 'road_sub' });

    // 7. Lower Carved Architectural Plinth (y = 800..1000)
    drawLozengeBand(bctx, 801, 38, 44, 'bot_loz');
    rubStroke(bctx, [[0, 842], [w, 842]], { width: 2.4, alpha: 0.84, seed: 'bot_l1' });
    rubStroke(bctx, [[0, 847], [w, 847]], { color: HAN.paperAsh, width: 1.2, alpha: 0.6, seed: 'bot_l2' });

    drawLowerWaveFishFrieze(bctx, 850, 68);

    rubStroke(bctx, [[0, 920], [w, 920]], { width: 2.2, alpha: 0.82, seed: 'bot_l3' });
    drawSawtoothBand(bctx, 922, 16, 24, false, 'bot_saw');
    rubStroke(bctx, [[0, 940], [w, 940]], { color: HAN.paperAsh, width: 1.6, alpha: 0.7, seed: 'bot_l4' });

    // Outer bottom double border framing
    rubStroke(bctx, [[0, 982], [w, 982]], { color: HAN.paperAsh, width: 1.4, alpha: 0.62, seed: 'bot_f1' });
    rubStroke(bctx, [[0, 988], [w, 988]], { width: 2.5, alpha: 0.8, seed: 'bot_f2' });

    // 8. Collector's Cinnabar Seal Stamp in top-right (ONLY color in the entire stone rubbing!)
    drawSealStamp(bctx, 928, 108, '鹈鹕测试', {
      size: 46,
      style: 'baiwen',
      color: HAN.cinnabar,
      seed: 's03_han_collector_seal',
    });
  });
}

// ---------------------------------------------------------------------------
// Eastern Han Prancing Horse (汉代石刻骏马) — 120 BPM High-Stepping Gait
// ---------------------------------------------------------------------------

/**
 * Draw a monumental Eastern Han carved stone-relief horse trotting at `(x, y)` (ground contact `y`).
 * Features the classic Han thick arched swan-neck, barrel chest, high-lifted prancing foreleg,
 * incised shoulder spiral muscle-lines, and knotted plumed tail (束结翘尾).
 */
function drawHanHorse(ctx, x, y, opts = {}) {
  const {
    scale = 1.0,
    globalT = 0,
    phaseOffset = 0,
    seed = 'horse',
    hasHarness = false,
    hasSaddle = false,
  } = opts;

  // 120 BPM beat-locked prancing gait (1 full stride = 2 beats = 1.0 s)
  const strideAngle = (globalT / (BEAT_SEC * 2)) * Math.PI * 2 + phaseOffset;
  const s1 = Math.sin(strideAngle);
  const c1 = Math.cos(strideAngle);
  const liftA = Math.max(0, s1); // near-fore & far-hind high prance
  const liftB = Math.max(0, -s1); // far-fore & near-hind high prance
  const bob = -Math.abs(s1) * 5.4;
  const neckNod = Math.sin(strideAngle * 2 - 0.4) * 2.5;
  const tailSwing = Math.sin(strideAngle - 0.6) * 5.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Carved hoofbeat cloud puffs (蹄下卷云) when hooves strike on the beat
  if (liftB > 0.45) {
    drawMiniCloudPuff(ctx, -40, -4, 0.58, (liftB - 0.45) * 1.15, `${seed}_dust1`);
  }
  if (liftA > 0.45) {
    drawMiniCloudPuff(ctx, 26, -4, 0.54, (liftA - 0.45) * 1.12, `${seed}_dust2`);
  }

  // Helper: sculpted Han horse leg (muscular upper thigh/forearm -> articulated knee -> crescent hoof)
  const drawHorseLeg = (hipX, hipY, kneeX, kneeY, hoofX, hoofY, isFar, legSeed) => {
    const col = isFar ? HAN.paperMuted : HAN.stoneWhite;
    const lw = isFar ? 2.2 : 2.8;

    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(hipX - 7.5, hipY);
        c.lineTo(kneeX - 3.8, kneeY);
        c.lineTo(hoofX - 2.8, hoofY - 4);
        c.lineTo(hoofX + 5.6, hoofY);
        c.lineTo(hoofX + 3.6, hoofY - 5);
        c.lineTo(kneeX + 4.4, kneeY - 1);
        c.lineTo(hipX + 8.5, hipY);
        c.closePath();
      },
      [Math.min(hipX, kneeX, hoofX) - 12, hipY - 4, 70, 90],
      { reliefAlpha: isFar ? 0.16 : 0.29, seed: legSeed, pitting: 7 }
    );

    rubStroke(ctx, [[hipX - 6.5, hipY], [kneeX - 3.4, kneeY], [hoofX - 2.2, hoofY - 3]], { color: col, width: lw, alpha: isFar ? 0.68 : 0.92, seed: `${legSeed}_a` });
    rubStroke(ctx, [[hipX + 7.5, hipY], [kneeX + 4.0, kneeY], [hoofX + 3.0, hoofY - 3]], { color: col, width: lw, alpha: isFar ? 0.68 : 0.92, seed: `${legSeed}_b` });
    rubStroke(ctx, [[hoofX - 3.8, hoofY - 3], [hoofX + 6.2, hoofY - 1], [hoofX + 3.8, hoofY + 1.5], [hoofX - 3.8, hoofY + 1]], {
      color: col,
      width: 2.1,
      alpha: isFar ? 0.72 : 0.96,
      seed: `${legSeed}_h`,
    });
  };

  // Far legs behind torso
  const fForeKneeX = 36 + liftB * 22 - liftA * 8;
  const fForeKneeY = -44 + bob - liftB * 20;
  const fForeHoofX = 38 + liftB * 30 - liftA * 18;
  const fForeHoofY = -2 - liftB * 30;

  const fHindKneeX = -38 - liftA * 10 + liftB * 12;
  const fHindKneeY = -36 + bob - liftA * 8;
  const fHindHoofX = -46 - liftA * 15 + liftB * 16;
  const fHindHoofY = -2 - liftA * 15;

  drawHorseLeg(25, -68 + bob, fForeKneeX, fForeKneeY, fForeHoofX, fForeHoofY, true, `${seed}_ff`);
  drawHorseLeg(-35, -66 + bob, fHindKneeX, fHindKneeY, fHindHoofX, fHindHoofY, true, `${seed}_fh`);

  // Knotted & plumed Eastern Han horse tail (汉代束结翘尾!)
  const tailBase = [-52, -85 + bob];
  const tailKnot = [-67, -88 + bob + tailSwing * 0.35];
  const tailTip1 = [-88, -64 + bob + tailSwing];
  const tailTip2 = [-82, -46 + bob + tailSwing * 0.8];
  rubStroke(ctx, sampleQuad(tailBase, [-60, -98 + bob], tailKnot, 7), { width: 3.6, seed: `${seed}_tk` });
  rubStroke(ctx, sampleQuad(tailKnot, [-80, -82 + bob], tailTip1, 8), { width: 2.8, seed: `${seed}_t1`, taperEnd: true });
  rubStroke(ctx, sampleQuad(tailKnot, [-75, -70 + bob], tailTip2, 8), { color: HAN.paperAsh, width: 2.2, seed: `${seed}_t2`, taperEnd: true });
  rubStroke(ctx, [[tailKnot[0] - 2, tailKnot[1] - 4], [tailKnot[0] + 3, tailKnot[1] + 5]], { width: 2.6, seed: `${seed}_tb` });

  // Monumental muscular Han horse torso, thick high-arched swan-neck, and proudly tucked head
  const headX = 56;
  const headY = -132 + bob + neckNod;
  const muzzleX = 70;
  const muzzleY = -108 + bob + neckNod;

  const traceHorseBody = (c) => {
    c.beginPath();
    c.moveTo(-50, -86 + bob);
    c.bezierCurveTo(-58, -104 + bob, -28, -110 + bob, -4, -97 + bob);
    c.quadraticCurveTo(12, -93 + bob, 24, -106 + bob);
    // Bold thick Eastern Han arched neck rising high
    c.bezierCurveTo(30, -130 + bob, 44, -150 + bob + neckNod, headX - 2, headY - 7);
    c.lineTo(headX + 11, headY + 2);
    c.lineTo(muzzleX + 4, muzzleY - 4);
    c.lineTo(muzzleX - 4, muzzleY + 5);
    c.lineTo(headX + 2, muzzleY - 3);
    // Proud tucked throat & barrel chest
    c.bezierCurveTo(49, -108 + bob + neckNod, 52, -82 + bob, 46, -66 + bob);
    c.bezierCurveTo(36, -52 + bob, 14, -55 + bob, -8, -57 + bob);
    c.bezierCurveTo(-28, -57 + bob, -48, -58 + bob, -54, -74 + bob);
    c.closePath();
  };

  drawReliefBody(ctx, traceHorseBody, [-60, -156, 138, 110], {
    reliefAlpha: 0.33,
    seed: `${seed}_torso`,
    hatch: true,
    hatchSpacing: 7.0,
    hatchAngle: -0.55,
    hatchAlpha: 0.36,
    pitting: 30,
  });

  // Crisp chiseled outer contours of the Han stallion
  rubStroke(ctx, sampleCubic([-50, -86 + bob], [-56, -104 + bob], [-26, -110 + bob], [-4, -97 + bob], 10), { width: 3.1, seed: `${seed}_bk` });
  rubStroke(ctx, sampleCubic([-4, -97 + bob], [16, -93 + bob], [31, -122 + bob], [headX - 2, headY - 7], 12), { width: 3.2, seed: `${seed}_nk` });
  rubStroke(ctx, [[headX - 2, headY - 7], [headX + 11, headY + 2], [muzzleX + 4, muzzleY - 4], [muzzleX - 4, muzzleY + 5], [headX + 2, muzzleY - 3]], {
    width: 2.6,
    seed: `${seed}_hd`,
  });
  rubStroke(ctx, sampleCubic([headX + 2, muzzleY - 3], [49, -106 + bob], [52, -78 + bob], [45, -65 + bob], 10), { width: 3.0, seed: `${seed}_ch` });
  rubStroke(ctx, sampleCubic([45, -65 + bob], [22, -53 + bob], [-18, -55 + bob], [-50, -66 + bob], 10), { width: 2.8, seed: `${seed}_bl` });
  rubStroke(ctx, sampleQuad([-50, -66 + bob], [-56, -77 + bob], [-50, -86 + bob], 6), { width: 2.8, seed: `${seed}_rp` });

  // Alert pointed ears
  rubStroke(ctx, [[headX - 3, headY - 7], [headX - 9, headY - 21], [headX + 2, headY - 10]], { width: 2.2, seed: `${seed}_e1` });
  rubStroke(ctx, [[headX + 2, headY - 7], [headX + 6, headY - 19], [headX + 9, headY - 4]], { color: HAN.paperAsh, width: 1.8, seed: `${seed}_e2` });

  // Sculpted Han combed mane ridge along crest of arched neck (波浪马鬃)
  const manePts = sampleCubic([19, -106 + bob], [25, -130 + bob], [38, -149 + bob + neckNod], [headX - 6, headY - 11], 10);
  rubStroke(ctx, manePts, { color: HAN.stoneWhite, width: 2.3, alpha: 0.88, seed: `${seed}_mn` });
  for (let i = 1; i < manePts.length - 1; i++) {
    const [mx, my] = manePts[i];
    rubStroke(ctx, [[mx, my], [mx + 6.5, my + 4.5]], { color: HAN.paperAsh, width: 1.35, alpha: 0.72, seed: `${seed}_mt${i}` });
  }

  // Iconic Eastern Han incised shoulder muscle curl & haunch spiral (云纹肌线!)
  rubStroke(ctx, sampleArc(27, -75 + bob, 12, 10.5, -0.4, Math.PI * 1.15, 9), { color: HAN.stoneWhite, width: 2.0, alpha: 0.84, seed: `${seed}_shC` });
  rubStroke(ctx, sampleArc(-34, -80 + bob, 13, 11.5, Math.PI * 0.7, Math.PI * 2.1, 9), { color: HAN.stoneWhite, width: 2.0, alpha: 0.84, seed: `${seed}_hpC` });

  // Carved almond horse eye & bronze bridle cheekpiece (马勒)
  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.ellipse(headX + 4.5, headY + 2, 2.9, 1.9, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAN.inkBlack;
  ctx.beginPath();
  ctx.arc(headX + 4.9, headY + 2, 1.05, 0, Math.PI * 2);
  ctx.fill();

  rubStroke(ctx, [[headX - 1, headY - 3], [muzzleX - 3, muzzleY - 4]], { color: HAN.stoneWhite, width: 1.7, alpha: 0.88, seed: `${seed}_br1` });
  rubStroke(ctx, [[muzzleX - 5, muzzleY - 8], [muzzleX + 1, muzzleY - 1]], { color: HAN.stoneWhite, width: 1.7, alpha: 0.88, seed: `${seed}_br2` });

  if (hasHarness) {
    rubStroke(ctx, sampleQuad([22, -101 + bob], [40, -88 + bob], [46, -74 + bob], 7), { color: HAN.stoneWhite, width: 3.3, seed: `${seed}_harn1` });
    rubStroke(ctx, [[45, -74 + bob], [48 + c1 * 2.2, -59 + bob]], { color: HAN.stoneWhite, width: 2.4, seed: `${seed}_htas` });
    rubStroke(ctx, [[-46, -86 + bob], [-16, -89 + bob], [22, -95 + bob]], { color: HAN.paperAsh, width: 1.9, seed: `${seed}_breech` });
  }
  if (hasSaddle) {
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(-20, -97 + bob);
        c.quadraticCurveTo(-2, -91 + bob, 15, -98 + bob);
        c.lineTo(17, -72 + bob);
        c.quadraticCurveTo(-2, -66 + bob, -22, -72 + bob);
        c.closePath();
      },
      [-24, -102, 44, 38],
      { reliefAlpha: 0.44, seed: `${seed}_sad`, hatch: true, hatchSpacing: 5, hatchAngle: 0.75, hatchAlpha: 0.56, pitting: 6 }
    );
    rubStroke(ctx, [[-20, -97 + bob], [15, -98 + bob], [17, -72 + bob], [-22, -72 + bob], [-20, -97 + bob]], { width: 2.2, seed: `${seed}_sadO` });
  }

  // Near legs in front (bold luminous white relief — theatrical high foreleg prance on beat!)
  const nForeKneeX = 38 + liftA * 24 - liftB * 8;
  const nForeKneeY = -44 + bob - liftA * 22;
  const nForeHoofX = 40 + liftA * 34 - liftB * 18;
  const nForeHoofY = -2 - liftA * 34;

  const nHindKneeX = -35 - liftB * 10 + liftA * 12;
  const nHindKneeY = -36 + bob - liftB * 8;
  const nHindHoofX = -43 - liftB * 16 + liftA * 16;
  const nHindHoofY = -2 - liftB * 16;

  drawHorseLeg(27, -66 + bob, nForeKneeX, nForeKneeY, nForeHoofX, nForeHoofY, false, `${seed}_nf`);
  drawHorseLeg(-31, -64 + bob, nHindKneeX, nHindKneeY, nHindHoofX, nHindHoofY, false, `${seed}_nh`);

  ctx.restore();

  return {
    mouthX: x + (muzzleX - 2) * scale,
    mouthY: y + (muzzleY - 1) * scale,
    withersX: x + 22 * scale,
    withersY: y + (-102 + bob) * scale,
    saddleX: x - 2 * scale,
    saddleY: y + (-97 + bob) * scale,
    bob: bob * scale,
  };
}

// ---------------------------------------------------------------------------
// Eastern Han Canopied Chariot (轺车) + Dignitary Turning Head + Charioteer
// ---------------------------------------------------------------------------

/**
 * Draw a Han official / charioteer head & tall flat-topped official cap (进贤冠 / 帻),
 * supporting clear head-turn `lookBack` in [0, 1] so the dignitary stares deadpan
 * backward at the cycling pelican!
 */
function drawHanOfficialHead(ctx, x, y, lookBack, seed) {
  const dir = lookBack > 0.42 ? -1 : 1;
  const turnShift = lerp(0, -4.5, lookBack);

  ctx.save();
  ctx.translate(x + turnShift, y);

  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.arc(0, 0, 10, 0, Math.PI * 2);
    },
    [-12, -12, 24, 24],
    { reliefAlpha: 0.38, seed: `${seed}_f`, pitting: 5 }
  );
  rubStroke(ctx, sampleArc(0, 0, 10, 10, 0, Math.PI * 2, 14), { width: 2.2, seed: `${seed}_fo` });

  // Crisp Han profile nose & deadpan watching eye pointing cleanly in gaze direction
  rubStroke(ctx, [[dir * 6.5, -3.5], [dir * 12, 0.5], [dir * 6.5, 3.5]], { width: 1.9, seed: `${seed}_ns` });
  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.ellipse(dir * 4.5, -2.0, 2.5, 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = HAN.inkBlack;
  ctx.beginPath();
  ctx.arc(dir * 5.0, -2.0, 0.95, 0, Math.PI * 2);
  ctx.fill();

  // Tall Eastern Han official cap (进贤冠 — unmistakably sloped crown + trailing ribbons!)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-dir * 11, -5);
      c.lineTo(-dir * 14, -19);
      c.lineTo(dir * 9, -24);
      c.lineTo(dir * 12, -7);
      c.closePath();
    },
    [-16, -26, 32, 24],
    { reliefAlpha: 0.44, seed: `${seed}_cap`, pitting: 5 }
  );
  rubStroke(ctx, [[-dir * 11, -5], [-dir * 14, -19], [dir * 9, -24], [dir * 12, -7], [-dir * 11, -5]], { width: 2.3, seed: `${seed}_co` });
  rubStroke(ctx, [[-dir * 10, -12], [dir * 10, -15]], { color: HAN.paperAsh, width: 1.5, seed: `${seed}_cb` });
  rubStroke(ctx, sampleQuad([-dir * 11, -7], [-dir * 20, -2], [-dir * 25, 6], 6), { color: HAN.paperAsh, width: 1.6, seed: `${seed}_cr`, taperEnd: true });

  ctx.restore();
}

/**
 * Draw the grand Eastern Han Canopied Chariot (轺车) pulled by a monumental prancing Han stallion.
 */
function drawHanChariot(ctx, chariotX, roadY, globalT, pelicanX) {
  const wheelR = 46;
  const wheelAngle = chariotX / wheelR;
  const beatBounce = Math.sin((globalT / (BEAT_SEC * 2)) * Math.PI * 4 - 0.5) * 2.2;
  const tasselSway = Math.sin(globalT * 5.2) * 3.8;

  // Monumental lead prancing chariot horse positioned cleanly ahead of the curved shafts
  const horseAnchor = drawHanHorse(ctx, chariotX + 154, roadY, {
    scale: 1.12,
    globalT,
    phaseOffset: 0.15,
    seed: 'chariot_horse',
    hasHarness: true,
  });

  // Dignitary turns head backward clearly as the pelican pulls right behind the chariot in Bar 2!
  const distBehind = chariotX - pelicanX;
  const lookBack = smoothstep(300, 215, distBehind) * (1 - smoothstep(-160, -240, distBehind));
  const driverGlance = smoothstep(255, 195, distBehind) * (1 - smoothstep(-160, -240, distBehind));

  ctx.save();
  ctx.translate(chariotX, roadY);

  // 1. Curved Han wooden chariot shaft (车辕) sweeping smoothly to the horse's yoke (衡)
  const localWithersX = horseAnchor.withersX - chariotX;
  const localWithersY = horseAnchor.withersY - roadY;
  const shaftPts = sampleCubic([12, -46 + beatBounce], [68, -42 + beatBounce], [localWithersX - 44, localWithersY + 14], [localWithersX + 4, localWithersY + 2], 14);
  rubStroke(ctx, shaftPts, { color: HAN.stoneWhite, width: 4.2, seed: 'ch_shaft1' });
  rubStroke(ctx, shaftPts.map(([px, py]) => [px, py + 4]), { color: HAN.paperAsh, width: 1.6, alpha: 0.65, seed: 'ch_shaft2' });

  // Upright wooden yoke collar (车轭) over the horse's withers
  rubStroke(ctx, [[localWithersX + 4, localWithersY - 12], [localWithersX + 4, localWithersY + 20]], { width: 3.1, seed: 'ch_yoke' });

  // 2. Sweeping leather reins (缰绳) from charioteer hands to horse's curb bit
  const localMouthX = horseAnchor.mouthX - chariotX;
  const localMouthY = horseAnchor.mouthY - roadY;
  const handX = 38;
  const handY = -106 + beatBounce;
  rubStroke(ctx, sampleQuad([handX, handY], [(handX + localMouthX) * 0.52, Math.max(handY, localMouthY) + 16], [localMouthX, localMouthY], 12), {
    color: HAN.paperAsh,
    width: 1.7,
    alpha: 0.84,
    seed: 'ch_rein1',
  });
  rubStroke(ctx, sampleQuad([handX - 2, handY + 3], [(handX + localMouthX) * 0.5, Math.max(handY, localMouthY) + 22], [localMouthX - 2, localMouthY + 3], 12), {
    color: HAN.paperMuted,
    width: 1.25,
    alpha: 0.64,
    seed: 'ch_rein2',
  });

  // 3. Dignified Han Official (乘主 — rear, turning head & raising tablet!) & Charioteer (御者 — front)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-40, -78 + beatBounce);
      c.lineTo(-27, -128 + beatBounce);
      c.lineTo(-7, -128 + beatBounce);
      c.lineTo(1, -78 + beatBounce);
      c.closePath();
    },
    [-42, -132, 48, 58],
    { reliefAlpha: 0.32, seed: 'off_body', hatch: true, hatchSpacing: 6.5, hatchAngle: -0.7, hatchAlpha: 0.38, pitting: 10 }
  );
  rubStroke(ctx, [[-40, -78 + beatBounce], [-27, -128 + beatBounce], [-7, -128 + beatBounce], [1, -78 + beatBounce]], { width: 2.4, seed: 'off_o' });
  rubStroke(ctx, [[-24, -126 + beatBounce], [-14, -106 + beatBounce], [-9, -126 + beatBounce]], { color: HAN.stoneWhite, width: 1.65, seed: 'off_col' });

  // Ceremonial wooden tablet (笏板) lifted in deadpan amazement when turning back toward pelican!
  const huTilt = lerp(0.18, -0.44, lookBack);
  const hx0 = lerp(-9, -31, lookBack);
  const hy0 = lerp(-105, -112, lookBack) + beatBounce;
  rubStroke(ctx, [[hx0, hy0], [hx0 + Math.sin(huTilt) * 23, hy0 - Math.cos(huTilt) * 23]], { color: HAN.stoneWhite, width: 3.0, seed: 'off_hu' });

  drawHanOfficialHead(ctx, -18, -140 + beatBounce, lookBack, 'off_head');

  // Front Charioteer (御者) gripping reins while glancing subtly back when pelican closes in!
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(0, -78 + beatBounce);
      c.lineTo(9, -126 + beatBounce);
      c.lineTo(28, -124 + beatBounce);
      c.lineTo(38, -104 + beatBounce);
      c.lineTo(27, -78 + beatBounce);
      c.closePath();
    },
    [-2, -130, 44, 56],
    { reliefAlpha: 0.3, seed: 'drv_body', pitting: 10 }
  );
  rubStroke(ctx, [[0, -78 + beatBounce], [9, -126 + beatBounce], [28, -124 + beatBounce], [38, -105 + beatBounce], [25, -96 + beatBounce]], {
    width: 2.3,
    seed: 'drv_o',
  });
  drawHanOfficialHead(ctx, 19, -138 + beatBounce, driverGlance, 'drv_head');

  // 4. Grand Circular Domed Han Chariot Canopy Umbrella (华盖)
  const poleX = -2;
  const canopyY = -205 + beatBounce;
  rubStroke(ctx, [[poleX, -76 + beatBounce], [poleX, canopyY + 4]], { color: HAN.stoneWhite, width: 3.4, seed: 'ch_pole' });

  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(poleX - 70, canopyY + 13);
      c.quadraticCurveTo(poleX, canopyY - 27, poleX + 70, canopyY + 13);
      c.lineTo(poleX + 66, canopyY + 21);
      c.quadraticCurveTo(poleX, canopyY + 11, poleX - 66, canopyY + 21);
      c.closePath();
    },
    [poleX - 72, canopyY - 29, 144, 54],
    { reliefAlpha: 0.38, seed: 'ch_canopy', pitting: 18 }
  );
  rubStroke(ctx, sampleQuad([poleX - 70, canopyY + 13], [poleX, canopyY - 27], [poleX + 70, canopyY + 13], 14), { width: 2.9, seed: 'can_top' });
  rubStroke(ctx, sampleQuad([poleX - 67, canopyY + 20], [poleX, canopyY + 11], [poleX + 67, canopyY + 20], 12), { width: 2.2, seed: 'can_bot' });

  for (let i = -3; i <= 3; i++) {
    const rx = poleX + i * 19;
    rubStroke(ctx, [[poleX, canopyY - 7], [rx, canopyY + 16 - Math.abs(i) * 0.5]], { color: HAN.paperAsh, width: 1.4, alpha: 0.74, seed: `crib_${i}` });
  }
  rubStroke(ctx, [[poleX, canopyY - 8], [poleX, canopyY - 19]], { width: 3.3, seed: 'can_fin' });
  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.arc(poleX, canopyY - 20, 3.8, 0, Math.PI * 2);
  ctx.fill();

  rubStroke(ctx, sampleQuad([poleX - 66, canopyY + 20], [poleX - 68 + tasselSway * 0.6, canopyY + 35], [poleX - 66 + tasselSway, canopyY + 48], 6), {
    color: HAN.stoneWhite,
    width: 2.1,
    seed: 'tas_L',
    taperEnd: true,
  });
  rubStroke(ctx, sampleQuad([poleX + 66, canopyY + 20], [poleX + 68 + tasselSway * 0.6, canopyY + 35], [poleX + 66 + tasselSway, canopyY + 48], 6), {
    color: HAN.stoneWhite,
    width: 2.1,
    seed: 'tas_R',
    taperEnd: true,
  });

  // 5. Carved Han Chariot Box (车舆) with latticework rails & flared mudguard (车轓)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-58, -86 + beatBounce);
      c.lineTo(40, -86 + beatBounce);
      c.lineTo(46, -46 + beatBounce);
      c.lineTo(-48, -46 + beatBounce);
      c.closePath();
    },
    [-62, -92, 112, 50],
    { reliefAlpha: 0.32, seed: 'ch_box', pitting: 14 }
  );
  rubStroke(ctx, [[-58, -86 + beatBounce], [40, -86 + beatBounce], [46, -46 + beatBounce], [-48, -46 + beatBounce], [-58, -86 + beatBounce]], {
    width: 2.7,
    seed: 'box_o',
  });
  for (let lx = -40; lx <= 28; lx += 17) {
    rubStroke(ctx, [[lx, -85 + beatBounce], [lx + 4, -48 + beatBounce]], { color: HAN.paperAsh, width: 1.55, alpha: 0.74, seed: `box_r${lx}` });
  }
  rubStroke(ctx, [[-53, -67 + beatBounce], [43, -67 + beatBounce]], { color: HAN.stoneWhite, width: 1.85, seed: 'box_mid' });
  rubStroke(ctx, sampleQuad([-60, -75 + beatBounce], [-12, -106 + beatBounce], [36, -75 + beatBounce], 12), { width: 3.2, seed: 'ch_fender' });

  // 6. Grand 16-Spoke Eastern Han Chariot Wheel (十六辐汉代车轮)
  ctx.save();
  ctx.translate(-4, -wheelR);

  ctx.fillStyle = HAN.inkBlack;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR + 1, 0, Math.PI * 2);
  ctx.fill();

  const spokes = 16;
  for (let i = 0; i < spokes; i++) {
    const a = wheelAngle + (i / spokes) * Math.PI * 2;
    rubStroke(
      ctx,
      [
        [Math.cos(a) * 9.5, Math.sin(a) * 9.5],
        [Math.cos(a) * (wheelR - 4), Math.sin(a) * (wheelR - 4)],
      ],
      { color: i % 2 === 0 ? HAN.stoneWhite : HAN.paperAsh, width: 1.8, alpha: 0.86, seed: `cw_sp_${i}` }
    );
  }

  rubStroke(ctx, sampleArc(0, 0, wheelR, wheelR, 0, Math.PI * 2, 28), { color: HAN.stoneWhite, width: 4.5, alpha: 0.96, seed: 'cw_out' });
  rubStroke(ctx, sampleArc(0, 0, wheelR - 5.5, wheelR - 5.5, 0, Math.PI * 2, 24), { color: HAN.paperAsh, width: 1.75, alpha: 0.78, seed: 'cw_in' });

  ctx.fillStyle = HAN.inkBlack;
  ctx.beginPath();
  ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
  ctx.fill();
  rubStroke(ctx, sampleArc(0, 0, 10.5, 10.5, 0, Math.PI * 2, 12), { color: HAN.stoneWhite, width: 2.7, seed: 'cw_hub' });
  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.arc(0, 0, 4.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Mounted Han Escort Halberdier (持戟骑吏) & Lead Banner Herald (先导骑吏)
// ---------------------------------------------------------------------------

function drawMountedRider(ctx, x, roadY, globalT, variant = 'halberdier') {
  const isHerald = variant === 'herald';
  const phaseOffset = isHerald ? 1.85 : 3.2;
  const seed = isHerald ? 'herald' : 'halberdier';

  const anchor = drawHanHorse(ctx, x, roadY, {
    scale: 1.0,
    globalT,
    phaseOffset,
    seed: `${seed}_horse`,
    hasSaddle: true,
  });

  const sx = anchor.saddleX;
  const sy = anchor.saddleY;
  const wave = Math.sin(globalT * 5.8 + phaseOffset) * 5.5;
  const wave2 = Math.cos(globalT * 4.9 + phaseOffset) * 4.5;

  ctx.save();
  ctx.translate(sx, sy);

  // Rider's seated leg & riding boot draped over saddle blanket (authentic stirrupless Han posture!)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-7, 2);
      c.lineTo(11, 6);
      c.lineTo(15, 31);
      c.lineTo(2, 34);
      c.lineTo(-4, 15);
      c.closePath();
    },
    [-9, 0, 28, 38],
    { reliefAlpha: 0.32, seed: `${seed}_leg`, pitting: 6 }
  );
  rubStroke(ctx, [[-5, 2], [10, 7], [14, 30], [2, 33], [-3, 17]], { width: 2.3, seed: `${seed}_lo` });

  // Wide-sleeved belted Han official tunic (骑吏袍服)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-16, 4);
      c.lineTo(-12, -48);
      c.lineTo(11, -48);
      c.lineTo(20, -18);
      c.lineTo(11, 4);
      c.closePath();
    },
    [-18, -52, 42, 60],
    { reliefAlpha: 0.34, seed: `${seed}_tor`, hatch: true, hatchSpacing: 6, hatchAngle: -0.62, hatchAlpha: 0.4, pitting: 10 }
  );
  rubStroke(ctx, [[-16, 4], [-12, -48], [11, -48], [20, -20], [11, 4]], { width: 2.5, seed: `${seed}_to` });
  rubStroke(ctx, [[-14, -12], [13, -12]], { color: HAN.stoneWhite, width: 2.3, seed: `${seed}_belt` });

  // Extended arm gripping reins forward
  rubStroke(ctx, [[8, -39], [26, -24], [15, -15]], { width: 2.4, seed: `${seed}_armF` });
  rubStroke(ctx, sampleQuad([26, -24], [(26 + (anchor.mouthX - sx)) * 0.5, -15], [anchor.mouthX - sx, anchor.mouthY - sy], 8), {
    color: HAN.paperAsh,
    width: 1.5,
    alpha: 0.8,
    seed: `${seed}_rein`,
  });

  drawHanOfficialHead(ctx, 1, -59, 0, `${seed}_hd`);

  if (!isHerald) {
    // Iconic Eastern Han Bronze Halberd (汉代长戟) — proportioned cleanly below the y=486 divider!
    const poleBot = [6, 18];
    const poleTop = [-26, -138];
    rubStroke(ctx, [poleBot, poleTop], { color: HAN.stoneWhite, width: 3.2, seed: 'halb_pole' });

    rubStroke(ctx, [[poleTop[0], poleTop[1]], [poleTop[0] - 5, poleTop[1] - 22], [poleTop[0] + 3, poleTop[1] - 3]], {
      color: HAN.stoneWhite,
      width: 2.7,
      seed: 'halb_tip',
    });
    rubStroke(ctx, sampleQuad([poleTop[0] - 1, poleTop[1] - 4], [poleTop[0] - 16, poleTop[1] - 10], [poleTop[0] - 26, poleTop[1] - 2], 7), {
      color: HAN.stoneWhite,
      width: 2.8,
      seed: 'halb_blade',
    });
    rubStroke(ctx, [[poleTop[0] - 2, poleTop[1] + 2], [poleTop[0] - 23, poleTop[1] - 1]], { color: HAN.paperAsh, width: 1.75, seed: 'halb_blade2' });

    // Fluttering carved pennant streamer (戟幡)
    const penTop = [poleTop[0] + 2, poleTop[1] + 10];
    const penEnd1 = [penTop[0] - 50, penTop[1] + 16 + wave];
    const penEnd2 = [penTop[0] - 44, penTop[1] + 31 + wave2];
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(penTop[0], penTop[1]);
        c.quadraticCurveTo(penTop[0] - 24, penTop[1] + 4 + wave * 0.5, penEnd1[0], penEnd1[1]);
        c.lineTo(penTop[0] - 34, penTop[1] + 23 + wave * 0.6);
        c.lineTo(penEnd2[0], penEnd2[1]);
        c.quadraticCurveTo(penTop[0] - 18, penTop[1] + 22 + wave2 * 0.4, penTop[0] + 2, penTop[1] + 15);
        c.closePath();
      },
      [penTop[0] - 56, penTop[1] - 6, 62, 50],
      { reliefAlpha: 0.36, seed: 'halb_pen', pitting: 6 }
    );
    rubStroke(ctx, sampleQuad(penTop, [penTop[0] - 24, penTop[1] + 4 + wave * 0.5], penEnd1, 8), { width: 2.1, seed: 'hp1', taperEnd: true });
    rubStroke(ctx, sampleQuad([penTop[0] + 2, penTop[1] + 15], [penTop[0] - 18, penTop[1] + 22 + wave2 * 0.4], penEnd2, 8), { width: 1.95, seed: 'hp2', taperEnd: true });
  } else {
    // Lead Herald Ceremonial Banner Standard (先导旌旗) with twin long forked Han streamers!
    const poleBot = [6, 16];
    const poleTop = [-14, -142];
    rubStroke(ctx, [poleBot, poleTop], { color: HAN.stoneWhite, width: 3.2, seed: 'her_pole' });
    rubStroke(ctx, sampleQuad([poleTop[0], poleTop[1]], [poleTop[0] - 14, poleTop[1] - 12], [poleTop[0] - 26, poleTop[1] - 2], 7), {
      width: 2.6,
      seed: 'her_hook',
    });
    rubStroke(
      ctx,
      sampleCubic([poleTop[0] - 8, poleTop[1] + 2], [poleTop[0] - 36, poleTop[1] + 12 + wave], [poleTop[0] - 58, poleTop[1] + 26 - wave * 0.5], [poleTop[0] - 84, poleTop[1] + 20 + wave], 12),
      { color: HAN.stoneWhite, width: 2.5, seed: 'her_rib1', taperEnd: true }
    );
    rubStroke(
      ctx,
      sampleCubic([poleTop[0] - 4, poleTop[1] + 14], [poleTop[0] - 32, poleTop[1] + 28 + wave2], [poleTop[0] - 52, poleTop[1] + 42 - wave2 * 0.4], [poleTop[0] - 76, poleTop[1] + 38 + wave2], 12),
      { color: HAN.paperAsh, width: 2.1, seed: 'her_rib2', taperEnd: true }
    );
  }

  ctx.restore();
}

/**
 * Draw stately marching Eastern Han ceremonial foot attendant (持仪仗长矛步吏) entering in Bar 3:
 * Wide flared Han official robe (曲裾深衣), sturdy carved shoes, and tall bronze spear with pennant.
 */
function drawFootAttendant(ctx, x, roadY, globalT) {
  const stride = (globalT / (BEAT_SEC * 2)) * Math.PI * 2 + 1.1;
  const stepA = Math.sin(stride);
  const bob = -Math.abs(stepA) * 3.5;
  const wave = Math.sin(globalT * 5.6 + 2.0) * 5.0;

  ctx.save();
  ctx.translate(x, roadY);

  // Sturdy sculpted Han marching boots peeking cleanly beneath flared long robe
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-4 - stepA * 10, -24 + bob);
      c.lineTo(-10 - stepA * 14, -1);
      c.lineTo(2 - stepA * 14, -1);
      c.lineTo(4 - stepA * 10, -24 + bob);
      c.closePath();
    },
    [-26, -28, 36, 30],
    { reliefAlpha: 0.24, seed: 'fa_bt1', pitting: 4 }
  );
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(2 + stepA * 10, -24 + bob);
      c.lineTo(4 + stepA * 15, -1);
      c.lineTo(18 + stepA * 15, -1);
      c.lineTo(12 + stepA * 10, -24 + bob);
      c.closePath();
    },
    [-16, -28, 40, 30],
    { reliefAlpha: 0.32, seed: 'fa_bt2', pitting: 4 }
  );
  rubStroke(ctx, [[-6 - stepA * 12, -22 + bob], [-10 - stepA * 14, -1], [2 - stepA * 14, -1]], { color: HAN.paperAsh, width: 2.3, seed: 'fa_l2' });
  rubStroke(ctx, [[4 + stepA * 10, -22 + bob], [5 + stepA * 15, -1], [19 + stepA * 15, -2]], { color: HAN.stoneWhite, width: 2.7, seed: 'fa_l1' });

  // Flowing flared Eastern Han ceremonial official coat (宽袖曲裾袍)
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-26, -20 + bob);
      c.quadraticCurveTo(-18, -68 + bob, -11, -114 + bob);
      c.lineTo(11, -114 + bob);
      c.quadraticCurveTo(20, -68 + bob, 26, -20 + bob);
      c.closePath();
    },
    [-28, -118, 56, 102],
    { reliefAlpha: 0.34, seed: 'fa_body', hatch: true, hatchSpacing: 6.5, hatchAngle: -0.62, hatchAlpha: 0.4, pitting: 14 }
  );
  rubStroke(ctx, [[-26, -20 + bob], [-16, -72 + bob], [-11, -114 + bob], [11, -114 + bob], [18, -72 + bob], [26, -20 + bob], [-26, -20 + bob]], {
    width: 2.5,
    seed: 'fa_bo',
  });
  // Wide ceremonial hanging sleeve, cross-collar lapel (交领), waist sash & spear-gripping arm
  rubStroke(ctx, [[-15, -74 + bob], [16, -74 + bob]], { width: 2.2, seed: 'fa_belt' });
  rubStroke(ctx, [[-9, -112 + bob], [1, -94 + bob], [8, -112 + bob]], { color: HAN.stoneWhite, width: 1.6, seed: 'fa_col' });
  rubStroke(ctx, sampleQuad([5, -104 + bob], [20, -96 + bob], [18, -82 + bob], 7), { width: 2.4, seed: 'fa_slv' });
  rubStroke(ctx, [[-4, -102 + bob], [18, -86 + bob]], { color: HAN.paperAsh, width: 1.8, seed: 'fa_arm2' });

  drawHanOfficialHead(ctx, 2, -126 + bob, 0, 'fa_hd');

  // Tall Han Ceremonial Bronze Lance with Fluttering Forked Pennant (仪仗长矛幡)
  const poleTop = [22, -206 + bob];
  rubStroke(ctx, [[15, -24 + bob], poleTop], { color: HAN.stoneWhite, width: 2.9, seed: 'fa_pole' });
  // Leaf-shaped bronze spearhead
  rubStroke(ctx, [[poleTop[0], poleTop[1]], [poleTop[0] + 1, poleTop[1] - 26], [poleTop[0] + 6, poleTop[1] - 6], [poleTop[0] - 4, poleTop[1] - 6], [poleTop[0] + 1, poleTop[1] - 26]], {
    color: HAN.stoneWhite,
    width: 2.2,
    seed: 'fa_spear',
  });
  // Fluttering silk banner ribbon beneath spearhead
  rubStroke(ctx, sampleQuad([poleTop[0], poleTop[1] + 6], [poleTop[0] - 22, poleTop[1] + 16 + wave * 0.6], [poleTop[0] - 46, poleTop[1] + 24 + wave], 8), {
    color: HAN.stoneWhite,
    width: 2.1,
    seed: 'fa_rib1',
    taperEnd: true,
  });
  rubStroke(ctx, sampleQuad([poleTop[0], poleTop[1] + 15], [poleTop[0] - 18, poleTop[1] + 28 + wave * 0.4], [poleTop[0] - 40, poleTop[1] + 38 + wave * 0.7], 8), {
    color: HAN.paperAsh,
    width: 1.7,
    seed: 'fa_rib2',
    taperEnd: true,
  });

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Hero Renderer: Authentic Eastern Han Stone-Rubbing Pelican & Chariot-Bike
// ---------------------------------------------------------------------------

/**
 * Draw the Pelican & Bicycle strictly in Eastern Han stone-carving ink rubbing style:
 * Deep black stone occlusion mask, sculpted mottled shallow-relief stone faces (`#e5ddd0` / `#bfb6a4`),
 * chiseled white outlines via `drawInkStroke(..., { mode: 'rubbing' })`, classic Han parallel
 * diagonal wing hatching (平行斜线阴刻纹), and 12-spoke Eastern Han chariot wheels! ZERO COLOR!
 */
function drawHanRubbingPelican(ctx, pose, x, y, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Rhythmic carved Han cloud-puff trailing beneath rear wheel on the 120 BPM beat!
  const beatPuff = Math.max(0, Math.sin((globalT / (BEAT_SEC * 2)) * Math.PI * 4));
  if (beatPuff > 0.35) {
    drawMiniCloudPuff(ctx, bike.rearWheel.x - 38, -5, 0.58, (beatPuff - 0.35) * 0.95, 'pel_dust');
  }

  // Helper: 12-spoke Eastern Han chariot-style bicycle wheel (汉代多辐车轮 + 凿痕纹)
  const drawHanBikeWheel = (center, wSeed) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // Dark stone mask behind rim ring so wheels stay razor-sharp
    ctx.strokeStyle = HAN.inkBlack;
    ctx.lineWidth = 8.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 12 carved wooden chariot spokes rotating seamlessly with pose.wheelAngle
    const spokes = 12;
    for (let i = 0; i < spokes; i++) {
      const a = wheelAngle + (i / spokes) * Math.PI * 2;
      rubStroke(
        ctx,
        [
          [Math.cos(a) * 6.5, Math.sin(a) * 6.5],
          [Math.cos(a) * (r - 3.5), Math.sin(a) * (r - 3.5)],
        ],
        { color: i % 2 === 0 ? HAN.stoneWhite : HAN.paperAsh, width: 1.6, alpha: 0.86, seed: `${wSeed}_sp_${i}` }
      );
    }

    // Thick carved outer wooden felloe + inner rim groove
    rubStroke(ctx, sampleArc(0, 0, r, r, 0, Math.PI * 2, 26), { color: HAN.stoneWhite, width: 4.2, alpha: 0.97, seed: `${wSeed}_out` });
    rubStroke(ctx, sampleArc(0, 0, r - 4.8, r - 4.8, 0, Math.PI * 2, 22), { color: HAN.paperAsh, width: 1.5, alpha: 0.74, seed: `${wSeed}_in` });

    // Carved round bronze wheel hub (车毂)
    ctx.fillStyle = HAN.inkBlack;
    ctx.beginPath();
    ctx.arc(0, 0, 7.4, 0, Math.PI * 2);
    ctx.fill();
    rubStroke(ctx, sampleArc(0, 0, 7.4, 7.4, 0, Math.PI * 2, 10), { color: HAN.stoneWhite, width: 2.3, seed: `${wSeed}_hub` });
    ctx.fillStyle = HAN.stoneWhite;
    ctx.beginPath();
    ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Helper: 2-bone IK carved pelican leg & webbed foot gripping pedal
  const drawCarvedLeg = (leg, isFar, lSeed) => {
    const col = isFar ? HAN.paperMuted : HAN.stoneWhite;
    const w = isFar ? 2.6 : 3.5;
    rubStroke(ctx, [[leg.root.x, leg.root.y], [leg.mid.x, leg.mid.y], [leg.end.x, leg.end.y]], {
      color: col,
      width: w,
      alpha: isFar ? 0.68 : 0.95,
      seed: `${lSeed}_limb`,
    });

    const footPts = [
      [leg.end.x - 5, leg.end.y - 2],
      [leg.end.x + 12, leg.end.y + 1],
      [leg.end.x + 7, leg.end.y + 5.5],
      [leg.end.x - 6, leg.end.y + 3],
      [leg.end.x - 5, leg.end.y - 2],
    ];
    drawReliefBody(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(footPts[0][0], footPts[0][1]);
        for (let i = 1; i < footPts.length; i++) c.lineTo(footPts[i][0], footPts[i][1]);
        c.closePath();
      },
      [leg.end.x - 8, leg.end.y - 4, 22, 12],
      { reliefAlpha: isFar ? 0.18 : 0.36, seed: `${lSeed}_ft`, pitting: 3 }
    );
    rubStroke(ctx, footPts, { color: col, width: 1.9, alpha: isFar ? 0.72 : 0.94, seed: `${lSeed}_fo` });
  };

  // 1. Far leg & far crank behind frame
  drawCarvedLeg(pelican.legFar, true, 'pel_legF');
  rubStroke(ctx, [[bike.bb.x, bike.bb.y], [bike.pedalFar.x, bike.pedalFar.y]], {
    color: HAN.paperMuted,
    width: 2.4,
    alpha: 0.72,
    seed: 'pel_crankF',
  });

  // 2. Far wing reaching behind neck toward handlebars
  rubStroke(
    ctx,
    sampleQuad([pelican.wingFar.root.x, pelican.wingFar.root.y], [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 7], [pelican.wingFar.end.x, pelican.wingFar.end.y], 8),
    { color: HAN.paperAsh, width: 2.4, alpha: 0.74, seed: 'pel_wingF' }
  );

  // 3. Chariot-style bicycle wheels
  drawHanBikeWheel(bike.rearWheel, 'pel_wR');
  drawHanBikeWheel(bike.frontWheel, 'pel_wF');

  // 4. Spoked bronze-disc chainring & twin carved chain lines
  rubStroke(ctx, sampleArc(bike.bb.x, bike.bb.y, 11, 11, 0, Math.PI * 2, 14), { color: HAN.paperAsh, width: 2.1, alpha: 0.88, seed: 'pel_ring' });
  for (let i = 0; i < 4; i++) {
    const a = pose.pedalAngle + (i / 4) * Math.PI;
    rubStroke(
      ctx,
      [
        [bike.bb.x - Math.cos(a) * 9.5, bike.bb.y - Math.sin(a) * 9.5],
        [bike.bb.x + Math.cos(a) * 9.5, bike.bb.y + Math.sin(a) * 9.5],
      ],
      { color: HAN.paperMuted, width: 1.15, alpha: 0.65, seed: `pel_crsp_${i}` }
    );
  }
  rubStroke(ctx, [[bike.bb.x, bike.bb.y - 10], [bike.rearWheel.x, bike.rearWheel.y - 4]], { color: HAN.paperMuted, width: 1.5, alpha: 0.74, seed: 'pel_ch1' });
  rubStroke(ctx, [[bike.bb.x, bike.bb.y + 10], [bike.rearWheel.x, bike.rearWheel.y + 4]], { color: HAN.paperMuted, width: 1.5, alpha: 0.74, seed: 'pel_ch2' });

  // 5. Carved stone-relief bicycle diamond frame, fork, cruiser bars & Han bronze fitting scroll
  const frameSegs = [
    [[bike.rearWheel.x, bike.rearWheel.y], [bike.bb.x, bike.bb.y]],
    [[bike.bb.x, bike.bb.y], [bike.seatCluster.x, bike.seatCluster.y]],
    [[bike.seatCluster.x, bike.seatCluster.y], [bike.rearWheel.x, bike.rearWheel.y]],
    [[bike.seatCluster.x, bike.seatCluster.y], [bike.headTop.x, bike.headTop.y]],
    [[bike.headTop.x, bike.headTop.y], [bike.headBottom.x, bike.headBottom.y]],
    [[bike.headBottom.x, bike.headBottom.y], [bike.bb.x, bike.bb.y]],
    [[bike.headTop.x, bike.headTop.y], [bike.frontWheel.x, bike.frontWheel.y]],
  ];
  frameSegs.forEach((seg, idx) => {
    ctx.strokeStyle = HAN.inkBlack;
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    ctx.moveTo(seg[0][0], seg[0][1]);
    ctx.lineTo(seg[1][0], seg[1][1]);
    ctx.stroke();

    rubStroke(ctx, seg, { color: HAN.stoneWhite, width: 3.5, alpha: 0.96, seed: `pel_fr_${idx}` });
  });

  // Seatpost, handlebar stem, sweeping cruiser handlebars & miniature Han cloud-scroll ornament
  rubStroke(ctx, [[bike.seatCluster.x, bike.seatCluster.y], [bike.saddle.x + 2, bike.saddle.y]], { width: 2.8, seed: 'pel_spost' });
  rubStroke(ctx, [[bike.headTop.x, bike.headTop.y], [bike.stemTop.x, bike.stemTop.y]], { width: 3.0, seed: 'pel_stem' });
  rubStroke(ctx, sampleQuad([bike.stemTop.x, bike.stemTop.y], [bike.stemTop.x - 4, bike.stemTop.y - 4], [bike.handleGrip.x, bike.handleGrip.y], 7), {
    width: 3.0,
    seed: 'pel_bars',
  });
  // Ornamental Han bronze cloud-scroll prow fitting under head tube
  rubStroke(ctx, sampleArc(bike.headBottom.x - 6, bike.headBottom.y + 4, 5.5, 5.5, 0.2, Math.PI * 1.65, 8), {
    color: HAN.stoneWhite,
    width: 1.6,
    alpha: 0.78,
    seed: 'pel_scroll',
  });
  rubStroke(ctx, sampleQuad([bike.headTop.x + 2, bike.headTop.y + 3], [bike.headTop.x + 11, bike.headTop.y - 1], [bike.headTop.x + 14, bike.headTop.y + 5], 6), {
    color: HAN.paperAsh,
    width: 1.5,
    alpha: 0.78,
    seed: 'pel_prow',
    taperEnd: true,
  });

  // Carved saddle & dome bell
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.ellipse(bike.saddle.x, bike.saddle.y, 15, 5, -0.06, 0, Math.PI * 2);
    },
    [bike.saddle.x - 16, bike.saddle.y - 7, 32, 14],
    { reliefAlpha: 0.36, seed: 'pel_sad', pitting: 4 }
  );
  rubStroke(ctx, sampleArc(bike.saddle.x, bike.saddle.y, 15, 5, 0, Math.PI * 2, 14), { width: 2.1, seed: 'pel_sadO' });
  rubStroke(ctx, sampleArc(bike.bell.x, bike.bell.y, 4.8, 4.8, Math.PI, Math.PI * 2, 8), { width: 2.0, seed: 'pel_bell' });

  // 6. Pelican Tail Plumes (splayed Han carved feathers matching upper auspicious birds!)
  const tailPts = [
    [pelican.tailBase.x + 6, pelican.tailBase.y - 8],
    [pelican.tailTip.x, pelican.tailTip.y],
    [pelican.tailTip.x + 6, pelican.tailTip.y + 8],
    [pelican.tailTip.x + 2, pelican.tailTip.y + 15],
    [pelican.tailBase.x + 4, pelican.tailBase.y + 10],
  ];
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(tailPts[0][0], tailPts[0][1]);
      for (let i = 1; i < tailPts.length; i++) c.lineTo(tailPts[i][0], tailPts[i][1]);
      c.closePath();
    },
    [pelican.tailTip.x - 4, pelican.tailTip.y - 4, 38, 34],
    { reliefAlpha: 0.32, seed: 'pel_tail', pitting: 6 }
  );
  rubStroke(ctx, [...tailPts, tailPts[0]], { width: 2.5, seed: 'pel_tailO' });
  rubStroke(ctx, [[pelican.tailBase.x + 2, pelican.tailBase.y - 1], [pelican.tailTip.x + 4, pelican.tailTip.y + 4]], {
    color: HAN.paperAsh,
    width: 1.45,
    seed: 'pel_tq1',
  });
  rubStroke(ctx, [[pelican.tailBase.x + 3, pelican.tailBase.y + 4], [pelican.tailTip.x + 4, pelican.tailTip.y + 11]], {
    color: HAN.paperAsh,
    width: 1.45,
    seed: 'pel_tq2',
  });

  // 7. Plump Carved Pelican Torso (deeper charcoal stone face so the bright hatched wing POPS cleanly!)
  const torsoTop = sampleCubic(
    [pelican.tailBase.x + 2, pelican.tailBase.y],
    [pelican.tailBase.x + 10, pelican.chest.y - 26],
    [pelican.chest.x + 12, pelican.chest.y - 22],
    [pelican.chest.x + 16, pelican.chest.y + 2],
    12
  );
  const torsoBot = sampleCubic(
    [pelican.chest.x + 16, pelican.chest.y + 2],
    [pelican.chest.x + 12, pelican.hip.y + 12],
    [pelican.hip.x - 14, pelican.hip.y + 10],
    [pelican.tailBase.x + 2, pelican.tailBase.y],
    12
  );
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(torsoTop[0][0], torsoTop[0][1]);
      for (let i = 1; i < torsoTop.length; i++) c.lineTo(torsoTop[i][0], torsoTop[i][1]);
      for (let i = 1; i < torsoBot.length; i++) c.lineTo(torsoBot[i][0], torsoBot[i][1]);
      c.closePath();
    },
    [pelican.tailBase.x - 4, pelican.chest.y - 28, 76, 62],
    { reliefAlpha: 0.21, seed: 'pel_torso', pitting: 24 }
  );
  rubStroke(ctx, torsoTop, { width: 3.0, seed: 'pel_tTop' });
  rubStroke(ctx, torsoBot, { width: 3.0, seed: 'pel_tBot' });

  // Sculpted Han breast spiral curl & incised chest plumage arcs
  rubStroke(ctx, sampleArc(pelican.chest.x - 1, pelican.chest.y + 1, 11.5, 9.5, -0.8, Math.PI * 0.85, 8), {
    color: HAN.stoneWhite,
    width: 1.85,
    alpha: 0.82,
    seed: 'pel_chestC',
  });
  rubStroke(ctx, sampleArc(pelican.chest.x - 10, pelican.chest.y + 12, 8.5, 6.5, -0.4, Math.PI * 0.7, 7), {
    color: HAN.paperAsh,
    width: 1.35,
    alpha: 0.68,
    seed: 'pel_chestC2',
  });

  // 8. Graceful S-Curved Pelican Neck
  const neckBack = sampleCubic(
    [pelican.neckBase.x - 7, pelican.neckBase.y + 4],
    [pelican.neckMid.x - 13, pelican.neckMid.y + 6],
    [pelican.head.x - 14, pelican.head.y + 12],
    [pelican.head.x - 9, pelican.head.y + 2],
    10
  );
  const neckFront = sampleCubic(
    [pelican.head.x + 9, pelican.head.y + 3],
    [pelican.head.x + 3, pelican.head.y + 18],
    [pelican.neckMid.x + 6, pelican.neckMid.y + 8],
    [pelican.neckBase.x + 9, pelican.neckBase.y + 4],
    10
  );
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(neckBack[0][0], neckBack[0][1]);
      for (let i = 1; i < neckBack.length; i++) c.lineTo(neckBack[i][0], neckBack[i][1]);
      c.lineTo(neckFront[0][0], neckFront[0][1]);
      for (let i = 1; i < neckFront.length; i++) c.lineTo(neckFront[i][0], neckFront[i][1]);
      c.closePath();
    },
    [pelican.neckMid.x - 18, pelican.head.y - 2, 46, 62],
    { reliefAlpha: 0.34, seed: 'pel_neck', pitting: 12 }
  );
  rubStroke(ctx, neckBack, { width: 2.8, seed: 'pel_nB' });
  rubStroke(ctx, neckFront, { width: 2.8, seed: 'pel_nF' });
  rubStroke(
    ctx,
    sampleQuad([pelican.neckBase.x, pelican.neckBase.y - 2], [pelican.neckMid.x - 3, pelican.neckMid.y + 4], [pelican.head.x - 1, pelican.head.y + 10], 7),
    { color: HAN.paperAsh, width: 1.4, alpha: 0.66, seed: 'pel_nMid' }
  );

  // 9. Signature Pelican Gular Pouch (darker ribbed relief) & Hooked Long Bill (brighter carved ivory relief!)
  const pouchCurve = sampleCubic(
    [pelican.beakLowBase.x, pelican.beakLowBase.y],
    [pelican.pouchCtrl1.x, pelican.pouchCtrl1.y],
    [pelican.pouchCtrl2.x, pelican.pouchCtrl2.y],
    [pelican.beakLowTip.x, pelican.beakLowTip.y],
    12
  );
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pouchCurve[0][0], pouchCurve[0][1]);
      for (let i = 1; i < pouchCurve.length; i++) c.lineTo(pouchCurve[i][0], pouchCurve[i][1]);
      c.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
      c.closePath();
    },
    [pelican.beakLowBase.x - 2, pelican.beakLowBase.y - 8, 76, 40],
    { reliefAlpha: 0.2, seed: 'pel_pouch', hatch: true, hatchSpacing: 6.4, hatchAngle: 0.55, hatchAlpha: 0.38, pitting: 10 }
  );
  rubStroke(ctx, pouchCurve, { width: 2.7, seed: 'pel_pOut' });
  rubStroke(
    ctx,
    sampleCubic(
      [pelican.beakLowBase.x + 6, pelican.beakLowBase.y - 1],
      [pelican.pouchCtrl1.x + 2, pelican.pouchCtrl1.y - 8],
      [pelican.pouchCtrl2.x - 2, pelican.pouchCtrl2.y - 7],
      [pelican.beakLowTip.x - 6, pelican.beakLowTip.y - 1],
      9
    ),
    { color: HAN.stoneWhite, width: 1.45, alpha: 0.72, seed: 'pel_pRib' }
  );

  // Upper hooked bill (luminous pale stone-relief contrast against darker pouch!)
  const billTop = sampleQuad(
    [pelican.beakTopBase.x, pelican.beakTopBase.y],
    [(pelican.beakTopBase.x + pelican.beakTip.x) * 0.52, pelican.beakTopBase.y - 2],
    [pelican.beakTip.x, pelican.beakTip.y],
    10
  );
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(billTop[0][0], billTop[0][1]);
      for (let i = 1; i < billTop.length; i++) c.lineTo(billTop[i][0], billTop[i][1]);
      c.lineTo(pelican.beakHook.x, pelican.beakHook.y);
      c.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
      c.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
      c.closePath();
    },
    [pelican.beakLowBase.x, pelican.beakTopBase.y - 4, 80, 22],
    { reliefAlpha: 0.45, seed: 'pel_bill', pitting: 8 }
  );
  rubStroke(ctx, [...billTop, [pelican.beakHook.x, pelican.beakHook.y], [pelican.beakTip.x - 4, pelican.beakTip.y + 4], [pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5]], {
    width: 2.6,
    seed: 'pel_bOut',
  });
  rubStroke(ctx, [[pelican.beakTopBase.x + 4, pelican.beakTopBase.y + 4], [pelican.beakTip.x - 8, pelican.beakTip.y + 2]], {
    color: HAN.paperAsh,
    width: 1.35,
    alpha: 0.74,
    seed: 'pel_bMid',
  });

  // 10. Sculpted Pelican Head Crown + Flowing Han Head Crest + Dignified Almond Eye
  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
    },
    [pelican.head.x - 16, pelican.head.y - 16, 32, 32],
    { reliefAlpha: 0.36, seed: 'pel_head', pitting: 8 }
  );
  rubStroke(ctx, sampleArc(pelican.head.x, pelican.head.y, 14.5, 14.5, 0, Math.PI * 2, 16), { width: 2.7, seed: 'pel_hdO' });

  // Wispy Han phoenix-style head crest feathers
  rubStroke(ctx, sampleQuad([pelican.crest[0].x, pelican.crest[0].y], [pelican.crest[1].x + 2, pelican.crest[1].y - 5], [pelican.crest[1].x - 5, pelican.crest[1].y - 1], 7), {
    width: 2.2,
    seed: 'pel_cr1',
    taperEnd: true,
  });
  rubStroke(ctx, [[pelican.crest[0].x - 1, pelican.crest[0].y + 4], [pelican.crest[2].x - 4, pelican.crest[2].y + 1]], {
    color: HAN.paperAsh,
    width: 1.85,
    seed: 'pel_cr2',
    taperEnd: true,
  });

  // Dignified Eastern Han carved almond eye (deadpan imperial composure!)
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = HAN.inkBlack;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 4.8, 3.3, 0, 0, Math.PI * 2);
  ctx.fill();
  rubStroke(ctx, sampleArc(ex, ey, 4.8, 3.3, 0, Math.PI * 2, 10), { color: HAN.stoneWhite, width: 1.8, seed: 'pel_eye' });
  ctx.fillStyle = HAN.stoneWhite;
  ctx.beginPath();
  ctx.arc(ex + 1.0, ey - 0.2, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // 11. Near Wing — Luminous Shallow Relief + CLASSIC HAN PARALLEL DIAGONAL HATCHING (平行斜线阴刻纹!)
  const wingBot = sampleQuad(
    [pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4],
    [pelican.wingNear.mid.x - 14, pelican.wingNear.mid.y + 15],
    [pelican.wingNear.end.x + 2, pelican.wingNear.end.y + 3],
    9
  );
  const wingTop = sampleQuad(
    [pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4],
    [pelican.wingNear.root.x + 6, pelican.wingNear.root.y - 10],
    [pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4],
    9
  );
  // Subtle dark carved undercut groove separating wing from torso
  ctx.save();
  ctx.strokeStyle = HAN.inkDeep;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(wingBot[0][0], wingBot[0][1] + 2);
  for (let i = 1; i < wingBot.length; i++) ctx.lineTo(wingBot[i][0], wingBot[i][1] + 2);
  ctx.stroke();
  ctx.restore();

  drawReliefBody(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(wingBot[0][0], wingBot[0][1]);
      for (let i = 1; i < wingBot.length; i++) c.lineTo(wingBot[i][0], wingBot[i][1]);
      c.lineTo(wingTop[0][0], wingTop[0][1]);
      for (let i = 1; i < wingTop.length; i++) c.lineTo(wingTop[i][0], wingTop[i][1]);
      c.closePath();
    },
    [pelican.wingNear.root.x - 18, pelican.wingNear.root.y - 12, 62, 42],
    {
      reliefAlpha: 0.46,
      seed: 'pel_wingN',
      hatch: true,
      hatchSpacing: 4.6,
      hatchAngle: -0.62,
      hatchAlpha: 0.78,
      hatchWidth: 1.4,
      pitting: 10,
    }
  );
  rubStroke(ctx, wingBot, { width: 2.8, seed: 'pel_wNB' });
  rubStroke(ctx, wingTop, { width: 2.8, seed: 'pel_wNT' });
  rubStroke(
    ctx,
    sampleQuad([pelican.wingNear.root.x - 9, pelican.wingNear.root.y + 3], [pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 7], [pelican.wingNear.end.x - 5, pelican.wingNear.end.y], 7),
    { color: HAN.stoneWhite, width: 1.9, alpha: 0.9, seed: 'pel_wCov' }
  );

  // 12. Near Leg + Near Crank & Carved Pedal on top
  drawCarvedLeg(pelican.legNear, false, 'pel_legN');
  rubStroke(ctx, [[bike.bb.x, bike.bb.y], [bike.pedalNear.x, bike.pedalNear.y]], {
    color: HAN.stoneWhite,
    width: 3.1,
    alpha: 0.95,
    seed: 'pel_crankN',
  });
  rubStroke(ctx, [[bike.pedalNear.x - 6, bike.pedalNear.y], [bike.pedalNear.x + 6, bike.pedalNear.y]], {
    color: HAN.stoneWhite,
    width: 3.5,
    alpha: 0.97,
    seed: 'pel_pedN',
  });

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Scene 03 Export
// ---------------------------------------------------------------------------

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale } = env;

    // 1. Baked museum-grade Eastern Han stone rubbing slab
    const bg = getHanBackground(renderScale);
    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Imperial Eastern Han Chariot-and-Horse Procession (车马出行图) marching along ROAD_Y = 790
    // Moves steadily rightward at 148 units/s (slower than pelican's 170.7 units/s) so our pelican
    // glides steadily closer to the chariot through Bar 2 without EVER colliding with chariot spokes!
    const vProc = 148;
    const dtFromHero = localT - 3.0;
    const chariotX = 746 + dtFromHero * vProc;
    const rearRiderX = 192 + dtFromHero * vProc;
    const leadHeraldX = chariotX + 398;
    const rearFootmanX = rearRiderX - 302;

    // Lead banner herald (establishes imperial procession in Bar 1, exits right before Bar 2)
    if (leadHeraldX > -150 && leadHeraldX < PANEL_SIZE + 150) {
      drawMountedRider(ctx, leadHeraldX, ROAD_Y, globalT, 'herald');
    }

    // Rear ceremonial foot attendant (enters smoothly in Bar 3 to keep procession continuous)
    if (rearFootmanX > -95 && rearFootmanX < PANEL_SIZE + 95) {
      drawFootAttendant(ctx, rearFootmanX, ROAD_Y, globalT);
    }

    // Rear mounted halberdier (持戟骑吏) escorting right behind our pelican
    if (rearRiderX > -170 && rearRiderX < PANEL_SIZE + 170) {
      drawMountedRider(ctx, rearRiderX, ROAD_Y, globalT, 'halberdier');
    }

    // Lead canopied chariot (轺车) & monumental prancing Han stallion ahead of our pelican
    if (chariotX > -290 && chariotX < PANEL_SIZE + 220) {
      drawHanChariot(ctx, chariotX, ROAD_Y, globalT, pelicanLocalX);
    }

    // 3. Stone-carved rubbing Pelican & Chariot-Wheel Bicycle seamlessly mixed into the procession!
    const pose = computePelicanPose(globalT, { scale: 1.22 });
    drawHanRubbingPelican(ctx, pose, pelicanLocalX, ROAD_Y, globalT);

    // 4. Crisp stone-tablet stele Era Title Card in top-left (strictly monochrome ink & stone white!)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(18, 17, 15, 0.92)',
      border: 'rgba(231, 223, 208, 0.68)',
      accent: HAN.stoneWhite,
      titleColor: '#f2ebdc',
      subColor: 'rgba(210, 201, 184, 0.90)',
      cnFont: '700 31px "Songti SC", "STSong", serif',
      enFont: 'italic 500 17px "Georgia", serif',
      eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
      x: 34,
      y: 66,
    });
  },
};
