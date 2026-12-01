/**
 * Scene 04: 唐代白描 · Tang Baimiao Ink Line (c. 750 CE, "吴带当风")
 * Time span: 23.0 – 29.0 s (3 bars @ 120 BPM)
 *
 * Homage to High-Tang "Sage of Painting" Wu Daozi (吴道子《送子天王图》) and Dunhuang
 * Tang baimiao scrolls: PURE ink linework without color fills on luminous warm Xuan paper.
 * Uses the shared Chinese Ink Engine (`src/kit/ink.js`) + `p5.brush` dry-ink textures:
 * multi-lobed Tang scrolling auspicious clouds, airy Chang'an distant misty hills & pavilion,
 * gnarled sculptural weeping willow & crisp ink bamboo behind a water-worn Taihu scholar rock,
 * a poised High-Tang court lady raising a silk round fan with wind-whipped robes gazing in awe,
 * and our pure-ink baimiao pelican charging into a heroic Bar-2 headwind gale with liquid-smooth
 * soaring twin celestial silk ribbons (天衣披帛), streaming head/tail plumes, whirling ink willow
 * leaves & apricot blossoms, and Tang flying-wind qi ribbons trailing off the spinning wheels!
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, lerp, smoothstep } from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  drawEraTitleCard,
  drawInkStroke,
  drawInkWash,
  drawSealStamp,
  drawXuanPaper,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[3];

// Pure High-Tang Baimiao ink tonal palette (strictly zero color fills!)
const TANG = {
  paper: '#efe7d6',
  paperLight: '#f5efe1',
  paperShade: '#e0d6c0',
  jiao: '#141311', // 焦墨
  nong: '#262420', // 浓墨
  zhong: '#433f38', // 重墨
  dan: '#6e695f', // 淡墨
  qing: '#a8a194', // 清墨
  cinnabar: '#b63527', // 朱砂 (strictly for seal stamp & title accent)
};

/**
 * Compute Bar-2 Tang wind gust envelope (0..1) and total wind strength.
 * Gentle Tang breeze in Bars 1 & 3; heroic "吴带当风" headwind gale across Bar 2 (localT 2.0..4.0 s).
 */
function computeWindState(localT, beat) {
  const gust = smoothstep(1.68, 2.32, localT) * (1 - smoothstep(3.68, 4.42, localT));
  const beatSurge = beat ? beat.beatPulse * 0.16 * (0.45 + gust * 0.85) : 0;
  const strength = 0.48 + gust * 1.38 + beatSurge;
  return { gust, strength };
}

/**
 * Sample a cubic Bezier curve into `steps + 1` points `[x, y]`.
 */
function sampleCubic(p0, p1, p2, p3, steps = 16) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
    const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
    pts.push([x, y]);
  }
  return pts;
}

/**
 * Sample a quadratic Bezier curve into `steps + 1` points `[x, y]`.
 */
function sampleQuad(p0, p1, p2, steps = 12) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x = mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0];
    const y = mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1];
    pts.push([x, y]);
  }
  return pts;
}

/**
 * Smoothly subdivide a closed control polygon using quadratic midpoint B-spline interpolation
 * so sculpted organic contours (e.g. Taihu garden rock) have fluid curvilinear brushwork!
 */
function sampleClosedSmoothPoly(ctrlPts, segSteps = 6) {
  const n = ctrlPts.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = ctrlPts[(i - 1 + n) % n];
    const p1 = ctrlPts[i];
    const p2 = ctrlPts[(i + 1) % n];
    const m0 = [(p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5];
    const m1 = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
    const seg = sampleQuad(m0, p1, m1, segSteps);
    for (let j = i === 0 ? 0 : 1; j < seg.length; j++) {
      out.push(seg[j]);
    }
  }
  return out;
}

/**
 * Calligraphic High-Tang Orchid-Leaf / Iron-Wire variable-pressure stroke (`兰叶描 / 莼菜条描`).
 * Renders a smooth, razor-sharp variable-width brush polygon with authentic Tang brush
 * lift-and-press pressure cadence (提按顿挫) at 4K!
 */
function drawOrchidLine(ctx, pts, opts = {}) {
  if (!pts || pts.length < 2) return;
  const {
    color = TANG.nong,
    width = 3.0,
    alpha = 0.94,
    profile = 'orchid', // 'orchid' | 'iron' | 'whip' | 'leaf'
    fadeEnd = false,
    swells = 1.6,
    phase = 0,
  } = opts;

  const n = pts.length;
  const left = new Array(n);
  const right = new Array(n);

  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy;
    const ny = dx;

    const u = i / (n - 1);
    let p = 1;
    if (profile === 'orchid') {
      const env = Math.pow(Math.sin(Math.PI * clamp(u, 0.015, 0.985)), 0.52);
      const rhythm = 0.82 + 0.28 * Math.sin(u * Math.PI * swells + phase);
      p = Math.max(0.14, env * rhythm);
    } else if (profile === 'leaf') {
      p = Math.max(0.06, Math.sin(Math.pow(u, 0.68) * Math.PI));
    } else if (profile === 'whip') {
      const start = smoothstep(0, 0.08, u);
      const tail = Math.pow(1 - u, 0.92);
      p = Math.max(0.09, (0.34 + 0.66 * start) * (0.12 + 0.96 * tail));
    } else {
      const ends = 0.72 + 0.28 * Math.sin(Math.PI * clamp(u, 0.02, 0.98));
      p = ends * (0.94 + 0.08 * Math.sin(u * Math.PI * 2 + phase));
    }

    const hw = width * 0.5 * p;
    left[i] = [pts[i][0] + nx * hw, pts[i][1] + ny * hw];
    right[i] = [pts[i][0] - nx * hw, pts[i][1] - ny * hw];
  }

  ctx.save();
  if (fadeEnd) {
    const grad = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[n - 1][0], pts[n - 1][1]);
    grad.addColorStop(0, color);
    grad.addColorStop(0.68, color);
    grad.addColorStop(0.9, TANG.dan);
    grad.addColorStop(1, 'rgba(168, 161, 148, 0.06)');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = color;
  }
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
  for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a double-contoured High-Tang auspicious scrolling cloud (盛唐双勾如意流云):
 * classic multi-lobed ruyi cloud head (如意云头) with spiral inner curls and long
 * wind-swept silk cloud tails drifting smoothly right-to-left!
 */
function drawTangCloud(ctx, cx, cy, scale, tone, alpha, stretch, seed) {
  // Softly fade clouds passing behind the upper-right calligraphic inscription sanctuary
  const colophonMask = smoothstep(790, 865, cx) * (1 - smoothstep(340, 415, cy));
  const finalAlpha = alpha * (1 - colophonMask * 0.76);
  if (finalAlpha <= 0.03) return;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  const s = stretch;
  drawInkWash(ctx, 18 * s, 0, 62 * s, 20, {
    color: TANG.qing,
    alpha: finalAlpha * 0.14,
    seed: `cloud_w_${seed}`,
    edgeRing: false,
  });

  // Main sweeping triple-lobe Tang ruyi cloud crown spiraling into an inner curl
  const mainCrown = [
    ...sampleCubic([-118 * s, 12], [-72 * s, 2], [-34 * s, -6], [-6 * s, -12], 12),
    ...sampleCubic([-6 * s, -12], [6 * s, -36], [38 * s, -38], [50 * s, -18], 12).slice(1),
    ...sampleCubic([50 * s, -18], [76 * s, -24], [94 * s, -2], [80 * s, 14], 12).slice(1),
    ...sampleCubic([80 * s, 14], [64 * s, 26], [36 * s, 18], [40 * s, 2], 10).slice(1),
    ...sampleCubic([40 * s, 2], [44 * s, -12], [62 * s, -8], [58 * s, 4], 8).slice(1),
  ];
  drawOrchidLine(ctx, mainCrown, {
    color: tone,
    width: 2.8,
    alpha: finalAlpha * 0.94,
    profile: 'orchid',
    swells: 2.6,
  });

  // Parallel inner echo-line (Tang 双勾流云)
  const innerEcho = [
    ...sampleCubic([-86 * s, 16], [-48 * s, 8], [-16 * s, 6], [10 * s, -4], 10),
    ...sampleCubic([10 * s, -4], [24 * s, -24], [48 * s, -22], [54 * s, -6], 10).slice(1),
  ];
  drawInkStroke(ctx, innerEcho, {
    mode: 'baimiao',
    color: tone,
    width: 1.5,
    alpha: finalAlpha * 0.72,
    seed: `cloud_echo_${seed}`,
  });

  // Lower counter-scroll volute + flowing wind-ribbon tail
  const lowerRibbon = [
    ...sampleCubic([-144 * s, 20], [-88 * s, 26], [-34 * s, 14], [14 * s, 18], 14),
    ...sampleCubic([14 * s, 18], [52 * s, 22], [96 * s, 28], [112 * s, 10], 10).slice(1),
    ...sampleCubic([112 * s, 10], [122 * s, -4], [102 * s, -16], [90 * s, -4], 8).slice(1),
  ];
  drawOrchidLine(ctx, lowerRibbon, {
    color: tone,
    width: 2.1,
    alpha: finalAlpha * 0.82,
    profile: 'whip',
  });

  // Gossamer trailing cloud whiskers streaming off to the left
  const w1 = sampleQuad([-60 * s, 0], [-116 * s, -8], [-174 * s, 2], 12);
  const w2 = sampleQuad([-26 * s, 24], [-86 * s, 32], [-152 * s, 24], 12);
  drawOrchidLine(ctx, w1, { color: tone, width: 1.65, alpha: finalAlpha * 0.68, profile: 'whip', fadeEnd: true });
  drawOrchidLine(ctx, w2, { color: tone, width: 1.4, alpha: finalAlpha * 0.56, profile: 'whip', fadeEnd: true });

  ctx.restore();
}

/**
 * Draw delicate pale-ink distant Chang'an pavilion roof nestled in valley mist
 * (pure baimiao linework in 淡墨/清墨 — airy High-Tang Chang'an atmosphere!).
 */
function drawDistantTangPavilion(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.88, 0.88);

  drawInkWash(ctx, 0, 26, 98, 22, { color: TANG.paperLight, alpha: 0.72, seed: 'pav_mist', edgeRing: false });

  const tone = TANG.dan;
  const soft = TANG.qing;

  // Sweeping Tang double-eaved hip-and-gable roof (盛唐歇山飞檐)
  const upperRoofTop = sampleQuad([-48, -28], [0, -54], [48, -28], 12);
  const upperEave = sampleQuad([-54, -26], [0, -32], [54, -26], 12);
  const lowerEaveL = sampleQuad([-68, -4], [-34, -10], [-18, -14], 8);
  const lowerEaveR = sampleQuad([18, -14], [34, -10], [68, -4], 8);
  const lowerDeck = sampleQuad([-64, -2], [0, -7], [64, -2], 12);

  drawOrchidLine(ctx, upperRoofTop, { color: tone, width: 2.0, alpha: 0.46, profile: 'orchid' });
  drawOrchidLine(ctx, upperEave, { color: tone, width: 2.2, alpha: 0.5, profile: 'orchid' });
  drawOrchidLine(ctx, lowerEaveL, { color: tone, width: 1.8, alpha: 0.44, profile: 'orchid' });
  drawOrchidLine(ctx, lowerEaveR, { color: tone, width: 1.8, alpha: 0.44, profile: 'orchid' });
  drawOrchidLine(ctx, lowerDeck, { color: tone, width: 2.0, alpha: 0.48, profile: 'orchid' });

  // Central roof ridge with classic Tang chiwen owl-tail finials (鸱吻)
  drawInkStroke(ctx, [[-18, -43], [18, -43]], { mode: 'baimiao', color: tone, width: 1.9, alpha: 0.5, seed: 'pav_r' });
  drawInkStroke(ctx, [[-18, -43], [-21, -50]], { mode: 'baimiao', color: tone, width: 1.5, alpha: 0.46, seed: 'pav_fl' });
  drawInkStroke(ctx, [[18, -43], [21, -50]], { mode: 'baimiao', color: tone, width: 1.5, alpha: 0.46, seed: 'pav_fr' });

  // Delicate slender timber pillars & veranda railings fading gently into mist
  const pillars = [-42, -20, 0, 20, 42];
  for (let i = 0; i < pillars.length; i++) {
    const px = pillars[i];
    drawOrchidLine(ctx, [[px, -4], [px, 24]], { color: soft, width: 1.4, alpha: 0.44, profile: 'whip', fadeEnd: true });
    if (Math.abs(px) <= 22) {
      drawOrchidLine(ctx, [[px, -28], [px, -9]], { color: soft, width: 1.25, alpha: 0.42, profile: 'iron' });
    }
  }
  drawInkStroke(ctx, [[-48, 12], [48, 12]], { mode: 'baimiao', color: soft, width: 1.2, alpha: 0.38, seed: 'pav_rail' });

  ctx.restore();
}

