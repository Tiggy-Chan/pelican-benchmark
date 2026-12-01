/**
 * Scene 08: 莫卧儿细密画 · Mughal Miniature (c. 1600 CE, Akbar–Jahangir Royal Kitabkhana)
 * Time span: 47.0 – 53.0 s (3 bars @ 120 BPM)
 *
 * Burnished wasli paper folio framed by an ornate 54-unit lapis & emerald Hashiya border
 * with hand-drawn golden floral filigree, zar-afshan gold dust, crimson/gold jadwal rulings,
 * and open cusped Mughal gateway portals seamlessly carrying the red-sandstone palace walkway
 * across ROAD_Y = 790. Inside, a classic multi-perspective Charbagh palace garden unites an
 * elevated white-marble Chhatri pavilion, a left red-sandstone cusped arcade, a tilted
 * bird's-eye octagonal lapis fountain pool with animated water jets, and a foreground woven
 * Mughal floral carpet terrace — populated by 7 richly costumed Mughal courtiers & musicians
 * simultaneously tracking the royal turbaned pelican across 4 distinct architectural perspectives.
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

const META = SCENES_META[7];

// Jewel-rich Akbar/Jahangir mineral gouache palette
const PAL = {
  // Primary brief palette
  lapis: '#1e3f66',
  lapisDeep: '#132a47',
  lapisMid: '#245282',
  lapisBright: '#326da3',
  emerald: '#1f5946',
  emeraldDeep: '#123a2d',
  emeraldMid: '#266c53',
  emeraldBright: '#378764',
  crimson: '#b02e34',
  crimsonDeep: '#7d1b21',
  crimsonBright: '#cf3f44',
  gold: '#e5bc4f',
  goldLight: '#fae18d',
  goldDeep: '#a67b21',
  marble: '#f5efe2',
  marbleShade: '#ddd3be',
  marbleDeep: '#bdb097',
  saffron: '#e38b29',
  saffronLight: '#f5b254',

  // Architectural & botanical supporting pigments
  sandstone: '#9e4437',
  sandstoneLight: '#b95848',
  sandstoneDark: '#6f2921',
  peach: '#f2a7ae',
  peachDeep: '#d46e7d',
  turquoise: '#2d8b8c',
  plum: '#5a2442',
  ivory: '#faf4e6',
  ivoryWarm: '#ebe0c9',
  skinWarm: '#c88c62',
  skinLight: '#d9a47c',
  skinDeep: '#9e6541',
  ink: '#1d140f',
  inkSoft: '#3b291e',
};

const BORDER_W = 54;
const INNER_MIN = 58;
const INNER_MAX = PANEL_SIZE - 58; // 942
const PORTAL_TOP_Y = 522;
const PORTAL_BOT_Y = 816;
const WALKWAY_TOP_Y = 696;
const WALKWAY_BOT_Y = 814;

/**
 * Draw a pointed multi-foil (cusped) Mughal arch path from left springing (x0, springY)
 * up to apex ((x0 + x1)/2, apexY) and down to right springing (x1, springY).
 */
function traceCuspedArch(ctx, x0, x1, springY, apexY, cuspsPerSide = 4, openBottom = true) {
  const cx = (x0 + x1) * 0.5;
  const halfW = (x1 - x0) * 0.5;
  const archH = springY - apexY;

  const sampleSide = (t, side) => {
    // Pointed ogee-profile arch curve
    const x = side < 0 ? cx - halfW * Math.pow(1 - t, 0.86) : cx + halfW * Math.pow(1 - t, 0.86);
    const y = springY - archH * Math.sin(t * Math.PI * 0.5) - archH * 0.08 * Math.sin(t * Math.PI);
    return { x, y };
  };

  if (openBottom) {
    ctx.moveTo(x0, springY);
  } else {
    ctx.lineTo(x0, springY);
  }

  // Left half climbing to apex with delicate cusped scallops
  for (let i = 0; i < cuspsPerSide; i++) {
    const t0 = i / cuspsPerSide;
    const t1 = (i + 1) / cuspsPerSide;
    const tm = (t0 + t1) * 0.5;
    const p0 = sampleSide(t0, -1);
    const p1 = sampleSide(t1, -1);
    const pm = sampleSide(tm, -1);
    const nx = -(p1.y - p0.y);
    const ny = p1.x - p0.x;
    const len = Math.hypot(nx, ny) || 1;
    const bulge = Math.min(halfW * 0.12, 7.5);
    ctx.quadraticCurveTo(pm.x + (nx / len) * bulge, pm.y + (ny / len) * bulge, p1.x, p1.y);
  }

  // Right half descending from apex back to springY
  for (let i = cuspsPerSide - 1; i >= 0; i--) {
    const t1 = (i + 1) / cuspsPerSide;
    const t0 = i / cuspsPerSide;
    const tm = (t0 + t1) * 0.5;
    const p1 = sampleSide(t1, 1);
    const p0 = sampleSide(t0, 1);
    const pm = sampleSide(tm, 1);
    const nx = -(p0.y - p1.y);
    const ny = p0.x - p1.x;
    const len = Math.hypot(nx, ny) || 1;
    const bulge = Math.min(halfW * 0.12, 7.5);
    ctx.quadraticCurveTo(pm.x + (nx / len) * bulge, pm.y + (ny / len) * bulge, p0.x, p0.y);
  }
}

/**
 * Draw a miniature Mughal lotus rosette at (cx, cy).
 */
