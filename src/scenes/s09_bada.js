/**
 * Scene 09: 八大山人写意 · Bada Shanren Xieyi (c. 1690 CE)
 * Time span: 53.0 – 59.0 s (3 bars @ 120 BPM)
 *
 * Homage to late-Ming / early-Qing grandmaster Zhu Da (朱耷 · 八大山人), inspired by
 * 《荷花小鸟图》 and 《安晚册》: radical minimalist restraint, >= 78% luminous raw Xuan paper
 * negative space (大片留白), a continuous draped splashed-ink withered lotus leaf (泼墨残荷)
 * on an arched dry-brush stalk with a drooping withered seedpod, an angular cantilevered cliff
 * outcrop (奇石) jutting boldly from the right margin, a single fluid calligraphic flying-white
 * (飞白) horizon road along ROAD_Y = 790, and Bada Shanren's immortal deadpan signature —
 * oversized square-almond glaring white eyes (翻白眼) with jet-black pupils pinned flush against
 * the stern flat upper eyelids!
 *
 * Bar-2 Gag (localT = 2.0 – 4.0 s): Gliding across the luminous empty Xuan paper on a bamboo-twig
 * bicycle with dry-brush ink-circle wheels, our minimalist xieyi pelican slowly lifts its chin in
 * supreme aloof disdain and pins its pupil flush against the upper eyelid — while a tiny hunched
 * 3-stroke Bada little bird balancing on one stick leg atop the cantilevered cliff simultaneously
 * tilts its snub beak skyward and rolls its matching square white eye in silent unison!
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, lerp, smoothstep } from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  drawInkWash,
  drawSealStamp,
  drawXuanPaper,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[8];

// Authentic Bada Shanren five-tone ink & raw Xuan paper palette
const BADA = {
  paper: '#f3ecdc', // 生宣白
  paperBright: '#fffdf5', // 翻白眼极亮留白
  jiao: '#121110', // 焦墨
  nong: '#262421', // 浓墨
  zhong: '#47433c', // 重墨
  dan: '#777268', // 淡墨
  qing: '#b3aca0', // 清墨
  cinnabar: '#b63527', // 朱砂 (strictly seal stamp & subtle title accent)
};

/**
 * Sample a quadratic Bezier curve into `steps + 1` points `[x, y]`.
 */
