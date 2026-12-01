/**
 * Scene 13: 蒙克《呐喊》 · The Scream (1893, Edvard Munch, public domain)
 * Time span: 77.0 – 83.0 s (3 bars @ 120 BPM)
 *
 * Authentic 1893 Expressionist tempera & dry-pastel-on-cardboard aesthetic:
 * - Raw Oslo cardboard tooth + undulating blood-red, fiery burnt-orange, sulfur-yellow,
 *   and twilight-violet wavy sky bands that writhe and ripple outward with Bar-2 shockwaves.
 * - Swirling deep-indigo & Prussian-blue Oslo fjord waters with fiery sky reflections,
 *   curving dark shoreline hills, distant town spire, and two tiny dark Nordic sailboats.
 * - Dramatic Expressionist diagonal timber boardwalk bridge spanning ROAD_Y = 790 (seamlessly
 *   aligned to y = 790 at x = 0 and x = 1000) with heavy burnt-umber railings and two distant
 *   top-hatted silhouette strollers on the far left.
 * - Core Gag: Standing at the bridge railing (x ≈ 638) is the pale Expressionist bystander in a
 *   dark coat — completely calm and casually leaning an elbow on the railing admiring the fjord
 *   in Bar 1, then leaping in sheer terror, body warping into Munch's sinuous S-curve, clapping
 *   elongated pale hands to hollow skull-cheeks, and erupting into the iconic gaping O-mouth
 *   Scream pose as the utterly deadpan, unbothered Expressionist pelican cycles smoothly past!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeOutBack,
  easeOutCubic,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[12];

const PALETTE = {
  cardboard: '#a68259',
  cardboardLight: '#c4a073',
  cardboardDark: '#6b4c30',
  bloodRed: '#c83b24',
  crimsonDeep: '#951d16',
  burntOrange: '#e36d2d',
  tangerine: '#ec8c38',
  sulfurYellow: '#f2be49',
  sulfurBright: '#f9e18b',
  paleOchre: '#e8cfa0',
  fjordDeep: '#111c33',
  fjordIndigo: '#1d2d4a',
  fjordPrussian: '#294973',
  fjordTeal: '#3a688a',
  twilightViolet: '#34233b',
  hillDark: '#21192b',
  hillUmber: '#4d3123',
  hillOchre: '#875734',
  bridgeDark: '#361d14',
  bridgeUmber: '#4c2b1c',
  bridgeSienna: '#7f4024',
  bridgeOchre: '#ba6d34',
  bridgeHighlight: '#e09648',
  paleFace: '#e5dbc5',
  paleGreenish: '#d7d6bd',
  paleShadow: '#8c8b75',
  coatBlack: '#141928',
  coatIndigo: '#232e4a',
  inkIndigo: '#141c31',
};

// Bridge railing geometry: dramatic Munch diagonal sweep across [0..1000]
// while the boardwalk riding lane remains aligned to ROAD_Y = 790 at both ends!
const RAIL_LEFT_TOP_Y = 486;
const RAIL_RIGHT_TOP_Y = 668;
const DECK_LEFT_EDGE_Y = 604;
const DECK_RIGHT_EDGE_Y = 760;

function railTopY(x) {
  return lerp(RAIL_LEFT_TOP_Y, RAIL_RIGHT_TOP_Y, x / PANEL_SIZE);
}

function deckBackY(x) {
  return lerp(DECK_LEFT_EDGE_Y, DECK_RIGHT_EDGE_Y, x / PANEL_SIZE);
}

// ---------------------------------------------------------------------------
// Expressionist dry-pastel & cardboard brushstroke primitives (100% pure)
// ---------------------------------------------------------------------------

/**
 * Draw a raw, slightly vibrating dry-pastel / tempera polyline stroke
 * with broken chalk grain passes so no curve ever looks flat or sterile.
 */
function pastelStroke(
  ctx,
  pts,
  {
    color = PALETTE.inkIndigo,
    width = 4.5,
    alpha = 0.9,
    jitter = 1.0,
    passes = 2,
    seed = 1,
    closed = false,
  } = {}
) {
  if (!pts || pts.length < 2) return;
  const rng = createRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;

  for (let p = 0; p < passes; p++) {
    const j = p === 0 ? jitter * 0.45 : jitter * (0.95 + p * 0.45);
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i][0] + rng.range(-j, j);
      const py = pts[i][1] + rng.range(-j, j);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (closed) ctx.closePath();
    ctx.lineWidth = p === 0 ? width : Math.max(0.8, width * (0.58 - p * 0.14));
    ctx.globalAlpha = p === 0 ? alpha : alpha * (0.44 / p);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Generate a hand-quivering Expressionist polyline between two points.
 */
function wavySegmentPts(x0, y0, x1, y1, steps = 8, amp = 1.6, seed = 7, wavePhase = 0) {
  const rng = createRng(seed);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const taper = Math.sin(u * Math.PI);
    const offset =
      (Math.sin(u * Math.PI * 2.5 + wavePhase) * 0.65 + rng.range(-0.6, 0.6)) * amp * (0.3 + 0.7 * taper);
    pts.push([lerp(x0, x1, u) + nx * offset, lerp(y0, y1, u) + ny * offset]);
  }
  return pts;
}

/**
 * Draw a filled organic shape textured inside with clipped dry-pastel directional
 * chalk hatching strokes + vibrating dark-indigo Expressionist outline.
 */
