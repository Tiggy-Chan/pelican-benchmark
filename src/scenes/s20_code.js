/**
 * Scene 20: 代码美学 · Code Aesthetics · SVG (2020s, LLM Era Pelican Benchmark Finale)
 * Time span: 119.0 – 125.0 s (3 bars @ 120 BPM)
 *
 * The crown-jewel finale of 《鹈鹕测试》:
 * An ultra-clean obsidian dark IDE workspace paired with a precision architectural
 * vector preview canvas. Authentic syntax-highlighted SVG source code types out smoothly
 * line-by-line on the left while the cycling pelican & bicycle construct stroke-by-stroke
 * in exact synchronization — entering across Frame 19->20 as a luminous cyan blueprint
 * wireframe, flashing true mathematical Bézier anchor nodes and C1/C2 tangent handles
 * along live rig curves, and blooming into the single most refined multi-layered studio
 * vector illustration in the entire 20-era film.
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeOutCubic,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, drawEraTitleCard } from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[19];

const PALETTE = {
  bg: '#0d1017',
  chrome: '#141925',
  paneBg: 'rgba(15, 20, 31, 0.91)',
  border: '#232d40',
  borderBright: '#334460',
  cyan: '#69c8ff',
  sky: '#38bdf8',
  mint: '#5eead4',
  violet: '#c084fc',
  gold: '#fbbf24',
  amber: '#f59e0b',
  emerald: '#4ade80',
  coral: '#fb7185',
  textMain: '#e2e8f0',
  textDim: '#64748b',
  comment: '#5e7390',
  tag: '#5eead4',
  attr: '#69c8ff',
  str: '#fbbf24',
  num: '#c084fc',
  punct: '#7c8ea8',
};

// Layout geometry constants inside [0, 1000] x [0, 1000]
const LAYOUT = {
  topBarH: 34,
  bottomBarY: 964,
  paneX: 26,
  paneY: 166,
  paneW: 372, // x = 26..398
  paneH: 768, // y = 166..934
  dividerX: 408,
  previewX: 409,
  previewW: 567,
  gutterX: 62,
  codeX: 71,
  codeStartY: 204,
  lineH: 18.2,
  consoleY: 814,
};

/**
 * 30 authentic, syntax-tokenized SVG source lines synced to the progressive vector build.
 * Each line is <= 43 characters so it sits comfortably inside the left code pane.
 * Tokens: [type, text] where type in: 'cm' | 'pn' | 'tg' | 'at' | 'st' | 'nm' | 'tx'
 */