function sampleQuad(p0, p1, p2, steps = 14) {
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

/**
 * Sample a cubic Bezier curve into `steps + 1` points `[x, y]`.
 */
function sampleCubic(p0, p1, p2, p3, steps = 18) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    pts.push([
      mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0],
      mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return pts;
}

/**
 * Core Bada Shanren Xieyi Brushstroke (`大写意侧锋/飞白笔触`).
 * Renders expressive calligraphic sweeps with pressure cadence (`提按顿挫`),
 * wet-to-dry tonal ink grading (`一笔分浓淡`), and continuous split-bristle
 * flying-white (`飞白`) hair streaks that let raw Xuan paper gleam cleanly through!
 */
function drawXieyiBrush(ctx, pts, opts = {}) {
  if (!pts || pts.length < 2) return;
  const {
    colorStart = BADA.jiao,
    colorEnd = colorStart,
    width = 14,
    alpha = 0.92,
    dryness = 0.48,
    bristles = 7,
    profile = 'sweep', // 'sweep' | 'blunt' | 'whip' | 'horizon' | 'ring'
    seed = 'bada_brush',
    jitter = 0.08,
  } = opts;

  const n = pts.length;
  const rng = createRng(seed);

  const normals = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    let dx = next[0] - prev[0];
    let dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    normals[i] = [-dy, dx];
  }

  const widthAt = (u) => {
    if (profile === 'blunt') {
      const head = 0.8 + 0.26 * smoothstep(0, 0.1, u);
      const mid = 0.9 - 0.14 * Math.sin(u * Math.PI);
      const tail = 0.82 + 0.22 * smoothstep(0.86, 1.0, u);
      return width * head * mid * tail;
    }
    if (profile === 'whip') {
      const head = 0.45 + 0.65 * smoothstep(0, 0.12, u);
      const tail = Math.pow(1 - u, 0.88);
      return width * Math.max(0.08, head * (0.09 + 0.95 * tail));
    }
    if (profile === 'horizon') {
      // Rhythmic press-lift-press cadence balanced across the entire scroll width
      const wave =
        0.78 +
        0.26 * Math.sin(u * Math.PI * 3.0 + 0.35) +
        0.15 * Math.cos(u * Math.PI * 6.5 - 0.4);
      return width * clamp(wave, 0.42, 1.22);
    }
    if (profile === 'ring') {
      const entry = 0.65 + 0.55 * smoothstep(0, 0.08, u);
      const decay = 1.08 - 0.56 * Math.pow(u, 1.15);
      return width * Math.max(0.24, entry * decay);
    }
    const env = Math.pow(Math.sin(Math.PI * clamp(u, 0.02, 0.985)), 0.54);
    const frontLoad = 1.2 - 0.36 * u;
    return width * Math.max(0.12, env * frontLoad);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Cohesive wet-ink belly core (recedes strongly when dryness > 0.6 so genuine 飞白 streaks shine!)
  const wetOpacity = clamp(1 - dryness * 0.94, 0.04, 0.86) * alpha;
  if (wetOpacity > 0.05) {
    const left = new Array(n);
    const right = new Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const hw = widthAt(u) * (0.43 - dryness * 0.17);
      const [nx, ny] = normals[i];
      left[i] = [pts[i][0] + nx * hw, pts[i][1] + ny * hw];
      right[i] = [pts[i][0] - nx * hw, pts[i][1] - ny * hw];
    }

    if (colorStart !== colorEnd) {
      const grad = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[n - 1][0], pts[n - 1][1]);
      grad.addColorStop(0, colorStart);
      grad.addColorStop(0.52, colorStart);
      grad.addColorStop(1, colorEnd);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = colorStart;
    }

    ctx.globalAlpha = wetOpacity;
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (let i = 1; i < n; i++) ctx.lineTo(left[i][0], left[i][1]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Continuous smooth split-bristle hair ribbons with deliberate flowing flying-white (飞白) dry skips
  const bristleCount = Math.max(2, bristles);
  for (let b = 0; b < bristleCount; b++) {
    const frac = bristleCount === 1 ? 0 : (b / (bristleCount - 1) - 0.5) * 2;
    const isOuter = Math.abs(frac) > 0.58;
    const bristleTone = b % 3 === 0 ? colorStart : colorEnd;
    const bristlePhase = rng.range(0, Math.PI * 2);
    const bristleFreq = profile === 'horizon' ? rng.range(2.2, 5.2) : rng.range(3.5, 7.8);
    const bristleAlpha = alpha * (isOuter ? rng.range(0.42, 0.84) : rng.range(0.56, 0.94));
    const widthScale = rng.range(1.05, 1.55);

    ctx.strokeStyle = bristleTone;
    ctx.globalAlpha = bristleAlpha;

    let drawing = false;
    for (let i = 0; i < n - 1; i++) {
      const u = (i + 0.5) / (n - 1);
      const dryGate =
        dryness *
        (profile === 'horizon' ? 0.54 + 0.36 * Math.sin(u * Math.PI * 2) : 0.2 + 0.94 * u) *
        (isOuter ? 1.16 : 0.82);

      // Smooth sinusoidal bristle lift creates long, sweeping, authentic 飞白 dry streaks (not noisy dots!)
      const streakWave = 0.5 + 0.5 * Math.sin(u * bristleFreq * Math.PI + bristlePhase);
      const skip = b > 0 && dryGate > 0.16 && streakWave < dryGate * 0.68;

      if (skip) {
        if (drawing) {
          ctx.stroke();
          drawing = false;
        }
        continue;
      }

      const w0 = widthAt(i / (n - 1));
      const w1 = widthAt((i + 1) / (n - 1));
      const off0 = frac * w0 * 0.46 + Math.sin(i * 0.9 + b * 1.7) * jitter * w0;
      const off1 = frac * w1 * 0.46 + Math.sin((i + 1) * 0.9 + b * 1.7) * jitter * w1;

      const p0 = pts[i];
      const p1 = pts[i + 1];
      const [nx0, ny0] = normals[i];
      const [nx1, ny1] = normals[i + 1];

      const lw = Math.max(0.75, ((w0 + w1) * 0.5 / bristleCount) * widthScale);
      if (!drawing) {
        ctx.beginPath();
        ctx.lineWidth = lw;
        ctx.moveTo(p0[0] + nx0 * off0, p0[1] + ny0 * off0);
        ctx.lineTo(p1[0] + nx1 * off1, p1[1] + ny1 * off1);
        drawing = true;
      } else {
        ctx.lineTo(p1[0] + nx1 * off1, p1[1] + ny1 * off1);
      }
    }
    if (drawing) ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a bony, resilient Bada Shanren bamboo-twig / seal-script stroke (`中锋劲笔`).
 */
function drawBambooTwig(ctx, p0, p1, opts = {}) {
  const {
    color = BADA.jiao,
    width = 3.2,
    alpha = 0.94,
    bow = 0,
    node = false,
    dryness = 0.18,
    seed = 'twig',
  } = opts;

  const mx = (p0[0] + p1[0]) * 0.5;
  const my = (p0[1] + p1[1]) * 0.5;
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts = sampleQuad(p0, [mx + nx * bow, my + ny * bow], p1, 10);
  drawXieyiBrush(ctx, pts, {
    colorStart: color,
    colorEnd: color,
    width,
    alpha,
    dryness,
    bristles: 4,
    profile: 'blunt',
    seed,
    jitter: 0.05,
  });

  if (node) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = Math.max(1.2, width * 0.45);
    ctx.lineCap = 'round';
    const nodeW = width * 0.95;
    ctx.beginPath();
    ctx.moveTo(mx + nx * nodeW, my + ny * nodeW);
    ctx.lineTo(mx - nx * nodeW, my - ny * nodeW);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draw an expressive loaded-ink dot / moss blot (`苔点 / 点厾`).
 */
function drawMossDot(ctx, x, y, rx, ry, angle, color, alpha, seed) {
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  const lobes = 10;
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const rMod = 1 + rng.range(-0.18, 0.18);
    const px = Math.cos(a) * rx * rMod;
    const py = Math.sin(a) * ry * rMod;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw Bada Shanren's unmistakable oversized square-almond glaring white eye (`翻白眼`)!
 * Bold squared-almond contour, pure bright Xuan-white sclera (`#fffdf5`), heavy flat stern
 * upper eyelid, and intense jet-black ink pupil that already glares high in Bars 1 & 3 and
 * pins FLUSH right up under the top eyelid during Bar-2 disdain!
 */
function drawBadaWhiteEye(ctx, x, y, opts = {}) {
  const {
    rx = 9.4,
    ry = 6.7,
    facing = 1, // +1 right (pelican), -1 left (perched little bird)
    disdain = 0, // 0..1 Bar-2 peak upward eye-roll
    strokeWidth = 2.2,
  } = opts;

  const openRy = ry * (1 + disdain * 0.2);
  const openRx = rx * (1 + disdain * 0.06);
  const topY = -openRy * 0.86;
  const botY = openRy * 0.98;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  const traceEye = () => {
    ctx.beginPath();
    // Flat stern squared upper eyelid (八大标志性方圆白眼!)
    ctx.moveTo(-openRx * 0.94, topY + openRy * 0.2);
    ctx.bezierCurveTo(
      -openRx * 0.44,
      topY - openRy * 0.1,
      openRx * 0.48,
      topY - openRy * 0.14,
      openRx * 0.98,
      topY + openRy * 0.18
    );
    // Squared-off outer corner
    ctx.quadraticCurveTo(openRx * 1.08, openRy * 0.28, openRx * 0.72, botY * 0.86);
    // Deep generous rounded lower lid revealing vast pure glaring white sclera below!
    ctx.bezierCurveTo(
      openRx * 0.28,
      botY * 1.14,
      -openRx * 0.42,
      botY * 1.1,
      -openRx * 0.86,
      botY * 0.72
    );
    // Squared-off inner corner
    ctx.quadraticCurveTo(-openRx * 1.06, openRy * 0.18, -openRx * 0.94, topY + openRy * 0.2);
    ctx.closePath();
  };

  // Pure glaring bright white sclera (留白白眼)
  traceEye();
  ctx.fillStyle = BADA.paperBright;
  ctx.fill();

  // Clip pupil tightly inside the eye so it pins cleanly right up under the flat top lid!
  ctx.save();
  traceEye();
  ctx.clip();

  const pupilR = Math.max(2.35, openRy * 0.44);
  // Bar 1/3: high side-eye disdain; Bar 2 peak: pinned FLUSH right against the flat top lid!
  const pupilY = lerp(topY + pupilR * 0.96, topY + pupilR * 0.34, disdain);
  const pupilX = lerp(openRx * 0.16, openRx * 0.02, disdain);

  ctx.fillStyle = BADA.jiao;
  ctx.beginPath();
  ctx.arc(pupilX, pupilY, pupilR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp calligraphic 焦墨 outline around the square-almond eye
  traceEye();
  ctx.strokeStyle = BADA.jiao;
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Heavy stern flat upper eyelid stroke (上眼睑重笔平压)
  ctx.strokeStyle = BADA.jiao;
  ctx.lineWidth = strokeWidth * (1.38 + disdain * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-openRx * 1.12, topY + openRy * (0.26 - disdain * 0.1));
  ctx.quadraticCurveTo(0, topY - openRy * (0.14 + disdain * 0.06), openRx * 1.14, topY + openRy * 0.2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Build the museum-grade static Bada Shanren scroll background:
 * 1. Luminous raw Xuan paper (>= 78% pure breathing negative space!)
 * 2. Continuous draped side-viewed splashed-ink withered lotus leaf (泼墨残荷) hanging from
 *    an arched dry-brush stalk + shepherd's-hook stem suspending a tilted withered seedpod
 * 3. Dramatic angular cantilevered Bada Shanren cliff-rock (奇石) jutting in from the right edge
 * 4. Single balanced sweeping calligraphic flying-white (飞白) horizon stroke along ROAD_Y = 790
 * 5. Sparse upper-right calligraphic colophon 「八大骑行」 + cinnabar seal 「鹈鹕测试」
 */
function buildStaticBackground(bctx, w, h, renderScale) {
  // 1. Luminous, raw Xuan paper ground
  drawXuanPaper(bctx, w, h, {
    seed: 'bada_xuan_1690_v3',
    aged: false,
    baseColor: BADA.paper,
    warmTint: '#dfd2b5',
    vignette: 0.1,
  });

  // 2. Authentic p5.brush watercolor ink bleeding & dry flying-white bristles
  //    (Pure white clearColor + 'multiply' preserves 100% raw Xuan paper brightness with zero halos!)
  if (isBrushReady()) {
    const brushLayer = bakeBrush(
      's09_bada_p5ink_v3',
      1693,
      renderScale,
      (brush) => {
        // A. Single continuous draped side-viewed splashed-ink withered lotus leaf (连贯侧垂大荷叶 — zero bow-tie pinch!)
        brush.noStroke();
        if (typeof brush.bleed === 'function') {
          brush.bleed(0.48, 'out');
        }
        // Broad continuous arched umbrella canopy sweeping gracefully down-left with ragged drooping skirt
        brush.fill('#4b463e', 84);
        brush.polygon([
          [458, 224],
          [492, 168],
          [554, 128],
          [626, 114],
          [694, 124],
          [746, 152],
          [762, 186],
          [712, 198],
          [654, 210],
          [594, 226],
          [524, 244],
          [476, 248],
        ]);
        // Rich wet 浓墨 core pooling inside the arched upper canopy
        brush.fill('#23211d', 94);
        brush.polygon([
          [518, 174],
          [572, 134],
          [636, 124],
          [694, 140],
          [674, 186],
          [596, 206],
          [528, 214],
        ]);
        // Soft pale translucent 淡墨 upturned sunlit right fold overlapping smoothly across the main canopy
        brush.fill('#827c70', 62);
        brush.polygon([
          [644, 128],
          [706, 124],
          [764, 154],
          [754, 194],
          [688, 196],
          [642, 168],
        ]);
        brush.noFill();

        // Wet ink-wash sweeps radiating seamlessly across the full umbrella drape
        brush.set('ink_wash', '#2b2824', 2.4);
        brush.spline([
          [624, 138, 1.3],
          [556, 166, 2.0],
          [472, 226, 0.9],
        ]);
        brush.spline([
          [628, 138, 1.2],
          [616, 182, 1.8],
          [576, 228, 0.9],
        ]);
        brush.spline([
          [632, 138, 1.1],
          [692, 148, 1.5],
          [750, 172, 0.8],
        ]);

        // B. Chiseled side-brush stone modeling inside the cantilevered cliff-rock undercut
        brush.set('ink_wash', '#777166', 2.4);
        brush.spline([
          [822, 654, 1.1],
          [904, 676, 1.6],
          [992, 668, 1.2],
        ]);
        brush.spline([
          [914, 708, 1.0],
          [958, 730, 1.4],
          [996, 750, 0.9],
        ]);

        // C. Subtle dry-brush flying-white whisper along the full ROAD_Y = 790 horizon
        brush.set('ink_feibai', '#3a3630', 0.92);
        brush.spline([
          [0, ROAD_Y, 0.95],
          [260, ROAD_Y - 1.0, 1.1],
          [520, ROAD_Y + 1.5, 0.9],
          [780, ROAD_Y - 0.8, 1.05],
          [1000, ROAD_Y, 0.9],
        ]);
      },
      { clearColor: '#ffffff' }
    );

    if (brushLayer) {
      bctx.save();
      bctx.globalCompositeOperation = 'multiply';
      bctx.globalAlpha = 0.8;
      bctx.drawImage(brushLayer, 0, 0, w, h);
      bctx.restore();
    }
  }

  // 3. Splashed-Ink Continuous Draped Withered Lotus Leaf (泼墨残荷大叶) — rich wet-in-wet 墨分五色!
  bctx.save();
  // Organic layered wet-edge pools unifying the draped canopy from left drooping tip to right fold
  drawInkWash(bctx, 518, 206, 68, 36, {
    color: BADA.dan,
    alpha: 0.24,
    seed: 'lotus_v3_l',
    lobes: 18,
    roughness: 0.28,
    edgeRing: true,
  });
  drawInkWash(bctx, 608, 168, 76, 46, {
    color: BADA.nong,
    alpha: 0.28,
    seed: 'lotus_v3_c',
    lobes: 20,
    roughness: 0.24,
    edgeRing: true,
  });
  drawInkWash(bctx, 702, 162, 60, 32, {
    color: BADA.dan,
    alpha: 0.22,
    seed: 'lotus_v3_r',
    lobes: 16,
    roughness: 0.24,
    edgeRing: true,
  });

  // Broad sweeping side-brush strokes uniting the arched canopy and ragged drooping lobes
  const canopyArch = sampleCubic([464, 224], [526, 134], [644, 108], [758, 164], 18);
  const drapeLeft = sampleCubic([624, 138], [564, 168], [516, 204], [472, 246], 14);
  const drapeCenter = sampleCubic([626, 140], [612, 184], [588, 214], [564, 236], 12);
  const drapeRight = sampleCubic([630, 142], [682, 158], [724, 174], [752, 196], 12);

  drawXieyiBrush(bctx, canopyArch, {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 24,
    alpha: 0.5,
    dryness: 0.44,
    bristles: 8,
    profile: 'sweep',
    seed: 'lc_arch',
  });
  drawXieyiBrush(bctx, drapeLeft, {
    colorStart: BADA.jiao,
    colorEnd: BADA.zhong,
    width: 22,
    alpha: 0.5,
    dryness: 0.48,
    bristles: 7,
    profile: 'sweep',
    seed: 'lc_dl',
  });
  drawXieyiBrush(bctx, drapeCenter, {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 19,
    alpha: 0.44,
    dryness: 0.52,
    bristles: 7,
    profile: 'sweep',
    seed: 'lc_dc',
  });
  drawXieyiBrush(bctx, drapeRight, {
    colorStart: BADA.zhong,
    colorEnd: BADA.dan,
    width: 16,
    alpha: 0.36,
    dryness: 0.56,
    bristles: 6,
    profile: 'sweep',
    seed: 'lc_dr',
  });

  // Subtle luminous paper breath right at the stem navel (荷脐微留白)
  drawInkWash(bctx, 628, 138, 9, 6, {
    color: BADA.paper,
    alpha: 0.62,
    seed: 'lotus_navel_v3',
    lobes: 10,
    edgeRing: false,
  });

  // Crisp calligraphic 焦墨 radiating leaf veins (荷叶脉)
  const veins = [
    sampleQuad([626, 138], [556, 146], [472, 212], 10),
    sampleQuad([626, 140], [568, 182], [506, 238], 10),
    sampleQuad([628, 142], [608, 188], [574, 230], 9),
    sampleQuad([630, 142], [652, 180], [648, 206], 8),
    sampleQuad([632, 140], [682, 136], [750, 160], 10),
    sampleQuad([634, 142], [692, 164], [744, 190], 10),
  ];
  veins.forEach((vPts, idx) => {
    drawXieyiBrush(bctx, vPts, {
      colorStart: BADA.jiao,
      colorEnd: BADA.nong,
      width: idx < 3 ? 2.8 : 2.2,
      alpha: 0.86,
      dryness: 0.44,
      bristles: 4,
      profile: 'whip',
      seed: `lvein_v3_${idx}`,
    });
  });

  // 4. Arching Dry-Brush Withered Lotus Stem (残荷枯梗) + Shepherd's-Hook Seedpod Stalk (倒挂残莲蓬)!
  const stemUpper = sampleCubic([808, -8], [768, 30], [724, 62], [678, 84], 14);
  const stemLower = sampleQuad([678, 84], [652, 114], [628, 138], 10);
  drawXieyiBrush(bctx, stemUpper, {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 4.5,
    alpha: 0.88,
    dryness: 0.56,
    bristles: 5,
    profile: 'blunt',
    seed: 'lstem_up_v3',
  });
  drawXieyiBrush(bctx, stemLower, {
    colorStart: BADA.nong,
    colorEnd: BADA.jiao,
    width: 3.8,
    alpha: 0.88,
    dryness: 0.46,
    bristles: 4,
    profile: 'blunt',
    seed: 'lstem_lo_v3',
  });

  // Slender arching secondary stalk curving cleanly into a graceful bent shepherd's-hook entering the
  // tapered calyx base of the drooping withered lotus seedpod at (766, 294)!
  const podStem = sampleCubic([764, 32], [778, 120], [790, 206], [776, 276], 16);
  const podHook = sampleQuad([776, 276], [772, 286], [764, 290], 6);
  drawXieyiBrush(bctx, [...podStem, ...podHook.slice(1)], {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 3.0,
    alpha: 0.82,
    dryness: 0.52,
    bristles: 4,
    profile: 'whip',
    seed: 'pstem_v3',
  });

  // Botanical Bada Shanren tilted withered lotus seedpod (倒锥形残莲蓬 — flat seed face facing down-left!)
  bctx.save();
  bctx.translate(760, 296);
  bctx.rotate(2.45); // tapered calyx base meets stalk at top-right, flat seed-dotted face tilts gracefully down-left!
  drawInkWash(bctx, 0, -4, 15, 11, {
    color: BADA.zhong,
    alpha: 0.34,
    seed: 'pod_wash_v3',
    lobes: 12,
    edgeRing: true,
  });
  // Conical withered cup tapering cleanly to stem attachment at (0, 10)
  drawXieyiBrush(bctx, sampleQuad([-15, -7], [-4, 4], [0, 11], 7), {
    colorStart: BADA.nong,
    colorEnd: BADA.jiao,
    width: 3.2,
    alpha: 0.86,
    dryness: 0.34,
    bristles: 4,
    profile: 'sweep',
    seed: 'pod_side_l3',
  });
  drawXieyiBrush(bctx, sampleQuad([15, -7], [5, 4], [0, 11], 7), {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 3.0,
    alpha: 0.84,
    dryness: 0.38,
    bristles: 4,
    profile: 'sweep',
    seed: 'pod_side_r3',
  });
  // Crisp flat rim of seedpod face + 4 dark lotus seed dots
  drawXieyiBrush(bctx, sampleQuad([-16, -7], [0, -13], [16, -7], 8), {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 3.2,
    alpha: 0.9,
    dryness: 0.28,
    bristles: 4,
    profile: 'blunt',
    seed: 'pod_rim_v3',
  });
  for (const [sx, sy] of [[-7, -7], [-2, -9], [4, -8], [9, -6]]) {
    drawMossDot(bctx, sx, sy, 1.8, 1.2, 0.1, BADA.jiao, 0.88, `pseed3_${sx}`);
  }
  bctx.restore();

  // Signature Bada Shanren tiny horizontal dry-ink stem prickles (荷刺)
  const rngPrick = createRng('bada_prickles_v3');
  const stalkPts = [...stemUpper.slice(1), ...stemLower, ...podStem.slice(2, 14)];
  for (let i = 1; i < stalkPts.length - 1; i += 2) {
    const [px, py] = stalkPts[i];
    const side = i % 4 === 1 ? -1 : 1;
    bctx.strokeStyle = BADA.jiao;
    bctx.globalAlpha = rngPrick.range(0.62, 0.88);
    bctx.lineWidth = 1.35;
    bctx.lineCap = 'round';
    bctx.beginPath();
    bctx.moveTo(px + side * 2.0, py);
    bctx.lineTo(px + side * rngPrick.range(4.8, 7.6), py + rngPrick.range(-1.6, 1.6));
    bctx.stroke();
  }
  bctx.restore();

  // 5. Dramatic Angular Cantilevered Bada Shanren Cliff-Rock (安晚册奇峭悬石) jutting from the right margin!
  //    Features crisp chiseled stone ledges, a poetic flying-white breath along the sunlit top crown,
  //    craggy angular undercut steps, and open empty Xuan paper beneath!
  bctx.save();
  const topLeftSeg = [
    ...sampleQuad([876, 594], [842, 594], [814, 595], 8),
    ...sampleQuad([814, 595], [796, 602], [786, 616], 6).slice(1),
  ];
  const topRightSeg = [
    ...sampleQuad([1002, 622], [954, 594], [912, 588], 8),
    ...sampleQuad([912, 588], [898, 591], [886, 594], 4).slice(1),
  ];
  const underStrokePts = [
    ...sampleQuad([786, 616], [790, 636], [806, 650], 6),
    ...sampleQuad([806, 650], [824, 668], [854, 674], 7).slice(1),
    ...sampleQuad([854, 674], [876, 686], [904, 694], 7).slice(1),
    ...sampleQuad([904, 694], [918, 718], [932, 738], 6).slice(1),
    ...sampleQuad([932, 738], [938, 760], [946, 780], 6).slice(1),
  ];

  const rockSil = [...topRightSeg, ...topLeftSeg, ...underStrokePts.slice(1), [1002, 780]];

  bctx.beginPath();
  bctx.moveTo(rockSil[0][0], rockSil[0][1]);
  for (let i = 1; i < rockSil.length; i++) bctx.lineTo(rockSil[i][0], rockSil[i][1]);
  bctx.closePath();
  bctx.fillStyle = BADA.paper;
  bctx.fill();

  // Chiseled side-brush stone modeling inside lower undercut (sunlit flat tabletop left luminous white!)
  bctx.save();
  bctx.clip();
  drawInkWash(bctx, 924, 694, 92, 48, {
    color: BADA.dan,
    alpha: 0.22,
    seed: 'cliff_under_w3',
    lobes: 14,
    roughness: 0.2,
    edgeRing: false,
  });
  drawInkWash(bctx, 976, 738, 56, 46, {
    color: BADA.zhong,
    alpha: 0.2,
    seed: 'cliff_base_w3',
    lobes: 12,
    edgeRing: false,
  });
  drawXieyiBrush(bctx, sampleQuad([808, 646], [876, 660], [954, 644], 12), {
    colorStart: BADA.zhong,
    colorEnd: BADA.dan,
    width: 11.5,
    alpha: 0.42,
    dryness: 0.66,
    bristles: 6,
    profile: 'sweep',
    seed: 'cliff_f1_v3',
  });
  drawXieyiBrush(bctx, sampleQuad([896, 688], [944, 704], [998, 694], 10), {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 13.0,
    alpha: 0.36,
    dryness: 0.62,
    bristles: 6,
    profile: 'sweep',
    seed: 'cliff_f2_v3',
  });
  bctx.restore();

  // Expressive Bada contours with intentional subtle 留白气口 (breathing break) on the sunlit top shelf!
  drawXieyiBrush(bctx, topRightSeg, {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 5.6,
    alpha: 0.82,
    dryness: 0.6,
    bristles: 6,
    profile: 'blunt',
    seed: 'cliff_tr_v3',
  });
  drawXieyiBrush(bctx, topLeftSeg, {
    colorStart: BADA.zhong,
    colorEnd: BADA.nong,
    width: 5.4,
    alpha: 0.82,
    dryness: 0.62,
    bristles: 6,
    profile: 'blunt',
    seed: 'cliff_tl_v3',
  });
  drawXieyiBrush(bctx, underStrokePts, {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 8.6,
    alpha: 0.9,
    dryness: 0.54,
    bristles: 7,
    profile: 'sweep',
    seed: 'cliff_un_v3',
  });

  // Sharp internal rock-fissure stroke + 5 crisp 焦墨 moss dots (苔点)
  drawXieyiBrush(bctx, sampleQuad([912, 592], [928, 622], [954, 646], 9), {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 3.6,
    alpha: 0.72,
    dryness: 0.6,
    bristles: 4,
    profile: 'whip',
    seed: 'cliff_ck_v3',
  });
  const mossDots = [
    [914, 588, 6.0, 3.6, 0.14],
    [932, 592, 4.8, 3.0, 0.25],
    [954, 598, 5.4, 3.2, 0.38],
    [898, 592, 3.5, 2.3, -0.1],
    [974, 608, 4.4, 2.8, 0.48],
  ];
  mossDots.forEach(([mx, my, rx, ry, ang], idx) => {
    drawMossDot(bctx, mx, my, rx, ry, ang, idx % 2 === 0 ? BADA.jiao : BADA.nong, 0.86, `cmoss3_${idx}`);
  });

  // Subtle wash + 2 dry-brush grass blades flicking cleanly from the cliff foot at (944, 782)
  drawInkWash(bctx, 962, 785, 44, 6, {
    color: BADA.qing,
    alpha: 0.22,
    seed: 'cliff_fw3',
    edgeRing: false,
  });
  drawXieyiBrush(bctx, sampleQuad([942, 784], [928, 762], [908, 748], 8), {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 2.8,
    alpha: 0.78,
    dryness: 0.42,
    bristles: 3,
    profile: 'whip',
    seed: 'cgrass3_1',
  });
  drawXieyiBrush(bctx, sampleQuad([950, 784], [940, 766], [930, 756], 7), {
    colorStart: BADA.zhong,
    colorEnd: BADA.dan,
    width: 2.1,
    alpha: 0.66,
    dryness: 0.48,
    bristles: 3,
    profile: 'whip',
    seed: 'cgrass3_2',
  });
  bctx.restore();

  // 6. THE ROAD: Single Fluid Calligraphic Flying-White (飞白) Horizon Stroke along ROAD_Y = 790!
  //    Balanced wet-to-dry sheep-hair bristle rhythm from x = 0 to x = 1000, strictly pinned to y = 790 at both edges!
  const roadPts = [];
  for (let rx = -4; rx <= 1004; rx += 12) {
    const u = clamp(rx / 1000, 0, 1);
    const edgePin = Math.sin(u * Math.PI); // strictly 0 at x = 0 and x = 1000!
    const breath = (Math.sin(u * Math.PI * 2.5) * 1.9 + Math.cos(u * Math.PI * 4.5) * 0.8) * edgePin;
    roadPts.push([rx, ROAD_Y + breath]);
  }
  drawXieyiBrush(bctx, roadPts, {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 7.2,
    alpha: 0.82,
    dryness: 0.7,
    bristles: 8,
    profile: 'horizon',
    seed: 'bada_road_feibai_v3',
    jitter: 0.1,
  });
  // Fine secondary dry-hair graze just beneath for luminous horizontal flying-white texture
  const roadHair = roadPts.map(([rx, ry], idx) => [rx, ry + 3.2 + Math.sin(idx * 0.32) * 0.8]);
  drawXieyiBrush(bctx, roadHair, {
    colorStart: BADA.dan,
    colorEnd: BADA.qing,
    width: 2.6,
    alpha: 0.46,
    dryness: 0.78,
    bristles: 4,
    profile: 'horizon',
    seed: 'bada_road_hair_v3',
    jitter: 0.08,
  });

  // 7. Upper-Right Sparse Calligraphic Colophon 「八大骑行」 + Cinnabar Seal 「鹈鹕测试」
  bctx.save();
  const chars = ['八', '大', '骑', '行'];
  const colX = 922;
  const charMeta = [
    { y: 78, rot: -0.05, sc: 1.04, tone: BADA.jiao, alpha: 0.9 },
    { y: 120, rot: 0.04, sc: 0.98, tone: BADA.nong, alpha: 0.88 },
    { y: 162, rot: -0.03, sc: 1.0, tone: BADA.jiao, alpha: 0.9 },
    { y: 204, rot: 0.05, sc: 0.96, tone: BADA.nong, alpha: 0.84 },
  ];
  bctx.textAlign = 'center';
  bctx.textBaseline = 'middle';
  chars.forEach((ch, idx) => {
    const m = charMeta[idx];
    bctx.save();
    bctx.translate(colX + (idx % 2 === 0 ? -1 : 1.5), m.y);
    bctx.rotate(m.rot);
    bctx.scale(m.sc, m.sc * 1.08);
    bctx.font = '600 32px "Kaiti SC", "STKaiti", "Songti SC", "STSong", serif';
    bctx.fillStyle = m.tone;
    bctx.globalAlpha = m.alpha;
    bctx.fillText(ch, 0, 0);
    bctx.restore();
  });

  const subChars = ['庚', '午', '写', '意'];
  bctx.font = '500 16px "Kaiti SC", "STKaiti", "Songti SC", serif';
  bctx.fillStyle = BADA.dan;
  bctx.globalAlpha = 0.72;
  subChars.forEach((ch, idx) => {
    bctx.fillText(ch, 880, 112 + idx * 24);
  });
  bctx.restore();

  drawSealStamp(bctx, colX, 268, '鹈鹕测试', {
    size: 42,
    style: 'baiwen',
    color: BADA.cinnabar,
    seed: 'bada_seal_1690_v3',
  });
}

/**
 * Draw the tiny minimalist 3-stroke Bada Shanren hunched little bird (`孤禽 / 八大小鸟`)
 * balancing on ONE bony stick leg atop the cantilevered cliff-rock ledge at `(x, y)`,
 * facing LEFT across the luminous void toward our gliding pelican!
 */
function drawBadaLittleBird(ctx, x, y, disdain, beat) {
  const breathe = beat ? Math.sin(beat.beatPhase * Math.PI) * 0.45 : 0;
  // Facing left: lifting snub beak skyward = positive clockwise rotation!
  const chinLift = disdain * 0.2;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.18, 1.18);

  // 1. One solitary bony stick leg (单足独立)
  drawBambooTwig(ctx, [0, -24 + breathe], [0, 0], {
    color: BADA.jiao,
    width: 2.3,
    alpha: 0.94,
    dryness: 0.1,
    seed: 'lb_leg_v3',
  });
  drawBambooTwig(ctx, [0, 0], [-10, 2.2], {
    color: BADA.jiao,
    width: 1.8,
    alpha: 0.9,
    dryness: 0.1,
    seed: 'lb_claw_l3',
  });
  drawBambooTwig(ctx, [0, 0], [8.5, 1.4], {
    color: BADA.jiao,
    width: 1.7,
    alpha: 0.86,
    dryness: 0.12,
    seed: 'lb_claw_r3',
  });

  // 2. Sharp stiff 焦墨 tail stroke jutting down-right
  drawXieyiBrush(ctx, sampleQuad([15, -36 + breathe], [27, -23 + breathe], [40, -10 + breathe], 8), {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 5.4,
    alpha: 0.95,
    dryness: 0.34,
    bristles: 4,
    profile: 'whip',
    seed: 'lb_tail_v3',
  });

  // 3. Hunched egg-like Bada torso — pure luminous white Xuan breast + 2 bold wet-to-dry ink sweeps!
  ctx.save();
  ctx.translate(0, breathe);

  ctx.fillStyle = BADA.paper;
  ctx.beginPath();
  ctx.ellipse(2, -39, 22, 16.5, -0.24, 0, Math.PI * 2);
  ctx.fill();

  drawXieyiBrush(ctx, sampleCubic([-15, -50], [-2, -61], [17, -54], [25, -34], 12), {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 15.0,
    alpha: 0.94,
    dryness: 0.3,
    bristles: 6,
    profile: 'sweep',
    seed: 'lb_back_v3',
  });
  drawXieyiBrush(ctx, sampleQuad([-5, -42], [9, -42], [22, -31], 10), {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 9.2,
    alpha: 0.74,
    dryness: 0.48,
    bristles: 5,
    profile: 'sweep',
    seed: 'lb_wing_v3',
  });
  drawXieyiBrush(ctx, sampleQuad([-17, -40], [-10, -23], [13, -26], 10), {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 3.1,
    alpha: 0.86,
    dryness: 0.46,
    bristles: 4,
    profile: 'sweep',
    seed: 'lb_belly_v3',
  });

  // 4. Hunched Dark-Capped Head, Snub Beak & MATCHING OVERSIZED SQUARE WHITE EYE!
  ctx.save();
  ctx.translate(-11, -51);
  ctx.rotate(chinLift);

  ctx.fillStyle = BADA.paper;
  ctx.beginPath();
  ctx.arc(0, 0, 14.0, 0, Math.PI * 2);
  ctx.fill();

  // Bold 浓墨 crown cap hugging cleanly above & behind the eye so the pure-white square eye gleams!
  drawXieyiBrush(ctx, sampleQuad([-11, -9], [1, -16], [14, -5], 9), {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 9.5,
    alpha: 0.95,
    dryness: 0.2,
    bristles: 5,
    profile: 'sweep',
    seed: 'lb_crown_v3',
  });

  drawBambooTwig(ctx, [-11, -2.5], [-26, -1.5], {
    color: BADA.jiao,
    width: 2.7,
    alpha: 0.96,
    dryness: 0.1,
    seed: 'lb_beak_t3',
  });
  drawBambooTwig(ctx, [-10, 2.5], [-24, -0.3], {
    color: BADA.nong,
    width: 2.1,
    alpha: 0.92,
    dryness: 0.12,
    seed: 'lb_beak_b3',
  });

  drawBadaWhiteEye(ctx, -2.0, -0.4, {
    rx: 7.8,
    ry: 5.8,
    facing: -1,
    disdain,
    strokeWidth: 1.9,
  });

  ctx.restore();
  ctx.restore();
  ctx.restore();
}

/**
 * Draw the HERO Bada Shanren Xieyi Pelican & Bamboo-Twig Bicycle!
 * Driven strictly by `computePelicanPose(globalT, { scale: 1.28, eyeMode: 'badaWhiteEye', ... })`.
 */
function drawBadaXieyiPelican(ctx, pose, x, y, disdain) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // 1. Subtle whisper ground breath beneath wheels
  drawInkWash(ctx, 0, 2 - jumpY / scale, 74, 5.5, {
    color: BADA.qing,
    alpha: 0.22,
    seed: 'pel_sh_v3',
    lobes: 12,
    edgeRing: false,
  });

  // Helper: Bold fearless single-sweep dry-brush Zen/Bada ink-circle wheel (一笔画圆带飞白)
  const drawXieyiWheel = (center, wheelSeed) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    const spokeCount = 5;
    for (let i = 0; i < spokeCount; i++) {
      const a = wheelAngle + (i / spokeCount) * Math.PI * 2;
      const sx = Math.cos(a) * (r - 3.5);
      const sy = Math.sin(a) * (r - 3.5);
      drawBambooTwig(ctx, [0, 0], [sx, sy], {
        color: i % 2 === 0 ? BADA.zhong : BADA.dan,
        width: i % 2 === 0 ? 1.55 : 1.15,
        alpha: 0.72,
        bow: (i % 2 === 0 ? 1 : -1) * 1.2,
        dryness: 0.3,
        seed: `${wheelSeed}_sp3_${i}`,
      });
    }

    const rimPts = [];
    const segs = 32;
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const ang = wheelAngle + frac * Math.PI * 1.96;
      const rad = r + Math.sin(frac * Math.PI * 4 + 0.5) * 1.15 + Math.cos(frac * Math.PI * 6) * 0.55;
      rimPts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
    }

    drawXieyiBrush(ctx, rimPts, {
      colorStart: BADA.jiao,
      colorEnd: BADA.zhong,
      width: 5.8,
      alpha: 0.93,
      dryness: 0.48,
      bristles: 6,
      profile: 'ring',
      seed: `${wheelSeed}_ring_v3`,
      jitter: 0.06,
    });

    drawMossDot(ctx, 0, 0, 4.2, 3.8, wheelAngle * 0.3, BADA.jiao, 0.94, `${wheelSeed}_hub3`);
    ctx.restore();
  };

  // Helper: Bony calligraphic 2-bone IK pelican leg + minimalist webbed foot
  const drawXieyiLeg = (leg, isFar) => {
    const tone = isFar ? BADA.dan : BADA.jiao;
    const legAlpha = isFar ? 0.72 : 0.95;
    const w = isFar ? 3.2 : 4.2;

    drawBambooTwig(ctx, [leg.root.x, leg.root.y], [leg.mid.x, leg.mid.y], {
      color: tone,
      width: w,
      alpha: legAlpha,
      bow: -1.4,
      dryness: 0.18,
      seed: isFar ? 'leg_f_up3' : 'leg_n_up3',
    });
    drawBambooTwig(ctx, [leg.mid.x, leg.mid.y], [leg.end.x, leg.end.y], {
      color: tone,
      width: w * 0.84,
      alpha: legAlpha,
      bow: 0.9,
      dryness: 0.22,
      seed: isFar ? 'leg_f_lo3' : 'leg_n_lo3',
    });

    drawXieyiBrush(
      ctx,
      sampleQuad([leg.end.x - 5, leg.end.y], [leg.end.x + 4, leg.end.y + 3.5], [leg.end.x + 13, leg.end.y + 1.5], 6),
      {
        colorStart: tone,
        colorEnd: tone,
        width: isFar ? 3.8 : 4.6,
        alpha: legAlpha,
        dryness: 0.26,
        bristles: 4,
        profile: 'whip',
        seed: isFar ? 'foot_f3' : 'foot_n3',
      }
    );
  };

  // 2. Far Leg & Far Crank
  drawXieyiLeg(pelican.legFar, true);
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y], [bike.pedalFar.x, bike.pedalFar.y], {
    color: BADA.dan,
    width: 2.5,
    alpha: 0.72,
    dryness: 0.24,
    seed: 'crank_far3',
  });

  // 3. Far Wing behind body
  drawXieyiBrush(
    ctx,
    sampleQuad(
      [pelican.wingFar.root.x, pelican.wingFar.root.y],
      [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 6],
      [pelican.wingFar.end.x, pelican.wingFar.end.y],
      8
    ),
    {
      colorStart: BADA.dan,
      colorEnd: BADA.qing,
      width: 6.4,
      alpha: 0.62,
      dryness: 0.52,
      bristles: 5,
      profile: 'sweep',
      seed: 'wing_far_v3',
    }
  );

  // 4. Dry-Brush Ink-Circle Wheels
  drawXieyiWheel(bike.rearWheel, 'bada_rear');
  drawXieyiWheel(bike.frontWheel, 'bada_front');

  // 5. Sparse Broken-Ink Chainring & Chain
  const chainPts = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 1.9;
    chainPts.push([bike.bb.x + Math.cos(a) * 10.5, bike.bb.y + Math.sin(a) * 10.5]);
  }
  drawXieyiBrush(ctx, chainPts, {
    colorStart: BADA.dan,
    colorEnd: BADA.qing,
    width: 2.2,
    alpha: 0.68,
    dryness: 0.48,
    bristles: 3,
    profile: 'ring',
    seed: 'bada_chain3',
  });
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y - 9], [bike.rearWheel.x, bike.rearWheel.y - 3.5], {
    color: BADA.dan,
    width: 1.4,
    alpha: 0.56,
    dryness: 0.44,
    seed: 'chain_t3',
  });
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y + 9], [bike.rearWheel.x, bike.rearWheel.y + 3.5], {
    color: BADA.dan,
    width: 1.3,
    alpha: 0.5,
    dryness: 0.5,
    seed: 'chain_b3',
  });

  // 6. Bony Bamboo-Twig Bicycle Frame (`劲辣竹枝车架`)
  drawBambooTwig(ctx, [bike.rearWheel.x, bike.rearWheel.y], [bike.bb.x, bike.bb.y], {
    color: BADA.zhong,
    width: 3.4,
    alpha: 0.86,
    bow: 1.2,
    dryness: 0.24,
    seed: 'fr_cs3',
  });
  drawBambooTwig(ctx, [bike.rearWheel.x, bike.rearWheel.y], [bike.seatCluster.x, bike.seatCluster.y], {
    color: BADA.zhong,
    width: 3.2,
    alpha: 0.84,
    bow: -1.5,
    dryness: 0.26,
    seed: 'fr_ss3',
  });
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y], [bike.seatCluster.x, bike.seatCluster.y], {
    color: BADA.nong,
    width: 4.1,
    alpha: 0.92,
    node: true,
    dryness: 0.16,
    seed: 'fr_st3',
  });
  drawBambooTwig(ctx, [bike.seatCluster.x, bike.seatCluster.y], [bike.headTop.x, bike.headTop.y], {
    color: BADA.jiao,
    width: 4.4,
    alpha: 0.94,
    bow: -1.3,
    node: true,
    dryness: 0.2,
    seed: 'fr_tt3',
  });
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y], [bike.headBottom.x, bike.headBottom.y], {
    color: BADA.jiao,
    width: 4.6,
    alpha: 0.95,
    bow: 1.4,
    node: true,
    dryness: 0.18,
    seed: 'fr_dt3',
  });
  drawBambooTwig(ctx, [bike.headTop.x, bike.headTop.y], [bike.frontWheel.x, bike.frontWheel.y], {
    color: BADA.jiao,
    width: 4.0,
    alpha: 0.94,
    bow: 2.5,
    dryness: 0.2,
    seed: 'fr_fk3',
  });

  drawBambooTwig(ctx, [bike.seatCluster.x, bike.seatCluster.y], [bike.saddle.x + 2, bike.saddle.y], {
    color: BADA.nong,
    width: 3.0,
    alpha: 0.9,
    seed: 'fr_sp3',
  });
  drawMossDot(ctx, bike.saddle.x, bike.saddle.y, 14.5, 4.6, -0.07, BADA.jiao, 0.92, 'fr_sad3');

  drawBambooTwig(ctx, [bike.headTop.x, bike.headTop.y], [bike.stemTop.x, bike.stemTop.y], {
    color: BADA.jiao,
    width: 3.4,
    alpha: 0.92,
    seed: 'fr_stem3',
  });
  drawXieyiBrush(
    ctx,
    sampleQuad(
      [bike.stemTop.x + 3, bike.stemTop.y + 1],
      [bike.stemTop.x - 4, bike.stemTop.y - 5],
      [bike.handleGrip.x - 2, bike.handleGrip.y + 1],
      8
    ),
    {
      colorStart: BADA.jiao,
      colorEnd: BADA.nong,
      width: 4.0,
      alpha: 0.94,
      dryness: 0.16,
      bristles: 4,
      profile: 'blunt',
      seed: 'fr_bars3',
    }
  );
  drawMossDot(ctx, bike.bell.x + 1, bike.bell.y - 1.5, 3.6, 2.8, 0.1, BADA.jiao, 0.9, 'fr_bell3');

  // 7. Pelican Tail Feathers — 2 decisive stabbing dry-brush 焦墨 flicks
  drawXieyiBrush(
    ctx,
    sampleQuad(
      [pelican.tailBase.x + 6, pelican.tailBase.y - 4],
      [pelican.tailTip.x + 12, pelican.tailTip.y - 2],
      [pelican.tailTip.x - 9, pelican.tailTip.y - 3],
      9
    ),
    {
      colorStart: BADA.jiao,
      colorEnd: BADA.nong,
      width: 10.6,
      alpha: 0.95,
      dryness: 0.44,
      bristles: 6,
      profile: 'whip',
      seed: 'pel_tail_1v3',
    }
  );
  drawXieyiBrush(
    ctx,
    sampleQuad(
      [pelican.tailBase.x + 4, pelican.tailBase.y + 4],
      [pelican.tailTip.x + 14, pelican.tailTip.y + 7],
      [pelican.tailTip.x, pelican.tailTip.y + 13],
      8
    ),
    {
      colorStart: BADA.nong,
      colorEnd: BADA.zhong,
      width: 7.8,
      alpha: 0.88,
      dryness: 0.5,
      bristles: 5,
      profile: 'whip',
      seed: 'pel_tail_2v3',
    }
  );

  // 8. Pelican Torso — Pure Luminous Xuan-Paper Belly (`留白`) + ONE Glorious Wet-to-Dry Back Sweep!
  ctx.save();
  ctx.fillStyle = BADA.paper;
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

  ctx.save();
  ctx.clip();
  drawInkWash(ctx, pelican.hip.x + 2, pelican.hip.y + 5, 32, 13, {
    color: BADA.qing,
    alpha: 0.26,
    seed: 'pel_belly_w3',
    lobes: 14,
    edgeRing: false,
  });
  ctx.restore();

  // MASTERSTROKE 1 (Back/Mantle): ONE sweeping wet-to-dry flying-white brush sweep!
  const backSweepPts = sampleCubic(
    [pelican.chest.x + 9, pelican.chest.y - 12],
    [pelican.shoulder.x - 6, pelican.chest.y - 25],
    [pelican.tailBase.x + 14, pelican.tailBase.y - 16],
    [pelican.tailBase.x - 6, pelican.tailBase.y + 2],
    16
  );
  drawXieyiBrush(ctx, backSweepPts, {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 20.5,
    alpha: 0.9,
    dryness: 0.5,
    bristles: 8,
    profile: 'sweep',
    seed: 'pel_back_v3',
  });

  const bellyPts = sampleCubic(
    [pelican.chest.x + 15, pelican.chest.y - 4],
    [pelican.chest.x + 16, pelican.hip.y + 12],
    [pelican.hip.x - 8, pelican.hip.y + 12],
    [pelican.tailBase.x + 4, pelican.tailBase.y + 6],
    14
  );
  drawXieyiBrush(ctx, bellyPts, {
    colorStart: BADA.jiao,
    colorEnd: BADA.zhong,
    width: 3.8,
    alpha: 0.88,
    dryness: 0.46,
    bristles: 4,
    profile: 'sweep',
    seed: 'pel_belly_l3',
  });
  ctx.restore();

  // 9. Graceful S-Curved Neck — Pure Xuan-Paper Interior Framed by 2 Crisp Calligraphic Strokes
  //    Slightly tucked seamlessly up into head pivot so chin-lift rotation leaves zero hairline gap!
  const neckBack = sampleCubic(
    [pelican.neckBase.x - 7, pelican.neckBase.y + 4],
    [pelican.neckMid.x - 13, pelican.neckMid.y + 6],
    [pelican.head.x - 14, pelican.head.y + 11],
    [pelican.head.x - 9, pelican.head.y - 2],
    12
  );
  const neckFront = sampleCubic(
    [pelican.head.x + 9, pelican.head.y + 1],
    [pelican.head.x + 3, pelican.head.y + 17],
    [pelican.neckMid.x + 6, pelican.neckMid.y + 8],
    [pelican.neckBase.x + 9, pelican.neckBase.y + 5],
    12
  );

  ctx.save();
  ctx.fillStyle = BADA.paper;
  ctx.beginPath();
  ctx.moveTo(neckBack[0][0], neckBack[0][1]);
  for (const p of neckBack) ctx.lineTo(p[0], p[1]);
  for (const p of neckFront) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawXieyiBrush(ctx, neckBack, {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 4.8,
    alpha: 0.92,
    dryness: 0.34,
    bristles: 5,
    profile: 'sweep',
    seed: 'pel_nb3',
  });
  drawXieyiBrush(ctx, neckFront, {
    colorStart: BADA.nong,
    colorEnd: BADA.dan,
    width: 3.3,
    alpha: 0.86,
    dryness: 0.44,
    bristles: 4,
    profile: 'whip',
    seed: 'pel_nf3',
  });

  // 10. Pelican Head, Bill, Bouncing Gular Pouch & ICONIC BADA SHANREN WHITE EYE!
  //     During Bar 2 (localT = 2.0–4.0 s), lifts chin skyward (-0.175 rad) in utmost aloof disdain!
  const chinAngle = -0.175 * disdain;
  ctx.save();
  ctx.translate(pelican.head.x, pelican.head.y);
  ctx.rotate(chinAngle);
  ctx.translate(-pelican.head.x, -pelican.head.y);

  // 10a. Bouncing Gular Pouch — translucent pale-ink wet bloom + springy calligraphic stroke
  const pouchCurve = sampleCubic(
    [pelican.beakLowBase.x - 1, pelican.beakLowBase.y + 1],
    [pelican.pouchCtrl1.x, pelican.pouchCtrl1.y + 2],
    [pelican.pouchCtrl2.x, pelican.pouchCtrl2.y + 1],
    [pelican.beakLowTip.x, pelican.beakLowTip.y],
    16
  );

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 2, pelican.beakLowBase.y - 5);
  ctx.lineTo(pelican.beakLowTip.x, pelican.beakLowTip.y);
  for (let i = pouchCurve.length - 1; i >= 0; i--) ctx.lineTo(pouchCurve[i][0], pouchCurve[i][1]);
  ctx.closePath();
  ctx.fillStyle = BADA.paper;
  ctx.fill();

  ctx.save();
  ctx.clip();
  drawInkWash(
    ctx,
    (pelican.pouchCtrl1.x + pelican.pouchCtrl2.x) * 0.5,
    (pelican.pouchCtrl1.y + pelican.pouchCtrl2.y) * 0.46,
    35,
    13,
    {
      color: BADA.dan,
      alpha: 0.28,
      seed: 'pel_pouch_w3',
      lobes: 16,
      edgeRing: true,
    }
  );
  ctx.restore();
  ctx.restore();

  drawXieyiBrush(ctx, pouchCurve, {
    colorStart: BADA.nong,
    colorEnd: BADA.zhong,
    width: 4.1,
    alpha: 0.92,
    dryness: 0.4,
    bristles: 5,
    profile: 'sweep',
    seed: 'pel_pouch_l3',
  });

  // 10b. Long Hooked Upper Pelican Bill — razor-crisp calligraphic 焦墨 sweeps!
  const billTop = sampleQuad(
    [pelican.beakTopBase.x - 2, pelican.beakTopBase.y],
    [(pelican.beakTopBase.x + pelican.beakTip.x) * 0.52, pelican.beakTopBase.y - 2.5],
    [pelican.beakTip.x, pelican.beakTip.y],
    14
  );
  const billMouth = sampleQuad(
    [pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5],
    [(pelican.beakLowBase.x + pelican.beakTip.x) * 0.52, pelican.beakLowBase.y - 3.5],
    [pelican.beakTip.x - 3, pelican.beakTip.y + 3.5],
    12
  );

  ctx.save();
  ctx.fillStyle = BADA.paperBright;
  ctx.beginPath();
  ctx.moveTo(billTop[0][0], billTop[0][1]);
  for (const p of billTop) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
  for (let i = billMouth.length - 1; i >= 0; i--) ctx.lineTo(billMouth[i][0], billMouth[i][1]);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawXieyiBrush(ctx, [...billTop, [pelican.beakHook.x, pelican.beakHook.y]], {
    colorStart: BADA.jiao,
    colorEnd: BADA.jiao,
    width: 4.0,
    alpha: 0.96,
    dryness: 0.2,
    bristles: 4,
    profile: 'blunt',
    seed: 'pel_bt3',
  });
  drawXieyiBrush(ctx, billMouth, {
    colorStart: BADA.nong,
    colorEnd: BADA.jiao,
    width: 2.7,
    alpha: 0.9,
    dryness: 0.24,
    bristles: 3,
    profile: 'whip',
    seed: 'pel_bm3',
  });

  // 10c. Pelican Head with Bold Bada Shanren Wet-Ink Crown Cap arching cleanly ABOVE the glaring white eye!
  ctx.save();
  ctx.fillStyle = BADA.paper;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 17.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Rich wet 浓墨 cap hugging top & rear skull cleanly above the brow so the square white eye pops crisply!
  const crownCapPts = sampleCubic(
    [pelican.head.x - 14, pelican.head.y + 4],
    [pelican.head.x - 16, pelican.head.y - 16],
    [pelican.head.x + 6, pelican.head.y - 19],
    [pelican.beakTopBase.x + 1, pelican.beakTopBase.y - 1],
    14
  );
  drawXieyiBrush(ctx, crownCapPts, {
    colorStart: BADA.jiao,
    colorEnd: BADA.nong,
    width: 9.8,
    alpha: 0.94,
    dryness: 0.24,
    bristles: 6,
    profile: 'sweep',
    seed: 'pel_crown_v3',
  });

  // 3 cheeky, sharp eccentric Bada crest wisps flicking off the back of the skull
  const crest0 = pelican.crest[0];
  const crestStrokes = [
    sampleQuad([crest0.x + 2, crest0.y - 1], [crest0.x - 10, crest0.y - 9], [crest0.x - 22, crest0.y - 5], 7),
    sampleQuad([crest0.x, crest0.y + 3], [crest0.x - 11, crest0.y + 2], [crest0.x - 18, crest0.y + 7], 6),
    sampleQuad([crest0.x + 1, crest0.y - 4], [crest0.x - 7, crest0.y - 13], [crest0.x - 15, crest0.y - 12], 6),
  ];
  crestStrokes.forEach((cPts, idx) => {
    drawXieyiBrush(ctx, cPts, {
      colorStart: BADA.jiao,
      colorEnd: BADA.nong,
      width: 3.3 - idx * 0.5,
      alpha: 0.94,
      dryness: 0.32,
      bristles: 3,
      profile: 'whip',
      seed: `pel_cr3_${idx}`,
    });
  });

  // 10d. THE ICONIC OVERSIZED BADA SHANREN SQUARE-ALMOND WHITE EYE (`翻白眼`)!!
  // Positioned cleanly in open cheek space below the dark crown cap & behind the bill base so every
  // square corner, gleaming white sclera, and top-pinned jet-black pupil reads unmistakably!
  drawBadaWhiteEye(ctx, pelican.eye.x - 1.8, pelican.eye.y + 0.5, {
    rx: 9.4,
    ry: 6.7,
    facing: 1,
    disdain,
    strokeWidth: 2.25,
  });

  ctx.restore(); // End head chin-lift group

  // 11. MASTERSTROKE 2 (Near Wing): ONE Bold Sweeping Wet-to-Dry Flying-White Wing Sweep + 3 焦墨 Primary Flicks!
  const wingSweep = sampleCubic(
    [pelican.wingNear.root.x - 20, pelican.wingNear.root.y + 6],
    [pelican.wingNear.mid.x - 12, pelican.wingNear.mid.y + 10],
    [pelican.wingNear.mid.x + 10, pelican.wingNear.mid.y + 4],
    [pelican.wingNear.end.x + 4, pelican.wingNear.end.y - 1],
    14
  );
  drawXieyiBrush(
    ctx,
    sampleQuad(
      [pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 1],
      [pelican.wingNear.root.x + 6, pelican.wingNear.root.y - 9],
      [pelican.wingNear.end.x + 2, pelican.wingNear.end.y - 4],
      10
    ),
    {
      colorStart: BADA.nong,
      colorEnd: BADA.dan,
      width: 4.0,
      alpha: 0.86,
      dryness: 0.42,
      bristles: 4,
      profile: 'whip',
      seed: 'pel_we3',
    }
  );
  drawXieyiBrush(ctx, wingSweep, {
    colorStart: BADA.jiao,
    colorEnd: BADA.zhong,
    width: 19.2,
    alpha: 0.93,
    dryness: 0.5,
    bristles: 8,
    profile: 'sweep',
    seed: 'pel_wm3',
  });
  for (let f = 0; f < 3; f++) {
    const fx = pelican.wingNear.root.x - 12 + f * 6;
    const fy = pelican.wingNear.root.y + 7 + f * 2.5;
    drawXieyiBrush(
      ctx,
      sampleQuad([fx + 10, fy - 3], [fx - 4, fy + 4], [fx - 19 - f * 2, fy + 6 + f * 2], 7),
      {
        colorStart: BADA.jiao,
        colorEnd: BADA.nong,
        width: 5.0 - f * 0.7,
        alpha: 0.94,
        dryness: 0.34,
        bristles: 4,
        profile: 'whip',
        seed: `pel_pr3_${f}`,
      }
    );
  }

  // 12. Near Leg, Near Crank & Crisp Ink Pedal on Top
  drawXieyiLeg(pelican.legNear, false);
  drawBambooTwig(ctx, [bike.bb.x, bike.bb.y], [bike.pedalNear.x, bike.pedalNear.y], {
    color: BADA.jiao,
    width: 3.4,
    alpha: 0.94,
    dryness: 0.14,
    seed: 'crank_near3',
  });
  drawMossDot(ctx, bike.pedalNear.x, bike.pedalNear.y, 7.2, 2.5, 0, BADA.jiao, 0.95, 'pedal_near3');

  ctx.restore();
}