function pastelShape(
  ctx,
  tracePath,
  {
    fill = PALETTE.paleGreenish,
    hatchColor = null,
    highlightColor = null,
    outline = PALETTE.inkIndigo,
    outlineWidth = 2.8,
    alpha = 0.96,
    hatchAngle = -0.35,
    hatchCount = 14,
    bounds = [-110, -210, 140, 220],
    seed = 19,
  } = {}
) {
  const rng = createRng(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  tracePath(ctx);
  ctx.fillStyle = fill;
  ctx.fill();

  // Internal dry-pastel hatching & fiery rim streaks clipped to shape
  if (hatchColor || highlightColor) {
    ctx.save();
    ctx.clip();
    const [bx, by, bw, bh] = bounds;
    const cosA = Math.cos(hatchAngle);
    const sinA = Math.sin(hatchAngle);
    ctx.lineCap = 'round';

    if (hatchColor) {
      ctx.strokeStyle = hatchColor;
      for (let i = 0; i < hatchCount; i++) {
        const sx = bx + rng.range(0, bw);
        const sy = by + rng.range(0, bh);
        const slen = rng.range(14, 42);
        ctx.globalAlpha = alpha * rng.range(0.20, 0.46);
        ctx.lineWidth = rng.range(1.6, 4.4);
        ctx.beginPath();
        ctx.moveTo(sx - cosA * slen * 0.5, sy - sinA * slen * 0.5);
        ctx.quadraticCurveTo(
          sx + rng.range(-4, 4),
          sy + rng.range(-4, 4),
          sx + cosA * slen * 0.5,
          sy + sinA * slen * 0.5
        );
        ctx.stroke();
      }
    }

    if (highlightColor) {
      ctx.strokeStyle = highlightColor;
      for (let i = 0; i < Math.max(5, Math.floor(hatchCount * 0.58)); i++) {
        const sx = bx + rng.range(0, bw);
        const sy = by + rng.range(0, bh * 0.54);
        const slen = rng.range(12, 34);
        ctx.globalAlpha = alpha * rng.range(0.26, 0.56);
        ctx.lineWidth = rng.range(1.6, 4.0);
        ctx.beginPath();
        ctx.moveTo(sx - cosA * slen * 0.5, sy - sinA * slen * 0.5);
        ctx.lineTo(sx + cosA * slen * 0.5, sy + sinA * slen * 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Raw double-pass vibrating Expressionist contour outline
  if (outline && outlineWidth > 0) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.lineWidth = outlineWidth;
    ctx.globalAlpha = alpha * 0.95;
    tracePath(ctx);
    ctx.stroke();

    ctx.save();
    ctx.translate(rng.range(-1.15, 1.15), rng.range(-1.15, 1.15));
    ctx.lineWidth = outlineWidth * 0.52;
    ctx.globalAlpha = alpha * 0.46;
    tracePath(ctx);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Baked Static Layers (cardboard support, Oslo fjord & hills, diagonal bridge,
// and unifying cardboard-tooth overlay — rendered once per renderScale!)
// ---------------------------------------------------------------------------

function getCardboardBase(renderScale) {
  return bakeLayer('s13_munch_cardboard_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('munch_1893_cardboard');

    // Warm unprimed Oslo cardboard ground (raw ochre-tan)
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0, '#b8764a');
    baseGrad.addColorStop(0.38, '#b58d60');
    baseGrad.addColorStop(0.7, '#7e634b');
    baseGrad.addColorStop(1, '#583b29');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Organic aged cardboard blotches
    for (let i = 0; i < 42; i++) {
      const cx = rng.range(0, w);
      const cy = rng.range(0, h);
      const rad = rng.range(70, 240);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      const warm = rng.chance(0.5);
      grad.addColorStop(0, warm ? 'rgba(218, 178, 124, 0.20)' : 'rgba(62, 36, 20, 0.16)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Pressed cardboard fibers & tooth grain
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 1050; i++) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const len = rng.range(8, 34);
      const ang = rng.range(-0.18, 0.18) + (rng.chance(0.18) ? Math.PI * 0.5 : 0);
      ctx.strokeStyle = rng.chance(0.55) ? 'rgba(64, 38, 19, 0.15)' : 'rgba(244, 218, 178, 0.16)';
      ctx.lineWidth = rng.range(0.7, 2.0);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function getFjordHillsLayer(renderScale) {
  return bakeLayer('s13_munch_fjord_hills_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('munch_1893_fjord_v3');

    // Helper: trace the exact Oslo Fjord water basin polygon so swirling water strokes
    // stay 100% cleanly clipped inside the bay (zero abrupt hanging hooks!).
    const traceFjordWater = (c) => {
      c.beginPath();
      c.moveTo(0, 368);
      c.bezierCurveTo(220, 348, 460, 358, 720, 340);
      c.lineTo(w, 332);
      c.lineTo(w, 772);
      c.lineTo(0, 772);
      c.closePath();
    };

    // 1. Deep swirling Oslo fjord basin fill
    const fjordBase = ctx.createLinearGradient(0, 348, 0, 755);
    fjordBase.addColorStop(0, '#2a3d66');
    fjordBase.addColorStop(0.28, PALETTE.fjordIndigo);
    fjordBase.addColorStop(0.65, '#172848');
    fjordBase.addColorStop(1, PALETTE.fjordDeep);
    ctx.fillStyle = fjordBase;
    traceFjordWater(ctx);
    ctx.fill();

    // 2. Lush unbroken swirling Expressionist fjord currents clipped strictly to the bay!
    ctx.save();
    traceFjordWater(ctx);
    ctx.clip();

    // Sweeping concentric teardrop vortex currents echoing Munch's swirling Oslo bay
    const vortexPaths = [
      { yBase: 386, amp: 16, col: PALETTE.fjordTeal, w: 15, alpha: 0.66 },
      { yBase: 404, amp: 20, col: PALETTE.fjordDeep, w: 16, alpha: 0.78 },
      { yBase: 422, amp: 18, col: PALETTE.fjordPrussian, w: 14, alpha: 0.74 },
      { yBase: 438, amp: 22, col: '#d4873b', w: 7.5, alpha: 0.36 },
      { yBase: 454, amp: 24, col: PALETTE.fjordIndigo, w: 18, alpha: 0.82 },
      { yBase: 472, amp: 20, col: PALETTE.fjordTeal, w: 12, alpha: 0.58 },
      { yBase: 490, amp: 26, col: PALETTE.fjordDeep, w: 19, alpha: 0.85 },
      { yBase: 510, amp: 22, col: '#c7592c', w: 7.0, alpha: 0.34 },
      { yBase: 528, amp: 24, col: PALETTE.fjordPrussian, w: 16, alpha: 0.72 },
      { yBase: 548, amp: 26, col: PALETTE.fjordDeep, w: 20, alpha: 0.84 },
      { yBase: 572, amp: 22, col: '#3a5d82', w: 12, alpha: 0.55 },
      { yBase: 596, amp: 24, col: '#131f38', w: 22, alpha: 0.86 },
      { yBase: 622, amp: 20, col: '#2a4168', w: 14, alpha: 0.62 },
      { yBase: 650, amp: 18, col: '#111a30', w: 24, alpha: 0.88 },
    ];

    for (let i = 0; i < vortexPaths.length; i++) {
      const vp = vortexPaths[i];
      const pts = [];
      for (let x = -20; x <= 820; x += 34) {
        // Curling bay flow: sweeps down around the central-left basin and arcs around the right peninsula!
        const bayDip = Math.sin((x / 680) * Math.PI) * 32;
        const swirl = Math.sin(x * 0.014 + i * 0.85) * vp.amp + Math.cos(x * 0.026 - i * 0.5) * (vp.amp * 0.32);
        pts.push([x, vp.yBase + bayDip + swirl]);
      }
      pastelStroke(ctx, pts, {
        color: vp.col,
        width: vp.w,
        alpha: vp.alpha,
        jitter: 1.9,
        passes: 2,
        seed: 1510 + i * 17,
      });
    }

    // Asymmetric sweeping fjord channel eddies following the curving shoreline bay
    // (organic S-curved currents rather than concentric bullseye ovals!)
    for (let eddy = 0; eddy < 7; eddy++) {
      const cx = 255 + eddy * 28;
      const cy = 468 + eddy * 13;
      const rx = 110 + eddy * 24;
      const ry = 20 + eddy * 5.5;
      const startA = -0.35 + eddy * 0.42;
      const spanA = 2.6 + (eddy % 3) * 0.55;
      const pts = [];
      for (let s = 0; s <= 18; s++) {
        const a = startA + (s / 18) * spanA;
        const wob = Math.sin(a * 2.5 + eddy * 1.3) * 9;
        pts.push([cx + Math.cos(a) * (rx + wob), cy + Math.sin(a) * (ry + wob * 0.28)]);
      }
      const isWarm = eddy % 3 === 1;
      pastelStroke(ctx, pts, {
        color: isWarm ? '#df9945' : eddy % 2 === 0 ? PALETTE.fjordTeal : PALETTE.fjordDeep,
        width: isWarm ? 4.4 : 9.0,
        alpha: isWarm ? 0.30 : 0.42,
        jitter: 1.7,
        passes: 2,
        seed: 1640 + eddy * 17,
      });
    }

    // Real p5.brush Expressionist oil_impasto texture swirled across the fjord water!
    if (isBrushReady()) {
      const fjordBrush = bakeBrush(
        's13_munch_fjord_p5brush_v3',
        18933,
        renderScale,
        (brush) => {
          brush.noFill();
          brush.set('oil_impasto', '#142342', 1.45);
          for (let k = 0; k < 8; k++) {
            const yBase = 398 + k * 32;
            brush.spline([
              [10, yBase + 14, 0.95],
              [180, yBase - 16, 1.2],
              [370, yBase + 22, 1.05],
              [590, yBase - 10, 0.9],
              [760, yBase + 14, 0.85],
            ]);
          }
          brush.set('charcoal', '#1d1429', 1.25);
          brush.spline([
            [990, 355, 1.0],
            [790, 385, 1.2],
            [560, 412, 0.95],
            [475, 428, 0.8],
          ]);
        },
        { clearColor: '#8d8b8c' }
      );
      if (fjordBrush) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.40;
        ctx.drawImage(fjordBrush, 0, 0, w, h);
        ctx.restore();
      }
    }
    ctx.restore(); // end fjord water clip

    // 3. Curved Left Oslo Shoreline Promontory & Distant Town Church Spire (drawn cleanly over water edge!)
    ctx.save();
    ctx.fillStyle = PALETTE.twilightViolet;
    ctx.beginPath();
    ctx.moveTo(0, 342);
    ctx.bezierCurveTo(118, 326, 240, 344, 348, 372);
    ctx.bezierCurveTo(280, 390, 175, 404, 114, 422);
    ctx.bezierCurveTo(60, 438, 22, 466, 0, 482);
    ctx.closePath();
    ctx.fill();

    // Warm sunset dry-pastel ridge highlights & dark spruce contour on left shore
    pastelStroke(
      ctx,
      [
        [0, 342],
        [95, 333],
        [195, 342],
        [285, 358],
        [348, 372],
      ],
      { color: '#a84e30', width: 5.5, alpha: 0.65, jitter: 1.3, seed: 1201 }
    );
    pastelStroke(
      ctx,
      [
        [0, 476],
        [68, 434],
        [152, 406],
        [255, 386],
        [342, 374],
      ],
      { color: '#141326', width: 6.5, alpha: 0.82, jitter: 1.4, seed: 1202 }
    );

    // Subtle distant Oslo skyline rooftops & iconic church steeple on far-left headland
    ctx.fillStyle = '#1b1629';
    ctx.beginPath();
    ctx.moveTo(76, 366);
    ctx.lineTo(76, 350);
    ctx.lineTo(94, 349);
    ctx.lineTo(94, 356);
    ctx.lineTo(106, 356);
    ctx.lineTo(112, 317); // Slender Oslo church spire
    ctx.lineTo(118, 356);
    ctx.lineTo(138, 352);
    ctx.lineTo(150, 360);
    ctx.lineTo(166, 356);
    ctx.lineTo(174, 370);
    ctx.closePath();
    ctx.fill();

    // 4. Sweeping Right-Side Ekeberg Headland & Curling Peninsula (drawn cleanly over water!)
    const traceRightHill = (c) => {
      c.beginPath();
      c.moveTo(w, 322);
      c.bezierCurveTo(855, 324, 705, 348, 560, 378);
      c.bezierCurveTo(504, 390, 444, 404, 440, 422);
      c.bezierCurveTo(436, 442, 522, 456, 608, 476);
      c.bezierCurveTo(695, 496, 756, 526, 742, 564);
      c.bezierCurveTo(730, 596, 855, 634, w, 668);
      c.closePath();
    };

    const hillGrad = ctx.createLinearGradient(500, 325, 980, 650);
    hillGrad.addColorStop(0, '#3a2736');
    hillGrad.addColorStop(0.35, '#2b2034');
    hillGrad.addColorStop(0.7, '#221a2d');
    hillGrad.addColorStop(1, '#191426');
    ctx.fillStyle = hillGrad;
    traceRightHill(ctx);
    ctx.fill();

    // Clip expressive painterly hillside slopes cleanly inside the headland!
    ctx.save();
    traceRightHill(ctx);
    ctx.clip();

    const hillBands = [
      { pts: [[1000, 336], [855, 346], [705, 368], [568, 392], [456, 418]], color: '#a86436', width: 14, alpha: 0.58 },
      { pts: [[1000, 364], [850, 378], [695, 398], [545, 420], [454, 434]], color: '#5c3626', width: 18, alpha: 0.72 },
      { pts: [[1000, 402], [860, 416], [715, 436], [565, 454]], color: '#392842', width: 20, alpha: 0.80 },
      { pts: [[1000, 446], [875, 460], [745, 480], [630, 494]], color: '#7a4b2d', width: 13, alpha: 0.48 },
      { pts: [[1000, 492], [875, 506], [765, 530], [735, 564], [835, 608], [1000, 648]], color: '#242945', width: 20, alpha: 0.78 },
      { pts: [[1000, 542], [885, 558], [795, 582], [885, 628], [1000, 668]], color: '#6b4027', width: 14, alpha: 0.54 },
    ];
    for (let i = 0; i < hillBands.length; i++) {
      const hb = hillBands[i];
      pastelStroke(ctx, hb.pts, {
        color: hb.color,
        width: hb.width,
        alpha: hb.alpha,
        jitter: 2.2,
        passes: 3,
        seed: 1310 + i * 19,
      });
    }

    // Subtle organic hillside dry-pastel dashes (spruce & rocky outcrops)
    for (let d = 0; d < 65; d++) {
      const dx = rng.range(460, 995);
      const dy = rng.range(335, 645);
      pastelStroke(
        ctx,
        [
          [dx - 18, dy + 4],
          [dx + 18, dy - 3],
        ],
        {
          color: rng.chance(0.5) ? '#995c34' : '#181428',
          width: rng.range(2.2, 5.0),
          alpha: rng.range(0.18, 0.38),
          jitter: 1.0,
          passes: 1,
          seed: 1400 + d,
        }
      );
    }
    ctx.restore(); // end hill clip

    // Dark Expressionist shoreline contour separating curling headland from swirling fjord bay
    pastelStroke(
      ctx,
      [
        [1000, 324],
        [820, 336],
        [635, 364],
        [490, 396],
        [442, 422],
        [520, 456],
        [648, 486],
        [742, 536],
        [742, 568],
        [865, 622],
        [1000, 666],
      ],
      { color: '#121324', width: 5.2, alpha: 0.88, jitter: 1.5, passes: 2, seed: 1490 }
    );
    ctx.restore();
  });
}

function getBridgeLayer(renderScale) {
  return bakeLayer('s13_munch_bridge_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('munch_1893_bridge_v3');

    // 1. Dark underside / drop shadow where boardwalk overhangs the Oslo fjord
    ctx.save();
    ctx.fillStyle = '#120d16';
    ctx.beginPath();
    ctx.moveTo(0, DECK_LEFT_EDGE_Y - 2);
    ctx.lineTo(w, DECK_RIGHT_EDGE_Y - 2);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 2. Main Expressionist wooden boardwalk surface (warm burnt-umber, sienna, ochre)
    const deckGrad = ctx.createLinearGradient(0, DECK_LEFT_EDGE_Y, 0, h);
    deckGrad.addColorStop(0, '#5a311e');
    deckGrad.addColorStop(0.28, '#794124');
    deckGrad.addColorStop(0.55, '#66351e');
    deckGrad.addColorStop(0.82, '#472416');
    deckGrad.addColorStop(1, '#2a1510');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(0, DECK_LEFT_EDGE_Y);
    ctx.lineTo(w, DECK_RIGHT_EDGE_Y);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Clip to bridge deck for rich perspective floorboards & pastel wood grain
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, DECK_LEFT_EDGE_Y);
    ctx.lineTo(w, DECK_RIGHT_EDGE_Y);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.clip();

    const plankColors = [
      '#944e2a',
      '#61331d',
      '#b36632',
      '#4d2819',
      '#cc7b3a',
      '#3c1f15',
      '#824525',
    ];
    for (let i = 0; i < 16; i++) {
      const t0 = i / 15;
      const t1 = (i + 1) / 15;
      const ly0 = lerp(DECK_LEFT_EDGE_Y, h + 30, Math.pow(t0, 0.92));
      const ry0 = lerp(DECK_RIGHT_EDGE_Y, h + 150, Math.pow(t0, 0.86));
      const ly1 = lerp(DECK_LEFT_EDGE_Y, h + 30, Math.pow(t1, 0.92));
      const ry1 = lerp(DECK_RIGHT_EDGE_Y, h + 150, Math.pow(t1, 0.86));

      ctx.fillStyle = plankColors[i % plankColors.length];
      ctx.globalAlpha = rng.range(0.34, 0.64);
      ctx.beginPath();
      ctx.moveTo(0, ly0);
      ctx.lineTo(w, ry0);
      ctx.lineTo(w, ry1);
      ctx.lineTo(0, ly1);
      ctx.closePath();
      ctx.fill();

      // Heavy hand-drawn indigo-umber plank seam stroke
      const seamPts = wavySegmentPts(0, ly0, w, ry0, 14, 1.8, 2100 + i * 7, i);
      pastelStroke(ctx, seamPts, {
        color: i % 3 === 0 ? '#1b1318' : PALETTE.bridgeDark,
        width: rng.range(2.6, 4.4),
        alpha: 0.80,
        jitter: 0.9,
        passes: 2,
        seed: 2200 + i * 11,
      });

      // Dry-pastel warm sunset ochre/orange reflection streaks rubbed along timber planks!
      if (i % 2 === 0) {
        const midLy = (ly0 + ly1) * 0.5;
        const midRy = (ry0 + ry1) * 0.5;
        const streakPts = wavySegmentPts(
          rng.range(10, 180),
          lerp(midLy, midRy, 0.08),
          rng.range(680, 995),
          lerp(midLy, midRy, 0.88),
          10,
          1.4,
          2300 + i
        );
        pastelStroke(ctx, streakPts, {
          color: i % 4 === 0 ? PALETTE.bridgeHighlight : PALETTE.burntOrange,
          width: rng.range(4.0, 8.2),
          alpha: rng.range(0.20, 0.38),
          jitter: 1.5,
          passes: 2,
          seed: 2400 + i,
        });
      }
    }

    // Subtle cross-grain plank joints
    for (let j = 0; j < 26; j++) {
      const jx = rng.range(40, 960);
      const jy = rng.range(deckBackY(jx) + 12, h - 14);
      pastelStroke(
        ctx,
        [
          [jx, jy],
          [jx - 8, jy + rng.range(18, 34)],
        ],
        { color: '#241410', width: 2.0, alpha: 0.45, jitter: 0.6, passes: 1, seed: 2500 + j }
      );
    }

    // Continuous smooth worn boardwalk cycling track aligned strictly to ROAD_Y = 790
    // so both x = 0 and x = 1000 seamlessly join neighboring panels!
    const trackGrad = ctx.createLinearGradient(0, ROAD_Y - 22, 0, ROAD_Y + 34);
    trackGrad.addColorStop(0, 'rgba(232, 168, 94, 0)');
    trackGrad.addColorStop(0.45, 'rgba(226, 152, 78, 0.26)');
    trackGrad.addColorStop(0.65, 'rgba(34, 18, 16, 0.34)');
    trackGrad.addColorStop(1, 'rgba(34, 18, 16, 0)');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(0, ROAD_Y - 22, w, 56);

    pastelStroke(
      ctx,
      wavySegmentPts(0, ROAD_Y + 2, w, ROAD_Y + 2, 18, 1.0, 2601),
      { color: '#241516', width: 4.2, alpha: 0.72, jitter: 0.8, passes: 2, seed: 2602 }
    );
    pastelStroke(
      ctx,
      wavySegmentPts(0, ROAD_Y - 4, w, ROAD_Y - 4, 16, 1.2, 2603),
      { color: PALETTE.paleOchre, width: 2.2, alpha: 0.36, jitter: 0.9, passes: 1, seed: 2604 }
    );

    // Subtle deep twilight-indigo shadow along very bottom foreground edge
    const bottomShadow = ctx.createLinearGradient(0, 880, 0, h);
    bottomShadow.addColorStop(0, 'rgba(18, 13, 24, 0)');
    bottomShadow.addColorStop(1, 'rgba(14, 11, 22, 0.68)');
    ctx.fillStyle = bottomShadow;
    ctx.fillRect(0, 880, w, h - 880);

    // p5.brush dry charcoal grain layered cleanly into bridge timber
    if (isBrushReady()) {
      const bridgeBrush = bakeBrush(
        's13_munch_bridge_p5brush_v3',
        18934,
        renderScale,
        (brush) => {
          brush.noFill();
          brush.set('charcoal', '#2a160e', 1.25);
          for (let k = 0; k < 8; k++) {
            const ly = lerp(DECK_LEFT_EDGE_Y + 18, 975, k / 7);
            const ry = lerp(DECK_RIGHT_EDGE_Y + 12, 1020, k / 7);
            brush.spline([
              [0, ly, 1.0],
              [340, lerp(ly, ry, 0.34) + (k % 2 ? 4 : -4), 1.1],
              [700, lerp(ly, ry, 0.7), 0.95],
              [1000, ry, 1.0],
            ]);
          }
        },
        { clearColor: '#b59272' }
      );
      if (bridgeBrush) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.38;
        ctx.drawImage(bridgeBrush, 0, 0, w, h);
        ctx.restore();
      }
    }
    ctx.restore(); // end deck clip

    // 3. Heavy Expressionist Diagonal Wooden Bridge Railing (Posts + 3 Sweeping Timber Rails!)
    const postXs = [22, 118, 228, 355, 495, 652, 825, 982];
    for (let i = 0; i < postXs.length; i++) {
      const px = postXs[i];
      const topY = railTopY(px) - 5;
      const botY = deckBackY(px) + 6;
      const postW = lerp(7.5, 16.5, px / PANEL_SIZE);
      const lean = lerp(-2.5, 3.5, px / PANEL_SIZE);

      ctx.fillStyle = PALETTE.bridgeDark;
      ctx.beginPath();
      ctx.moveTo(px - postW * 0.5 + lean, topY);
      ctx.lineTo(px + postW * 0.5 + lean, topY - 1);
      ctx.lineTo(px + postW * 0.52, botY);
      ctx.lineTo(px - postW * 0.52, botY + 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.bridgeSienna;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(px - postW * 0.45 + lean, topY + 1);
      ctx.lineTo(px + postW * 0.1 + lean, topY + 1);
      ctx.lineTo(px + postW * 0.1, botY);
      ctx.lineTo(px - postW * 0.45, botY + 1);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      pastelStroke(
        ctx,
        [
          [px - postW * 0.5 + lean, topY],
          [px - postW * 0.52, botY + 2],
        ],
        { color: PALETTE.bridgeHighlight, width: 2.1, alpha: 0.68, jitter: 0.6, passes: 1, seed: 2700 + i }
      );
      pastelStroke(
        ctx,
        [
          [px + postW * 0.5 + lean, topY],
          [px + postW * 0.52, botY],
        ],
        { color: PALETTE.inkIndigo, width: 2.6, alpha: 0.9, jitter: 0.7, passes: 2, seed: 2740 + i }
      );
    }

    // Three iconic sweeping diagonal handrails + base curb beam
    const rails = [
      { dyLeft: 0, dyRight: 0, thickL: 9.5, thickR: 15.5, fill: PALETTE.bridgeSienna, topLit: PALETTE.bridgeHighlight },
      { dyLeft: 38, dyRight: 32, thickL: 6.5, thickR: 11.0, fill: PALETTE.bridgeUmber, topLit: PALETTE.bridgeOchre },
      { dyLeft: 76, dyRight: 63, thickL: 6.0, thickR: 9.8, fill: PALETTE.bridgeUmber, topLit: '#9c5a2c' },
      { dyLeft: 115, dyRight: 91, thickL: 8.5, thickR: 13.0, fill: PALETTE.bridgeDark, topLit: PALETTE.bridgeSienna },
    ];
    for (let r = 0; r < rails.length; r++) {
      const rl = rails[r];
      const ly = RAIL_LEFT_TOP_Y + rl.dyLeft;
      const ry = RAIL_RIGHT_TOP_Y + rl.dyRight;

      ctx.fillStyle = rl.fill;
      ctx.beginPath();
      ctx.moveTo(0, ly - rl.thickL * 0.5);
      ctx.lineTo(w, ry - rl.thickR * 0.5);
      ctx.lineTo(w, ry + rl.thickR * 0.5);
      ctx.lineTo(0, ly + rl.thickL * 0.5);
      ctx.closePath();
      ctx.fill();

      pastelStroke(
        ctx,
        wavySegmentPts(0, ly - rl.thickL * 0.42, w, ry - rl.thickR * 0.42, 16, 1.1, 2800 + r * 13),
        { color: rl.topLit, width: r === 0 ? 4.0 : 2.6, alpha: r === 0 ? 0.85 : 0.64, jitter: 0.8, passes: 2, seed: 2810 + r }
      );
      pastelStroke(
        ctx,
        wavySegmentPts(0, ly + rl.thickL * 0.46, w, ry + rl.thickR * 0.46, 16, 1.2, 2850 + r * 13),
        { color: PALETTE.inkIndigo, width: r === 0 ? 3.8 : 2.8, alpha: 0.9, jitter: 0.8, passes: 2, seed: 2860 + r }
      );
    }

    ctx.restore();
  });
}

function getCardboardToothOverlay(renderScale) {
  return bakeLayer('s13_munch_tooth_overlay_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('munch_1893_tooth_v3');

    // Dry-pastel paper tooth specks & cross-fibers uniting dynamic + baked layers onto one cardboard sheet
    for (let i = 0; i < 2600; i++) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const sw = rng.range(1.0, 4.4);
      const sh = rng.range(0.7, 2.2);
      ctx.fillStyle = rng.chance(0.54)
        ? `rgba(244, 219, 174, ${rng.range(0.032, 0.10).toFixed(3)})`
        : `rgba(28, 18, 22, ${rng.range(0.042, 0.115).toFixed(3)})`;
      ctx.fillRect(x, y, sw, sh);
    }

    // Raw cardboard dry-scumble directional wisps
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const len = rng.range(12, 42);
      const a = rng.range(-0.22, 0.22);
      ctx.strokeStyle = rng.chance(0.5) ? 'rgba(232, 194, 138, 0.08)' : 'rgba(26, 16, 28, 0.085)';
      ctx.lineWidth = rng.range(0.8, 2.0);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle atmospheric Expressionist edge vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, 300, w * 0.5, h * 0.5, 730);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.74, 'rgba(20, 12, 22, 0.10)');
    vig.addColorStop(1, 'rgba(18, 10, 20, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  });
}

// ---------------------------------------------------------------------------
// Dynamic Expressionist Sky (writhing blood-red, burnt-orange, sulfur-yellow
// & twilight-violet bands + Bar-2 acoustic scream ripple amplification!)
// ---------------------------------------------------------------------------

const SKY_BANDS = [
  { y: 12, amp: 15, freq: 0.0085, speed: 0.9, thick: 48, color: '#941c15', hi: '#c83b24', alpha: 0.95, seed: 11 },
  { y: 42, amp: 17, freq: 0.0102, speed: 1.1, thick: 42, color: '#c83b24', hi: '#e36d2d', alpha: 0.93, seed: 12 },
  { y: 74, amp: 19, freq: 0.0092, speed: -0.95, thick: 34, color: '#34233b', hi: '#5a283c', alpha: 0.72, seed: 13 },
  { y: 100, amp: 18, freq: 0.0115, speed: 1.25, thick: 44, color: '#d43f20', hi: '#f2be49', alpha: 0.92, seed: 14 },
  { y: 134, amp: 21, freq: 0.0096, speed: -1.1, thick: 44, color: '#e36d2d', hi: '#f6d46c', alpha: 0.92, seed: 15 },
  { y: 168, amp: 17, freq: 0.0124, speed: 1.35, thick: 36, color: '#c83b24', hi: '#eb7d32', alpha: 0.90, seed: 16 },
  { y: 198, amp: 19, freq: 0.0108, speed: -1.2, thick: 42, color: '#f2be49', hi: '#fae292', alpha: 0.92, seed: 17 },
  { y: 226, amp: 16, freq: 0.0126, speed: 1.15, thick: 24, color: '#34233b', hi: '#4c3052', alpha: 0.56, seed: 18 },
  { y: 248, amp: 17, freq: 0.0112, speed: -1.05, thick: 42, color: '#e36d2d', hi: '#f2be49', alpha: 0.92, seed: 19 },
  { y: 282, amp: 15, freq: 0.0098, speed: 1.0, thick: 44, color: '#f2be49', hi: '#f7e5a8', alpha: 0.93, seed: 20 },
  { y: 314, amp: 12, freq: 0.0118, speed: -0.9, thick: 38, color: '#e5923d', hi: '#f2be49', alpha: 0.88, seed: 21 },
  { y: 344, amp: 10, freq: 0.0105, speed: 0.85, thick: 40, color: '#d66830', hi: '#ebd296', alpha: 0.86, seed: 22 },
];

function drawExpressionistSky(ctx, globalT, scream, beatPulse, mouthX, mouthY) {
  ctx.save();

  // Base hot sunset underglow
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 372);
  skyGrad.addColorStop(0, '#8b1b16');
  skyGrad.addColorStop(0.28, '#cf4524');
  skyGrad.addColorStop(0.56, '#e67830');
  skyGrad.addColorStop(0.84, '#f2be49');
  skyGrad.addColorStop(1, '#e6a856');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, PANEL_SIZE, 378);

  // Scream-amplified wave energy
  const waveBoost = 1 + scream * (0.98 + beatPulse * 0.36);
  const steps = 32;

  for (let b = 0; b < SKY_BANDS.length; b++) {
    const band = SKY_BANDS[b];
    const pts = [];
    const upperPts = [];
    const lowerPts = [];

    for (let s = 0; s <= steps; s++) {
      const x = (s / steps) * (PANEL_SIZE + 60) - 30;
      const baseWave =
        Math.sin(x * band.freq + globalT * band.speed + b * 1.15) * band.amp * waveBoost +
        Math.cos(x * band.freq * 2.1 - globalT * band.speed * 1.4 + b * 0.7) * (band.amp * 0.38) * waveBoost;

      // Radial acoustic ripple emanating from the screaming bystander's mouth directly distorting the sky!
      let acousticWave = 0;
      if (scream > 0.01) {
        const dist = Math.hypot(x - mouthX, band.y - mouthY);
        const ripple = Math.sin(dist * 0.048 - globalT * 13.0);
        const decay = Math.exp(-dist * 0.0015);
        acousticWave = ripple * scream * (18 + beatPulse * 7) * decay;
      }

      const py = band.y + baseWave + acousticWave;
      const thicknessMod = band.thick * (0.76 + 0.34 * Math.sin(x * 0.007 + b * 1.7 + globalT * 0.6));
      pts.push([x, py]);
      upperPts.push([x, py - thicknessMod * 0.5]);
      lowerPts.push([x, py + thicknessMod * 0.5]);
    }

    // Main undulating dry-tempera sky ribbon
    ctx.beginPath();
    ctx.moveTo(upperPts[0][0], upperPts[0][1]);
    for (let i = 1; i < upperPts.length; i++) {
      ctx.lineTo(upperPts[i][0], upperPts[i][1]);
    }
    for (let i = lowerPts.length - 1; i >= 0; i--) {
      ctx.lineTo(lowerPts[i][0], lowerPts[i][1]);
    }
    ctx.closePath();
    ctx.fillStyle = band.color;
    ctx.globalAlpha = band.alpha;
    ctx.fill();

    // Parallel dry-pastel chalk striations following the exact undulating ribbon curve!
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let strand = -1; strand <= 1; strand++) {
      const yOff = strand * band.thick * 0.24;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const sx = pts[i][0];
        const sy = pts[i][1] + yOff + Math.sin(i * 1.9 + band.seed + strand * 2.1) * 2.4;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = strand === 0 ? band.hi : strand < 0 ? PALETTE.crimsonDeep : PALETTE.sulfurBright;
      ctx.lineWidth = strand === 0 ? 7.0 : 3.4;
      ctx.globalAlpha = strand === 0 ? 0.46 : 0.24;
      ctx.stroke();
    }
  }

  // Organic fiery cloud-tongue filaments that ripple in full acoustic sync with the sky ribbons!
  const tongues = [
    { x0: 320, y0: 48, x1: 990, y1: 38, arch: 28, col: PALETTE.crimsonDeep, w: 12 },
    { x0: 180, y0: 152, x1: 930, y1: 162, arch: -24, col: PALETTE.sulfurBright, w: 8.5 },
    { x0: 410, y0: 214, x1: 1010, y1: 220, arch: -20, col: PALETTE.bloodRed, w: 10.5 },
  ];
  for (let i = 0; i < tongues.length; i++) {
    const tg = tongues[i];
    const segs = 20;
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      const sx = lerp(tg.x0, tg.x1, u);
      const baseArch = Math.sin(u * Math.PI) * tg.arch;
      const wave = Math.sin(sx * 0.011 + globalT * (1.4 + scream * 2.4) + i * 1.9) * (7 + scream * 9);
      let acoustic = 0;
      if (scream > 0.01) {
        const dist = Math.hypot(sx - mouthX, tg.y0 - mouthY);
        acoustic = Math.sin(dist * 0.048 - globalT * 13.0) * scream * (16 + beatPulse * 6) * Math.exp(-dist * 0.0015);
      }
      const sy = lerp(tg.y0, tg.y1, u) + baseArch + wave + acoustic;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = tg.col;
    ctx.lineWidth = tg.w;
    ctx.globalAlpha = 0.34 + scream * 0.14;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Dynamic Fjord Shimmer, 2 Tiny Dark Sailboats & Painterly Scream Shockwaves!
// ---------------------------------------------------------------------------

function drawFjordDynamicsAndShockwaves(ctx, globalT, scream, beatPulse, mouthX, mouthY) {
  ctx.save();

  // 1. Living sunset reflections shimmering gently across the swirling Oslo fjord bay
  const shimmers = [
    { x: 205, y: 424, len: 118, col: PALETTE.sulfurYellow, amp: 4.5 },
    { x: 315, y: 454, len: 145, col: PALETTE.burntOrange, amp: 5.5 },
    { x: 435, y: 492, len: 128, col: PALETTE.bloodRed, amp: 5.0 },
    { x: 255, y: 528, len: 160, col: PALETTE.paleOchre, amp: 6.0 },
    { x: 525, y: 556, len: 132, col: PALETTE.burntOrange, amp: 5.5 },
  ];
  ctx.lineCap = 'round';
  for (let i = 0; i < shimmers.length; i++) {
    const sh = shimmers[i];
    const phase = globalT * (2.2 + scream * 3.8) + i * 1.7;
    const pts = [];
    for (let s = 0; s <= 7; s++) {
      const u = s / 7;
      const sx = sh.x - sh.len * 0.5 + u * sh.len;
      const sy = sh.y + Math.sin(u * Math.PI * 2 + phase) * (sh.amp * (1 + scream * 0.85));
      pts.push([sx, sy]);
    }
    pastelStroke(ctx, pts, {
      color: sh.col,
      width: 4.2 + scream * 1.2,
      alpha: 0.36 + scream * 0.14,
      jitter: 0.9,
      passes: 2,
      seed: 3100 + i,
    });
  }

  // 2. Two tiny dark Nordic sailboats floating clearly on the luminous Oslo fjord bay
  const boats = [
    { x: 236, y: 456, scale: 1.05, phase: 0.4, dir: 1 },
    { x: 374, y: 494, scale: 1.24, phase: 2.3, dir: -1 },
  ];
  for (let i = 0; i < boats.length; i++) {
    const b = boats[i];
    const bob = Math.sin(globalT * (2.0 + scream * 3.6) + b.phase) * (2.2 + scream * 2.6);
    const rock = Math.sin(globalT * (1.7 + scream * 4.2) + b.phase + 0.8) * (0.04 + scream * 0.08);
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.scale(b.scale * b.dir, b.scale);

    // Subtle pale water catchlight ring right beneath hull so dark silhouette reads crisply!
    ctx.strokeStyle = 'rgba(232, 184, 108, 0.38)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-22, 6);
    ctx.quadraticCurveTo(0, 9.5, 22, 5.5);
    ctx.stroke();

    // Soft quivering reflection in dark fjord water
    ctx.fillStyle = 'rgba(8, 12, 24, 0.62)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 20, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(12, 16, 30, 0.52)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.quadraticCurveTo(Math.sin(globalT * 4 + i) * 3.2, 22, -2, 34);
    ctx.stroke();

    ctx.rotate(rock);
    // Dark boat hull silhouette
    ctx.fillStyle = '#0d111e';
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.quadraticCurveTo(0, 7.0, 21, -1);
    ctx.lineTo(15, 6.0);
    ctx.quadraticCurveTo(0, 9.2, -16, 5.5);
    ctx.closePath();
    ctx.fill();

    // Slender dark mast
    ctx.strokeStyle = '#0d1220';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(1, 2);
    ctx.lineTo(2, -33);
    ctx.stroke();

    // Spare dark triangular sail catching warm blood-orange sunset rim
    ctx.fillStyle = '#182036';
    ctx.beginPath();
    ctx.moveTo(2, -31);
    ctx.quadraticCurveTo(15, -16, 15, -2);
    ctx.lineTo(2, -3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(242, 178, 84, 0.68)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -31);
    ctx.quadraticCurveTo(15, -16, 15, -2);
    ctx.stroke();

    ctx.restore();
  }

  // 3. Concentric Expressionist Acoustic Shockwave Ripples (Bar 2 Scream!)
  // Organic, tapered, broken dry-pastel pressure brushstrokes radiating upward & outward
  // from the screaming bystander into the flaming sky and Oslo fjord — authentically painted!
  if (scream > 0.03) {
    const ringCount = 6;
    const waveSpeed = 225;
    const maxRadius = 620;

    for (let r = 0; r < ringCount; r++) {
      const rawPhase = ((globalT * waveSpeed + r * (maxRadius / ringCount)) % maxRadius) / maxRadius;
      const radius = 58 + rawPhase * (maxRadius - 58);
      const fade = Math.sin(rawPhase * Math.PI) * Math.pow(1 - rawPhase, 0.56) * scream;
      if (fade < 0.025) continue;

      // Staggered organic angular breaks per ring so waves read as hand-brushed pastel, never radar!
      const rotShift = ((r * 0.37) % 0.65) - 0.32;
      const arcDefs = [
        { a0: -Math.PI * 1.06 + rotShift * 0.4, a1: -Math.PI * 0.54 + rotShift },
        { a0: -Math.PI * 0.44 + rotShift * 0.7, a1: Math.PI * 0.04 + rotShift * 0.3 },
      ];

      for (let ai = 0; ai < arcDefs.length; ai++) {
        const { a0, a1 } = arcDefs[ai];
        const segs = 22;
        const outerPts = [];
        const innerPts = [];
        const centerPts = [];
        const baseHalfW = (7.2 + beatPulse * 2.4) * (1 - rawPhase * 0.38);

        for (let k = 0; k <= segs; k++) {
          const u = k / segs;
          const a = lerp(a0, a1, u);
          const taper = Math.sin(u * Math.PI); // Smooth tapered dry-pastel brushstroke ends!
          const undulate = Math.sin(a * 4.2 + globalT * 6.0 + r * 1.7) * (5.0 + rawPhase * 8.0);
          const rx = radius + undulate;
          const ry = (radius + undulate) * 0.85;
          const cx = mouthX + Math.cos(a) * rx;
          const cy = mouthY + Math.sin(a) * ry;
          const nx = Math.cos(a);
          const ny = Math.sin(a);
          const hw = baseHalfW * Math.pow(taper, 0.75);
          centerPts.push([cx, cy]);
          outerPts.push([cx + nx * hw, cy + ny * hw]);
          innerPts.push([cx - nx * hw, cy - ny * hw]);
        }

        // Tapered translucent fiery pastel wash ribbon
        ctx.beginPath();
        ctx.moveTo(outerPts[0][0], outerPts[0][1]);
        for (let k = 1; k <= segs; k++) ctx.lineTo(outerPts[k][0], outerPts[k][1]);
        for (let k = segs; k >= 0; k--) ctx.lineTo(innerPts[k][0], innerPts[k][1]);
        ctx.closePath();
        ctx.fillStyle = r % 2 === 0 ? PALETTE.burntOrange : PALETTE.bloodRed;
        ctx.globalAlpha = fade * 0.28;
        ctx.fill();

        // Luminous chalk-pastel core streak hugging the inner crest
        pastelStroke(ctx, centerPts.slice(2, segs - 1), {
          color: r % 2 === 0 ? PALETTE.sulfurBright : PALETTE.paleFace,
          width: (3.8 + beatPulse * 1.6) * (1 - rawPhase * 0.35),
          alpha: fade * 0.50,
          jitter: 1.4,
          passes: 2,
          seed: 3700 + r * 29 + ai * 7,
        });
      }
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Two Distant Top-Hatted Silhouette Strollers on Far Left of Bridge
// (Authentic Munch companions in The Scream!)
// ---------------------------------------------------------------------------

function drawDistantStrollers(ctx, globalT, scream) {
  const strollers = [
    { x: 84, y: 654, scale: 0.88, hatH: 18, phase: 0.2, seed: 4101 },
    { x: 142, y: 668, scale: 0.96, hatH: 20, phase: 1.4, seed: 4102 },
  ];

  for (let i = 0; i < strollers.length; i++) {
    const st = strollers[i];
    const sway = Math.sin(globalT * 2.4 + st.phase) * 1.4 * (1 - scream * 0.75);
    const headTurn = scream * 0.14;

    ctx.save();
    ctx.translate(st.x, st.y);
    ctx.scale(st.scale, st.scale);

    // Elongated dark Expressionist shadow on the bridge boards
    ctx.fillStyle = 'rgba(14, 14, 24, 0.46)';
    ctx.beginPath();
    ctx.ellipse(8, 3, 24, 5.5, 0.14, 0, Math.PI * 2);
    ctx.fill();

    // Long dark Nordic overcoat silhouette with broad shoulders & tapered waist
    pastelShape(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(-12 + sway * 0.4, -79);
        c.quadraticCurveTo(0 + sway * 0.5, -86, 13 + sway * 0.4, -79);
        c.bezierCurveTo(18, -54, 15, -24, 14, 0);
        c.lineTo(-15, 2);
        c.bezierCurveTo(-17, -24, -16, -54, -12 + sway * 0.4, -79);
        c.closePath();
      },
      {
        fill: PALETTE.coatBlack,
        hatchColor: PALETTE.coatIndigo,
        highlightColor: '#75412a',
        outline: '#0d101b',
        outlineWidth: 2.0,
        hatchCount: 7,
        bounds: [-20, -88, 40, 92],
        seed: st.seed,
      }
    );

    // Subtle walking cane silhouette on second stroller
    if (i === 1) {
      ctx.strokeStyle = '#1b141a';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(14, -44);
      ctx.lineTo(22, 3);
      ctx.stroke();
    }

    // Subtle dark boots
    ctx.fillStyle = '#0e111c';
    ctx.beginPath();
    ctx.ellipse(-6, 3, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.ellipse(6, 3, 6.0, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head + iconic tall dark top hat
    ctx.save();
    ctx.translate(sway * 0.5, -87);
    ctx.rotate(headTurn);

    ctx.fillStyle = '#a2907b';
    ctx.beginPath();
    ctx.ellipse(2, -4, 7.2, 8.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f1321';
    ctx.beginPath();
    ctx.ellipse(1, -11, 14.0, 3.3, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8.8, -11);
    ctx.lineTo(-9.8, -11 - st.hatH);
    ctx.lineTo(10.8, -11 - st.hatH);
    ctx.lineTo(9.8, -11);
    ctx.closePath();
    ctx.fill();

    // Faint blood-orange sunset rim light catching top hat crown & brim
    ctx.strokeStyle = 'rgba(232, 118, 52, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9.8, -11 - st.hatH);
    ctx.lineTo(10.8, -11 - st.hatH);
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// CORE GAG: The Calm Ordinary Bystander -> Iconic *The Scream* Pose!
// ---------------------------------------------------------------------------

/**
 * Pure state machine for the bystander's reaction across all 3 bars:
 * - Bar 1 (0.0 - 1.80s): completely calm, leaning casually on rail in 3/4 profile admiring fjord.
 * - Bar 2 (1.80 - 4.35s): spots cycling pelican, leaps back, snaps frontal into wavy Munch S-curve,
 *   claps elongated pale hands to gaunt cheeks, opens iconic gaping O-mouth!
 * - Bar 3 (4.35 - 6.00s): settles back onto bridge still clutching cheeks in traumatized awe,
 *   eyes tracking right after the casually departing pelican!
 */
function getBystanderState(localT, globalT) {
  const glance = smoothstep(1.72, 2.08, localT);

  const rise = smoothstep(1.90, 2.36, localT);
  const subside = smoothstep(4.05, 5.15, localT);
  const scream = clamp(rise * (1 - subside * 0.70), 0, 1);

  const handsClap = clamp(smoothstep(1.96, 2.34, localT) * (1 - subside * 0.24), 0, 1);
  const mouthOpen = clamp(smoothstep(2.02, 2.38, localT) * (1 - subside * 0.65), 0, 1);

  let jumpY = 0;
  if (localT > 1.96 && localT < 4.55) {
    const leapUp = easeOutBack(clamp((localT - 1.96) / 0.34, 0, 1), 1.4);
    const settle = smoothstep(3.85, 4.52, localT);
    const hoverTremble = Math.sin(globalT * 26) * 1.9 * scream;
    jumpY = -(leapUp * (1 - settle) * 23) + hoverTremble;
  }

  return { glance, scream, handsClap, mouthOpen, jumpY };
}

function drawScreamBystander(ctx, globalT, localT, pelicanLocalX, state, beatPulse) {
  const { glance, scream, handsClap, mouthOpen, jumpY } = state;

  const baseX = 638;
  const footY = 742;

  const tremorX = Math.sin(globalT * 42) * 2.5 * scream;
  const tremorY = Math.cos(globalT * 37) * 1.5 * scream;
  const calmBreath = Math.sin(globalT * 1.9) * 1.5 * (1 - scream);

  // Relaxed slight lean left toward railing in Bar 1 -> recoiling backward/right in Bar 2!
  const leanOffsetX = lerp(-6, 12, scream);

  // Vertical anatomical landmarks (feet at y = 0, upward is negative Y)
  const hipY = -124 + jumpY * 0.55 + calmBreath * 0.4;
  // Shoulders rise/hunch dramatically when startled into The Scream!
  const shoulderY = lerp(-205, -214, scream) + jumpY + calmBreath;
  const headCenterX = lerp(-12, 2, scream) + tremorX * 0.6;
  const headCenterY = lerp(-255, -264, scream) + jumpY * 1.08 + calmBreath + tremorY;

  const mouthLocalX = headCenterX + lerp(-9, 0, scream);
  const mouthLocalY = headCenterY + lerp(14, 19, scream);

  ctx.save();
  ctx.translate(baseX + leanOffsetX, footY);

  // 1. Dark ground shadow on boardwalk planks (shrinks & softens slightly during jump!)
  const jumpLift = clamp(-jumpY / 24, 0, 1);
  ctx.save();
  ctx.fillStyle = `rgba(12, 14, 26, ${(0.50 - jumpLift * 0.18).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(2, 5, 48 * (1 - jumpLift * 0.16), 10.5 * (1 - jumpLift * 0.2), 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Dark Nordic boots (planted relaxed in Bar 1, lifted off heels when jumping in horror!)
  const bootY = jumpY * 0.68;
  ctx.fillStyle = '#0c101c';
  ctx.beginPath();
  ctx.ellipse(-15, -2 + bootY, 10.5, 5.5, -0.14 - jumpLift * 0.28, 0, Math.PI * 2);
  ctx.ellipse(15, -1 + bootY, 10.5, 5.5, 0.14 + jumpLift * 0.28, 0, Math.PI * 2);
  ctx.fill();

  // 3. Coat / Body:
  // Bar 1 (calm): natural tailored Nordic overcoat leaning casually toward the railing on the left.
  // Bar 2 (scream): warps into Munch's iconic serpentine undulating S-curve!
  const calmLean = (1 - scream) * -9;
  const waveBend = scream * (19 + Math.sin(globalT * 18) * 3.8);
  const coatHemY = -4 + jumpY * 0.60;

  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      // Left shoulder down to left coat hem
      c.moveTo(-27 + calmLean + tremorX * 0.4, shoulderY + 6);
      c.bezierCurveTo(
        -46 + calmLean - waveBend * 0.65,
        lerp(shoulderY, hipY, 0.52),
        -19 + waveBend * 0.95,
        hipY + 20,
        -38 - waveBend * 0.25,
        coatHemY
      );
      // Sweeping hem across bottom
      c.quadraticCurveTo(0, coatHemY + 10, 38 + waveBend * 0.25, coatHemY - 1);
      // Right hem back up to right shoulder
      c.bezierCurveTo(
        26 + waveBend * 0.9,
        hipY + 14,
        45 + calmLean * 0.5 - waveBend * 0.55,
        lerp(shoulderY, hipY, 0.52),
        27 + calmLean * 0.4 + tremorX * 0.4,
        shoulderY + 6
      );
      c.quadraticCurveTo(headCenterX, shoulderY - 7, -27 + calmLean + tremorX * 0.4, shoulderY + 6);
      c.closePath();
    },
    {
      fill: PALETTE.coatBlack,
      hatchColor: PALETTE.coatIndigo,
      highlightColor: '#415178',
      outline: '#080c16',
      outlineWidth: 3.5,
      hatchAngle: 1.38,
      hatchCount: 20,
      bounds: [-64, -230, 128, 240],
      seed: 5101,
    }
  );

  // Subtle ordinary tailored collar & scarf glimpse in Bar 1 (fades as Munch's dark cloak engulfs neck in Bar 2!)
  if (scream < 0.75) {
    ctx.save();
    ctx.globalAlpha = 1 - smoothstep(0.15, 0.72, scream);
    ctx.fillStyle = '#c9bea6';
    ctx.strokeStyle = PALETTE.inkIndigo;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(headCenterX - 9, shoulderY + 1);
    ctx.lineTo(headCenterX - 2, shoulderY + 22);
    ctx.lineTo(headCenterX + 8, shoulderY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Iconic undulating vertical blue-ochre drapery folds inside dark coat
  for (let f = -1; f <= 1; f++) {
    const fx = f * 13;
    pastelStroke(
      ctx,
      [
        [fx * 0.7 + calmLean * 0.5, shoulderY + 20],
        [fx + calmLean * 0.4 - waveBend * 0.4, lerp(shoulderY, hipY, 0.52)],
        [fx + waveBend * 0.5, hipY + 25],
        [fx * 1.25, coatHemY - 10],
      ],
      {
        color: f === -1 ? '#7d4d34' : '#31456e',
        width: f === 0 ? 3.3 : 2.6,
        alpha: f === -1 ? 0.46 : 0.65,
        jitter: 1.1,
        passes: 2,
        seed: 5120 + f * 7,
      }
    );
  }

  // Slender pale neck connecting collar to elongated skull-like head
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(headCenterX - 9.5, shoulderY + 4);
      c.quadraticCurveTo(headCenterX - 7.5, headCenterY + 30, headCenterX - 9.5, headCenterY + 20);
      c.lineTo(headCenterX + 9.5, headCenterY + 20);
      c.quadraticCurveTo(headCenterX + 7.5, headCenterY + 30, headCenterX + 10.5, shoulderY + 4);
      c.closePath();
    },
    {
      fill: '#cfc5aa',
      hatchColor: PALETTE.paleShadow,
      outline: PALETTE.inkIndigo,
      outlineWidth: 2.3,
      hatchCount: 5,
      bounds: [-28, -260, 56, 65],
      seed: 5140,
    }
  );

  // 4. Arms & Sleeves — Expressive morph from Relaxed Rail-Lean -> Iconic Munch Hourglass/V Scream Arms!
  // Compute exact wooden top rail contact point in local coords for left arm leaning comfortably on railing!
  const railContactX = -50;
  const railContactY = railTopY(baseX + leanOffsetX + railContactX) - footY - 2;

  const armT = easeOutCubic(handsClap);

  // Left arm (viewer's left): forearm & pale hand propped cleanly ON TOP of the wooden handrail in Bar 1
  // -> snaps up into Munch's iconic sharp elbow + cheek-clap in Bar 2!
  const lShoulder = { x: -24 + calmLean + tremorX * 0.4, y: shoulderY + 12 };
  const lElbowCalm = { x: -46, y: railContactY - 11 };
  const lHandCalm = { x: railContactX - 10, y: railContactY - 4 };

  const lElbowScream = { x: headCenterX - 58 - scream * 5, y: headCenterY + 50 };
  const lHandScream = { x: headCenterX - 27, y: headCenterY + 4 };

  const lElbow = {
    x: lerp(lElbowCalm.x, lElbowScream.x, armT),
    y: lerp(lElbowCalm.y, lElbowScream.y, armT),
  };
  const lHand = {
    x: lerp(lHandCalm.x, lHandScream.x, armT),
    y: lerp(lHandCalm.y, lHandScream.y, armT),
  };

  // Right arm (viewer's right): resting calmly near waist/pocket in Bar 1 -> symmetrical iconic elbow + cheek-clap in Bar 2!
  const rShoulder = { x: 25 + calmLean * 0.4 + tremorX * 0.4, y: shoulderY + 12 };
  const rElbowCalm = { x: 38, y: shoulderY + 56 };
  const rHandCalm = { x: 24, y: hipY + 14 };

  const rElbowScream = { x: headCenterX + 58 + scream * 5, y: headCenterY + 50 };
  const rHandScream = { x: headCenterX + 27, y: headCenterY + 4 };

  const rElbow = {
    x: lerp(rElbowCalm.x, rElbowScream.x, armT),
    y: lerp(rElbowCalm.y, rElbowScream.y, armT),
  };
  const rHand = {
    x: lerp(rHandCalm.x, rHandScream.x, armT),
    y: lerp(rHandCalm.y, rHandScream.y, armT),
  };

  // Draw bent dark coat sleeves with crisp elbow silhouettes (forming Munch's famous raised-arm V-shape!)
  const drawSleeve = (sh, el, hd, sideSign, seedBase) => {
    pastelShape(
      ctx,
      (c) => {
        c.beginPath();
        // Outer sleeve edge from shoulder -> outer elbow -> outer wrist
        c.moveTo(sh.x + sideSign * 4, sh.y - 6);
        c.quadraticCurveTo(el.x + sideSign * 14, el.y + 8, hd.x + sideSign * 5, hd.y + 14);
        // Wrist cuff
        c.lineTo(hd.x - sideSign * 7, hd.y + 10);
        // Inner sleeve edge back through elbow crook -> armpit
        c.quadraticCurveTo(el.x - sideSign * 7, el.y - 5, sh.x - sideSign * 7, sh.y + 14);
        c.closePath();
      },
      {
        fill: PALETTE.coatBlack,
        hatchColor: PALETTE.coatIndigo,
        highlightColor: sideSign < 0 ? '#8c4b2d' : '#3a4e78',
        outline: '#080c16',
        outlineWidth: 3.1,
        hatchCount: 9,
        bounds: [-95, -290, 190, 240],
        seed: seedBase,
      }
    );
  };
  drawSleeve(lShoulder, lElbow, lHand, -1, 5201);
  drawSleeve(rShoulder, rElbow, rHand, 1, 5202);

  // 5. Iconic Pale Elongated Skull-Like Head & Facial Expression!
  // Bold & readable (~18% larger in Scream pose for unmistakable 1080p/4K impact!)
  const faceW = lerp(22.5, 25.0, scream);
  const faceH = lerp(31.0, 41.5 + beatPulse * 1.6, scream);
  const headTilt = lerp(-0.10, Math.sin(globalT * 19) * 0.048, scream);

  ctx.save();
  ctx.translate(headCenterX, headCenterY);
  ctx.rotate(headTilt);

  // Raw hand-drawn Munch pastel panic-tremor contour dashes around head when screaming!
  // (Replaces rigid ovals with authentic broken chalk expressionist arcs!)
  if (scream > 0.16) {
    ctx.save();
    for (let k = 0; k < 5; k++) {
      const a0 = -Math.PI * 0.92 + k * 0.42 + Math.sin(globalT * 12 + k) * 0.06;
      const a1 = a0 + 0.30;
      const rPad = 14 + (k % 2) * 8 + beatPulse * 4;
      const pts = [];
      for (let s = 0; s <= 6; s++) {
        const a = lerp(a0, a1, s / 6);
        pts.push([Math.cos(a) * (faceW + rPad + 8), Math.sin(a) * (faceH + rPad)]);
      }
      pastelStroke(ctx, pts, {
        color: k % 2 === 0 ? PALETTE.sulfurBright : PALETTE.burntOrange,
        width: 3.0,
        alpha: scream * 0.56,
        jitter: 1.4,
        passes: 1,
        seed: 5280 + k * 11,
      });
    }
    ctx.restore();
  }

  // Pale ochre-cream elongated pear/skull head (wider cranium, gaunt narrow chin!)
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(0, -faceH);
      c.bezierCurveTo(faceW * 1.24, -faceH * 0.90, faceW * 1.14, -faceH * 0.08, faceW * 0.74, faceH * 0.44);
      c.bezierCurveTo(faceW * 0.52, faceH * 0.88, faceW * 0.24, faceH * 1.03, 0, faceH * 1.03);
      c.bezierCurveTo(-faceW * 0.24, faceH * 1.03, -faceW * 0.52, faceH * 0.88, -faceW * 0.74, faceH * 0.44);
      c.bezierCurveTo(-faceW * 1.14, -faceH * 0.08, -faceW * 1.24, -faceH * 0.90, 0, -faceH);
      c.closePath();
    },
    {
      fill: PALETTE.paleFace,
      hatchColor: PALETTE.paleShadow,
      highlightColor: '#f2a450',
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.2,
      hatchAngle: 1.48,
      hatchCount: 13,
      bounds: [-38, -48, 76, 96],
      seed: 5301,
    }
  );

  // Subtle twilight shadow on right/back of cranium in Bar 1 (sells relaxed 3/4 gaze toward the fjord!)
  if (scream < 0.7) {
    ctx.save();
    ctx.globalAlpha = (1 - smoothstep(0.1, 0.7, scream)) * 0.34;
    ctx.fillStyle = '#3b4259';
    ctx.beginPath();
    ctx.ellipse(10, -4, 11, 26, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Hollow skeletal cheek shading & bruised eye sockets (intensifying dramatically in Scream pose!)
  if (scream > 0.1) {
    ctx.save();
    ctx.globalAlpha = 0.24 + scream * 0.34;
    ctx.fillStyle = '#737462';
    ctx.beginPath();
    ctx.ellipse(-12.5, 9, 6.2, 12.5, 0.22, 0, Math.PI * 2);
    ctx.ellipse(12.5, 9, 6.2, 12.5, -0.22, 0, Math.PI * 2);
    ctx.fill();

    // Bruised indigo hollow eye-socket rings
    ctx.fillStyle = '#3b4257';
    ctx.beginPath();
    ctx.ellipse(-9.5, -7, 8.2, 6.6, -0.1, 0, Math.PI * 2);
    ctx.ellipse(9.5, -7, 8.2, 6.6, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Gaze: in Bar 1 serenely watching fjord boats to the left; in Bar 2/3 tracking passing pelican!
  const relPelicanX = clamp((pelicanLocalX - baseX) / 220, -1, 1);
  const pupilShiftX = lerp(-2.4, relPelicanX * 3.7, Math.max(glance, scream));
  const pupilShiftY = lerp(-0.6, 1.6, scream);

  // Eyes: calm relaxed 3/4 eyes looking left -> stark wide hollow terrified O-eyes!
  const eyeCenterX = lerp(-8.5, 0, scream);
  const eyeSpacing = lerp(6.2, 9.8, scream);
  const eyeRx = lerp(3.2, 6.4, scream);
  const eyeRy = lerp(2.0, 7.0 + beatPulse * 0.7, scream);

  for (const side of [-1, 1]) {
    const ex = eyeCenterX + side * eyeSpacing;
    const ey = lerp(-6, -8, scream);
    // In calm 3/4 profile facing left, far-left eye is slightly narrower for genuine 3D head turn!
    const perspectiveScaleX = side < 0 ? lerp(0.75, 1.0, scream) : 1.0;

    ctx.fillStyle = scream > 0.15 ? '#faf6ea' : '#dfd6c0';
    ctx.strokeStyle = PALETTE.inkIndigo;
    ctx.lineWidth = lerp(1.5, 2.4, scream);
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeRx * perspectiveScaleX, eyeRy, side * -0.08 * scream, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pupilR = lerp(1.7, 1.85, scream);
    ctx.fillStyle = '#0c0f1b';
    ctx.beginPath();
    ctx.arc(ex + pupilShiftX * perspectiveScaleX, ey + pupilShiftY, pupilR, 0, Math.PI * 2);
    ctx.fill();

    // Calm relaxed brow -> steeply arched terrified Expressionist brow
    ctx.strokeStyle = PALETTE.inkIndigo;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const browLift = scream * 6.0;
    ctx.moveTo(ex - side * 5.8 * perspectiveScaleX, ey - 5.2 - browLift * 0.3);
    ctx.quadraticCurveTo(ex, ey - 7.8 - browLift, ex + side * 5.6 * perspectiveScaleX, ey - 4.5 - browLift * 0.1);
    ctx.stroke();
  }

  // Nose: gentle 3/4 nose bridge in Bar 1 -> classic dark Munch twin skull nostrils in Bar 2!
  const noseX = lerp(-9.5, 0, scream);
  if (scream < 0.25) {
    ctx.strokeStyle = '#6c6252';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(noseX + 1.5, -5);
    ctx.lineTo(noseX - 2.2, 4);
    ctx.lineTo(noseX + 2.0, 5.5);
    ctx.stroke();
  } else {
    ctx.fillStyle = PALETTE.inkIndigo;
    ctx.globalAlpha = smoothstep(0.2, 0.55, scream);
    ctx.beginPath();
    ctx.ellipse(noseX - 2.8, 4.0, 1.5, 2.6, 0.22, 0, Math.PI * 2);
    ctx.ellipse(noseX + 2.8, 4.0, 1.5, 2.6, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Mouth: serene closed 3/4 smile/neutral line in Bar 1 -> ICONIC HUGE VERTICAL O-SCREAM in Bar 2!
  const mX = lerp(-8.5, 0, scream);
  const mY = lerp(14.5, 20.5, mouthOpen);
  if (mouthOpen < 0.08) {
    ctx.strokeStyle = '#47362e';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mX - 5.5, mY);
    ctx.quadraticCurveTo(mX, mY + 1.8, mX + 5.8, mY - 0.6);
    ctx.stroke();
  } else {
    const mw = lerp(4.0, 11.2 + beatPulse * 1.7, mouthOpen);
    const mh = lerp(3.8, 18.8 + beatPulse * 2.5, mouthOpen);

    // Bruised crimson-umber lip rim
    ctx.fillStyle = '#5e241f';
    ctx.beginPath();
    ctx.ellipse(mX, mY, mw + 2.4, mh + 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pitch-indigo gaping Expressionist void
    ctx.fillStyle = '#0b0e1a';
    ctx.strokeStyle = PALETTE.inkIndigo;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(mX, mY, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Trembling crimson inner resonance echo
    ctx.strokeStyle = 'rgba(200, 59, 36, 0.40)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(mX, mY, mw * 0.62, mh * 0.72, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore(); // end head transform

  // 6. Elongated Pale Expressionist Hands (drawn AFTER head so palms press dramatically onto cheeks!)
  const drawBystanderHand = (hd, sideSign, seedBase) => {
    ctx.save();
    ctx.translate(hd.x, hd.y);
    // Calm left hand drapes horizontally over the wooden handrail; calm right hand hangs relaxed.
    // Screaming hands stretch vertically & hug both cheeks tightly in iconic Munch silhouette!
    const calmAngle = sideSign < 0 ? -0.95 : 0.18;
    const screamAngle = sideSign < 0 ? 0.16 : -0.16;
    ctx.rotate(lerp(calmAngle, screamAngle, armT));

    const handW = lerp(7.8, 8.6, armT);
    const handH = lerp(11.5, 27.5, armT);

    pastelShape(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(0, -handH);
        c.bezierCurveTo(
          sideSign * -handW * 1.15,
          -handH * 0.55,
          sideSign * -handW * 1.18,
          handH * 0.35,
          0,
          handH * 0.72
        );
        c.bezierCurveTo(
          sideSign * handW * 0.95,
          handH * 0.45,
          sideSign * handW * 0.88,
          -handH * 0.45,
          0,
          -handH
        );
        c.closePath();
      },
      {
        fill: PALETTE.paleFace,
        hatchColor: PALETTE.paleShadow,
        highlightColor: '#ef9646',
        outline: PALETTE.inkIndigo,
        outlineWidth: 2.5,
        hatchCount: 5,
        bounds: [-16, -30, 32, 52],
        seed: seedBase,
      }
    );

    if (handsClap > 0.25) {
      ctx.strokeStyle = PALETTE.inkIndigo;
      ctx.lineWidth = 1.35;
      ctx.globalAlpha = handsClap * 0.68;
      ctx.beginPath();
      ctx.moveTo(sideSign * -2.2, -handH * 0.74);
      ctx.lineTo(sideSign * -1.4, -handH * 0.06);
      ctx.moveTo(sideSign * 1.8, -handH * 0.68);
      ctx.lineTo(sideSign * 1.8, -handH * 0.04);
      ctx.stroke();
    }

    ctx.restore();
  };

  drawBystanderHand(lHand, -1, 5401);
  drawBystanderHand(rHand, 1, 5402);

  ctx.restore();

  return {
    mouthX: baseX + leanOffsetX + mouthLocalX,
    mouthY: footY + mouthLocalY,
  };
}

// ---------------------------------------------------------------------------
// Era-Native Expressionist Pelican & Bicycle Renderer
// (Driven 100% by computePelicanPose(globalT, { scale: 1.24 })!)
// ---------------------------------------------------------------------------

function drawMunchPelican(ctx, pose, x, y, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt } = pose;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const vib = Math.sin(globalT * 8.5) * 0.45;

  // 1. Long wavy Expressionist dark-indigo cast shadow on the boardwalk planks
  ctx.save();
  ctx.fillStyle = 'rgba(15, 16, 30, 0.44)';
  ctx.beginPath();
  ctx.ellipse(6, 5, 96, 11.5, 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18, 12, 22, 0.26)';
  ctx.beginPath();
  ctx.ellipse(20, 12, 74, 7.5, 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper: Raw Expressionist wobbly dry-pastel wheel with rotating restless spokes
  const drawMunchWheel = (center, seedBase) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    for (let i = 0; i < 10; i++) {
      const a = wheelAngle + (i / 10) * Math.PI * 2;
      const sx = Math.cos(a) * (r - 2.5);
      const sy = Math.sin(a) * (r - 2.5);
      pastelStroke(
        ctx,
        [
          [0, 0],
          [sx * 0.5 + Math.cos(a + 1.5) * 1.1, sy * 0.5 + Math.sin(a + 1.5) * 1.1],
          [sx, sy],
        ],
        {
          color: i % 2 === 0 ? '#e39642' : '#4a5a78',
          width: 1.85,
          alpha: 0.76,
          jitter: 0.55,
          passes: 1,
          seed: seedBase + i,
        }
      );
    }

    const segs = 28;
    const rng = createRng(seedBase + 50);
    const tirePts = [];
    const rimPts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wob = Math.sin(a * 5 + seedBase) * 0.9 + rng.range(-0.65, 0.65);
      tirePts.push([Math.cos(a) * (r + wob), Math.sin(a) * (r + wob)]);
      rimPts.push([Math.cos(a) * (r - 3.6 + wob * 0.6), Math.sin(a) * (r - 3.6 + wob * 0.6)]);
    }

    pastelStroke(ctx, rimPts, {
      color: PALETTE.burntOrange,
      width: 3.2,
      alpha: 0.80,
      jitter: 0.55,
      passes: 1,
      seed: seedBase + 60,
    });
    pastelStroke(ctx, tirePts, {
      color: PALETTE.inkIndigo,
      width: 6.4,
      alpha: 0.96,
      jitter: 0.78,
      passes: 2,
      seed: seedBase + 70,
    });

    ctx.fillStyle = PALETTE.bridgeUmber;
    ctx.strokeStyle = PALETTE.inkIndigo;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, 5.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  // Helper: Expressionist pastel pelican leg & webbed foot
  const drawMunchLeg = (leg, isFar, seedBase) => {
    const col = isFar ? '#b54d23' : '#e0752c';
    pastelStroke(
      ctx,
      [
        [leg.root.x, leg.root.y],
        [leg.mid.x, leg.mid.y],
        [leg.end.x, leg.end.y],
      ],
      { color: PALETTE.inkIndigo, width: 7.4, alpha: 0.9, jitter: 0.6, passes: 1, seed: seedBase }
    );
    pastelStroke(
      ctx,
      [
        [leg.root.x, leg.root.y],
        [leg.mid.x, leg.mid.y],
        [leg.end.x, leg.end.y],
      ],
      { color: col, width: 4.5, alpha: 0.94, jitter: 0.55, passes: 2, seed: seedBase + 1 }
    );
    pastelShape(
      ctx,
      (c) => {
        c.beginPath();
        c.moveTo(leg.end.x - 5, leg.end.y - 2);
        c.lineTo(leg.end.x + 13, leg.end.y + 1);
        c.lineTo(leg.end.x + 7, leg.end.y + 6);
        c.lineTo(leg.end.x - 6, leg.end.y + 3);
        c.closePath();
      },
      {
        fill: col,
        highlightColor: PALETTE.sulfurYellow,
        outline: PALETTE.inkIndigo,
        outlineWidth: 1.8,
        hatchCount: 3,
        bounds: [leg.end.x - 8, leg.end.y - 4, 24, 14],
        seed: seedBase + 3,
      }
    );
  };

  // 2. Far leg & crank
  drawMunchLeg(pelican.legFar, true, 6101);
  pastelStroke(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalFar.x, bike.pedalFar.y],
    ],
    { color: PALETTE.inkIndigo, width: 3.8, alpha: 0.88, jitter: 0.5, passes: 1, seed: 6108 }
  );

  // 3. Far wing tucked behind chest
  pastelStroke(
    ctx,
    [
      [pelican.wingFar.root.x, pelican.wingFar.root.y],
      [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 6],
      [pelican.wingFar.end.x, pelican.wingFar.end.y],
    ],
    { color: PALETTE.inkIndigo, width: 6.5, alpha: 0.85, jitter: 0.7, passes: 1, seed: 6112 }
  );
  pastelStroke(
    ctx,
    [
      [pelican.wingFar.root.x, pelican.wingFar.root.y],
      [pelican.wingFar.mid.x, pelican.wingFar.mid.y + 6],
      [pelican.wingFar.end.x, pelican.wingFar.end.y],
    ],
    { color: '#b8b99f', width: 3.8, alpha: 0.9, jitter: 0.5, passes: 1, seed: 6113 }
  );

  // 4. Wheels
  drawMunchWheel(bike.rearWheel, 6120);
  drawMunchWheel(bike.frontWheel, 6220);

  // 5. Chainring & chain
  pastelStroke(
    ctx,
    [
      [bike.bb.x, bike.bb.y - 10],
      [bike.rearWheel.x, bike.rearWheel.y - 4],
    ],
    { color: PALETTE.inkIndigo, width: 2.0, alpha: 0.78, jitter: 0.5, passes: 1, seed: 6301 }
  );
  pastelStroke(
    ctx,
    [
      [bike.bb.x, bike.bb.y + 10],
      [bike.rearWheel.x, bike.rearWheel.y + 4],
    ],
    { color: PALETTE.inkIndigo, width: 2.0, alpha: 0.78, jitter: 0.5, passes: 1, seed: 6302 }
  );
  ctx.strokeStyle = PALETTE.inkIndigo;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11, 0, Math.PI * 2);
  ctx.stroke();

  // 6. Agitated Expressionist Ochre-Umber Bicycle Frame
  const drawTube = (a, b, seedBase) => {
    const pts = wavySegmentPts(a.x, a.y, b.x, b.y, 6, 1.05, seedBase, vib);
    pastelStroke(ctx, pts, { color: PALETTE.inkIndigo, width: 7.5, alpha: 0.94, jitter: 0.65, passes: 1, seed: seedBase });
    pastelStroke(ctx, pts, { color: '#9c4c24', width: 4.5, alpha: 0.94, jitter: 0.55, passes: 2, seed: seedBase + 1 });
    pastelStroke(ctx, pts, { color: '#ec9a3e', width: 1.9, alpha: 0.78, jitter: 0.5, passes: 1, seed: seedBase + 2 });
  };
  drawTube(bike.rearWheel, bike.bb, 6310);
  drawTube(bike.bb, bike.seatCluster, 6320);
  drawTube(bike.seatCluster, bike.rearWheel, 6330);
  drawTube(bike.seatCluster, bike.headTop, 6340);
  drawTube(bike.headTop, bike.headBottom, 6350);
  drawTube(bike.headBottom, bike.bb, 6360);
  drawTube(bike.headTop, bike.frontWheel, 6370);

  // Seatpost & sweeping cruiser handlebars
  pastelStroke(
    ctx,
    [
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.saddle.x + 2, bike.saddle.y],
    ],
    { color: PALETTE.inkIndigo, width: 4.0, alpha: 0.92, jitter: 0.5, passes: 1, seed: 6380 }
  );
  pastelStroke(
    ctx,
    [
      [bike.headTop.x, bike.headTop.y],
      [bike.stemTop.x, bike.stemTop.y],
      [bike.stemTop.x - 5, bike.stemTop.y - 3],
      [bike.handleGrip.x, bike.handleGrip.y],
    ],
    { color: PALETTE.inkIndigo, width: 4.2, alpha: 0.94, jitter: 0.6, passes: 2, seed: 6385 }
  );

  // Saddle & brass bell
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.ellipse(bike.saddle.x, bike.saddle.y, 15.5, 5.5, -0.06, 0, Math.PI * 2);
    },
    {
      fill: PALETTE.bridgeUmber,
      highlightColor: PALETTE.bridgeHighlight,
      outline: PALETTE.inkIndigo,
      outlineWidth: 2.3,
      hatchCount: 3,
      bounds: [bike.saddle.x - 18, bike.saddle.y - 8, 36, 16],
      seed: 6390,
    }
  );
  ctx.fillStyle = PALETTE.sulfurYellow;
  ctx.strokeStyle = PALETTE.inkIndigo;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 4.8, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7. Pelican Tail Plumage & Plump Torso
  // Pale greenish-ivory body with twilight-blue shadow hatching & fiery burnt-orange sunset reflections!
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.tailBase.x + 7, pelican.tailBase.y - 9);
      c.lineTo(pelican.tailTip.x - 2, pelican.tailTip.y);
      c.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
      c.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 16);
      c.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 11);
      c.closePath();
    },
    {
      fill: '#c8ccb2',
      hatchColor: '#4c5f7a',
      highlightColor: PALETTE.burntOrange,
      outline: PALETTE.inkIndigo,
      outlineWidth: 2.9,
      hatchCount: 7,
      bounds: [pelican.tailTip.x - 6, pelican.tailTip.y - 12, 42, 42],
      seed: 6401,
    }
  );

  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
      c.bezierCurveTo(
        pelican.tailBase.x + 10,
        pelican.chest.y - 26,
        pelican.chest.x + 12,
        pelican.chest.y - 22,
        pelican.chest.x + 17,
        pelican.chest.y + 2
      );
      c.bezierCurveTo(
        pelican.chest.x + 12,
        pelican.hip.y + 13,
        pelican.hip.x - 14,
        pelican.hip.y + 11,
        pelican.tailBase.x + 2,
        pelican.tailBase.y
      );
      c.closePath();
    },
    {
      fill: PALETTE.paleGreenish,
      hatchColor: '#4c6584',
      highlightColor: '#ed742c',
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.2,
      hatchAngle: -0.22,
      hatchCount: 18,
      bounds: [pelican.tailBase.x - 5, pelican.chest.y - 30, 88, 65],
      seed: 6410,
    }
  );

  // Fiery orange-red sunset rim light catching the pelican's upper back & chest
  pastelStroke(
    ctx,
    [
      [pelican.tailBase.x + 8, pelican.tailBase.y - 8],
      [pelican.shoulder.x - 4, pelican.chest.y - 20],
      [pelican.chest.x + 10, pelican.chest.y - 14],
    ],
    { color: PALETTE.burntOrange, width: 4.8, alpha: 0.78, jitter: 0.75, passes: 2, seed: 6415 }
  );

  // 8. Graceful S-Curved Neck (greenish-ivory + indigo shadow + orange sunset rim)
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 4);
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
      fill: PALETTE.paleGreenish,
      hatchColor: '#566f8c',
      highlightColor: '#f08232',
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.0,
      hatchAngle: 1.25,
      hatchCount: 10,
      bounds: [pelican.neckMid.x - 20, pelican.head.y - 4, 48, 64],
      seed: 6420,
    }
  );

  // 9. Signature Gular Pouch reflecting the blood-orange & sulfur-yellow twilight sky!
  pastelShape(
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
      fill: '#e36b2a',
      hatchColor: PALETTE.bloodRed,
      highlightColor: PALETTE.sulfurBright,
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.0,
      hatchAngle: 0.12,
      hatchCount: 12,
      bounds: [pelican.beakLowBase.x - 4, pelican.beakLowBase.y - 8, 82, 42],
      seed: 6430,
    }
  );

  // Upper hooked bill in fiery ochre-orange with sulfur ridge & heavy indigo contour
  pastelShape(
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
      fill: '#ee9f3a',
      hatchColor: PALETTE.bloodRed,
      highlightColor: PALETTE.sulfurBright,
      outline: PALETTE.inkIndigo,
      outlineWidth: 2.8,
      hatchAngle: 0.05,
      hatchCount: 8,
      bounds: [pelican.beakTopBase.x - 2, pelican.beakTopBase.y - 6, 78, 22],
      seed: 6435,
    }
  );

  // 10. Head Crown + Wispy Expressionist Crest + Utterly Calm Deadpan Eye!
  pastelShape(
    ctx,
    (c) => {
      c.beginPath();
      c.arc(pelican.head.x, pelican.head.y, 14.8, 0, Math.PI * 2);
    },
    {
      fill: PALETTE.paleGreenish,
      hatchColor: '#5f748c',
      highlightColor: '#f28735',
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.0,
      hatchCount: 7,
      bounds: [pelican.head.x - 16, pelican.head.y - 16, 32, 32],
      seed: 6440,
    }
  );

  // Crest feather wisps
  pastelStroke(
    ctx,
    [
      [pelican.crest[0].x, pelican.crest[0].y],
      [pelican.crest[1].x, pelican.crest[1].y],
    ],
    { color: PALETTE.inkIndigo, width: 2.9, alpha: 0.92, jitter: 0.5, passes: 1, seed: 6442 }
  );
  pastelStroke(
    ctx,
    [
      [pelican.crest[0].x - 1, pelican.crest[0].y + 4],
      [pelican.crest[2].x, pelican.crest[2].y],
    ],
    { color: PALETTE.burntOrange, width: 2.3, alpha: 0.85, jitter: 0.5, passes: 1, seed: 6443 }
  );

  // Hilariously calm, heavy-lidded, utterly unbothered deadpan eye!
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.save();
  ctx.fillStyle = '#f6eed9';
  ctx.strokeStyle = PALETTE.inkIndigo;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#101526';
  ctx.beginPath();
  ctx.arc(ex + 1.2, ey + 0.3, 2.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sulfurBright;
  ctx.beginPath();
  ctx.arc(ex + 1.9, ey - 0.5, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Half-lowered serene flat eyelid = peak unbothered deadpan contrast!
  ctx.fillStyle = '#cfd0b6';
  ctx.beginPath();
  ctx.arc(ex, ey, 4.7, Math.PI * 1.04, Math.PI * 1.96);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.inkIndigo;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ex - 5.4, ey - 1.2);
  ctx.lineTo(ex + 5.4, ey - 1.0);
  ctx.stroke();
  ctx.restore();

  // 11. Near Wing gripping handlebar
  pastelShape(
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
      fill: '#d5d5be',
      hatchColor: '#3a506e',
      highlightColor: PALETTE.burntOrange,
      outline: PALETTE.inkIndigo,
      outlineWidth: 3.0,
      hatchAngle: 0.25,
      hatchCount: 10,
      bounds: [pelican.wingNear.root.x - 20, pelican.wingNear.root.y - 14, 60, 42],
      seed: 6450,
    }
  );

  pastelStroke(
    ctx,
    [
      [pelican.wingNear.root.x - 11, pelican.wingNear.root.y + 7],
      [pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 9],
    ],
    { color: PALETTE.fjordIndigo, width: 2.9, alpha: 0.88, jitter: 0.6, passes: 1, seed: 6455 }
  );
  pastelStroke(
    ctx,
    [
      [pelican.wingNear.root.x - 4, pelican.wingNear.root.y + 2],
      [pelican.wingNear.mid.x + 2, pelican.wingNear.mid.y + 5],
    ],
    { color: PALETTE.burntOrange, width: 2.5, alpha: 0.78, jitter: 0.6, passes: 1, seed: 6456 }
  );

  // 12. Near Leg + Near Crank & Pedal on top
  drawMunchLeg(pelican.legNear, false, 6470);
  pastelStroke(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalNear.x, bike.pedalNear.y],
    ],
    { color: PALETTE.inkIndigo, width: 4.2, alpha: 0.94, jitter: 0.5, passes: 1, seed: 6480 }
  );
  ctx.fillStyle = PALETTE.bridgeDark;
  ctx.strokeStyle = PALETTE.inkIndigo;
  ctx.lineWidth = 1.6;
  ctx.fillRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.2, 13, 4.4);
  ctx.strokeRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.2, 13, 4.4);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Top-Left Expressionist Deep-Indigo & Blood-Red Wooden-Plaque Era Title Card
// ---------------------------------------------------------------------------

function drawMunchTitleCard(ctx, localT) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const cnFont = '700 31px "Songti SC", "STSong", "Hiragino Sans GB", serif';
  const enFont = 'italic 600 17px "Georgia", "Bodoni 72", serif';
  const eraFont = '600 15px "Menlo", "PingFang SC", sans-serif';

  ctx.save();
  ctx.globalAlpha = fadeIn;

  ctx.font = cnFont;
  const cnW = ctx.measureText(META.cn).width;
  ctx.font = enFont;
  const enW = ctx.measureText(META.en).width;
  ctx.font = eraFont;
  const eraW = ctx.measureText(META.era).width;

  const padX = 22;
  const padY = 14;
  const cardW = Math.max(cnW + 58, enW + 24, eraW + 24) + padX * 2;
  const cardH = 104;

  const slideX = (1 - fadeIn) * -14;
  ctx.translate(38 + slideX, 34);

  // Soft dark gallery plaque shadow
  ctx.save();
  ctx.fillStyle = 'rgba(12, 8, 16, 0.46)';
  ctx.beginPath();
  ctx.roundRect(4, 6, cardW, cardH, 6);
  ctx.fill();
  ctx.restore();

  // Deep fjord-indigo & dark twilight wooden plaque backing
  const bgGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  bgGrad.addColorStop(0, 'rgba(18, 25, 46, 0.94)');
  bgGrad.addColorStop(0.65, 'rgba(32, 23, 44, 0.93)');
  bgGrad.addColorStop(1, 'rgba(56, 25, 22, 0.93)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 6);
  ctx.fill();

  // Subtle horizontal brushed-wood grain lines inside plaque
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 6);
  ctx.clip();
  ctx.strokeStyle = 'rgba(227, 109, 45, 0.12)';
  ctx.lineWidth = 1.4;
  for (let gy = 10; gy < cardH; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.quadraticCurveTo(cardW * 0.5, gy + (gy % 28 === 10 ? 3 : -3), cardW, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Outer warm burnt-umber wooden plaque border + inner sulfur hairline
  ctx.strokeStyle = '#9e562e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 6);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(242, 190, 73, 0.36)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.roundRect(3.5, 3.5, cardW - 7, cardH - 7, 4);
  ctx.stroke();

  // Thick blood-red left Expressionist accent bar with fiery orange highlight
  ctx.fillStyle = PALETTE.bloodRed;
  ctx.beginPath();
  ctx.roundRect(0, 0, 8, cardH, [6, 0, 0, 6]);
  ctx.fill();
  ctx.fillStyle = PALETTE.burntOrange;
  ctx.fillRect(6, 2, 2.2, cardH - 4);

  // Era index numeral ("13")
  ctx.font = '700 15px "Menlo", monospace';
  ctx.fillStyle = PALETTE.sulfurYellow;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(String(META.index).padStart(2, '0'), padX + 2, padY + 9);

  // Chinese title ("蒙克《呐喊》")
  ctx.font = cnFont;
  ctx.fillStyle = '#f8efe0';
  ctx.fillText(META.cn, padX + 36, padY);

  // English title ("The Scream")
  ctx.font = enFont;
  ctx.fillStyle = '#f0cc8b';
  ctx.fillText(META.en, padX + 36, padY + 41);

  // Date ("1893")
  ctx.font = eraFont;
  ctx.fillStyle = '#e5a166';
  ctx.fillText(META.era, padX + 36, padY + 65);

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Scene Export
// ---------------------------------------------------------------------------

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;
    const beatPulse = beat ? beat.beatPulse : 0;

    // Compute bystander emotional reaction & scream shockwave envelope
    const bystander = getBystanderState(localT, globalT);
    const approxMouthX = 638 + lerp(-6, 12, bystander.scream) + 2;
    const approxMouthY = 742 + lerp(-255, -264, bystander.scream) + bystander.jumpY * 1.08 + 18;

    // 1. Baked 1893 raw cardboard ground
    const cardboard = getCardboardBase(renderScale);
    ctx.drawImage(cardboard, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Dynamic undulating blood-red / burnt-orange / sulfur-yellow / twilight-violet sky
    drawExpressionistSky(ctx, globalT, bystander.scream, beatPulse, approxMouthX, approxMouthY);

    // 3. Baked swirling deep-indigo Oslo fjord & curved dark shoreline hills
    const fjordHills = getFjordHillsLayer(renderScale);
    ctx.drawImage(fjordHills, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 4. Dynamic shimmering fjord reflections, 2 tiny dark sailboats & Bar-2 painterly shockwaves!
    drawFjordDynamicsAndShockwaves(ctx, globalT, bystander.scream, beatPulse, approxMouthX, approxMouthY);

    // 5. Baked Expressionist diagonal wooden boardwalk bridge & railings (aligned to ROAD_Y = 790!)
    const bridge = getBridgeLayer(renderScale);
    ctx.drawImage(bridge, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 6. Two distant top-hatted silhouette strollers at the far left end of the bridge
    drawDistantStrollers(ctx, globalT, bystander.scream);

    // 7. CORE GAG: Pale Expressionist bystander transforming from calm rail-leaner into THE SCREAM!
    const { mouthX, mouthY } = drawScreamBystander(
      ctx,
      globalT,
      localT,
      pelicanLocalX,
      bystander,
      beatPulse
    );

    // Subtle foreground chalky acoustic breath arcs right above/beside screaming mouth
    if (bystander.scream > 0.14) {
      ctx.save();
      for (let k = 0; k < 2; k++) {
        const p = (globalT * 2.0 + k * 0.5) % 1;
        const rad = 28 + p * 76;
        const alpha = Math.sin(p * Math.PI) * bystander.scream * 0.42;
        ctx.strokeStyle = k === 0 ? PALETTE.sulfurBright : PALETTE.burntOrange;
        ctx.lineWidth = 3.2 * (1 - p * 0.4);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(mouthX, mouthY, rad, rad * 0.88, 0, -Math.PI * 0.92, -Math.PI * 0.12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Era-native Expressionist Pelican & Bicycle riding calmly along ROAD_Y = 790
    if (pelicanLocalX > -260 && pelicanLocalX < PANEL_SIZE + 260) {
      const pose = computePelicanPose(globalT, { scale: 1.24 });
      drawMunchPelican(ctx, pose, pelicanLocalX, ROAD_Y, globalT);
    }

    // 9. Unifying 1893 cardboard tooth & dry-pastel grain overlay + subtle edge vignette
    const toothOverlay = getCardboardToothOverlay(renderScale);
    ctx.drawImage(toothOverlay, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 10. Top-left deep indigo & blood-red Expressionist wooden-plaque Era Title Card
    drawMunchTitleCard(ctx, localT);
  },
};