const SVG_CODE_LINES = [
  // Block 0: Header & Road Axis (lines 0..2) -> localT 0.00..0.34s
  {
    t0: -0.18,
    t1: 0.04,
    group: 'init',
    tokens: [['cm', '<!-- Pelican Benchmark · 4K Vector -->']],
  },
  {
    t0: 0.0,
    t1: 0.16,
    group: 'init',
    tokens: [
      ['pn', '<'],
      ['tg', 'svg'],
      ['tx', ' '],
      ['at', 'viewBox'],
      ['pn', '='],
      ['st', '"0 0 1000 1000"'],
      ['pn', '>'],
    ],
  },
  {
    t0: 0.16,
    t1: 0.34,
    group: 'road',
    tokens: [
      ['tx', '  '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"road-axis"'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M0,790 H1000"'],
      ['pn', '/>'],
    ],
  },

  // Block 1: Bicycle Wheels & Spokes (lines 3..7) -> localT 0.34..1.00s
  {
    t0: 0.34,
    t1: 0.46,
    group: 'wheels',
    tokens: [
      ['tx', '  '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"bicycle-wheels"'],
      ['pn', '>'],
    ],
  },
  {
    t0: 0.46,
    t1: 0.62,
    group: 'wheels',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'circle'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"rear"'],
      ['tx', ' '],
      ['at', 'cx'],
      ['pn', '='],
      ['nm', '"-58"'],
      ['tx', ' '],
      ['at', 'r'],
      ['pn', '='],
      ['nm', '"36"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 0.62,
    t1: 0.78,
    group: 'wheels',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'circle'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"front"'],
      ['tx', ' '],
      ['at', 'cx'],
      ['pn', '='],
      ['nm', '"58"'],
      ['tx', ' '],
      ['at', 'r'],
      ['pn', '='],
      ['nm', '"36"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 0.78,
    t1: 0.92,
    group: 'wheels',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"spokes-alloy"'],
      ['tx', ' '],
      ['at', 'n'],
      ['pn', '='],
      ['nm', '"12"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 0.92,
    t1: 1.0,
    group: 'wheels',
    tokens: [
      ['tx', '  '],
      ['pn', '</'],
      ['tg', 'g'],
      ['pn', '>'],
    ],
  },

  // Block 2: Diamond Frame, Drivetrain, Saddle & Bell (lines 8..14) -> localT 1.00..1.84s
  {
    t0: 1.0,
    t1: 1.12,
    group: 'frame',
    tokens: [
      ['tx', '  '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"diamond-frame"'],
      ['tx', ' '],
      ['at', 'fill'],
      ['pn', '='],
      ['st', '"none"'],
      ['pn', '>'],
    ],
  },
  {
    t0: 1.12,
    t1: 1.26,
    group: 'frame',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M-58,-36 L-6,-36 -24,-88 Z"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 1.26,
    t1: 1.4,
    group: 'frame',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M-24,-88 L35,-92 L-6,-36"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 1.4,
    t1: 1.52,
    group: 'frame',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"fork"'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M35,-92 L58,-36"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 1.52,
    t1: 1.64,
    group: 'frame',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"drivetrain"'],
      ['tx', ' '],
      ['at', 'teeth'],
      ['pn', '='],
      ['nm', '"18"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 1.64,
    t1: 1.76,
    group: 'frame',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"saddle-bell"'],
      ['tx', ' '],
      ['at', 'rx'],
      ['pn', '='],
      ['nm', '"15"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 1.76,
    t1: 1.84,
    group: 'frame',
    tokens: [
      ['tx', '  '],
      ['pn', '</'],
      ['tg', 'g'],
      ['pn', '>'],
    ],
  },

  // Block 3: Pelican Torso, Tail, S-Neck & IK Legs (lines 15..19) -> localT 1.84..2.66s
  {
    t0: 1.84,
    t1: 1.98,
    group: 'body',
    tokens: [
      ['tx', '  '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"pelican-body"'],
      ['pn', '>'],
    ],
  },
  {
    t0: 1.98,
    t1: 2.14,
    group: 'body',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"legs-2bone-ik"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 2.14,
    t1: 2.3,
    group: 'body',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"tail-plumes"'],
      ['tx', ' '],
      ['at', 'n'],
      ['pn', '='],
      ['nm', '"4"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 2.3,
    t1: 2.48,
    group: 'body',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"torso"'],
      ['tx', ' '],
      ['at', 'fill'],
      ['pn', '='],
      ['nm', '"url(#pearl)"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 2.48,
    t1: 2.66,
    group: 'body',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"s-neck"'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M4,-130 C..."'],
      ['pn', '/>'],
    ],
  },

  // Block 4: Layered 2-Bone IK Wings (lines 20..23) -> localT 2.66..3.32s
  {
    t0: 2.66,
    t1: 2.82,
    group: 'wings',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'g'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"wings-2bone-ik"'],
      ['pn', '>'],
    ],
  },
  {
    t0: 2.82,
    t1: 3.02,
    group: 'wings',
    tokens: [
      ['tx', '      '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"wing-coverts"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 3.02,
    t1: 3.22,
    group: 'wings',
    tokens: [
      ['tx', '      '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"primaries"'],
      ['tx', ' '],
      ['at', 'fill'],
      ['pn', '='],
      ['nm', '"#1e293b"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 3.22,
    t1: 3.32,
    group: 'wings',
    tokens: [
      ['tx', '    '],
      ['pn', '</'],
      ['tg', 'g'],
      ['pn', '>'],
    ],
  },

  // Block 5: Head, Crown Crest, Hooked Bill & Gular Pouch (lines 24..29) -> localT 3.32..4.26s
  {
    t0: 3.32,
    t1: 3.5,
    group: 'head',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'circle'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"head"'],
      ['tx', ' '],
      ['at', 'r'],
      ['pn', '='],
      ['nm', '"14.5"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 3.5,
    t1: 3.7,
    group: 'head',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"upper-bill"'],
      ['tx', ' '],
      ['at', 'fill'],
      ['pn', '='],
      ['nm', '"#f59e0b"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 3.7,
    t1: 3.96,
    group: 'pouch',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'path'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"gular-pouch"'],
      ['tx', ' '],
      ['at', 'd'],
      ['pn', '='],
      ['st', '"M29,-171 C..."'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 3.96,
    t1: 4.1,
    group: 'head',
    tokens: [
      ['tx', '    '],
      ['pn', '<'],
      ['tg', 'circle'],
      ['tx', ' '],
      ['at', 'id'],
      ['pn', '='],
      ['st', '"eye"'],
      ['tx', ' '],
      ['at', 'r'],
      ['pn', '='],
      ['nm', '"4.2"'],
      ['pn', '/>'],
    ],
  },
  {
    t0: 4.1,
    t1: 4.18,
    group: 'close',
    tokens: [
      ['tx', '  '],
      ['pn', '</'],
      ['tg', 'g'],
      ['pn', '>'],
    ],
  },
  {
    t0: 4.18,
    t1: 4.26,
    group: 'close',
    tokens: [
      ['pn', '</'],
      ['tg', 'svg'],
      ['pn', '>'],
    ],
  },
];

// Precompute plain text lengths for deterministic typing cursor math
const CODE_LINES_META = SVG_CODE_LINES.map((line) => {
  const fullText = line.tokens.map((t) => t[1]).join('');
  return { ...line, fullText, len: fullText.length };
});

const TOKEN_COLORS = {
  cm: PALETTE.comment,
  pn: PALETTE.punct,
  tg: PALETTE.tag,
  at: PALETTE.attr,
  st: PALETTE.str,
  nm: PALETTE.num,
  tx: PALETTE.textMain,
};

/**
 * Compute progressive stroke trace (0..1), studio fill crossfade (0..1),
 * and shimmering Bézier handle visibility (0..1) for a synced construction window.
 */
function stageCurve(localT, tStart, tTraceEnd, tFillEnd, tHandleFadeEnd) {
  const trace = easeOutCubic(clamp((localT - tStart) / Math.max(0.05, tTraceEnd - tStart), 0, 1));
  const fill = smoothstep(tTraceEnd - 0.14, tFillEnd, localT);
  const handleIn = smoothstep(tStart - 0.08, tStart + 0.18, localT);
  const handleOut = 1 - smoothstep(tFillEnd + 0.08, tHandleFadeEnd, localT);
  const handles = clamp(handleIn * handleOut, 0, 1);
  return { trace, fill, handles };
}

/**
 * Draw a progressive cyan vector stroke on the current path.
 */
function strokeProgressive(ctx, totalLen, trace, { color = PALETTE.cyan, width = 1.6, alpha = 0.92 } = {}) {
  if (trace <= 0.004) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.globalAlpha = alpha;
  if (trace < 0.996) {
    const drawn = Math.max(1, totalLen * trace);
    ctx.setLineDash([drawn, totalLen + 60]);
    ctx.lineDashOffset = 0;
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw precision vector drafting Bézier anchor squares + cyan tangent control handles,
 * with optional micro coordinate tag (e.g. 'C1', 'C2').
 */
function drawBezierHandle(
  ctx,
  anchor,
  ctrl,
  alpha,
  { accent = PALETTE.sky, handleColor = PALETTE.mint, label = null } = {}
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  // Tangent control lever line
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(anchor.x, anchor.y);
  ctx.lineTo(ctrl.x, ctrl.y);
  ctx.stroke();

  // Anchor square node (white-filled crisp CAD square with cyan border)
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.rect(anchor.x - 2.3, anchor.y - 2.3, 4.6, 4.6);
  ctx.fill();
  ctx.stroke();

  // Tangent handle circle tip (glowing mint/gold ring with obsidian center)
  ctx.fillStyle = '#0d1017';
  ctx.strokeStyle = handleColor;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(ctrl.x, ctrl.y, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Optional tiny CAD control-point label (C1 / C2)
  if (label) {
    ctx.font = '600 6.8px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = handleColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(label, ctrl.x, ctrl.y + 4.5);
  }

  ctx.restore();
}

/**
 * Draw a standalone vector anchor node (for polygon/line joints like diamond frame vertices).
 */
function drawAnchorNode(ctx, pt, alpha, color = PALETTE.sky) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.rect(pt.x - 2.1, pt.y - 2.1, 4.2, 4.2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a glowing drawing-head spark at the live endpoint of a progressive stroke.
 */
function drawPenSpark(ctx, x, y, intensity) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = intensity;
  const g = ctx.createRadialGradient(x, y, 0.5, x, y, 10.5);
  g.addColorStop(0, 'rgba(240, 249, 255, 0.98)');
  g.addColorStop(0.32, 'rgba(105, 200, 255, 0.76)');
  g.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Sample a point on a cubic Bézier curve at parameter t in [0, 1].
 */
function sampleCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * p1.y + 3 * mt * t2 * p2.y + t2 * t * p3.y,
  };
}

/**
 * Bake the static dark IDE obsidian shell, precision architectural blueprint grid,
 * subtle drafting geometry arcs, rulers, pane chrome, and continuous ROAD_Y = 790 axis.
 */
function getIdeBackdrop(renderScale) {
  return bakeLayer('s20_code_ide_backdrop_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    // 1. Deep obsidian IDE background with subtle cool atmospheric gradient
    const bgGrad = ctx.createLinearGradient(0, 0, w, h);
    bgGrad.addColorStop(0, '#0c1018');
    bgGrad.addColorStop(0.55, '#0e141f');
    bgGrad.addColorStop(1, '#090c12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle deep studio ambient bloom over the right preview stage
    const stageGlow = ctx.createRadialGradient(705, 560, 40, 705, 560, 430);
    stageGlow.addColorStop(0, 'rgba(30, 62, 104, 0.24)');
    stageGlow.addColorStop(0.55, 'rgba(18, 36, 65, 0.11)');
    stageGlow.addColorStop(1, 'rgba(13, 16, 23, 0)');
    ctx.fillStyle = stageGlow;
    ctx.fillRect(LAYOUT.previewX, LAYOUT.topBarH, LAYOUT.previewW + 24, LAYOUT.bottomBarY - LAYOUT.topBarH);

    // 2. Right Preview Stage: architectural blueprint dot-grid, golden drafting arcs & coordinate lines
    ctx.save();
    ctx.beginPath();
    ctx.rect(LAYOUT.previewX, LAYOUT.topBarH + 20, w - LAYOUT.previewX - 24, LAYOUT.bottomBarY - LAYOUT.topBarH - 22);
    ctx.clip();

    // Subtle 100px major coordinate hairlines
    ctx.strokeStyle = 'rgba(105, 200, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 500; x <= 900; x += 100) {
      ctx.moveTo(x + 0.5, LAYOUT.topBarH + 20);
      ctx.lineTo(x + 0.5, LAYOUT.bottomBarY);
    }
    for (let y = 100; y <= 900; y += 100) {
      ctx.moveTo(LAYOUT.previewX, y + 0.5);
      ctx.lineTo(w - 24, y + 0.5);
    }
    ctx.stroke();

    // Whisper-quiet Swiss architectural drafting compass arcs centered on the preview stage
    ctx.strokeStyle = 'rgba(105, 200, 255, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(700, 620, 210, -Math.PI * 0.92, -Math.PI * 0.08);
    ctx.stroke();
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(700, 620, 290, -Math.PI * 0.88, -Math.PI * 0.12);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp 20px micro dot-grid
    ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
    for (let x = 420; x <= 960; x += 20) {
      for (let y = 80; y <= 940; y += 20) {
        if (x % 100 === 0 && y % 100 === 0) continue;
        ctx.fillRect(x - 0.65, y - 0.65, 1.3, 1.3);
      }
    }

    // Precision '+' crosshairs on 100px intersections
    ctx.strokeStyle = 'rgba(105, 200, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 500; x <= 900; x += 100) {
      for (let y = 100; y <= 900; y += 100) {
        ctx.moveTo(x - 4, y + 0.5);
        ctx.lineTo(x + 4, y + 0.5);
        ctx.moveTo(x + 0.5, y - 4);
        ctx.lineTo(x + 0.5, y + 4);
      }
    }
    ctx.stroke();

    // Subtle Swiss spec-sheet watermark caption in upper-left of preview canvas
    ctx.font = '600 9.5px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('CANVAS  1000 × 1000  ·  GRID 20px', LAYOUT.previewX + 18, LAYOUT.topBarH + 34);
    ctx.fillStyle = 'rgba(105, 200, 255, 0.28)';
    ctx.fillText('BASELINE  y = 790.0  (CONTINUOUS)', LAYOUT.previewX + 18, LAYOUT.topBarH + 50);

    ctx.restore();

    // 3. Preview Coordinate Rulers (Top horizontal + Right vertical)
    ctx.save();
    // Top ruler strip
    ctx.fillStyle = 'rgba(17, 23, 35, 0.86)';
    ctx.fillRect(LAYOUT.previewX, LAYOUT.topBarH, w - LAYOUT.previewX, 20);
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.previewX, LAYOUT.topBarH + 20.5);
    ctx.lineTo(w, LAYOUT.topBarH + 20.5);
    ctx.stroke();

    // Top ruler ticks & labels
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
    ctx.fillStyle = '#64748b';
    ctx.font = '500 9.5px "Menlo", "SF Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    for (let x = 420; x <= 960; x += 20) {
      const major = x % 100 === 0;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, LAYOUT.topBarH + (major ? 5 : 13));
      ctx.lineTo(x + 0.5, LAYOUT.topBarH + 20);
      ctx.stroke();
      if (major) {
        ctx.fillText(String(x), x + 4, LAYOUT.topBarH + 4);
      }
    }

    // Right vertical ruler strip
    const vrX = w - 24;
    ctx.fillStyle = 'rgba(17, 23, 35, 0.86)';
    ctx.fillRect(vrX, LAYOUT.topBarH + 20, 24, LAYOUT.bottomBarY - LAYOUT.topBarH - 20);
    ctx.strokeStyle = PALETTE.border;
    ctx.beginPath();
    ctx.moveTo(vrX + 0.5, LAYOUT.topBarH + 20);
    ctx.lineTo(vrX + 0.5, LAYOUT.bottomBarY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    for (let y = 80; y <= 940; y += 20) {
      const major = y % 100 === 0;
      ctx.beginPath();
      ctx.moveTo(vrX, y + 0.5);
      ctx.lineTo(vrX + (major ? 10 : 5), y + 0.5);
      ctx.stroke();
      if (major) {
        ctx.save();
        ctx.translate(vrX + 18, y + 3);
        ctx.rotate(Math.PI * 0.5);
        ctx.fillStyle = '#64748b';
        ctx.font = '500 8.5px "Menlo", "SF Mono", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(y), 0, 0);
        ctx.restore();
      }
    }

    // Special cyan marker on vertical ruler right at ROAD_Y = 790
    ctx.fillStyle = PALETTE.sky;
    ctx.beginPath();
    ctx.moveTo(vrX, ROAD_Y);
    ctx.lineTo(vrX + 7, ROAD_Y - 4);
    ctx.lineTo(vrX + 7, ROAD_Y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Vertical Pane Divider (x = 408)
    ctx.save();
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.dividerX + 0.5, LAYOUT.topBarH);
    ctx.lineTo(LAYOUT.dividerX + 0.5, LAYOUT.bottomBarY);
    ctx.stroke();

    // Minimal splitter grip dots
    ctx.fillStyle = '#36455e';
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.arc(LAYOUT.dividerX + 0.5, 500 + k * 7, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Left Code Editor Pane Container (x = 26..398, y = 166..934)
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = PALETTE.paneBg;
    ctx.beginPath();
    ctx.roundRect(LAYOUT.paneX, LAYOUT.paneY, LAYOUT.paneW, LAYOUT.paneH, 8);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Crisp outer border & delicate top specular hairline
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 197, 255, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.paneX + 8, LAYOUT.paneY + 1);
    ctx.lineTo(LAYOUT.paneX + LAYOUT.paneW - 8, LAYOUT.paneY + 1);
    ctx.stroke();

    // Code pane breadcrumb subheader (y = 166..193)
    ctx.fillStyle = 'rgba(22, 29, 43, 0.88)';
    ctx.beginPath();
    ctx.roundRect(LAYOUT.paneX + 1, LAYOUT.paneY + 1, LAYOUT.paneW - 2, 26, [7, 7, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(35, 45, 64, 0.9)';
    ctx.beginPath();
    ctx.moveTo(LAYOUT.paneX, LAYOUT.paneY + 27.5);
    ctx.lineTo(LAYOUT.paneX + LAYOUT.paneW, LAYOUT.paneY + 27.5);
    ctx.stroke();

    ctx.font = '500 10.5px "Menlo", "SF Mono", monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748b';
    ctx.fillText('vector  ›  benchmark  ›  ', LAYOUT.paneX + 13, LAYOUT.paneY + 14.5);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('pelican.svg', LAYOUT.paneX + 178, LAYOUT.paneY + 14.5);

    // Line-number gutter vertical separator (stops cleanly above ROAD_Y gap)
    ctx.strokeStyle = 'rgba(51, 68, 96, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.gutterX + 0.5, LAYOUT.paneY + 28);
    ctx.lineTo(LAYOUT.gutterX + 0.5, 766);
    ctx.stroke();

    // Integrated Validator Console sub-pane below ROAD_Y (y = 814..934)
    ctx.fillStyle = 'rgba(11, 15, 24, 0.74)';
    ctx.beginPath();
    ctx.roundRect(
      LAYOUT.paneX + 1,
      LAYOUT.consoleY,
      LAYOUT.paneW - 2,
      LAYOUT.paneY + LAYOUT.paneH - LAYOUT.consoleY - 1,
      [0, 0, 7, 7]
    );
    ctx.fill();

    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.paneX, LAYOUT.consoleY + 0.5);
    ctx.lineTo(LAYOUT.paneX + LAYOUT.paneW, LAYOUT.consoleY + 0.5);
    ctx.stroke();

    ctx.font = '700 9.5px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#64748b';
    ctx.textBaseline = 'top';
    ctx.fillText('OUTPUT  ·  BENCHMARK VALIDATOR', LAYOUT.paneX + 14, LAYOUT.consoleY + 8);
    ctx.restore();

    // 6. Continuous Luminous Blueprint Road Axis at ROAD_Y = 790 (edge-to-edge x = 0..1000!)
    ctx.save();
    // Soft ambient cyan sheen under the axis
    const roadGlow = ctx.createLinearGradient(0, ROAD_Y - 10, 0, ROAD_Y + 34);
    roadGlow.addColorStop(0, 'rgba(56, 189, 248, 0)');
    roadGlow.addColorStop(0.28, 'rgba(56, 189, 248, 0.14)');
    roadGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = roadGlow;
    ctx.fillRect(0, ROAD_Y - 10, w, 44);

    // Subtle crisp lower architectural ground baseline
    ctx.strokeStyle = 'rgba(105, 200, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_Y + 12.5);
    ctx.lineTo(w, ROAD_Y + 12.5);
    ctx.stroke();

    // Main luminous ROAD_Y = 790 axis connecting seamlessly at x=0 and x=1000
    const axisGrad = ctx.createLinearGradient(0, ROAD_Y, w, ROAD_Y);
    axisGrad.addColorStop(0, 'rgba(105, 200, 255, 0.78)');
    axisGrad.addColorStop(0.03, 'rgba(105, 200, 255, 0.44)');
    axisGrad.addColorStop(0.4, 'rgba(105, 200, 255, 0.46)');
    axisGrad.addColorStop(0.415, 'rgba(105, 200, 255, 0.88)');
    axisGrad.addColorStop(0.97, 'rgba(105, 200, 255, 0.88)');
    axisGrad.addColorStop(1, 'rgba(105, 200, 255, 0.78)');
    ctx.strokeStyle = axisGrad;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_Y);
    ctx.lineTo(w, ROAD_Y);
    ctx.stroke();

    // Precision coordinate ticks along ROAD_Y = 790
    ctx.font = '500 9.5px "Menlo", "SF Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    for (let x = 20; x <= 980; x += 20) {
      const isMajor = x % 200 === 0;
      const isMid = x % 100 === 0 && !isMajor;
      const tickH = isMajor ? 9 : isMid ? 6 : 3.5;
      const insideCodePane = x > LAYOUT.paneX && x < LAYOUT.paneX + LAYOUT.paneW;
      ctx.strokeStyle = isMajor
        ? insideCodePane
          ? 'rgba(105, 200, 255, 0.48)'
          : 'rgba(105, 200, 255, 0.78)'
        : insideCodePane
          ? 'rgba(105, 200, 255, 0.22)'
          : 'rgba(105, 200, 255, 0.36)';
      ctx.lineWidth = isMajor ? 1.2 : 0.9;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, ROAD_Y);
      ctx.lineTo(x + 0.5, ROAD_Y + tickH);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = insideCodePane ? 'rgba(148, 197, 255, 0.54)' : 'rgba(148, 197, 255, 0.82)';
        ctx.fillText(`x=${x}`, x, ROAD_Y + 11);
      }
    }
    ctx.restore();

    // 7. Top IDE Tab Bar Chrome (y = 0..34)
    ctx.save();
    ctx.fillStyle = PALETTE.chrome;
    ctx.fillRect(0, 0, w, LAYOUT.topBarH);
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.topBarH - 0.5);
    ctx.lineTo(w, LAYOUT.topBarH - 0.5);
    ctx.stroke();

    // Minimal neutral window dots (generic dark IDE chrome)
    const dotColors = ['#334155', '#3e4f68', '#4b5f7d'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = dotColors[i];
      ctx.beginPath();
      ctx.arc(18 + i * 14, 17, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active file tab: pelican_benchmark.svg
    const tabX = 66;
    const tabW = 228;
    ctx.fillStyle = '#1b2334';
    ctx.beginPath();
    ctx.roundRect(tabX, 4, tabW, LAYOUT.topBarH - 4, [6, 6, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Electric sky-blue active tab top accent line
    ctx.fillStyle = PALETTE.sky;
    ctx.fillRect(tabX + 2, 4, tabW - 4, 2);

    // Small geometric vector diamond glyph inside tab
    ctx.strokeStyle = PALETTE.mint;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tabX + 18, 14);
    ctx.lineTo(tabX + 23, 19);
    ctx.lineTo(tabX + 18, 24);
    ctx.lineTo(tabX + 13, 19);
    ctx.closePath();
    ctx.stroke();

    // Tab filename
    ctx.font = '600 12px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#f1f5f9';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('pelican_benchmark.svg', tabX + 32, 19.5);

    // Secondary pill badge: Live Preview · 4K Vector
    ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(310, 8, 186, 19, 9.5);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 10.5px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('Live Preview · 4K Vector', 333, 18);
    ctx.restore();

    // 8. Bottom IDE Status Bar Chrome (y = 964..1000) — generously spaced, zero overlap!
    ctx.save();
    ctx.fillStyle = '#111622';
    ctx.fillRect(0, LAYOUT.bottomBarY, w, h - LAYOUT.bottomBarY);
    ctx.strokeStyle = PALETTE.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, LAYOUT.bottomBarY + 0.5);
    ctx.lineTo(w, LAYOUT.bottomBarY + 0.5);
    ctx.stroke();

    // Left electric-blue mode pill
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, LAYOUT.bottomBarY + 1, 86, h - LAYOUT.bottomBarY - 1);
    ctx.font = '700 11px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('SVG 2.0', 43, LAYOUT.bottomBarY + 18);

    ctx.font = '500 11px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#7e93b0';
    ctx.textAlign = 'left';
    ctx.fillText('pelican_benchmark.svg', 102, LAYOUT.bottomBarY + 18);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#64748b';
    ctx.fillText('4K 60fps  ·  120 BPM', w - 20, LAYOUT.bottomBarY + 18);
    ctx.restore();

    // 9. Very subtle outer corner vignette for museum depth
    const vig = ctx.createRadialGradient(w * 0.54, h * 0.5, 360, w * 0.5, h * 0.5, 760);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(4, 6, 11, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  });
}

/**
 * Draw live syntax-highlighted SVG code typing character-by-character, line numbers,
 * active-line highlight, blinking cursor, top-bar Ln/Col counter, and Validator Console.
 */
function drawCodeEditor(ctx, localT, globalT, beatPulse) {
  ctx.save();

  // Pulsing live preview green indicator dot in top bar
  ctx.save();
  ctx.shadowColor = PALETTE.emerald;
  ctx.shadowBlur = 4 + beatPulse * 7;
  ctx.fillStyle = PALETTE.emerald;
  ctx.beginPath();
  ctx.arc(323, 17.5, 3.1 + beatPulse * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Compute current active line & visible characters per line
  let activeLineIdx = 0;
  let activeCol = 1;
  let activeLineY = LAYOUT.codeStartY;
  let typedCharsTotal = 0;
  const totalCharsAll = CODE_LINES_META.reduce((s, l) => s + l.len, 0);

  const lineFont = '500 11.1px "Menlo", "SF Mono", "Consolas", monospace';
  const italicFont = 'italic 500 11.1px "Menlo", "SF Mono", "Consolas", monospace';
  const numFont = '500 10.4px "Menlo", "SF Mono", monospace';

  ctx.textBaseline = 'middle';

  for (let i = 0; i < CODE_LINES_META.length; i++) {
    const line = CODE_LINES_META[i];
    const y = LAYOUT.codeStartY + i * LAYOUT.lineH;

    if (localT < line.t0) {
      ctx.font = numFont;
      ctx.fillStyle = 'rgba(71, 85, 105, 0.32)';
      ctx.textAlign = 'right';
      ctx.fillText(String(i + 1), LAYOUT.gutterX - 8, y);
      continue;
    }

    const p = clamp((localT - line.t0) / Math.max(0.02, line.t1 - line.t0), 0, 1);
    const visibleChars = Math.min(line.len, Math.ceil(p * line.len));
    typedCharsTotal += visibleChars;

    const isActive = localT >= line.t0 && (localT <= line.t1 || i === CODE_LINES_META.length - 1);
    if (localT >= line.t0) {
      activeLineIdx = i;
      activeCol = visibleChars + 1;
      activeLineY = y;
    }

    // Active line soft luminous highlight band
    if (isActive && localT < 4.38) {
      ctx.fillStyle = 'rgba(105, 200, 255, 0.085)';
      ctx.fillRect(LAYOUT.paneX + 1, y - LAYOUT.lineH * 0.5, LAYOUT.paneW - 2, LAYOUT.lineH);
      ctx.fillStyle = PALETTE.sky;
      ctx.fillRect(LAYOUT.paneX + 1, y - LAYOUT.lineH * 0.5, 2.5, LAYOUT.lineH);
    }

    // Line number
    ctx.font = numFont;
    ctx.fillStyle = isActive && localT < 4.38 ? '#93c5fd' : '#4b5c76';
    ctx.textAlign = 'right';
    ctx.fillText(String(i + 1), LAYOUT.gutterX - 8, y);

    // Syntax-highlighted tokens clipped cleanly to visibleChars
    let remain = visibleChars;
    let cursorX = LAYOUT.codeX;
    ctx.textAlign = 'left';

    for (const [tokType, tokText] of line.tokens) {
      if (remain <= 0) break;
      const slice = remain >= tokText.length ? tokText : tokText.slice(0, remain);
      remain -= slice.length;

      ctx.font = tokType === 'cm' ? italicFont : lineFont;
      ctx.fillStyle = TOKEN_COLORS[tokType] || PALETTE.textMain;
      ctx.fillText(slice, cursorX, y);
      cursorX += ctx.measureText(slice).width;
    }

    // Blinking cyan typing cursor at end of active line
    if (isActive && (localT < 4.35 || i === CODE_LINES_META.length - 1)) {
      const blinkOn = localT < 4.26 ? true : Math.sin(globalT * 6.5) > -0.15;
      if (blinkOn) {
        ctx.save();
        ctx.shadowColor = PALETTE.sky;
        ctx.shadowBlur = 7;
        ctx.fillStyle = PALETTE.cyan;
        ctx.fillRect(cursorX + 1.5, y - 6.8, 2.2, 13.6);
        ctx.restore();
      }
    }
  }

  // Live top-bar cursor telemetry (Ln XX, Col YY · SVG 2.0)
  ctx.font = '500 11px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#8fa4c2';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `Ln ${activeLineIdx + 1}, Col ${activeCol}  ·  UTF-8  ·  SVG 2.0`,
    PANEL_SIZE - 18,
    LAYOUT.topBarH * 0.5 + 0.5
  );

  // Live byte readout on code pane breadcrumb right edge
  const kb = ((typedCharsTotal / Math.max(1, totalCharsAll)) * 2.48).toFixed(2);
  ctx.font = '500 10px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#5f7494';
  ctx.fillText(`${kb} KB`, LAYOUT.paneX + LAYOUT.paneW - 12, LAYOUT.paneY + 14.5);

  // Validator Console Output (y = 814..934)
  const logs = [
    { t: 1.58, tag: 'bicycle-rig', detail: 'ok (2 wheels · 12 spokes)' },
    { t: 2.75, tag: 'pelican-ik ', detail: 'ok (2-bone wings & legs)' },
    { t: 3.92, tag: 'bezier-mesh', detail: 'ok (0 overlap · C³ smooth)' },
  ];

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];
    const alpha = smoothstep(log.t, log.t + 0.22, localT);
    if (alpha <= 0.01) continue;
    const ly = LAYOUT.consoleY + 31 + i * 16;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '600 10.3px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = PALETTE.mint;
    ctx.fillText('▸', LAYOUT.paneX + 14, ly);
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(log.tag, LAYOUT.paneX + 26, ly);
    ctx.fillStyle = PALETTE.emerald;
    ctx.fillText(log.detail, LAYOUT.paneX + 112, ly);
    ctx.restore();
  }

  // Bottom glowing Emerald PASS chip at localT >= 4.2s!
  const passAlpha = smoothstep(4.18, 4.46, localT);
  if (passAlpha > 0.01) {
    const chipX = LAYOUT.paneX + 12;
    const chipY = 886;
    const chipW = LAYOUT.paneW - 24;
    const chipH = 34;

    ctx.save();
    ctx.globalAlpha = passAlpha;
    const glowBoost = 0.72 + beatPulse * 0.28;
    ctx.shadowColor = 'rgba(74, 222, 128, 0.38)';
    ctx.shadowBlur = 15 * glowBoost;
    ctx.fillStyle = 'rgba(20, 83, 45, 0.44)';
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.75)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(chipX, chipY, chipW, chipH, 6);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    ctx.font = '700 10.5px "Menlo", "SF Mono", monospace';
    ctx.fillStyle = '#86efac';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓ SVG Valid · Pelican Benchmark PASSED (100/100)', chipX + chipW * 0.5, chipY + chipH * 0.5 + 0.5);
    ctx.restore();
  }

  // Live bottom status bar center readout (concise, generous breathing room!)
  ctx.save();
  ctx.font = '500 11px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (localT >= 4.25) {
    ctx.fillStyle = PALETTE.emerald;
    ctx.fillText('✓ 24 Vector Paths · 0 Warnings · 100/100', 540, LAYOUT.bottomBarY + 18);
  } else {
    const pct = Math.round(clamp((localT / 4.25) * 100, 0, 100));
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText(`Synthesizing SVG paths... ${pct}%`, 540, LAYOUT.bottomBarY + 18);
  }
  ctx.restore();

  ctx.restore();
  return { activeLineY, activeLineIdx };
}

/**
 * Draw the minimal top-right Vector Inspector HUD inside the preview stage,
 * including live material color swatches lighting up as each vector fill activates!
 */
function drawVectorInspector(ctx, localT, pelicanLocalX, beatPulse) {
  const x = 736;
  const y = 66;
  const w = 224;
  const h = 114;

  const progress = clamp(localT / 4.25, 0, 1);
  const pathsDone = Math.round(progress * 24);
  const passed = localT >= 4.22;

  let stageLabel = 'Blueprint Wire';
  let stageColor = PALETTE.cyan;
  if (localT >= 4.22) {
    stageLabel = 'Studio Master';
    stageColor = PALETTE.emerald;
  } else if (localT >= 3.2) {
    stageLabel = 'Beak & Pouch';
    stageColor = PALETTE.gold;
  } else if (localT >= 1.85) {
    stageLabel = 'Bezier Plumage';
    stageColor = PALETTE.mint;
  } else if (localT >= 0.4) {
    stageLabel = 'Bicycle Rig';
    stageColor = PALETTE.sky;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(15, 21, 33, 0.86)';
  ctx.strokeStyle = passed ? 'rgba(74, 222, 128, 0.44)' : PALETTE.border;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.stroke();

  // Header row
  ctx.fillStyle = passed ? PALETTE.emerald : PALETTE.sky;
  ctx.beginPath();
  ctx.arc(x + 14, y + 15, 3 + beatPulse * 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 9.5px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('VECTOR INSPECTOR', x + 24, y + 15.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = stageColor;
  ctx.fillText(stageLabel, x + w - 12, y + 15.5);

  // Subtle divider
  ctx.strokeStyle = 'rgba(35, 45, 64, 0.9)';
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 28.5);
  ctx.lineTo(x + w - 10, y + 28.5);
  ctx.stroke();

  // Telemetry rows
  ctx.font = '500 10.5px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#64748b';
  ctx.fillText('PATHS', x + 12, y + 43);
  ctx.fillText('ORIGIN', x + 12, y + 62);
  ctx.fillText('FILLS', x + 12, y + 81);
  ctx.fillText('BENCH', x + 12, y + 100);

  // Path progress bar
  const barX = x + 64;
  const barY = y + 39;
  const barW = 94;
  ctx.fillStyle = 'rgba(51, 68, 96, 0.65)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = passed ? PALETTE.emerald : PALETTE.sky;
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(4, barW * progress), 7, 3.5);
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`${String(pathsDone).padStart(2, '0')}/24`, x + w - 12, y + 43);

  ctx.fillStyle = '#bae6fd';
  ctx.fillText(`x:${pelicanLocalX.toFixed(0)} y:790`, x + w - 12, y + 62);

  // Live Studio Material Swatches lighting up as bicycle/plumage/wing/pouch fills compile!
  const swatches = [
    { col: '#e11d48', t: 1.55 }, // Anodized Vermilion Frame
    { col: '#f8fafc', t: 2.55 }, // Pearlescent Plumage
    { col: '#334155', t: 3.15 }, // Slate-Navy Primaries
    { col: '#fbbf24', t: 3.78 }, // Luminous Golden Pouch
    { col: '#38bdf8', t: 0.75 }, // Cyan Alloy Hub Accent
  ];
  for (let i = 0; i < swatches.length; i++) {
    const sw = swatches[i];
    const lit = smoothstep(sw.t - 0.12, sw.t + 0.18, localT);
    const sx = x + w - 18 - (swatches.length - 1 - i) * 18;
    const sy = y + 81;
    ctx.fillStyle = lit > 0.05 ? sw.col : '#1e293b';
    ctx.globalAlpha = 0.25 + lit * 0.75;
    ctx.beginPath();
    ctx.arc(sx, sy, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = lit > 0.5 ? 'rgba(226, 232, 240, 0.55)' : 'rgba(71, 85, 105, 0.55)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  ctx.fillStyle = passed ? PALETTE.emerald : PALETTE.gold;
  ctx.font = '700 10.5px "Menlo", "SF Mono", monospace';
  ctx.fillText(passed ? '100/100 PASS' : `${Math.round(progress * 99)}/100`, x + w - 12, y + 100);

  ctx.restore();
}

/**
 * Subtle curved cyan code-to-canvas data thread linking the currently typing code line
 * to the pelican while it constructs (localT = 1.6..4.1s), then gracefully dissolving.
 */
function drawCodeToCanvasSignal(ctx, localT, activeLineY, pelicanLocalX, pose) {
  const signalAlpha = smoothstep(2.05, 2.55, localT) * (1 - smoothstep(3.85, 4.22, localT));
  if (signalAlpha <= 0.01) return;

  let targetLocal = { x: 0, y: -90 };
  if (localT < 2.65) targetLocal = pose.pelican.chest;
  else if (localT < 3.35) targetLocal = pose.pelican.wingNear.mid;
  else targetLocal = pose.pelican.pouchCtrl1;

  const sx = LAYOUT.paneX + LAYOUT.paneW;
  const sy = clamp(activeLineY, LAYOUT.codeStartY, 745);
  const tx = pelicanLocalX + targetLocal.x * pose.scale;
  const ty = ROAD_Y + targetLocal.y * pose.scale;

  if (tx <= sx + 26) return;

  const midX = lerp(sx, tx, 0.48);
  const p0 = { x: sx, y: sy };
  const p1 = { x: midX, y: sy };
  const p2 = { x: midX, y: ty };
  const p3 = { x: tx, y: ty };

  ctx.save();
  ctx.globalAlpha = signalAlpha * 0.52;
  ctx.strokeStyle = PALETTE.sky;
  ctx.lineWidth = 1.2;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp source node port on code pane right edge
  ctx.globalAlpha = signalAlpha * 0.92;
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(sx, sy, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Gliding cyan photon bead traveling smoothly along the Bezier thread
  const beadU = (localT * 1.85) % 1;
  const bead = sampleCubic(p0, p1, p2, p3, beadU);
  drawPenSpark(ctx, bead.x, bead.y, signalAlpha * 0.92);
  ctx.restore();
}

/**
 * Draw a whisper-clean SVG vector selection bounding box & dimension callouts around the
 * pelican during its Bar-2 drafting peak (localT = 1.8..4.05s), then dissolve completely
 * before heroT (4.8s) so the finished artwork shines pure and unobstructed!
 */
function drawDraftingSelectionBox(ctx, localT, pelicanLocalX, pose) {
  const boxAlpha = smoothstep(2.72, 3.05, localT) * (1 - smoothstep(3.88, 4.24, localT));
  if (boxAlpha <= 0.01) return;

  const s = pose.scale;
  const rawLeft = pelicanLocalX - 96 * s;
  const left = Math.max(LAYOUT.previewX + 6, rawLeft);
  const right = pelicanLocalX + 104 * s;
  const top = ROAD_Y - 196 * s;
  const bottom = ROAD_Y + 2;
  const bw = right - left;
  const bh = bottom - top;
  if (bw < 60) return;

  ctx.save();
  // Clip softly to preview stage so the selection marquee stays crisp inside preview canvas
  ctx.beginPath();
  ctx.rect(LAYOUT.previewX, LAYOUT.topBarH + 20, LAYOUT.previewW, LAYOUT.bottomBarY - LAYOUT.topBarH - 22);
  ctx.clip();

  ctx.globalAlpha = boxAlpha * 0.42;
  ctx.strokeStyle = PALETTE.sky;
  ctx.lineWidth = 1.0;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(left, top, bw, bh);
  ctx.setLineDash([]);

  // Crisp CAD corner squares
  ctx.globalAlpha = boxAlpha * 0.85;
  const corners = [
    [left, top],
    [right, top],
    [left, bottom],
    [right, bottom],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#0d1017';
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.2;
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.strokeRect(cx - 3, cy - 3, 6, 6);
  }

  // Micro dimension badge centered neatly above the top marquee border (never clipped!)
  const fullW = Math.round(200 * s);
  const pillText = `g#pelican-rig  ·  ${fullW} × ${Math.round(bh)}`;
  ctx.font = '600 9.5px "Menlo", "SF Mono", monospace';
  const tw = ctx.measureText(pillText).width + 14;
  const px = clamp((left + right) * 0.5 - tw * 0.5, LAYOUT.previewX + 10, PANEL_SIZE - 34 - tw);
  const py = top - 22;

  ctx.globalAlpha = boxAlpha * 0.88;
  ctx.fillStyle = 'rgba(14, 22, 36, 0.9)';
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(px, py, tw, 17, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#bae6fd';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, px + tw * 0.5, py + 8.5);
  ctx.restore();
}

/**
 * Draw a precision metallic bicycle tube with dark outer keyline, rich anodized crimson-vermilion
 * core, and crisp brushed-alloy specular top highlight.
 */
function drawMetallicTube(ctx, ax, ay, bx, by, width, fillAlpha) {
  if (fillAlpha <= 0.01) return;
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }

  ctx.save();
  ctx.globalAlpha = fillAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Crisp outer obsidian contour
  ctx.strokeStyle = '#0b1020';
  ctx.lineWidth = width + 2.0;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  // 2. Deep anodized crimson-vermilion tube body
  const g = ctx.createLinearGradient(
    ax - nx * width * 0.6,
    ay - ny * width * 0.6,
    ax + nx * width * 0.6,
    ay + ny * width * 0.6
  );
  g.addColorStop(0, '#881337');
  g.addColorStop(0.42, '#dc2642');
  g.addColorStop(0.78, '#f43f5e');
  g.addColorStop(1, '#fda4af');
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();

  // 3. Razor-crisp brushed specular highlight along upper edge
  ctx.strokeStyle = 'rgba(255, 228, 236, 0.72)';
  ctx.lineWidth = Math.max(0.95, width * 0.24);
  ctx.beginPath();
  ctx.moveTo(ax + nx * width * 0.22, ay + ny * width * 0.22);
  ctx.lineTo(bx + nx * width * 0.22, by + ny * width * 0.22);
  ctx.stroke();

  ctx.restore();
}

/**
 * THE CROWN JEWEL: Progressive SVG-Constructed, Museum-Grade Studio Vector Pelican & Bicycle.
 * Consumes exact skeleton joints from `computePelicanPose(globalT, { scale: 1.26 })` so crossing
 * from Frame 19 -> 20 and exiting Frame 20 stays 100% continuous!
 */
function drawCodeMasterpiecePelican(ctx, pose, x, y, localT, beatPulse) {
  const { bike, pelican, wheelRadius: r, wheelAngle, pedalAngle, scale, tilt } = pose;

  // Stage construction curves synced directly to the left SVG code blocks!
  const sWheels = stageCurve(localT, 0.34, 0.96, 1.28, 1.95);
  const sFrame = stageCurve(localT, 1.0, 1.72, 2.08, 2.65);
  const sBody = stageCurve(localT, 1.84, 2.62, 3.02, 3.82);
  const sWings = stageCurve(localT, 2.66, 3.28, 3.62, 4.18);
  const sHead = stageCurve(localT, 3.32, 3.94, 4.18, 4.48);
  const sPouch = stageCurve(localT, 3.62, 4.06, 4.24, 4.52);

  // Luminous blueprint wireframe visibility: vivid cyan on entry (0..1.6s), dissolves smoothly as studio fills bloom
  const wireBase = clamp(1 - smoothstep(1.65, 3.9, localT) * 0.97, 0.03, 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // --- 0. Soft Ground Contact Shadow & Luminous Tire Contact Reflection ---
  const shadowFill = Math.max(sWheels.fill * 0.55, sBody.fill);
  if (shadowFill > 0.01) {
    ctx.save();
    const shGrad = ctx.createRadialGradient(0, 3, 10, 0, 3, 98);
    shGrad.addColorStop(0, `rgba(2, 6, 18, ${(0.62 * shadowFill).toFixed(3)})`);
    shGrad.addColorStop(0.55, `rgba(10, 22, 42, ${(0.3 * shadowFill).toFixed(3)})`);
    shGrad.addColorStop(1, 'rgba(10, 22, 42, 0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 4, 98, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crisp cyan ground bounce directly beneath tires
    ctx.strokeStyle = `rgba(105, 200, 255, ${(0.42 * sWheels.fill).toFixed(3)})`;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(bike.rearWheel.x - 17, 0.5);
    ctx.lineTo(bike.rearWheel.x + 17, 0.5);
    ctx.moveTo(bike.frontWheel.x - 17, 0.5);
    ctx.lineTo(bike.frontWheel.x + 17, 0.5);
    ctx.stroke();
    ctx.restore();
  }

  // Crisp luminous blueprint vertical contact drop-lines & IK joint markers on entry (0..1.7s)
  if (wireBase > 0.1) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.55;
    ctx.strokeStyle = PALETTE.sky;
    ctx.lineWidth = 0.9;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(bike.rearWheel.x, bike.rearWheel.y);
    ctx.lineTo(bike.rearWheel.x, 0);
    ctx.moveTo(bike.frontWheel.x, bike.frontWheel.y);
    ctx.lineTo(bike.frontWheel.x, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Helper: Precision Studio Wheel (12 alloy spokes, double-wall metallic rim, rubber tire, cyan hub, valve)
  const drawPrecisionWheel = (center, stage) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // Vivid luminous blueprint wireframe ring on entry (makes Frame 19->20 morph super clear!)
    if (wireBase > 0.05 && stage.fill < 0.98) {
      ctx.save();
      ctx.strokeStyle = PALETTE.cyan;
      ctx.shadowColor = PALETTE.sky;
      ctx.shadowBlur = 5 * wireBase;
      ctx.globalAlpha = wireBase * 0.68 * (1 - stage.fill * 0.85);
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4.5, 3.5]);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Center blueprint cross
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(7, 0);
      ctx.moveTo(0, -7);
      ctx.lineTo(0, 7);
      ctx.stroke();
      ctx.restore();
    }

    // Progressive spokes drawing radially outward
    const spokeCount = 12;
    const spokeTrace = clamp((stage.trace - 0.15) / 0.85, 0, 1);
    if (spokeTrace > 0.01) {
      ctx.save();
      for (let i = 0; i < spokeCount; i++) {
        const a = wheelAngle + (i / spokeCount) * Math.PI * 2;
        const spokeP = clamp(spokeTrace * 1.4 - (i / spokeCount) * 0.4, 0, 1);
        if (spokeP <= 0.01) continue;
        const len = (r - 4.2) * spokeP;
        const isLit = Math.sin(a) < 0.1;
        ctx.strokeStyle =
          stage.fill > 0.2
            ? isLit
              ? 'rgba(226, 232, 240, 0.76)'
              : 'rgba(148, 163, 184, 0.48)'
            : 'rgba(105, 200, 255, 0.72)';
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
        ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Studio filled tire & brushed alloy double-wall rim
    if (stage.fill > 0.01) {
      ctx.save();
      ctx.globalAlpha = stage.fill;

      // Dark outer contour for crisp separation
      ctx.strokeStyle = '#070a12';
      ctx.lineWidth = 6.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Matte graphite vulcanized rubber tire
      ctx.strokeStyle = '#1e2636';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle reflective sidewall highlight arc on upper tire
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.36)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, r + 0.9, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();

      // Brushed alloy double-wall rim
      const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
      rimGrad.addColorStop(0, '#f8fafc');
      rimGrad.addColorStop(0.45, '#94a3b8');
      rimGrad.addColorStop(0.75, '#e2e8f0');
      rimGrad.addColorStop(1, '#64748b');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3.6, 0, Math.PI * 2);
      ctx.stroke();

      // Brass valve stem rotating cleanly on rim
      const va = wheelAngle + 0.75;
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(va) * (r - 5), Math.sin(va) * (r - 5));
      ctx.lineTo(Math.cos(va) * (r - 9.5), Math.sin(va) * (r - 9.5));
      ctx.stroke();

      // Precision machined hub + anodized sky-blue cap
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PALETTE.sky;
      ctx.beginPath();
      ctx.arc(0, 0, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Progressive cyan SVG circle stroke trace (0% -> 100%)
    const traceAlpha = clamp(1 - stage.fill * 0.9, 0, 1);
    if (stage.trace > 0.01 && traceAlpha > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI * 0.5, Math.PI * 1.5);
      strokeProgressive(ctx, Math.PI * 2 * r, stage.trace, {
        color: PALETTE.cyan,
        width: 2.0,
        alpha: 0.96 * traceAlpha,
      });
      if (stage.trace < 0.98) {
        const ang = -Math.PI * 0.5 + stage.trace * Math.PI * 2;
        drawPenSpark(ctx, Math.cos(ang) * r, Math.sin(ang) * r, traceAlpha);
      }
    }

    // Shimmering quadrant vector anchor dots on circle while drafting
    if (stage.handles > 0.02) {
      drawAnchorNode(ctx, { x: 0, y: -r }, stage.handles * 0.9);
      drawAnchorNode(ctx, { x: r, y: 0 }, stage.handles * 0.9);
      drawAnchorNode(ctx, { x: 0, y: r }, stage.handles * 0.9);
      drawAnchorNode(ctx, { x: -r, y: 0 }, stage.handles * 0.9);
    }

    ctx.restore();
  };

  // Helper: 2-bone IK pelican leg & sculpted webbed foot
  const drawStudioLeg = (leg, isFar, stage) => {
    if (wireBase > 0.05 && stage.fill < 0.95) {
      ctx.save();
      ctx.globalAlpha = wireBase * 0.65 * (1 - stage.fill * 0.85);
      ctx.strokeStyle = PALETTE.mint;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(leg.root.x, leg.root.y);
      ctx.lineTo(leg.mid.x, leg.mid.y);
      ctx.lineTo(leg.end.x, leg.end.y);
      ctx.stroke();
      ctx.restore();
    }

    const trA = clamp(1 - stage.fill * 0.92, 0, 1);
    if (stage.trace > 0.01 && trA > 0.02) {
      ctx.beginPath();
      ctx.moveTo(leg.root.x, leg.root.y);
      ctx.lineTo(leg.mid.x, leg.mid.y);
      ctx.lineTo(leg.end.x, leg.end.y);
      strokeProgressive(ctx, 85, stage.trace, { color: PALETTE.mint, width: 1.85, alpha: trA });
    }

    if (stage.fill > 0.01) {
      ctx.save();
      ctx.globalAlpha = stage.fill;

      // Subtle dark outline
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(leg.root.x, leg.root.y);
      ctx.lineTo(leg.mid.x, leg.mid.y);
      ctx.lineTo(leg.end.x, leg.end.y);
      ctx.stroke();

      // Warm coral-amber feathered thigh/shin gradient
      const lg = ctx.createLinearGradient(leg.root.x, leg.root.y, leg.end.x, leg.end.y);
      if (isFar) {
        lg.addColorStop(0, '#c2410c');
        lg.addColorStop(1, '#9a3412');
      } else {
        lg.addColorStop(0, '#fb923c');
        lg.addColorStop(0.55, '#f97316');
        lg.addColorStop(1, '#ea580c');
      }
      ctx.strokeStyle = lg;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(leg.root.x, leg.root.y);
      ctx.lineTo(leg.mid.x, leg.mid.y);
      ctx.lineTo(leg.end.x, leg.end.y);
      ctx.stroke();

      if (!isFar) {
        ctx.strokeStyle = 'rgba(255, 237, 213, 0.56)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(leg.root.x + 1, leg.root.y);
        ctx.lineTo(leg.mid.x + 1, leg.mid.y);
        ctx.lineTo(leg.end.x + 1, leg.end.y);
        ctx.stroke();
      }

      // Sculpted webbed foot resting cleanly on pedal
      ctx.fillStyle = isFar ? '#b45309' : '#f97316';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(leg.end.x - 6, leg.end.y - 2.5);
      ctx.quadraticCurveTo(leg.end.x + 4, leg.end.y - 4.5, leg.end.x + 13.5, leg.end.y + 0.5);
      ctx.quadraticCurveTo(leg.end.x + 10, leg.end.y + 5.5, leg.end.x - 6.5, leg.end.y + 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = isFar ? 'rgba(67, 20, 7, 0.5)' : 'rgba(255, 237, 213, 0.5)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(leg.end.x - 1, leg.end.y - 0.5);
      ctx.lineTo(leg.end.x + 9.5, leg.end.y + 1);
      ctx.stroke();
      ctx.restore();
    }

    if (stage.handles > 0.05 && !isFar) {
      drawAnchorNode(ctx, leg.mid, stage.handles * 0.85, PALETTE.mint);
    }
  };

  // --- 1. Far Leg & Far Crank ---
  drawStudioLeg(pelican.legFar, true, sBody);
  if (sFrame.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sFrame.fill;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(bike.bb.x, bike.bb.y);
    ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
    ctx.stroke();
    ctx.restore();
  }

  // --- 2. Far Wing behind body (reaching far handlebar grip) ---
  if (sWings.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sWings.fill;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pelican.wingFar.root.x - 6, pelican.wingFar.root.y + 2);
    ctx.quadraticCurveTo(
      pelican.wingFar.mid.x,
      pelican.wingFar.mid.y + 11,
      pelican.wingFar.end.x + 2,
      pelican.wingFar.end.y + 2
    );
    ctx.lineTo(pelican.wingFar.end.x + 2, pelican.wingFar.end.y - 4);
    ctx.quadraticCurveTo(
      pelican.wingFar.root.x + 8,
      pelican.wingFar.root.y - 8,
      pelican.wingFar.root.x - 6,
      pelican.wingFar.root.y + 2
    );
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // --- 3. Precision Rear & Front Wheels ---
  drawPrecisionWheel(bike.rearWheel, sWheels);
  drawPrecisionWheel(bike.frontWheel, sWheels);

  // --- 4. Toothed Aluminum Chainring, Rear Derailleur Pulley & Articulated Roller Chain ---
  if (sFrame.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sFrame.fill;

    // Upper & lower chain spans with crisp moving roller-link dashes
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(bike.bb.x, bike.bb.y - 10.5);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4.5);
    ctx.moveTo(bike.bb.x, bike.bb.y + 10.5);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4.5);
    ctx.stroke();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.3;
    ctx.setLineDash([2.2, 2.8]);
    ctx.lineDashOffset = -pedalAngle * 11;
    ctx.beginPath();
    ctx.moveTo(bike.bb.x, bike.bb.y - 10.5);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4.5);
    ctx.moveTo(bike.bb.x, bike.bb.y + 10.5);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rear cassette gear + sleek micro derailleur cage
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(bike.rearWheel.x, bike.rearWheel.y, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(bike.rearWheel.x + 2.2, bike.rearWheel.y + 7.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 18-tooth star-machined alloy chainring rotating cleanly with pedalAngle
    ctx.save();
    ctx.translate(bike.bb.x, bike.bb.y);
    ctx.rotate(pedalAngle);
    const teeth = 18;
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? 12.2 : 10.1;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spider cutout inner ring + 5 alloy spider arms
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 8.2, Math.sin(a) * 8.2);
      ctx.stroke();
    }

    // Anodized cyan bottom-bracket bolt
    ctx.fillStyle = PALETTE.sky;
    ctx.beginPath();
    ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  // --- 5. Precision Anodized Metallic Diamond Frame, Stem, Saddle & Brass Bell ---
  const framePath = () => {
    ctx.beginPath();
    ctx.moveTo(bike.rearWheel.x, bike.rearWheel.y);
    ctx.lineTo(bike.bb.x, bike.bb.y);
    ctx.lineTo(bike.seatCluster.x, bike.seatCluster.y);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y);
    ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
    ctx.lineTo(bike.headTop.x, bike.headTop.y);
    ctx.lineTo(bike.headBottom.x, bike.headBottom.y);
    ctx.lineTo(bike.bb.x, bike.bb.y);
    ctx.moveTo(bike.headTop.x, bike.headTop.y);
    ctx.lineTo(bike.frontWheel.x, bike.frontWheel.y);
  };

  // Bright blueprint wireframe of frame on entry
  if (wireBase > 0.05 && sFrame.fill < 0.95) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.68 * (1 - sFrame.fill * 0.85);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.shadowColor = PALETTE.sky;
    ctx.shadowBlur = 4 * wireBase;
    ctx.lineWidth = 1.25;
    framePath();
    ctx.stroke();
    ctx.restore();
  }

  const frameTrAlpha = clamp(1 - sFrame.fill * 0.9, 0, 1);
  if (sFrame.trace > 0.01 && frameTrAlpha > 0.02) {
    framePath();
    strokeProgressive(ctx, 360, sFrame.trace, { color: PALETTE.cyan, width: 2.15, alpha: frameTrAlpha });
  }

  if (sFrame.fill > 0.01) {
    drawMetallicTube(ctx, bike.rearWheel.x, bike.rearWheel.y, bike.bb.x, bike.bb.y, 3.6, sFrame.fill);
    drawMetallicTube(ctx, bike.rearWheel.x, bike.rearWheel.y, bike.seatCluster.x, bike.seatCluster.y, 3.3, sFrame.fill);
    drawMetallicTube(ctx, bike.bb.x, bike.bb.y, bike.seatCluster.x, bike.seatCluster.y, 4.3, sFrame.fill);
    drawMetallicTube(ctx, bike.seatCluster.x, bike.seatCluster.y, bike.headTop.x, bike.headTop.y, 4.2, sFrame.fill);
    drawMetallicTube(ctx, bike.bb.x, bike.bb.y, bike.headBottom.x, bike.headBottom.y, 4.6, sFrame.fill);
    drawMetallicTube(ctx, bike.headTop.x, bike.headTop.y, bike.headBottom.x, bike.headBottom.y, 4.8, sFrame.fill);
    drawMetallicTube(ctx, bike.headBottom.x, bike.headBottom.y, bike.frontWheel.x, bike.frontWheel.y, 3.6, sFrame.fill);

    ctx.save();
    ctx.globalAlpha = sFrame.fill;

    // Chrome lug collars at seatCluster, headTop & fork crown
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(bike.seatCluster.x, bike.seatCluster.y, 3.1, 0, Math.PI * 2);
    ctx.arc(bike.headTop.x, bike.headTop.y, 3.2, 0, Math.PI * 2);
    ctx.arc(bike.headBottom.x, bike.headBottom.y, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brushed aluminum seatpost & swept cruiser stem + handlebars
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
    ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
    ctx.moveTo(bike.headTop.x, bike.headTop.y);
    ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
    ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
    ctx.stroke();

    ctx.strokeStyle = '#dbe4f0';
    ctx.lineWidth = 3.0;
    ctx.stroke();

    // Stitched leather handlebar grip
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(bike.handleGrip.x + 5, bike.handleGrip.y - 1);
    ctx.lineTo(bike.handleGrip.x - 3, bike.handleGrip.y + 1);
    ctx.stroke();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bike.handleGrip.x + 4, bike.handleGrip.y - 2);
    ctx.lineTo(bike.handleGrip.x - 2, bike.handleGrip.y);
    ctx.stroke();

    // Sculpted cognac leather touring saddle with chrome rails & brass rivets
    const sadGrad = ctx.createLinearGradient(bike.saddle.x, bike.saddle.y - 6, bike.saddle.x, bike.saddle.y + 6);
    sadGrad.addColorStop(0, '#c26927');
    sadGrad.addColorStop(0.55, '#7c3614');
    sadGrad.addColorStop(1, '#3b1808');
    ctx.fillStyle = sadGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bike.saddle.x - 16, bike.saddle.y - 1);
    ctx.quadraticCurveTo(bike.saddle.x - 4, bike.saddle.y - 7.5, bike.saddle.x + 15, bike.saddle.y - 2.5);
    ctx.quadraticCurveTo(bike.saddle.x + 14, bike.saddle.y + 3.5, bike.saddle.x + 2, bike.saddle.y + 3.8);
    ctx.quadraticCurveTo(bike.saddle.x - 11, bike.saddle.y + 5.5, bike.saddle.x - 16, bike.saddle.y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Saddle brass rivets
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(bike.saddle.x - 10, bike.saddle.y - 0.5, 1.0, 0, Math.PI * 2);
    ctx.arc(bike.saddle.x - 6, bike.saddle.y - 1.4, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Gleaming miniature brass bicycle bell + tiny specular glint
    const bellGrad = ctx.createRadialGradient(bike.bell.x - 1.5, bike.bell.y - 3, 0.5, bike.bell.x, bike.bell.y, 6);
    bellGrad.addColorStop(0, '#fef9c3');
    bellGrad.addColorStop(0.45, '#f59e0b');
    bellGrad.addColorStop(1, '#92400e');
    ctx.fillStyle = bellGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(bike.bell.x, bike.bell.y, 4.9, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (localT >= 4.2 && beatPulse > 0.25) {
      ctx.strokeStyle = `rgba(253, 224, 71, ${(beatPulse * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(bike.bell.x, bike.bell.y - 1, 7.5 + (1 - beatPulse) * 4, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (sFrame.handles > 0.02) {
    drawAnchorNode(ctx, bike.seatCluster, sFrame.handles);
    drawAnchorNode(ctx, bike.headTop, sFrame.handles);
    drawAnchorNode(ctx, bike.bb, sFrame.handles);
  }

  // --- 6. Pelican Tail Plumes + Pearlescent Torso + Seamless S-Curved Neck ---
  const torsoP0 = { x: pelican.tailBase.x + 2, y: pelican.tailBase.y };
  const torsoC1 = { x: pelican.tailBase.x + 12, y: pelican.chest.y - 27 };
  const torsoC2 = { x: pelican.chest.x + 14, y: pelican.chest.y - 22 };
  const torsoP1 = { x: pelican.chest.x + 17, y: pelican.chest.y + 3 };
  const torsoC3 = { x: pelican.chest.x + 13, y: pelican.hip.y + 13 };
  const torsoC4 = { x: pelican.hip.x - 14, y: pelican.hip.y + 11 };

  const drawTorsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(torsoP0.x, torsoP0.y);
    ctx.bezierCurveTo(torsoC1.x, torsoC1.y, torsoC2.x, torsoC2.y, torsoP1.x, torsoP1.y);
    ctx.bezierCurveTo(torsoC3.x, torsoC3.y, torsoC4.x, torsoC4.y, torsoP0.x, torsoP0.y);
    ctx.closePath();
  };

  const neckP0 = { x: pelican.neckBase.x - 8, y: pelican.neckBase.y + 5 };
  const neckC1 = { x: pelican.neckMid.x - 15, y: pelican.neckMid.y + 6 };
  const neckC2 = { x: pelican.head.x - 15, y: pelican.head.y + 12 };
  const neckP1 = { x: pelican.head.x - 10, y: pelican.head.y + 3 };
  const neckP2 = { x: pelican.head.x + 9, y: pelican.head.y + 5 };
  const neckC3 = { x: pelican.head.x + 3, y: pelican.head.y + 18 };
  const neckC4 = { x: pelican.neckMid.x + 7, y: pelican.neckMid.y + 8 };
  const neckP3 = { x: pelican.neckBase.x + 10, y: pelican.neckBase.y + 5 };

  const drawNeckPath = () => {
    ctx.beginPath();
    ctx.moveTo(neckP0.x, neckP0.y);
    ctx.bezierCurveTo(neckC1.x, neckC1.y, neckC2.x, neckC2.y, neckP1.x, neckP1.y);
    ctx.lineTo(neckP2.x, neckP2.y);
    ctx.bezierCurveTo(neckC3.x, neckC3.y, neckC4.x, neckC4.y, neckP3.x, neckP3.y);
    ctx.closePath();
  };

  // Bright blueprint wireframe pelican body & neck silhouette while approaching
  if (wireBase > 0.05 && sBody.fill < 0.95) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.64 * (1 - sBody.fill * 0.85);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.shadowColor = PALETTE.sky;
    ctx.shadowBlur = 4 * wireBase;
    ctx.lineWidth = 1.2;
    drawTorsoPath();
    ctx.stroke();
    drawNeckPath();
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted 4-blade overlapping tail plumage
  if (sBody.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sBody.fill;
    const tailFeathers = [
      { dy: -7, tipDx: -4, tipDy: -2, dark: true },
      { dy: -2, tipDx: 2, tipDy: 5, dark: false },
      { dy: 3, tipDx: 5, tipDy: 11, dark: false },
      { dy: 7, tipDx: 10, tipDy: 16, dark: true },
    ];
    for (const tf of tailFeathers) {
      const bx = pelican.tailBase.x + 6;
      const by = pelican.tailBase.y + tf.dy;
      const tx = pelican.tailTip.x + tf.tipDx;
      const ty = pelican.tailTip.y + tf.tipDy;

      const fg = ctx.createLinearGradient(tx, ty, bx, by);
      if (tf.dark) {
        fg.addColorStop(0, '#1e293b');
        fg.addColorStop(0.45, '#94a3b8');
        fg.addColorStop(1, '#e2e8f0');
      } else {
        fg.addColorStop(0, '#cbd5e1');
        fg.addColorStop(0.5, '#f1f5f9');
        fg.addColorStop(1, '#ffffff');
      }
      ctx.fillStyle = fg;
      ctx.strokeStyle = '#182235';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(bx, by - 4.2);
      ctx.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 - 3, tx, ty);
      ctx.quadraticCurveTo((bx + tx) * 0.5, (by + ty) * 0.5 + 4.5, bx + 2, by + 4.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Studio pearlescent sculpted torso fill
  if (sBody.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sBody.fill;
    const bodyGrad = ctx.createLinearGradient(
      pelican.chest.x,
      pelican.chest.y - 26,
      pelican.hip.x - 10,
      pelican.hip.y + 15
    );
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.45, '#f4f7fb');
    bodyGrad.addColorStop(0.8, '#dce5f0');
    bodyGrad.addColorStop(1, '#b6c6da');
    ctx.fillStyle = bodyGrad;
    drawTorsoPath();
    ctx.fill();

    // Sculpted inner breast rim light & warm lower belly bounce clipped to torso
    ctx.save();
    ctx.clip();
    const bounce = ctx.createRadialGradient(
      pelican.hip.x + 12,
      pelican.hip.y + 10,
      4,
      pelican.hip.x + 12,
      pelican.hip.y + 10,
      34
    );
    bounce.addColorStop(0, 'rgba(251, 146, 60, 0.18)');
    bounce.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = bounce;
    ctx.fillRect(pelican.tailBase.x - 15, pelican.chest.y - 35, 110, 80);

    // Subtle cool sky top rim highlight along breast curve
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pelican.chest.x + 10, pelican.chest.y - 16);
    ctx.quadraticCurveTo(pelican.chest.x + 16, pelican.chest.y, pelican.chest.x + 9, pelican.hip.y + 5);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.65;
    drawTorsoPath();
    ctx.stroke();
    ctx.restore();
  }

  // Studio S-curved neck fill
  if (sBody.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sBody.fill;
    const neckGrad = ctx.createLinearGradient(
      pelican.neckMid.x - 14,
      pelican.neckMid.y,
      pelican.neckMid.x + 12,
      pelican.neckMid.y
    );
    neckGrad.addColorStop(0, '#cad8e8');
    neckGrad.addColorStop(0.35, '#f1f5f9');
    neckGrad.addColorStop(0.75, '#ffffff');
    neckGrad.addColorStop(1, '#e8eff7');
    ctx.fillStyle = neckGrad;
    drawNeckPath();
    ctx.fill();

    // Open dorsal & ventral neck contours (flowing seamlessly into chest & head!)
    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(neckP0.x, neckP0.y - 1);
    ctx.bezierCurveTo(neckC1.x, neckC1.y, neckC2.x, neckC2.y, neckP1.x, neckP1.y);
    ctx.moveTo(neckP2.x, neckP2.y);
    ctx.bezierCurveTo(neckC3.x, neckC3.y, neckC4.x, neckC4.y, neckP3.x, neckP3.y - 1);
    ctx.stroke();

    // 3 delicate nape plumage tufts curving down the dorsal S-neck
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.58)';
    ctx.lineWidth = 1.05;
    for (let k = 0; k < 3; k++) {
      const pt = sampleCubic(neckP0, neckC1, neckC2, neckP1, 0.34 + k * 0.2);
      ctx.beginPath();
      ctx.moveTo(pt.x + 1, pt.y);
      ctx.quadraticCurveTo(pt.x - 5, pt.y + 1, pt.x - 6.5, pt.y + 4.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Progressive cyan stroke traces for torso & neck
  const bodyTrA = clamp(1 - sBody.fill * 0.92, 0, 1);
  if (sBody.trace > 0.01 && bodyTrA > 0.02) {
    drawTorsoPath();
    strokeProgressive(ctx, 215, sBody.trace, { color: PALETTE.cyan, width: 1.85, alpha: bodyTrA });
    drawNeckPath();
    strokeProgressive(ctx, 130, clamp((sBody.trace - 0.25) / 0.75, 0, 1), {
      color: PALETTE.mint,
      width: 1.75,
      alpha: bodyTrA,
    });
    if (sBody.trace < 0.96) {
      const sparkPt = sampleCubic(torsoP0, torsoC1, torsoC2, torsoP1, clamp(sBody.trace * 1.2, 0, 1));
      drawPenSpark(ctx, sparkPt.x, sparkPt.y, bodyTrA);
    }
  }

  if (sBody.handles > 0.02) {
    drawBezierHandle(ctx, torsoP0, torsoC1, sBody.handles * 0.92);
    drawBezierHandle(ctx, torsoP1, torsoC2, sBody.handles * 0.92);
    drawBezierHandle(ctx, neckP0, neckC1, sBody.handles * 0.85, { accent: PALETTE.mint, handleColor: PALETTE.cyan });
    drawBezierHandle(ctx, neckP1, neckC2, sBody.handles * 0.85, { accent: PALETTE.mint, handleColor: PALETTE.cyan });
  }

  // --- 7. Iconic Luminous Golden Gular Pouch + Sculpted Hooked Upper Bill ---
  const pouchP0 = { x: pelican.beakLowBase.x, y: pelican.beakLowBase.y };
  const pouchP3 = { x: pelican.beakLowTip.x, y: pelican.beakLowTip.y };

  const drawPouchPath = () => {
    ctx.beginPath();
    ctx.moveTo(pouchP0.x, pouchP0.y);
    ctx.bezierCurveTo(
      pelican.pouchCtrl1.x,
      pelican.pouchCtrl1.y,
      pelican.pouchCtrl2.x,
      pelican.pouchCtrl2.y,
      pouchP3.x,
      pouchP3.y
    );
    ctx.lineTo(pouchP0.x + 4, pouchP0.y - 6);
    ctx.closePath();
  };

  const drawUpperBillPath = () => {
    ctx.beginPath();
    ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
    ctx.quadraticCurveTo(
      (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
      pelican.beakTopBase.y - 2.6,
      pelican.beakTip.x,
      pelican.beakTip.y
    );
    ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
    ctx.quadraticCurveTo(
      pelican.beakTip.x - 2,
      pelican.beakTip.y + 5.6,
      pelican.beakTip.x - 5.5,
      pelican.beakTip.y + 3.6
    );
    ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
    ctx.closePath();
  };

  if (wireBase > 0.05 && sPouch.fill < 0.95) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.62 * (1 - sPouch.fill * 0.85);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.15;
    drawPouchPath();
    ctx.stroke();
    drawUpperBillPath();
    ctx.stroke();
    ctx.restore();
  }

  // Luminous golden gular pouch studio fill!
  if (sPouch.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sPouch.fill;
    const pouchGrad = ctx.createLinearGradient(
      pelican.beakLowBase.x + 12,
      pelican.beakLowBase.y - 4,
      pelican.pouchCtrl1.x + 12,
      pelican.pouchCtrl1.y + 5
    );
    pouchGrad.addColorStop(0, '#fef08a');
    pouchGrad.addColorStop(0.32, '#fbbf24');
    pouchGrad.addColorStop(0.75, '#f59e0b');
    pouchGrad.addColorStop(1, '#d97706');
    ctx.fillStyle = pouchGrad;
    drawPouchPath();
    ctx.fill();

    // Translucent sunlit subsurface glow + subtle sculptural pouch ribs
    ctx.save();
    ctx.clip();
    const subGlow = ctx.createRadialGradient(
      pelican.pouchCtrl1.x + 15,
      pelican.pouchCtrl1.y - 8,
      2,
      pelican.pouchCtrl1.x + 15,
      pelican.pouchCtrl1.y - 8,
      28
    );
    subGlow.addColorStop(0, 'rgba(255, 251, 235, 0.62)');
    subGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = subGlow;
    ctx.fillRect(pelican.beakLowBase.x - 4, pelican.beakLowBase.y - 12, 86, 54);

    // Lower luminous translucent rim highlight along curved pouch belly
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(pouchP0.x + 8, pouchP0.y + 4);
    ctx.bezierCurveTo(
      pelican.pouchCtrl1.x,
      pelican.pouchCtrl1.y - 3.6,
      pelican.pouchCtrl2.x,
      pelican.pouchCtrl2.y - 3.6,
      pouchP3.x - 8,
      pouchP3.y + 1
    );
    ctx.stroke();

    // Secondary soft inner fold rib
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.34)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(pouchP0.x + 5, pouchP0.y - 1.5);
    ctx.quadraticCurveTo(pelican.pouchCtrl1.x + 12, pelican.pouchCtrl1.y - 11, pouchP3.x - 4, pouchP3.y + 0.5);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.5;
    drawPouchPath();
    ctx.stroke();
    ctx.restore();
  }

  // Sculpted upper hooked bill studio fill
  if (sHead.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sHead.fill;
    const billGrad = ctx.createLinearGradient(
      pelican.beakTopBase.x,
      pelican.beakTopBase.y,
      pelican.beakHook.x,
      pelican.beakHook.y
    );
    billGrad.addColorStop(0, '#fde68a');
    billGrad.addColorStop(0.42, '#fbbf24');
    billGrad.addColorStop(0.84, '#f97316');
    billGrad.addColorStop(1, '#e11d48');
    ctx.fillStyle = billGrad;
    drawUpperBillPath();
    ctx.fill();

    // Crisp specular ridge running along upper culmen of bill
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pelican.beakTopBase.x + 4, pelican.beakTopBase.y + 1.4);
    ctx.quadraticCurveTo(
      (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
      pelican.beakTopBase.y - 0.6,
      pelican.beakTip.x - 5,
      pelican.beakTip.y + 0.5
    );
    ctx.stroke();

    // Subtle sculpted nostril mark near bill base
    ctx.fillStyle = 'rgba(124, 45, 18, 0.58)';
    ctx.beginPath();
    ctx.ellipse(pelican.beakTopBase.x + 10, pelican.beakTopBase.y + 3.2, 2.4, 0.9, 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.5;
    drawUpperBillPath();
    ctx.stroke();
    ctx.restore();
  }

  const pouchTrA = clamp(1 - sPouch.fill * 0.9, 0, 1);
  if (sPouch.trace > 0.01 && pouchTrA > 0.02) {
    drawPouchPath();
    strokeProgressive(ctx, 165, sPouch.trace, { color: PALETTE.gold, width: 1.95, alpha: pouchTrA });
    if (sPouch.trace < 0.97) {
      const sp = sampleCubic(pouchP0, pelican.pouchCtrl1, pelican.pouchCtrl2, pouchP3, sPouch.trace);
      drawPenSpark(ctx, sp.x, sp.y, pouchTrA);
    }
  }
  const headTrA = clamp(1 - sHead.fill * 0.9, 0, 1);
  if (sHead.trace > 0.01 && headTrA > 0.02) {
    drawUpperBillPath();
    strokeProgressive(ctx, 155, sHead.trace, { color: PALETTE.cyan, width: 1.75, alpha: headTrA });
  }

  // Iconic live Bézier tangent handles C1 & C2 on the bouncing gular pouch!
  if (sPouch.handles > 0.02) {
    drawBezierHandle(ctx, pouchP0, pelican.pouchCtrl1, sPouch.handles * 0.96, {
      accent: PALETTE.sky,
      handleColor: PALETTE.gold,
      label: 'C1',
    });
    drawBezierHandle(ctx, pouchP3, pelican.pouchCtrl2, sPouch.handles * 0.96, {
      accent: PALETTE.sky,
      handleColor: PALETTE.gold,
      label: 'C2',
    });
  }

  // --- 8. Sculpted Head Crown (Seamless into Neck!), Occipital Crest Plumes & Expressive Eye ---
  if (wireBase > 0.05 && sHead.fill < 0.95) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.65 * (1 - sHead.fill * 0.85);
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (sHead.trace > 0.01 && headTrA > 0.02) {
    ctx.beginPath();
    ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
    strokeProgressive(ctx, Math.PI * 2 * 14.5, sHead.trace, { color: PALETTE.cyan, width: 1.85, alpha: headTrA });
  }

  if (sHead.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sHead.fill;

    // 3 graceful tapered occipital crest plumes fanning behind crown
    const c0 = pelican.crest[0];
    const c1 = pelican.crest[1];
    const c2 = pelican.crest[2];
    const crestPlumes = [
      [c0.x + 2, c0.y - 2, c1.x - 2, c1.y - 3, '#ffffff'],
      [c0.x, c0.y + 1, c1.x + 1, c1.y + 2, '#f1f5f9'],
      [c0.x - 1, c0.y + 4, c2.x - 1, c2.y + 2, '#dce5f0'],
    ];
    for (const [ax, ay, bx, by, fill] of crestPlumes) {
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#182235';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ax, ay - 2.4);
      ctx.quadraticCurveTo((ax + bx) * 0.5, (ay + by) * 0.5 - 3, bx, by);
      ctx.quadraticCurveTo((ax + bx) * 0.5, (ay + by) * 0.5 + 1.8, ax, ay + 2.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Sculpted pearlescent head sphere (softly blended into S-neck with open lower throat arc!)
    const headGrad = ctx.createRadialGradient(
      pelican.head.x + 3,
      pelican.head.y - 5,
      2,
      pelican.head.x,
      pelican.head.y,
      16
    );
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.65, '#f1f5f9');
    headGrad.addColorStop(1, '#d4dfec');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp crown-to-brow outer contour (intentionally leaves throat open into neck for organic silhouette!)
    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(pelican.head.x, pelican.head.y, 14.5, Math.PI * 0.84, Math.PI * 2.18);
    ctx.stroke();

    // Soft warm golden orbital ring & vivid expressive studio eye
    const ex = pelican.eye.x;
    const ey = pelican.eye.y;
    ctx.fillStyle = 'rgba(251, 191, 36, 0.38)';
    ctx.beginPath();
    ctx.ellipse(ex + 0.5, ey + 0.2, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(ex, ey, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Deep sapphire-obsidian iris + luminous sky bounce crescent
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex + 1.0, ey - 0.15, 2.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.62)';
    ctx.beginPath();
    ctx.arc(ex + 0.8, ey + 0.8, 1.3, 0.1, Math.PI - 0.1);
    ctx.fill();

    // Dual crisp specular catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 1.85, ey - 1.05, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 0.2, ey + 0.95, 0.44, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // --- 9. Multi-Layered Sculpted Near Wing (Pearl Mantle + Scalloped Coverts + 5 Slate-Navy Primaries!) ---
  const wRoot = { x: pelican.wingNear.root.x - 18, y: pelican.wingNear.root.y + 4 };
  const wCtrlBot = { x: pelican.wingNear.mid.x - 15, y: pelican.wingNear.mid.y + 18 };
  const wEnd = { x: pelican.wingNear.end.x + 2, y: pelican.wingNear.end.y + 3 };
  const wEndTop = { x: pelican.wingNear.end.x + 3, y: pelican.wingNear.end.y - 4.5 };
  const wCtrlTop = { x: pelican.wingNear.root.x + 7, y: pelican.wingNear.root.y - 12 };

  const drawWingOutline = () => {
    ctx.beginPath();
    ctx.moveTo(wRoot.x, wRoot.y);
    ctx.quadraticCurveTo(wCtrlBot.x, wCtrlBot.y, wEnd.x, wEnd.y);
    ctx.lineTo(wEndTop.x, wEndTop.y);
    ctx.quadraticCurveTo(wCtrlTop.x, wCtrlTop.y, wRoot.x, wRoot.y);
    ctx.closePath();
  };

  if (wireBase > 0.05 && sWings.fill < 0.95) {
    ctx.save();
    ctx.globalAlpha = wireBase * 0.64 * (1 - sWings.fill * 0.85);
    ctx.strokeStyle = PALETTE.mint;
    ctx.lineWidth = 1.2;
    drawWingOutline();
    ctx.stroke();
    ctx.restore();
  }

  if (sWings.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sWings.fill;

    // Layer A: Base pearlescent wing silhouette
    const wingGrad = ctx.createLinearGradient(wRoot.x, wRoot.y - 12, wEnd.x, wEnd.y + 12);
    wingGrad.addColorStop(0, '#ffffff');
    wingGrad.addColorStop(0.55, '#eef3f9');
    wingGrad.addColorStop(1, '#c8d6e6');
    ctx.fillStyle = wingGrad;
    drawWingOutline();
    ctx.fill();

    // Clipped internal ornithological feather tiers!
    ctx.save();
    drawWingOutline();
    ctx.clip();

    // Layer B: Sleek midnight-slate primary flight feathers along lower-fore trailing edge
    const primGrad = ctx.createLinearGradient(
      pelican.wingNear.mid.x - 14,
      pelican.wingNear.mid.y + 2,
      wEnd.x,
      wEnd.y + 10
    );
    primGrad.addColorStop(0, '#334155');
    primGrad.addColorStop(0.58, '#1e293b');
    primGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = primGrad;
    ctx.beginPath();
    ctx.moveTo(wRoot.x + 2, wRoot.y + 1.5);
    ctx.quadraticCurveTo(pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 3.5, wEnd.x + 3, wEnd.y - 1.5);
    ctx.lineTo(wEnd.x + 4, wEnd.y + 12);
    ctx.quadraticCurveTo(wCtrlBot.x, wCtrlBot.y + 8, wRoot.x - 4, wRoot.y + 10);
    ctx.closePath();
    ctx.fill();

    // 5 individual primary feather barbs with pale silver-blue edge piping
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.lineWidth = 1.05;
    for (let f = 0; f < 5; f++) {
      const u = 0.1 + f * 0.19;
      const sx = lerp(wRoot.x + 5, pelican.wingNear.mid.x + 6, u);
      const sy = lerp(wRoot.y + 1.5, pelican.wingNear.mid.y + 2.5, u);
      const ex = lerp(pelican.wingNear.mid.x - 11, wEnd.x + 1, u);
      const ey = lerp(pelican.wingNear.mid.y + 14, wEnd.y + 4, u);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 + 2.5, ex, ey);
      ctx.stroke();
    }

    // Layer C: Sculpted scalloped glacier-silver middle covert feathers overlapping primaries
    for (let c = 0; c < 4; c++) {
      const u = 0.08 + c * 0.21;
      const cx = lerp(wRoot.x + 4, pelican.wingNear.mid.x + 5, u);
      const cy = lerp(wRoot.y - 1, pelican.wingNear.mid.y + 0.5, u);
      ctx.fillStyle = c % 2 === 0 ? '#e2ecf6' : '#d5e2f0';
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.48)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2.2, 7.6, 4.6, 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Layer D: Luminous alabaster upper shoulder mantle + subtle cyan sky rim light
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(pelican.wingNear.root.x - 4, pelican.wingNear.root.y - 3, 13.8, 6.4, 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(wRoot.x + 4, wRoot.y - 1);
    ctx.quadraticCurveTo(wCtrlTop.x, wCtrlTop.y + 1.5, wEndTop.x - 4, wEndTop.y + 0.5);
    ctx.stroke();

    ctx.restore();

    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 1.65;
    drawWingOutline();
    ctx.stroke();
    ctx.restore();
  }

  const wingTrA = clamp(1 - sWings.fill * 0.9, 0, 1);
  if (sWings.trace > 0.01 && wingTrA > 0.02) {
    drawWingOutline();
    strokeProgressive(ctx, 135, sWings.trace, { color: PALETTE.mint, width: 1.9, alpha: wingTrA });
  }
  if (sWings.handles > 0.02) {
    drawBezierHandle(ctx, wRoot, wCtrlTop, sWings.handles * 0.92, { accent: PALETTE.mint, handleColor: PALETTE.sky });
    drawBezierHandle(ctx, wEnd, wCtrlBot, sWings.handles * 0.92, { accent: PALETTE.mint, handleColor: PALETTE.sky });
  }

  // --- 10. Near 2-Bone IK Leg + Forged Alloy Crank & Platform Pedal on top ---
  drawStudioLeg(pelican.legNear, false, sBody);

  if (sFrame.fill > 0.01) {
    ctx.save();
    ctx.globalAlpha = sFrame.fill;

    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(bike.bb.x, bike.bb.y);
    ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
    ctx.stroke();

    const crankGrad = ctx.createLinearGradient(bike.bb.x, bike.bb.y, bike.pedalNear.x, bike.pedalNear.y);
    crankGrad.addColorStop(0, '#f8fafc');
    crankGrad.addColorStop(1, '#94a3b8');
    ctx.strokeStyle = crankGrad;
    ctx.lineWidth = 3.1;
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(bike.pedalNear.x - 7, bike.pedalNear.y - 2.3, 14, 4.6, 1.8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(bike.pedalNear.x - 3.5, bike.pedalNear.y - 0.8, 7, 1.6);
    ctx.restore();
  }

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked 4K obsidian IDE backdrop, blueprint dot grid, rulers, and continuous ROAD_Y = 790
    const backdrop = getIdeBackdrop(renderScale);
    ctx.drawImage(backdrop, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Subtle live studio spotlight softly following the pelican inside the preview stage
    ctx.save();
    ctx.beginPath();
    ctx.rect(LAYOUT.previewX, LAYOUT.topBarH + 20, LAYOUT.previewW, LAYOUT.bottomBarY - LAYOUT.topBarH - 22);
    ctx.clip();
    const spotX = clamp(pelicanLocalX, 465, 910);
    const spotAlpha = 0.08 + smoothstep(1.5, 4.2, localT) * 0.1;
    const spot = ctx.createRadialGradient(spotX, 665, 24, spotX, 665, 265);
    spot.addColorStop(0, `rgba(105, 200, 255, ${spotAlpha.toFixed(3)})`);
    spot.addColorStop(0.5, `rgba(56, 189, 248, ${(spotAlpha * 0.38).toFixed(3)})`);
    spot.addColorStop(1, 'rgba(13, 16, 23, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(LAYOUT.previewX, LAYOUT.topBarH + 20, LAYOUT.previewW, LAYOUT.bottomBarY - LAYOUT.topBarH - 22);

    // Subtle luminous floor sheen gliding along ROAD_Y beneath the completed masterpiece pelican
    const passGlow = smoothstep(4.15, 4.5, localT);
    if (passGlow > 0.01) {
      const fg = ctx.createRadialGradient(pelicanLocalX, ROAD_Y, 6, pelicanLocalX, ROAD_Y, 145);
      fg.addColorStop(0, `rgba(74, 222, 128, ${(0.24 * passGlow).toFixed(3)})`);
      fg.addColorStop(0.45, `rgba(105, 200, 255, ${(0.14 * passGlow).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(13, 16, 23, 0)');
      ctx.fillStyle = fg;
      ctx.fillRect(LAYOUT.previewX, ROAD_Y - 18, LAYOUT.previewW, 42);
    }

    // Soft cyan highlight glow on vertical pane divider as pelican crosses x = 408
    const crossGlow = smoothstep(140, 0, Math.abs(pelicanLocalX - LAYOUT.dividerX));
    if (crossGlow > 0.02) {
      const dg = ctx.createLinearGradient(LAYOUT.dividerX, 500, LAYOUT.dividerX, 820);
      dg.addColorStop(0, 'rgba(105, 200, 255, 0)');
      dg.addColorStop(0.55, `rgba(105, 200, 255, ${(crossGlow * 0.72).toFixed(3)})`);
      dg.addColorStop(1, 'rgba(105, 200, 255, 0)');
      ctx.strokeStyle = dg;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(LAYOUT.dividerX + 0.5, 500);
      ctx.lineTo(LAYOUT.dividerX + 0.5, 820);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Live syntax-highlighted SVG source code typing + Validator Console + Emerald PASS chip
    const { activeLineY } = drawCodeEditor(ctx, localT, globalT, beat.beatPulse);

    // 4. Minimal Vector Inspector telemetry pill with live material swatches (top-right quiet zone)
    drawVectorInspector(ctx, localT, pelicanLocalX, beat.beatPulse);

    // 5. Compute continuous skeletal pelican pose (scale 1.26 per brief!)
    const pose = computePelicanPose(globalT, { scale: 1.26 });

    // 6. Subtle code-to-canvas data thread + Bar-2 vector selection bounding marquee
    drawCodeToCanvasSignal(ctx, localT, activeLineY, pelicanLocalX, pose);
    drawDraftingSelectionBox(ctx, localT, pelicanLocalX, pose);

    // 7. Crown-jewel progressive SVG-constructed studio vector Pelican + Bicycle
    drawCodeMasterpiecePelican(ctx, pose, pelicanLocalX, ROAD_Y, localT, beat.beatPulse);

    // 8. Top-left sleek frosted dark IDE Era Title Card (electric sky-blue left bar, x=26, y=46)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(18, 24, 37, 0.90)',
      border: 'rgba(105, 200, 255, 0.36)',
      accent: PALETTE.sky,
      titleColor: '#f8fafc',
      subColor: '#9fc5e8',
      cnFont: '700 29px "PingFang SC", "Hiragino Sans GB", sans-serif',
      enFont: '600 14.5px "Menlo", "SF Mono", monospace',
      eraFont: '600 14.5px "Menlo", "SF Mono", monospace',
      x: 26,
      y: 46,
    });
  },
};