/**
 * Draw a sculpted smooth-contoured pure-baimiao Taihu garden rock (太湖石) with crisp
 * wind-swept Tang ink bamboo (风竹 — segmented culms + classic "个/介" bamboo leaf clusters!).
 */
function drawTaihuRockAndBamboo(ctx, x, y, windBend, globalT) {
  ctx.save();
  ctx.translate(x, y);

  drawInkWash(ctx, 14, 8, 76, 13, { color: TANG.dan, alpha: 0.15, seed: 'taihu_shadow', edgeRing: false });

  // 5 crisp segmented bamboo culms arching gracefully leftward in the gale (staying cleanly below seal!)
  const stalks = [
    { ox: -22, h: 218, lean: -48, phase: 0.3, tone: TANG.zhong, w: 3.1 },
    { ox: 2, h: 282, lean: -70, phase: 1.1, tone: TANG.nong, w: 3.6 },
    { ox: 26, h: 242, lean: -54, phase: 2.0, tone: TANG.zhong, w: 3.0 },
    { ox: 48, h: 196, lean: -36, phase: 2.8, tone: TANG.dan, w: 2.5 },
    { ox: -4, h: 176, lean: -30, phase: 3.6, tone: TANG.dan, w: 2.4 },
  ];

  const drawBambooLeafCluster = (ax, ay, baseAng, count, tone, alpha, leafScale) => {
    for (let l = 0; l < count; l++) {
      const spread = (l - (count - 1) * 0.5) * 0.28;
      const ang = baseAng + spread;
      const len = (24 + ((l * 7) % 13)) * leafScale;
      const midX = ax + Math.cos(ang) * len * 0.52;
      const midY = ay + Math.sin(ang) * len * 0.52 - 3.5;
      const tipX = ax + Math.cos(ang) * len;
      const tipY = ay + Math.sin(ang) * len + 4.5;
      drawOrchidLine(ctx, sampleQuad([ax, ay], [midX, midY], [tipX, tipY], 8), {
        color: tone,
        width: 4.1 * leafScale,
        alpha,
        profile: 'leaf',
      });
    }
  };

  for (let s = 0; s < stalks.length; s++) {
    const st = stalks[s];
    const sway = Math.sin(globalT * 4.2 + st.phase) * (5 + windBend * 10);
    const tipX = st.ox + st.lean * (0.58 + windBend * 0.96) + sway;
    const tipY = -st.h + windBend * 24;
    const ctrlX = st.ox + (tipX - st.ox) * 0.3;
    const ctrlY = -st.h * 0.54;

    const stalkPts = sampleQuad([st.ox, 4], [ctrlX, ctrlY], [tipX, tipY], 16);
    drawOrchidLine(ctx, stalkPts, { color: st.tone, width: st.w, alpha: 0.88, profile: 'whip' });

    const nodes = [0.24, 0.44, 0.64, 0.82, 0.96];
    for (let k = 0; k < nodes.length; k++) {
      const idx = Math.min(stalkPts.length - 1, Math.floor(nodes[k] * (stalkPts.length - 1)));
      const [nx, ny] = stalkPts[idx];

      ctx.strokeStyle = TANG.jiao;
      ctx.globalAlpha = 0.82;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(nx - st.w * 1.15, ny - 0.8);
      ctx.lineTo(nx + st.w * 1.15, ny + 1.0);
      ctx.stroke();

      if (k >= 1) {
        const flutter = Math.sin(globalT * 6.8 + s * 2.1 + k * 1.3) * (0.06 + windBend * 0.11);
        const side = (k + s) % 2 === 0 ? -1 : 1;
        const twigLen = 22 + (k === 4 ? 10 : 0);
        const twigAng = Math.PI + (side < 0 ? -0.38 : 0.18) - windBend * 0.2 + flutter;
        const tx = nx + Math.cos(twigAng) * twigLen;
        const ty = ny + Math.sin(twigAng) * twigLen;

        drawOrchidLine(ctx, [[nx, ny], [tx, ty]], {
          color: st.tone,
          width: 1.45,
          alpha: 0.82,
          profile: 'whip',
        });

        drawBambooLeafCluster(
          tx,
          ty,
          Math.PI - 0.14 - windBend * 0.18 + flutter,
          k >= 3 ? 4 : 3,
          s === 1 ? TANG.jiao : st.tone,
          s <= 2 ? 0.88 : 0.72,
          k === 4 ? 1.08 : 0.92
        );
      }
    }
  }

  // Smoothly subdivided curvilinear Taihu ornamental scholar's rock (纯白描太湖石 — zero boxy facets!)
  const rockCtrl = [
    [-46, 8],
    [-60, -14],
    [-40, -46],
    [-62, -78],
    [-34, -106],
    [-10, -120],
    [18, -106],
    [38, -124],
    [60, -92],
    [44, -64],
    [66, -38],
    [52, -10],
    [58, 8],
  ];
  const rockSmooth = sampleClosedSmoothPoly(rockCtrl, 6);

  ctx.save();
  ctx.fillStyle = TANG.paper;
  ctx.beginPath();
  ctx.moveTo(rockSmooth[0][0], rockSmooth[0][1]);
  for (let i = 1; i < rockSmooth.length; i++) ctx.lineTo(rockSmooth[i][0], rockSmooth[i][1]);
  ctx.closePath();
  ctx.fill();

  // Whisper-thin monochrome tonal sculpting inside rock hollows
  ctx.save();
  ctx.clip();
  drawInkWash(ctx, 22, -48, 54, 62, { color: TANG.dan, alpha: 0.14, seed: 'taihu_inner_v3', edgeRing: false });
  drawInkWash(ctx, -26, -72, 24, 32, { color: TANG.zhong, alpha: 0.08, seed: 'taihu_sh_v3', edgeRing: false });
  ctx.restore();

  // Fluid calligraphic outer contour (matching the smooth rock silhouette exactly!)
  drawInkStroke(ctx, rockSmooth, {
    mode: 'baimiao',
    color: TANG.nong,
    width: 2.6,
    alpha: 0.9,
    taperStart: false,
    taperEnd: false,
    seed: 'taihu_contour_v3',
  });

  // Sculpted water-worn Taihu cavities (涡洞) & rock texture creases
  const holeTop = sampleCubic([-18, -60], [-2, -80], [20, -72], [10, -50], 12);
  const holeBot = sampleCubic([10, -50], [2, -38], [-22, -44], [-18, -60], 12);
  drawOrchidLine(ctx, holeTop, { color: TANG.jiao, width: 2.4, alpha: 0.86 });
  drawOrchidLine(ctx, holeBot, { color: TANG.zhong, width: 1.6, alpha: 0.74 });

  const cavitySmall = sampleCubic([26, -92], [38, -102], [48, -90], [36, -82], 10);
  drawOrchidLine(ctx, cavitySmall, { color: TANG.nong, width: 1.8, alpha: 0.8 });

  const fold1 = sampleCubic([-40, -76], [-24, -56], [-32, -34], [-26, -6], 12);
  const fold2 = sampleCubic([34, -82], [22, -56], [42, -32], [34, -4], 12);
  const fold3 = sampleQuad([-12, -106], [-18, -90], [-8, -76], 8);
  drawOrchidLine(ctx, fold1, { color: TANG.zhong, width: 1.8, alpha: 0.76 });
  drawOrchidLine(ctx, fold2, { color: TANG.zhong, width: 1.7, alpha: 0.72 });
  drawOrchidLine(ctx, fold3, { color: TANG.dan, width: 1.4, alpha: 0.65 });

  // Wind-swept baimiao reeds framing rock base
  for (let g = 0; g < 8; g++) {
    const gx = -56 + g * 17;
    const blade = sampleQuad(
      [gx, 7],
      [gx - 14 - windBend * 16, -10],
      [gx - 34 - windBend * 26, -14 + (g % 3) * 5],
      7
    );
    drawOrchidLine(ctx, blade, { color: g % 2 === 0 ? TANG.nong : TANG.zhong, width: 2.1, alpha: 0.8, profile: 'whip' });
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw a sculptural, gnarled Tang ink weeping willow (盛唐风柳) on the left scroll bank!
 * Features an organically leaning S-curved trunk with flaring gnarled roots anchored into the bank,
 * graceful arching-then-drooping boughs, and billowing cascading willow tendrils (柳丝) laden with
 * calligraphic leaf clusters sweeping smoothly into the gale!
 */
function drawTangWillow(ctx, windBend, globalT) {
  ctx.save();

  // Organically leaning gnarled willow trunk curving gracefully out from left bank with flaring roots
  const trunkOuter = sampleCubic([-10, 814], [14, 718], [4, 535], [22, 365], 16)
    .concat(sampleCubic([22, 365], [32, 305], [52, 265], [88, 224], 12).slice(1));
  const trunkInner = sampleCubic([64, 808], [48, 720], [44, 542], [54, 378], 16)
    .concat(sampleCubic([54, 378], [62, 318], [76, 278], [104, 238], 12).slice(1));

  // Warm Xuan paper core + soft pale-ink sculptural bark wash
  ctx.fillStyle = TANG.paper;
  ctx.beginPath();
  ctx.moveTo(trunkOuter[0][0], trunkOuter[0][1]);
  for (const p of trunkOuter) ctx.lineTo(p[0], p[1]);
  for (let i = trunkInner.length - 1; i >= 0; i--) ctx.lineTo(trunkInner[i][0], trunkInner[i][1]);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, 22, 560, 32, 240, { color: TANG.dan, alpha: 0.16, seed: 'willow_bark_v3', edgeRing: false });
  ctx.restore();

  // Bold dry-brush xieyi & crisp baimiao trunk outlines + gnarled root spurs anchoring onto bank!
  drawInkStroke(ctx, trunkOuter, { mode: 'xieyi', color: TANG.jiao, width: 4.0, alpha: 0.92, seed: 'w_tr_l3' });
  drawInkStroke(ctx, trunkInner, { mode: 'baimiao', color: TANG.nong, width: 2.9, alpha: 0.9, seed: 'w_tr_r3' });
  drawOrchidLine(ctx, sampleQuad([46, 772], [62, 796], [88, 806], 8), { color: TANG.nong, width: 3.0, alpha: 0.86, profile: 'whip' });
  drawOrchidLine(ctx, sampleQuad([18, 778], [32, 798], [52, 812], 8), { color: TANG.zhong, width: 2.4, alpha: 0.78, profile: 'whip' });

  // Expressive gnarled willow bark knots & hollow crevices
  const knot = sampleCubic([26, 565], [38, 550], [34, 592], [22, 582], 10);
  drawOrchidLine(ctx, knot, { color: TANG.nong, width: 2.0, alpha: 0.78 });
  drawOrchidLine(ctx, sampleQuad([16, 718], [30, 646], [24, 594], 10), { color: TANG.zhong, width: 1.9, alpha: 0.68 });
  drawOrchidLine(ctx, sampleQuad([36, 535], [30, 458], [46, 382], 10), { color: TANG.zhong, width: 1.8, alpha: 0.66 });
  drawOrchidLine(ctx, sampleQuad([44, 344], [58, 302], [78, 266], 8), { color: TANG.dan, width: 1.5, alpha: 0.62 });

  // Graceful arching-then-drooping Tang willow boughs (staying cleanly below title card y > 155!)
  const sway = Math.sin(globalT * 2.7) * (4 + windBend * 8);
  const boughMain = sampleCubic(
    [82, 232],
    [164, 174 - windBend * 8],
    [262 - windBend * 18, 176 - windBend * 10 + sway * 0.4],
    [354 - windBend * 32, 236 - windBend * 14 + sway],
    18
  );
  const boughMid = sampleCubic(
    [62, 294],
    [136, 246 - windBend * 6],
    [224 - windBend * 16, 254 - windBend * 10 + sway * 0.5],
    [304 - windBend * 28, 304 - windBend * 14 + sway * 0.8],
    16
  );
  const boughHigh = sampleCubic(
    [76, 242],
    [84, 184 - windBend * 6],
    [152 - windBend * 12, 162 - windBend * 8],
    [232 - windBend * 22, 184 - windBend * 10 + sway * 0.6],
    14
  );
  const boughLow = sampleCubic(
    [48, 384],
    [98, 366],
    [146 - windBend * 12, 388 - windBend * 8],
    [186 - windBend * 20, 428 - windBend * 10 + sway * 0.5],
    12
  );

  for (const lb of [
    { pts: boughMain, w: 5.0, tone: TANG.jiao },
    { pts: boughMid, w: 3.6, tone: TANG.nong },
    { pts: boughHigh, w: 3.2, tone: TANG.zhong },
    { pts: boughLow, w: 2.5, tone: TANG.zhong },
  ]) {
    drawOrchidLine(ctx, lb.pts, { color: lb.tone, width: lb.w, alpha: 0.9, profile: 'whip' });
  }

  // Lush organic weeping willow tendrils (柳丝) cascading down & sweeping backward in fluid S-waves!
  const tendrils = [
    { limb: boughHigh, u: 0.48, len: 148, sweep: 0.84, curl: 26, phase: 0.4, tone: TANG.zhong, w: 1.5 },
    { limb: boughHigh, u: 0.84, len: 196, sweep: 1.04, curl: 40, phase: 1.3, tone: TANG.nong, w: 1.65 },
    { limb: boughMain, u: 0.28, len: 184, sweep: 0.9, curl: 28, phase: 2.1, tone: TANG.zhong, w: 1.55 },
    { limb: boughMain, u: 0.52, len: 242, sweep: 1.12, curl: 48, phase: 0.8, tone: TANG.jiao, w: 1.8 },
    { limb: boughMain, u: 0.72, len: 214, sweep: 1.02, curl: 38, phase: 3.0, tone: TANG.nong, w: 1.65 },
    { limb: boughMain, u: 0.95, len: 232, sweep: 1.24, curl: 54, phase: 1.7, tone: TANG.nong, w: 1.7 },
    { limb: boughMid, u: 0.32, len: 164, sweep: 0.86, curl: 24, phase: 3.6, tone: TANG.zhong, w: 1.5 },
    { limb: boughMid, u: 0.58, len: 204, sweep: 1.1, curl: 42, phase: 1.5, tone: TANG.nong, w: 1.65 },
    { limb: boughMid, u: 0.82, len: 188, sweep: 1.22, curl: 46, phase: 4.1, tone: TANG.dan, w: 1.45 },
    { limb: boughMid, u: 0.98, len: 162, sweep: 1.32, curl: 40, phase: 0.2, tone: TANG.dan, w: 1.35 },
    { limb: boughLow, u: 0.56, len: 128, sweep: 0.94, curl: 24, phase: 2.9, tone: TANG.dan, w: 1.35 },
    { limb: boughLow, u: 0.95, len: 112, sweep: 1.12, curl: 28, phase: 5.2, tone: TANG.qing, w: 1.25 },
  ];

  for (let i = 0; i < tendrils.length; i++) {
    const td = tendrils[i];
    const anchor = td.limb[Math.min(td.limb.length - 1, Math.floor(td.u * (td.limb.length - 1)))];

    const segs = 14;
    const pts = [];
    const windAng = clamp(0.16 + windBend * 0.58 * td.sweep, 0.14, 1.08);
    for (let j = 0; j <= segs; j++) {
      const f = j / segs;
      const wave =
        Math.sin(f * 5.0 - globalT * (4.4 + windBend * 3.0) + td.phase) *
        (4 + windBend * 13) *
        Math.pow(f, 1.12);
      const dx = -Math.sin(windAng) * td.len * Math.pow(f, 1.38) - td.curl * windBend * Math.pow(f, 2.2) + wave * 0.4;
      const dy = Math.cos(windAng) * td.len * (f - 0.12 * windBend * Math.pow(f, 2.4)) + wave * 0.45;
      pts.push([anchor[0] + dx, anchor[1] + dy]);
    }

    drawOrchidLine(ctx, pts, {
      color: td.tone,
      width: td.w,
      alpha: 0.8,
      profile: 'whip',
      fadeEnd: true,
    });

    // Paired calligraphic willow leaves fluttering smoothly along each cascading vine
    for (let k = 2; k <= segs - 1; k += 2) {
      const p = pts[k];
      const prev = pts[k - 1];
      const tangAng = Math.atan2(p[1] - prev[1], p[0] - prev[0]);
      for (let pair = 0; pair < 2; pair++) {
        const side = pair === 0 ? -1 : 1;
        const flutter = Math.sin(globalT * 6.8 + k * 1.1 + i + pair) * (0.12 + windBend * 0.14);
        const leafAng = tangAng + side * (0.4 - windBend * 0.1) + flutter;
        const leafLen = 15 + ((k + i + pair) % 3) * 3.5;
        const lPts = sampleQuad(
          p,
          [p[0] + Math.cos(leafAng) * leafLen * 0.52, p[1] + Math.sin(leafAng) * leafLen * 0.52 - 2],
          [p[0] + Math.cos(leafAng) * leafLen, p[1] + Math.sin(leafAng) * leafLen + 2],
          6
        );
        drawOrchidLine(ctx, lPts, {
          color: pair === 0 ? td.tone : TANG.dan,
          width: 3.1,
          alpha: 0.82,
          profile: 'leaf',
        });
      }
    }
  }

  ctx.restore();
}

/**
 * Draw a liquid-smooth 3D-twisting High-Tang Celestial Silk Ribbon (`天衣披帛`) driven by
 * multi-harmonic traveling sine waves!
 * Guarantees monotonic, kink-free Wu Daozi S-wave geometry with buoyant upward Apsara launch,
 * true 3D front/back ribbon twist crossings, inner silk crease lines, and smooth fade into Xuan paper!
 */
function drawTangSilkRibbon(ctx, anchorX, anchorY, opts = {}) {
  const {
    length = 340,
    maxHalfW = 19,
    globalT = 0,
    windStrength = 1.0,
    gust = 0,
    launchLift = -42, // buoyant Tang Apsara arching launch near shoulder
    liftY = -74,
    endLiftY = -44,
    phase = 0,
    twistCycles = 2.5,
    twistSpeed = 4.4,
    waveFreq1 = 6.6,
    waveSpeed1 = 7.4,
    waveAmp1 = 30,
    waveFreq2 = 12.6,
    waveSpeed2 = 12.0,
    waveAmp2 = 11,
    inkMain = TANG.jiao,
    inkSoft = TANG.zhong,
    edgeWidth = 3.4,
    alpha = 0.96,
    steps = 64,
  } = opts;

  const spine = [];
  const edgeA = [];
  const edgeB = [];
  const signs = [];

  const totalLen = length * (0.82 + gust * 0.36);

  // 1. Kink-free liquid-smooth multi-harmonic S-wave spine (strictly smooth dx < 0!)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const grow = Math.pow(smoothstep(0, 0.25, u), 0.7) * (0.35 + 0.65 * Math.pow(u, 0.82));

    // Gentle buoyant Apsara floating arch right out of the pelican's shoulder + smooth flowing S-waves!
    const launch = Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5) * launchLift * (1 - u * 0.35);
    const arch = Math.sin(u * Math.PI) * liftY + u * endLiftY;
    const w1 = Math.sin(u * waveFreq1 - globalT * waveSpeed1 + phase) * waveAmp1 * windStrength * grow;
    const w2 =
      Math.sin(u * waveFreq2 - globalT * waveSpeed2 + phase * 1.85) * waveAmp2 * windStrength * Math.pow(u, 1.15);
    const w3 =
      Math.cos(u * 18.5 - globalT * 15.2 + phase * 0.6) * 4.0 * (0.35 + gust * 0.85) * Math.pow(u, 1.35);

    // Subtle smooth longitudinal wave stretch (never backtracks, zero sharp corners!)
    const xStretch = Math.sin(u * Math.PI * 2.2 - globalT * 4.8 + phase) * 8.5 * (0.3 + gust * 0.7) * Math.sin(u * Math.PI);

    const x = anchorX - u * totalLen + xStretch;
    const y = anchorY + launch + arch + w1 + w2 + w3;
    spine.push([x, y]);
  }

  // 2. Smoothly twisted 3D ribbon edges crossing gently at twist nodes
  for (let i = 0; i <= steps; i++) {
    const prev = spine[Math.max(0, i - 1)];
    const next = spine[Math.min(steps, i + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy;
    const ny = dx;

    const u = i / steps;
    const taper = (0.48 + 0.6 * smoothstep(0, 0.16, u)) * (1 - 0.64 * Math.pow(u, 1.22));
    const twistAng = u * twistCycles * Math.PI - globalT * twistSpeed + phase * 1.3;
    const twistSin = Math.sin(twistAng);
    const signedHalfW = maxHalfW * taper * twistSin;

    edgeA.push([spine[i][0] + nx * signedHalfW, spine[i][1] + ny * signedHalfW]);
    edgeB.push([spine[i][0] - nx * signedHalfW, spine[i][1] - ny * signedHalfW]);
    signs.push(twistSin >= 0 ? 1 : -1);
  }

  ctx.save();

  // 3. Translucent warm Xuan silk front face vs whisper-pale ink turned underside
  for (let i = 0; i < steps; i++) {
    const u = i / steps;
    const fadeTail = 1 - smoothstep(0.78, 1.0, u);
    if (fadeTail <= 0.02) continue;

    ctx.fillStyle = signs[i] > 0 ? TANG.paperLight : TANG.paperShade;
    ctx.globalAlpha = (signs[i] > 0 ? 0.8 : 0.64) * fadeTail * alpha;
    ctx.beginPath();
    ctx.moveTo(edgeA[i][0], edgeA[i][1]);
    ctx.lineTo(edgeA[i + 1][0], edgeA[i + 1][1]);
    ctx.lineTo(edgeB[i + 1][0], edgeB[i + 1][1]);
    ctx.lineTo(edgeB[i][0], edgeB[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  // 4. Delicate interior silk fold hairline in pale ink
  drawOrchidLine(ctx, spine, {
    color: TANG.dan,
    width: 1.15,
    alpha: 0.42 * alpha,
    profile: 'whip',
    fadeEnd: true,
  });

  // 5. Flowing Wu Daozi orchid-leaf ribbon edges fading cleanly into the Xuan paper at the tail!
  drawOrchidLine(ctx, edgeA, {
    color: inkMain,
    width: edgeWidth,
    alpha: 0.96 * alpha,
    profile: 'whip',
    fadeEnd: true,
  });
  drawOrchidLine(ctx, edgeB, {
    color: inkSoft,
    width: edgeWidth * 0.78,
    alpha: 0.88 * alpha,
    profile: 'whip',
    fadeEnd: true,
  });

  ctx.restore();
}

/**
 * Draw an exquisite pure-ink High-Tang Court Lady (盛唐白描仕女) standing on the left roadside
 * beneath the weeping willow, robes & pibo scarves whipped leftward by the wind while she
 * raises her silk round fan (团扇) and turns her noble gaze (回眸目送) toward the passing pelican!
 */
function drawTangCourtLady(ctx, x, y, pelicanX, windStrength, gust, globalT) {
  const dx = pelicanX - x;
  const lookFrac = clamp(dx / 240, -0.45, 1.0);
  const flutter = Math.sin(globalT * 7.4) * (2.5 + gust * 5.8);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.04, 1.04);

  drawInkWash(ctx, -10, 4, 52, 9, { color: TANG.dan, alpha: 0.15, seed: 'lady_shadow_v3', edgeRing: false });

  // 1. Lady's far billowing celestial scarf (披帛) whipping leftward behind her
  drawTangSilkRibbon(ctx, -16, -118, {
    length: 132 + gust * 52,
    maxHalfW: 8.8,
    globalT,
    windStrength: windStrength * 0.82,
    gust,
    launchLift: -12,
    liftY: -22,
    endLiftY: -16,
    phase: 1.4,
    twistCycles: 1.8,
    twistSpeed: 3.6,
    waveAmp1: 13,
    waveAmp2: 5,
    inkMain: TANG.nong,
    inkSoft: TANG.dan,
    edgeWidth: 2.3,
    alpha: 0.88,
    steps: 32,
  });

  // 2. Flowing High-Tang wind-swept pleated ruqun skirt (齐胸长裙) flaring dramatically leftward!
  const skirtBlow = 20 + windStrength * 30 + flutter * 0.65;
  const skirtRight = sampleCubic([12, -138], [26, -86], [28, -32], [22, 2], 14);
  const skirtLeft = sampleCubic(
    [-15, -138],
    [-34 - skirtBlow * 0.44, -88],
    [-46 - skirtBlow * 0.88, -34],
    [-52 - skirtBlow, -2],
    14
  );
  const skirtHem = sampleQuad(
    skirtLeft[skirtLeft.length - 1],
    [-16 - skirtBlow * 0.46, 10 + Math.sin(globalT * 6.4) * (2.0 + gust * 2.8)],
    skirtRight[skirtRight.length - 1],
    12
  );

  ctx.fillStyle = TANG.paper;
  ctx.beginPath();
  ctx.moveTo(skirtLeft[0][0], skirtLeft[0][1]);
  for (const p of skirtLeft) ctx.lineTo(p[0], p[1]);
  for (const p of skirtHem) ctx.lineTo(p[0], p[1]);
  for (let i = skirtRight.length - 1; i >= 0; i--) ctx.lineTo(skirtRight[i][0], skirtRight[i][1]);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, -24 - skirtBlow * 0.35, -48, 46, 68, {
    color: TANG.dan,
    alpha: 0.09,
    seed: 'lady_skirt_w3',
    edgeRing: false,
  });
  ctx.restore();

  drawOrchidLine(ctx, skirtLeft, { color: TANG.jiao, width: 3.1, alpha: 0.95, profile: 'orchid' });
  drawOrchidLine(ctx, skirtRight, { color: TANG.jiao, width: 2.8, alpha: 0.92, profile: 'orchid' });
  drawOrchidLine(ctx, skirtHem, { color: TANG.nong, width: 2.6, alpha: 0.9, profile: 'orchid', swells: 2.6 });

  for (let f = 0; f < 6; f++) {
    const frac = (f + 1) / 7;
    const topX = lerp(-13, 11, frac);
    const botX = lerp(-44 - skirtBlow * 0.92, 15, frac);
    const midX = lerp(topX, botX, 0.5) - skirtBlow * 0.14 * (1 - frac);
    const fold = sampleQuad([topX, -135], [midX, -70], [botX, 2], 10);
    drawOrchidLine(ctx, fold, {
      color: f % 2 === 0 ? TANG.nong : TANG.zhong,
      width: 1.75,
      alpha: 0.78,
      profile: 'orchid',
    });
  }

  // Flowing high-waist silk sash streamers whipping leftward off her chest bow
  const sash1 = sampleCubic(
    [-4, -138],
    [-28 - skirtBlow * 0.42, -114],
    [-54 - skirtBlow * 0.92, -96 + flutter * 0.55],
    [-88 - skirtBlow * 1.18, -86 - flutter * 0.45],
    14
  );
  const sash2 = sampleCubic(
    [2, -136],
    [-22 - skirtBlow * 0.36, -106],
    [-46 - skirtBlow * 0.84, -82 + flutter * 0.42],
    [-74 - skirtBlow * 1.08, -70 - flutter * 0.35],
    14
  );
  drawOrchidLine(ctx, sash1, { color: TANG.jiao, width: 2.3, alpha: 0.88, profile: 'whip', fadeEnd: true });
  drawOrchidLine(ctx, sash2, { color: TANG.nong, width: 1.9, alpha: 0.82, profile: 'whip', fadeEnd: true });

  // 3. Upper Tang short bodice (短襦) & billowing wide left sleeve (广袖)
  const sleeveBack = sampleCubic(
    [-10, -156],
    [-36 - skirtBlow * 0.32, -142],
    [-48 - skirtBlow * 0.58, -110],
    [-34 - skirtBlow * 0.48, -96],
    12
  );
  const sleeveReturn = sampleQuad(sleeveBack[sleeveBack.length - 1], [-14, -110], [-8, -138], 10);

  ctx.fillStyle = TANG.paper;
  ctx.beginPath();
  ctx.moveTo(-12, -160);
  ctx.lineTo(15, -158);
  ctx.lineTo(18, -136);
  ctx.lineTo(-16, -136);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sleeveBack[0][0], sleeveBack[0][1]);
  for (const p of sleeveBack) ctx.lineTo(p[0], p[1]);
  for (const p of sleeveReturn) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();

  drawOrchidLine(ctx, sleeveBack, { color: TANG.jiao, width: 2.9, alpha: 0.94 });
  drawOrchidLine(ctx, sleeveReturn, { color: TANG.nong, width: 2.2, alpha: 0.88 });
  drawInkStroke(ctx, [[-16, -137], [0, -135], [16, -137]], {
    mode: 'baimiao',
    color: TANG.jiao,
    width: 2.4,
    alpha: 0.92,
    seed: 'lady_waist_v3',
  });
  drawOrchidLine(ctx, sampleQuad([-12, -158], [2, -148], [15, -156], 8), {
    color: TANG.jiao,
    width: 2.1,
    alpha: 0.9,
  });

  // 4. Right sleeve gracefully raised holding a Tang silk round fan (团扇)
  const fanX = 31 + lookFrac * 3.5;
  const fanY = -150 - gust * 4.0;
  const rightSleeve = sampleCubic([12, -154], [25, -142], [27, -124], [15, -116], 10);
  drawOrchidLine(ctx, rightSleeve, { color: TANG.jiao, width: 2.4, alpha: 0.9 });

  ctx.save();
  ctx.translate(fanX, fanY);
  ctx.rotate(0.24 - lookFrac * 0.14 + Math.sin(globalT * 5.2) * (0.03 + gust * 0.04));

  drawInkStroke(ctx, [[0, 16], [0, 32]], { mode: 'baimiao', color: TANG.jiao, width: 2.4, alpha: 0.94, seed: 'fan_h3' });
  ctx.fillStyle = TANG.paperLight;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 18.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = TANG.zhong;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-4, 11);
  ctx.quadraticCurveTo(0, 0, 5, -10);
  ctx.moveTo(0, 1);
  ctx.lineTo(-8, -3);
  ctx.moveTo(2, -4);
  ctx.lineTo(10, -7);
  ctx.stroke();
  ctx.restore();

  // 5. Classical High-Tang Noble Face (张萱/吴道子仕女面容), Cloud Chignon (高髻) & Twin Hairpins!
  const headX = 1.5 + lookFrac * 1.6;
  const headY = -176;

  // Slender graceful neck
  ctx.fillStyle = TANG.paper;
  ctx.fillRect(headX - 4.2, headY + 8, 8.4, 12);
  drawOrchidLine(ctx, [[headX - 4.2, headY + 10], [headX - 4.8, headY + 19]], { color: TANG.nong, width: 1.55 });
  drawOrchidLine(ctx, [[headX + 4.2, headY + 10], [headX + 4.8, headY + 19]], { color: TANG.nong, width: 1.55 });

  // High-Tang cloud bun (高髻) + side cicada temple puffs (蝉鬓) in rich layered ink
  ctx.save();
  ctx.fillStyle = TANG.jiao;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.ellipse(headX - 2.2, headY - 17, 12.2, 9.0, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 8.8, headY - 5, 5.6, 9.6, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 7.4, headY - 6, 4.4, 8.0, -0.18, 0, Math.PI * 2);
  ctx.fill();
  // Subtle wispy trailing hair lock fluttering leftward in the gale
  ctx.restore();

  drawOrchidLine(
    ctx,
    sampleQuad([headX - 10, headY + 2], [headX - 18 - gust * 7, headY + 5], [headX - 26 - gust * 12, headY + 3], 6),
    { color: TANG.nong, width: 1.4, alpha: 0.8, profile: 'whip', fadeEnd: true }
  );

  // Delicate twin Tang hairpins (双钗)
  drawInkStroke(ctx, [[headX - 19, headY - 21], [headX + 15, headY - 14]], {
    mode: 'baimiao',
    color: TANG.jiao,
    width: 1.6,
    alpha: 0.92,
    seed: 'pin1_v3',
  });
  drawInkStroke(ctx, [[headX - 16, headY - 12], [headX + 14, headY - 23]], {
    mode: 'baimiao',
    color: TANG.nong,
    width: 1.35,
    alpha: 0.88,
    seed: 'pin2_v3',
  });

  // Serene luminous High-Tang oval face (丰腴优雅) with harmonious 3/4 facial proportions!
  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.ellipse(headX, headY, 10.8, 12.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.65;
  ctx.stroke();

  // Soft curved forehead hairline
  ctx.fillStyle = TANG.jiao;
  ctx.beginPath();
  ctx.arc(headX, headY - 2.6, 10.4, Math.PI * 1.12, Math.PI * 1.88);
  ctx.fill();

  // Harmoniously centered delicate Tang features (kept strictly within cheek margins!)
  const fShift = clamp(lookFrac * 2.0, -1.2, 2.2);
  const browLift = gust * 0.9;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.05;
  // Arched Tang willow-leaf brows (蛾眉)
  ctx.beginPath();
  ctx.moveTo(headX - 5.2 + fShift, headY - 3.6 - browLift);
  ctx.quadraticCurveTo(headX - 2.8 + fShift, headY - 5.2 - browLift, headX - 0.8 + fShift, headY - 3.9 - browLift);
  ctx.moveTo(headX + 1.2 + fShift, headY - 3.9 - browLift);
  ctx.quadraticCurveTo(headX + 3.4 + fShift, headY - 5.2 - browLift, headX + 5.4 + fShift, headY - 3.5 - browLift);
  ctx.stroke();

  // Delicate almond eyes (凤眼) glancing serenely toward the cycling pelican
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(headX - 4.6 + fShift, headY - 1.2);
  ctx.quadraticCurveTo(headX - 2.8 + fShift, headY - 2.2, headX - 1.1 + fShift, headY - 1.2);
  ctx.moveTo(headX + 1.5 + fShift, headY - 1.2);
  ctx.quadraticCurveTo(headX + 3.3 + fShift, headY - 2.2, headX + 4.9 + fShift, headY - 1.2);
  ctx.stroke();

  const pupilBias = clamp(lookFrac * 0.7, -0.5, 0.8);
  ctx.fillStyle = TANG.jiao;
  ctx.beginPath();
  ctx.arc(headX - 2.7 + fShift + pupilBias, headY - 1.1, 1.05, 0, Math.PI * 2);
  ctx.arc(headX + 3.2 + fShift + pupilBias, headY - 1.1, 1.05, 0, Math.PI * 2);
  ctx.fill();

  // Subtle refined nose bridge & delicate Tang cherry lips (樱桃小口)
  ctx.strokeStyle = TANG.zhong;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(headX + 0.3 + fShift, headY - 1.0);
  ctx.quadraticCurveTo(headX + 0.9 + fShift, headY + 1.4, headX + 0.2 + fShift, headY + 2.4);
  ctx.stroke();

  ctx.fillStyle = TANG.nong;
  ctx.beginPath();
  ctx.ellipse(headX + 0.3 + fShift, headY + 5.5, 1.7, 0.85 + gust * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6. Near celestial scarf draping over her elbow and whipping gracefully leftward
  const armDrape = sampleQuad([15, -142], [-2, -124], [-18, -134], 8);
  drawOrchidLine(ctx, armDrape, { color: TANG.jiao, width: 2.3, alpha: 0.94 });
  drawTangSilkRibbon(ctx, -18, -134, {
    length: 148 + gust * 60,
    maxHalfW: 9.8,
    globalT,
    windStrength: windStrength * 0.9,
    gust,
    launchLift: 8,
    liftY: 16,
    endLiftY: -10,
    phase: 3.1,
    twistCycles: 2.0,
    twistSpeed: 3.9,
    waveAmp1: 15,
    waveAmp2: 6,
    inkMain: TANG.jiao,
    inkSoft: TANG.zhong,
    edgeWidth: 2.5,
    alpha: 0.92,
    steps: 34,
  });

  ctx.restore();
}

/**
 * Draw expressive Tang flying-wind qi ribbons (`唐代飞风云气线`) trailing off the spinning wheels
 * and sweeping boldly across the scroll during the Bar-2 gale ("满壁风动"!)
 */
function drawWheelWindRibbons(ctx, pelicanX, roadY, scale, wheelAngle, windStrength, gust, globalT) {
  ctx.save();

  const rearX = pelicanX - 58 * scale;
  const frontX = pelicanX + 58 * scale;
  const wheelY = roadY - 36 * scale;

  const streams = [
    {
      sx: rearX - 28 * scale,
      sy: roadY - 7,
      len: 145 + gust * 165,
      amp: 8 + gust * 11,
      phase: wheelAngle * 0.5,
      w: 2.9,
      tone: TANG.jiao,
      curlUp: -1,
    },
    {
      sx: rearX - 35 * scale,
      sy: wheelY + 6,
      len: 118 + gust * 145,
      amp: 12 + gust * 13,
      phase: wheelAngle * 0.5 + 2.1,
      w: 2.3,
      tone: TANG.nong,
      curlUp: 1,
    },
    {
      sx: rearX - 24 * scale,
      sy: wheelY - 22,
      len: 92 + gust * 120,
      amp: 9 + gust * 11,
      phase: wheelAngle * 0.5 + 3.5,
      w: 1.9,
      tone: TANG.dan,
      curlUp: -1,
    },
    {
      sx: frontX - 22 * scale,
      sy: roadY - 4,
      len: 92 + gust * 105,
      amp: 6 + gust * 9,
      phase: wheelAngle * 0.5 + 4.4,
      w: 2.0,
      tone: TANG.zhong,
      curlUp: -1,
    },
  ];

  for (let s = 0; s < streams.length; s++) {
    const st = streams[s];
    const pts = [];
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = st.sx - u * st.len;
      const y =
        st.sy +
        Math.sin(u * 6.5 - globalT * 9.8 + st.phase) * st.amp * u +
        st.curlUp * Math.pow(u, 2.1) * (10 + gust * 20);
      pts.push([x, y]);
    }

    const last = pts[pts.length - 1];
    const r = 8 + gust * 6;
    for (let a = 1; a <= 8; a++) {
      const ang = (a / 8) * Math.PI * 1.55 * st.curlUp;
      pts.push([last[0] - Math.sin(Math.abs(ang)) * r * 1.15, last[1] + st.curlUp * (1 - Math.cos(ang)) * r]);
    }

    drawOrchidLine(ctx, pts, {
      color: st.tone,
      width: st.w,
      alpha: 0.68 + gust * 0.24,
      profile: 'whip',
      fadeEnd: true,
    });
  }

  // Sweeping mid-sky Tang calligraphic wind streamlines during Bar-2 gale
  if (gust > 0.03) {
    const skyGusts = [
      { y: 238, speed: 360, len: 310, offset: 140, tone: TANG.dan, w: 2.1 },
      { y: 356, speed: 430, len: 360, offset: 490, tone: TANG.zhong, w: 2.3 },
      { y: 472, speed: 390, len: 320, offset: 830, tone: TANG.dan, w: 2.0 },
      { y: 586, speed: 455, len: 290, offset: 280, tone: TANG.zhong, w: 2.2 },
    ];

    for (let i = 0; i < skyGusts.length; i++) {
      const sg = skyGusts[i];
      const travel = (globalT * sg.speed + sg.offset) % 1520;
      const headX = 1190 - travel;
      const pts = [];
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        const x = headX + u * sg.len;
        const y = sg.y + Math.sin(u * 5.2 + i * 1.8 - globalT * 6.8) * (11 + gust * 14);
        pts.push([x, y]);
      }
      drawOrchidLine(ctx, pts, {
        color: sg.tone,
        width: sg.w,
        alpha: gust * 0.6,
        profile: 'orchid',
        swells: 2.2,
        fadeEnd: true,
      });
    }
  }

  ctx.restore();
}

