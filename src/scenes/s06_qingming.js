/**
 * Scene 06: 清明上河图 · Along the River Scroll (c. 1100 CE, Zhang Zeduan homage)
 * Time span: 35.0 – 41.0 s (3 bars @ 120 BPM)
 *
 * Northern Song aged silk handscroll in light-wash ink & ruled-line architecture (水墨淡彩界画):
 * - Shared Ink Engine (`src/kit/ink.js`) + `p5.brush` pale mineral-green / river-cyan / ochre washes
 * - S-curving Bian River sweeping obliquely from misty upper-left through the iconic pier-less
 *   timber-arch Rainbow Bridge (汴河虹桥), which crests 66 units above ROAD_Y and returns C1-smoothly
 *   to ROAD_Y = 790 at both x = 0 and x = 1000
 * - Beneath the arch: the famous Song wooden cargo barge (mast lowered on its A-frame to clear the
 *   bridge!) with 4 boatmen craning their necks upward & pointing at the pelican overhead, plus a
 *   distant upper-river barge gliding down the bend
 * - Both riverbanks: bustling Song jiehua timber taverns, tiered tiled courtyards, celebratory
 *   bamboo-lattice wine archway (欢门), fluttering shop pennants (茶 / 酒), weeping willows,
 *   stone river stairs, moored skiff, bridge-head market parasols, and a curious pack donkey
 * - Core gag: 10 distinct Song townsfolk lined across the Rainbow Bridge freeze, double-take,
 *   and point back in a cascading wave as the refined gongbi light-wash pelican cycles up, over,
 *   and down the arch!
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

const META = SCENES_META[5];

// Authentic Northern Song Qingming handscroll palette
const PAL = {
  silk: '#e5d8ba',
  inkDark: '#24211c',
  inkMid: '#464139',
  inkLight: '#736c5f',
  river: '#7d908b',
  riverDeep: '#5d736e',
  willow: '#6b8468',
  willowLight: '#89a082',
  wood: '#8d6442',
  woodDark: '#5b3f28',
  woodLight: '#b3895d',
  tile: '#5d5a53',
  tileDark: '#3f3d38',
  plaster: '#ece3cd',
  vermilion: '#9b4a36',
  cinnabar: '#b63527',
};

// Rainbow Bridge span & arch geometry (exact ROAD_Y = 790 and zero slope at x <= 165 & x >= 835)
const BRIDGE_X0 = 165;
const BRIDGE_X1 = 835;
const BRIDGE_SPAN = BRIDGE_X1 - BRIDGE_X0;
const BRIDGE_PEAK = 66;

function bridgeRoadYAt(x) {
  if (x <= BRIDGE_X0 || x >= BRIDGE_X1) return ROAD_Y;
  const u = (x - BRIDGE_X0) / BRIDGE_SPAN;
  const arch = 0.5 - 0.5 * Math.cos(Math.PI * 2 * u);
  return ROAD_Y - arch * BRIDGE_PEAK;
}

function bridgeSlopeAt(x) {
  if (x <= BRIDGE_X0 || x >= BRIDGE_X1) return 0;
  const u = (x - BRIDGE_X0) / BRIDGE_SPAN;
  return -(BRIDGE_PEAK * Math.PI / BRIDGE_SPAN) * Math.sin(Math.PI * 2 * u);
}

function bridgeArchSoffitYAt(x) {
  const v = clamp((x - 500) / 265, -1, 1);
  return 758 + 98 * v * v;
}

/**
 * Helper: crisp Northern Song ruled-line jiehua upturned tiled roof (歇山顶 / 飞檐青瓦).
 */
function drawSongRoof(ctx, cx, ridgeY, halfW, height, opts = {}) {
  const {
    tileColor = PAL.tile,
    tileDark = PAL.tileDark,
    ridgeHalfW = halfW * 0.62,
    ribSpacing = 7,
    eaveLift = 9,
  } = opts;

  ctx.save();
  const baseY = ridgeY + height;
  const leftTipX = cx - halfW;
  const rightTipX = cx + halfW;
  const leftRidgeX = cx - ridgeHalfW;
  const rightRidgeX = cx + ridgeHalfW;

  const roofGrad = ctx.createLinearGradient(0, ridgeY, 0, baseY);
  roofGrad.addColorStop(0, tileDark);
  roofGrad.addColorStop(0.55, tileColor);
  roofGrad.addColorStop(1, '#757168');
  ctx.fillStyle = roofGrad;
  ctx.beginPath();
  ctx.moveTo(leftRidgeX, ridgeY);
  ctx.lineTo(rightRidgeX, ridgeY);
  ctx.quadraticCurveTo(cx + halfW * 0.78, baseY - height * 0.25, rightTipX, baseY - eaveLift);
  ctx.quadraticCurveTo(cx, baseY + 5, leftTipX, baseY - eaveLift);
  ctx.quadraticCurveTo(cx - halfW * 0.78, baseY - height * 0.25, leftRidgeX, ridgeY);
  ctx.closePath();
  ctx.fill();

  // Clip crisp ruled-line tile ribs (筒瓦瓦垄)
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(36, 33, 28, 0.34)';
  ctx.lineWidth = 0.9;
  const steps = Math.max(6, Math.round((halfW * 2) / ribSpacing));
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    const tx = lerp(leftRidgeX, rightRidgeX, u);
    const bx = lerp(leftTipX, rightTipX, u);
    const by = baseY - eaveLift * Math.pow(Math.abs(u - 0.5) * 2, 2.2) + 4;
    ctx.beginPath();
    ctx.moveTo(tx, ridgeY);
    ctx.quadraticCurveTo(lerp(tx, bx, 0.52), lerp(ridgeY, by, 0.56), bx, by);
    ctx.stroke();
  }
  ctx.restore();

  // Jiehua dark-ink ridge beam + upturned ornaments (鸱吻) + outline
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.95;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(leftRidgeX - 3, ridgeY - 3);
  ctx.quadraticCurveTo(leftRidgeX, ridgeY, leftRidgeX + 3, ridgeY);
  ctx.lineTo(rightRidgeX - 3, ridgeY);
  ctx.quadraticCurveTo(rightRidgeX, ridgeY, rightRidgeX + 3, ridgeY - 3);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(leftRidgeX, ridgeY);
  ctx.quadraticCurveTo(cx - halfW * 0.78, baseY - height * 0.25, leftTipX, baseY - eaveLift);
  ctx.quadraticCurveTo(cx, baseY + 5, rightTipX, baseY - eaveLift);
  ctx.quadraticCurveTo(cx + halfW * 0.78, baseY - height * 0.25, rightRidgeX, ridgeY);
  ctx.stroke();

  // Under-eave ink shadow band
  ctx.strokeStyle = 'rgba(42, 34, 24, 0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(leftTipX + 4, baseY - eaveLift + 3);
  ctx.quadraticCurveTo(cx, baseY + 7.5, rightTipX - 4, baseY - eaveLift + 3);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw Northern Song timber-frame building with jiehua columns, lattice windows, balcony,
 * wooden plaque signboard, and optional ceremonial bamboo-and-silk tavern archway (彩楼欢门).
 */