function drawLotusRosette(ctx, cx, cy, r, petalCol, centerCol, strokeCol = PAL.ink, petals = 8) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = petalCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = Math.max(0.6, r * 0.08);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.55, 0, -r);
    ctx.quadraticCurveTo(-r * 0.42, -r * 0.55, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = centerCol;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a stylized golden Mughal tulip motif for the Hashiya border and flowerbeds.
 */
function drawMughalTulip(ctx, x, y, scale, rot, fillCol, accentCol, strokeCol = PAL.goldLight) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Calyx leaves
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(-8, -1, -10, -7);
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(8, -1, 10, -7);
  ctx.stroke();

  // Center petal
  ctx.fillStyle = fillCol;
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-5, -3, -4, -12, 0, -16);
  ctx.bezierCurveTo(4, -12, 5, -3, 0, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Outer curled petals
  ctx.fillStyle = accentCol;
  ctx.beginPath();
  ctx.moveTo(-1, 2);
  ctx.bezierCurveTo(-9, -1, -9, -11, -5, -13);
  ctx.quadraticCurveTo(-3, -7, -1, 2);
  ctx.moveTo(1, 2);
  ctx.bezierCurveTo(9, -1, 9, -11, 5, -13);
  ctx.quadraticCurveTo(3, -7, 1, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a traditional Persian/Mughal curling cloud ribbon (abri / tchi cloud).
 */
function drawMughalCloud(ctx, cx, cy, scale, flip = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * flip, scale);

  const grad = ctx.createLinearGradient(-45, -18, 45, 14);
  grad.addColorStop(0, 'rgba(250, 240, 212, 0.92)');
  grad.addColorStop(0.55, 'rgba(244, 216, 146, 0.88)');
  grad.addColorStop(1, 'rgba(232, 184, 88, 0.72)');

  ctx.fillStyle = grad;
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.3;

  // Main trefoil cloud head + trailing golden scroll tail
  ctx.beginPath();
  ctx.moveTo(-48, 6);
  ctx.bezierCurveTo(-36, 4, -28, -4, -18, -3);
  ctx.bezierCurveTo(-22, -14, -8, -21, 2, -13);
  ctx.bezierCurveTo(8, -24, 24, -22, 26, -10);
  ctx.bezierCurveTo(38, -12, 46, -2, 36, 6);
  ctx.bezierCurveTo(26, 13, 12, 9, 4, 13);
  ctx.bezierCurveTo(-8, 16, -22, 11, -34, 11);
  ctx.quadraticCurveTo(-44, 11, -48, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner spiral highlight
  ctx.strokeStyle = 'rgba(180, 128, 36, 0.55)';
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(8, -6, 6.5, 0.4, Math.PI * 1.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-46, 7);
  ctx.quadraticCurveTo(-60, 4, -68, -2);
  ctx.moveTo(38, 2);
  ctx.quadraticCurveTo(54, 6, 66, -1);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw dark emerald Mughal cypress tree with needle texture & gold highlights.
 */
function drawCypressTree(ctx, x, baseY, h, w, rng) {
  ctx.save();
  ctx.translate(x, baseY);

  // Trunk
  ctx.fillStyle = '#4e2e1d';
  ctx.fillRect(-w * 0.12, -h * 0.14, w * 0.24, h * 0.16);

  // Tapered flame silhouette
  const grad = ctx.createLinearGradient(-w * 0.5, -h, w * 0.5, 0);
  grad.addColorStop(0, '#0d2e23');
  grad.addColorStop(0.52, PAL.emeraldDeep);
  grad.addColorStop(1, '#1d5642');

  ctx.fillStyle = grad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.bezierCurveTo(w * 0.24, -h * 0.72, w * 0.62, -h * 0.34, w * 0.38, -h * 0.1);
  ctx.quadraticCurveTo(0, -h * 0.03, -w * 0.38, -h * 0.1);
  ctx.bezierCurveTo(-w * 0.62, -h * 0.34, -w * 0.24, -h * 0.72, 0, -h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Miniature layered foliage fronds & fine gold/emerald highlight flecks
  const rows = Math.max(8, Math.floor(h / 10));
  for (let r = 1; r < rows; r++) {
    const t = r / rows;
    const py = -h + t * h * 0.88;
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * w * 0.44;
    const tufts = Math.max(2, Math.floor(span / 4.5));
    for (let k = -tufts; k <= tufts; k++) {
      const fx = (k / Math.max(1, tufts)) * span + rng.range(-1.5, 1.5);
      const fy = py + rng.range(-2, 2);
      ctx.strokeStyle = rng.chance(0.28)
        ? 'rgba(229, 188, 79, 0.52)'
        : rng.chance(0.55)
          ? 'rgba(55, 135, 100, 0.68)'
          : 'rgba(12, 42, 31, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 2.5);
      ctx.lineTo(fx + rng.range(-2.2, 2.2), fy - 3.5);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw flowering Mughal peach / pomegranate orchard tree with dense jewel blossoms.
 */
function drawFloweringTree(ctx, x, baseY, canopyR, blossomType, rng) {
  ctx.save();
  ctx.translate(x, baseY);

  // Gnarled miniature-style trunk & branches
  ctx.strokeStyle = '#4f301e';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-3, -canopyR * 0.7, 2, -canopyR * 1.2);
  ctx.stroke();

  // Layered scalloped foliage canopy clusters
  const lobes = [
    { ox: 0, oy: -canopyR * 1.48, r: canopyR * 0.68 },
    { ox: -canopyR * 0.58, oy: -canopyR * 1.18, r: canopyR * 0.56 },
    { ox: canopyR * 0.58, oy: -canopyR * 1.15, r: canopyR * 0.55 },
    { ox: -canopyR * 0.34, oy: -canopyR * 1.66, r: canopyR * 0.48 },
    { ox: canopyR * 0.36, oy: -canopyR * 1.64, r: canopyR * 0.46 },
  ];

  // Deep emerald shadow base
  for (const lb of lobes) {
    const g = ctx.createRadialGradient(lb.ox - lb.r * 0.2, lb.oy - lb.r * 0.25, lb.r * 0.1, lb.ox, lb.oy, lb.r);
    if (blossomType === 'peach') {
      g.addColorStop(0, '#3a7a59');
      g.addColorStop(0.65, '#1e543d');
      g.addColorStop(1, '#123628');
    } else {
      g.addColorStop(0, '#2e6f50');
      g.addColorStop(0.65, '#184936');
      g.addColorStop(1, '#0f2f22');
    }
    ctx.fillStyle = g;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(lb.ox, lb.oy, lb.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Individual miniature leaves & jewel-like blossoms
  const blossomCount = Math.floor(canopyR * 1.45);
  for (let i = 0; i < blossomCount; i++) {
    const lb = rng.pick(lobes);
    const ang = rng.range(0, Math.PI * 2);
    const rad = Math.sqrt(rng.float()) * lb.r * 0.86;
    const bx = lb.ox + Math.cos(ang) * rad;
    const by = lb.oy + Math.sin(ang) * rad;

    // Tiny emerald leaf pair
    ctx.fillStyle = rng.chance(0.5) ? PAL.emeraldBright : '#4ea177';
    ctx.beginPath();
    ctx.ellipse(bx - 2, by + 1, 3.0, 1.5, ang, 0, Math.PI * 2);
    ctx.fill();

    if (blossomType === 'peach') {
      // Pink 5-petal peach blossoms with gold centers
      const br = rng.range(2.6, 4.4);
      ctx.fillStyle = rng.chance(0.55) ? PAL.peach : '#ffd3d8';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.peachDeep;
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PAL.goldLight;
      ctx.fillRect(bx - 0.6, by - 0.6, 1.2, 1.2);
    } else {
      // Glowing crimson pomegranate blossoms / fruits with gold calyx
      const br = rng.range(2.8, 4.8);
      ctx.fillStyle = rng.chance(0.6) ? PAL.crimsonBright : PAL.saffron;
      ctx.strokeStyle = PAL.crimsonDeep;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.goldLight;
      ctx.beginPath();
      ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draw a fluted bulbous Mughal white-marble dome / Chhatri kiosk with golden kalasha finial.
 */
function drawChhatriDome(ctx, cx, baseY, domeW, domeH, isMain = false) {
  ctx.save();
  ctx.translate(cx, baseY);

  // Decorative crenellated marble parapet band beneath drum
  const drumW = domeW * 0.88;
  ctx.fillStyle = PAL.marbleShade;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.fillRect(-drumW * 0.5, -10, drumW, 10);
  ctx.strokeRect(-drumW * 0.5, -10, drumW, 10);

  // Gold & crimson pietra dura frieze band on drum
  ctx.fillStyle = isMain ? PAL.gold : PAL.crimson;
  ctx.fillRect(-drumW * 0.48, -7, drumW * 0.96, 3.6);

  // Bulbous marble onion dome
  const domeGrad = ctx.createLinearGradient(-domeW * 0.55, -domeH * 0.5, domeW * 0.55, -domeH * 0.35);
  domeGrad.addColorStop(0, '#fdfbf4');
  domeGrad.addColorStop(0.42, PAL.marble);
  domeGrad.addColorStop(0.78, PAL.marbleShade);
  domeGrad.addColorStop(1, '#c3b69c');

  ctx.fillStyle = domeGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-drumW * 0.48, -10);
  ctx.bezierCurveTo(-domeW * 0.68, -domeH * 0.44, -domeW * 0.46, -domeH * 0.84, 0, -domeH - 10);
  ctx.bezierCurveTo(domeW * 0.46, -domeH * 0.84, domeW * 0.68, -domeH * 0.44, drumW * 0.48, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle vertical fluting ribs on main dome
  ctx.strokeStyle = 'rgba(116, 100, 74, 0.32)';
  ctx.lineWidth = 1.0;
  const flutes = isMain ? 6 : 4;
  for (let i = -flutes; i <= flutes; i++) {
    if (i === 0) continue;
    const f = i / (flutes + 1);
    ctx.beginPath();
    ctx.moveTo(drumW * 0.44 * f, -10);
    ctx.bezierCurveTo(domeW * 0.56 * f, -domeH * 0.44, domeW * 0.36 * f, -domeH * 0.82, 0, -domeH - 10);
    ctx.stroke();
  }

  // Inverted lotus-petal crown cap (padmakosa)
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-domeW * 0.14, -domeH - 5);
  ctx.quadraticCurveTo(0, -domeH - 17, domeW * 0.14, -domeH - 5);
  ctx.quadraticCurveTo(0, -domeH - 1, -domeW * 0.14, -domeH - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gleaming golden kalasha finial spire
  const finY = -domeH - 13;
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, finY);
  ctx.lineTo(0, finY - (isMain ? 24 : 16));
  ctx.stroke();

  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.arc(0, finY - 5, isMain ? 4.4 : 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, finY - (isMain ? 13 : 9.5), isMain ? 2.8 : 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw Upper White-Marble Mughal Palace Pavilion (Diwan-i-Khas) & High Balcony backdrop (x = 408..936, y = 78..346).
 */
function drawUpperMarblePavilion(ctx, rng) {
  ctx.save();

  // Garden background trees framing left and right flanks of pavilion
  drawCypressTree(ctx, 412, 344, 152, 34, rng);
  drawFloweringTree(ctx, 452, 344, 42, 'peach', rng);
  drawCypressTree(ctx, 902, 344, 168, 36, rng);
  drawFloweringTree(ctx, 862, 344, 40, 'pomegranate', rng);

  const pavX = 468;
  const pavW = 390;
  const roofY = 178;
  const deckY = 304;

  // Chhatri kiosk open pavilions atop the roof terrace (left & right flankers)
  for (const kx of [520, 806]) {
    // 3 slender marble columns supporting each Chhatri
    ctx.fillStyle = PAL.marble;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    for (const dx of [-24, 0, 24]) {
      ctx.fillRect(kx + dx - 3, roofY - 38, 6, 38);
      ctx.strokeRect(kx + dx - 3, roofY - 38, 6, 38);
    }
    // Tiny cusped arches inside Chhatri
    ctx.fillStyle = PAL.lapisDeep;
    ctx.beginPath();
    ctx.moveTo(kx - 22, roofY - 12);
    traceCuspedArch(ctx, kx - 22, kx, roofY - 18, roofY - 34, 3, false);
    ctx.lineTo(kx, roofY - 12);
    ctx.closePath();
    ctx.globalAlpha = 0.28;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Projecting sandstone chhajja eaves
    ctx.fillStyle = PAL.sandstoneLight;
    ctx.strokeStyle = PAL.ink;
    ctx.beginPath();
    ctx.moveTo(kx - 36, roofY - 36);
    ctx.lineTo(kx + 36, roofY - 36);
    ctx.lineTo(kx + 30, roofY - 43);
    ctx.lineTo(kx - 30, roofY - 43);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawChhatriDome(ctx, kx, roofY - 43, 52, 42, false);
  }

  // Grand Central Fluted White-Marble Dome above pavilion
  drawChhatriDome(ctx, pavX + pavW * 0.5, roofY - 16, 104, 72, true);

  // Ornamental scalloped marble merlons (kangura battlements) along roof edge
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.fillRect(pavX - 8, roofY - 16, pavW + 16, 16);
  ctx.strokeRect(pavX - 8, roofY - 16, pavW + 16, 16);

  for (let mx = pavX - 2; mx <= pavX + pavW - 10; mx += 16) {
    ctx.fillStyle = PAL.marble;
    ctx.beginPath();
    ctx.moveTo(mx, roofY - 16);
    ctx.quadraticCurveTo(mx + 6, roofY - 26, mx + 12, roofY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(mx + 5, roofY - 21, 2, 3);
  }

  // Slanted red-sandstone & gold chhajja eaves overhang
  ctx.fillStyle = PAL.sandstone;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pavX - 16, roofY + 12);
  ctx.lineTo(pavX + pavW + 16, roofY + 12);
  ctx.lineTo(pavX + pavW + 6, roofY);
  ctx.lineTo(pavX - 6, roofY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Golden frieze trim beneath eaves
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(pavX - 10, roofY + 12, pavW + 20, 6);
  ctx.strokeRect(pavX - 10, roofY + 12, pavW + 20, 6);

  // Pavilion interior shaded chamber (deep jewel indigo-crimson royal gallery behind the 3 cusped arches!)
  const chamberGrad = ctx.createLinearGradient(pavX, roofY + 18, pavX, deckY);
  chamberGrad.addColorStop(0, '#1e1c30');
  chamberGrad.addColorStop(0.55, '#2b2438');
  chamberGrad.addColorStop(1, '#3d2830');
  ctx.fillStyle = chamberGrad;
  ctx.fillRect(pavX, roofY + 18, pavW, deckY - (roofY + 18));

  // Decorative recessed miniature wine-niche wall alcoves inside gallery
  for (let i = 0; i < 6; i++) {
    const nx = pavX + 34 + i * 64;
    ctx.fillStyle = 'rgba(229, 188, 79, 0.14)';
    ctx.strokeStyle = 'rgba(229, 188, 79, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(nx - 11, deckY - 12);
    ctx.lineTo(nx - 11, roofY + 62);
    ctx.quadraticCurveTo(nx, roofY + 48, nx + 11, roofY + 62);
    ctx.lineTo(nx + 11, deckY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Three stately white-marble cusped arches with Pietra Dura floral spandrels!
  const bayW = pavW / 3;
  for (let b = 0; b < 3; b++) {
    const bx0 = pavX + b * bayW;
    const bx1 = bx0 + bayW;
    const archTopY = roofY + 26;
    const springY = roofY + 74;

    // White marble spandrel mask above cusped arch
    ctx.fillStyle = PAL.marble;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx0, roofY + 18);
    ctx.lineTo(bx1, roofY + 18);
    ctx.lineTo(bx1, springY);
    traceCuspedArch(ctx, bx0 + 8, bx1 - 8, springY, archTopY, 4, false);
    ctx.lineTo(bx0, springY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pietra dura inlaid crimson tulip + gold vine inside spandrel corners
    drawMughalTulip(ctx, bx0 + 18, roofY + 42, 0.56, 0.42, PAL.crimson, PAL.saffron, PAL.goldDeep);
    drawMughalTulip(ctx, bx1 - 18, roofY + 42, 0.56, -0.42, PAL.crimson, PAL.saffron, PAL.goldDeep);

    // Rolled crimson-and-gold brocade royal canopy curtains (pardah) tucked under arch tops
    ctx.fillStyle = PAL.crimson;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx0 + 16, roofY + 21, bayW - 32, 13, 6);
    ctx.fill();
    ctx.stroke();

    // Gold brocade vertical ties & dangling tassels on rolled curtain
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.6;
    for (const tx of [bx0 + 36, bx0 + bayW * 0.5, bx1 - 36]) {
      ctx.beginPath();
      ctx.moveTo(tx, roofY + 21);
      ctx.lineTo(tx, roofY + 34);
      ctx.stroke();
    }
  }

  // Four slender fluted white-marble columns with lotus bases & capitals
  for (let c = 0; c <= 3; c++) {
    const cx = pavX + c * bayW;
    const colGrad = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
    colGrad.addColorStop(0, '#fdfaf0');
    colGrad.addColorStop(0.55, PAL.marble);
    colGrad.addColorStop(1, PAL.marbleShade);
    ctx.fillStyle = colGrad;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.fillRect(cx - 6.5, roofY + 18, 13, deckY - (roofY + 18));
    ctx.strokeRect(cx - 6.5, roofY + 18, 13, deckY - (roofY + 18));

    // Gold lotus capital collar
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(cx - 9, roofY + 62, 18, 8);
    ctx.strokeRect(cx - 9, roofY + 62, 18, 8);
  }

  // Carved marble terrace floor plinth supporting the high balcony (y = 304..348)
  ctx.fillStyle = PAL.marbleShade;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.fillRect(pavX - 18, deckY + 28, pavW + 36, 16);
  ctx.strokeRect(pavX - 18, deckY + 28, pavW + 36, 16);

  // Subtle carved lotus molding below balcony slab
  ctx.fillStyle = PAL.sandstone;
  ctx.fillRect(pavX - 14, deckY + 40, pavW + 28, 7);
  ctx.strokeRect(pavX - 14, deckY + 40, pavW + 28, 7);

  ctx.restore();
}

/**
 * Draw the pierced white-marble Jali Balcony Balustrade IN FRONT of the 2 balcony nobles
 * so they authentically lean out over the carved parapet!
 */
function drawBalconyJaliBalustrade(ctx) {
  ctx.save();
  const x0 = 452;
  const w = 422;
  const topY = 304;
  const h = 30;

  // Marble parapet frame
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.fillRect(x0, topY, w, h);
  ctx.strokeRect(x0, topY, w, h);

  // Top & bottom molded rails
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(x0, topY, w, 4.5);
  ctx.strokeRect(x0, topY, w, 4.5);
  ctx.fillStyle = PAL.marbleShade;
  ctx.fillRect(x0, topY + h - 4.5, w, 4.5);
  ctx.strokeRect(x0, topY + h - 4.5, w, 4.5);

  // Pierced geometric octagonal Jali stone lattice panels
  const panelCount = 9;
  const pw = (w - 16) / panelCount;
  for (let i = 0; i < panelCount; i++) {
    const px = x0 + 8 + i * pw;
    const py = topY + 6;
    const innerW = pw - 5;
    const innerH = h - 12;

    // Dark recessed aperture showing depth
    ctx.fillStyle = '#5c4b3c';
    ctx.fillRect(px + 2.5, py, innerW, innerH);

    // Carved marble diamond/star jali fretwork
    ctx.strokeStyle = PAL.marble;
    ctx.lineWidth = 1.6;
    const cx = px + 2.5 + innerW * 0.5;
    const cy = py + innerH * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(px + 2.5 + innerW, cy);
    ctx.lineTo(cx, py + innerH);
    ctx.lineTo(px + 2.5, cy);
    ctx.closePath();
    ctx.moveTo(px + 2.5, py);
    ctx.lineTo(px + 2.5 + innerW, py + innerH);
    ctx.moveTo(px + 2.5 + innerW, py);
    ctx.lineTo(px + 2.5, py + innerH);
    ctx.stroke();

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.0;
    ctx.strokeRect(px + 2.5, py, innerW, innerH);
  }

  // Draped embroidered crimson-and-gold royal balcony carpet / bolster cloth over center parapet
  for (const cx of [572, 722]) {
    ctx.fillStyle = PAL.crimson;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(cx - 28, topY - 1, 56, 17, [3, 3, 5, 5]);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 24, topY + 2, 48, 11);
    drawLotusRosette(ctx, cx, topY + 7.5, 4.2, PAL.gold, PAL.lapis, PAL.ink, 6);
  }

  ctx.restore();
}

/**
 * Draw the Left-Side Red Sandstone & Marble Cusped Palace Arcade (x = 58..318, y = 212..524)
 * neatly below the top-left title card, housing the 2 sideways-gazing courtiers/musicians!
 */
function drawLeftCuspedArcade(ctx, rng) {
  ctx.save();

  // Garden trees peeking above the arcade parapet
  drawCypressTree(ctx, 102, 240, 68, 22, rng);
  drawFloweringTree(ctx, 294, 344, 34, 'peach', rng);
  drawCypressTree(ctx, 342, 348, 108, 26, rng);

  const ax0 = INNER_MIN;
  const ax1 = 314;
  const aw = ax1 - ax0;
  const roofY = 248;
  const floorY = 508;

  // Decorative sandstone & white-marble upper parapet with miniature kangura merlons
  ctx.fillStyle = PAL.sandstone;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.fillRect(ax0, roofY - 16, aw, 16);
  ctx.strokeRect(ax0, roofY - 16, aw, 16);

  for (let x = ax0 + 6; x < ax1 - 12; x += 16) {
    ctx.fillStyle = PAL.marble;
    ctx.beginPath();
    ctx.moveTo(x, roofY - 16);
    ctx.quadraticCurveTo(x + 6, roofY - 25, x + 12, roofY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Green & gold striped royal brocade sun-awning (shamiyana) pitched forward
  ctx.fillStyle = PAL.emerald;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(ax0, roofY);
  ctx.lineTo(ax1 + 14, roofY + 12);
  ctx.lineTo(ax1 + 8, roofY + 28);
  ctx.lineTo(ax0, roofY + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold & crimson diagonal canopy stripes
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.0;
  for (let sx = ax0 + 18; sx < ax1; sx += 24) {
    ctx.beginPath();
    ctx.moveTo(sx, roofY + 2);
    ctx.lineTo(sx - 6, roofY + 20);
    ctx.stroke();
  }

  // Shaded recessed interior wall of the arcade (warm ochre-plaster & turquoise ceramic tile dado)
  const wallGrad = ctx.createLinearGradient(ax0, roofY + 18, ax0, floorY);
  wallGrad.addColorStop(0, '#3a2420');
  wallGrad.addColorStop(0.52, '#5c342b');
  wallGrad.addColorStop(1, '#472820');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(ax0, roofY + 18, aw - 6, floorY - (roofY + 18));

  // Decorative recessed arched wall niches with porcelain vases inside arcade
  for (const nx of [118, 198, 266]) {
    ctx.fillStyle = '#2e1a18';
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(nx - 18, floorY - 38);
    ctx.lineTo(nx - 18, roofY + 96);
    ctx.quadraticCurveTo(nx, roofY + 76, nx + 18, roofY + 96);
    ctx.lineTo(nx + 18, floorY - 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Miniature blue-and-white Chinese porcelain vase in niche (prized by Mughal emperors!)
    ctx.fillStyle = PAL.ivory;
    ctx.strokeStyle = PAL.lapis;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(nx, floorY - 52, 7.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(nx - 3, floorY - 68, 6, 8);
    ctx.strokeRect(nx - 3, floorY - 68, 6, 8);
  }

  // Lower turquoise & gold ceramic tile dado along arcade back wall
  ctx.fillStyle = PAL.turquoise;
  ctx.fillRect(ax0, floorY - 36, aw - 6, 36);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.0;
  for (let tx = ax0; tx < ax1 - 10; tx += 16) {
    ctx.strokeRect(tx, floorY - 36, 16, 18);
    ctx.strokeRect(tx, floorY - 18, 16, 18);
  }

  // Two stately cusped red-sandstone & marble arches framing the left arcade
  const bays = [
    { x0: ax0 + 6, x1: 192 },
    { x0: 192, x1: ax1 - 6 },
  ];
  for (const bay of bays) {
    const springY = roofY + 86;
    const apexY = roofY + 34;

    ctx.fillStyle = PAL.sandstoneLight;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bay.x0, roofY + 18);
    ctx.lineTo(bay.x1, roofY + 18);
    ctx.lineTo(bay.x1, springY);
    traceCuspedArch(ctx, bay.x0 + 6, bay.x1 - 6, springY, apexY, 4, false);
    ctx.lineTo(bay.x0, springY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // White marble inlaid lotus medallions in spandrels
    drawLotusRosette(ctx, bay.x0 + 20, roofY + 46, 7.5, PAL.marble, PAL.gold, PAL.ink, 6);
    drawLotusRosette(ctx, bay.x1 - 20, roofY + 46, 7.5, PAL.marble, PAL.gold, PAL.ink, 6);

    // Hanging golden court lantern suspended from arch apex
    const lcx = (bay.x0 + bay.x1) * 0.5;
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(lcx, apexY + 2);
    ctx.lineTo(lcx, apexY + 24);
    ctx.stroke();

    ctx.fillStyle = PAL.goldLight;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(lcx, apexY + 22);
    ctx.lineTo(lcx + 6, apexY + 32);
    ctx.lineTo(lcx + 4, apexY + 42);
    ctx.lineTo(lcx - 4, apexY + 42);
    ctx.lineTo(lcx - 6, apexY + 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Three slender red-sandstone columns with carved marble bases & lotus capitals
  for (const colX of [ax0 + 6, 192, ax1 - 6]) {
    ctx.fillStyle = PAL.sandstone;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.fillRect(colX - 6, roofY + 24, 12, floorY - (roofY + 24));
    ctx.strokeRect(colX - 6, roofY + 24, 12, floorY - (roofY + 24));

    ctx.fillStyle = PAL.marble;
    ctx.fillRect(colX - 8, roofY + 76, 16, 9);
    ctx.strokeRect(colX - 8, roofY + 76, 16, 9);
    ctx.fillRect(colX - 8, floorY - 10, 16, 10);
    ctx.strokeRect(colX - 8, floorY - 10, 16, 10);
  }

  // Raised inlaid white-marble arcade dais / platform (tilted slightly downward in miniature isometric perspective!)
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ax0, floorY - 8);
  ctx.lineTo(ax1 + 8, floorY - 8);
  ctx.lineTo(ax1 + 22, floorY + 22);
  ctx.lineTo(ax0, floorY + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Red-sandstone front riser face of arcade platform
  ctx.fillStyle = PAL.sandstoneDark;
  ctx.fillRect(ax0, floorY + 22, ax1 - ax0 + 22, 12);
  ctx.strokeRect(ax0, floorY + 22, ax1 - ax0 + 22, 12);

  // Small woven saffron-and-crimson musician's rug on left bay of arcade dais
  ctx.fillStyle = PAL.saffron;
  ctx.strokeStyle = PAL.crimsonDeep;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ax0 + 18, floorY - 3);
  ctx.lineTo(182, floorY - 3);
  ctx.lineTo(190, floorY + 17);
  ctx.lineTo(ax0 + 14, floorY + 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the Midground Tilted Bird's-Eye Charbagh Four-Fold Garden, Geometric Flowerbeds,
 * Axial Marble Water Channels, and Centerpiece Octagonal Lapis Marble Fountain Pool!
 * Covers y = 344 .. 698, providing a jewel-dark emerald ground so the ivory pelican pops brilliantly.
 */
function drawCharbaghGarden(ctx, rng) {
  ctx.save();

  const topY = 344;
  const botY = WALKWAY_TOP_Y; // 696
  const poolCX = 612;
  const poolCY = 478;

  // Base deep emerald Charbagh garden ground
  const turfGrad = ctx.createLinearGradient(0, topY, 0, botY);
  turfGrad.addColorStop(0, '#1a4c3a');
  turfGrad.addColorStop(0.45, PAL.emerald);
  turfGrad.addColorStop(1, '#164233');
  ctx.fillStyle = turfGrad;
  ctx.fillRect(INNER_MIN, topY, INNER_MAX - INNER_MIN, botY - topY);

  // Subtle textured hand-stippled grass/turf blades in Mughal miniature style
  for (let i = 0; i < 620; i++) {
    const gx = rng.range(INNER_MIN + 4, INNER_MAX - 4);
    const gy = rng.range(topY + 4, botY - 4);
    ctx.strokeStyle = rng.chance(0.52)
      ? 'rgba(55, 135, 100, 0.42)'
      : rng.chance(0.45)
        ? 'rgba(14, 48, 36, 0.45)'
        : 'rgba(229, 188, 79, 0.22)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 1.5, gy - 4.5);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 1.8, gy - 4.0);
    ctx.stroke();
  }

  // Decorative white-marble & terracotta Charbagh geometric cross-paths radiating from the pool
  const drawTiledPath = (x, y, w, h) => {
    ctx.fillStyle = '#c46c56';
    ctx.strokeStyle = PAL.marble;
    ctx.lineWidth = 2.2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);

    // Tiny white-marble geometric diamond pavers
    ctx.fillStyle = 'rgba(245, 239, 226, 0.55)';
    const step = 18;
    for (let px = x + 9; px < x + w - 5; px += step) {
      for (let py = y + 9; py < y + h - 5; py += step) {
        ctx.beginPath();
        ctx.moveTo(px, py - 4);
        ctx.lineTo(px + 4, py);
        ctx.lineTo(px, py + 4);
        ctx.lineTo(px - 4, py);
        ctx.closePath();
        ctx.fill();
      }
    }
  };

  // Horizontal axial garden avenue passing through poolCY
  drawTiledPath(318, poolCY - 22, INNER_MAX - 318, 44);
  // Vertical axial garden avenue passing through poolCX (top balcony to main walkway!)
  drawTiledPath(poolCX - 28, topY, 56, botY - topY);
  // Perimeter red-sandstone garden walkway border
  drawTiledPath(INNER_MIN, botY - 22, INNER_MAX - INNER_MIN, 22);

  // Lapis-blue marble water channels (nahar) embedded along the four cardinal axes!
  const drawWaterChannel = (x, y, w, h) => {
    ctx.fillStyle = PAL.marble;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);

    const wg = ctx.createLinearGradient(x, y, x + w, y + h);
    wg.addColorStop(0, PAL.lapisMid);
    wg.addColorStop(0.5, PAL.lapisBright);
    wg.addColorStop(1, PAL.lapis);
    ctx.fillStyle = wg;
    ctx.fillRect(x, y, w, h);
  };

  // North, South, East, West axial water channels
  drawWaterChannel(poolCX - 11, topY + 2, 22, poolCY - topY - 48);
  drawWaterChannel(poolCX - 11, poolCY + 52, 22, botY - (poolCY + 52) - 4);
  drawWaterChannel(324, poolCY - 9, poolCX - 108 - 324, 18);
  drawWaterChannel(poolCX + 108, poolCY - 9, INNER_MAX - (poolCX + 108) - 2, 18);

  // Four sunken geometric floral carpet parterres (quadrants of the Charbagh)
  const parterres = [
    { x: 356, y: 362, w: 132, h: 80 },  // NW
    { x: 734, y: 362, w: 158, h: 80 },  // NE
    { x: 332, y: 556, w: 236, h: 108 }, // SW (deep behind pelican left-center!)
    { x: 656, y: 556, w: 256, h: 108 }, // SE (deep behind pelican right-center!)
    { x: 82, y: 556, w: 218, h: 108 },  // Far-left lower garden bed below left arcade!
  ];

  for (const pt of parterres) {
    // Carved white-marble scalloped parterre curb
    ctx.fillStyle = PAL.emeraldDeep;
    ctx.strokeStyle = PAL.marble;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(pt.x, pt.y, pt.w, pt.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(pt.x + 5, pt.y + 5, pt.w - 10, pt.h - 10, 5);
    ctx.stroke();

    // Central geometric ornamental diamond bed inside each parterre
    const cx = pt.x + pt.w * 0.5;
    const cy = pt.y + pt.h * 0.5;
    ctx.fillStyle = 'rgba(28, 88, 66, 0.9)';
    ctx.strokeStyle = 'rgba(229, 188, 79, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, pt.y + 12);
    ctx.lineTo(pt.x + pt.w - 16, cy);
    ctx.lineTo(cx, pt.y + pt.h - 12);
    ctx.lineTo(pt.x + 16, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Hand-painted Mughal jewel flower clusters inside parterre (tulips, marigolds, poppies, narcissus)
    const count = Math.floor((pt.w * pt.h) / 360);
    for (let f = 0; f < count; f++) {
      const fx = rng.range(pt.x + 12, pt.x + pt.w - 12);
      const fy = rng.range(pt.y + 12, pt.y + pt.h - 12);
      const kind = f % 4;
      // Tiny green stem & leaf
      ctx.strokeStyle = PAL.emeraldBright;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 4);
      ctx.lineTo(fx, fy - 2);
      ctx.stroke();

      if (kind === 0) {
        // Crimson Mughal poppy
        ctx.fillStyle = PAL.crimsonBright;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.ink;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 1.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 1) {
        // Saffron-gold marigold
        ctx.fillStyle = PAL.saffronLight;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.crimson;
        ctx.fillRect(fx - 0.8, fy - 3.8, 1.6, 1.6);
      } else if (kind === 2) {
        // Ivory white jasmine / narcissus
        ctx.fillStyle = PAL.ivory;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.gold;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Pink miniature garden rose
        ctx.fillStyle = PAL.peach;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 3.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PAL.peachDeep;
        ctx.beginPath();
        ctx.arc(fx, fy - 3, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Far-right raised marble garden kiosk edge / terrace for Attendant #7 (x = 835..942, y = 485..545)
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(836, 514);
  ctx.lineTo(INNER_MAX, 502);
  ctx.lineTo(INNER_MAX, 542);
  ctx.lineTo(848, 542);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Miniature cypress & marble urn accent on right terrace
  drawCypressTree(ctx, 922, 514, 96, 22, rng);

  // CENTERPIECE: Tilted Bird's-Eye Octagonal Lapis-Blue Marble Fountain Pool (cx = 612, cy = 478)
  const drawOctagonPath = (cx, cy, rx, ry) => {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const px = cx + Math.cos(a) * rx;
      const py = cy + Math.sin(a) * ry;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Outer carved red-sandstone octagonal plinth
  ctx.fillStyle = PAL.sandstone;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  drawOctagonPath(poolCX, poolCY + 4, 122, 74);
  ctx.fill();
  ctx.stroke();

  // Carved white-marble octagonal basin rim with pietra dura lotus inlay
  const rimGrad = ctx.createLinearGradient(poolCX - 115, poolCY - 68, poolCX + 115, poolCY + 68);
  rimGrad.addColorStop(0, '#fdfbf4');
  rimGrad.addColorStop(0.5, PAL.marble);
  rimGrad.addColorStop(1, PAL.marbleShade);
  ctx.fillStyle = rimGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.7;
  drawOctagonPath(poolCX, poolCY, 114, 68);
  ctx.fill();
  ctx.stroke();

  // Gold & crimson pietra dura dots at the 8 marble rim corners
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dx = poolCX + Math.cos(a) * 104;
    const dy = poolCY + Math.sin(a) * 61;
    drawLotusRosette(ctx, dx, dy, 4.5, PAL.crimson, PAL.gold, PAL.ink, 6);
  }

  // Deep luminous lapis-lazuli water basin interior
  const waterGrad = ctx.createRadialGradient(poolCX, poolCY - 8, 12, poolCX, poolCY, 100);
  waterGrad.addColorStop(0, '#3678b2');
  waterGrad.addColorStop(0.55, PAL.lapisMid);
  waterGrad.addColorStop(1, PAL.lapisDeep);
  ctx.fillStyle = waterGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  drawOctagonPath(poolCX, poolCY, 96, 55);
  ctx.fill();
  ctx.stroke();

  // Inner geometric lapis tile tessellation faintly visible beneath clear pool water
  ctx.save();
  drawOctagonPath(poolCX, poolCY, 94, 53);
  ctx.clip();
  ctx.strokeStyle = 'rgba(229, 188, 79, 0.16)';
  ctx.lineWidth = 0.9;
  for (let gx = poolCX - 100; gx <= poolCX + 100; gx += 18) {
    ctx.beginPath();
    ctx.moveTo(gx, poolCY - 60);
    ctx.lineTo(gx, poolCY + 60);
    ctx.stroke();
  }
  for (let gy = poolCY - 60; gy <= poolCY + 60; gy += 14) {
    ctx.beginPath();
    ctx.moveTo(poolCX - 105, gy);
    ctx.lineTo(poolCX + 105, gy);
    ctx.stroke();
  }

  // Floating pink lotus blossoms & emerald lily pads on the lapis water
  const lotuses = [
    [poolCX - 54, poolCY - 12],
    [poolCX + 56, poolCY - 14],
    [poolCX - 42, poolCY + 24],
    [poolCX + 46, poolCY + 22],
  ];
  for (const [lx, ly] of lotuses) {
    ctx.fillStyle = PAL.emeraldMid;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(lx + 4, ly + 3, 9, 5.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawLotusRosette(ctx, lx, ly, 5.5, PAL.peach, PAL.goldLight, PAL.ink, 7);
  }
  ctx.restore();

  // Central carved white-marble lotus fountain pedestal
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(poolCX, poolCY + 2, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawLotusRosette(ctx, poolCX, poolCY, 15, PAL.marble, PAL.gold, PAL.ink, 8);

  // Brass & marble upright fountain nozzle
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(poolCX - 5, poolCY);
  ctx.lineTo(poolCX - 3, poolCY - 22);
  ctx.lineTo(poolCX + 3, poolCY - 22);
  ctx.lineTo(poolCX + 5, poolCY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the Main Royal Palace Walkway (Inlaid Red Sandstone & White Marble) spanning x = 0..1000
 * seamlessly aligned with ROAD_Y = 790!
 */
function drawPalaceWalkway(ctx, w, rng) {
  ctx.save();

  // Upper carved white-marble garden curb separating Charbagh garden from promenade (y = 694..706)
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(0, WALKWAY_TOP_Y - 2, w, 12);
  ctx.strokeRect(-2, WALKWAY_TOP_Y - 2, w + 4, 12);

  // Pietra dura emerald-and-gold chain inlay along top marble curb
  for (let x = 22; x < w; x += 44) {
    ctx.fillStyle = x % 88 === 22 ? PAL.emerald : PAL.crimson;
    ctx.beginPath();
    ctx.moveTo(x, WALKWAY_TOP_Y + 1);
    ctx.lineTo(x + 9, WALKWAY_TOP_Y + 4);
    ctx.lineTo(x, WALKWAY_TOP_Y + 7);
    ctx.lineTo(x - 9, WALKWAY_TOP_Y + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Broad royal red-sandstone promenade surface (y = 706..806)
  const pathGrad = ctx.createLinearGradient(0, WALKWAY_TOP_Y + 10, 0, WALKWAY_BOT_Y - 8);
  pathGrad.addColorStop(0, '#993d32');
  pathGrad.addColorStop(0.28, '#ae4a3c');
  pathGrad.addColorStop(0.75, '#a14235');
  pathGrad.addColorStop(1, '#7d2f25');
  ctx.fillStyle = pathGrad;
  ctx.fillRect(0, WALKWAY_TOP_Y + 10, w, WALKWAY_BOT_Y - WALKWAY_TOP_Y - 18);

  // Subtle mineral gouache sandstone grain & warm highlights
  for (let i = 0; i < 420; i++) {
    const sx = rng.range(0, w);
    const sy = rng.range(WALKWAY_TOP_Y + 12, WALKWAY_BOT_Y - 10);
    ctx.fillStyle = rng.chance(0.5)
      ? 'rgba(245, 224, 186, 0.14)'
      : 'rgba(54, 18, 14, 0.16)';
    ctx.fillRect(sx, sy, rng.range(1.2, 3.6), rng.range(0.8, 1.8));
  }

  // White-marble inlaid Mughal geometric star & hexagonal flagstones running continuously from x=0 to x=1000
  const tileStep = 62.5; // divides 1000 cleanly (16 repeats -> seamless across panels!)
  ctx.strokeStyle = 'rgba(245, 239, 226, 0.48)';
  ctx.lineWidth = 1.4;

  // Horizontal marble guide bands flanking the bicycle lane (leaving ROAD_Y = 790 crisp & clear!)
  ctx.beginPath();
  ctx.moveTo(0, WALKWAY_TOP_Y + 20);
  ctx.lineTo(w, WALKWAY_TOP_Y + 20);
  ctx.moveTo(0, ROAD_Y - 12);
  ctx.lineTo(w, ROAD_Y - 12);
  ctx.moveTo(0, ROAD_Y + 6);
  ctx.lineTo(w, ROAD_Y + 6);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const cx = (i + 0.5) * tileStep;
    const cy = 746;

    // Inlaid white-marble octagonal / 8-point Mughal star medallion
    ctx.strokeStyle = 'rgba(245, 239, 226, 0.52)';
    ctx.fillStyle = 'rgba(245, 239, 226, 0.12)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k % 2 === 0 ? 18 : 11;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r * 0.62;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small gold-inlaid center diamond
    ctx.fillStyle = 'rgba(229, 188, 79, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.5);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath();
    ctx.fill();

    // Subtle ashlar stone slab seams
    ctx.strokeStyle = 'rgba(64, 22, 18, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(i * tileStep, WALKWAY_TOP_Y + 20);
    ctx.lineTo(i * tileStep, ROAD_Y - 12);
    ctx.stroke();
  }

  // Crisp subtle ivory wheel-track highlight right along ROAD_Y = 790
  ctx.fillStyle = 'rgba(245, 235, 210, 0.22)';
  ctx.fillRect(0, ROAD_Y - 4, w, 6);
  ctx.strokeStyle = 'rgba(54, 22, 16, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, ROAD_Y + 2);
  ctx.lineTo(w, ROAD_Y + 2);
  ctx.stroke();

  // Lower carved white-marble & sandstone terrace edge (y = 804..816)
  ctx.fillStyle = PAL.marble;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.fillRect(0, WALKWAY_BOT_Y - 10, w, 10);
  ctx.strokeRect(-2, WALKWAY_BOT_Y - 10, w + 4, 10);

  // Subtle drop shadow cast onto lower foreground terrace
  ctx.fillStyle = 'rgba(22, 12, 10, 0.34)';
  ctx.fillRect(0, WALKWAY_BOT_Y, w, 8);

  // Low decorative sandstone/marble dwarf finials along the garden edge of the walkway
  for (const fx of [140, 326, 488, 736, 868]) {
    ctx.fillStyle = PAL.marble;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.fillRect(fx - 5, WALKWAY_TOP_Y - 12, 10, 12);
    ctx.strokeRect(fx - 5, WALKWAY_TOP_Y - 12, 10, 12);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.arc(fx, WALKWAY_TOP_Y - 15, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw the Lower Foreground Terrace (y = 814..942) featuring inlaid marble flooring,
 * court still-life refreshment table on the left, and an opulent woven Mughal floral
 * carpet on the lower-right for the 2 seated upward-gazing nobles!
 */
function drawLowerCarpetTerrace(ctx) {
  ctx.save();

  const topY = WALKWAY_BOT_Y; // 814
  const botY = INNER_MAX; // 942
  const terraceH = botY - topY;

  // Marble & emerald checkerboard inlaid terrace floor
  ctx.fillStyle = PAL.marbleShade;
  ctx.fillRect(INNER_MIN, topY, INNER_MAX - INNER_MIN, terraceH);

  // Isometric herringbone / star-cross terrace stone tiles
  const stepX = 36;
  const stepY = 24;
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 26; col++) {
      const tx = INNER_MIN + col * stepX;
      const ty = topY + row * stepY;
      ctx.fillStyle = (row + col) % 2 === 0 ? '#ede4d1' : '#d8cbb2';
      ctx.fillRect(tx, ty, stepX, stepY);
      ctx.strokeStyle = 'rgba(92, 74, 52, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(tx, ty, stepX, stepY);

      if ((row + col) % 2 === 0) {
        ctx.fillStyle = 'rgba(31, 89, 70, 0.28)';
        ctx.beginPath();
        ctx.moveTo(tx + stepX * 0.5, ty + 5);
        ctx.lineTo(tx + stepX * 0.5 + 6, ty + stepY * 0.5);
        ctx.lineTo(tx + stepX * 0.5, ty + stepY - 5);
        ctx.lineTo(tx + stepX * 0.5 - 6, ty + stepY * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // LEFT FOREGROUND COURT STILL-LIFE (x = 95..450, y = 830..932):
  // Small emerald-and-gold garden prayer/seating mat + inlaid octagonal stool with golden surahi ewer & pomegranates!
  ctx.fillStyle = PAL.emerald;
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(102, 834, 246, 94, 4);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.0;
  ctx.strokeRect(111, 843, 228, 76);

  // Woven floral medallions on left emerald runner
  for (const mx of [154, 225, 296]) {
    drawLotusRosette(ctx, mx, 881, 18, PAL.crimson, PAL.gold, PAL.ink, 8);
    drawLotusRosette(ctx, mx, 881, 8, PAL.lapis, PAL.goldLight, PAL.ink, 6);
  }

  // Low inlaid wooden octagonal court stool (chowki) + golden long-necked wine ewer (surahi) & fruit dish
  const stX = 414;
  const stY = 890;
  ctx.fillStyle = '#572d1c';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(stX, stY + 24, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(stX - 28, stY - 2, 56, 24);
  ctx.strokeRect(stX - 28, stY - 2, 56, 24);
  // Decorative miniature arch cut-out in stool leg
  ctx.fillStyle = '#d8cbb2';
  ctx.beginPath();
  ctx.moveTo(stX - 16, stY + 22);
  ctx.quadraticCurveTo(stX, stY + 4, stX + 16, stY + 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stool top inlaid with ivory & gold
  ctx.fillStyle = '#7c3f26';
  ctx.beginPath();
  ctx.ellipse(stX, stY - 2, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(stX, stY - 2, 28, 8, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Golden Mughal long-necked surahi flask
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(stX - 10, stY - 12, 9.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(stX - 13, stY - 21);
  ctx.lineTo(stX - 11.5, stY - 38);
  ctx.lineTo(stX - 8.5, stY - 38);
  ctx.lineTo(stX - 7, stY - 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spout & finial
  ctx.fillStyle = PAL.goldLight;
  ctx.beginPath();
  ctx.arc(stX - 10, stY - 40, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Blue-and-white ceramic bowl of ruby pomegranates beside flask
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.lapis;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(stX + 12, stY - 8, 12, 0, Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  for (const [px, py] of [
    [stX + 7, stY - 11],
    [stX + 16, stY - 11],
    [stX + 12, stY - 15],
  ]) {
    ctx.fillStyle = PAL.crimsonBright;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(px, py, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // LOWER-RIGHT OPULENT WOVEN MUGHAL FLORAL CARPET (x = 506..924, y = 824..936)
  const cx0 = 512;
  const cy0 = 824;
  const cw = 408;
  const ch = 112;

  // Delicate ivory silk carpet tassels along left & right edges
  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 1.4;
  for (let fy = cy0 + 4; fy <= cy0 + ch - 4; fy += 5.5) {
    ctx.beginPath();
    ctx.moveTo(cx0 - 9, fy);
    ctx.lineTo(cx0, fy);
    ctx.moveTo(cx0 + cw, fy);
    ctx.lineTo(cx0 + cw + 9, fy);
    ctx.stroke();
  }

  // Carpet outer navy/lapis border guard
  ctx.fillStyle = PAL.lapisDeep;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.fillRect(cx0, cy0, cw, ch);
  ctx.strokeRect(cx0, cy0, cw, ch);

  // Golden palmette border band
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(cx0 + 5, cy0 + 5, cw - 10, ch - 10);

  // Tiny alternating crimson & emerald floral motifs around the carpet border
  for (let bx = cx0 + 18; bx < cx0 + cw - 12; bx += 22) {
    drawLotusRosette(ctx, bx, cy0 + 11, 4.2, PAL.gold, PAL.crimson, PAL.ink, 6);
    drawLotusRosette(ctx, bx, cy0 + ch - 11, 4.2, PAL.gold, PAL.crimson, PAL.ink, 6);
  }
  for (let by = cy0 + 24; by < cy0 + ch - 16; by += 20) {
    drawLotusRosette(ctx, cx0 + 11, by, 4.0, PAL.gold, PAL.emerald, PAL.ink, 6);
    drawLotusRosette(ctx, cx0 + cw - 11, by, 4.0, PAL.gold, PAL.emerald, PAL.ink, 6);
  }

  // Deep ruby-crimson woven carpet field
  const fldX = cx0 + 18;
  const fldY = cy0 + 18;
  const fldW = cw - 36;
  const fldH = ch - 36;
  const carpetGrad = ctx.createRadialGradient(
    fldX + fldW * 0.5,
    fldY + fldH * 0.5,
    18,
    fldX + fldW * 0.5,
    fldY + fldH * 0.5,
    fldW * 0.55
  );
  carpetGrad.addColorStop(0, PAL.crimsonBright);
  carpetGrad.addColorStop(0.55, PAL.crimson);
  carpetGrad.addColorStop(1, PAL.crimsonDeep);
  ctx.fillStyle = carpetGrad;
  ctx.fillRect(fldX, fldY, fldW, fldH);
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(fldX, fldY, fldW, fldH);

  // Intricate golden arabesque trellis & central lapis/emerald shamsa carpet medallion
  ctx.strokeStyle = 'rgba(250, 225, 141, 0.38)';
  ctx.lineWidth = 1.1;
  for (let kx = fldX + 24; kx < fldX + fldW - 12; kx += 46) {
    ctx.beginPath();
    ctx.moveTo(kx, fldY);
    ctx.lineTo(kx + 23, fldY + fldH * 0.5);
    ctx.lineTo(kx, fldY + fldH);
    ctx.lineTo(kx - 23, fldY + fldH * 0.5);
    ctx.closePath();
    ctx.stroke();
  }

  // Central woven medallion + flanking rosettes
  drawLotusRosette(ctx, fldX + fldW * 0.5, fldY + fldH * 0.5, 25, PAL.lapis, PAL.gold, PAL.goldLight, 12);
  drawLotusRosette(ctx, fldX + fldW * 0.5, fldY + fldH * 0.5, 12, PAL.emerald, PAL.goldLight, PAL.ink, 8);
  drawLotusRosette(ctx, fldX + 62, fldY + fldH * 0.5, 15, PAL.emerald, PAL.gold, PAL.goldLight, 8);
  drawLotusRosette(ctx, fldX + fldW - 62, fldY + fldH * 0.5, 15, PAL.emerald, PAL.gold, PAL.goldLight, 8);

  // Plush saffron-and-gold cylindrical court bolster cushions (masnad) on carpet behind the 2 nobles
  for (const bx of [618, 862]) {
    ctx.fillStyle = PAL.saffron;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx - 16, 892, 32, 16, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx - 6, 892);
    ctx.lineTo(bx - 6, 908);
    ctx.moveTo(bx + 6, 892);
    ctx.lineTo(bx + 6, 908);
    ctx.stroke();
  }

  // Tiny brass tray with golden fruit cup sitting between the two foreground carpet nobles
  const trayX = 738;
  const trayY = 918;
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(trayX, trayY, 24, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.crimsonBright;
  ctx.beginPath();
  ctx.arc(trayX - 7, trayY - 3, 4.2, 0, Math.PI * 2);
  ctx.arc(trayX + 2, trayY - 4, 4.0, 0, Math.PI * 2);
  ctx.arc(trayX + 9, trayY - 2, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw the Signature 54-Unit Ornate Gold Floral Mughal Hashiya Border around all 4 edges,
 * complete with emerald-and-lapis floral cartouches, spiraling golden vines, Mughal tulips,
 * lotus rosettes, zar-afshan gold dust, layered crimson/gold jadwal rulings, AND clean cusped
 * gateway portal openings at left (x = 0) and right (x = 1000) around ROAD_Y = 790!
 */
function drawHashiyaBorder(ctx, w, h, rng) {
  ctx.save();

  // Helper to clip out the inner painting AND the left/right arched road gateway portals
  const buildBorderPath = () => {
    ctx.beginPath();
    // Outer rectangle (clockwise)
    ctx.rect(0, 0, w, h);
    // Inner miniature rectangle (counter-clockwise cutout)
    ctx.moveTo(INNER_MIN, INNER_MIN);
    ctx.lineTo(INNER_MIN, INNER_MAX);
    ctx.lineTo(INNER_MAX, INNER_MAX);
    ctx.lineTo(INNER_MAX, INNER_MIN);
    ctx.closePath();

    // Left road gateway portal cutout (x = 0..INNER_MIN, y = PORTAL_TOP_Y..PORTAL_BOT_Y)
    ctx.moveTo(0, PORTAL_TOP_Y);
    ctx.lineTo(0, PORTAL_BOT_Y);
    ctx.lineTo(INNER_MIN, PORTAL_BOT_Y);
    ctx.lineTo(INNER_MIN, PORTAL_TOP_Y);
    ctx.closePath();

    // Right road gateway portal cutout (x = INNER_MAX..w, y = PORTAL_TOP_Y..PORTAL_BOT_Y)
    ctx.moveTo(INNER_MAX, PORTAL_TOP_Y);
    ctx.lineTo(INNER_MAX, PORTAL_BOT_Y);
    ctx.lineTo(w, PORTAL_BOT_Y);
    ctx.lineTo(w, PORTAL_TOP_Y);
    ctx.closePath();
  };

  ctx.save();
  buildBorderPath();
  ctx.clip('evenodd');

  // Deep lapis-lazuli primary Hashiya ground
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#132c4c');
  bgGrad.addColorStop(0.5, PAL.lapis);
  bgGrad.addColorStop(1, '#102642');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle emerald secondary corner bands for royal lapis-emerald richness
  ctx.fillStyle = 'rgba(26, 86, 66, 0.34)';
  ctx.fillRect(0, 0, w, BORDER_W);
  ctx.fillRect(0, h - BORDER_W, w, BORDER_W);

  // Zar-afshan burnished gold-dust sprinkling throughout the illuminated margin
  for (let i = 0; i < 480; i++) {
    const gx = rng.range(0, w);
    const gy = rng.range(0, h);
    const inMargin = gx < BORDER_W || gx > w - BORDER_W || gy < BORDER_W || gy > h - BORDER_W;
    if (!inMargin) continue;
    ctx.fillStyle = rng.chance(0.5)
      ? `rgba(250, 225, 141, ${rng.range(0.14, 0.42).toFixed(2)})`
      : `rgba(229, 188, 79, ${rng.range(0.12, 0.34).toFixed(2)})`;
    const sz = rng.range(0.8, 2.0);
    ctx.fillRect(gx, gy, sz, sz);
  }

  // Helper to paint an elongated scalloped emerald-and-gold floral cartouche along a horizontal or vertical span
  const drawMarginCartouche = (cx, cy, len, thick, vertical = false) => {
    ctx.save();
    ctx.translate(cx, cy);
    if (vertical) ctx.rotate(Math.PI * 0.5);

    const hw = len * 0.5;
    const hh = thick * 0.5;

    // Emerald scalloped cartouche body
    ctx.fillStyle = PAL.emeraldDeep;
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hw, 0);
    ctx.quadraticCurveTo(-hw + 8, -hh, -hw + 18, -hh);
    ctx.lineTo(hw - 18, -hh);
    ctx.quadraticCurveTo(hw - 8, -hh, hw, 0);
    ctx.quadraticCurveTo(hw - 8, hh, hw - 18, hh);
    ctx.lineTo(-hw + 18, hh);
    ctx.quadraticCurveTo(-hw + 8, hh, -hw, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden spiraling arabesque vine inside cartouche
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let x = -hw + 14; x <= hw - 14; x += 2) {
      const y = Math.sin(((x + hw) / len) * Math.PI * 4) * (hh * 0.45);
      if (x === -hw + 14) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Central golden lotus + flanking Mughal tulips
    drawLotusRosette(ctx, 0, 0, hh * 0.62, PAL.gold, PAL.crimson, PAL.goldLight, 8);
    if (len >= 120) {
      drawMughalTulip(ctx, -hw * 0.48, 3, 0.72, -0.35, PAL.gold, PAL.saffron, PAL.goldLight);
      drawMughalTulip(ctx, hw * 0.48, 3, 0.72, 0.35, PAL.gold, PAL.saffron, PAL.goldLight);
    }

    ctx.restore();
  };

  // Continuous golden vine scroll running through top & bottom margins
  const drawHorizontalMargin = (midY) => {
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    for (let x = BORDER_W; x <= w - BORDER_W; x += 4) {
      const y = midY + Math.sin(x * 0.048) * 11;
      if (x === BORDER_W) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Alternating emerald floral cartouches and golden lotus/tulip clusters
    const centers = [165, 385, 615, 835];
    for (const cx of centers) {
      drawMarginCartouche(cx, midY, 152, 30, false);
    }
    for (const rx of [275, 500, 725]) {
      drawLotusRosette(ctx, rx, midY, 12.5, PAL.gold, PAL.crimson, PAL.goldLight, 8);
      drawMughalTulip(ctx, rx - 24, midY + 4, 0.68, -0.5, PAL.gold, PAL.crimson, PAL.goldLight);
      drawMughalTulip(ctx, rx + 24, midY + 4, 0.68, 0.5, PAL.gold, PAL.crimson, PAL.goldLight);
    }
  };

  drawHorizontalMargin(BORDER_W * 0.5);
  drawHorizontalMargin(h - BORDER_W * 0.5);

  // Left & Right vertical margins (above PORTAL_TOP_Y and below PORTAL_BOT_Y)
  const drawVerticalMargin = (midX) => {
    // Upper segment (y = BORDER_W .. PORTAL_TOP_Y - 12)
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    for (let y = BORDER_W; y <= PORTAL_TOP_Y - 10; y += 4) {
      const x = midX + Math.sin(y * 0.048) * 11;
      if (y === BORDER_W) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    drawMarginCartouche(midX, 158, 132, 30, true);
    drawLotusRosette(ctx, midX, 268, 12.5, PAL.gold, PAL.crimson, PAL.goldLight, 8);
    drawMughalTulip(ctx, midX, 298, 0.72, Math.PI, PAL.gold, PAL.saffron, PAL.goldLight);
    drawMarginCartouche(midX, 396, 138, 30, true);

    // Lower segment beneath walkway portal (y = PORTAL_BOT_Y + 8 .. h - BORDER_W)
    drawMarginCartouche(midX, 882, 92, 30, true);
  };

  drawVerticalMargin(BORDER_W * 0.5);
  drawVerticalMargin(w - BORDER_W * 0.5);

  // Four Illuminated Golden Corner Shamsa Rosette Squares
  const corners = [
    [BORDER_W * 0.5, BORDER_W * 0.5],
    [w - BORDER_W * 0.5, BORDER_W * 0.5],
    [BORDER_W * 0.5, h - BORDER_W * 0.5],
    [w - BORDER_W * 0.5, h - BORDER_W * 0.5],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = PAL.crimsonDeep;
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2.0;
    ctx.fillRect(cx - 21, cy - 21, 42, 42);
    ctx.strokeRect(cx - 21, cy - 21, 42, 42);

    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 17, cy - 17, 34, 34);
    drawLotusRosette(ctx, cx, cy, 14.5, PAL.gold, PAL.lapis, PAL.goldLight, 8);
    drawLotusRosette(ctx, cx, cy, 6.2, PAL.goldLight, PAL.crimson, PAL.ink, 6);
  }

  ctx.restore(); // End even-odd Hashiya clip

  // Outer golden border hairline around full 1000x1000 sheet
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(1.2, 1.2, w - 2.4, h - 2.4);

  // AUTHENTIC LAYERED CRIMSON / GOLD / LAPIS / INK JADWAL RULING LINES along inner miniature boundary
  // Broken cleanly along the left & right arched road portals [PORTAL_TOP_Y .. PORTAL_BOT_Y]!
  const drawJadwalSegments = (inset, color, width) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    const min = inset;
    const max = w - inset;
    ctx.beginPath();
    // Top rule
    ctx.moveTo(min, min);
    ctx.lineTo(max, min);
    // Bottom rule
    ctx.moveTo(min, max);
    ctx.lineTo(max, max);
    // Left upper & lower rules (stopping at portal!)
    ctx.moveTo(min, min);
    ctx.lineTo(min, PORTAL_TOP_Y);
    ctx.moveTo(min, PORTAL_BOT_Y);
    ctx.lineTo(min, max);
    // Right upper & lower rules (stopping at portal!)
    ctx.moveTo(max, min);
    ctx.lineTo(max, PORTAL_TOP_Y);
    ctx.moveTo(max, PORTAL_BOT_Y);
    ctx.lineTo(max, max);
    ctx.stroke();
  };

  drawJadwalSegments(48.5, PAL.gold, 1.8);
  drawJadwalSegments(51.8, PAL.crimson, 3.2);
  drawJadwalSegments(54.8, PAL.goldLight, 2.0);
  drawJadwalSegments(57.2, PAL.lapisDeep, 1.8);
  drawJadwalSegments(58.8, PAL.ink, 1.1);

  // ORNATE CUSPED PALACE GATEWAY PORTALS framing the Left (x = 0..58) and Right (x = 942..1000) road openings!
  const drawGatewayPortal = (x0, x1) => {
    const pw = x1 - x0;
    const headerTop = PORTAL_TOP_Y - 38;

    // Carved marble & golden lintel crest capping the portal opening above PORTAL_TOP_Y
    ctx.fillStyle = PAL.marble;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.fillRect(x0, headerTop, pw, 38);
    ctx.strokeRect(x0, headerTop, pw, 38);

    // Emerald & gold cusped spandrel inlaid right into the gateway header
    ctx.fillStyle = PAL.emerald;
    ctx.beginPath();
    ctx.moveTo(x0 + 3, headerTop + 4);
    ctx.lineTo(x1 - 3, headerTop + 4);
    ctx.lineTo(x1 - 3, PORTAL_TOP_Y);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, headerTop + 8, x0 + 3, PORTAL_TOP_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Small golden finial lotus atop gateway header
    drawLotusRosette(ctx, (x0 + x1) * 0.5, headerTop + 14, 7.5, PAL.gold, PAL.crimson, PAL.ink, 6);

    // Crisp gilded horizontal threshold cornice right at PORTAL_TOP_Y and PORTAL_BOT_Y
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.fillRect(x0, PORTAL_TOP_Y - 4, pw, 5);
    ctx.strokeRect(x0, PORTAL_TOP_Y - 4, pw, 5);
    ctx.fillRect(x0, PORTAL_BOT_Y - 1, pw, 5);
    ctx.strokeRect(x0, PORTAL_BOT_Y - 1, pw, 5);

    // Subtle shadowed inner portal jamb lining on the courtyard side (keeps pathway 100% open!)
    const jambX = x0 === 0 ? x1 - 4 : x0;
    ctx.fillStyle = 'rgba(110, 44, 34, 0.35)';
    ctx.fillRect(jambX, PORTAL_TOP_Y + 1, 4, PORTAL_BOT_Y - PORTAL_TOP_Y - 2);
  };

  drawGatewayPortal(0, INNER_MIN);
  drawGatewayPortal(INNER_MAX, w);

  ctx.restore();
}

/**
 * Draw a finely detailed Mughal miniature courtier head with turban (pagri), jeweled sarpech feather,
 * refined Akbar-era portrait profile/3-quarter face, moustache/beard, and directional eye tracking!
 */
function drawMughalCourtierHead(ctx, hx, hy, opts) {
  const {
    facing = 1, // +1 right, -1 left
    headTilt = 0, // radians
    eyeDx = 1,
    eyeDy = 0,
    turbanMain = PAL.crimson,
    turbanBand = PAL.gold,
    featherColor = PAL.ivory,
    skin = PAL.skinWarm,
    hasBeard = true,
    scale = 1,
    bob = 0,
  } = opts;

  ctx.save();
  ctx.translate(hx, hy + bob);
  ctx.rotate(headTilt);
  ctx.scale(facing * scale, scale);

  // Neck
  ctx.fillStyle = skin;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.fillRect(-4.5, 4, 9, 10);
  ctx.strokeRect(-4.5, 4, 9, 10);

  // Mughal portrait face (refined aquiline profile)
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-8, -7);
  ctx.quadraticCurveTo(4, -10, 9.5, -3);
  ctx.lineTo(12.2, 0.5); // subtle noble aquiline nose bridge
  ctx.lineTo(9.8, 2.8);
  ctx.quadraticCurveTo(9.5, 9.5, 2.5, 10.5);
  ctx.quadraticCurveTo(-7.5, 10.5, -8.5, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Classic Mughal neatly trimmed dark beard & fine moustache
  ctx.fillStyle = PAL.ink;
  if (hasBeard) {
    ctx.beginPath();
    ctx.moveTo(-5.5, 4);
    ctx.quadraticCurveTo(-1, 12.2, 7.5, 9.2);
    ctx.quadraticCurveTo(9.8, 7.2, 8.8, 5.2);
    ctx.quadraticCurveTo(3.5, 8.2, -3.8, 2.5);
    ctx.closePath();
    ctx.fill();
  }
  // Curved Mughal moustache
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(4.2, 4.5);
  ctx.quadraticCurveTo(7.5, 3.3, 10.6, 4.8);
  ctx.stroke();

  // Expressive Mughal almond eye with live directional pupil tracking the pelican!
  const ex = 4.6;
  const ey = -1.6;
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 3.1, 1.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Compute local pupil offset from normalized eye vector
  const px = clamp(eyeDx * facing * 1.4, -1.4, 1.5);
  const py = clamp(eyeDy * 1.1, -0.9, 1.0);
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(ex + px, ey + py, 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Arched expressive courtier eyebrow
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(ex - 3.6, ey - 2.6);
  ctx.quadraticCurveTo(ex, ey - 4.4, ex + 3.4, ey - 2.3);
  ctx.stroke();

  // Small pearl earring stud
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.arc(-5.2, 3.6, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // ROYAL MUGHAL TURBAN (Akbar-era tightly wound low-crowned Pagri with golden cross-bands!)
  ctx.fillStyle = turbanMain;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  ctx.moveTo(-11.5, -2.5);
  ctx.bezierCurveTo(-14.5, -13, -6, -18.5, 3, -17.5);
  ctx.bezierCurveTo(11.5, -16.5, 14.5, -10.5, 11.2, -4.5);
  ctx.quadraticCurveTo(1, -6.5, -11.5, -2.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wound silk turban folds & diagonal golden brocade ribbon
  ctx.strokeStyle = turbanBand;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-8.5, -4.5);
  ctx.quadraticCurveTo(0, -14.5, 10.2, -8.5);
  ctx.moveTo(-4, -16.2);
  ctx.quadraticCurveTo(3, -11.5, 7.5, -5.8);
  ctx.stroke();

  // Jeweled Sarpech brooch & graceful curved heron plume (Kalgi)
  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(5.5, -12.5, 2.8, 4.0, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.emeraldBright;
  ctx.beginPath();
  ctx.arc(5.5, -12.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Plume curling gracefully backward
  ctx.fillStyle = featherColor;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(5.8, -15.5);
  ctx.bezierCurveTo(10.5, -25.5, 2.0, -31.0, -5.2, -26.5);
  ctx.bezierCurveTo(1.5, -25.0, 5.2, -21.0, 4.2, -15.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw GAG GROUP 1: Two Mughal Nobles leaning over the High Marble Balcony (y = 304)
 * looking STRAIGHT DOWN from an elevated perspective at the bicycling pelican!
 */
function drawBalconyNobles(ctx, pelicanX, targetY, globalT, beatPulse) {
  const nobles = [
    {
      x: 572,
      y: 304,
      robe: PAL.saffron,
      trim: PAL.goldLight,
      turban: PAL.crimson,
      band: PAL.goldLight,
      skin: PAL.skinWarm,
      hasBeard: true,
      gesture: 'pointDown',
    },
    {
      x: 722,
      y: 304,
      robe: PAL.lapisMid,
      trim: PAL.gold,
      turban: PAL.emerald,
      band: PAL.goldLight,
      skin: PAL.skinLight,
      hasBeard: true,
      gesture: 'marvel',
    },
  ];

  for (let i = 0; i < nobles.length; i++) {
    const n = nobles[i];
    const headX = n.x;
    const headY = n.y - 36;
    const dx = pelicanX - headX;
    const dy = targetY - headY;
    const dist = Math.hypot(dx, dy) || 1;
    const facing = dx >= -10 ? 1 : -1;

    // Head leans forward & looks steeply DOWN toward the pelican below!
    const rawAngle = Math.atan2(dy, Math.abs(dx) + 45);
    const tilt = clamp(rawAngle * 0.58, 0.2, 0.62) * facing;
    const bob = Math.sin(globalT * 2.4 + i * 1.9) * 1.1;

    ctx.save();
    ctx.translate(n.x, n.y);

    // Upper Jama robe torso leaning forward over the marble balcony balustrade
    ctx.fillStyle = n.robe;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-21, 8);
    ctx.quadraticCurveTo(-20, -20, -10, -27);
    ctx.lineTo(10, -27);
    ctx.quadraticCurveTo(20, -20, 21, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embroidered Mughal gold floral chest brocade & sash
    ctx.strokeStyle = n.trim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, -26);
    ctx.lineTo(5, -6);
    ctx.moveTo(6, -26);
    ctx.lineTo(-4, -12);
    ctx.stroke();

    // Pearl & ruby royal necklace
    ctx.strokeStyle = PAL.ivory;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -25, 9, 0.25, Math.PI - 0.25);
    ctx.stroke();

    // Leaning arms resting on / pointing down over the balcony balustrade!
    const armTargetAngle = Math.atan2(dy, dx);
    if (n.gesture === 'pointDown') {
      // One hand resting on parapet, the other arm pointing straight down toward the pelican!
      const px = Math.cos(armTargetAngle) * 28;
      const py = Math.sin(armTargetAngle) * 24 - 12 + beatPulse * 1.8;

      ctx.strokeStyle = n.robe;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(facing * 12, -16);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Pointing hand
      ctx.fillStyle = n.skin;
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Opposite resting sleeve
      ctx.fillStyle = n.robe;
      ctx.beginPath();
      ctx.ellipse(-facing * 15, -3, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Noble #2 leans forward with one hand gripping parapet and other raised slightly in courtly amazement (holding jeweled rose!)
      ctx.strokeStyle = n.robe;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-facing * 12, -16);
      ctx.lineTo(-facing * 17, -2);
      ctx.moveTo(facing * 11, -16);
      ctx.quadraticCurveTo(facing * 20, -14, facing * 24, -22 - beatPulse * 2);
      ctx.stroke();

      ctx.fillStyle = n.skin;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(facing * 24, -22 - beatPulse * 2, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny crimson Mughal garden rose held in astonished fingers
      ctx.fillStyle = PAL.crimsonBright;
      ctx.beginPath();
      ctx.arc(facing * 26, -27 - beatPulse * 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Head looking steeply downward at the pelican
    drawMughalCourtierHead(ctx, headX, headY, {
      facing,
      headTilt: tilt,
      eyeDx: dx / dist,
      eyeDy: Math.max(0.45, dy / dist),
      turbanMain: n.turban,
      turbanBand: n.band,
      skin: n.skin,
      hasBeard: n.hasBeard,
      scale: 0.98,
      bob,
    });
  }
}

/**
 * Draw GAG GROUP 2: Two Courtiers / Musicians beneath the Left Cusped Arcade (x = 136 & 248)
 * looking SIDEWAYS and pointing directly at the riding pelican!
 */
function drawLeftArcadeCourtiers(ctx, pelicanX, targetY, globalT, beatPulse) {
  // 1) Seated Court Musician with Golden Mughal Tanpura (x = 134, floorY = 508)
  {
    const mx = 134;
    const my = 506;
    const headX = mx + 2;
    const headY = my - 64;
    const dx = pelicanX - headX;
    const dy = targetY - headY;
    const dist = Math.hypot(dx, dy) || 1;
    const facing = dx >= -18 ? 1 : -1;
    const tilt = clamp(Math.atan2(dy, Math.abs(dx) + 95) * 0.48, -0.15, 0.36) * facing;
    const bob = Math.sin(globalT * 3.1) * 1.0;

    ctx.save();
    ctx.translate(mx, my);

    // Cross-legged seated emerald Jama skirt draped across musician's rug
    ctx.fillStyle = PAL.emerald;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-28, 3);
    ctx.quadraticCurveTo(-26, -15, -14, -22);
    ctx.lineTo(14, -22);
    ctx.quadraticCurveTo(28, -14, 30, 3);
    ctx.quadraticCurveTo(0, 9, -28, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Upright Jama torso
    ctx.fillStyle = PAL.emeraldMid;
    ctx.beginPath();
    ctx.moveTo(-15, -18);
    ctx.lineTo(-13, -52);
    ctx.lineTo(13, -52);
    ctx.lineTo(16, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embroidered crimson & gold Patka waistband
    ctx.fillStyle = PAL.crimson;
    ctx.fillRect(-15, -24, 30, 8);
    ctx.strokeRect(-15, -24, 30, 8);
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-14, -20);
    ctx.lineTo(14, -20);
    ctx.stroke();

    // Long-necked golden Mughal Tanpura / Sitar cradled diagonally across lap (paused mid-song!)
    ctx.save();
    ctx.translate(-4, -14);
    ctx.rotate(-0.42 + beatPulse * 0.03);
    // Resonator gourd painted saffron-gold & ivory
    ctx.fillStyle = PAL.saffron;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-12, 4, 14, 11, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(-12, 4, 7, 0, Math.PI * 2);
    ctx.stroke();
    // Long fret neck reaching upward right
    ctx.fillStyle = '#8b4c24';
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-2, -3, 52, 5.5);
    ctx.strokeRect(-2, -3, 52, 5.5);
    // Tuning pegs
    ctx.fillStyle = PAL.ivory;
    ctx.beginPath();
    ctx.arc(46, -5, 2.2, 0, Math.PI * 2);
    ctx.arc(49, 4, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Fine gold strings
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(48, 0);
    ctx.stroke();
    ctx.restore();

    // Musician's hands hovering frozen in awe above strings
    ctx.fillStyle = PAL.skinWarm;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-10, -24, 3.8, 0, Math.PI * 2);
    ctx.arc(16, -34, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    drawMughalCourtierHead(ctx, headX, headY, {
      facing,
      headTilt: tilt,
      eyeDx: dx / dist,
      eyeDy: dy / dist,
      turbanMain: PAL.saffron,
      turbanBand: PAL.crimson,
      skin: PAL.skinWarm,
      hasBeard: false,
      scale: 0.96,
      bob,
    });
  }

  // 2) Standing Courtier / Royal Chronicler pointing sideways directly at the pelican (x = 248, floorY = 516)
  {
    const cx = 248;
    const cy = 516;
    const headX = cx;
    const headY = cy - 92;
    const dx = pelicanX - headX;
    const dy = targetY - headY;
    const dist = Math.hypot(dx, dy) || 1;
    const facing = dx >= -16 ? 1 : -1;
    const tilt = clamp(Math.atan2(dy, Math.abs(dx) + 80) * 0.44, -0.15, 0.34) * facing;
    const bob = Math.sin(globalT * 2.6 + 1.2) * 0.9;

    ctx.save();
    ctx.translate(cx, cy);

    // Slippers & crimson churidar trousers beneath the Jama skirt
    ctx.fillStyle = PAL.crimson;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.3;
    ctx.fillRect(-10, -14, 7, 13);
    ctx.strokeRect(-10, -14, 7, 13);
    ctx.fillRect(3, -14, 7, 13);
    ctx.strokeRect(3, -14, 7, 13);
    // Curled golden Mughal jutti slippers
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.ellipse(8, 0, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flowing flared Mughal Jama coat in luminous ivory-gold brocade
    const jamaGrad = ctx.createLinearGradient(-20, -78, 20, -10);
    jamaGrad.addColorStop(0, '#f8eccd');
    jamaGrad.addColorStop(0.6, '#ead49d');
    jamaGrad.addColorStop(1, '#d8ba76');
    ctx.fillStyle = jamaGrad;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, -78);
    ctx.lineTo(12, -78);
    ctx.lineTo(14, -52);
    ctx.quadraticCurveTo(24, -30, 26, -12);
    ctx.quadraticCurveTo(0, -7, -25, -12);
    ctx.quadraticCurveTo(-22, -32, -14, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tiny woven saffron floral sprigs across the Jama robe
    ctx.fillStyle = PAL.crimson;
    for (const [fx, fy] of [
      [-10, -34],
      [6, -30],
      [-14, -20],
      [0, -18],
      [14, -22],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hanging embroidered lapis & gold Patka sash down front of robe
    ctx.fillStyle = PAL.lapis;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.fillRect(-14, -54, 28, 7);
    ctx.strokeRect(-14, -54, 28, 7);
    ctx.beginPath();
    ctx.moveTo(-5, -47);
    ctx.lineTo(5, -47);
    ctx.lineTo(7, -14);
    ctx.lineTo(-7, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-5, -20);
    ctx.lineTo(5, -20);
    ctx.moveTo(-5.5, -16);
    ctx.lineTo(5.5, -16);
    ctx.stroke();

    // Left hand holding a small gilded court manuscript folio (sketching the spectacle!)
    const scrollX = -facing * 16;
    ctx.fillStyle = PAL.goldLight;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.save();
    ctx.translate(scrollX, -58);
    ctx.rotate(-facing * 0.22);
    ctx.fillRect(-8, -11, 16, 20);
    ctx.strokeRect(-8, -11, 16, 20);
    ctx.fillStyle = PAL.ivory;
    ctx.fillRect(-5.5, -8.5, 11, 15);
    ctx.restore();

    // Expressive pointing arm tracking the pelican sideways/diagonally!
    const armAng = Math.atan2(targetY - (cy - 68), pelicanX - cx);
    const ptLen = 30;
    const ex = Math.cos(armAng) * ptLen;
    const ey = -68 + Math.sin(armAng) * ptLen;

    ctx.strokeStyle = '#ead49d';
    ctx.lineWidth = 7.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(facing * 10, -70);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Pointing hand & extended index finger aiming right at the pelican!
    ctx.fillStyle = PAL.skinLight;
    ctx.beginPath();
    ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAL.skinLight;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(armAng) * 7, ey + Math.sin(armAng) * 7);
    ctx.stroke();

    ctx.restore();

    drawMughalCourtierHead(ctx, headX, headY, {
      facing,
      headTilt: tilt,
      eyeDx: dx / dist,
      eyeDy: dy / dist,
      turbanMain: PAL.plum,
      turbanBand: PAL.goldLight,
      skin: PAL.skinLight,
      hasBeard: true,
      scale: 0.98,
      bob,
    });
  }
}

/**
 * Draw Courtier #5 (Right Garden Terrace Attendant with Royal Peacock-Feather Morchal Whisk,
 * x = 876, y = 524) watching from the eastern Charbagh terrace across the fountain!
 */
function drawRightTerraceAttendant(ctx, pelicanX, targetY, globalT, beatPulse) {
  const ax = 876;
  const ay = 524;
  const headX = ax;
  const headY = ay - 88;
  const dx = pelicanX - headX;
  const dy = targetY - headY;
  const dist = Math.hypot(dx, dy) || 1;
  const facing = dx >= 16 ? 1 : -1;
  const tilt = clamp(Math.atan2(dy, Math.abs(dx) + 85) * 0.45, -0.1, 0.36) * facing;
  const bob = Math.sin(globalT * 2.5 + 2.3) * 0.9;

  ctx.save();
  ctx.translate(ax, ay);

  // Slippers & saffron trousers
  ctx.fillStyle = PAL.saffron;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.fillRect(-8, -13, 6, 12);
  ctx.fillRect(2, -13, 6, 12);
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.ellipse(-5, 0, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(6, 0, 7.5, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Deep jewel-crimson Jama robe with emerald & gold Patka
  ctx.fillStyle = PAL.crimson;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-11, -74);
  ctx.lineTo(11, -74);
  ctx.lineTo(13, -50);
  ctx.quadraticCurveTo(22, -28, 24, -12);
  ctx.quadraticCurveTo(0, -7, -23, -12);
  ctx.quadraticCurveTo(-20, -28, -13, -50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Emerald & gold sash
  ctx.fillStyle = PAL.emerald;
  ctx.fillRect(-13, -52, 26, 7);
  ctx.strokeRect(-13, -52, 26, 7);
  ctx.fillRect(-4.5, -45, 9, 28);
  ctx.strokeRect(-4.5, -45, 9, 28);

  // Royal Peacock-Feather Morchal Fly-Whisk held upright (sways gently on beat!)
  const sway = Math.sin(globalT * 3.0) * 0.08 + beatPulse * 0.06;
  ctx.save();
  ctx.translate(-facing * 15, -56);
  ctx.rotate(-0.28 * facing + sway);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, -22);
  ctx.stroke();
  // Fan of iridescent emerald/lapis peacock plumes
  for (let p = -3; p <= 3; p++) {
    const a = p * 0.22;
    const fx = Math.sin(a) * 24;
    const fy = -22 - Math.cos(a) * 24;
    ctx.strokeStyle = PAL.emeraldBright;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.fillStyle = PAL.lapisBright;
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.goldLight;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Free arm gesturing outward toward the pelican
  const armAng = Math.atan2(targetY - (ay - 64), pelicanX - ax);
  const hx = Math.cos(armAng) * 24;
  const hy = -64 + Math.sin(armAng) * 20;
  ctx.strokeStyle = PAL.crimson;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(facing * 9, -66);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = PAL.skinDeep;
  ctx.beginPath();
  ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  drawMughalCourtierHead(ctx, headX, headY, {
    facing,
    headTilt: tilt,
    eyeDx: dx / dist,
    eyeDy: dy / dist,
    turbanMain: PAL.gold,
    turbanBand: PAL.lapis,
    skin: PAL.skinDeep,
    hasBeard: true,
    scale: 0.95,
    bob,
  });
}

/**
 * Draw GAG GROUP 3: Two Seated Mughal Nobles on the Lower-Right Foreground Woven Carpet
 * (x = 664 & x = 816, base y = 922) turning their heads UP-AND-BACK in isometric perspective
 * to stare in disbelief as the pelican rides right behind them along ROAD_Y = 790!
 * Strictly stays below y = 814 so pelican tires & walkway remain 100% unobstructed.
 */
function drawForegroundCarpetNobles(ctx, pelicanX, targetY, globalT, beatPulse) {
  const guests = [
    {
      x: 662,
      y: 922,
      robe: PAL.lapisMid,
      sash: PAL.gold,
      turban: PAL.saffron,
      band: PAL.crimson,
      skin: PAL.skinWarm,
      bodyDir: 1, // seated body faces right toward tray
      hasBeard: true,
      holdsCup: true,
    },
    {
      x: 814,
      y: 920,
      robe: PAL.ivoryWarm,
      sash: PAL.crimson,
      turban: PAL.emerald,
      band: PAL.goldLight,
      skin: PAL.skinLight,
      bodyDir: -1, // seated body faces left toward tray
      hasBeard: true,
      holdsCup: false,
    },
  ];

  for (let i = 0; i < guests.length; i++) {
    const g = guests[i];
    const headX = g.x;
    const headY = g.y - 68; // y = 854 -> turban top ~835, plume tip ~822 (safely below ROAD_Y=790!)
    const dx = pelicanX - headX;
    const dy = targetY - headY; // strongly negative (pelican is UP-AND-BACK!)
    const dist = Math.hypot(dx, dy) || 1;
    const facing = dx >= 0 ? 1 : -1;

    // Dramatic upward neck crane over their shoulders!
    const upAngle = Math.atan2(dy, Math.abs(dx) + 90); // negative radians -> tilting chin UP!
    const headTilt = clamp(upAngle * 0.45, -0.44, -0.14) * facing;
    const bob = Math.sin(globalT * 2.3 + i * 2.1) * 0.9;

    ctx.save();
    ctx.translate(g.x, g.y);

    // Subtle ground contact shadow on woven crimson carpet
    ctx.fillStyle = 'rgba(22, 8, 8, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cross-legged seated Jama robe lap
    ctx.fillStyle = g.robe;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-34, 2);
    ctx.quadraticCurveTo(-30, -17, -16, -24);
    ctx.lineTo(16, -24);
    ctx.quadraticCurveTo(30, -17, 34, 2);
    ctx.quadraticCurveTo(0, 10, -34, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Broad dignified upper torso twisting back slightly over shoulder
    ctx.beginPath();
    ctx.moveTo(-17, -20);
    ctx.lineTo(-15, -56);
    ctx.quadraticCurveTo(0, -61, 15, -56);
    ctx.lineTo(18, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold floral embroidery & Patka sash
    ctx.fillStyle = g.sash;
    ctx.fillRect(-17, -27, 34, 8);
    ctx.strokeRect(-17, -27, 34, 8);
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10, -52);
    ctx.lineTo(8, -30);
    ctx.moveTo(-14, -23);
    ctx.lineTo(14, -23);
    ctx.stroke();

    // Expressive gesturing hands (staying below y = 824!)
    if (g.holdsCup) {
      // Guest #1 lowers his golden wine cup in astonishment while pointing UP-AND-BACK with his other hand!
      ctx.fillStyle = g.skin;
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(22, -28, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tiny golden Persian cup held frozen
      ctx.fillStyle = PAL.goldLight;
      ctx.beginPath();
      ctx.arc(27, -30, 4.2, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gesturing arm pointing UP toward the riding pelican!
      const pAng = Math.atan2(dy, dx);
      const px = clamp(Math.cos(pAng) * 28, -30, 30);
      const py = clamp(-48 + Math.sin(pAng) * 24, -76, -34) - beatPulse * 1.6;
      ctx.strokeStyle = g.robe;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(facing * 12, -48);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = g.skin;
      ctx.beginPath();
      ctx.arc(px, py, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Guest #2 raises palm in royal disbelief pointing back toward the pelican!
      const pAng = Math.atan2(dy, dx);
      const px = clamp(Math.cos(pAng) * 28, -30, 30);
      const py = clamp(-48 + Math.sin(pAng) * 24, -76, -34) - beatPulse * 1.6;
      ctx.strokeStyle = g.robe;
      ctx.lineWidth = 7.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(facing * 12, -48);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = g.skin;
      ctx.beginPath();
      ctx.arc(px, py, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Opposite hand resting on knee
      ctx.beginPath();
      ctx.arc(-facing * 20, -14, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // Head craned UP-AND-BACK tracking the pelican!
    drawMughalCourtierHead(ctx, headX, headY, {
      facing,
      headTilt,
      eyeDx: dx / dist,
      eyeDy: Math.min(-0.45, dy / dist),
      turbanMain: g.turban,
      turbanBand: g.band,
      skin: g.skin,
      hasBeard: g.hasBeard,
      scale: 1.04,
      bob,
    });
  }
}

/**
 * Draw animated fountain water arcs, shimmering ripples on the octagonal lapis pool,
 * and lazily drifting pink peach/rose petals across the Charbagh palace garden.
 */
function drawAnimatedGardenLife(ctx, globalT, beatPulse) {
  ctx.save();
  const poolCX = 612;
  const poolCY = 478;

  // Expanding golden-silver concentric water ripples on the octagonal lapis pool
  for (let r = 0; r < 3; r++) {
    const phase = (globalT * 0.55 + r / 3) % 1;
    const rx = 18 + phase * 68;
    const ry = 10 + phase * 38;
    ctx.strokeStyle = `rgba(250, 244, 230, ${((1 - phase) * 0.45).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(poolCX, poolCY, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Animated shimmering silver-ivory water ripples along the 4 axial water channels
  ctx.strokeStyle = 'rgba(250, 244, 230, 0.46)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const t = ((globalT * 0.65 + i * 0.2) % 1);
    const sy = poolCY + 56 + t * (WALKWAY_TOP_Y - (poolCY + 64));
    ctx.beginPath();
    ctx.moveTo(poolCX - 7, sy);
    ctx.quadraticCurveTo(poolCX, sy + 2.5, poolCX + 7, sy);
    ctx.stroke();
  }

  // Graceful symmetrical Mughal marble fountain jets spouting from central nozzle (pulsing on the beat!)
  const jetH = 44 + beatPulse * 7.5 + Math.sin(globalT * 5.2) * 2.5;
  const nozzleY = poolCY - 22;

  // Central rising plume
  ctx.strokeStyle = 'rgba(255, 252, 244, 0.86)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(poolCX, nozzleY);
  ctx.lineTo(poolCX, nozzleY - jetH);
  ctx.stroke();

  // Four cascading parabolic water arcs falling back into the lapis pool
  const arcs = [
    { dx: -44, dy: 24, lift: 0.92 },
    { dx: 44, dy: 24, lift: 0.92 },
    { dx: -26, dy: 30, lift: 0.78 },
    { dx: 26, dy: 30, lift: 0.78 },
  ];
  for (let k = 0; k < arcs.length; k++) {
    const a = arcs[k];
    const peakY = nozzleY - jetH * a.lift;
    ctx.strokeStyle = 'rgba(244, 248, 255, 0.72)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(poolCX, nozzleY - jetH * 0.55);
    ctx.quadraticCurveTo(poolCX + a.dx * 0.48, peakY - 6, poolCX + a.dx, poolCY + a.dy - 14);
    ctx.stroke();

    // Animated falling water pearls along each parabolic arc
    for (let d = 0; d < 3; d++) {
      const u = (globalT * 1.45 + d / 3 + k * 0.17) % 1;
      const p0x = poolCX;
      const p0y = nozzleY - jetH * 0.55;
      const cpx = poolCX + a.dx * 0.48;
      const cpy = peakY - 6;
      const p1x = poolCX + a.dx;
      const p1y = poolCY + a.dy - 14;
      const inv = 1 - u;
      const px = inv * inv * p0x + 2 * inv * u * cpx + u * u * p1x;
      const py = inv * inv * p0y + 2 * inv * u * cpy + u * u * p1y;

      ctx.fillStyle = 'rgba(255, 253, 245, 0.92)';
      ctx.beginPath();
      ctx.arc(px, py, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft sparkling crown spray at fountain apex
  ctx.fillStyle = 'rgba(255, 252, 240, 0.85)';
  ctx.beginPath();
  ctx.arc(poolCX, nozzleY - jetH, 4.2 + beatPulse * 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Gently drifting peach & pink rose petals floating through the palace garden
  const petalSeeds = [
    [160, 290, 22, 16, 0.4],
    [350, 320, 26, 18, 1.3],
    [495, 270, 20, 14, 2.2],
    [710, 310, 24, 15, 3.1],
    [835, 380, 18, 19, 4.0],
    [420, 560, 25, 13, 5.1],
    [760, 585, 21, 16, 0.9],
  ];
  for (let i = 0; i < petalSeeds.length; i++) {
    const [sx, sy, vx, vy, ph] = petalSeeds[i];
    const px = INNER_MIN + 20 + ((sx + globalT * vx) % (INNER_MAX - INNER_MIN - 40));
    const py = 180 + ((sy + globalT * vy) % 500);
    const rot = globalT * 1.8 + ph;
    ctx.save();
    ctx.translate(px + Math.sin(globalT * 2.2 + ph) * 8, py);
    ctx.rotate(rot);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(246, 178, 186, 0.82)' : 'rgba(255, 224, 218, 0.78)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the Era-Native Mughal Royal Miniature Pelican & Enameled Gold-Lotus Bicycle!
 * Driven by `computePelicanPose(globalT, { scale: 1.12 })` for 100% seamless joint continuity.
 */
function drawMughalPelican(ctx, pose, x, y, localT, beatPulse) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  // Subtle Jahangir-era imperial golden sun-halo (shamsa nimbus) peaking gently during Bar 2!
  const haloPeak =
    easeInOutCubic(smoothstep(1.3, 2.2, localT)) * (1 - easeInOutCubic(smoothstep(3.9, 4.9, localT)));

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft warm miniature ground contact shadow on red-sandstone walkway
  ctx.save();
  ctx.fillStyle = 'rgba(46, 16, 12, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 4 - jumpY / scale, 88, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper: Draw a Golden Lotus-Filigree Spoked Mughal Royal Wheel
  const drawMughalWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // 8 carved golden lotus-petal filigree spokes rotating smoothly with wheelAngle!
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      const a = wheelAngle + (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);

      // Filigree pointed lotus-petal spoke loop
      ctx.strokeStyle = PAL.gold;
      ctx.fillStyle = 'rgba(229, 188, 79, 0.22)';
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.quadraticCurveTo(r * 0.48, -6.2, r - 4.5, 0);
      ctx.quadraticCurveTo(r * 0.48, 6.2, 5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Delicate central gold spine + tiny crimson ruby dot inside each lotus spoke
      ctx.strokeStyle = PAL.goldLight;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(r - 5, 0);
      ctx.stroke();

      ctx.fillStyle = i % 2 === 0 ? PAL.crimsonBright : PAL.turquoise;
      ctx.beginPath();
      ctx.arc(r * 0.52, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Inner scalloped golden decorative rim
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3.6, 0, Math.PI * 2);
    ctx.stroke();

    // Outer deep lapis-lacquered tire rim with crisp ink outline
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.lapisDeep;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Tiny golden studded jewel dots along rim edge
    for (let i = 0; i < 16; i++) {
      const a = wheelAngle + (i / 16) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? PAL.goldLight : PAL.crimsonBright;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (r - 3.6), Math.sin(a) * (r - 3.6), 1.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jeweled Emerald-and-Gold Rosette Axle Hub
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PAL.emeraldBright;
    ctx.beginPath();
    ctx.arc(0, 0, 3.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Helper: Draw Crimson-and-Gold Enameled (Meenakari) Royal Frame Tube
  const drawEnamelTube = (x0, y0, x1, y1, width = 5.0, mainCol = PAL.crimson) => {
    ctx.save();
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = width + 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = mainCol;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Delicate golden filigree centerline highlight
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 1.3;
    ctx.setLineDash([4.5, 3.5]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };

  // Helper: Draw fine miniature-painted pelican leg & webbed foot
  const drawMughalLeg = (leg, isFar) => {
    ctx.save();
    const legFill = isFar ? '#b86822' : PAL.saffron;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    ctx.strokeStyle = legFill;
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    // Tiny royal golden anklet bangle above foot!
    ctx.fillStyle = PAL.goldLight;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(leg.end.x - 1, leg.end.y - 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Webbed foot
    ctx.fillStyle = legFill;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12.5, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7.5, leg.end.y + 5.2);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far Leg & Far Gold Crank
  drawMughalLeg(pelican.legFar, true);
  drawEnamelTube(bike.bb.x, bike.bb.y, bike.pedalFar.x, bike.pedalFar.y, 3.2, PAL.goldDeep);

  // 2. Far Wing behind body (ivory gouache with subtle slate feather shadow)
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.fillStyle = PAL.ivoryWarm;
  ctx.lineWidth = 2.0;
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

  // 3. Golden Lotus-Filigree Wheels
  drawMughalWheel(bike.rearWheel);
  drawMughalWheel(bike.frontWheel);

  // 4. Ornamental Golden Lotus Chainring & Gilded Chain
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4.5);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4.5);
  ctx.stroke();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  drawLotusRosette(ctx, bike.bb.x, bike.bb.y, 12, PAL.gold, PAL.crimson, PAL.ink, 8);
  ctx.restore();

  // 5. Enameled Crimson-and-Gold Royal Bicycle Frame + Gilded Lugs & Velvet Howdah Saddle
  drawEnamelTube(bike.rearWheel.x, bike.rearWheel.y, bike.bb.x, bike.bb.y, 4.4, PAL.crimson);
  drawEnamelTube(bike.bb.x, bike.bb.y, bike.seatCluster.x, bike.seatCluster.y, 4.8, PAL.crimson);
  drawEnamelTube(bike.seatCluster.x, bike.seatCluster.y, bike.rearWheel.x, bike.rearWheel.y, 4.2, PAL.crimson);
  drawEnamelTube(bike.seatCluster.x, bike.seatCluster.y, bike.headTop.x, bike.headTop.y, 4.8, PAL.crimson);
  drawEnamelTube(bike.headTop.x, bike.headTop.y, bike.headBottom.x, bike.headBottom.y, 5.2, PAL.gold);
  drawEnamelTube(bike.headBottom.x, bike.headBottom.y, bike.bb.x, bike.bb.y, 4.8, PAL.crimson);
  drawEnamelTube(bike.headTop.x, bike.headTop.y, bike.frontWheel.x, bike.frontWheel.y, 4.4, PAL.crimson);

  // Ornate emerald-and-gold jeweled lug collars at frame intersections
  for (const pt of [bike.seatCluster, bike.headTop, bike.headBottom]) {
    ctx.fillStyle = PAL.gold;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.emeraldBright;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gilded seatpost & curved royal cruiser handlebars
  drawEnamelTube(bike.seatCluster.x, bike.seatCluster.y, bike.saddle.x + 2, bike.saddle.y, 3.2, PAL.gold);
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 3.2;
  ctx.stroke();
  ctx.restore();

  // Plush ruby-velvet Mughal saddle cushion with tiny golden fringe tassels
  ctx.save();
  ctx.fillStyle = PAL.crimsonDeep;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 16, 5.8, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(bike.saddle.x - 12, bike.saddle.y + 1);
  ctx.lineTo(bike.saddle.x + 12, bike.saddle.y);
  ctx.stroke();
  // Tiny dangling golden saddle tassel
  ctx.fillStyle = PAL.gold;
  ctx.beginPath();
  ctx.moveTo(bike.saddle.x - 14, bike.saddle.y + 2);
  ctx.lineTo(bike.saddle.x - 17, bike.saddle.y + 10);
  ctx.lineTo(bike.saddle.x - 11, bike.saddle.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Golden lotus bicycle bell
  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. Subtle Jahangir-era Imperial Golden Halo (Shamsa) glowing gently behind the pelican's turbaned head!
  if (haloPeak > 0.02) {
    ctx.save();
    ctx.translate(pelican.head.x + 1, pelican.head.y - 4);
    ctx.globalAlpha = haloPeak * 0.48;

    const haloGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 34);
    haloGrad.addColorStop(0, 'rgba(255, 236, 160, 0.92)');
    haloGrad.addColorStop(0.62, 'rgba(229, 188, 79, 0.55)');
    haloGrad.addColorStop(1, 'rgba(229, 188, 79, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // Fine radial gold-leaf shamsa rays
    ctx.strokeStyle = PAL.goldLight;
    ctx.lineWidth = 0.9;
    const rayCount = 20;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + pose.t * 0.18;
      const len = i % 2 === 0 ? 31 + beatPulse * 3 : 23;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 7. Pelican Ivory Gouache Tail, Plump Torso & Graceful S-Curved Neck (Ustad Mansur craft!)
  ctx.save();
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;

  // Tail plumage with fine gilded tips
  ctx.fillStyle = PAL.ivory;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x - 3, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 5, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 1, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle gold-tinted tail feather vein lines
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y - 1);
  ctx.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 3);
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y + 4);
  ctx.lineTo(pelican.tailTip.x + 4, pelican.tailTip.y + 10);
  ctx.stroke();

  // Plump ivory gouache torso with gentle sepia-cream belly modeling
  const bodyGrad = ctx.createLinearGradient(pelican.hip.x, pelican.chest.y - 20, pelican.hip.x, pelican.hip.y + 14);
  bodyGrad.addColorStop(0, '#fffdf6');
  bodyGrad.addColorStop(0.62, PAL.ivory);
  bodyGrad.addColorStop(1, '#dfd2b8');
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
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

  // Delicate miniature gold-highlighted breast feather scallops!
  ctx.strokeStyle = 'rgba(206, 162, 58, 0.56)';
  ctx.lineWidth = 1.05;
  for (let row = 0; row < 3; row++) {
    const ry = pelican.hip.y - 4 - row * 8;
    for (let sx = pelican.hip.x - 12; sx <= pelican.chest.x + 4; sx += 9.5) {
      ctx.beginPath();
      ctx.arc(sx, ry, 4.4, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  // Graceful S-Curved Neck
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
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

  // Royal Mughal Emerald-and-Pearl Collar Necklace (Kantha) draped around neck base!
  ctx.save();
  ctx.translate(pelican.neckBase.x, pelican.neckBase.y - 3);
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0.2, Math.PI - 0.2);
  ctx.stroke();
  for (let k = -2; k <= 2; k++) {
    const a = Math.PI * 0.5 + k * 0.42;
    const jx = Math.cos(a) * 11;
    const jy = Math.sin(a) * 11;
    ctx.fillStyle = k === 0 ? PAL.crimsonBright : k % 2 === 0 ? PAL.ivory : PAL.emeraldBright;
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(jx, jy, k === 0 ? 3.0 : 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // 8. Gular Pouch (Saffron-Gold Gouache WITH Delicate Miniature Golden Rim Trim!) & Hooked Bill
  const pouchGrad = ctx.createLinearGradient(
    pelican.beakLowBase.x,
    pelican.beakLowBase.y - 4,
    pelican.beakLowBase.x,
    pelican.pouchCtrl1.y + 4
  );
  pouchGrad.addColorStop(0, '#f5bc54');
  pouchGrad.addColorStop(0.65, PAL.saffron);
  pouchGrad.addColorStop(1, '#c97022');
  ctx.fillStyle = pouchGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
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

  // Exquisite small golden embroidered decorative trim along lower rim of gular pouch!
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 1.5);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x,
    pelican.pouchCtrl1.y - 3.2,
    pelican.pouchCtrl2.x,
    pelican.pouchCtrl2.y - 3.0,
    pelican.beakLowTip.x - 4,
    pelican.beakLowTip.y - 1.2
  );
  ctx.stroke();

  // Tiny crimson pearl accents dotted along the golden pouch trim
  for (let u = 0.2; u <= 0.8; u += 0.2) {
    const inv = 1 - u;
    const tx =
      inv * inv * inv * pelican.beakLowBase.x +
      3 * inv * inv * u * pelican.pouchCtrl1.x +
      3 * inv * u * u * pelican.pouchCtrl2.x +
      u * u * u * pelican.beakLowTip.x;
    const ty =
      inv * inv * inv * pelican.beakLowBase.y +
      3 * inv * inv * u * (pelican.pouchCtrl1.y - 3.2) +
      3 * inv * u * u * (pelican.pouchCtrl2.y - 3.0) +
      u * u * u * pelican.beakLowTip.y;
    ctx.fillStyle = PAL.crimsonBright;
    ctx.beginPath();
    ctx.arc(tx, ty, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Long hooked upper bill (warm ivory-saffron blending to carnelian-crimson royal hook tip!)
  const billGrad = ctx.createLinearGradient(pelican.beakTopBase.x, 0, pelican.beakTip.x, 0);
  billGrad.addColorStop(0, '#f2b752');
  billGrad.addColorStop(0.74, '#e58e34');
  billGrad.addColorStop(1, PAL.crimsonBright);
  ctx.fillStyle = billGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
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

  // Golden upper-ridge bill highlight
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x + 3, pelican.beakTopBase.y + 1.8);
  ctx.lineTo(pelican.beakTip.x - 6, pelican.beakTip.y + 1.2);
  ctx.stroke();

  // 9. Head Crown + Royal Miniature Mughal Jeweled Turban (Pagri) & Sarpech Feather Aigrette!
  ctx.fillStyle = PAL.ivory;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Serene dignified Mughal miniature eye (almond kohl-lined, proud court poise!)
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 4.4, 3.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.ink;
  ctx.beginPath();
  ctx.arc(ex + 1.0, ey - 0.2, 2.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + 1.7, ey - 0.9, 0.75, 0, Math.PI * 2);
  ctx.fill();
  // Subtle upper regal eyelid line
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(ex - 5.2, ey - 2.6);
  ctx.quadraticCurveTo(ex, ey - 5.4, ex + 5.2, ey - 2.4);
  ctx.stroke();

  // ROYAL MUGHAL JEWELED TURBAN (PAGRI) & SARPECH AIGRETTE perched snugly atop the pelican's crown!
  ctx.save();
  ctx.translate(pelican.head.x - 1, pelican.head.y - 10);
  ctx.rotate(-0.1);

  // Sculpted royal crimson & gold wound turban folds
  const turbGrad = ctx.createLinearGradient(-16, -18, 16, 2);
  turbGrad.addColorStop(0, PAL.crimsonBright);
  turbGrad.addColorStop(0.55, PAL.crimson);
  turbGrad.addColorStop(1, PAL.crimsonDeep);
  ctx.fillStyle = turbGrad;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-16.5, 1.5);
  ctx.bezierCurveTo(-19.5, -11, -10, -21, 2, -19.5);
  ctx.bezierCurveTo(14.5, -18, 18.5, -8.5, 14.5, 0);
  ctx.quadraticCurveTo(0, -3.5, -16.5, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Overlapping wound golden brocade silk bands (gold-striping of an imperial Mughal pagri)
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-13, -1);
  ctx.quadraticCurveTo(-1, -14.5, 13.5, -5.5);
  ctx.moveTo(-6, -17);
  ctx.quadraticCurveTo(3, -10.5, 9.5, -1.5);
  ctx.stroke();

  // Hanging tiny pearl strand draped across turban side
  ctx.strokeStyle = PAL.ivory;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([1.6, 2.4]);
  ctx.beginPath();
  ctx.moveTo(-12, -2);
  ctx.quadraticCurveTo(-2, 1.5, 7, -6);
  ctx.stroke();
  ctx.setLineDash([]);

  // Jeweled Emerald-Ruby-Gold Sarpech Brooch at turban front
  ctx.fillStyle = PAL.goldLight;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(7.5, -18);
  ctx.quadraticCurveTo(13, -13, 8.5, -5.5);
  ctx.quadraticCurveTo(3.5, -12, 7.5, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.emeraldBright;
  ctx.beginPath();
  ctx.arc(8.0, -11.5, 2.3, 0, Math.PI * 2);
  ctx.fill();

  // Graceful white heron Sarpech Feather Aigrette (Kalgi) nodding delicately with pedaling bounce!
  const plumeSway = Math.sin(pose.pedalAngle * 2 - 0.8) * 2.2;
  ctx.fillStyle = '#fffdf8';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(8.0, -17.5);
  ctx.bezierCurveTo(16.5, -31, 4.5 + plumeSway, -40, -7.5 + plumeSway, -33.5);
  ctx.bezierCurveTo(2.5 + plumeSway * 0.5, -31.5, 7.5, -24.5, 5.8, -17.0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold filigree rachis spine inside feather plume
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(7.0, -18.5);
  ctx.quadraticCurveTo(9.5, -29.5, -3.5 + plumeSway, -33.2);
  ctx.stroke();

  ctx.restore(); // End royal turban

  // 10. Near Wing (Layered Ivory-Pearl Coverts, Slate-Indigo Primaries & Tiny Gold Feather Highlights!)
  ctx.fillStyle = '#f2ead6';
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 2.0;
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

  // Slate-lapis primary feathers & delicate Mughal gold-leaf feather-edge accents
  ctx.strokeStyle = PAL.lapisDeep;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 7);
  ctx.lineTo(pelican.wingNear.mid.x - 6, pelican.wingNear.mid.y + 8);
  ctx.moveTo(pelican.wingNear.root.x - 4, pelican.wingNear.root.y + 3);
  ctx.lineTo(pelican.wingNear.mid.x + 1, pelican.wingNear.mid.y + 5);
  ctx.stroke();

  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 12, pelican.wingNear.root.y + 3);
  ctx.quadraticCurveTo(pelican.wingNear.mid.x - 8, pelican.wingNear.mid.y + 3, pelican.wingNear.end.x - 4, pelican.wingNear.end.y - 1);
  ctx.stroke();

  ctx.restore(); // End pelican body

  // 11. Near Leg & Gilded Royal Crank/Pedal on top
  drawMughalLeg(pelican.legNear, false);
  drawEnamelTube(bike.bb.x, bike.bb.y, bike.pedalNear.x, bike.pedalNear.y, 3.6, PAL.gold);

  ctx.fillStyle = PAL.lapisDeep;
  ctx.strokeStyle = PAL.goldLight;
  ctx.lineWidth = 1.2;
  ctx.fillRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.6, 13, 5.2);
  ctx.strokeRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.6, 13, 5.2);

  ctx.restore();
}

/**
 * Draw Crisp Illuminated Mughal Manuscript Cartouche Title Card (Gold-Ground Katiba Plaque)
 * nestled cleanly inside top-left inner border without blocking pavilion, courtiers, or pelican!
 */
function drawMughalTitleCard(ctx, meta, localT) {
  const fadeIn = Math.min(1, Math.max(0, (localT - 0.1) / 0.42));
  if (fadeIn <= 0.005) return;

  const x = 74;
  const y = 70;
  const padX = 24;
  const padY = 14;

  const cnFont = '700 30px "Songti SC", "STSong", serif';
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

  const cardW = Math.max(cnW + 58, enW + 46, eraW + 46) + padX * 2;
  const cardH = 104;
  const slideX = (1 - fadeIn) * -14;

  ctx.translate(x + slideX, y);

  // Soft folio drop shadow against lapis twilight sky
  ctx.fillStyle = 'rgba(12, 20, 34, 0.36)';
  ctx.beginPath();
  ctx.roundRect(4, 5, cardW, cardH, 8);
  ctx.fill();

  // Burnished gold-leaf parchment cartouche ground (classic Mughal Unwan / Katiba plaque!)
  const bgGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  bgGrad.addColorStop(0, '#fbf0cc');
  bgGrad.addColorStop(0.55, '#f2d992');
  bgGrad.addColorStop(1, '#e8c56b');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 8);
  ctx.fill();

  // Layered crimson, lapis, and gold jadwal cartouche borders
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.strokeStyle = PAL.crimson;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.roundRect(4.5, 4.5, cardW - 9, cardH - 9, 5);
  ctx.stroke();

  ctx.strokeStyle = PAL.lapis;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.roundRect(8.5, 8.5, cardW - 17, cardH - 17, 3);
  ctx.stroke();

  // Miniature golden corner lotus clasps + cusped right-end Persian cartouche finial
  drawLotusRosette(ctx, 11, 11, 5.2, PAL.lapis, PAL.goldLight, PAL.ink, 6);
  drawLotusRosette(ctx, cardW - 11, 11, 5.2, PAL.lapis, PAL.goldLight, PAL.ink, 6);
  drawLotusRosette(ctx, 11, cardH - 11, 5.2, PAL.lapis, PAL.goldLight, PAL.ink, 6);
  drawLotusRosette(ctx, cardW - 11, cardH - 11, 5.2, PAL.lapis, PAL.goldLight, PAL.ink, 6);

  // Small gilded right-edge ogee cartouche ear
  ctx.fillStyle = PAL.gold;
  ctx.strokeStyle = PAL.ink;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cardW, cardH * 0.5 - 12);
  ctx.quadraticCurveTo(cardW + 13, cardH * 0.5, cardW, cardH * 0.5 + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jewel lapis index medallion badge ("08")
  const badgeX = padX + 12;
  const badgeY = padY + 18;
  ctx.fillStyle = PAL.lapis;
  ctx.strokeStyle = PAL.goldDeep;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(badgeX, badgeY, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const numBadge = String(meta.index).padStart(2, '0');
  ctx.font = '700 14px "Menlo", monospace';
  ctx.fillStyle = PAL.goldLight;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(numBadge, badgeX, badgeY + 0.5);

  // Crisp Dark-Ink Typography (Chinese + English + Date)
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.font = cnFont;
  ctx.fillStyle = PAL.ink;
  ctx.fillText(meta.cn, padX + 38, padY - 1);

  ctx.font = enFont;
  ctx.fillStyle = PAL.lapisDeep;
  ctx.fillText(meta.en, padX + 38, padY + 38);

  ctx.font = eraFont;
  ctx.fillStyle = PAL.crimsonDeep;
  ctx.fillText(meta.era, padX + 38, padY + 62);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked 4K Mughal Court Miniature Folio (Sky, Clouds, Marble Pavilion, Left Arcade,
    //    Bird's-Eye Charbagh Garden & Octagonal Lapis Fountain, Inlaid Red-Sandstone Walkway,
    //    Lower Woven Carpet Terrace, and 54-Unit Gold Floral Hashiya Border!)
    const folio = bakeLayer('s08_mughal_folio_v1', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      const rng = createRng('mughal_kitabkhana_1600_v1');

      // Base warm burnished wasli paper sheet
      bctx.fillStyle = '#efe4c8';
      bctx.fillRect(0, 0, w, h);

      // Luminous Mughal lapis-to-apricot-gold twilight sky inside miniature (y = 56..348)
      const skyGrad = bctx.createLinearGradient(0, INNER_MIN, 0, 348);
      skyGrad.addColorStop(0, PAL.lapisDeep);
      skyGrad.addColorStop(0.28, PAL.lapis);
      skyGrad.addColorStop(0.58, '#3b6d96');
      skyGrad.addColorStop(0.82, '#d9b56c');
      skyGrad.addColorStop(1, '#f4dca0');
      bctx.fillStyle = skyGrad;
      bctx.fillRect(INNER_MIN, INNER_MIN, INNER_MAX - INNER_MIN, 294);

      // Subtle analog mineral gouache wash patina via p5.brush (strictly blended without white halos!)
      if (isBrushReady()) {
        const brushWash = bakeBrush(
          's08_mughal_gouache_wash_v1',
          1600,
          renderScale,
          (brush) => {
            brush.noStroke();
            brush.fill('#163154', 36);
            brush.circle(260, 140, 260);
            brush.fill('#1b4a3a', 34);
            brush.circle(520, 560, 340);
            brush.fill('#8f342c', 28);
            brush.circle(720, 840, 280);
            brush.noFill();
          },
          { clearColor: '#efe4c8' }
        );
        if (brushWash) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.22;
          bctx.drawImage(brushWash, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Golden sunburst rays radiating gently from upper-right sky behind Chhatri domes
      bctx.save();
      bctx.translate(780, 108);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        bctx.strokeStyle = 'rgba(250, 225, 141, 0.22)';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        bctx.moveTo(0, 0);
        bctx.lineTo(Math.cos(a) * 140, Math.sin(a) * 140);
        bctx.stroke();
      }
      bctx.restore();

      // Delicate Chinese-Persian curling cloud ribbons (abri / tchi) across upper sky
      drawMughalCloud(bctx, 468, 96, 0.78, 1);
      drawMughalCloud(bctx, 846, 98, 0.72, -1);
      drawMughalCloud(bctx, 396, 152, 0.54, 1);

      // Distant palace garden wall horizon behind trees (y = 290..348)
      bctx.fillStyle = '#c89b6e';
      bctx.fillRect(INNER_MIN, 312, INNER_MAX - INNER_MIN, 36);
      bctx.strokeStyle = PAL.ink;
      bctx.lineWidth = 1.2;
      bctx.beginPath();
      bctx.moveTo(INNER_MIN, 312);
      bctx.lineTo(INNER_MAX, 312);
      bctx.stroke();

      // Midground tilted bird's-eye Charbagh garden & octagonal lapis fountain pool
      drawCharbaghGarden(bctx, rng);

      // Upper white-marble Chhatri pavilion & elevated balcony backwall
      drawUpperMarblePavilion(bctx, rng);

      // Left red-sandstone & marble cusped arcade veranda
      drawLeftCuspedArcade(bctx, rng);

      // Lower foreground inlaid terrace & woven Mughal floral carpet
      drawLowerCarpetTerrace(bctx);

      // Continuous red-sandstone & marble inlaid palace walkway along ROAD_Y = 790 (full x = 0..1000!)
      drawPalaceWalkway(bctx, w, rng);

      // Ornate 54-unit Gold Floral Hashiya Border with arched left/right portal gateways!
      drawHashiyaBorder(bctx, w, h, rng);

      // Warm museum lighting & gentle antique miniature vignette
      const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, 330, w * 0.5, h * 0.5, 720);
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(24, 14, 8, 0.24)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, w, h);
    });

    ctx.drawImage(folio, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Animated Charbagh Fountain Jets, Water Ripples & Drifting Garden Petals
    drawAnimatedGardenLife(ctx, globalT, beat.beatPulse);

    // 3. Synchronized Multi-Perspective Court Gaze (7 Courtiers tracking the pelican simultaneously!)
    // Focus target on the pelican's proud royal chest/head
    const lookTargetX = clamp(pelicanLocalX + 18, -40, PANEL_SIZE + 40);
    const lookTargetY = ROAD_Y - 142;

    // 3a. Top Marble Balcony Nobles (2) looking STRAIGHT DOWN — then framed by pierced Jali railing!
    drawBalconyNobles(ctx, lookTargetX, lookTargetY, globalT, beat.beatPulse);
    drawBalconyJaliBalustrade(ctx);

    // 3b. Left Cusped Arcade Musician & Pointing Chronicler (2) looking SIDEWAYS
    drawLeftArcadeCourtiers(ctx, lookTargetX, lookTargetY, globalT, beat.beatPulse);

    // 3c. Right Garden Terrace Morchal Attendant (1) looking LEFT-AND-DOWN across the fountain
    drawRightTerraceAttendant(ctx, lookTargetX, lookTargetY, globalT, beat.beatPulse);

    // 4. Era-Native Mughal Jewel-Gouache Royal Pelican & Golden Lotus-Filigree Bicycle!
    const pose = computePelicanPose(globalT, {
      scale: 1.12,
      headNod: Math.sin(globalT * 2.1) * 0.25,
    });
    drawMughalPelican(ctx, pose, pelicanLocalX, ROAD_Y, localT, beat.beatPulse);

    // 5. Lower-Right Foreground Woven Carpet Nobles (2) turning heads UP-AND-BACK in isometric perspective!
    drawForegroundCarpetNobles(ctx, lookTargetX, lookTargetY, globalT, beat.beatPulse);

    // 6. Subtle Baked Burnished Wasli Paper Micro-Grain Integration Veil
    const paperVeil = bakeLayer('s08_mughal_wasli_veil_v1', PANEL_SIZE, PANEL_SIZE, renderScale, (pctx, w, h) => {
      const rng = createRng('mughal_wasli_burnish_grain_1600');
      for (let i = 0; i < 650; i++) {
        const px = rng.range(0, w);
        const py = rng.range(0, h);
        const sz = rng.range(0.7, 1.9);
        pctx.fillStyle = rng.chance(0.55)
          ? 'rgba(250, 238, 206, 0.14)'
          : 'rgba(42, 24, 14, 0.10)';
        pctx.fillRect(px, py, sz, sz);
      }
      // Subtle burnished horizontal agate-polishing sheen marks
      pctx.strokeStyle = 'rgba(255, 246, 222, 0.06)';
      pctx.lineWidth = 1.0;
      for (let y = 30; y < h; y += 28) {
        pctx.beginPath();
        for (let x = 0; x <= w; x += 120) {
          const dy = (fbm2D(x * 0.01, y * 0.02, 1608, 2) - 0.5) * 4;
          if (x === 0) pctx.moveTo(x, y + dy);
          else pctx.lineTo(x, y + dy);
        }
        pctx.stroke();
      }
    });
    ctx.drawImage(paperVeil, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 7. Crisp Mughal Illuminated Gold-Cartouche Era Title Card nestled inside top-left border
    drawMughalTitleCard(ctx, META, localT);
  },
};