/**
 * Draw crisp pure-ink baimiao wind-whipped willow leaves & 5-petal Tang blossoms
 * sweeping across the scroll right-to-left!
 */
function drawBlowingInkLeaves(ctx, globalT, localT, gust) {
  const rng = createRng('tang_wind_leaves_750_v3');
  const total = 30;

  ctx.save();
  for (let i = 0; i < total; i++) {
    const isPetal = i % 4 === 0;
    const isGustOnly = i >= 11;
    const visibility = isGustOnly ? smoothstep(0.04, 0.3, gust) : 1;

    const baseX = rng.range(0, 1280);
    const baseY = rng.range(168, 755);
    const speed = rng.range(100, 210);
    const rotSpeed = rng.range(-5.8, 5.8);
    const phase = rng.range(0, Math.PI * 2);
    const sz = rng.range(0.95, 1.58);
    const tone = i % 3 === 0 ? TANG.jiao : i % 3 === 1 ? TANG.nong : TANG.zhong;

    if (visibility <= 0.02) continue;

    const bar2Boost = smoothstep(1.65, 4.35, localT) * 300;
    const rawX = baseX - (globalT * speed + bar2Boost * (0.72 + (i % 5) * 0.14));
    const x = (((rawX % 1260) + 1260) % 1260) - 130;
    const y =
      baseY +
      Math.sin(globalT * (2.6 + (i % 4) * 0.5) + phase) * (20 + gust * 30) +
      Math.cos(x * 0.009 + phase) * 15;
    const ang = globalT * rotSpeed + phase;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(sz, sz);
    ctx.globalAlpha = visibility * (isGustOnly ? 0.86 : 0.72);

    if (isPetal) {
      ctx.fillStyle = TANG.paperLight;
      ctx.strokeStyle = tone;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(0, -6.2);
      ctx.bezierCurveTo(6.0, -6.2, 6.8, 2.8, 0, 6.4);
      ctx.bezierCurveTo(-6.8, 2.8, -6.0, -6.2, 0, -6.2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -2.8);
      ctx.lineTo(0, 3.6);
      ctx.stroke();
    } else {
      const leaf = sampleQuad([-11.5, 0], [0, -3.8], [11.5, 0.5], 6);
      drawOrchidLine(ctx, leaf, { color: tone, width: 3.6, alpha: 0.94, profile: 'leaf' });
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draw the Hero High-Tang Baimiao Pelican & Bicycle (`纯墨线兰叶描/铁线描`)!
 * 100% driven by `computePelicanPose(globalT, { scale: 1.24, windStrength: 1.6 })`.
 * Commanding Wu Daozi five-tone pure ink linework, luminous Xuan paper silhouettes,
 * streaming head & tail plumes, and twin liquid-smooth soaring celestial silk ribbons (`天衣披帛`)!
 */
function drawTangBaimiaoPelican(ctx, pose, x, y, windStrength, gust, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  const toPanel = (pt) => {
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    const lx = pt.x * scale;
    const ly = pt.y * scale;
    return {
      x: x + lx * c - ly * s,
      y: y + jumpY + lx * s + ly * c,
    };
  };

  const upperRibbonAnchor = toPanel({
    x: pelican.neckBase.x - 10,
    y: pelican.neckBase.y - 14,
  });
  const lowerRibbonAnchor = toPanel({
    x: pelican.shoulder.x - 14,
    y: pelican.shoulder.y + 4,
  });

  // --- PASS 1: Far soaring high celestial silk ribbon (serpentine Wu Daozi multi-harmonic S-waves!) ---
  drawTangSilkRibbon(ctx, upperRibbonAnchor.x, upperRibbonAnchor.y, {
    length: 335 + gust * 155,
    maxHalfW: 20.0,
    globalT,
    windStrength,
    gust,
    launchLift: -38 - gust * 14,
    liftY: -42 - gust * 14,
    endLiftY: -54 - gust * 16,
    phase: 0.45,
    twistCycles: 3.1,
    twistSpeed: 4.8,
    waveFreq1: 9.6,
    waveSpeed1: 8.6,
    waveAmp1: 30,
    waveFreq2: 16.5,
    waveSpeed2: 13.8,
    waveAmp2: 10,
    inkMain: TANG.jiao,
    inkSoft: TANG.zhong,
    edgeWidth: 3.4,
    alpha: 0.94,
    steps: 72,
  });

  // --- PASS 2: Commanding Pure-Ink Baimiao Bicycle & Pelican Rig ---
  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  drawInkWash(ctx, -4, 4 - jumpY / scale, 88, 9, {
    color: TANG.dan,
    alpha: 0.15,
    seed: 'pelican_tang_shadow_v3',
    edgeRing: false,
  });

  // Helper: pure baimiao calligraphic wheel with iron-wire spokes & Tang lotus hub
  const drawTangWheel = (center, seedPrefix) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    if (gust > 0.06) {
      ctx.strokeStyle = TANG.dan;
      ctx.globalAlpha = gust * 0.56;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.8, Math.PI * 0.68, Math.PI * 1.32);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r + 9.2, Math.PI * 0.8, Math.PI * 1.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = TANG.zhong;
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 10; i++) {
      const a = wheelAngle + (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 5.2, Math.sin(a) * 5.2);
      ctx.lineTo(Math.cos(a) * (r - 3.6), Math.sin(a) * (r - 3.6));
      ctx.stroke();
    }

    ctx.strokeStyle = TANG.nong;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3.4, 0, Math.PI * 2);
    ctx.stroke();

    const ringPts = [];
    const ringSegs = 34;
    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      ringPts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    drawInkStroke(ctx, ringPts, {
      mode: 'baimiao',
      color: TANG.jiao,
      width: 4.1,
      alpha: 0.96,
      taperStart: false,
      taperEnd: false,
      seed: `${seedPrefix}_rim_v3`,
    });

    ctx.fillStyle = TANG.paperLight;
    ctx.strokeStyle = TANG.jiao;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = TANG.jiao;
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Helper: pure ink-line 2-bone pelican leg + articulated webbed foot
  const drawTangLeg = (leg, isFar) => {
    const tone = isFar ? TANG.zhong : TANG.jiao;
    const thigh = [
      [leg.root.x, leg.root.y],
      [leg.mid.x, leg.mid.y],
    ];
    const shin = [
      [leg.mid.x, leg.mid.y],
      [leg.end.x, leg.end.y],
    ];

    ctx.strokeStyle = TANG.paper;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    drawOrchidLine(ctx, thigh, { color: tone, width: 3.6, alpha: isFar ? 0.8 : 0.96, profile: 'orchid' });
    drawOrchidLine(ctx, shin, { color: tone, width: 2.9, alpha: isFar ? 0.8 : 0.96, profile: 'iron' });

    ctx.fillStyle = TANG.paperLight;
    ctx.strokeStyle = tone;
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12.5, leg.end.y + 0.5);
    ctx.quadraticCurveTo(leg.end.x + 9, leg.end.y + 4.8, leg.end.x + 6, leg.end.y + 4.8);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 1, leg.end.y + 0.6);
    ctx.lineTo(leg.end.x + 9.5, leg.end.y + 2.6);
    ctx.stroke();
  };

  // 1. Far leg & far crank
  drawTangLeg(pelican.legFar, true);
  drawOrchidLine(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalFar.x, bike.pedalFar.y],
    ],
    { color: TANG.zhong, width: 2.7, alpha: 0.82, profile: 'iron' }
  );

  // 2. Far wing reaching handlebar behind torso
  const farWingPts = sampleQuad(
    [pelican.wingFar.root.x, pelican.wingFar.root.y],
    [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 7],
    [pelican.wingFar.end.x, pelican.wingFar.end.y],
    10
  );
  drawOrchidLine(ctx, farWingPts, { color: TANG.zhong, width: 2.6, alpha: 0.82, profile: 'orchid' });

  // 3. Wheels
  drawTangWheel(bike.rearWheel, 'rear');
  drawTangWheel(bike.frontWheel, 'front');

  // 4. Chainring & iron-wire chain
  ctx.save();
  ctx.strokeStyle = TANG.nong;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 7.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = TANG.zhong;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4.5);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4.5);
  ctx.stroke();
  ctx.restore();

  // 5. Commanding Pure-Ink Calligraphic Bicycle Frame
  const drawFrameTube = (a, b, w = 3.6, tone = TANG.jiao) => {
    const pts = [
      [a.x, a.y],
      [(a.x + b.x) * 0.5, (a.y + b.y) * 0.5],
      [b.x, b.y],
    ];
    ctx.strokeStyle = TANG.paper;
    ctx.lineWidth = w + 2.0;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    drawOrchidLine(ctx, pts, { color: tone, width: w, alpha: 0.96, profile: 'iron' });
  };

  drawFrameTube(bike.rearWheel, bike.bb, 3.0, TANG.nong);
  drawFrameTube(bike.rearWheel, bike.seatCluster, 2.8, TANG.nong);
  drawFrameTube(bike.bb, bike.seatCluster, 3.6, TANG.jiao);
  drawFrameTube(bike.seatCluster, bike.headTop, 3.7, TANG.jiao);
  drawFrameTube(bike.headBottom, bike.bb, 3.7, TANG.jiao);
  drawFrameTube(bike.headTop, bike.headBottom, 4.0, TANG.jiao);
  drawFrameTube(bike.headTop, bike.frontWheel, 3.5, TANG.jiao);

  // Seatpost & sweeping Tang swan-neck handlebars
  drawFrameTube(bike.seatCluster, { x: bike.saddle.x + 2, y: bike.saddle.y }, 2.9, TANG.nong);
  drawFrameTube(bike.headTop, bike.stemTop, 2.9, TANG.nong);
  const handlePts = sampleQuad(
    [bike.stemTop.x, bike.stemTop.y],
    [bike.stemTop.x - 4, bike.stemTop.y - 5],
    [bike.handleGrip.x, bike.handleGrip.y],
    10
  );
  drawOrchidLine(ctx, handlePts, { color: TANG.jiao, width: 3.3, alpha: 0.96, profile: 'orchid' });

  // Cloud-scroll saddle (云头鞍)
  ctx.fillStyle = TANG.paperLight;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 16, 5.0, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = TANG.zhong;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(bike.saddle.x - 10, bike.saddle.y + 0.5);
  ctx.quadraticCurveTo(bike.saddle.x, bike.saddle.y - 2.2, bike.saddle.x + 10, bike.saddle.y);
  ctx.stroke();

  // Tiny Tang bell with wind-whipped calligraphic tassel (流苏)
  ctx.fillStyle = TANG.paperLight;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 4.8, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const tasselPts = sampleQuad(
    [bike.bell.x - 2, bike.bell.y + 1],
    [bike.bell.x - 16 - gust * 12, bike.bell.y + 4 + Math.sin(globalT * 11) * 3.5],
    [bike.bell.x - 30 - gust * 22, bike.bell.y + 1 - Math.cos(globalT * 10) * 4.5],
    8
  );
  drawOrchidLine(ctx, tasselPts, { color: TANG.jiao, width: 1.8, alpha: 0.88, profile: 'whip', fadeEnd: true });

  // 6. Heroic Wind-Whipped Multi-Quill Pelican Tail Plumage (猎猎翻卷的尾羽)
  const tailQuills = 6;
  for (let q = 0; q < tailQuills; q++) {
    const qFrac = q / (tailQuills - 1) - 0.5;
    const flutter = Math.sin(globalT * (8.8 + q * 1.1) + q * 1.25) * (4.0 + gust * 8.0);
    const lenBoost = 24 + gust * 30 + (2.5 - Math.abs(q - 2.5)) * 9;
    const tipX = pelican.tailTip.x - lenBoost;
    const tipY = pelican.tailTip.y + qFrac * 28 + flutter;
    const ctrlX = (pelican.tailBase.x + tipX) * 0.5;
    const ctrlY = pelican.tailBase.y + qFrac * 12 - 7 + flutter * 0.4;

    const quillTop = sampleQuad(
      [pelican.tailBase.x + 4, pelican.tailBase.y + qFrac * 13],
      [ctrlX, ctrlY - 3.5],
      [tipX, tipY],
      10
    );
    const quillBot = sampleQuad(
      [tipX, tipY],
      [ctrlX + 2, ctrlY + 4.5],
      [pelican.tailBase.x + 4, pelican.tailBase.y + qFrac * 13 + 5.5],
      10
    );

    ctx.fillStyle = TANG.paperLight;
    ctx.beginPath();
    ctx.moveTo(quillTop[0][0], quillTop[0][1]);
    for (const p of quillTop) ctx.lineTo(p[0], p[1]);
    for (const p of quillBot) ctx.lineTo(p[0], p[1]);
    ctx.closePath();
    ctx.fill();

    drawOrchidLine(ctx, quillTop, {
      color: q === 0 || q === tailQuills - 1 ? TANG.jiao : TANG.nong,
      width: 2.6,
      alpha: 0.94,
      profile: 'whip',
    });
    drawOrchidLine(ctx, quillBot, {
      color: TANG.zhong,
      width: 1.7,
      alpha: 0.82,
      profile: 'orchid',
    });
  }

  // 7. Plump High-Tang Baimiao Pelican Torso
  const torsoTop = sampleCubic(
    [pelican.tailBase.x + 2, pelican.tailBase.y],
    [pelican.tailBase.x + 10, pelican.chest.y - 26],
    [pelican.chest.x + 12, pelican.chest.y - 22],
    [pelican.chest.x + 16, pelican.chest.y + 2],
    16
  );
  const torsoBot = sampleCubic(
    [pelican.chest.x + 16, pelican.chest.y + 2],
    [pelican.chest.x + 12, pelican.hip.y + 12],
    [pelican.hip.x - 14, pelican.hip.y + 10],
    [pelican.tailBase.x + 2, pelican.tailBase.y],
    16
  );

  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.moveTo(torsoTop[0][0], torsoTop[0][1]);
  for (const p of torsoTop) ctx.lineTo(p[0], p[1]);
  for (const p of torsoBot) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, pelican.hip.x + 8, pelican.hip.y + 4, 40, 16, {
    color: TANG.dan,
    alpha: 0.13,
    seed: 'pelican_belly_w3',
    edgeRing: false,
  });
  ctx.restore();

  drawOrchidLine(ctx, torsoTop, { color: TANG.jiao, width: 3.6, alpha: 0.96, profile: 'orchid', swells: 1.5 });
  drawOrchidLine(ctx, torsoBot, { color: TANG.jiao, width: 3.4, alpha: 0.95, profile: 'orchid', swells: 1.6 });

  for (let row = 0; row < 4; row++) {
    const fx = pelican.chest.x + 2 - row * 11;
    const fy = pelican.chest.y - 4 + row * 6.5;
    const arc = sampleQuad([fx + 9, fy - 4], [fx, fy + 3.5], [fx - 11, fy - 1], 7);
    drawOrchidLine(ctx, arc, { color: TANG.zhong, width: 1.55, alpha: 0.72, profile: 'orchid' });
  }

  // 8. Supple S-Curved Baimiao Neck
  const neckBack = sampleCubic(
    [pelican.neckBase.x - 7, pelican.neckBase.y + 4],
    [pelican.neckMid.x - 13, pelican.neckMid.y + 6],
    [pelican.head.x - 14, pelican.head.y + 12],
    [pelican.head.x - 9, pelican.head.y + 2],
    14
  );
  const neckFront = sampleCubic(
    [pelican.head.x + 9, pelican.head.y + 3],
    [pelican.head.x + 3, pelican.head.y + 18],
    [pelican.neckMid.x + 6, pelican.neckMid.y + 8],
    [pelican.neckBase.x + 9, pelican.neckBase.y + 4],
    14
  );

  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.moveTo(neckBack[0][0], neckBack[0][1]);
  for (const p of neckBack) ctx.lineTo(p[0], p[1]);
  for (const p of neckFront) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();

  drawOrchidLine(ctx, neckBack, { color: TANG.jiao, width: 3.3, alpha: 0.96, profile: 'orchid' });
  drawOrchidLine(ctx, neckFront, { color: TANG.jiao, width: 2.9, alpha: 0.94, profile: 'orchid' });

  for (let m = 0; m < 4; m++) {
    const p = neckBack[3 + m * 3];
    const wisp = sampleQuad(
      p,
      [p[0] - 11 - gust * 10, p[1] - 2 + Math.sin(globalT * 10.5 + m) * 2.8],
      [p[0] - 22 - gust * 18, p[1] + 2 - Math.cos(globalT * 9.5 + m) * 3.5],
      8
    );
    drawOrchidLine(ctx, wisp, { color: TANG.nong, width: 1.75, alpha: 0.84, profile: 'whip', fadeEnd: true });
  }

  // 9. Signature Gular Pouch & Hooked Bill in Pure Baimiao Ink (zero color paint!)
  const pouchCurve = sampleCubic(
    [pelican.beakLowBase.x, pelican.beakLowBase.y],
    [pelican.pouchCtrl1.x, pelican.pouchCtrl1.y],
    [pelican.pouchCtrl2.x, pelican.pouchCtrl2.y],
    [pelican.beakLowTip.x, pelican.beakLowTip.y],
    18
  );

  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.moveTo(pouchCurve[0][0], pouchCurve[0][1]);
  for (const p of pouchCurve) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, (pelican.pouchCtrl1.x + pelican.pouchCtrl2.x) * 0.5, pelican.pouchCtrl1.y - 3, 36, 13, {
    color: TANG.dan,
    alpha: 0.14,
    seed: 'pouch_tang_w3',
    edgeRing: false,
  });
  ctx.restore();

  drawOrchidLine(ctx, pouchCurve, { color: TANG.jiao, width: 3.1, alpha: 0.96, profile: 'orchid', swells: 1.4 });
  for (let k = 0; k < 3; k++) {
    const f = 0.25 + k * 0.24;
    const crease = sampleCubic(
      [pelican.beakLowBase.x + 5, pelican.beakLowBase.y - 3 + k * 2.3],
      [
        lerp(pelican.beakLowBase.x + 12, pelican.pouchCtrl1.x, f),
        lerp(pelican.beakLowBase.y - 2, pelican.pouchCtrl1.y - 2, f),
      ],
      [
        lerp(pelican.beakLowTip.x - 10, pelican.pouchCtrl2.x, f),
        lerp(pelican.beakLowTip.y - 1, pelican.pouchCtrl2.y - 3, f),
      ],
      [pelican.beakLowTip.x - 4, pelican.beakLowTip.y - 1],
      10
    );
    drawOrchidLine(ctx, crease, { color: TANG.dan, width: 1.25, alpha: 0.7, profile: 'orchid' });
  }

  // Long stately hooked upper bill in crisp scorched ink
  const billTop = sampleQuad(
    [pelican.beakTopBase.x, pelican.beakTopBase.y],
    [(pelican.beakTopBase.x + pelican.beakTip.x) * 0.52, pelican.beakTopBase.y - 2.6],
    [pelican.beakTip.x, pelican.beakTip.y],
    14
  );
  const billEdge = [
    [pelican.beakTip.x, pelican.beakTip.y],
    [pelican.beakHook.x + 1.2, pelican.beakHook.y + 1.2],
    [pelican.beakTip.x - 4, pelican.beakTip.y + 4.8],
    [pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5],
  ];

  ctx.fillStyle = TANG.paper;
  ctx.beginPath();
  ctx.moveTo(billTop[0][0], billTop[0][1]);
  for (const p of billTop) ctx.lineTo(p[0], p[1]);
  for (const p of billEdge) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();

  drawOrchidLine(ctx, billTop, { color: TANG.jiao, width: 3.0, alpha: 0.98, profile: 'orchid' });
  drawInkStroke(ctx, billEdge, { mode: 'baimiao', color: TANG.jiao, width: 2.5, alpha: 0.96, seed: 'bill_edge_v3' });
  drawOrchidLine(
    ctx,
    sampleQuad(
      [pelican.beakTopBase.x + 5, pelican.beakTopBase.y + 3.2],
      [(pelican.beakTopBase.x + pelican.beakTip.x) * 0.55, pelican.beakTopBase.y + 2.8],
      [pelican.beakTip.x - 5, pelican.beakTip.y + 1.8],
      10
    ),
    { color: TANG.zhong, width: 1.4, alpha: 0.78, profile: 'iron' }
  );

  // 10. Noble Head Crown, Streaming Phoenix-Like Tang Head Plumes & Expressive Heroic Ink Eye
  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  ctx.fill();

  const headArcPts = [];
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * 0.88 + (i / 18) * Math.PI * 1.1;
    headArcPts.push([pelican.head.x + Math.cos(a) * 14.5, pelican.head.y + Math.sin(a) * 14.5]);
  }
  drawOrchidLine(ctx, headArcPts, { color: TANG.jiao, width: 3.0, alpha: 0.96, profile: 'orchid' });

  // Delicate feathered forehead bridge where crown meets upper bill
  drawOrchidLine(
    ctx,
    sampleQuad([pelican.beakTopBase.x - 2, pelican.beakTopBase.y - 1], [pelican.beakTopBase.x + 2, pelican.beakTopBase.y + 3], [pelican.beakTopBase.x - 1, pelican.beakTopBase.y + 7], 6),
    { color: TANG.zhong, width: 1.5, alpha: 0.82 }
  );

  // 5 glorious streaming Tang head crest plumes whipping back in sinuous S-arcs!
  const crestBase = pelican.crest[0];
  for (let c = 0; c < 5; c++) {
    const cLen = 32 + c * 11 + gust * (30 + c * 9);
    const wave = Math.sin(globalT * (9.5 + c * 1.3) + c * 1.1) * (3.5 + gust * 6.5);
    const pStart = [crestBase.x + 3, crestBase.y - 2 + c * 2.8];
    const pCtrl1 = [crestBase.x - cLen * 0.42, crestBase.y - 11 + c * 2.2 + wave * 0.6];
    const pCtrl2 = [crestBase.x - cLen * 0.78, crestBase.y - 3 + c * 5.2 - wave * 0.5];
    const pEnd = [crestBase.x - cLen, crestBase.y + c * 4.2 + wave];
    drawOrchidLine(ctx, sampleCubic(pStart, pCtrl1, pCtrl2, pEnd, 14), {
      color: c < 3 ? TANG.jiao : TANG.nong,
      width: 2.9 - c * 0.32,
      alpha: 0.94 - c * 0.06,
      profile: 'whip',
      fadeEnd: true,
    });
  }

  // Expressive Tang Baimiao heroic bird eye (丹凤眼 — calm focus facing the wind!)
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = TANG.paperLight;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(ex - 5.8, ey + 0.5);
  ctx.quadraticCurveTo(ex + 0.5, ey - 4.6, ex + 6.2, ey - 0.6);
  ctx.quadraticCurveTo(ex + 0.5, ey + 3.8, ex - 5.8, ey + 0.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = TANG.jiao;
  ctx.beginPath();
  ctx.arc(ex + 1.2, ey - 0.2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.arc(ex + 1.9, ey - 0.9, 0.75, 0, Math.PI * 2);
  ctx.fill();

  drawOrchidLine(ctx, sampleQuad([ex - 7.5, ey - 3.6], [ex + 1, ey - 7.2], [ex + 8, ey - 3.8], 7), {
    color: TANG.jiao,
    width: 1.75,
    alpha: 0.92,
    profile: 'orchid',
  });

  // 11. Near Wing with Layered Baimiao Feathers & Wind-Ruffled Trailing Primaries (飞羽)
  const wingTop = sampleQuad(
    [pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4],
    [pelican.wingNear.root.x + 6, pelican.wingNear.root.y - 10],
    [pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4],
    12
  );
  const wingBot = sampleQuad(
    [pelican.wingNear.end.x + 2, pelican.wingNear.end.y + 3],
    [pelican.wingNear.mid.x - 14, pelican.wingNear.mid.y + 15],
    [pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4],
    12
  );

  ctx.fillStyle = TANG.paperLight;
  ctx.beginPath();
  ctx.moveTo(wingTop[0][0], wingTop[0][1]);
  for (const p of wingTop) ctx.lineTo(p[0], p[1]);
  for (const p of wingBot) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, pelican.wingNear.mid.x - 8, pelican.wingNear.mid.y + 8, 24, 10, {
    color: TANG.dan,
    alpha: 0.15,
    seed: 'wing_tang_w3',
    edgeRing: false,
  });
  ctx.restore();

  drawOrchidLine(ctx, wingTop, { color: TANG.jiao, width: 3.2, alpha: 0.96, profile: 'orchid' });
  drawOrchidLine(ctx, wingBot, { color: TANG.jiao, width: 3.0, alpha: 0.95, profile: 'orchid' });

  for (let f = 0; f < 5; f++) {
    const fFrac = f / 4;
    const fx0 = lerp(pelican.wingNear.root.x - 10, pelican.wingNear.mid.x - 1, fFrac);
    const fy0 = lerp(pelican.wingNear.root.y + 3, pelican.wingNear.mid.y + 5, fFrac);
    const flutter = Math.sin(globalT * (9.2 + f) + f * 1.5) * (2.0 + gust * 4.2);
    const plume = sampleQuad(
      [fx0 + 11, fy0 - 1],
      [fx0 - 5, fy0 + 5 + flutter * 0.4],
      [fx0 - 18 - gust * 13, fy0 + 6 + flutter],
      8
    );
    drawOrchidLine(ctx, plume, { color: TANG.jiao, width: 2.0, alpha: 0.88, profile: 'whip' });
  }

  // 12. Near Leg, Near Crank & Pedal on Top
  drawTangLeg(pelican.legNear, false);
  drawOrchidLine(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalNear.x, bike.pedalNear.y],
    ],
    { color: TANG.jiao, width: 3.3, alpha: 0.96, profile: 'iron' }
  );

  ctx.fillStyle = TANG.paperLight;
  ctx.strokeStyle = TANG.jiao;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(bike.pedalNear.x - 6.8, bike.pedalNear.y - 2.3, 13.6, 4.6, 1.5);
  ctx.fill();
  ctx.stroke();

  // 13. Celestial silk collar-drape wrapping over neck/shoulder (connects twin ribbons cleanly onto the bird!)
  const collarTop = sampleCubic(
    [pelican.neckBase.x + 8, pelican.neckBase.y - 5],
    [pelican.neckBase.x + 17, pelican.neckBase.y + 10],
    [pelican.shoulder.x + 2, pelican.shoulder.y + 16],
    [pelican.shoulder.x - 16, pelican.shoulder.y + 4],
    12
  );
  const collarBot = sampleCubic(
    [pelican.shoulder.x - 16, pelican.shoulder.y + 14],
    [pelican.shoulder.x + 6, pelican.shoulder.y + 24],
    [pelican.neckBase.x + 21, pelican.neckBase.y + 12],
    [pelican.neckBase.x + 9, pelican.neckBase.y + 4],
    12
  );
  ctx.fillStyle = TANG.paperLight;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(collarTop[0][0], collarTop[0][1]);
  for (const p of collarTop) ctx.lineTo(p[0], p[1]);
  for (const p of collarBot) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  drawOrchidLine(ctx, collarTop, { color: TANG.jiao, width: 2.7, alpha: 0.96, profile: 'orchid' });
  drawOrchidLine(ctx, collarBot, { color: TANG.nong, width: 2.2, alpha: 0.9, profile: 'orchid' });

  ctx.restore();

  // --- PASS 3: Near billowing celestial silk ribbon weaving an opposing serpentine S-wave above the lady! ---
  drawTangSilkRibbon(ctx, lowerRibbonAnchor.x, lowerRibbonAnchor.y, {
    length: 300 + gust * 155,
    maxHalfW: 20.5,
    globalT,
    windStrength: windStrength * 1.04,
    gust,
    launchLift: -16 - gust * 10,
    liftY: -12 - gust * 10,
    endLiftY: -36 - gust * 18,
    phase: 3.25,
    twistCycles: 3.3,
    twistSpeed: 5.2,
    waveFreq1: 10.2,
    waveSpeed1: 9.2,
    waveAmp1: 26,
    waveFreq2: 17.4,
    waveSpeed2: 14.4,
    waveAmp2: 10,
    inkMain: TANG.jiao,
    inkSoft: TANG.nong,
    edgeWidth: 3.6,
    alpha: 0.98,
    steps: 72,
  });
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;
    const { gust, strength: windStrength } = computeWindState(localT, beat);

    // 1. Baked Luminous Warm Tang Xuan Paper Scroll Ground + Subtle Atmospheric Chang'an Horizon + Road Base
    const bg = bakeLayer('s04_tang_baimiao_bg_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      drawXuanPaper(bctx, w, h, {
        seed: 'tang_baimiao_750_v3',
        aged: false,
        baseColor: TANG.paper,
        warmTint: '#d8c8a8',
        vignette: 0.13,
      });

      // Subtle p5.brush dry-ink flying-white road sweep aligned cleanly to ROAD_Y = 790
      if (isBrushReady()) {
        const brushBreath = bakeBrush(
          's04_tang_p5breath_v3',
          753,
          renderScale,
          (brush) => {
            brush.noFill();
            brush.set('ink_feibai', '#6b655a', 1.8);
            brush.spline([
              [0, ROAD_Y + 6, 1.0],
              [240, ROAD_Y + 4, 1.2],
              [520, ROAD_Y + 7, 1.15],
              [790, ROAD_Y + 4, 1.15],
              [1000, ROAD_Y + 6, 0.95],
            ]);
            brush.set('ink_feibai', '#8c867a', 1.3);
            brush.spline([
              [40, ROAD_Y + 24, 0.7],
              [340, ROAD_Y + 30, 0.9],
              [690, ROAD_Y + 22, 0.85],
              [960, ROAD_Y + 26, 0.7],
            ]);
          },
          { clearColor: TANG.paper }
        );
        if (brushBreath) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.52;
          bctx.drawImage(brushBreath, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Airy layered distant Chang'an misty hills (远山眉黛 — pure monochrome wash + fading pale contour)
      const drawDistantHill = (pts, washY, ry) => {
        bctx.save();
        const g = bctx.createLinearGradient(0, washY - ry, 0, washY + ry * 0.9);
        g.addColorStop(0, 'rgba(130, 124, 112, 0.10)');
        g.addColorStop(0.65, 'rgba(155, 148, 134, 0.04)');
        g.addColorStop(1, 'rgba(239, 231, 214, 0.0)');
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts) bctx.lineTo(p[0], p[1]);
        bctx.lineTo(pts[pts.length - 1][0], washY + ry);
        bctx.lineTo(pts[0][0], washY + ry);
        bctx.closePath();
        bctx.fill();
        drawOrchidLine(bctx, pts, { color: TANG.qing, width: 1.8, alpha: 0.46, profile: 'orchid', fadeEnd: true });
        bctx.restore();
      };

      drawDistantHill(sampleCubic([110, 720], [240, 646], [385, 654], [520, 722], 20), 690, 48);
      drawDistantHill(sampleCubic([475, 724], [618, 636], [765, 644], [918, 718], 20), 686, 52);

      // Whisper-delicate distant Tang palace pavilion roof emerging from valley mist
      drawDistantTangPavilion(bctx, 688, 678);

      // Luminous Xuan mist pockets separating distant Chang'an hills from foreground road
      drawInkWash(bctx, 355, 728, 195, 24, { color: TANG.paperLight, alpha: 0.65, seed: 't_mist1_v3', edgeRing: false });
      drawInkWash(bctx, 680, 722, 215, 24, { color: TANG.paperLight, alpha: 0.62, seed: 't_mist2_v3', edgeRing: false });

      // Subtle Tang handscroll silk framing hairlines at top and bottom margins (界栏)
      bctx.save();
      bctx.strokeStyle = 'rgba(72, 66, 56, 0.18)';
      bctx.lineWidth = 1.1;
      bctx.beginPath();
      bctx.moveTo(0, 14);
      bctx.lineTo(w, 14);
      bctx.moveTo(0, h - 14);
      bctx.lineTo(w, h - 14);
      bctx.stroke();
      bctx.restore();

      // Continuous flowing Tang wind-swept ink road aligned strictly to ROAD_Y = 790 at x = 0 and x = 1000!
      const roadUpper = [];
      const roadLower = [];
      const roadSub = [];
      for (let rx = 0; rx <= 1000; rx += 20) {
        const edgeBlend = Math.sin((rx / 1000) * Math.PI);
        const ripple = Math.sin(rx * 0.014) * 2.0 * edgeBlend;
        roadUpper.push([rx, ROAD_Y - 1.5 + ripple * 0.5]);
        roadLower.push([rx, ROAD_Y + 8.0 + ripple]);
        roadSub.push([rx, ROAD_Y + 23 + Math.cos(rx * 0.011) * 4.5 * edgeBlend]);
      }

      for (let rx = 40; rx < 980; rx += 90) {
        drawInkWash(bctx, rx, ROAD_Y + 13, 76, 12, {
          color: TANG.dan,
          alpha: 0.09,
          seed: `t_road_w3_${rx}`,
          edgeRing: false,
        });
      }

      drawInkStroke(bctx, roadUpper, {
        mode: 'baimiao',
        color: TANG.jiao,
        width: 2.7,
        alpha: 0.88,
        taperStart: false,
        taperEnd: false,
        seed: 'tang_road_upper_v3',
      });
      drawInkStroke(bctx, roadLower, {
        mode: 'xieyi',
        color: TANG.nong,
        width: 4.0,
        alpha: 0.68,
        dryness: 0.62,
        taperStart: false,
        taperEnd: false,
        seed: 'tang_road_lower_v3',
      });
      drawInkStroke(bctx, roadSub, {
        mode: 'xieyi',
        color: TANG.dan,
        width: 2.4,
        alpha: 0.42,
        dryness: 0.72,
        taperStart: false,
        taperEnd: false,
        seed: 'tang_road_sub_v3',
      });

      // Composed Tang scroll lower foreground earth bank contours (坡脚线)
      const bankLeft = sampleCubic([0, 864], [115, 842], [235, 892], [358, 926], 18);
      const bankRight = sampleCubic([642, 932], [768, 886], [886, 848], [1000, 868], 18);
      drawInkStroke(bctx, bankLeft, { mode: 'xieyi', color: TANG.zhong, width: 3.0, alpha: 0.56, seed: 'bank_l_v3' });
      drawInkStroke(bctx, bankRight, { mode: 'xieyi', color: TANG.zhong, width: 3.0, alpha: 0.56, seed: 'bank_r_v3' });
      drawInkWash(bctx, 130, 925, 165, 52, { color: TANG.dan, alpha: 0.08, seed: 'bank_wl3', edgeRing: false });
      drawInkWash(bctx, 875, 928, 165, 52, { color: TANG.dan, alpha: 0.08, seed: 'bank_wr3', edgeRing: false });

      const stones = [
        [72, 876, 28, 11],
        [142, 898, 22, 9],
        [832, 902, 26, 10],
        [922, 878, 30, 12],
      ];
      for (const [sx, sy, rw, rh] of stones) {
        drawOrchidLine(bctx, sampleQuad([sx - rw, sy], [sx, sy - rh], [sx + rw, sy + 2], 10), {
          color: TANG.zhong,
          width: 2.1,
          alpha: 0.68,
          profile: 'orchid',
        });
        drawOrchidLine(bctx, sampleQuad([sx - rw * 0.6, sy + 2], [sx + 2, sy - rh * 0.3], [sx + rw * 0.7, sy + 3], 8), {
          color: TANG.dan,
          width: 1.3,
          alpha: 0.5,
          profile: 'orchid',
        });
      }
    });

    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Flowing High-Tang Double-Contoured Scrolling Clouds drifting right-to-left across the airy sky!
    const cloudSurge = smoothstep(1.65, 4.35, localT) * 125;
    const clouds = [
      { bx: 345, y: 174, sc: 0.82, spd: 28, tone: TANG.dan, a: 0.7, seed: 1 },
      { bx: 680, y: 162, sc: 0.92, spd: 36, tone: TANG.zhong, a: 0.78, seed: 2 },
      { bx: 525, y: 272, sc: 1.08, spd: 44, tone: TANG.zhong, a: 0.84, seed: 3 },
      { bx: 910, y: 318, sc: 0.92, spd: 40, tone: TANG.dan, a: 0.72, seed: 4 },
      { bx: 205, y: 396, sc: 0.86, spd: 32, tone: TANG.dan, a: 0.64, seed: 5 },
      { bx: 690, y: 426, sc: 0.96, spd: 48, tone: TANG.zhong, a: 0.74, seed: 6 },
    ];

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const rawX = c.bx - (globalT * c.spd + cloudSurge * (0.65 + (i % 3) * 0.25));
      const cx = (((rawX % 1340) + 1340) % 1340) - 170;
      const cy = c.y + Math.sin(globalT * 1.4 + i * 1.5) * 6;
      const stretch = 1.0 + gust * 0.24;
      drawTangCloud(ctx, cx, cy, c.sc, c.tone, c.a, stretch, c.seed);
    }

    // 3. Background Midground Framing: Right Taihu Rock + Crisp Wind-Bent Bamboo, Left Sculptural Weeping Willow
    const envWindBend = clamp(0.32 + gust * 0.78 + Math.sin(globalT * 2.5) * 0.05, 0.2, 1.28);
    drawTaihuRockAndBamboo(ctx, 858, 766, envWindBend, globalT);
    drawTangWillow(ctx, envWindBend, globalT);

    // 4. Poised Pure-Ink Tang Court Lady Bystander on Left Roadside watching the Pelican pass in awe!
    drawTangCourtLady(ctx, 166, 764, pelicanLocalX, windStrength, gust, globalT);

    // 5. Tang Flying-Wind Qi Streamlines behind the Spinning Wheels & Gust Currents across the Scroll!
    const pose = computePelicanPose(globalT, {
      scale: 1.24,
      windStrength: 1.6,
    });
    drawWheelWindRibbons(ctx, pelicanLocalX, ROAD_Y, pose.scale, pose.wheelAngle, windStrength, gust, globalT);

    // 6. Hero Pure-Ink Baimiao Pelican & Bicycle with Soaring Twin Celestial Silk Ribbons ("吴带当风")!
    drawTangBaimiaoPelican(ctx, pose, pelicanLocalX, ROAD_Y, windStrength, gust, globalT);

    // 7. Foreground Wind-Swept Ink Reed & Grass Clusters framing bottom left & right scroll banks!
    ctx.save();
    const grassClusters = [
      { x: 46, y: 896, n: 6, h: 42 },
      { x: 118, y: 924, n: 5, h: 34 },
      { x: 215, y: 944, n: 4, h: 28 },
      { x: 318, y: 960, n: 3, h: 24 },
      { x: 678, y: 958, n: 3, h: 24 },
      { x: 778, y: 940, n: 5, h: 32 },
      { x: 874, y: 916, n: 6, h: 40 },
      { x: 952, y: 892, n: 6, h: 44 },
    ];
    for (let c = 0; c < grassClusters.length; c++) {
      const cl = grassClusters[c];
      for (let b = 0; b < cl.n; b++) {
        const bx = cl.x + (b - (cl.n - 1) * 0.5) * 6.5;
        const bh = cl.h * (0.72 + ((b * 3 + c) % 4) * 0.12);
        const sway = Math.sin(globalT * (5.2 + b * 0.6) + c * 1.1) * (3 + gust * 7);
        const lean = -16 - envWindBend * 28 + sway;
        const pts = sampleQuad([bx, cl.y], [bx + lean * 0.44, cl.y - bh * 0.68], [bx + lean, cl.y - bh * 0.78], 7);
        drawOrchidLine(ctx, pts, {
          color: b % 2 === 0 ? TANG.nong : TANG.zhong,
          width: 2.3,
          alpha: 0.76,
          profile: 'whip',
        });
      }
    }
    ctx.restore();

    // 8. Wind-Whipped Pure-Ink Willow Leaves & Apricot Blossoms flying across the sky!
    drawBlowingInkLeaves(ctx, globalT, localT, gust);

    // 9. Upper-Right Calligraphic Inscription 「吴带当风骑行图」 + Colophon + Cinnabar Seal 「鹈鹕测试」
    // (Rendered cleanly above sky clouds so calligraphy always remains museum-legible!)
    const inscription = bakeLayer('s04_tang_inscription_v1', 140, 390, renderScale, (ictx) => {
      ictx.save();
      ictx.fillStyle = TANG.jiao;
      ictx.globalAlpha = 0.88;
      ictx.font = '600 28px "Songti SC", "STSong", serif';
      ictx.textAlign = 'center';
      ictx.textBaseline = 'middle';
      const titleChars = ['吴', '带', '当', '风', '骑', '行', '图'];
      titleChars.forEach((ch, idx) => {
        ictx.fillText(ch, 92, 38 + idx * 35);
      });

      ictx.fillStyle = TANG.dan;
      ictx.globalAlpha = 0.76;
      ictx.font = '500 15px "Songti SC", "STSong", serif';
      const colophon = ['盛', '唐', '白', '描', '遗', '意'];
      colophon.forEach((ch, idx) => {
        ictx.fillText(ch, 54, 68 + idx * 23);
      });
      ictx.restore();

      drawSealStamp(ictx, 92, 302, '鹈鹕测试', {
        size: 42,
        style: 'baiwen',
        color: TANG.cinnabar,
        seed: 'tang_seal_750',
      });
    });
    ctx.drawImage(inscription, 840, 40, 140, 390);

    // 10. Clean Xuan-Paper Era Title Card (top-left: 04 唐代白描 / Tang Baimiao Ink Line / 约 750 · c. 750 CE)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(243, 236, 221, 0.90)',
      border: 'rgba(38, 36, 32, 0.48)',
      accent: TANG.cinnabar,
      titleColor: TANG.jiao,
      subColor: '#4a453c',
      cnFont: '700 32px "Songti SC", "STSong", serif',
      enFont: 'italic 500 17px "Georgia", serif',
      eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
      x: 38,
      y: 36,
    });
  },
};
