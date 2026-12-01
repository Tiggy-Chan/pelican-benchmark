/**
 * Scene 02: 埃及壁画 · Egyptian Wall Painting (c. 1300 BCE, New Kingdom 19th Dynasty Theban Tomb Fresco)
 * Time span: 11.0 – 17.0 s (3 bars @ 120 BPM)
 *
 * Weathered New Kingdom limestone plaster wall complete with red-ochre 18-square canon grid lines,
 * polychrome kheker & lotus cornice frieze, monumental dado register aligned seamlessly to ROAD_Y,
 * winged sun disc (Behdety), tomb hieroglyph columns, an ornate golden rope Cartouche inscribed with
 * hieroglyphs and carved "鹈鹕测试", and three dignified Egyptian draftsmen measuring proportions as
 * the pelican slows into a canonical Egyptian wall-painting pause during Bar 2.
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeInOutCubic,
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

const META = SCENES_META[1];

const PAL = {
  plaster: '#e3cfa0',
  plasterLight: '#f1e4c0',
  plasterWarm: '#d1b57a',
  plasterDeep: '#ac8c52',
  mudUnder: '#9b7b4b',
  gridRed: '#b54a34',
  lapis: '#1e527a',
  lapisLight: '#2f6d99',
  malachite: '#2d7564',
  malachiteLight: '#429a85',
  gold: '#d9a438',
  goldLight: '#f0c55e',
  goldDark: '#9a6b18',
  ironRed: '#a83b26',
  skinOchre: '#b95835',
  skinDark: '#913f22',
  ivory: '#f5ecd6',
  ivoryShade: '#e2d3ae',
  ink: '#191512',
  dadoDark: '#241c16',
};

// Authentic 18-square New Kingdom proportion canon (16 px/square -> 18 squares = 288 px: y = 502..790)
const GRID_UNIT = 16;
const GRID_TOP_Y = ROAD_Y - GRID_UNIT * 18; // 502

/**
 * Draw weathered New Kingdom limestone gypsum plaster base ("mouna" mud-straw plaster + gypsum coat).
 */
function drawLimestonePlaster(ctx, w, h) {
  const rng = createRng('egypt_limestone_plaster_1300bce_v2');

  ctx.fillStyle = PAL.plaster;
  ctx.fillRect(0, 0, w, h);

  // Broad trowel sweeps & soft warm mineral aging clouds
  for (let i = 0; i < 46; i++) {
    const cx = rng.range(-50, w + 50);
    const cy = rng.range(-50, h + 50);
    const r = rng.range(85, 300);
    const col = rng.chance(0.42)
      ? PAL.plasterLight
      : rng.chance(0.55)
        ? PAL.plasterWarm
        : PAL.plasterDeep;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col + '3e');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Subtle carved limestone ashlar bedding seams beneath gypsum coat
  ctx.save();
  const blockRows = [246, 434, 622];
  for (let r = 0; r < blockRows.length; r++) {
    const by = blockRows[r];
    ctx.strokeStyle = 'rgba(110, 80, 42, 0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 36) {
      const wave = (fbm2D(x * 0.006, r * 1.9, 1302, 2) - 0.5) * 4.5;
      if (x === 0) ctx.moveTo(x, by + wave);
      else ctx.lineTo(x, by + wave);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(252, 242, 214, 0.2)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, by + 2.4);
    ctx.lineTo(w, by + 2.4);
    ctx.stroke();
  }

  const vertJoints = [
    [288, 90, 246],
    [682, 90, 246],
    [156, 246, 434],
    [538, 246, 434],
    [884, 246, 434],
    [340, 434, 622],
    [742, 434, 622],
    [214, 622, 790],
    [624, 622, 790],
  ];
  for (const [vx, y0, y1] of vertJoints) {
    ctx.strokeStyle = 'rgba(110, 80, 42, 0.13)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(vx, y0);
    ctx.lineTo(vx + rng.range(-2, 2), y1);
    ctx.stroke();
  }
  ctx.restore();

  // Authentic tiny weathered gesso spall chips along outer margins showing warm mud-plaster underneath
  ctx.save();
  const chips = [
    [18, 285, 22, 16, 0.2],
    [972, 340, 26, 20, -0.35],
    [956, 132, 18, 12, 0.4],
    [122, 476, 14, 9, -0.2],
    [662, 468, 15, 10, 0.3],
    [965, 512, 20, 14, 0.15],
  ];
  for (const [cx, cy, rx, ry, rot] of chips) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(138, 106, 62, 0.24)';
    ctx.strokeStyle = 'rgba(84, 58, 28, 0.22)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const rr = rng.range(0.75, 1.15);
      const px = Math.cos(a) * rx * rr;
      const py = Math.sin(a) * ry * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Chopped-straw chaff fibers & fine lime mineral pitting
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 380; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const len = rng.range(4, 15);
    const ang = rng.range(0, Math.PI * 2);
    ctx.strokeStyle = rng.chance(0.58) ? 'rgba(124, 92, 48, 0.14)' : 'rgba(255, 248, 226, 0.24)';
    ctx.lineWidth = rng.range(0.5, 1.25);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  for (let i = 0; i < 1600; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, h);
    const sz = rng.range(0.7, 2.3);
    ctx.fillStyle = rng.chance(0.55)
      ? `rgba(84, 58, 28, ${rng.range(0.04, 0.15).toFixed(3)})`
      : `rgba(252, 244, 222, ${rng.range(0.06, 0.17).toFixed(3)})`;
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();

  // Fine branching geological hairline plaster cracks
  ctx.save();
  ctx.lineCap = 'round';
  const crackStarts = [
    [118, 120, 0.45],
    [408, 96, 1.38],
    [682, 258, 1.82],
    [945, 195, 2.25],
    [52, 535, 0.92],
    [352, 742, -0.45],
    [892, 650, 1.12],
    [270, 415, 0.72],
    [620, 504, 1.55],
  ];
  for (let c = 0; c < crackStarts.length; c++) {
    let [x, y, ang] = crackStarts[c];
    const segs = rng.int(8, 16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      ang += rng.range(-0.34, 0.34);
      x += Math.cos(ang) * rng.range(10, 24);
      y += Math.sin(ang) * rng.range(10, 24);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(68, 44, 20, 0.25)';
    ctx.lineWidth = rng.range(0.85, 1.65);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(252, 242, 214, 0.22)';
    ctx.lineWidth = 0.75;
    ctx.translate(1.0, 0.8);
    ctx.stroke();
    ctx.translate(-1.0, -0.8);
  }
  ctx.restore();
}

/**
 * Draw authentic Egyptian polychrome block-border strip ("block frieze").
 */
function drawBlockBorder(ctx, x0, y0, width, height) {
  const colors = [PAL.lapis, PAL.ironRed, PAL.malachite, PAL.gold];
  const blockW = 24;
  const sepW = 5;
  const stride = blockW + sepW;

  ctx.save();
  ctx.fillStyle = PAL.ivory;
  ctx.fillRect(x0, y0, width, height);

  let idx = 0;
  for (let x = x0; x < x0 + width; x += stride) {
    const col = colors[idx % colors.length];
    const bw = Math.min(blockW, x0 + width - x);
    ctx.fillStyle = col;
    ctx.fillRect(x, y0 + 2, bw, height - 4);

    const sx = x + blockW;
    if (sx < x0 + width - 1) {
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(sx, y0 + 2, 1.4, height - 4);
      ctx.fillRect(sx + sepW - 1.4, y0 + 2, 1.4, height - 4);
    }
    idx++;
  }

  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x0, y0, width, 2.2);
  ctx.fillRect(x0, y0 + height - 2.2, width, 2.2);
  ctx.restore();
}

/**
 * Draw Top Architectural Kheker & Lotus Cornice Frieze (y = 0 .. 90).
 */