function drawSongBuilding(ctx, x, y, w, h, opts = {}) {
  const {
    stories = 2,
    roofHeight = 32,
    balcony = true,
    plaster = PAL.plaster,
    wood = PAL.wood,
    woodDark = PAL.woodDark,
    signText = null,
    huanmen = false,
  } = opts;

  ctx.save();

  // Stone foundation plinth
  ctx.fillStyle = '#aba18d';
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 1.2;
  ctx.fillRect(x - 4, y + h - 8, w + 8, 10);
  ctx.strokeRect(x - 4, y + h - 8, w + 8, 10);

  // Main plastered walls
  ctx.fillStyle = plaster;
  ctx.fillRect(x, y, w, h - 8);

  const shade = ctx.createLinearGradient(x, y, x, y + h);
  shade.addColorStop(0, 'rgba(54, 42, 28, 0.22)');
  shade.addColorStop(0.28, 'rgba(54, 42, 28, 0.04)');
  shade.addColorStop(1, 'rgba(54, 42, 28, 0.14)');
  ctx.fillStyle = shade;
  ctx.fillRect(x, y, w, h - 8);

  const bayCount = Math.max(3, Math.round(w / 34));
  const bayW = w / bayCount;
  const floorH = stories === 2 ? (h - 8) * 0.5 : h - 8;

  // Timber columns & beams (界画木构柱梁)
  ctx.strokeStyle = woodDark;
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= bayCount; i++) {
    const px = x + i * bayW;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h - 8);
    ctx.stroke();
  }

  ctx.fillStyle = wood;
  ctx.fillRect(x - 2, y, w + 4, 5.5);
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.1;
  ctx.strokeRect(x - 2, y, w + 4, 5.5);

  if (stories === 2) {
    const midY = y + floorH;
    // Upper floor lattice windows (直棂窗)
    for (let i = 0; i < bayCount; i++) {
      const wx = x + i * bayW + 5;
      const ww = bayW - 10;
      const wy = y + 10;
      const wh = floorH - 18;
      ctx.fillStyle = 'rgba(58, 50, 39, 0.42)';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.strokeStyle = woodDark;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(wx, wy, ww, wh);
      for (let m = 1; m <= 3; m++) {
        ctx.beginPath();
        ctx.moveTo(wx + (ww * m) / 4, wy);
        ctx.lineTo(wx + (ww * m) / 4, wy + wh);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh * 0.55);
      ctx.lineTo(wx + ww, wy + wh * 0.55);
      ctx.stroke();
    }

    if (balcony) {
      ctx.fillStyle = wood;
      ctx.fillRect(x - 6, midY - 4, w + 12, 6);
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.1;
      ctx.strokeRect(x - 6, midY - 4, w + 12, 6);

      ctx.strokeStyle = PAL.vermilion;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x - 5, midY - 14);
      ctx.lineTo(x + w + 5, midY - 14);
      ctx.stroke();
      for (let rx = x - 3; rx <= x + w + 3; rx += 9) {
        ctx.beginPath();
        ctx.moveTo(rx, midY - 14);
        ctx.lineTo(rx, midY - 4);
        ctx.stroke();
      }
    }

    drawSongRoof(ctx, x + w * 0.5, midY + 1, w * 0.58, 13, {
      ridgeHalfW: w * 0.5,
      ribSpacing: 6.5,
      eaveLift: 4,
      tileColor: '#66625a',
    });
  }

  // Ground-floor open bays
  const gfY = stories === 2 ? y + floorH + 14 : y + 8;
  const gfH = y + h - 8 - gfY;
  for (let i = 0; i < bayCount; i++) {
    const bx = x + i * bayW + 4;
    const bw = bayW - 8;
    const isDoor = i === Math.floor(bayCount / 2);
    ctx.fillStyle = isDoor ? 'rgba(42, 34, 25, 0.68)' : 'rgba(62, 52, 39, 0.45)';
    ctx.fillRect(bx, gfY + 2, bw, gfH - 2);
    ctx.strokeStyle = woodDark;
    ctx.lineWidth = 1.0;
    ctx.strokeRect(bx, gfY + 2, bw, gfH - 2);
    if (!isDoor && gfH > 18) {
      ctx.fillStyle = '#9e764e';
      ctx.fillRect(bx, gfY + gfH * 0.56, bw, gfH * 0.42);
      ctx.strokeRect(bx, gfY + gfH * 0.56, bw, gfH * 0.42);
    }
  }

  // Main sweeping upturned roof
  drawSongRoof(ctx, x + w * 0.5, y - roofHeight, w * 0.66, roofHeight + 5, {
    ridgeHalfW: w * 0.42,
    ribSpacing: 7,
    eaveLift: 10,
  });

  // Wooden signboard plaque (牌匾)
  if (signText) {
    const pw = signText.length * 13 + 14;
    const ph = 18;
    const px = x + w * 0.5 - pw * 0.5;
    const py = stories === 2 ? y + floorH - 22 : y + 6;
    ctx.fillStyle = '#2d261f';
    ctx.strokeStyle = '#c49b56';
    ctx.lineWidth = 1.3;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = '#ebdcba';
    ctx.font = '700 11.5px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(signText, x + w * 0.5, py + ph * 0.5 + 0.5);
  }

  // Iconic Northern Song "Huanmen" (彩楼欢门 — tied bamboo-and-cloth tavern archway!)
  if (huanmen) {
    const hx = x - 20;
    const hy = y + h - 8;
    const hw = 50;
    const hh = 80;
    ctx.strokeStyle = PAL.woodDark;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(hx + 3, hy - hh);
    ctx.moveTo(hx + 10, hy);
    ctx.lineTo(hx + 10, hy - hh + 8);
    ctx.moveTo(hx + hw, hy);
    ctx.lineTo(hx + hw - 3, hy - hh);
    ctx.moveTo(hx + hw - 10, hy);
    ctx.lineTo(hx + hw - 10, hy - hh + 8);
    ctx.stroke();

    ctx.lineWidth = 1.1;
    for (let ly = hy - 14; ly > hy - hh + 8; ly -= 12) {
      ctx.beginPath();
      ctx.moveTo(hx + 1, ly);
      ctx.lineTo(hx + 10, ly - 5);
      ctx.moveTo(hx + hw - 1, ly);
      ctx.lineTo(hx + hw - 10, ly - 5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(155, 74, 54, 0.74)';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(hx - 2, hy - hh + 6);
    ctx.quadraticCurveTo(hx + hw * 0.5, hy - hh - 10, hx + hw + 2, hy - hh + 6);
    ctx.lineTo(hx + hw - 2, hy - hh + 20);
    ctx.quadraticCurveTo(hx + hw * 0.5, hy - hh + 8, hx + 2, hy - hh + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.4;
    for (const fx of [hx + 3, hx + hw * 0.5, hx + hw - 3]) {
      ctx.beginPath();
      ctx.moveTo(fx, hy - hh - 2);
      ctx.lineTo(fx, hy - hh - 12);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw authentic Northern Song weeping willow (汴河垂柳) with calligraphic trunk,
 * pale mineral-green foliage washes, and delicate trailing ink willow tendrils.
 */
function drawSongWillow(ctx, x, y, scale, flip, seed, opts = {}) {
  const { alpha = 1.0, frondCount = 34 } = opts;
  const rng = createRng(seed);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);

  const trunk = [
    [0, 0],
    [5, -34],
    [16, -68],
    [24, -104],
    [34, -130],
  ];
  drawInkStroke(ctx, trunk, {
    mode: 'xieyi',
    color: '#342e26',
    width: 9.5,
    alpha: 0.9,
    seed: `${seed}_trunk`,
  });

  const boughs = [
    [
      [14, -66],
      [-26, -92],
      [-58, -88],
    ],
    [
      [21, -94],
      [62, -118],
      [94, -108],
    ],
    [
      [28, -114],
      [-10, -142],
      [-46, -138],
    ],
    [
      [33, -126],
      [48, -156],
      [78, -148],
    ],
  ];
  boughs.forEach((b, i) => {
    drawInkStroke(ctx, b, {
      mode: 'xieyi',
      color: '#3a342b',
      width: 4.4 - i * 0.4,
      alpha: 0.84,
      seed: `${seed}_b_${i}`,
    });
  });

  const canopyCenters = [
    [-46, -98, 44, 24],
    [6, -136, 52, 28],
    [68, -124, 48, 26],
    [-22, -132, 38, 22],
    [42, -148, 40, 22],
  ];
  canopyCenters.forEach(([cx, cy, rx, ry], idx) => {
    drawInkWash(ctx, cx, cy, rx, ry, {
      color: idx % 2 === 0 ? PAL.willow : PAL.willowLight,
      alpha: 0.25,
      seed: `${seed}_wash_${idx}`,
      edgeRing: false,
    });
  });

  ctx.lineCap = 'round';
  for (let i = 0; i < frondCount; i++) {
    const c = canopyCenters[i % canopyCenters.length];
    const sx = c[0] + rng.range(-c[2] * 0.78, c[2] * 0.78);
    const sy = c[1] + rng.range(-c[3] * 0.55, c[3] * 0.45);
    const len = rng.range(38, 76);
    const sway = rng.range(4, 15);

    ctx.strokeStyle = rng.chance(0.55) ? '#4f684e' : '#354534';
    ctx.globalAlpha = alpha * rng.range(0.42, 0.74);
    ctx.lineWidth = rng.range(0.8, 1.3);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + sway * 0.65, sy + len * 0.52, sx + sway, sy + len);
    ctx.stroke();

    const leaves = Math.floor(len / 9);
    for (let k = 1; k < leaves; k++) {
      const u = k / leaves;
      const lx = sx + sway * u * u + rng.range(-1.2, 1.2);
      const ly = sy + len * u;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lx + (k % 2 === 0 ? 4.2 : -4.2), ly + 3.2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw Song market umbrella stall (桥头摊贩伞棚) along the far edge of the Rainbow Bridge.
 */
function drawMarketUmbrellaStall(ctx, x, y, tilt, seed, tint = '#ded2b6') {
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.35);

  ctx.fillStyle = PAL.woodLight;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.25;
  ctx.fillRect(-20, -16, 40, 16);
  ctx.strokeRect(-20, -16, 40, 16);

  ctx.fillStyle = rng.chance(0.5) ? '#849692' : '#b28e64';
  ctx.fillRect(-19, -12, 38, 11);
  ctx.strokeRect(-19, -12, 38, 11);

  for (let i = -12; i <= 12; i += 8) {
    ctx.fillStyle = i % 16 === 0 ? '#7d6952' : '#c9b48d';
    ctx.beginPath();
    ctx.ellipse(i, -19, 3.4, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, -64);
  ctx.stroke();

  ctx.fillStyle = tint;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-34, -52);
  ctx.quadraticCurveTo(-14, -63, 0, -68);
  ctx.quadraticCurveTo(14, -63, 34, -52);
  ctx.quadraticCurveTo(0, -47, -34, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 44, 30, 0.5)';
  ctx.lineWidth = 0.9;
  for (const rx of [-22, -10, 0, 10, 22]) {
    ctx.beginPath();
    ctx.moveTo(0, -67);
    ctx.lineTo(rx, -51);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw the iconic Northern Song pier-less Rainbow Bridge (汴河虹桥) into a transparent baked layer.
 */
function drawRainbowBridge(ctx) {
  ctx.save();

  // 1. Coursed stone masonry river abutments (桥台)
  const drawAbutment = (x0, x1, slopeLeft) => {
    ctx.save();
    const topL = bridgeRoadYAt(x0) + 10;
    const topR = bridgeRoadYAt(x1) + 10;
    const botY = 868;
    const grad = ctx.createLinearGradient(0, topL, 0, botY);
    grad.addColorStop(0, '#c0b296');
    grad.addColorStop(0.65, '#9d9077');
    grad.addColorStop(1, '#796f5c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, topL);
    ctx.lineTo(x1, topR);
    ctx.lineTo(slopeLeft ? x1 - 6 : x1 + 6, botY);
    ctx.lineTo(slopeLeft ? x0 - 12 : x0 + 12, botY);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(46, 40, 32, 0.45)';
    ctx.lineWidth = 1.05;
    for (let row = 0; row < 7; row++) {
      const sy = topL + 8 + row * 12;
      ctx.beginPath();
      ctx.moveTo(x0 - 14, sy);
      ctx.lineTo(x1 + 14, sy);
      ctx.stroke();
      const offset = (row % 2) * 10;
      for (let sx = x0 - 8 + offset; sx < x1 + 10; sx += 20) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + 12);
        ctx.stroke();
      }
    }
    ctx.restore();

    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };

  drawAbutment(160, 246, false);
  drawAbutment(754, 840, true);

  // 2. Market umbrella stalls tucked neatly along the far approach edges
  const stallSpecs = [
    { x: 186, tint: '#e4d8bc', seed: 'st1' },
    { x: 266, tint: '#d9cbb0', seed: 'st2' },
    { x: 734, tint: '#dfd2b5', seed: 'st3' },
    { x: 814, tint: '#e5d9be', seed: 'st4' },
  ];
  for (const st of stallSpecs) {
    const sy = bridgeRoadYAt(st.x) - 10;
    const tilt = Math.atan(bridgeSlopeAt(st.x));
    drawMarketUmbrellaStall(ctx, st.x, sy, tilt, st.seed, st.tint);
  }

  // 3. Far-side Song vermilion-ochre balustrade (behind pelican & crowd)
  ctx.save();
  const railBasePts = [];
  const railMidPts = [];
  const railTopPts = [];
  for (let x = BRIDGE_X0; x <= BRIDGE_X1; x += 8) {
    const dy = bridgeRoadYAt(x);
    railBasePts.push([x, dy - 12]);
    railMidPts.push([x, dy - 24]);
    railTopPts.push([x, dy - 37]);
  }

  ctx.fillStyle = 'rgba(154, 86, 62, 0.14)';
  ctx.beginPath();
  ctx.moveTo(railTopPts[0][0], railTopPts[0][1]);
  for (const p of railTopPts) ctx.lineTo(p[0], p[1]);
  for (let i = railBasePts.length - 1; i >= 0; i--) ctx.lineTo(railBasePts[i][0], railBasePts[i][1]);
  ctx.closePath();
  ctx.fill();

  drawInkStroke(ctx, railTopPts, { mode: 'jiehua', color: PAL.vermilion, width: 3.4, alpha: 0.92 });
  drawInkStroke(ctx, railTopPts, { mode: 'jiehua', color: PAL.inkDark, width: 1.0, alpha: 0.72 });
  drawInkStroke(ctx, railMidPts, { mode: 'jiehua', color: PAL.wood, width: 1.7, alpha: 0.85 });
  drawInkStroke(ctx, railBasePts, { mode: 'jiehua', color: PAL.woodDark, width: 2.3, alpha: 0.88 });

  for (let x = BRIDGE_X0 + 4; x <= BRIDGE_X1 - 4; x += 22) {
    const dy = bridgeRoadYAt(x);
    const isMajorPost = Math.round((x - BRIDGE_X0) / 22) % 3 === 0;
    ctx.strokeStyle = isMajorPost ? PAL.vermilion : PAL.woodDark;
    ctx.lineWidth = isMajorPost ? 3.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x, dy - 12);
    ctx.lineTo(x, dy - (isMajorPost ? 42 : 37));
    ctx.stroke();

    if (isMajorPost) {
      ctx.fillStyle = '#c89b66';
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x, dy - 44, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // 4. Curved Rainbow Bridge Deck Surface (木板土坡桥面)
  ctx.save();
  const deckTop = [];
  const deckBot = [];
  for (let x = BRIDGE_X0 - 8; x <= BRIDGE_X1 + 8; x += 8) {
    const dy = bridgeRoadYAt(x);
    deckTop.push([x, dy - 13]);
    deckBot.push([x, dy + 13]);
  }
  const deckGrad = ctx.createLinearGradient(0, 710, 0, 810);
  deckGrad.addColorStop(0, '#ddd0b2');
  deckGrad.addColorStop(0.55, '#d1c09d');
  deckGrad.addColorStop(1, '#c3b089');
  ctx.fillStyle = deckGrad;
  ctx.beginPath();
  ctx.moveTo(deckTop[0][0], deckTop[0][1]);
  for (const p of deckTop) ctx.lineTo(p[0], p[1]);
  for (let i = deckBot.length - 1; i >= 0; i--) ctx.lineTo(deckBot[i][0], deckBot[i][1]);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(84, 65, 42, 0.25)';
  ctx.lineWidth = 1.0;
  for (let x = BRIDGE_X0 + 6; x < BRIDGE_X1 - 4; x += 14) {
    const dy = bridgeRoadYAt(x);
    const sl = bridgeSlopeAt(x);
    ctx.beginPath();
    ctx.moveTo(x - sl * 8, dy - 11);
    ctx.lineTo(x + sl * 8, dy + 11);
    ctx.stroke();
  }
  drawInkStroke(ctx, deckTop, { mode: 'jiehua', color: PAL.inkMid, width: 1.3, alpha: 0.65 });
  ctx.restore();

  // 5. Iconic Northern Song Interlocking Woven-Timber Arch (北宋叠梁贯木拱!)
  ctx.save();
  const archTopPts = [];
  const archBotPts = [];
  for (let x = 235; x <= 765; x += 10) {
    archTopPts.push([x, bridgeRoadYAt(x) + 12]);
    archBotPts.push([x, bridgeArchSoffitYAt(x)]);
  }

  const archGrad = ctx.createLinearGradient(0, 735, 0, 860);
  archGrad.addColorStop(0, '#8d6442');
  archGrad.addColorStop(0.55, '#6b4a2e');
  archGrad.addColorStop(1, '#4b331f');
  ctx.fillStyle = archGrad;
  ctx.beginPath();
  ctx.moveTo(archTopPts[0][0], archTopPts[0][1]);
  for (const p of archTopPts) ctx.lineTo(p[0], p[1]);
  for (let i = archBotPts.length - 1; i >= 0; i--) ctx.lineTo(archBotPts[i][0], archBotPts[i][1]);
  ctx.closePath();
  ctx.fill();

  // Polygonal woven-beam structural ribs (五折贯木拱肋)
  const archNodesTop = [242, 312, 398, 500, 602, 688, 758];
  const archNodesMid = [272, 354, 448, 552, 646, 728];

  ctx.lineCap = 'round';
  for (let i = 0; i < archNodesTop.length - 1; i++) {
    const xA = archNodesTop[i];
    const xB = archNodesTop[i + 1];
    const yA = lerp(bridgeRoadYAt(xA) + 14, bridgeArchSoffitYAt(xA), 0.72);
    const yB = lerp(bridgeRoadYAt(xB) + 14, bridgeArchSoffitYAt(xB), 0.34);
    ctx.strokeStyle = '#a87d50';
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(xA, yA);
    ctx.lineTo(xB, yB);
    ctx.stroke();
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  for (let i = 0; i < archNodesMid.length - 1; i++) {
    const xA = archNodesMid[i];
    const xB = archNodesMid[i + 1];
    const yA = lerp(bridgeRoadYAt(xA) + 14, bridgeArchSoffitYAt(xA), 0.3);
    const yB = lerp(bridgeRoadYAt(xB) + 14, bridgeArchSoffitYAt(xB), 0.78);
    ctx.strokeStyle = '#976c45';
    ctx.lineWidth = 4.3;
    ctx.beginPath();
    ctx.moveTo(xA, yA);
    ctx.lineTo(xB, yB);
    ctx.stroke();
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }

  // Lower soffit heavy curved timber arch rib
  drawInkStroke(ctx, archBotPts, { mode: 'jiehua', color: '#3b2818', width: 5.6, alpha: 0.94 });
  drawInkStroke(ctx, archBotPts, { mode: 'jiehua', color: '#946c46', width: 2.2, alpha: 0.78 });

  // Upper deck timber fascia beam
  const fasciaPts = [];
  for (let x = BRIDGE_X0 - 6; x <= BRIDGE_X1 + 6; x += 10) {
    fasciaPts.push([x, bridgeRoadYAt(x) + 13]);
  }
  drawInkStroke(ctx, fasciaPts, { mode: 'jiehua', color: PAL.wood, width: 6.4, alpha: 0.96 });
  drawInkStroke(ctx, fasciaPts, { mode: 'jiehua', color: PAL.inkDark, width: 1.5, alpha: 0.85 });

  // Signature circular ends of transverse cross-beams (横木圆头)
  for (const bx of [266, 314, 362, 412, 464, 500, 536, 588, 638, 686, 734]) {
    const yTop = bridgeRoadYAt(bx) + 15;
    const yBot = bridgeArchSoffitYAt(bx) - 5;
    const cy = lerp(yTop, yBot, 0.56);
    ctx.fillStyle = '#362314';
    ctx.strokeStyle = '#c8a376';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.arc(bx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  for (let x = BRIDGE_X0 + 14; x <= BRIDGE_X1 - 14; x += 26) {
    const dy = bridgeRoadYAt(x) + 14;
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(x, dy - 1);
    ctx.lineTo(x, dy + 7);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw delicate low near-side timber curb posts along the bottom rim of the bridge deck.
 */
function drawNearBridgeCurb(ctx) {
  ctx.save();
  const curbPts = [];
  for (let x = BRIDGE_X0; x <= BRIDGE_X1; x += 12) {
    curbPts.push([x, bridgeRoadYAt(x) + 12]);
  }
  drawInkStroke(ctx, curbPts, { mode: 'jiehua', color: PAL.woodDark, width: 2.2, alpha: 0.82 });

  for (let x = BRIDGE_X0 + 12; x <= BRIDGE_X1 - 12; x += 64) {
    const dy = bridgeRoadYAt(x) + 12;
    ctx.fillStyle = PAL.vermilion;
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.1;
    ctx.fillRect(x - 2.3, dy - 10, 4.6, 11);
    ctx.strokeRect(x - 2.3, dy - 10, 4.6, 11);
    ctx.fillStyle = '#cfb082';
    ctx.beginPath();
    ctx.arc(x, dy - 11.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Small distant Song cargo barge gliding gently down the upper Bian River bend (scale depth!).
 */
function drawDistantRiverBoat(ctx, globalT) {
  const drift = Math.sin(globalT * 0.35) * 6;
  const x = 426 + drift;
  const y = 516 + Math.sin(globalT * 1.4) * 1.4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.42, 0.42);
  ctx.rotate(0.12);
  ctx.globalAlpha = 0.82;

  ctx.fillStyle = 'rgba(54, 68, 64, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 86, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#8b6845';
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-78, -12);
  ctx.quadraticCurveTo(-66, 10, -48, 12);
  ctx.lineTo(52, 12);
  ctx.quadraticCurveTo(74, 8, 84, -14);
  ctx.quadraticCurveTo(60, -8, -56, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bamboo arched canopy + standing mast (far upstream, not yet lowering mast!)
  ctx.fillStyle = '#cbb790';
  ctx.beginPath();
  ctx.roundRect(-36, -34, 64, 24, [12, 12, 0, 0]);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(32, -10);
  ctx.lineTo(36, -84);
  ctx.stroke();

  // Softly billowing furled sail
  ctx.fillStyle = '#e6dcc2';
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(36, -78);
  ctx.quadraticCurveTo(56, -54, 34, -28);
  ctx.lineTo(28, -30);
  ctx.quadraticCurveTo(38, -54, 32, -76);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the famous Northern Song Bian River wooden cargo barge (过桥漕船) emerging from beneath
 * the Rainbow Bridge with its tall wooden mast lowered on its A-frame to clear the arch, plus
 * 4 expressive Song boatmen craning their necks straight upward and pointing at the cycling pelican!
 */
function drawSongCargoBoat(ctx, globalT, pelicanLocalX) {
  const bobY = Math.sin(globalT * 1.65) * 2.2;
  const roll = Math.sin(globalT * 1.15 + 0.5) * 0.014;
  const driftX = Math.sin(globalT * 0.45) * 5.5;

  const bx = 492 + driftX;
  const by = 894 + bobY;

  const overheadAwareness = smoothstep(110, 290, pelicanLocalX) * (1 - smoothstep(810, 980, pelicanLocalX));
  const lookAngle = clamp((pelicanLocalX - bx) / 260, -1, 1);

  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(1.13, 1.13);
  ctx.rotate(0.048 + roll);

  // 1. Soft dark ink water reflection & animated rippling bow wake
  ctx.fillStyle = 'rgba(42, 54, 52, 0.25)';
  ctx.beginPath();
  ctx.ellipse(2, 16, 122, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(244, 238, 222, 0.64)';
  ctx.lineWidth = 1.25;
  for (let w = 0; w < 3; w++) {
    const phase = (globalT * 0.6 + w * 0.33) % 1;
    const rx = 114 + phase * 28;
    const ry = 13 + phase * 8;
    ctx.globalAlpha = (1 - phase) * 0.58;
    ctx.beginPath();
    ctx.ellipse(0, 14, rx, ry, 0, 0.14, Math.PI - 0.14);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 2. Long curved wooden stern sculling sweep oar (大橹)
  const oarSwing = Math.sin(globalT * 1.9) * 5 * (1 - overheadAwareness * 0.72);
  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 3.3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-88, -14);
  ctx.lineTo(-144, 13 + oarSwing);
  ctx.stroke();

  // 3. Lowered wooden mast on hinged A-frame tabernacle (收桅过虹桥!)
  ctx.save();
  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 2.7;
  ctx.beginPath();
  ctx.moveTo(36, -14);
  ctx.lineTo(28, -37);
  ctx.lineTo(19, -14);
  ctx.stroke();

  // Tall wooden mast hinged backward right beneath the Rainbow Bridge arch!
  ctx.strokeStyle = '#6f4c2e';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(34, -30);
  ctx.lineTo(-124, -84);
  ctx.stroke();
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Furled linen sail cloth lashed neatly along lowered mast
  ctx.fillStyle = '#e0d5ba';
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(15, -35);
  ctx.quadraticCurveTo(-42, -65, -104, -77);
  ctx.lineTo(-99, -67);
  ctx.quadraticCurveTo(-38, -50, 13, -29);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Taut hemp rigging ropes
  ctx.strokeStyle = 'rgba(46, 40, 32, 0.68)';
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  ctx.moveTo(28, -37);
  ctx.lineTo(-58, -60);
  ctx.moveTo(-104, -76);
  ctx.lineTo(-80, -14);
  ctx.moveTo(24, -33);
  ctx.lineTo(76, -15);
  ctx.stroke();
  ctx.restore();

  // 4. Flat-bottomed Northern Song wooden hull (汴河平底木漕船)
  const hullGrad = ctx.createLinearGradient(0, -18, 0, 18);
  hullGrad.addColorStop(0, '#b0865a');
  hullGrad.addColorStop(0.55, '#865f3c');
  hullGrad.addColorStop(1, '#543b24');
  ctx.fillStyle = hullGrad;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(-110, -21);
  ctx.quadraticCurveTo(-98, 12, -74, 15);
  ctx.lineTo(80, 15);
  ctx.quadraticCurveTo(108, 12, 120, -23);
  ctx.quadraticCurveTo(104, -16, 86, -14);
  ctx.lineTo(-84, -14);
  ctx.quadraticCurveTo(-98, -15, -110, -21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jiehua hull planking strakes & timber rib frames
  ctx.strokeStyle = 'rgba(38, 28, 19, 0.45)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-100, -5);
  ctx.lineTo(110, -5);
  ctx.moveTo(-88, 5);
  ctx.lineTo(98, 5);
  ctx.stroke();

  ctx.strokeStyle = '#cca778';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-106, -19);
  ctx.lineTo(-82, -13);
  ctx.lineTo(86, -13);
  ctx.lineTo(116, -20);
  ctx.stroke();

  // Stacked burlap cargo sacks on bow deck
  ctx.fillStyle = '#c8b48a';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(52, -17, 10, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(61, -21, 8, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5. Woven Bamboo Arched Cabin (船舱竹篷)
  ctx.fillStyle = '#cab48a';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-58, -14);
  ctx.lineTo(-54, -45);
  ctx.quadraticCurveTo(-12, -53, 35, -45);
  ctx.lineTo(39, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(62, 48, 32, 0.5)';
  ctx.lineWidth = 1.0;
  for (let cx = -42; cx <= 26; cx += 11) {
    ctx.beginPath();
    ctx.moveTo(cx, -48);
    ctx.lineTo(cx, -14);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(42, 34, 24, 0.65)';
  ctx.fillRect(-36, -34, 15, 11);
  ctx.fillRect(-8, -34, 15, 11);
  ctx.strokeStyle = PAL.inkDark;
  ctx.strokeRect(-36, -34, 15, 11);
  ctx.strokeRect(-8, -34, 15, 11);

  // 6. Four Song Boatmen craning their necks straight UP & pointing at the pelican on the Rainbow Bridge!
  const drawBoatman = (mx, my, role, robeCol) => {
    ctx.save();
    ctx.translate(mx, my);

    ctx.fillStyle = robeCol;
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.2, -19);
    ctx.lineTo(5.2, -19);
    ctx.lineTo(7.2, 0);
    ctx.lineTo(-7.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const headTiltX = lookAngle * 3.5 * overheadAwareness;
    const headTiltY = -2.6 * overheadAwareness;
    ctx.fillStyle = '#e7d2b4';
    ctx.beginPath();
    ctx.arc(headTiltX, -24 + headTiltY, 4.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (role === 'bow1') {
      ctx.save();
      ctx.translate(headTiltX, -26 + headTiltY);
      ctx.rotate(-0.46 * overheadAwareness * (lookAngle >= 0 ? 1 : -1) - 0.25 * overheadAwareness);
      ctx.fillStyle = '#cfb47b';
      ctx.beginPath();
      ctx.moveTo(-10.5, 0);
      ctx.lineTo(0, -6.8);
      ctx.lineTo(10.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#3b3730';
      ctx.beginPath();
      ctx.arc(headTiltX, -26.5 + headTiltY, 4.5, Math.PI, 0);
      ctx.fill();
    }

    ctx.fillStyle = PAL.inkDark;
    ctx.beginPath();
    ctx.arc(headTiltX + (lookAngle >= 0 ? 2.3 : -2.3), -25.6 + headTiltY, 1.05, 0, Math.PI * 2);
    ctx.fill();

    if (role === 'bow1') {
      // Long bamboo punting pole (撑篙) + arm pointing straight UP toward Rainbow Bridge summit!
      ctx.strokeStyle = '#6c5334';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-6, -26);
      ctx.lineTo(29, 28);
      ctx.stroke();

      const ptX = lerp(5, lookAngle * 10, overheadAwareness);
      const ptY = lerp(-12, -37, overheadAwareness);
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(3, -16);
      ctx.lineTo(ptX, ptY);
      ctx.stroke();
    } else if (role === 'bow2') {
      // Second bowman pointing excitedly straight up at the pelican!
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(-2, -16);
      ctx.lineTo(lerp(-8, lookAngle * 9 - 2, overheadAwareness), lerp(-18, -38, overheadAwareness));
      ctx.stroke();
    } else if (role === 'mid') {
      // Mast-tender holding rigging rope with one hand & shielding eyes looking up!
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(4, -16);
      ctx.lineTo(lerp(8, 5 + lookAngle * 7, overheadAwareness), lerp(-19, -34, overheadAwareness));
      ctx.stroke();
    } else {
      // Stern oarsman gripping sweep oar while craning head straight up
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.moveTo(-4, -15);
      ctx.lineTo(-14, -4);
      ctx.moveTo(4, -15);
      ctx.lineTo(lerp(8, 6 + lookAngle * 7, overheadAwareness), lerp(-16, -33, overheadAwareness));
      ctx.stroke();
    }

    ctx.restore();
  };

  drawBoatman(86, -13, 'bow1', '#7c918b');
  drawBoatman(68, -13, 'bow2', '#b99c72');
  drawBoatman(42, -13, 'mid', '#d2c2a2');
  drawBoatman(-78, -13, 'stern', '#a9825c');

  ctx.restore();
}

/**
 * Charming Northern Song pack donkey (汴京驮驴) waiting near the left teahouse approach,
 * perking its long ears and turning its head in quiet bewilderment as the pelican pedals past!
 */
function drawSongDonkey(ctx, x, y, globalT, pelicanLocalX) {
  const dx = pelicanLocalX - x;
  const notice = smoothstep(-130, -15, dx);
  const trackDir = smoothstep(-15, 45, dx);
  const headLift = notice * 6.5;
  const earPerk = notice * 0.25;
  const tailSwish = Math.sin(globalT * 4.5) * 4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.84, 0.84);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft ink ground shadow
  ctx.fillStyle = 'rgba(38, 32, 24, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Four slender ink donkey legs
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.lineTo(-16, 0);
  ctx.moveTo(-9, -18);
  ctx.lineTo(-10, 0);
  ctx.moveTo(10, -18);
  ctx.lineTo(10, 0);
  ctx.moveTo(15, -18);
  ctx.lineTo(17, 0);
  ctx.stroke();

  // Swishing tail
  ctx.strokeStyle = '#4c453c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-20, -24);
  ctx.quadraticCurveTo(-28, -16, -26 + tailSwish * 0.4, -7);
  ctx.stroke();

  // Soft pale-taupe donkey body
  ctx.fillStyle = '#b4a58c';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, -24, 21, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Woven straw pack-saddle baskets (驴驮竹筐)
  ctx.fillStyle = '#c8aa74';
  ctx.beginPath();
  ctx.roundRect(-10, -33, 20, 14, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.vermilion;
  ctx.fillRect(-10, -28, 20, 3);

  // Neck & head lifting & tracking the passing pelican!
  const headX = lerp(22, 26, trackDir);
  const headY = -36 - headLift;
  ctx.fillStyle = '#b4a58c';
  ctx.beginPath();
  ctx.moveTo(14, -28);
  ctx.lineTo(headX - 3, headY + 4);
  ctx.lineTo(headX + 4, headY + 7);
  ctx.lineTo(18, -19);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Snout + head
  ctx.beginPath();
  ctx.ellipse(headX + 5, headY + 3, 9.5, 5.2, 0.25 - notice * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Long expressive donkey ears perking straight up!
  ctx.beginPath();
  ctx.moveTo(headX - 1, headY - 1);
  ctx.lineTo(headX - 5 - earPerk * 4, headY - 14 - earPerk * 3);
  ctx.lineTo(headX + 2, headY - 2);
  ctx.moveTo(headX + 2, headY - 1);
  ctx.lineTo(headX + 4 + earPerk * 3, headY - 14 - earPerk * 2);
  ctx.lineTo(headX + 6, headY - 1);
  ctx.fill();
  ctx.stroke();

  // Tiny surprised donkey eye
  ctx.fillStyle = PAL.inkDark;
  ctx.beginPath();
  ctx.arc(headX + 4, headY + 1.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Cast of 10 distinct Northern Song townsfolk along the Rainbow Bridge & approaches.
 * Slightly elevated heroic Song proportions + wide flowing sleeves so the cascading head-turn
 * and pointing wave reads unmistakably across every tile!
 */
const TOWNSFOLK = [
  { x: 118, role: 'waiter', robe: '#dfd5be', sash: '#6e837e', hat: 'cloth', scale: 1.04, baseDir: 1 },
  { x: 196, role: 'peddler', robe: '#b99c74', sash: '#5a4a38', hat: 'straw', scale: 1.06, baseDir: 1 },
  { x: 268, role: 'scholar', robe: '#8ea39a', sash: '#4a5c56', hat: 'futou', scale: 1.1, baseDir: 1 },
  { x: 338, role: 'merchant', robe: '#c7a476', sash: '#6a4b32', hat: 'roundcap', scale: 1.08, baseDir: -1 },
  { x: 402, role: 'child', robe: '#c98562', sash: '#566c65', hat: 'buns', scale: 0.8, baseDir: 1 },
  { x: 600, role: 'lady', robe: '#9fb0a8', sash: '#b06d58', hat: 'bun', scale: 1.04, baseDir: -1 },
  { x: 666, role: 'porter', robe: '#8c9684', sash: '#5c4b37', hat: 'straw', scale: 1.07, baseDir: -1 },
  { x: 732, role: 'elder', robe: '#e3d9c3', sash: '#7c7262', hat: 'futou', scale: 1.08, baseDir: -1 },
  { x: 796, role: 'vendor', robe: '#a88c6c', sash: '#576b68', hat: 'cloth', scale: 1.04, baseDir: -1 },
  { x: 888, role: 'patron', robe: '#7d8e98', sash: '#4c3e32', hat: 'futou', scale: 1.08, baseDir: -1 },
];

/**
 * Draw an individual Song Dynasty townsperson in light-wash baimiao style,
 * freezing, double-taking, lifting hats/fans, and pointing in a cascading wave!
 */
function drawSongTownsperson(ctx, person, globalT, pelicanLocalX) {
  const { x, role, robe, sash, hat, scale, baseDir } = person;
  const y = bridgeRoadYAt(x) - 6;
  const dx = pelicanLocalX - x;

  const notice = smoothstep(-160, -32, dx);
  const passTurn = smoothstep(-22, 32, dx);
  const amazedHold = smoothstep(-5, 52, dx);

  // Expressive double-take startle bounce right as the pelican zips past!
  const passPeak = Math.exp(-Math.pow((dx - 6) / 36, 2));
  const idleSway = (1 - notice) * Math.sin(globalT * 2.8 + x * 0.05) * 2.0;
  const startleLift = passPeak * (role === 'child' ? 8.5 : 4.2);

  const watchDir = lerp(-1, 1, passTurn);
  const headDir = lerp(baseDir, watchDir, notice);
  const facingSign = headDir >= 0 ? 1 : -1;

  // Dramatic body twist & backward lean on double-take!
  const bodyLean = amazedHold * 0.11 - notice * (1 - passTurn) * 0.065;

  ctx.save();
  ctx.translate(x, y - startleLift);
  ctx.scale(scale, scale);
  ctx.rotate(bodyLean);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft ink ground shadow
  ctx.fillStyle = 'rgba(38, 32, 24, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 3 + startleLift / scale, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / Song cloth boots or sandals
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-5 + idleSway * 0.5, 0);
  ctx.moveTo(4, -14);
  ctx.lineTo(5 - idleSway * 0.5, 0);
  ctx.stroke();

  // Peddler's shoulder carrying pole & twin wicker baskets (挑担货郎) — swings dramatically on sudden stop!
  if (role === 'peddler') {
    const basketSwing = passPeak * 0.24 + amazedHold * 0.07 + idleSway * 0.025;
    ctx.save();
    ctx.translate(0, -48);
    ctx.rotate(basketSwing);
    ctx.strokeStyle = PAL.woodDark;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-31, 3);
    ctx.quadraticCurveTo(0, -4, 31, 3);
    ctx.stroke();
    for (const bx of [-28, 28]) {
      ctx.strokeStyle = PAL.inkMid;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(bx, 3);
      ctx.lineTo(bx - 5, 22);
      ctx.moveTo(bx, 3);
      ctx.lineTo(bx + 5, 22);
      ctx.stroke();
      ctx.fillStyle = '#c4a472';
      ctx.strokeStyle = PAL.inkDark;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.roundRect(bx - 8.5, 21, 17, 12.5, 3);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flowing Northern Song robes
  ctx.fillStyle = robe;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.75;
  if (role === 'lady') {
    ctx.beginPath();
    ctx.moveTo(-9, -50);
    ctx.lineTo(9, -50);
    ctx.lineTo(15, -3);
    ctx.lineTo(-15, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8dec5';
    ctx.beginPath();
    ctx.moveTo(-4, -36);
    ctx.lineTo(4, -36);
    ctx.lineTo(7, -3);
    ctx.lineTo(-7, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (role === 'porter' || role === 'peddler') {
    ctx.beginPath();
    ctx.moveTo(-9, -50);
    ctx.lineTo(9, -50);
    ctx.lineTo(12, -16);
    ctx.lineTo(-12, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9.5, -52);
    ctx.lineTo(9.5, -52);
    ctx.lineTo(14.5, -5);
    ctx.lineTo(-14.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Waist sash & delicate garment fold lines
  ctx.fillStyle = sash;
  ctx.fillRect(-10, -33, 20, 4.2);
  ctx.strokeStyle = 'rgba(36, 33, 28, 0.45)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-3, -46);
  ctx.lineTo(4, -34);
  ctx.moveTo(-5, -28);
  ctx.lineTo(-7, -8);
  ctx.moveTo(4, -28);
  ctx.lineTo(6, -8);
  ctx.stroke();

  if (role === 'elder') {
    ctx.strokeStyle = PAL.woodDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -56);
    ctx.quadraticCurveTo(-12, -28, -14, 1);
    ctx.stroke();
  }

  // Helper: flowing Song wide-sleeve gesturing arm (crisp silhouette at 1080p & 4K!)
  const drawSleeveArm = (sx, sy, ex, ey, sleeveDroop = 7) => {
    ctx.save();
    ctx.fillStyle = robe;
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 3);
    ctx.lineTo(ex, ey - 1.5);
    ctx.lineTo(ex, ey + 2.2);
    ctx.quadraticCurveTo((sx + ex) * 0.5, (sy + ey) * 0.5 + sleeveDroop, sx, sy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const pointBoost = Math.max(amazedHold, notice * 0.7);
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.85;

  if (role === 'scholar') {
    const fanWave = (1 - notice) * Math.sin(globalT * 5.2) * 0.35;
    const armEndX = facingSign * lerp(13, 27, pointBoost);
    const armEndY = lerp(-38, -59, pointBoost);
    drawSleeveArm(facingSign * 6, -47, armEndX, armEndY, 9);

    // Pale silk folding fan (折扇) pointing straight at the pelican!
    ctx.save();
    ctx.translate(armEndX, armEndY);
    ctx.rotate(facingSign * (-0.32 + fanWave));
    ctx.fillStyle = '#f4ebd4';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 14, -Math.PI * 0.8, -Math.PI * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (role === 'lady') {
    const fx = facingSign * lerp(12, 18, pointBoost);
    const fy = lerp(-36, -56, pointBoost);
    drawSleeveArm(facingSign * 5, -45, fx, fy, 8);
    ctx.fillStyle = '#f5ecd6';
    ctx.strokeStyle = PAL.vermilion;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(fx + facingSign * 3.5, fy - 4.5, 9.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'merchant' || role === 'porter') {
    const grabY = lerp(-40, -68, pointBoost);
    drawSleeveArm(-facingSign * 6, -46, -facingSign * 11, grabY, 5);
    drawSleeveArm(facingSign * 6, -46, facingSign * lerp(11, 26, amazedHold), lerp(-34, -55, amazedHold), 6);
  } else if (role === 'waiter') {
    drawSleeveArm(facingSign * 6, -45, facingSign * 18, -42, 5);
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(facingSign * 18 - 9, -44, 18, 2.5);
    ctx.fillStyle = '#8b5e3c';
    ctx.beginPath();
    ctx.arc(facingSign * 18, -47.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (role === 'patron') {
    const cx = facingSign * lerp(14, 21, pointBoost);
    const cy = lerp(-43, -58, pointBoost);
    drawSleeveArm(facingSign * 6, -46, cx, cy, 8);
    ctx.fillStyle = '#cfbfa0';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy - 3.5, 3.6, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (role === 'child' || role === 'vendor') {
    drawSleeveArm(facingSign * 5, -45, facingSign * lerp(11, 25, pointBoost), lerp(-36, -63, pointBoost), 5);
    drawSleeveArm(-facingSign * 5, -45, -facingSign * 14, lerp(-32, -49, pointBoost), 5);
  } else {
    drawSleeveArm(facingSign * 6, -46, facingSign * lerp(11, 24, amazedHold), lerp(-35, -53, amazedHold), 7);
  }

  // Head turning cleanly toward the pelican
  const headX = headDir * 3.0;
  const headY = -61 - passPeak * 1.6;
  ctx.fillStyle = '#ead7bc';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.55;
  ctx.beginPath();
  ctx.arc(headX, headY, 7.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const eyeX = headX + headDir * 3.9;
  ctx.fillStyle = PAL.inkDark;
  ctx.beginPath();
  ctx.arc(eyeX, headY - 1.0, 1.4 + passPeak * 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (notice > 0.35) {
    ctx.beginPath();
    ctx.arc(headX + headDir * 4.3, headY + 3.0, 1.3 * notice, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (role === 'elder') {
    ctx.strokeStyle = '#f2ead8';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(headX + headDir * 3.5, headY + 4);
    ctx.quadraticCurveTo(headX + headDir * 6.5, headY + 13, headX + headDir * 2.5, headY + 18);
    ctx.stroke();
  }

  // Northern Song headwear (with subtle comedic cap-pop on double-take for merchant & straw-hat tilt!)
  ctx.fillStyle = '#26231e';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.35;
  if (hat === 'futou') {
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 7.7, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(headX - 5.5, headY - 12, 11, 5.5);
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    ctx.moveTo(headX - 13.5, headY - 6);
    ctx.lineTo(headX + 13.5, headY - 6);
    ctx.stroke();
  } else if (hat === 'straw') {
    ctx.save();
    ctx.translate(headX, headY - 5 - passPeak * 2.5);
    ctx.rotate(-headDir * 0.28 * pointBoost);
    ctx.fillStyle = '#cfb47d';
    ctx.beginPath();
    ctx.moveTo(-16.5, 1);
    ctx.quadraticCurveTo(0, -10.5, 16.5, 1);
    ctx.quadraticCurveTo(0, 3.5, -16.5, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (hat === 'bun') {
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(headX - headDir * 2, headY - 10.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PAL.cinnabar;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(headX - 8, headY - 10);
    ctx.lineTo(headX + 7, headY - 11.5);
    ctx.stroke();
  } else if (hat === 'buns') {
    ctx.beginPath();
    ctx.arc(headX - 6.5, headY - 6.5, 3.5, 0, Math.PI * 2);
    ctx.arc(headX + 6.5, headY - 6.5, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'roundcap') {
    const capPop = passPeak * 4.5;
    ctx.fillStyle = '#4c463d';
    ctx.beginPath();
    ctx.arc(headX, headY - 3.5 - capPop, 7.7, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#5b6762';
    ctx.beginPath();
    ctx.arc(headX, headY - 3, 7.7, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headX - headDir * 6, headY - 4);
    ctx.lineTo(headX - headDir * 12, headY + 1);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw fluttering Northern Song tavern & tea banners (茶 / 酒).
 */
function drawFlutteringBanner(ctx, x, y, text, color, globalT, phase = 0, poleHeight = 72) {
  ctx.save();
  ctx.translate(x, y);

  ctx.strokeStyle = PAL.woodDark;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -poleHeight);
  ctx.stroke();

  const sway = Math.sin(globalT * 2.5 + phase) * 5.5;
  const sway2 = Math.cos(globalT * 3.1 + phase) * 3.5;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -poleHeight + 4);
  ctx.lineTo(26, -poleHeight + 3);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(3, -poleHeight + 4);
  ctx.lineTo(24, -poleHeight + 3);
  ctx.quadraticCurveTo(25 + sway * 0.5, -poleHeight + 24, 24 + sway, -poleHeight + 44);
  ctx.lineTo(14 + sway * 0.85, -poleHeight + 39 + sway2 * 0.3);
  ctx.lineTo(4 + sway * 0.7, -poleHeight + 45);
  ctx.quadraticCurveTo(4 + sway * 0.35, -poleHeight + 24, 3, -poleHeight + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.inkDark;
  ctx.font = '700 14.5px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 13.5 + sway * 0.35, -poleHeight + 21);

  ctx.restore();
}

/**
 * Draw delicate flock of distant Northern Song ink swallows drifting gently across the silk sky.
 */
function drawDistantSwallows(ctx, globalT) {
  ctx.save();
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  const birds = [
    [438, 136, 0.0, 1.0],
    [462, 122, 0.8, 0.86],
    [486, 144, 1.5, 0.78],
    [512, 128, 2.3, 0.92],
    [536, 148, 3.1, 0.74],
  ];
  for (const [bx, by, ph, sc] of birds) {
    const x = bx + Math.sin(globalT * 0.4 + ph) * 14;
    const y = by + Math.cos(globalT * 0.7 + ph) * 5;
    const flap = Math.sin(globalT * 5.5 + ph * 2) * 3.2 * sc;
    ctx.globalAlpha = 0.48;
    ctx.beginPath();
    ctx.moveTo(x - 7 * sc, y - flap);
    ctx.quadraticCurveTo(x - 3 * sc, y - 3 * sc, x, y);
    ctx.quadraticCurveTo(x + 3 * sc, y - 3 * sc, x + 7 * sc, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw the Pelican & Wooden-Frame Bicycle in authentic Northern Song light-wash Gongbi style
 * (北宋水墨淡彩工笔界画), driven 100% by `computePelicanPose`.
 */
function drawQingmingPelican(ctx, pose, x, y, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft ink-wash shadow grounded on the Rainbow Bridge planking
  ctx.save();
  ctx.fillStyle = 'rgba(38, 32, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 3.5, 84, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper: Song jiehua wooden-spoked carriage-craft wheel (界画木轮)
  const drawWoodWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    ctx.strokeStyle = 'rgba(72, 52, 34, 0.8)';
    ctx.lineWidth = 1.45;
    for (let i = 0; i < 12; i++) {
      const a = wheelAngle + (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 3.5), Math.sin(a) * (r - 3.5));
      ctx.stroke();
    }

    ctx.strokeStyle = '#9b7148';
    ctx.lineWidth = 3.9;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#5c4128';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // Helper: Gongbi mineral-ochre webbed leg
  const drawLeg = (leg, isFar) => {
    ctx.save();
    ctx.strokeStyle = isFar ? '#8d5b34' : '#b27441';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = isFar ? '#8d5b34' : '#b87a46';
    ctx.strokeStyle = PAL.inkDark;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7, leg.end.y + 5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far leg & far crank
  drawLeg(pelican.legFar, true);
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.stroke();

  // 2. Far wing behind torso
  ctx.save();
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x,
    pelican.wingFar.mid.y + 7,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.stroke();
  ctx.restore();

  // 3. Wooden jiehua wheels
  drawWoodWheel(bike.rearWheel);
  drawWoodWheel(bike.frontWheel);

  // 4. Antique iron chainring & drive chain
  ctx.save();
  ctx.strokeStyle = PAL.inkMid;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 10.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 9.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 9.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();
  ctx.restore();

  // 5. Jiehua bamboo-and-lacquer-wood bicycle frame
  ctx.save();
  const traceFrame = () => {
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
  traceFrame();
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 6.4;
  ctx.stroke();
  traceFrame();
  ctx.strokeStyle = '#9d6a3e';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Tiny brass joinery rings at frame lugs
  ctx.fillStyle = '#c49a4e';
  for (const pt of [bike.seatCluster, bike.headTop, bike.headBottom]) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handlebar stem, curved bars, and seatpost
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();

  // Lacquer-brown saddle, antique bronze bell & tiny fluttering cinnabar silk tassel!
  ctx.fillStyle = '#6c492d';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 14.5, 4.8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#c49a4e';
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 4.4, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle trailing red silk tassel beneath stem (宋风红穗)
  const tasselFlutter = Math.sin(globalT * 9.5) * 3.5;
  ctx.strokeStyle = PAL.cinnabar;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(bike.stemTop.x, bike.stemTop.y + 4);
  ctx.quadraticCurveTo(bike.stemTop.x - 9, bike.stemTop.y + 11, bike.stemTop.x - 16, bike.stemTop.y + 12 + tasselFlutter);
  ctx.stroke();
  ctx.restore();

  // 6. Northern Song Gongbi Light-Wash Pelican
  ctx.save();
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.2;

  ctx.fillStyle = '#f3ecd9';
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(54, 52, 46, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y - 2);
  ctx.lineTo(pelican.tailTip.x + 3, pelican.tailTip.y + 4);
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y + 4);
  ctx.lineTo(pelican.tailTip.x + 4, pelican.tailTip.y + 11);
  ctx.stroke();

  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.2;
  const bodyGrad = ctx.createLinearGradient(pelican.tailBase.x, pelican.chest.y - 22, pelican.chest.x, pelican.hip.y + 12);
  bodyGrad.addColorStop(0, '#f9f4e5');
  bodyGrad.addColorStop(0.66, '#efe6d0');
  bodyGrad.addColorStop(1, '#d8ceb5');
  ctx.fillStyle = bodyGrad;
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

  // S-curved neck
  ctx.fillStyle = '#f7f1e0';
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 4);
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
    pelican.neckBase.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pale mineral-ochre translucent gular pouch
  const pouchGrad = ctx.createLinearGradient(
    pelican.beakLowBase.x,
    pelican.beakLowBase.y - 4,
    pelican.beakLowBase.x + 20,
    pelican.pouchCtrl1.y
  );
  pouchGrad.addColorStop(0, '#e6c27e');
  pouchGrad.addColorStop(1, '#d39f54');
  ctx.fillStyle = pouchGrad;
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

  ctx.strokeStyle = 'rgba(128, 84, 38, 0.45)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 12, pelican.beakLowBase.y + 4);
  ctx.quadraticCurveTo(pelican.pouchCtrl1.x + 10, pelican.pouchCtrl1.y - 6, pelican.beakLowTip.x - 10, pelican.beakLowTip.y + 2);
  ctx.stroke();

  // Upper hooked bill
  ctx.fillStyle = '#cb954e';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.05;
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

  // Head crown + wispy crest plumes
  ctx.fillStyle = '#f9f4e5';
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 1.75;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 4, pelican.crest[1].x, pelican.crest[1].y);
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 4);
  ctx.lineTo(pelican.crest[2].x, pelican.crest[2].y);
  ctx.stroke();

  // Serene Song bird-painting eye
  ctx.fillStyle = '#faf6ea';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(pelican.eye.x, pelican.eye.y, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.inkDark;
  ctx.beginPath();
  ctx.arc(pelican.eye.x + 1.0, pelican.eye.y - 0.2, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#faf6ea';
  ctx.beginPath();
  ctx.arc(pelican.eye.x + 1.6, pelican.eye.y - 0.9, 0.7, 0, Math.PI * 2);
  ctx.fill();

  // Near wing with delicate gongbi ink feather scallops
  const wingGrad = ctx.createLinearGradient(
    pelican.wingNear.root.x - 18,
    pelican.wingNear.root.y - 6,
    pelican.wingNear.end.x,
    pelican.wingNear.mid.y + 14
  );
  wingGrad.addColorStop(0, '#eee6d1');
  wingGrad.addColorStop(0.7, '#ded4bc');
  wingGrad.addColorStop(1, '#c7bda6');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 2.05;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 14,
    pelican.wingNear.mid.y + 15,
    pelican.wingNear.end.x + 2,
    pelican.wingNear.end.y + 3
  );
  ctx.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.root.x + 6,
    pelican.wingNear.root.y - 10,
    pelican.wingNear.root.x - 16,
    pelican.wingNear.root.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#47453e';
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 12, pelican.wingNear.root.y + 7);
  ctx.quadraticCurveTo(pelican.wingNear.mid.x - 8, pelican.wingNear.mid.y + 9, pelican.wingNear.mid.x - 2, pelican.wingNear.mid.y + 8);
  ctx.moveTo(pelican.wingNear.root.x - 6, pelican.wingNear.root.y + 2);
  ctx.quadraticCurveTo(pelican.wingNear.mid.x - 2, pelican.wingNear.mid.y + 4, pelican.wingNear.mid.x + 5, pelican.wingNear.mid.y + 4);
  ctx.moveTo(pelican.wingNear.root.x - 1, pelican.wingNear.root.y - 2);
  ctx.lineTo(pelican.wingNear.mid.x + 9, pelican.wingNear.mid.y - 1);
  ctx.stroke();
  ctx.restore();

  // 7. Near leg & near crank/pedal
  drawLeg(pelican.legNear, false);
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  ctx.fillStyle = '#4d3724';
  ctx.strokeStyle = PAL.inkDark;
  ctx.lineWidth = 1.1;
  ctx.fillRect(bike.pedalNear.x - 6, bike.pedalNear.y - 2.2, 12, 4.4);
  ctx.strokeRect(bike.pedalNear.x - 6, bike.pedalNear.y - 2.2, 12, 4.4);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale } = env;

    // 1. Baked aged Song silk background + p5.brush pale mineral washes + oblique S-curving Bian River & jiehua city
    const bg = bakeLayer('s06_qingming_bg_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      // Aged Northern Song silk handscroll ground
      drawXuanPaper(bctx, w, h, {
        seed: 'qingming_silk_1100',
        aged: true,
        baseColor: PAL.silk,
        warmTint: '#c8b083',
        vignette: 0.16,
      });

      // Soft atmospheric scroll sky wash
      const skyGrad = bctx.createLinearGradient(0, 0, 0, 360);
      skyGrad.addColorStop(0, 'rgba(148, 128, 92, 0.09)');
      skyGrad.addColorStop(0.68, 'rgba(232, 221, 195, 0.2)');
      skyGrad.addColorStop(1, 'rgba(232, 221, 195, 0.0)');
      bctx.fillStyle = skyGrad;
      bctx.fillRect(0, 0, w, 360);

      // Subtle p5.brush pale mineral watercolor underpainting (flush before & after so shared brush stays spotless!)
      if (isBrushReady()) {
        const mineralWash = bakeBrush(
          's06_qingming_p5brush_v3',
          1109,
          renderScale,
          (brush, p) => {
            // Flush any stale unflushed strokes left in p5.brush's shared mask by earlier scenes,
            // then wipe cleanly back to our aged Song silk base color!
            if (typeof brush.load === 'function') brush.load();
            p.background(PAL.silk);

            brush.noStroke();
            // Pale celadon-cyan Bian River sweeping obliquely from upper-left to lower-right
            brush.fill('#8aa09a', 96);
            brush.polygon([
              [185, 318],
              [375, 318],
              [525, 455],
              [652, 608],
              [762, 745],
              [876, 1000],
              [148, 1000],
              [222, 832],
              [248, 622],
              [242, 468],
            ]);

            // Pale mineral-green weeping willow foliage washes along both banks & distant groves
            brush.fill('#738d6f', 82);
            brush.polygon([
              [155, 575],
              [265, 525],
              [308, 606],
              [242, 675],
              [152, 642],
            ]);
            brush.polygon([
              [675, 550],
              [782, 515],
              [818, 608],
              [725, 658],
              [665, 622],
            ]);
            brush.fill('#839b7c', 62);
            brush.polygon([
              [525, 330],
              [795, 315],
              [845, 425],
              [555, 445],
            ]);
            brush.polygon([
              [20, 345],
              [195, 338],
              [215, 425],
              [15, 432],
            ]);

            // Warm pale ochre earth washes along both riverbanks
            brush.fill('#bda074', 66);
            brush.polygon([
              [0, 675],
              [238, 695],
              [208, 1000],
              [0, 1000],
            ]);
            brush.polygon([
              [764, 695],
              [1000, 680],
              [1000, 1000],
              [808, 1000],
            ]);
            brush.noFill();

            // Flush our own final polygon into the canvas and leave shared brush spotless!
            if (typeof brush.load === 'function') brush.load();
          },
          { clearColor: PAL.silk }
        );
        if (mineralWash) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.66;
          bctx.drawImage(mineralWash, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Distant misty Bianjing hills & horizon tree silhouettes (y = 228..355)
      bctx.save();
      const farHillGrad = bctx.createLinearGradient(0, 235, 0, 355);
      farHillGrad.addColorStop(0, 'rgba(112, 118, 108, 0.22)');
      farHillGrad.addColorStop(0.68, 'rgba(156, 154, 138, 0.12)');
      farHillGrad.addColorStop(1, 'rgba(229, 216, 186, 0.0)');
      bctx.fillStyle = farHillGrad;
      bctx.beginPath();
      bctx.moveTo(0, 345);
      bctx.quadraticCurveTo(115, 278, 255, 308);
      bctx.quadraticCurveTo(420, 338, 565, 294);
      bctx.quadraticCurveTo(705, 245, 845, 286);
      bctx.quadraticCurveTo(925, 306, 1000, 312);
      bctx.lineTo(1000, 360);
      bctx.lineTo(0, 360);
      bctx.closePath();
      bctx.fill();

      // Distant misty Song timber pagoda & Bianjing upper-right & upper-left village silhouettes
      bctx.save();
      bctx.globalAlpha = 0.62;
      const pagX = 708;
      for (let tier = 0; tier < 3; tier++) {
        const tw = 26 - tier * 5;
        const ty = 294 - tier * 19;
        bctx.fillStyle = '#ddd0b3';
        bctx.fillRect(pagX - tw * 0.48, ty, tw * 0.96, 13);
        drawSongRoof(bctx, pagX, ty - 7, tw * 0.88, 9, {
          ridgeHalfW: tw * 0.35,
          ribSpacing: 5,
          eaveLift: 3,
          tileColor: '#6b6860',
          tileDark: '#524f49',
        });
      }
      bctx.strokeStyle = PAL.inkMid;
      bctx.lineWidth = 1.4;
      bctx.beginPath();
      bctx.moveTo(pagX, 249);
      bctx.lineTo(pagX, 232);
      bctx.stroke();

      // Distant Song rooftop clusters anchored by pale plaster walls & misty ink trees
      const drawDistantHouse = (hx, hy, hw, hh) => {
        bctx.fillStyle = 'rgba(228, 217, 192, 0.72)';
        bctx.fillRect(hx - hw * 0.68, hy + hh - 1, hw * 1.36, 16);
        drawSongRoof(bctx, hx, hy, hw, hh, { tileColor: '#757268', tileDark: '#59564f', eaveLift: 4 });
      };
      drawDistantHouse(616, 326, 46, 16);
      drawDistantHouse(774, 320, 50, 17);
      drawDistantHouse(686, 344, 52, 16);
      drawDistantHouse(82, 322, 46, 15);
      drawDistantHouse(154, 336, 36, 13);
      // Soft misty distant tree puffs anchoring far-left village
      for (const [tx, ty, rx, ry] of [
        [36, 342, 32, 16],
        [136, 348, 36, 17],
        [192, 356, 28, 14],
        [564, 348, 34, 16],
        [828, 342, 38, 18],
      ]) {
        drawInkWash(bctx, tx, ty, rx, ry, { color: PAL.willow, alpha: 0.24, seed: `far_t_${tx}`, edgeRing: false });
      }
      bctx.restore();
      bctx.restore();

      // Oblique S-Curving Bian River Water Channel
      bctx.save();
      const riverGrad = bctx.createLinearGradient(0, 315, 0, 1000);
      riverGrad.addColorStop(0, 'rgba(229, 216, 186, 0.0)');
      riverGrad.addColorStop(0.14, 'rgba(146, 164, 158, 0.36)');
      riverGrad.addColorStop(0.55, 'rgba(125, 144, 139, 0.56)');
      riverGrad.addColorStop(1, 'rgba(102, 123, 118, 0.65)');
      bctx.fillStyle = riverGrad;
      bctx.beginPath();
      bctx.moveTo(192, 315);
      bctx.bezierCurveTo(232, 415, 260, 535, 232, 745);
      bctx.bezierCurveTo(222, 835, 186, 922, 144, 1000);
      bctx.lineTo(872, 1000);
      bctx.bezierCurveTo(826, 918, 782, 832, 758, 745);
      bctx.bezierCurveTo(695, 560, 530, 425, 376, 315);
      bctx.closePath();
      bctx.fill();

      // Luminous silk mist bands softening the upper river bend & horizon
      for (let m = 0; m < 6; m++) {
        drawInkWash(bctx, 130 + m * 142, 326 + Math.sin(m * 1.5) * 14, 112, 26, {
          color: '#efe5cc',
          alpha: 0.48,
          seed: `qm_mist2_${m}`,
          edgeRing: false,
        });
      }

      // Soft shadow reflection of Rainbow Bridge arch cast onto the Bian River below
      bctx.fillStyle = 'rgba(66, 78, 74, 0.17)';
      bctx.beginPath();
      bctx.ellipse(500, 818, 232, 33, 0, 0, Math.PI * 2);
      bctx.fill();
      bctx.restore();

      // Smooth organic stone masonry embankments lining the S-curving Bian River shores
      const sampleBezier = (p0, p1, p2, p3, n) => {
        const out = [];
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const m = 1 - u;
          out.push([
            m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
            m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1],
          ]);
        }
        return out;
      };
      const leftShore = [
        ...sampleBezier([206, 384], [240, 456], [262, 568], [234, 745], 12),
        ...sampleBezier([234, 745], [224, 832], [192, 916], [146, 1000], 8).slice(1),
      ];
      const rightShore = [
        ...sampleBezier([454, 384], [528, 456], [662, 578], [758, 745], 12),
        ...sampleBezier([758, 745], [778, 832], [816, 916], [870, 1000], 8).slice(1),
      ];

      bctx.save();
      bctx.fillStyle = 'rgba(218, 202, 168, 0.88)';
      bctx.beginPath();
      bctx.moveTo(0, 384);
      for (const p of leftShore) bctx.lineTo(p[0], p[1]);
      bctx.lineTo(0, 1000);
      bctx.closePath();
      bctx.fill();

      bctx.beginPath();
      bctx.moveTo(1000, 384);
      for (const p of rightShore) bctx.lineTo(p[0], p[1]);
      bctx.lineTo(1000, 1000);
      bctx.closePath();
      bctx.fill();

      const drawEmbankment = (pts, side) => {
        bctx.fillStyle = '#9f937a';
        bctx.beginPath();
        bctx.moveTo(pts[0][0], pts[0][1]);
        for (const p of pts) bctx.lineTo(p[0], p[1]);
        for (let i = pts.length - 1; i >= 0; i--) {
          bctx.lineTo(pts[i][0] + side * 13, pts[i][1] + 4);
        }
        bctx.closePath();
        bctx.fill();

        drawInkStroke(bctx, pts, { mode: 'jiehua', color: PAL.inkMid, width: 1.9, alpha: 0.78 });
        drawInkStroke(
          bctx,
          pts.map(([px, py]) => [px + side * 13, py + 4]),
          { mode: 'jiehua', color: PAL.inkDark, width: 1.35, alpha: 0.64 }
        );

        // Soft mossy soil washes softening the inner stone coping
        for (let i = 1; i < pts.length - 1; i += 3) {
          const [px, py] = pts[i];
          if (py > 715 && py < 855) continue;
          drawInkWash(bctx, px - side * 10, py, 20, 9, {
            color: '#6e7e64',
            alpha: 0.16,
            seed: `moss_${side}_${i}`,
            edgeRing: false,
          });
          bctx.strokeStyle = PAL.woodDark;
          bctx.lineWidth = 2.8;
          bctx.beginPath();
          bctx.moveTo(px + side * 10, py - 7);
          bctx.lineTo(px + side * 10, py + 11);
          bctx.stroke();
        }
      };
      drawEmbankment(leftShore, 1);
      drawEmbankment(rightShore, -1);
      bctx.restore();

      // Bustling Upper-Right Peninsula Song Courtyard Neighborhood & Willow Grove
      drawSongWillow(bctx, 516, 436, 0.58, -1, 'pen_w1', { alpha: 0.78, frondCount: 20 });
      drawSongBuilding(bctx, 574, 392, 134, 86, {
        stories: 1,
        roofHeight: 24,
        balcony: false,
        plaster: '#e4d8bd',
      });
      // Connected receding courtyard side-wing pavilion & garden wall
      drawSongBuilding(bctx, 706, 412, 92, 68, {
        stories: 1,
        roofHeight: 20,
        balcony: false,
        plaster: '#e0d3b6',
      });
      drawSongWillow(bctx, 764, 462, 0.66, -1, 'pen_w2', { alpha: 0.85, frondCount: 22 });

      // Small moored wooden river skiff floating cleanly in open water off the right bank!
      bctx.save();
      bctx.translate(622, 628);
      bctx.rotate(-0.18);
      // Soft skiff water reflection
      bctx.fillStyle = 'rgba(48, 62, 58, 0.22)';
      bctx.beginPath();
      bctx.ellipse(0, 9, 34, 6, 0, 0, Math.PI * 2);
      bctx.fill();
      // Mooring line tied back to right bank timber post
      bctx.strokeStyle = 'rgba(54, 44, 32, 0.6)';
      bctx.lineWidth = 1.0;
      bctx.beginPath();
      bctx.moveTo(30, -4);
      bctx.quadraticCurveTo(46, 2, 60, -8);
      bctx.stroke();
      bctx.fillStyle = '#8b6643';
      bctx.strokeStyle = PAL.inkDark;
      bctx.lineWidth = 1.25;
      bctx.beginPath();
      bctx.moveTo(-36, -4);
      bctx.quadraticCurveTo(0, 12, 36, -5);
      bctx.quadraticCurveTo(0, -1, -36, -4);
      bctx.closePath();
      bctx.fill();
      bctx.stroke();
      bctx.fillStyle = '#cab792';
      bctx.beginPath();
      bctx.roundRect(-14, -14, 24, 11, 4);
      bctx.fill();
      bctx.stroke();
      bctx.restore();

      // Left Bank Northern Song Timber Architecture (清茗茶肆 + arched Song courtyard gate + street shop)
      drawSongWillow(bctx, 180, 460, 0.68, 1, 'left_bg_w', { frondCount: 22 });
      drawSongBuilding(bctx, 16, 444, 158, 132, {
        stories: 2,
        roofHeight: 33,
        balcony: true,
        signText: '清茗茶肆',
      });
      // Courtyard wall with Song timber arched doorway (乌头门) & hanging red lanterns
      bctx.fillStyle = '#e3d8be';
      bctx.strokeStyle = PAL.inkMid;
      bctx.lineWidth = 1.3;
      bctx.fillRect(0, 616, 150, 44);
      bctx.strokeRect(0, 616, 150, 44);
      // Recessed courtyard portal & timber gateposts
      bctx.fillStyle = 'rgba(46, 38, 28, 0.62)';
      bctx.fillRect(54, 622, 36, 36);
      bctx.strokeStyle = PAL.woodDark;
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(52, 658);
      bctx.lineTo(52, 616);
      bctx.moveTo(92, 658);
      bctx.lineTo(92, 616);
      bctx.stroke();
      // Subtle warm Song paper lanterns flanking the courtyard gate
      for (const lx of [44, 100]) {
        bctx.fillStyle = '#b95a42';
        bctx.strokeStyle = PAL.inkDark;
        bctx.lineWidth = 1.0;
        bctx.beginPath();
        bctx.ellipse(lx, 631, 4.2, 5.8, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();
      }
      drawSongRoof(bctx, 75, 605, 80, 12, { ridgeHalfW: 74, ribSpacing: 7, eaveLift: 3, tileColor: '#69655d' });

      drawSongBuilding(bctx, 4, 676, 134, 88, {
        stories: 1,
        roofHeight: 24,
        balcony: false,
        plaster: '#e6dbc2',
      });

      const drawJarCluster = (jx, jy) => {
        bctx.save();
        for (const [ox, oy, r] of [
          [-10, 0, 6.5],
          [2, 1, 7.2],
          [13, 2, 6.0],
          [-4, -7, 5.4],
        ]) {
          bctx.fillStyle = '#7d5b42';
          bctx.strokeStyle = PAL.inkDark;
          bctx.lineWidth = 1.1;
          bctx.beginPath();
          bctx.ellipse(jx + ox, jy + oy, r * 0.88, r, 0, 0, Math.PI * 2);
          bctx.fill();
          bctx.stroke();
          bctx.fillStyle = PAL.vermilion;
          bctx.beginPath();
          bctx.ellipse(jx + ox, jy + oy - r * 0.78, r * 0.45, 2.0, 0, 0, Math.PI * 2);
          bctx.fill();
        }
        bctx.restore();
      };
      drawJarCluster(148, 760);

      // Right Bank Grand Northern Song Wine Tavern (`汴京酒肆` + iconic Song `欢门`!)
      drawSongBuilding(bctx, 792, 466, 198, 152, {
        stories: 2,
        roofHeight: 36,
        balcony: true,
        signText: '汴京酒肆',
        huanmen: true,
      });
      drawSongBuilding(bctx, 868, 668, 132, 96, {
        stories: 1,
        roofHeight: 25,
        balcony: false,
        plaster: '#e7dcc3',
      });
      drawJarCluster(848, 762);

      // Iconic leaning riverside weeping willows framing both bridge approaches
      drawSongWillow(bctx, 224, 682, 0.94, 1, 'left_river_w', { frondCount: 38 });
      drawSongWillow(bctx, 766, 668, 0.94, -1, 'right_river_w', { frondCount: 38 });

      // Continuous Song street approaches smoothly anchored to ROAD_Y = 790 at x = 0 and x = 1000!
      bctx.save();
      const drawApproachRoad = (x0, x1) => {
        const rg = bctx.createLinearGradient(0, ROAD_Y - 16, 0, ROAD_Y + 26);
        rg.addColorStop(0, '#ddd0b2');
        rg.addColorStop(0.55, '#d0bf9c');
        rg.addColorStop(1, '#baa681');
        bctx.fillStyle = rg;
        bctx.fillRect(x0, ROAD_Y - 15, x1 - x0, 34);

        bctx.strokeStyle = 'rgba(72, 58, 40, 0.35)';
        bctx.lineWidth = 1.25;
        bctx.beginPath();
        bctx.moveTo(x0, ROAD_Y - 14);
        bctx.lineTo(x1, ROAD_Y - 14);
        bctx.moveTo(x0, ROAD_Y + 18);
        bctx.lineTo(x1, ROAD_Y + 18);
        bctx.stroke();

        const rng = createRng(`road_${x0}`);
        bctx.strokeStyle = 'rgba(84, 68, 48, 0.22)';
        bctx.lineWidth = 1.0;
        for (let rx = x0 + 12; rx < x1 - 8; rx += 22) {
          bctx.beginPath();
          bctx.moveTo(rx, ROAD_Y - 10 + rng.range(-2, 2));
          bctx.lineTo(rx + rng.range(8, 16), ROAD_Y - 10 + rng.range(-2, 2));
          bctx.moveTo(rx + 6, ROAD_Y + 6 + rng.range(-2, 2));
          bctx.lineTo(rx + rng.range(12, 22), ROAD_Y + 6 + rng.range(-2, 2));
          bctx.stroke();
        }
      };
      drawApproachRoad(0, BRIDGE_X0 + 10);
      drawApproachRoad(BRIDGE_X1 - 10, PANEL_SIZE);
      bctx.restore();

      // Rich Foreground Waterfront Details: Left stone river stairs + burlap grain sacks; Right wooden jetty + jars!
      bctx.save();
      // Left stone river steps descending to water (码头石阶)
      for (let s = 0; s < 5; s++) {
        const sx = 122 + s * 11;
        const sy = 870 + s * 15;
        bctx.fillStyle = s % 2 === 0 ? '#b7a98d' : '#a7997d';
        bctx.strokeStyle = PAL.inkMid;
        bctx.lineWidth = 1.1;
        bctx.fillRect(sx, sy, 34, 11);
        bctx.strokeRect(sx, sy, 34, 11);
      }
      // Stacked Song grain cargo sacks beside left quay
      for (const [gx, gy] of [
        [44, 886],
        [68, 890],
        [56, 875],
      ]) {
        bctx.fillStyle = '#c8b388';
        bctx.strokeStyle = PAL.inkDark;
        bctx.lineWidth = 1.25;
        bctx.beginPath();
        bctx.ellipse(gx, gy, 15, 8.5, 0.08, 0, Math.PI * 2);
        bctx.fill();
        bctx.stroke();
      }

      // Right wooden river landing jetty & stacked wine jars (木栈码头)
      bctx.fillStyle = '#9a764f';
      bctx.strokeStyle = PAL.inkDark;
      bctx.lineWidth = 1.2;
      for (let p = 0; p < 4; p++) {
        bctx.fillRect(838 + p * 8, 876 + p * 12, 54, 9);
        bctx.strokeRect(838 + p * 8, 876 + p * 12, 54, 9);
      }
      drawJarCluster(932, 888);
      bctx.restore();

      // Foreground riverbank reeds & mossy stones at bottom corners
      const drawReeds = (rx, ry, count, seed) => {
        const rng = createRng(seed);
        bctx.save();
        for (let i = 0; i < count; i++) {
          const sx = rx + rng.range(-54, 54);
          const sy = ry + rng.range(-18, 22);
          const h = rng.range(24, 54);
          const lean = rng.range(-15, 15);
          bctx.strokeStyle = rng.chance(0.5) ? '#4a6049' : '#3a4638';
          bctx.lineWidth = rng.range(1.1, 1.9);
          bctx.globalAlpha = rng.range(0.55, 0.88);
          bctx.beginPath();
          bctx.moveTo(sx, sy);
          bctx.quadraticCurveTo(sx + lean * 0.4, sy - h * 0.55, sx + lean, sy - h);
          bctx.stroke();
        }
        bctx.restore();
      };
      drawReeds(78, 968, 28, 'reeds_L2');
      drawReeds(924, 962, 30, 'reeds_R2');
      drawInkWash(bctx, 64, 926, 62, 26, { color: '#7b6c52', alpha: 0.22, seed: 'fg_stone_L2', edgeRing: false });
      drawInkWash(bctx, 932, 922, 66, 28, { color: '#7b6c52', alpha: 0.22, seed: 'fg_stone_R2', edgeRing: false });

      // Upper-right authentic Northern Song scroll colophon + cinnabar seals
      bctx.save();
      bctx.fillStyle = PAL.inkDark;
      bctx.globalAlpha = 0.82;
      bctx.font = '600 26px "Songti SC", "STSong", serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      ['汴', '河', '虹', '桥', '图'].forEach((ch, idx) => {
        bctx.fillText(ch, 932, 74 + idx * 32);
      });
      bctx.restore();

      drawSealStamp(bctx, 932, 248, '鹈鹕测试', {
        size: 42,
        style: 'baiwen',
        color: PAL.cinnabar,
        seed: 'qingming_seal_main',
      });
      drawSealStamp(bctx, 932, 294, '宣和御览', {
        size: 24,
        style: 'zhuwen',
        color: PAL.cinnabar,
        seed: 'qingming_seal_sub',
      });
    });

    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Distant drifting Song ink swallows in upper silk sky
    drawDistantSwallows(ctx, globalT);

    // 3. Animated Bian River ink-wash water ripples (following the oblique S-curve!)
    ctx.save();
    ctx.lineCap = 'round';
    const rippleRows = [
      { y: 408, xMin: 245, xMax: 455, count: 4, len: 26, alpha: 0.24 },
      { y: 472, xMin: 270, xMax: 525, count: 5, len: 30, alpha: 0.28 },
      { y: 548, xMin: 278, xMax: 605, count: 6, len: 34, alpha: 0.30 },
      { y: 635, xMin: 268, xMax: 675, count: 6, len: 38, alpha: 0.32 },
      { y: 710, xMin: 256, xMax: 720, count: 6, len: 40, alpha: 0.30 },
      { y: 814, xMin: 248, xMax: 745, count: 7, len: 42, alpha: 0.34 },
      { y: 870, xMin: 230, xMax: 770, count: 7, len: 46, alpha: 0.36 },
      { y: 932, xMin: 196, xMax: 805, count: 8, len: 52, alpha: 0.38 },
      { y: 976, xMin: 170, xMax: 838, count: 8, len: 56, alpha: 0.38 },
    ];
    for (let r = 0; r < rippleRows.length; r++) {
      const row = rippleRows[r];
      const span = row.xMax - row.xMin;
      for (let i = 0; i < row.count; i++) {
        const drift = (globalT * 18 + r * 31 + i * (span / row.count)) % span;
        const wx = row.xMin + drift;
        const wy = row.y + Math.sin(globalT * 1.8 + r + i * 2.1) * 2.2;
        const half = row.len * 0.5;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(68, 86, 82, 0.55)' : 'rgba(242, 236, 222, 0.52)';
        ctx.globalAlpha = row.alpha;
        ctx.lineWidth = r > 5 ? 1.35 : 1.05;
        ctx.beginPath();
        ctx.moveTo(wx - half, wy);
        ctx.quadraticCurveTo(wx - half * 0.3, wy - 2.6, wx, wy);
        ctx.quadraticCurveTo(wx + half * 0.3, wy + 2.4, wx + half, wy - 0.8);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 4. Distant upper-river Song cargo barge gliding down the Bian River bend
    drawDistantRiverBoat(ctx, globalT);

    // 5. Fluttering Northern Song tavern & tea cloth banners (茶 / 酒)
    drawFlutteringBanner(ctx, 182, 622, '茶', '#e9dec2', globalT, 0.4, 70);
    drawFlutteringBanner(ctx, 758, 624, '酒', '#dfd0ad', globalT, 1.8, 76);

    // 6. Famous Song wooden cargo barge (收桅过桥漕船) emerging from beneath the Rainbow Bridge!
    drawSongCargoBoat(ctx, globalT, pelicanLocalX);

    // 7. Baked Rainbow Bridge layer (far balustrade, stalls, deck, woven timber arch, abutments)
    const bridgeLayer = bakeLayer('s06_rainbow_bridge_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx) => {
      drawRainbowBridge(bctx);
    });
    ctx.drawImage(bridgeLayer, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 8. Curious Northern Song pack donkey by left approach + 10 Song townsfolk across the Rainbow Bridge!
    drawSongDonkey(ctx, 56, ROAD_Y - 12, globalT, pelicanLocalX);
    for (let i = 0; i < TOWNSFOLK.length; i++) {
      drawSongTownsperson(ctx, TOWNSFOLK[i], globalT, pelicanLocalX);
    }

    // 9. Exact 2-wheel contact kinematics for the Song Gongbi Pelican & Wooden-Wheel Bicycle!
    const halfBase = 54;
    const xRear = clamp(pelicanLocalX - halfBase, 0, PANEL_SIZE);
    const xFront = clamp(pelicanLocalX + halfBase, 0, PANEL_SIZE);
    const yRear = bridgeRoadYAt(xRear);
    const yFront = bridgeRoadYAt(xFront);
    const roadY = (yRear + yFront) * 0.5;
    const tilt = Math.atan2(yFront - yRear, halfBase * 2);

    const pose = computePelicanPose(globalT, {
      scale: 0.94,
      tilt,
    });
    drawQingmingPelican(ctx, pose, pelicanLocalX, roadY, globalT);

    // 10. Delicate low near-side timber curb posts along bridge deck rim
    drawNearBridgeCurb(ctx);

    // 11. Top-left Northern Song handscroll Era Title Card (中文 + 英文 + 年代)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(241, 232, 210, 0.90)',
      border: 'rgba(66, 54, 38, 0.48)',
      accent: PAL.cinnabar,
      titleColor: '#1e1b16',
      subColor: '#4c4437',
      cnFont: '700 31px "Songti SC", "STSong", serif',
      enFont: 'italic 500 17px "Georgia", serif',
      eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
      x: 38,
      y: 36,
    });
  },
};