/**
 * Understated narrow Xuan-paper ink-line Era Title Card (top-left).
 * Harmonizes quietly with the expansive negative space while staying razor-clear at 1080p/4K.
 */
function drawBadaTitleCard(ctx, meta, localT) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const cnFont = '700 31px "Songti SC", "STSong", serif';
  const enFont = 'italic 500 17px "Georgia", serif';
  const eraFont = '600 15px "Menlo", "PingFang SC", sans-serif';

  ctx.save();
  ctx.globalAlpha = fadeIn;

  ctx.font = cnFont;
  const cnW = ctx.measureText(meta.cn).width;
  ctx.font = enFont;
  const enW = ctx.measureText(meta.en).width;
  ctx.font = eraFont;
  const eraW = ctx.measureText(meta.era).width;

  const padX = 20;
  const padY = 11;
  const cardW = Math.max(cnW + 54, enW + 50, eraW + 50) + padX * 2;
  const cardH = 94;
  const slideX = (1 - fadeIn) * -12;

  ctx.translate(38 + slideX, 34);

  ctx.fillStyle = 'rgba(246, 240, 226, 0.88)';
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 3);
  ctx.fill();

  ctx.strokeStyle = 'rgba(38, 36, 33, 0.42)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = BADA.cinnabar;
  ctx.fillRect(0, 0, 4.5, cardH);

  ctx.strokeStyle = 'rgba(119, 114, 104, 0.26)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(padX + 34, padY + 36);
  ctx.lineTo(cardW - padX, padY + 36);
  ctx.stroke();

  ctx.font = '700 15px "Menlo", monospace';
  ctx.fillStyle = BADA.cinnabar;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(meta.index).padStart(2, '0'), padX - 1, padY + 8);

  ctx.font = cnFont;
  ctx.fillStyle = BADA.jiao;
  ctx.fillText(meta.cn, padX + 33, padY - 1);

  ctx.font = enFont;
  ctx.fillStyle = '#3f3b34';
  ctx.fillText(meta.en, padX + 33, padY + 41);

  ctx.font = eraFont;
  ctx.fillStyle = '#5a544a';
  ctx.fillText(meta.era, padX + 33, padY + 63);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked Luminous Raw Xuan Paper + Continuous Draped Splashed-Ink Lotus + Cantilevered Cliff-Rock + Flying-White Road + Colophon & Seal
    const bg = bakeLayer('s09_bada_xieyi_bg_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      buildStaticBackground(bctx, w, h, renderScale);
    });
    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Bar-2 Synchronized Aloof Disdain Envelope (localT = 2.0 – 4.0 s):
    const disdain = smoothstep(1.82, 2.28, localT) * (1 - smoothstep(3.74, 4.3, localT));

    // 3. Minimalist 3-Stroke Bada Shanren Little Bird standing on one stick leg atop the cantilevered cliff ledge!
    drawBadaLittleBird(ctx, 848, 594, disdain, beat);

    // 4. Hero Bada Shanren Xieyi Pelican & Bamboo-Twig Bicycle
    const pose = computePelicanPose(globalT, {
      scale: 1.28,
      eyeMode: 'badaWhiteEye',
      headNod: -0.95 * disdain,
    });
    drawBadaXieyiPelican(ctx, pose, pelicanLocalX, ROAD_Y, disdain);

    // 5. Understated Narrow Xuan-Paper Era Title Card (top-left)
    drawBadaTitleCard(ctx, META, localT);
  },
};