function drawTopKhekerFrieze(ctx, w) {
  ctx.save();

  ctx.fillStyle = '#ead8aa';
  ctx.fillRect(0, 0, w, 90);

  // Top polychrome block border (y = 0..15)
  drawBlockBorder(ctx, 0, 0, w, 15);

  // Iconic knotted papyrus-bundle Kheker ornaments (y = 17..72)
  const unitW = 31.25;
  const count = Math.ceil(w / unitW);
  for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * unitW;
    const baseY = 71;
    const topY = 20;

    ctx.save();
    ctx.translate(cx, 0);

    // Outer slender spear tip of knotted papyrus stalks
    ctx.fillStyle = PAL.malachite;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.quadraticCurveTo(5.5, topY + 13, 4.2, topY + 23);
    ctx.lineTo(-4.2, topY + 23);
    ctx.quadraticCurveTo(-5.5, topY + 13, 0, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rounded bulbous papyrus knot body
    ctx.fillStyle = PAL.lapis;
    ctx.beginPath();
    ctx.moveTo(-4.4, topY + 27);
    ctx.bezierCurveTo(-12.5, topY + 31, -12.0, baseY - 6, -5.5, baseY);
    ctx.lineTo(5.5, baseY);
    ctx.bezierCurveTo(12.0, baseY - 6, 12.5, topY + 31, 4.4, topY + 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner nested iron-red & gold core oval
    ctx.fillStyle = PAL.ironRed;
    ctx.beginPath();
    ctx.ellipse(0, topY + 39, 6.2, 9.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.ellipse(0, topY + 39, 3.0, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Horizontal tied binding bands at neck of kheker
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(-5.6, topY + 22, 11.2, 5.2);
    ctx.strokeRect(-5.6, topY + 22, 11.2, 5.2);

    // Alternating tiny hanging lotus bud between khekers
    if (i < count) {
      const bx = unitW * 0.5;
      ctx.fillStyle = i % 2 === 0 ? PAL.ironRed : PAL.gold;
      ctx.beginPath();
      ctx.moveTo(bx, baseY);
      ctx.quadraticCurveTo(bx - 4.2, baseY - 12, bx, baseY - 21);
      ctx.quadraticCurveTo(bx + 4.2, baseY - 12, bx, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Lower polychrome block border separating frieze from main register (y = 73..89)
  drawBlockBorder(ctx, 0, 73, w, 16);

  ctx.fillStyle = 'rgba(72, 46, 20, 0.14)';
  ctx.fillRect(0, 89, w, 5);
  ctx.restore();
}

/**
 * Draw Bottom Monumental Egyptian Dado Register (y = 790 .. 1000).
 * Keeps ROAD_Y = 790 crisp and seamlessly aligned at x = 0 and x = 1000.
 */
function drawBottomDadoRegister(ctx, w, h) {
  ctx.save();

  // Continuous painted limestone baseline right along ROAD_Y = 790
  ctx.fillStyle = '#d8be86';
  ctx.fillRect(0, ROAD_Y - 2, w, 14);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, ROAD_Y, w, 3.2);

  // Subtle carved ashlar joint ticks along road ledge
  ctx.strokeStyle = 'rgba(72, 48, 22, 0.28)';
  ctx.lineWidth = 1.4;
  for (let x = 62.5; x < w; x += 125) {
    ctx.beginPath();
    ctx.moveTo(x, ROAD_Y + 2);
    ctx.lineTo(x, ROAD_Y + 12);
    ctx.stroke();
  }

  // Polychrome Egyptian block-border directly under baseline (y = 802..820)
  drawBlockBorder(ctx, 0, 802, w, 18);

  // Classic Theban red-ochre & Pharaoh-gold broad horizontal dado stripes
  ctx.fillStyle = PAL.ironRed;
  ctx.fillRect(0, 820, w, 17);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 837, w, 2.5);

  ctx.fillStyle = PAL.gold;
  ctx.fillRect(0, 839.5, w, 14);
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 853.5, w, 2.5);

  // Egyptian blue band with geometric golden lotus-diamond chain
  ctx.fillStyle = PAL.lapis;
  ctx.fillRect(0, 856, w, 18);
  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  for (let x = 20; x < w; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 859);
    ctx.lineTo(x + 9, 865);
    ctx.lineTo(x, 871);
    ctx.lineTo(x - 9, 865);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 874, w, 3);

  // Deep monumental dark obsidian-umber dado foundation (y = 877 .. 1000)
  ctx.fillStyle = PAL.dadoDark;
  ctx.fillRect(0, 877, w, h - 877);

  // Carved stone panel divisions & crisp stylized Nile papyrus/lotus dado frieze
  const cellW = 62.5;
  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * cellW;

    ctx.strokeStyle = 'rgba(217, 164, 56, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(i * cellW, 879);
    ctx.lineTo(i * cellW, h);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, h);
    ctx.strokeStyle = 'rgba(240, 197, 94, 0.48)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -76);
    ctx.stroke();

    if (i % 2 === 0) {
      // Open papyrus fan umbel in malachite & gold
      ctx.fillStyle = 'rgba(45, 117, 100, 0.72)';
      ctx.strokeStyle = 'rgba(240, 197, 94, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.quadraticCurveTo(-18, -86, -15, -104);
      ctx.quadraticCurveTo(0, -98, 15, -104);
      ctx.quadraticCurveTo(18, -86, 0, -72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(0, -74);
        ctx.lineTo(k * 5.2, -101);
        ctx.stroke();
      }
    } else {
      // Closed blue lotus bud in lapis & gold
      ctx.fillStyle = 'rgba(38, 100, 146, 0.76)';
      ctx.strokeStyle = 'rgba(240, 197, 94, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -74);
      ctx.bezierCurveTo(-12, -82, -10, -98, 0, -108);
      ctx.bezierCurveTo(10, -98, 12, -82, 0, -74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw authentic red-ochre 18-square artist squaring grid ("弹线红比例打格底稿线")
 * plus draftsman calibration ticks, Egyptian tally numerals, and red-ochre compass arcs!
 */
function drawArtistSquaringGrid(ctx, w) {
  const rng = createRng('egypt_red_canon_grid_18_v2');
  ctx.save();

  // Horizontal red-ochre string-snapped grid lines from ROAD_Y upward (18-square canon + upper register)
  for (let row = 1; row <= 23; row++) {
    const gy = ROAD_Y - row * GRID_UNIT;
    if (gy < 98) break;

    const isCanonLandmark = row === 6 || row === 9 || row === 12 || row === 16 || row === 18;
    const baseAlpha = row <= 18 ? (isCanonLandmark ? 0.5 : 0.28) : 0.14;

    ctx.strokeStyle = PAL.gridRed;
    ctx.lineWidth = isCanonLandmark ? 1.5 : 1.0;
    ctx.globalAlpha = baseAlpha;
    ctx.beginPath();
    for (let x = 112; x <= w - 22; x += 48) {
      const jitter = rng.range(-0.45, 0.45);
      if (x === 112) ctx.moveTo(x, gy + jitter);
      else ctx.lineTo(x, gy + jitter);
    }
    ctx.stroke();
  }

  // Vertical red-ochre plumb grid lines centered symmetrically around x = 500
  for (let col = -24; col <= 29; col++) {
    const gx = 500 + col * GRID_UNIT;
    if (gx < 114 || gx > w - 22) continue;

    const inCenterBay = gx >= 318 && gx <= 682;
    const isCenterPlumb = col === 0;
    const topLim = inCenterBay ? 448 : GRID_TOP_Y - 16;

    ctx.strokeStyle = PAL.gridRed;
    ctx.lineWidth = isCenterPlumb ? 1.75 : 0.98;
    ctx.globalAlpha = isCenterPlumb ? 0.56 : inCenterBay ? 0.32 : 0.19;
    ctx.beginPath();
    ctx.moveTo(gx, topLim);
    ctx.lineTo(gx + rng.range(-0.4, 0.4), ROAD_Y);
    ctx.stroke();
  }

  // Subtle draftsman red-ochre pentimenti / drafting construction marks in central canon bay (x = 500)
  ctx.strokeStyle = PAL.gridRed;
  ctx.fillStyle = PAL.gridRed;

  // Faint drafting compass circles marking exact wheel radii on grid row 0..5.5
  const wheelOffset = 58 * 1.24;
  const wheelR = 36 * 1.24;
  ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.34;
  ctx.setLineDash([6, 5]);
  for (const dir of [-1, 1]) {
    const wx = 500 + dir * wheelOffset;
    const wy = ROAD_Y - wheelR;
    ctx.beginPath();
    ctx.arc(wx, wy, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(wx - 8, wy);
    ctx.lineTo(wx + 8, wy);
    ctx.moveTo(wx, wy - 8);
    ctx.lineTo(wx, wy + 8);
    ctx.stroke();
    ctx.setLineDash([6, 5]);
  }
  ctx.setLineDash([]);

  // Canon level calibration ticks + Egyptian numeral tallies (6, 9, 12, 16, 18) flanking central bay
  const canonTicks = [
    { row: 6, strokes: 6 },
    { row: 9, strokes: 9 },
    { row: 12, strokes: 12 },
    { row: 16, strokes: 16 },
    { row: 18, strokes: 18 },
  ];
  ctx.globalAlpha = 0.56;
  ctx.lineWidth = 1.5;
  for (const tk of canonTicks) {
    const ty = ROAD_Y - tk.row * GRID_UNIT;
    ctx.beginPath();
    ctx.moveTo(334, ty);
    ctx.lineTo(350, ty);
    ctx.moveTo(650, ty);
    ctx.lineTo(666, ty);
    ctx.stroke();

    // Ancient Egyptian numeral beside left calibration tick (∩ = 10, | = 1)
    const tens = Math.floor(tk.strokes / 10);
    const ones = tk.strokes % 10;
    let nx = 307;
    if (tens > 0) {
      ctx.beginPath();
      ctx.moveTo(nx, ty + 4);
      ctx.lineTo(nx, ty - 3);
      ctx.arc(nx + 3.4, ty - 3, 3.4, Math.PI, 0, false);
      ctx.lineTo(nx + 6.8, ty + 4);
      ctx.stroke();
      nx += 10.5;
    }
    const topRowCount = Math.min(ones, 4);
    for (let u = 0; u < topRowCount; u++) {
      ctx.beginPath();
      ctx.moveTo(nx + u * 3.5, ty - 4.5);
      ctx.lineTo(nx + u * 3.5, ty + 4.5);
      ctx.stroke();
    }
    if (ones > 4) {
      for (let u = 4; u < ones; u++) {
        ctx.beginPath();
        ctx.moveTo(nx + (u - 4) * 3.5, ty + 6.5);
        ctx.lineTo(nx + (u - 4) * 3.5, ty + 12.5);
        ctx.stroke();
      }
    }
  }

  // Red-ochre corner registration brackets & top snap-line chalk dots along hairline (row 18 = y 502)
  ctx.globalAlpha = 0.48;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  // Upper-left & upper-right canon bay corner marks
  ctx.moveTo(350, GRID_TOP_Y + 12);
  ctx.lineTo(350, GRID_TOP_Y);
  ctx.lineTo(364, GRID_TOP_Y);
  ctx.moveTo(650, GRID_TOP_Y + 12);
  ctx.lineTo(650, GRID_TOP_Y);
  ctx.lineTo(636, GRID_TOP_Y);
  ctx.stroke();

  for (let i = 0; i < 9; i++) {
    const dx = 372 + i * 32;
    ctx.beginPath();
    ctx.arc(dx, GRID_TOP_Y, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw authentic Egyptian architectural papyrus bundle column along the left margin (x = 40..108)
 * below the title card, framing the left side of the tomb wall cleanly.
 */
function drawLeftTempleColumn(ctx) {
  ctx.save();
  const cx = 74;
  const topY = 232;
  const botY = ROAD_Y;

  const shaftW = 34;
  ctx.fillStyle = '#d7bc7c';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.fillRect(cx - shaftW * 0.5, topY + 42, shaftW, botY - (topY + 42) - 18);
  ctx.strokeRect(cx - shaftW * 0.5, topY + 42, shaftW, botY - (topY + 42) - 18);

  // Vertical bundled papyrus reed grooves
  ctx.strokeStyle = 'rgba(72, 48, 22, 0.38)';
  ctx.lineWidth = 1.2;
  for (const dx of [-10, -3.5, 3.5, 10]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, topY + 44);
    ctx.lineTo(cx + dx, botY - 20);
    ctx.stroke();
  }

  // Polychrome necking bands below capital
  const bandColors = [PAL.lapis, PAL.gold, PAL.ironRed, PAL.malachite, PAL.gold];
  for (let i = 0; i < bandColors.length; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(cx - shaftW * 0.5 - 2, topY + 42 + i * 6.5, shaftW + 4, 6.5);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - shaftW * 0.5 - 2, topY + 42 + i * 6.5, shaftW + 4, 6.5);
  }

  // Open bell-shaped Papyrus Capital
  ctx.fillStyle = PAL.malachite;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(cx - 19, topY + 42);
  ctx.bezierCurveTo(cx - 24, topY + 24, cx - 38, topY + 14, cx - 36, topY + 4);
  ctx.lineTo(cx + 36, topY + 4);
  ctx.bezierCurveTo(cx + 38, topY + 14, cx + 24, topY + 24, cx + 19, topY + 42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  for (let k = -3; k <= 3; k++) {
    ctx.strokeStyle = k % 2 === 0 ? PAL.goldLight : PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + k * 4.5, topY + 41);
    ctx.lineTo(cx + k * 9.5, topY + 6);
    ctx.stroke();
  }

  // Square abacus block atop capital
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.fillRect(cx - 24, topY - 6, 48, 10);
  ctx.strokeRect(cx - 24, topY - 6, 48, 10);

  // Tapered triangular lotus-petal base above ROAD_Y
  ctx.fillStyle = PAL.lapis;
  ctx.beginPath();
  ctx.moveTo(cx - 26, botY);
  ctx.lineTo(cx - 19, botY - 18);
  ctx.lineTo(cx + 19, botY - 18);
  ctx.lineTo(cx + 26, botY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal banded column cartouche markings
  ctx.strokeStyle = PAL.lapis;
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.62;
  for (let y = topY + 124; y < botY - 80; y += 64) {
    ctx.beginPath();
    ctx.moveTo(cx - 10, y);
    ctx.lineTo(cx + 10, y);
    ctx.moveTo(cx - 8, y + 6);
    ctx.lineTo(cx + 8, y + 6);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw a single crisp mini Egyptian hieroglyph symbol at (cx, cy) scaled by `s`.
 */
function drawHieroglyph(ctx, type, cx, cy, s, color = PAL.ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (type) {
    case 'water': {
      ctx.strokeStyle = PAL.lapis;
      ctx.lineWidth = 1.9;
      for (let row = -1; row <= 1; row++) {
        const y = row * 4.5;
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const x = -13 + i * 4.3;
          const yy = y + (i % 2 === 0 ? -1.8 : 1.8);
          if (i === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      break;
    }
    case 'reed': {
      ctx.fillStyle = PAL.malachite;
      ctx.beginPath();
      ctx.moveTo(-2, 11);
      ctx.lineTo(-2, -10);
      ctx.quadraticCurveTo(6, -9, 6, -2);
      ctx.lineTo(-2, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, 11);
      ctx.lineTo(-2, -10);
      ctx.stroke();
      break;
    }
    case 'ankh': {
      ctx.strokeStyle = PAL.goldDark;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(0, -6.5, 4.2, 5.5, 0, 0, Math.PI * 2);
      ctx.moveTo(-7.5, 0.5);
      ctx.lineTo(7.5, 0.5);
      ctx.moveTo(0, -1);
      ctx.lineTo(0, 12);
      ctx.stroke();
      break;
    }
    case 'eye': {
      ctx.fillStyle = PAL.ivory;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(0, -6.5, 10, 0);
      ctx.quadraticCurveTo(0, 5.5, -10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.lapis;
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-11, -5);
      ctx.quadraticCurveTo(0, -10, 12, -4);
      ctx.moveTo(10, 0);
      ctx.lineTo(14, 1);
      ctx.moveTo(0, 4);
      ctx.lineTo(0, 10);
      ctx.moveTo(2, 4);
      ctx.quadraticCurveTo(9, 7, 7, 11);
      ctx.stroke();
      break;
    }
    case 'bird': {
      ctx.fillStyle = PAL.ironRed;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(-2, 2, 7.5, 4.5, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3, -1);
      ctx.lineTo(5, -7);
      ctx.lineTo(13, -5);
      ctx.lineTo(7, -2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, 6.5);
      ctx.lineTo(-4, 11);
      ctx.moveTo(2, 6.5);
      ctx.lineTo(3, 11);
      ctx.stroke();
      break;
    }
    case 'wheel': {
      ctx.fillStyle = PAL.gold;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-8.5, 0);
      ctx.lineTo(8.5, 0);
      ctx.moveTo(0, -8.5);
      ctx.lineTo(0, 8.5);
      ctx.moveTo(-6, -6);
      ctx.lineTo(6, 6);
      ctx.moveTo(6, -6);
      ctx.lineTo(-6, 6);
      ctx.stroke();
      break;
    }
    case 'sun': {
      ctx.fillStyle = PAL.ironRed;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'djed': {
      ctx.fillStyle = PAL.lapis;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.3;
      ctx.fillRect(-3.5, -10, 7, 21);
      ctx.strokeRect(-3.5, -10, 7, 21);
      for (const yy of [-9, -6, -3]) {
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(-7.5, yy, 15, 2.2);
        ctx.strokeRect(-7.5, yy, 15, 2.2);
      }
      break;
    }
    case 'palette': {
      // Egyptian Scribe's Hieroglyph ("sesh" — reed pen, ink palette, water pot)
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(-7, -9, 5, 18);
      ctx.strokeRect(-7, -9, 5, 18);
      ctx.fillStyle = PAL.ironRed;
      ctx.beginPath();
      ctx.arc(-4.5, -4, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.ink;
      ctx.beginPath();
      ctx.arc(-4.5, 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(2, -10);
      ctx.lineTo(2, 10);
      ctx.moveTo(-4, -9);
      ctx.quadraticCurveTo(3, -12, 8, -4);
      ctx.stroke();
      ctx.fillStyle = PAL.lapis;
      ctx.beginPath();
      ctx.arc(8, 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'miniBike': {
      // Deadpan sacred miniature bicycle glyph tucked solemnly among tomb hieroglyphs!
      ctx.strokeStyle = PAL.ironRed;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(-7.5, 4, 4.5, 0, Math.PI * 2);
      ctx.moveTo(12, 4);
      ctx.arc(7.5, 4, 4.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-7.5, 4);
      ctx.lineTo(-1, 4);
      ctx.lineTo(-3, -3.5);
      ctx.lineTo(5.5, -3.5);
      ctx.lineTo(-1, 4);
      ctx.moveTo(5.5, -3.5);
      ctx.lineTo(7.5, 4);
      ctx.moveTo(5.5, -3.5);
      ctx.lineTo(4.5, -6.5);
      ctx.lineTo(2, -6.5);
      ctx.stroke();
      break;
    }
    case 'scarab': {
      ctx.fillStyle = PAL.malachite;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 2, 7.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.lineTo(0, 11.5);
      ctx.moveTo(-7.2, -1);
      ctx.lineTo(7.2, -1);
      ctx.stroke();
      ctx.fillStyle = PAL.ironRed;
      ctx.beginPath();
      ctx.arc(0, -11.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * 5, -5);
        ctx.lineTo(dir * 9, -10);
        ctx.moveTo(dir * 7, 1);
        ctx.lineTo(dir * 12, -1);
        ctx.moveTo(dir * 6, 6);
        ctx.lineTo(dir * 11, 10);
        ctx.stroke();
      }
      break;
    }
    case 'loaf': {
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(0, 4, 8, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      ctx.fillStyle = PAL.malachite;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.quadraticCurveTo(-5, -2, -2, -10);
      ctx.quadraticCurveTo(4, -8, 3, 2);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw a framed block of vertical tomb hieroglyphic inscription columns.
 */
function drawHieroglyphBlock(ctx, startX, topY, colW, rowH, cols) {
  const botY = topY + cols[0].length * rowH + 12;
  ctx.save();

  ctx.fillStyle = 'rgba(244, 232, 198, 0.36)';
  ctx.fillRect(startX, topY, cols.length * colW, botY - topY);

  for (let c = 0; c <= cols.length; c++) {
    const x = startX + c * colW;
    ctx.strokeStyle = PAL.lapis;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = 0.56;
    ctx.beginPath();
    ctx.moveTo(x, topY);
    ctx.lineTo(x, botY);
    ctx.stroke();

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 0.8;
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(x - 2, topY);
    ctx.lineTo(x - 2, botY);
    ctx.moveTo(x + 2, topY);
    ctx.lineTo(x + 2, botY);
    ctx.stroke();
  }

  ctx.globalAlpha = 0.58;
  ctx.strokeStyle = PAL.ironRed;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(startX, topY);
  ctx.lineTo(startX + cols.length * colW, topY);
  ctx.moveTo(startX, botY);
  ctx.lineTo(startX + cols.length * colW, botY);
  ctx.stroke();

  ctx.globalAlpha = 0.76;
  for (let c = 0; c < cols.length; c++) {
    const cx = startX + (c + 0.5) * colW;
    const glyphs = cols[c];
    for (let r = 0; r < glyphs.length; r++) {
      const cy = topY + 21 + r * rowH;
      drawHieroglyph(ctx, glyphs[r], cx, cy, 0.94);
    }
  }

  ctx.restore();
}

/**
 * Draw protective Sacred Wedjat Eye of Horus medallion in the left-mid upper wall (balances composition!).
 */
function drawSacredWedjatMedallion(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.88;

  // Faint carved lapis & gold lotus-petal frame around Eye of Horus
  ctx.fillStyle = 'rgba(244, 232, 198, 0.5)';
  ctx.strokeStyle = PAL.lapis;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-52, -32, 104, 64, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-47, -27, 94, 54);

  // Large iconic Eye of Horus (Wedjat)
  ctx.save();
  ctx.translate(-2, -2);
  ctx.scale(2.15, 2.15);
  drawHieroglyph(ctx, 'eye', 0, 0, 1.0);
  ctx.restore();

  ctx.restore();
}

/**
 * Draw symmetrical Winged Sun Disc (Behdety) hovering ceremonially above the central pose bay (cx = 500, cy = 410).
 */
function drawWingedSunDisc(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);

    // Outer primary feather tier (Egyptian Blue)
    ctx.fillStyle = PAL.lapis;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.quadraticCurveTo(96, -22, 170, -2);
    ctx.lineTo(158, 15);
    ctx.quadraticCurveTo(94, 10, 20, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Middle feather tier (Malachite Green)
    ctx.fillStyle = PAL.malachite;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.quadraticCurveTo(86, -20, 144, -5);
    ctx.lineTo(134, 6);
    ctx.quadraticCurveTo(80, 2, 20, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upper covert shoulder tier (Pharaoh Gold)
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.quadraticCurveTo(72, -18, 110, -8);
    ctx.lineTo(102, -1);
    ctx.quadraticCurveTo(64, -4, 22, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp individual feather quill lines
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.1;
    for (let f = 1; f <= 11; f++) {
      const t = f / 12;
      const fx = lerp(28, 156, t);
      const fy0 = lerp(-6, -3, t);
      const fy1 = lerp(13, 14, t);
      ctx.beginPath();
      ctx.moveTo(fx, fy0);
      ctx.lineTo(fx + 5, fy1);
      ctx.stroke();
    }

    // Twin protective Uraeus cobras flanking the sun disc
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(15, 6);
    ctx.bezierCurveTo(28, 8, 30, 24, 20, 28);
    ctx.stroke();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = PAL.ironRed;
    ctx.beginPath();
    ctx.arc(21, 27, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  // Central sacred Ra Sun Disc
  ctx.fillStyle = PAL.ironRed;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the centerpiece Ornate Golden Rope Royal Cartouche ("王名框") in upper-right wall:
 * - Crowned by Sun Disc & twin tall royal ostrich plumes
 * - Braided gold shen-rope oval & horizontal tied base knot
 * - Top hieroglyphs (water ripples, reed, sacred bird, solar wheel)
 * - Clearly carved vertical Chinese characters 「鹈 鹕 测 试」
 * - Bottom sacred Scarab & flanking Ankhs!
 */
function drawRoyalCartouche(ctx, cx, topY) {
  ctx.save();
  ctx.translate(cx, topY);

  // 1. Royal Double Plume & Sun Disc Crown atop the Cartouche
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.fillStyle = PAL.lapis;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 42);
    ctx.bezierCurveTo(6, 20, 12, 6, 22, 2);
    ctx.bezierCurveTo(26, 12, 23, 30, 15, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(8, 41);
    ctx.quadraticCurveTo(14, 22, 19, 9);
    ctx.quadraticCurveTo(18, 26, 13, 41);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-26, 22);
  ctx.quadraticCurveTo(-18, 42, 0, 42);
  ctx.quadraticCurveTo(18, 42, 26, 22);
  ctx.stroke();

  ctx.fillStyle = PAL.ironRed;
  ctx.beginPath();
  ctx.arc(0, 30, 11.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 2.0;
  ctx.stroke();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 2. Main Vertical Golden Rope Cartouche Capsule
  const capX = -68;
  const capY = 44;
  const capW = 136;
  const capH = 296;
  const capR = 66;

  // Recessed plaster shadow
  ctx.fillStyle = 'rgba(72, 46, 18, 0.24)';
  ctx.beginPath();
  ctx.roundRect(capX + 3, capY + 4, capW, capH, capR);
  ctx.fill();

  // Outer braided Pharaoh-gold rope ring
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(capX, capY, capW, capH, capR);
  ctx.fill();
  ctx.stroke();

  // Braided diagonal rope twists clipped to gold capsule
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(capX, capY, capW, capH, capR);
  ctx.clip();
  ctx.strokeStyle = PAL.goldDark;
  ctx.lineWidth = 1.8;
  for (let ry = capY - 60; ry < capY + capH + 60; ry += 11) {
    ctx.beginPath();
    ctx.moveTo(capX - 10, ry);
    ctx.lineTo(capX + capW + 10, ry + 18);
    ctx.stroke();
  }
  ctx.restore();

  // Inner Egyptian-blue enamel trim band
  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(capX + 10, capY + 10, capW - 20, capH - 20, capR - 10);
  ctx.fill();
  ctx.stroke();

  // Inner ivory-limestone carved inscription tablet
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.goldDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(capX + 15, capY + 15, capW - 30, capH - 30, capR - 15);
  ctx.fill();
  ctx.stroke();

  // 3. Top Hieroglyphic Invocation inside Cartouche (water ripples, reed, bird, wheel)
  drawHieroglyph(ctx, 'water', 0, capY + 34, 1.05);
  drawHieroglyph(ctx, 'reed', -27, capY + 58, 0.94);
  drawHieroglyph(ctx, 'bird', 0, capY + 58, 0.98);
  drawHieroglyph(ctx, 'wheel', 27, capY + 58, 0.94);

  // Ornamental iron-red & gold divider bar above Chinese inscription
  ctx.fillStyle = PAL.ironRed;
  ctx.fillRect(-40, capY + 75, 80, 3.0);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-40, capY + 79, 80, 2.2);

  // 4. Centerpiece Carved Vertical Chinese Inscription: 「鹈 鹕 测 试」
  const chars = ['鹈', '鹕', '测', '试'];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 36px "Songti SC", "STSong", "Noto Serif SC", serif';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cy = capY + 106 + i * 39;

    // Subtle carved stele seal frame around each glyph
    ctx.strokeStyle = 'rgba(181, 74, 52, 0.25)';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(-23, cy - 18, 46, 36);

    // Incised stone gold-ochre bevel highlight
    ctx.fillStyle = 'rgba(217, 164, 56, 0.56)';
    ctx.fillText(ch, 1.5, cy + 1.5);

    // Deep charcoal-lapis carved glyph
    ctx.fillStyle = '#152230';
    ctx.fillText(ch, 0, cy);
  }
  ctx.restore();

  // Lower divider bar
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-38, capY + 246, 76, 2.2);
  ctx.fillStyle = PAL.ironRed;
  ctx.fillRect(-38, capY + 249.5, 76, 2.6);

  // 5. Sacred Scarab & Flanking Ankhs at lower inside tip
  drawHieroglyph(ctx, 'scarab', 0, capY + 268, 0.88);
  drawHieroglyph(ctx, 'ankh', -27, capY + 267, 0.65);
  drawHieroglyph(ctx, 'ankh', 27, capY + 267, 0.65);

  // 6. Iconic Horizontal Tied Shen-Rope Knot Base Bar beneath Cartouche
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-80, capY + capH - 3, 160, 15, 7.5);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  for (let kx = -62; kx <= 62; kx += 12) {
    ctx.beginPath();
    ctx.moveTo(kx, capY + capH - 2);
    ctx.lineTo(kx + 4, capY + capH + 11);
    ctx.stroke();
  }

  // Central malachite & iron-red binding clasp on knot bar
  ctx.fillStyle = PAL.malachite;
  ctx.fillRect(-16, capY + capH - 4, 32, 17);
  ctx.strokeRect(-16, capY + capH - 4, 32, 17);
  ctx.fillStyle = PAL.ironRed;
  ctx.fillRect(-6, capY + capH - 2, 12, 13);
  ctx.strokeRect(-6, capY + capH - 2, 12, 13);

  ctx.restore();
}

/**
 * Draw authentic Egyptian Usekh multi-tiered beaded collar around an ellipse/arc.
 */
function drawUsekhCollar(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const bands = [
    { scale: 1.0, fill: PAL.ironRed },
    { scale: 0.84, fill: PAL.malachite },
    { scale: 0.68, fill: PAL.lapis },
    { scale: 0.52, fill: PAL.gold },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.fill;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * b.scale, ry * b.scale, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.05;
  for (let a = 0.25; a <= Math.PI - 0.25; a += 0.34) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * rx * 0.52, Math.sin(a) * ry * 0.52);
    ctx.lineTo(Math.cos(a) * rx * 0.96, Math.sin(a) * ry * 0.96);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw canonical New Kingdom profile head with layered black wig & frontal kohl-lined almond eye.
 */
function drawEgyptianHead(ctx, hx, hy, scale = 1) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(scale, scale);

  ctx.fillStyle = PAL.skinOchre;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-7, 16);
  ctx.lineTo(-7, -14);
  ctx.lineTo(8, -14);
  ctx.lineTo(13, -4);
  ctx.lineTo(17, 1);
  ctx.lineTo(13, 3);
  ctx.lineTo(14.5, 7);
  ctx.lineTo(12, 11);
  ctx.lineTo(5, 12);
  ctx.lineTo(4, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Layered New Kingdom jet-black tripartite wig
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.moveTo(10, -13);
  ctx.quadraticCurveTo(4, -22, -7, -20);
  ctx.bezierCurveTo(-18, -18, -21, 0, -18, 17);
  ctx.lineTo(-4, 16);
  ctx.lineTo(-3, -6);
  ctx.lineTo(10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden royal headband fillet
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-15, -13);
  ctx.lineTo(10, -12);
  ctx.lineTo(10, -8.5);
  ctx.lineTo(-16, -9.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Frontal kohl-lined almond eye on profile face
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(1.5, -4.5);
  ctx.quadraticCurveTo(6.5, -8.2, 11.2, -4.5);
  ctx.quadraticCurveTo(6.5, -1.2, 1.5, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(6.5, -4.6, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1.5, -4.5);
  ctx.lineTo(-1.5, -4.0);
  ctx.moveTo(0.5, -8.5);
  ctx.quadraticCurveTo(6.5, -11.2, 12.0, -7.8);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw Standing Egyptian Draftsman #1 (Left, x = 192, facing right)
 * holding a Royal Cubit Measuring Rod & scribe palette to verify the pelican's proportions!
 */
function drawStandingDraftsman(ctx, x, y, egyptianBlend, beatPulse) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.92;

  const measureRaise = egyptianBlend;
  const brushDab = Math.sin(beatPulse * Math.PI) * 3.0;

  // Rear leg
  ctx.fillStyle = PAL.skinDark;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-14, -108);
  ctx.lineTo(-28, -54);
  ctx.lineTo(-34, -8);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-42, 0);
  ctx.lineTo(-42, -9);
  ctx.lineTo(-36, -54);
  ctx.lineTo(-24, -108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front leg
  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(2, -108);
  ctx.lineTo(22, -52);
  ctx.lineTo(24, -8);
  ctx.lineTo(44, -4);
  ctx.lineTo(44, 0);
  ctx.lineTo(14, 0);
  ctx.lineTo(13, -52);
  ctx.lineTo(-8, -108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp ivory pleated linen kilt (Shendyt)
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-24, -158);
  ctx.lineTo(18, -158);
  ctx.lineTo(30, -96);
  ctx.lineTo(-30, -96);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(130, 108, 72, 0.55)';
  ctx.lineWidth = 1.1;
  for (let px = -18; px <= 18; px += 6) {
    ctx.beginPath();
    ctx.moveTo(px * 0.85, -152);
    ctx.lineTo(px * 1.25, -97);
    ctx.stroke();
  }

  // Golden & lapis ceremonial waist belt + hanging front apron
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.fillRect(-24, -163, 42, 9);
  ctx.strokeRect(-24, -163, 42, 9);

  ctx.fillStyle = PAL.lapis;
  ctx.beginPath();
  ctx.moveTo(-2, -154);
  ctx.lineTo(14, -154);
  ctx.lineTo(18, -106);
  ctx.lineTo(4, -106);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Frontal canonical broad-shouldered torso
  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(-28, -220);
  ctx.lineTo(26, -220);
  ctx.lineTo(18, -163);
  ctx.lineTo(-22, -163);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawUsekhCollar(ctx, -1, -220, 25, 19);

  // Rear arm holding wooden Egyptian Scribe Palette with red & black ink cakes
  ctx.fillStyle = PAL.skinDark;
  ctx.beginPath();
  ctx.moveTo(-26, -216);
  ctx.lineTo(-42, -178);
  ctx.lineTo(-22, -164);
  ctx.lineTo(-16, -172);
  ctx.lineTo(-31, -182);
  ctx.lineTo(-18, -210);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.goldDark;
  ctx.fillRect(-28, -188, 12, 34);
  ctx.strokeRect(-28, -188, 12, 34);
  ctx.fillStyle = PAL.gridRed;
  ctx.beginPath();
  ctx.arc(-22, -180, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(-22, -171, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Forward arm raising Royal Cubit Measuring Rod squarely into canon sightline during Bar 2!
  const elbowX = lerp(34, 46, measureRaise);
  const elbowY = lerp(-182, -200, measureRaise);
  const handX = lerp(52, 66, measureRaise);
  const handY = lerp(-188, -218, measureRaise) + brushDab * (1 - measureRaise * 0.7);

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 12.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(22, -214);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  ctx.strokeStyle = PAL.skinOchre;
  ctx.lineWidth = 8.5;
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.fillRect(handX - 7, handY - 5, 7, 10);
  ctx.strokeRect(handX - 7, handY - 5, 7, 10);

  // Royal Cubit Measuring Rod
  ctx.save();
  ctx.translate(handX + 4, handY - 2);
  ctx.rotate(lerp(0.2, 0.0, measureRaise));
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-10, -4, 68, 8);
  ctx.strokeRect(-10, -4, 68, 8);
  for (let tx = -4; tx <= 52; tx += 8) {
    ctx.beginPath();
    ctx.moveTo(tx, -4);
    ctx.lineTo(tx, 1);
    ctx.stroke();
  }
  ctx.restore();

  drawEgyptianHead(ctx, -2, -242, 1.06);

  ctx.restore();
}

/**
 * Draw Kneeling Master Scribe #2 (Right-of-center, x = 754, facing left toward the Pelican!)
 * cleanly separated from the Hero Pause at x = 500!
 */
function drawKneelingScribe(ctx, x, y, egyptianBlend, globalT) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  ctx.globalAlpha = 0.9;

  const writeOsc = Math.sin(globalT * 7.5) * (1 - egyptianBlend * 0.92) * 3.5;

  // Back kneeling leg flat on ground
  ctx.fillStyle = PAL.skinDark;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-18, -56);
  ctx.lineTo(-42, -16);
  ctx.lineTo(-48, 0);
  ctx.lineTo(2, 0);
  ctx.lineTo(2, -12);
  ctx.lineTo(-24, -14);
  ctx.lineTo(-6, -54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front raised knee & flat foot on ground
  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(-4, -58);
  ctx.lineTo(30, -56);
  ctx.lineTo(34, -8);
  ctx.lineTo(52, -4);
  ctx.lineTo(52, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(18, -42);
  ctx.lineTo(-10, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ivory linen wrap kilt
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-24, -88);
  ctx.lineTo(16, -88);
  ctx.lineTo(32, -46);
  ctx.lineTo(-26, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-24, -93, 40, 8);
  ctx.strokeRect(-24, -93, 40, 8);

  // Frontal torso
  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(-24, -150);
  ctx.lineTo(24, -150);
  ctx.lineTo(16, -93);
  ctx.lineTo(-22, -93);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawUsekhCollar(ctx, 0, -150, 23, 17);

  // Extended arm holding unrolled Papyrus Scroll
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 11.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -144);
  ctx.lineTo(36, -116);
  ctx.lineTo(56, -118);
  ctx.stroke();
  ctx.strokeStyle = PAL.skinOchre;
  ctx.lineWidth = 7.8;
  ctx.stroke();

  // Unrolled Papyrus Scroll with red-ochre miniature bicycle diagram
  ctx.save();
  ctx.translate(60, -118);
  ctx.rotate(-0.18);
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-16, -24, 34, 42);
  ctx.strokeRect(-16, -24, 34, 42);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-18, -28, 38, 6);
  ctx.strokeRect(-18, -28, 38, 6);
  ctx.fillRect(-18, 16, 38, 6);
  ctx.strokeRect(-18, 16, 38, 6);

  ctx.strokeStyle = PAL.gridRed;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(-5, 6, 4.5, 0, Math.PI * 2);
  ctx.moveTo(12, 6);
  ctx.arc(8, 6, 4.5, 0, Math.PI * 2);
  ctx.moveTo(-8, -12);
  ctx.lineTo(10, -12);
  ctx.moveTo(-8, -6);
  ctx.lineTo(7, -6);
  ctx.stroke();
  ctx.restore();

  // Second hand holding delicate Reed Stylus writing on the scroll
  const penX = 46 + writeOsc;
  const penY = -124 + writeOsc * 0.4;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 10.5;
  ctx.beginPath();
  ctx.moveTo(-18, -142);
  ctx.lineTo(8, -112);
  ctx.lineTo(penX - 6, penY + 4);
  ctx.stroke();
  ctx.strokeStyle = PAL.skinDark;
  ctx.lineWidth = 7.0;
  ctx.stroke();

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(penX - 18, penY - 12);
  ctx.lineTo(penX + 8, penY + 4);
  ctx.stroke();

  drawEgyptianHead(ctx, 0, -171, 1.0);

  ctx.restore();
}

/**
 * Draw Standing Chief Overseer / Tomb Priest #3 (Far Right, x = 928, facing left)
 * holding a ceremonial weighted plumb-line to verify vertical canon alignment!
 */
function drawOverseerPriest(ctx, x, y, pelicanLocalX, egyptianBlend, globalT) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  ctx.globalAlpha = 0.9;

  const passProximity = smoothstep(140, 20, Math.abs(pelicanLocalX - x));
  const plumbSway =
    (passProximity * 0.34 * Math.sin(globalT * 8.0) + Math.sin(globalT * 2.1) * 0.03) *
    (1 - egyptianBlend * 0.95);

  ctx.fillStyle = PAL.skinDark;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-12, -108);
  ctx.lineTo(-24, -52);
  ctx.lineTo(-30, -8);
  ctx.lineTo(-10, -4);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-38, 0);
  ctx.lineTo(-38, -9);
  ctx.lineTo(-32, -54);
  ctx.lineTo(-22, -108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(2, -108);
  ctx.lineTo(20, -52);
  ctx.lineTo(22, -8);
  ctx.lineTo(42, -4);
  ctx.lineTo(42, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(12, -52);
  ctx.lineTo(-6, -108);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ankle-length High Priest ivory linen robe
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-22, -160);
  ctx.lineTo(18, -160);
  ctx.lineTo(26, -42);
  ctx.lineTo(-28, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.malachite;
  ctx.fillRect(-26, -54, 50, 12);
  ctx.strokeRect(-26, -54, 50, 12);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(-22, -164, 40, 8);
  ctx.strokeRect(-22, -164, 40, 8);

  // Frontal torso with diagonal linen sash
  ctx.fillStyle = PAL.skinOchre;
  ctx.beginPath();
  ctx.moveTo(-26, -218);
  ctx.lineTo(24, -218);
  ctx.lineTo(18, -164);
  ctx.lineTo(-20, -164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(-24, -218);
  ctx.lineTo(-10, -218);
  ctx.lineTo(18, -164);
  ctx.lineTo(4, -164);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawUsekhCollar(ctx, -1, -218, 24, 18);

  // Rear arm
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -212);
  ctx.lineTo(-34, -172);
  ctx.lineTo(-28, -148);
  ctx.stroke();
  ctx.strokeStyle = PAL.skinDark;
  ctx.lineWidth = 7.4;
  ctx.stroke();

  // Forward extended arm holding the Egyptian Plumb-Line (Merkhet)
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 11.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(20, -212);
  ctx.lineTo(44, -196);
  ctx.lineTo(62, -206);
  ctx.stroke();
  ctx.strokeStyle = PAL.skinOchre;
  ctx.lineWidth = 7.6;
  ctx.stroke();

  ctx.save();
  ctx.translate(63, -205);
  ctx.rotate(plumbSway);
  ctx.strokeStyle = PAL.gridRed;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 108);
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 104);
  ctx.quadraticCurveTo(8, 114, 0, 126);
  ctx.quadraticCurveTo(-8, 114, 0, 104);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  drawEgyptianHead(ctx, -2, -240, 1.04);

  ctx.restore();
}

/**
 * Era-native New Kingdom Wall-Painting Pelican + Golden Lapis Solar Bicycle renderer!
 * Flat opaque mineral pigments + crisp charcoal fresco contours (ZERO modern gradients/highlights!).
 * Smoothly transitions from cycling handlebars (egyptianBlend = 0) into razor-sharp 90° canonical
 * Egyptian offering posture (egyptianBlend = 1) during Bar 2!
 */
function drawEgyptianPelican(ctx, pose, x, y, egyptianBlend, ceremonialWheelAngle) {
  const { bike, pelican, wheelRadius: r, scale, tilt } = pose;
  const eb = clamp(egyptianBlend, 0, 1);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Flat fresco ground contact rule (no blurred modern drop shadow!)
  ctx.fillStyle = 'rgba(25, 21, 18, 0.22)';
  ctx.fillRect(-86, -1.5, 172, 4);

  // Helper: Sacred Solar Lotus Wheel
  const drawSolarWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    const petalCount = 8;
    for (let i = 0; i < petalCount; i++) {
      const a = ceremonialWheelAngle + (i / petalCount) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);

      ctx.strokeStyle = PAL.goldDark;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r - 6, 0);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? PAL.lapis : PAL.malachite;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(21, -5.2, r - 6.5, 0);
      ctx.quadraticCurveTo(21, 5.2, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = PAL.goldLight;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(r - 11, 0);
      ctx.stroke();

      ctx.restore();
    }

    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3.2, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 16; k++) {
      const a = ceremonialWheelAngle + (k / 16) * Math.PI * 2;
      ctx.fillStyle = k % 2 === 0 ? PAL.lapis : PAL.ironRed;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r - 3.2), Math.sin(a) * (r - 3.2), 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 6.0, 0, Math.PI * 2);
    ctx.stroke();

    // Central Ra Solar Disc Hub
    ctx.fillStyle = PAL.ironRed;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.goldLight;
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Helper: Golden inlaid Egyptian bicycle bar
  const drawEgyptianTube = (ax, ay, bx, by, outerW = 7.4, innerColor = PAL.lapis) => {
    ctx.save();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = outerW + 2.4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = outerW;
    ctx.stroke();

    ctx.strokeStyle = innerColor;
    ctx.lineWidth = outerW * 0.4;
    ctx.stroke();
    ctx.restore();
  };

  // Helper: Flat Egyptian profile bird leg with golden anklet & webbed foot
  const drawEgyptianLeg = (leg, isFar) => {
    ctx.save();
    const legFill = isFar ? PAL.skinDark : '#cf702d';

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 7.6;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    ctx.strokeStyle = legFill;
    ctx.lineWidth = 4.6;
    ctx.stroke();

    const ax = lerp(leg.mid.x, leg.end.x, 0.82);
    const ay = lerp(leg.mid.y, leg.end.y, 0.82);
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = legFill;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 13, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 8, leg.end.y + 5.5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // Helper: Canonical Egyptian 90° Wing!
  // Cleanly clears chest, neck, and raised gular pouch so the geometric Egyptian silhouette pops instantly!
  const drawCanonicalWing = (isNear) => {
    const sh = pelican.shoulder;
    const rigWing = isNear ? pelican.wingNear : pelican.wingFar;

    // Front wing extends forward clear of chest -> 90° UP -> flat offering palm forward!
    // Rear wing extends backward clear of tail -> 90° UP -> flat offering palm backward!
    const canonShoulder = isNear ? { x: sh.x + 6, y: sh.y - 5 } : { x: sh.x - 6, y: sh.y - 4 };
    const canonElbow = isNear ? { x: sh.x + 48, y: sh.y - 5 } : { x: sh.x - 42, y: sh.y - 4 };
    const canonWrist = isNear ? { x: sh.x + 48, y: sh.y - 30 } : { x: sh.x - 42, y: sh.y - 36 };
    const canonTip = isNear ? { x: sh.x + 67, y: sh.y - 30 } : { x: sh.x - 62, y: sh.y - 36 };

    const p0 = { x: lerp(rigWing.root.x, canonShoulder.x, eb), y: lerp(rigWing.root.y, canonShoulder.y, eb) };
    const p1 = { x: lerp(rigWing.mid.x, canonElbow.x, eb), y: lerp(rigWing.mid.y, canonElbow.y, eb) };
    const p2 = { x: lerp(rigWing.end.x, canonWrist.x, eb), y: lerp(rigWing.end.y, canonWrist.y, eb) };
    const p3 = { x: lerp(rigWing.end.x + 3, canonTip.x, eb), y: lerp(rigWing.end.y - 2, canonTip.y, eb) };

    ctx.save();
    const fillMain = isNear ? PAL.ivory : PAL.ivoryShade;

    if (eb < 0.08) {
      // Cycling fresco wing gripping handlebars
      ctx.fillStyle = fillMain;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p0.x - 14, p0.y + 4);
      ctx.quadraticCurveTo(p1.x - 10, p1.y + 15, p2.x + 2, p2.y + 3);
      ctx.lineTo(p2.x + 3, p2.y - 4);
      ctx.quadraticCurveTo(p0.x + 6, p0.y - 10, p0.x - 14, p0.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (isNear) {
        ctx.strokeStyle = PAL.lapis;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p0.x - 8, p0.y + 4);
        ctx.lineTo(p1.x - 3, p1.y + 7);
        ctx.stroke();
        ctx.strokeStyle = PAL.malachite;
        ctx.beginPath();
        ctx.moveTo(p0.x - 3, p0.y - 1);
        ctx.lineTo(p1.x + 3, p1.y + 3);
        ctx.stroke();
      }
    } else {
      const dir = isNear ? 1 : -1;

      // Draped Egyptian polychrome wing-feather curtain hanging cleanly beneath horizontal upper arm!
      ctx.fillStyle = PAL.lapis;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(p0.x + dir * 2, p0.y + 3);
      ctx.lineTo(p1.x, p1.y + 3);
      ctx.lineTo(p1.x - dir * 2, p1.y + 14 * eb + 3);
      ctx.lineTo(p0.x + dir * 4, p0.y + 11 * eb + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = PAL.malachite;
      ctx.beginPath();
      ctx.moveTo(p0.x + dir * 2, p0.y + 1);
      ctx.lineTo(p1.x, p1.y + 1);
      ctx.lineTo(p1.x - dir * 1, p1.y + 7.5 * eb + 1);
      ctx.lineTo(p0.x + dir * 3, p0.y + 6 * eb + 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Feather quill vertical ribs on draped fringe
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.0;
      for (let f = 1; f <= 4; f++) {
        const t = f / 5;
        const fx = lerp(p0.x + dir * 3, p1.x - dir * 1, t);
        const fy = lerp(p0.y + 2, p1.y + 2, t);
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy + 12 * eb);
        ctx.stroke();
      }

      // Crisp ivory bent 90-degree canonical Egyptian wing-arm (miter-sharp elbow!)
      ctx.save();
      ctx.lineJoin = 'miter';
      ctx.miterLimit = 6;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 11.4;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.strokeStyle = fillMain;
      ctx.lineWidth = 7.0;
      ctx.stroke();
      ctx.restore();

      // Golden royal bangle wrist cuff at p2
      ctx.fillStyle = PAL.gold;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.5;
      ctx.fillRect(p2.x - 4.8, p2.y - 1.5, 9.6, 5.4);
      ctx.strokeRect(p2.x - 4.8, p2.y - 1.5, 9.6, 5.4);

      // Flat horizontal Egyptian "offering palm" fanned primary wingtip feathers
      ctx.fillStyle = fillMain;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(p2.x - dir * 3, p2.y - 2.5);
      ctx.lineTo(p3.x, p3.y - 3.5);
      ctx.lineTo(p3.x - dir * 1.5, p3.y + 2.5);
      ctx.lineTo(p3.x - dir * 6, p3.y + 6.5);
      ctx.lineTo(p2.x - dir * 2, p2.y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crisp feather separation lines on outstretched wingtip
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(p2.x + dir * 2, p2.y + 0.3);
      ctx.lineTo(p3.x - dir * 2, p3.y + 0.3);
      ctx.moveTo(p2.x + dir * 2, p2.y + 2.8);
      ctx.lineTo(p3.x - dir * 5, p3.y + 3.6);
      ctx.stroke();
    }

    ctx.restore();
  };

  // 1. Far leg & far golden crank
  drawEgyptianLeg(pelican.legFar, true);
  drawEgyptianTube(bike.bb.x, bike.bb.y, bike.pedalFar.x, bike.pedalFar.y, 3.6, PAL.goldDark);

  // 2. Far wing behind body (dramatic backward 90° Egyptian gesture in Bar 2!)
  drawCanonicalWing(false);

  // 3. Sacred Solar Lotus Wheels
  drawSolarWheel(bike.rearWheel);
  drawSolarWheel(bike.frontWheel);

  // 4. Golden sun-rosette chainring & crisp black chain
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 11);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 6);
  ctx.moveTo(bike.bb.x, bike.bb.y + 11);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 6);
  ctx.stroke();

  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.lapis;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Golden & Egyptian-Blue Geometric Bicycle Frame
  drawEgyptianTube(bike.rearWheel.x, bike.rearWheel.y, bike.bb.x, bike.bb.y, 5.4, PAL.lapis);
  drawEgyptianTube(bike.bb.x, bike.bb.y, bike.seatCluster.x, bike.seatCluster.y, 6.0, PAL.lapis);
  drawEgyptianTube(bike.seatCluster.x, bike.seatCluster.y, bike.rearWheel.x, bike.rearWheel.y, 5.0, PAL.malachite);
  drawEgyptianTube(bike.seatCluster.x, bike.seatCluster.y, bike.headTop.x, bike.headTop.y, 6.4, PAL.lapis);
  drawEgyptianTube(bike.headTop.x, bike.headTop.y, bike.headBottom.x, bike.headBottom.y, 6.6, PAL.ironRed);
  drawEgyptianTube(bike.headBottom.x, bike.headBottom.y, bike.bb.x, bike.bb.y, 6.4, PAL.lapis);
  drawEgyptianTube(bike.headTop.x, bike.headTop.y, bike.frontWheel.x, bike.frontWheel.y, 5.4, PAL.malachite);

  for (const pt of [bike.seatCluster, bike.headTop, bike.headBottom]) {
    ctx.fillStyle = PAL.ironRed;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Seatpost, sculpted golden papyrus handlebars, inlaid lapis throne-saddle & sun bell
  drawEgyptianTube(bike.seatCluster.x, bike.seatCluster.y, bike.saddle.x + 2, bike.saddle.y, 4.4, PAL.goldDark);
  drawEgyptianTube(bike.headTop.x, bike.headTop.y, bike.stemTop.x, bike.stemTop.y, 4.6, PAL.goldDark);
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 5, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3.2;
  ctx.stroke();

  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(bike.handleGrip.x, bike.handleGrip.y, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 16, 5.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(bike.saddle.x - 12, bike.saddle.y - 1.5, 24, 3.2);

  ctx.fillStyle = PAL.ironRed;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y - 1, 5.0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Pelican Tail & Torso (Ivory gypsum flat fill + crisp Egyptian fresco outline!)
  ctx.save();
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 9);
  ctx.lineTo(pelican.tailTip.x - 4, pelican.tailTip.y - 1);
  ctx.lineTo(pelican.tailTip.x + 4, pelican.tailTip.y + 7);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Egyptian lapis-blue tail feather tips
  ctx.fillStyle = PAL.lapis;
  ctx.beginPath();
  ctx.moveTo(pelican.tailTip.x + 8, pelican.tailTip.y - 3);
  ctx.lineTo(pelican.tailTip.x - 4, pelican.tailTip.y - 1);
  ctx.lineTo(pelican.tailTip.x + 4, pelican.tailTip.y + 7);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailTip.x + 11, pelican.tailTip.y + 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plump ivory torso
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 10,
    pelican.chest.y - 26,
    pelican.chest.x + 12,
    pelican.chest.y - 22,
    pelican.chest.x + 17,
    pelican.chest.y + 2
  );
  ctx.bezierCurveTo(
    pelican.chest.x + 13,
    pelican.hip.y + 13,
    pelican.hip.x - 14,
    pelican.hip.y + 11,
    pelican.tailBase.x + 2,
    pelican.tailBase.y
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Egyptian geometric feather-scallop rows along lower body
  ctx.strokeStyle = 'rgba(25, 21, 18, 0.34)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 2; row++) {
    const ry = pelican.hip.y - 6 - row * 9;
    for (let sx = pelican.hip.x - 10; sx <= pelican.chest.x + 2; sx += 11) {
      ctx.beginPath();
      ctx.arc(sx, ry, 5.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // 7. Erect Regal Egyptian S-Neck
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 8, pelican.neckBase.y + 5);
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
    pelican.neckBase.x + 10,
    pelican.neckBase.y + 5
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Ornate Malachite, Egyptian Blue, Iron Red & Gold Usekh Collar draped snugly around neck base!
  drawUsekhCollar(ctx, pelican.neckBase.x - 1, pelican.neckBase.y - 9, 15.5, 11.5, -0.08);

  // 8. Signature Flat-Painted Gular Pouch (Pharaoh Gold) + Long Hooked Bill (Iron Red / Carnelian)
  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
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

  ctx.strokeStyle = PAL.goldDark;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 12, pelican.beakLowBase.y - 1);
  ctx.quadraticCurveTo(pelican.pouchCtrl1.x + 10, pelican.pouchCtrl1.y - 7, pelican.beakLowTip.x - 10, pelican.beakLowTip.y + 1);
  ctx.stroke();

  ctx.fillStyle = PAL.ironRed;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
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

  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x + 3, pelican.beakTopBase.y + 1.8);
  ctx.lineTo(pelican.beakTip.x - 6, pelican.beakTip.y + 1.2);
  ctx.stroke();

  // 9. Profile Head Crown, Royal Gold-Lapis Fillet Band, Crest Plumes & Frontal Kohl Almond Eye!
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 15.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Egyptian lapis & gold royal headband diadem
  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pelican.head.x - 13.8, pelican.head.y - 6.5);
  ctx.lineTo(pelican.head.x + 12.8, pelican.head.y - 8.5);
  ctx.lineTo(pelican.head.x + 13.8, pelican.head.y - 4.0);
  ctx.lineTo(pelican.head.x - 14.5, pelican.head.y - 2.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pelican.head.x - 13.2, pelican.head.y - 4.2);
  ctx.lineTo(pelican.head.x + 12.8, pelican.head.y - 6.1);
  ctx.stroke();

  // Stylized Pharaoh crest plumes in gold & malachite
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y + 2);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 5, pelican.crest[1].x - 3, pelican.crest[1].y + 1);
  ctx.lineTo(pelican.crest[2].x - 1, pelican.crest[2].y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Iconic Frontal Kohl-Lined Egyptian Almond Eye (with subtle authentic malachite green lid shade!)
  const ex = pelican.eye.x;
  const ey = pelican.eye.y + 1.4;

  // Authentic Egyptian malachite cosmetic upper eyelid shadow
  ctx.fillStyle = PAL.malachiteLight;
  ctx.beginPath();
  ctx.moveTo(ex - 8.2, ey - 1.5);
  ctx.quadraticCurveTo(ex, ey - 8.2, ex + 7.6, ey - 1.2);
  ctx.quadraticCurveTo(ex, ey - 4.8, ex - 8.2, ey - 1.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(ex - 7.5, ey);
  ctx.quadraticCurveTo(ex, ey - 6.0, ex + 7.5, ey);
  ctx.quadraticCurveTo(ex, ey + 5.2, ex - 7.5, ey);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Frontal jet-black iris + extended cosmetic kohl eyeliner tail + arched kohl brow
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(ex, ey, 3.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(ex - 7.2, ey);
  ctx.lineTo(ex - 13.8, ey + 0.8);
  ctx.moveTo(ex - 11.8, ey - 4.8);
  ctx.quadraticCurveTo(ex, ey - 9.6, ex + 7.8, ey - 4.6);
  ctx.stroke();

  // 10. Near Wing (smoothly morphs into bold forward 90° canonical Egyptian offering arm in Bar 2!)
  drawCanonicalWing(true);

  ctx.restore();

  // 11. Near leg + golden crank & lapis pedal on top
  drawEgyptianLeg(pelican.legNear, false);
  drawEgyptianTube(bike.bb.x, bike.bb.y, bike.pedalNear.x, bike.pedalNear.y, 4.0, PAL.lapis);

  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.6, 13, 5.2);
  ctx.strokeRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.6, 13, 5.2);

  ctx.restore();
}

/**
 * Draw crisp Egyptian Papyrus & Gold-Framed Stela Title Card in top-left quiet zone.
 * Legible at 1080p and 4K; sits cleanly beneath the kheker cornice frieze without overlap.
 */
function drawEgyptianTitleCard(ctx, meta, localT) {
  const fadeIn = Math.min(1, Math.max(0, (localT - 0.1) / 0.42));
  if (fadeIn <= 0.005) return;

  const x = 38;
  const y = 104;
  const padX = 24;
  const padY = 14;

  const cnFont = '700 31px "Songti SC", "STSong", serif';
  const enFont = 'italic 600 17px "Georgia", serif';
  const eraFont = '600 15px "Menlo", "PingFang SC", sans-serif';

  ctx.save();
  ctx.globalAlpha = fadeIn;

  ctx.font = cnFont;
  const cnW = ctx.measureText(meta.cn).width;
  ctx.font = enFont;
  const enW = ctx.measureText(meta.en).width;
  ctx.font = eraFont;
  const eraW = ctx.measureText(meta.era).width;

  const cardW = Math.max(cnW + 64, enW + 46, eraW + 46) + padX * 2;
  const cardH = 106;
  const slideX = (1 - fadeIn) * -14;

  ctx.translate(x + slideX, y);

  ctx.fillStyle = 'rgba(42, 26, 10, 0.22)';
  ctx.fillRect(3, 4, cardW, cardH);

  ctx.fillStyle = 'rgba(244, 232, 200, 0.95)';
  ctx.fillRect(0, 0, cardW, cardH);

  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 4.2;
  ctx.strokeRect(2, 2, cardW - 4, cardH - 4);

  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(0, 0, cardW, cardH);

  ctx.strokeStyle = PAL.lapis;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(7, 7, cardW - 14, cardH - 14);

  const segH = (cardH - 16) / 4;
  const segColors = [PAL.lapis, PAL.ironRed, PAL.malachite, PAL.gold];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = segColors[i];
    ctx.fillRect(8, 8 + i * segH, 7, segH);
  }
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(8, 8, 7, cardH - 16);

  const numBadge = String(meta.index).padStart(2, '0');
  ctx.font = '700 16px "Menlo", monospace';
  ctx.fillStyle = PAL.lapis;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(numBadge, padX + 4, padY + 9);

  ctx.font = cnFont;
  ctx.fillStyle = PAL.ink;
  ctx.fillText(meta.cn, padX + 38, padY);

  ctx.font = enFont;
  ctx.fillStyle = PAL.lapis;
  ctx.fillText(meta.en, padX + 38, padY + 41);

  ctx.font = eraFont;
  ctx.fillStyle = PAL.ironRed;
  ctx.fillText(meta.era, padX + 38, padY + 65);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked 4K New Kingdom limestone plaster wall + p5.brush patina + friezes + Cartouche
    const wall = bakeLayer('s02_egypt_wall_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      drawLimestonePlaster(bctx, w, h);

      // Subtle analog mineral wash & aged limestone patina via p5.brush
      if (isBrushReady()) {
        const brushLayer = bakeBrush(
          's02_egypt_p5brush_v2',
          1302,
          renderScale,
          (brush) => {
            brush.noStroke();
            brush.fill('#b8924e', 42);
            brush.circle(230, 360, 295);
            brush.fill('#a57a3d', 36);
            brush.circle(780, 520, 325);
            brush.fill('#8a6030', 32);
            brush.circle(490, 740, 345);
            brush.noFill();
          },
          { clearColor: PAL.plaster }
        );
        if (brushLayer) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.4;
          bctx.drawImage(brushLayer, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Authentic red-ochre 18-square artist squaring grid + drafting calibration ticks
      drawArtistSquaringGrid(bctx, w);

      // Left architectural column + Draftsman title hieroglyph columns + Sacred Wedjat medallion
      drawLeftTempleColumn(bctx);
      drawHieroglyphBlock(bctx, 146, 232, 46, 37.5, [
        ['palette', 'reed', 'bird', 'wheel', 'ankh'],
        ['feather', 'water', 'djed', 'loaf', 'sun'],
      ]);
      drawSacredWedjatMedallion(bctx, 314, 304);

      // Upper-center 5-column tomb inscription + ceremonial Winged Sun Disc (Behdety)
      drawHieroglyphBlock(bctx, 424, 112, 48, 37.5, [
        ['eye', 'water', 'reed', 'bird', 'loaf', 'ankh'],
        ['sun', 'djed', 'water', 'miniBike', 'reed', 'eye'],
        ['feather', 'bird', 'wheel', 'water', 'djed', 'loaf'],
        ['ankh', 'reed', 'sun', 'bird', 'water', 'wheel'],
        ['eye', 'loaf', 'djed', 'feather', 'miniBike', 'ankh'],
      ]);
      drawWingedSunDisc(bctx, 500, 408);

      // Centerpiece Royal Golden Rope Cartouche ("王名框") with hieroglyphs + carved 「鹈鹕测试」
      drawRoyalCartouche(bctx, 816, 108);

      // Top Polychrome Kheker & Lotus Cornice Frieze (y = 0 .. 90)
      drawTopKhekerFrieze(bctx, w);

      // Bottom Monumental Dado Register aligned seamlessly to ROAD_Y = 790
      drawBottomDadoRegister(bctx, w, h);

      // Gentle torchlit tomb vignette & warm upper light sweep
      const light = bctx.createLinearGradient(0, 80, 0, 840);
      light.addColorStop(0, 'rgba(255, 240, 198, 0.14)');
      light.addColorStop(0.65, 'rgba(255, 232, 180, 0)');
      light.addColorStop(1, 'rgba(42, 24, 10, 0.18)');
      bctx.fillStyle = light;
      bctx.fillRect(0, 0, w, h);

      const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, 300, w * 0.5, h * 0.5, 730);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(44, 26, 10, 0.28)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, w, h);
    });

    ctx.drawImage(wall, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Smooth Bar-2 Egyptian Canonical Pose Blend (peaks cleanly at 1.0 across localT = 2.2 .. 3.8s!)
    const poseEnter = easeInOutCubic(smoothstep(1.5, 2.25, localT));
    const poseExit = 1 - easeInOutCubic(smoothstep(3.75, 4.5, localT));
    const egyptianBlend = clamp(poseEnter * poseExit, 0, 1);

    // 3. Three dignified Egyptian draftsmen / scribes measuring proportions along ROAD_Y
    // Positioned cleanly so the central Bar-2 Hero Pause (x = 500) has generous museum breathing space!
    drawStandingDraftsman(ctx, 192, ROAD_Y, egyptianBlend, beat.beatPulse);
    drawKneelingScribe(ctx, 754, ROAD_Y, egyptianBlend, globalT);
    drawOverseerPriest(ctx, 928, ROAD_Y, pelicanLocalX, egyptianBlend, globalT);

    // 4. Era-native New Kingdom Pelican + Golden Lapis Solar Bicycle!
    // Lifts chin slightly via `headNod` during Bar 2 for proud Pharaoh poise & crisp front-wing air gap!
    const pose = computePelicanPose(globalT, {
      scale: 1.24,
      egyptianBlend,
      eyeMode: 'egyptian',
      headNod: -1.6 * egyptianBlend,
    });

    // Ceremonial solar wheel deceleration during Bar 2 pause (stays 100% continuous at entry/exit!)
    const wheelSlowFactor = smoothstep(1.4, 2.4, localT) * (1 - smoothstep(3.6, 4.6, localT));
    const centeredDelta = (localT - 3.0) * 3.82 * (1 - wheelSlowFactor * 0.72);
    const baseAtHero = (META.startT + 3.0) * (1024 / 6) / (36 * 1.24);
    const ceremonialWheelAngle = lerp(pose.wheelAngle, baseAtHero + centeredDelta, wheelSlowFactor);

    drawEgyptianPelican(ctx, pose, pelicanLocalX, ROAD_Y, egyptianBlend, ceremonialWheelAngle);

    // 5. Subtle baked plaster-grain integration veil so moving fresco figures feel genuinely fused into wall
    const patinaVeil = bakeLayer('s02_egypt_patina_veil_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (pctx, w, h) => {
      const rng = createRng('egypt_patina_overlay_1300_v2');
      for (let i = 0; i < 680; i++) {
        const px = rng.range(0, w);
        const py = rng.range(92, ROAD_Y + 4);
        const sz = rng.range(0.8, 2.3);
        pctx.fillStyle = rng.chance(0.55)
          ? 'rgba(232, 212, 168, 0.24)'
          : 'rgba(84, 58, 28, 0.16)';
        pctx.fillRect(px, py, sz, sz);
      }
      pctx.strokeStyle = 'rgba(72, 48, 24, 0.17)';
      pctx.lineWidth = 1.05;
      pctx.beginPath();
      pctx.moveTo(465, 505);
      pctx.lineTo(476, 548);
      pctx.lineTo(469, 596);
      pctx.lineTo(482, 650);
      pctx.moveTo(575, 620);
      pctx.lineTo(564, 676);
      pctx.lineTo(572, 735);
      pctx.stroke();
    });
    ctx.drawImage(patinaVeil, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 6. Crisp Egyptian gilded stela Title Card in top-left quiet zone
    drawEgyptianTitleCard(ctx, META, localT);
  },
};
