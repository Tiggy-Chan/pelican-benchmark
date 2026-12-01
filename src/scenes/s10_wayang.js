/**
 * Scene 10: 爪哇皮影戏 · Javanese Wayang Kulit (c. 1800 CE, Yogyakarta / Surakarta Court Tradition)
 * Time span: 59.0 – 65.0 s (3 bars @ 120 BPM)
 *
 * Backlit woven cotton shadow screen (kelir) warmed by a flickering Garuda-winged brass oil lamp
 * (blencong), framed by exquisitely perforated Tree of Life (Gunungan / Kayon) silhouettes and
 * two articulated Javanese shadow-puppet spectators raising rod-controlled arms in stepped 10fps awe
 * as the intricately pierced buffalo-leather shadow-puppet pelican & bicycle tick across the
 * banana-trunk stage beam (debog) on three visible translucent buffalo-horn manipulation rods (cempurit).
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  getPelicanWorldX,
  lerp,
  quantizeTime,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, createCanvas, createRng, fbm2D } from '../kit/index.js';
import { BASE_WORLD_SPEED, computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[9];

const PALETTE = {
  lampCore: '#fae3a2',
  lampBright: '#f7cd74',
  amberMid: '#df9f44',
  amberRich: '#c87324',
  sepiaEdge: '#5a2e10',
  sepiaCorner: '#381907',
  leatherHero: '#120802',
  leatherWarm: '#2a1306',
  leatherMid: '#3a1b0a',
  leatherFar: '#46210d',
  hornDark: '#271205',
  hornMid: '#7d4418',
  hornGlow: '#de983e',
  hornTip: '#f5c76e',
  debogTop: '#1b0d05',
  debogDeep: '#0b0502',
  plisirRed: '#5a1c10',
  titleGold: '#fce9b5',
  titleAmber: '#e6b85c',
};

// Reusable pooled offscreen buffers for genuine destination-out leather perforations.
// Completely cleared every frame -> 100% pure function of (ctx, env).
const scratchBuffers = new Map();

function getScratchBuffer(name, logicalW, logicalH, scale) {
  const pw = Math.max(32, Math.round(logicalW * scale));
  const ph = Math.max(32, Math.round(logicalH * scale));
  let buf = scratchBuffers.get(name);
  if (!buf) {
    buf = createCanvas(pw, ph);
    scratchBuffers.set(name, buf);
  } else if (buf.width !== pw || buf.height !== ph) {
    buf.width = pw;
    buf.height = ph;
  }
  return buf;
}

/* ============================================================================
 * JAVANESE `TATAH` CHISEL PERFORATION PRIMITIVES
 * ========================================================================== */

function punchDiamond(ctx, x, y, rx, ry, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, 0);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function punchDot(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function punchTeardrop(ctx, x, y, len, wid, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(len * 0.55, 0);
  ctx.quadraticCurveTo(0, -wid, -len * 0.5, 0);
  ctx.quadraticCurveTo(0, wid, len * 0.55, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function punchCrescent(ctx, x, y, r, thickness, startA, endA) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.arc(0, 0, r, startA, endA);
  ctx.stroke();
  ctx.restore();
}

function punchKawungCluster(ctx, cx, cy, r) {
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    punchTeardrop(ctx, cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.9, r * 0.34, a);
  }
  punchDot(ctx, cx, cy, r * 0.24);
}

/* ============================================================================
 * 1. BAKED BACKLIT WOVEN COTTON SCREEN (`KELIR`)
 * ========================================================================== */

function getKelirLayer(renderScale) {
  return bakeLayer('s10_wayang_kelir_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('wayang_kelir_1800_v2');

    // Warm coconut-oil backlit cotton screen gradient: bright golden heart -> fiery amber -> smoky umber edges
    const lampX = 500;
    const lampY = 405;
    const baseGrad = ctx.createRadialGradient(lampX, lampY, 22, lampX, lampY + 30, 695);
    baseGrad.addColorStop(0.0, '#fdf2c8');
    baseGrad.addColorStop(0.18, PALETTE.lampCore);
    baseGrad.addColorStop(0.38, '#efc264');
    baseGrad.addColorStop(0.60, '#cf822b');
    baseGrad.addColorStop(0.80, '#854214');
    baseGrad.addColorStop(1.0, PALETTE.sepiaCorner);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle organic lamp-smoke & hand-woven cotton tonal blotches
    ctx.save();
    for (let i = 0; i < 44; i++) {
      const cx = rng.range(-40, w + 40);
      const cy = rng.range(-40, ROAD_Y + 20);
      const rad = rng.range(75, 220);
      const n = fbm2D(cx * 0.004, cy * 0.004, 1800, 3);
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      if (n > 0.51) {
        rg.addColorStop(0, 'rgba(255, 238, 178, 0.13)');
        rg.addColorStop(1, 'rgba(255, 238, 178, 0)');
      } else {
        rg.addColorStop(0, 'rgba(92, 42, 12, 0.15)');
        rg.addColorStop(1, 'rgba(92, 42, 12, 0)');
      }
      ctx.fillStyle = rg;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    ctx.restore();

    // Fine hand-loomed cotton warp & weft weave across the stretched kelir
    ctx.save();
    for (let y = 26; y < ROAD_Y + 6; y += 3.1) {
      const a = 0.036 + (fbm2D(0.2, y * 0.09, 1801, 2) - 0.5) * 0.038;
      ctx.strokeStyle =
        y % 6.2 < 3.1
          ? `rgba(88, 42, 12, ${clamp(a, 0.016, 0.075).toFixed(3)})`
          : `rgba(255, 242, 200, ${(a * 0.65).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + rng.range(-0.5, 0.5));
      ctx.stroke();
    }
    for (let x = 2; x < w; x += 3.5) {
      const a = 0.032 + (fbm2D(x * 0.08, 0.4, 1802, 2) - 0.5) * 0.034;
      ctx.strokeStyle =
        x % 7.0 < 3.5
          ? `rgba(84, 38, 11, ${clamp(a, 0.014, 0.068).toFixed(3)})`
          : `rgba(255, 238, 194, ${(a * 0.6).toFixed(3)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x + rng.range(-0.4, 0.4), ROAD_Y + 6);
      ctx.stroke();
    }

    // Authentic hand-woven cotton slubs
    for (let i = 0; i < 460; i++) {
      const sx = rng.range(0, w);
      const sy = rng.range(24, ROAD_Y);
      const horiz = rng.chance(0.6);
      const len = rng.range(5, 22);
      ctx.strokeStyle = rng.chance(0.58) ? 'rgba(72, 32, 9, 0.08)' : 'rgba(255, 244, 206, 0.11)';
      ctx.lineWidth = rng.range(0.6, 1.35);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + (horiz ? len : 0), sy + (horiz ? 0 : len));
      ctx.stroke();
    }

    // Subtle fabric tension ripples radiating from upper bamboo pole tie-loops
    const tiePoints = [72, 214, 358, 500, 642, 786, 928];
    for (const tx of tiePoints) {
      const foldGrad = ctx.createLinearGradient(tx, 22, tx + rng.range(-16, 16), 170);
      foldGrad.addColorStop(0, 'rgba(64, 28, 8, 0.21)');
      foldGrad.addColorStop(1, 'rgba(64, 28, 8, 0)');
      ctx.strokeStyle = foldGrad;
      ctx.lineWidth = rng.range(7, 15);
      ctx.beginPath();
      ctx.moveTo(tx, 22);
      ctx.quadraticCurveTo(tx + rng.range(-12, 12), 88, tx + rng.range(-22, 22), 170);
      ctx.stroke();
    }
    ctx.restore();

    // Traditional Javanese crimson-sepia woven border trim (`plisir`) along top pole
    ctx.save();
    const topHem = ctx.createLinearGradient(0, 0, 0, 29);
    topHem.addColorStop(0, '#260c06');
    topHem.addColorStop(0.66, PALETTE.plisirRed);
    topHem.addColorStop(0.84, '#361309');
    topHem.addColorStop(1, 'rgba(42, 16, 8, 0)');
    ctx.fillStyle = topHem;
    ctx.fillRect(0, 0, w, 29);

    ctx.strokeStyle = 'rgba(236, 180, 86, 0.36)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.lineTo(w, 20);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const tx of tiePoints) {
      ctx.fillStyle = '#210b05';
      ctx.beginPath();
      ctx.roundRect(tx - 5, 0, 10, 24, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 164, 76, 0.26)';
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - 4, 2, 8, 20);
    }
    ctx.restore();

    // Deep smoky sepia-umber vignette framing the illuminated stage
    const edgeVig = ctx.createRadialGradient(500, 445, 300, 500, 445, 700);
    edgeVig.addColorStop(0, 'rgba(40, 18, 6, 0)');
    edgeVig.addColorStop(0.72, 'rgba(54, 24, 8, 0.14)');
    edgeVig.addColorStop(1, 'rgba(32, 13, 4, 0.56)');
    ctx.fillStyle = edgeVig;
    ctx.fillRect(0, 0, w, h);
  });
}

/* ============================================================================
 * 2. BAKED BANANA-TRUNK STAGE BEAM (`DEBOG`, ROAD_Y = 790..1000)
 * ========================================================================== */

function getDebogLayer(renderScale) {
  return bakeLayer('s10_wayang_debog_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('wayang_debog_trunk_v2');

    ctx.save();
    const trunkGrad = ctx.createLinearGradient(0, ROAD_Y, 0, h);
    trunkGrad.addColorStop(0.0, '#2d1508');
    trunkGrad.addColorStop(0.06, PALETTE.debogTop);
    trunkGrad.addColorStop(0.32, '#150a04');
    trunkGrad.addColorStop(0.37, '#2c1609');
    trunkGrad.addColorStop(0.44, '#120803');
    trunkGrad.addColorStop(1.0, PALETTE.debogDeep);

    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_Y);
    for (let x = 0; x <= w; x += 25) {
      const edgeFade = smoothstep(0, 80, x) * smoothstep(w, w - 80, x);
      const micro = (fbm2D(x * 0.03, 1.2, 1810, 2) - 0.5) * 2.0 * edgeFade;
      ctx.lineTo(x, ROAD_Y + micro);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Warm golden oil-lamp grazing rim light along top ridge of banana trunk
    const rimGrad = ctx.createLinearGradient(0, 0, w, 0);
    rimGrad.addColorStop(0.0, 'rgba(182, 108, 36, 0.28)');
    rimGrad.addColorStop(0.25, 'rgba(236, 172, 68, 0.56)');
    rimGrad.addColorStop(0.5, 'rgba(252, 222, 138, 0.86)');
    rimGrad.addColorStop(0.75, 'rgba(236, 172, 68, 0.56)');
    rimGrad.addColorStop(1.0, 'rgba(182, 108, 36, 0.28)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, ROAD_Y + 1);
    ctx.lineTo(w, ROAD_Y + 1);
    ctx.stroke();

    // Secondary warm sheen along the recessed groove between upper & lower trunks
    const seamY = ROAD_Y + 68;
    const seamGrad = ctx.createLinearGradient(0, 0, w, 0);
    seamGrad.addColorStop(0, 'rgba(140, 76, 26, 0.08)');
    seamGrad.addColorStop(0.5, 'rgba(224, 152, 60, 0.30)');
    seamGrad.addColorStop(1, 'rgba(140, 76, 26, 0.08)');
    ctx.strokeStyle = seamGrad;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(0, seamY);
    ctx.lineTo(w, seamY);
    ctx.stroke();

    // Horizontal banana-sheath fibrous striations
    for (let i = 0; i < 68; i++) {
      const y = rng.range(ROAD_Y + 6, h - 6);
      const x0 = rng.range(-40, w - 80);
      const len = rng.range(90, 320);
      ctx.strokeStyle = rng.chance(0.56) ? 'rgba(202, 132, 52, 0.072)' : 'rgba(6, 2, 1, 0.32)';
      ctx.lineWidth = rng.range(0.8, 2.2);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.quadraticCurveTo(x0 + len * 0.5, y + rng.range(-3, 3), x0 + len, y + rng.range(-2, 2));
      ctx.stroke();
    }

    // Subtle overlapping plantain leaf-sheath vertical seams
    for (let x = 35; x < w; x += rng.range(54, 90)) {
      ctx.strokeStyle = 'rgba(182, 108, 40, 0.075)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, ROAD_Y + 4);
      ctx.quadraticCurveTo(x + rng.range(-12, 12), ROAD_Y + 34, x + rng.range(-6, 6), seamY - 3);
      ctx.stroke();
    }

    // Wooden end-cradle brackets (`gawangan`) silhouetted at far bottom corners
    for (const sx of [32, 968]) {
      ctx.fillStyle = '#090401';
      ctx.beginPath();
      ctx.roundRect(sx - 12, ROAD_Y + 58, 24, h - (ROAD_Y + 54), 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(198, 128, 50, 0.15)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(sx - 11, ROAD_Y + 60, 22, h - (ROAD_Y + 58));
    }
    ctx.restore();
  });
}

/* ============================================================================
 * 3. BAKED FLANKING `GUNUNGAN / KAYON` (TREE OF LIFE) PERFORATED SILHOUETTES
 * Classic sinuous Javanese lotus-leaf arch with dense symmetrical filigree!
 * ========================================================================== */

function drawGununganCarved(ctx, height, halfW, leatherColor) {
  ctx.save();

  // Central pointed horn stake planted into the debog
  ctx.fillStyle = leatherColor;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.lineTo(4, -2);
  ctx.lineTo(2.5, 42);
  ctx.lineTo(-2.5, 42);
  ctx.closePath();
  ctx.fill();

  // Iconic sinuous Javanese Gunungan / Kayon leaf-mountain silhouette (graceful lotus-arch spade)
  const H = height;
  const W = halfW;
  ctx.beginPath();
  ctx.moveTo(-W * 0.58, 0);
  ctx.lineTo(W * 0.58, 0);
  ctx.lineTo(W * 0.64, -H * 0.04);
  ctx.lineTo(W * 0.80, -H * 0.055);
  // Broad graceful rounded lower flank rising into sinuous flame-arch spire
  ctx.bezierCurveTo(W * 1.06, -H * 0.16, W * 1.05, -H * 0.36, W * 0.86, -H * 0.50);
  ctx.bezierCurveTo(W * 0.72, -H * 0.61, W * 0.54, -H * 0.73, W * 0.34, -H * 0.83);
  ctx.bezierCurveTo(W * 0.20, -H * 0.90, W * 0.08, -H * 0.95, 0, -H);
  // Mirror left contour
  ctx.bezierCurveTo(-W * 0.08, -H * 0.95, -W * 0.20, -H * 0.90, -W * 0.34, -H * 0.83);
  ctx.bezierCurveTo(-W * 0.54, -H * 0.73, -W * 0.72, -H * 0.61, -W * 0.86, -H * 0.50);
  ctx.bezierCurveTo(-W * 1.05, -H * 0.36, -W * 1.06, -H * 0.16, -W * 0.80, -H * 0.055);
  ctx.lineTo(-W * 0.64, -H * 0.04);
  ctx.closePath();
  ctx.fillStyle = leatherColor;
  ctx.fill();

  // Delicate outer flame-scallop lotus tips kissing the arch perimeter
  for (let i = 1; i <= 9; i++) {
    const f = i / 10;
    const fy = -H * (0.14 + f * 0.76);
    const archW = W * Math.pow(Math.sin((1 - f * 0.88) * Math.PI * 0.62), 0.72) * 0.96;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * archW, fy, 7.5 * (1 - f * 0.45), 3.6 * (1 - f * 0.3), side * (-0.55 - f * 0.35), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle scraped-leather warm translucent edge
  ctx.strokeStyle = 'rgba(155, 84, 28, 0.46)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // ---- PUNCH EXQUISITE SYMMETRICAL `TATAH` FILIGREE PERFORATIONS ----
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.strokeStyle = '#000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Stepped Javanese Temple Gate (`Gapura`) lattice at the base
  const gateW = W * 0.52;
  const gateH = H * 0.19;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4.5, -H * 0.032);
    ctx.lineTo(side * (gateW * 0.44), -H * 0.032);
    ctx.lineTo(side * (gateW * 0.44), -gateH * 0.76);
    ctx.quadraticCurveTo(side * (gateW * 0.25), -gateH * 0.95, side * 4.5, -gateH * 0.84);
    ctx.closePath();
    ctx.fill();

    punchDiamond(ctx, side * (gateW * 0.78), -gateH * 0.45, 6.8, 12.5);
    punchDot(ctx, side * (gateW * 0.78), -gateH * 0.78, 2.8);
    punchTeardrop(ctx, side * (gateW * 1.12), -gateH * 0.52, 16, 4.5, side > 0 ? -0.42 : Math.PI + 0.42);
    punchTeardrop(ctx, side * (gateW * 1.24), -gateH * 0.88, 14, 4.0, side > 0 ? -0.58 : Math.PI + 0.58);
  }

  // Stepped temple roof dentil diamonds
  for (let row = 0; row < 2; row++) {
    const ry = -gateH * 1.05 - row * 11;
    const count = 7 - row * 2;
    for (let i = 0; i < count; i++) {
      const u = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
      punchDiamond(ctx, u * (gateW * (0.74 - row * 0.18)), ry, 4.0, 3.2);
    }
  }

  // 2. Central Sacred Kalpataru (Tree of Life) — symmetrical carved trunk & curling foliage boughs!
  for (let k = 0; k < 6; k++) {
    const sy = lerp(-H * 0.27, -H * 0.84, k / 5.4);
    const sz = lerp(7.2, 4.2, k / 5.4);
    if (k % 2 === 0) {
      punchDiamond(ctx, 0, sy, sz * 0.7, sz * 1.2);
    } else {
      punchKawungCluster(ctx, 0, sy, sz * 1.05);
    }
  }

  const tiers = [
    { frac: 0.34, span: 0.76, r: 14, count: 4 },
    { frac: 0.46, span: 0.70, r: 13, count: 4 },
    { frac: 0.58, span: 0.54, r: 11.5, count: 3 },
    { frac: 0.70, span: 0.38, r: 10, count: 3 },
    { frac: 0.81, span: 0.22, r: 8.5, count: 2 },
  ];

  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti];
    const ty = -H * tier.frac;
    const maxX = W * tier.span;
    for (const side of [-1, 1]) {
      // Sweeping light-channel carving the curved bough
      ctx.lineWidth = lerp(3.6, 2.2, ti / tiers.length);
      ctx.beginPath();
      ctx.moveTo(side * 9, ty + 12);
      ctx.bezierCurveTo(side * maxX * 0.4, ty + 15, side * maxX * 0.68, ty - 10, side * maxX * 0.92, ty - 3);
      ctx.stroke();

      for (let b = 0; b < tier.count; b++) {
        const frac = (b + 0.62) / (tier.count + 0.32);
        const bx = side * maxX * frac;
        const by = ty - 12 - Math.sin(frac * Math.PI) * 12;
        const ang = side > 0 ? -0.45 - frac * 0.35 : Math.PI + 0.45 + frac * 0.35;
        punchTeardrop(ctx, bx, by, tier.r * 1.4, tier.r * 0.4, ang);
        punchDot(ctx, bx - side * 3.5, by + 13, tier.r * 0.18);
      }

      const ux = side * maxX * 0.78;
      const uy = ty + 7;
      punchCrescent(ctx, ux, uy, tier.r * 0.52, 2.6, side > 0 ? -0.5 : Math.PI - 1.9, side > 0 ? 2.1 : Math.PI + 0.6);
      punchDot(ctx, ux, uy, 2.2);
    }
  }

  // 3. Spire Finial (`Mustaka`)
  punchTeardrop(ctx, 0, -H * 0.912, 19, 4.8, -Math.PI * 0.5);
  punchDot(ctx, 0, -H * 0.955, 2.4);
  for (const side of [-1, 1]) {
    punchTeardrop(ctx, side * 10, -H * 0.875, 12, 3.2, side > 0 ? -1.1 : -Math.PI + 1.1);
  }

  // 4. Perimeter lace pinpricks (`mas-masan`)
  for (let i = 1; i < 19; i++) {
    const f = i / 19;
    const by = -H * (0.09 + f * 0.80);
    const envW = W * Math.pow(Math.sin((1 - f * 0.88) * Math.PI * 0.62), 0.72) * 0.86;
    if (envW > 12) {
      for (const side of [-1, 1]) {
        punchDot(ctx, side * envW, by, i % 2 === 0 ? 2.7 : 1.9);
      }
    }
  }

  ctx.restore();
}

function getGununganLayer(renderScale) {
  return bakeLayer('s10_wayang_gunungan_v3', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx) => {
    // Tucked cleanly onto screen margins so luminous golden cotton separates Gunungan from Spectators!
    const leftBuf = createCanvas(Math.round(280 * renderScale), Math.round(560 * renderScale));
    const lctx = leftBuf.getContext('2d');
    lctx.scale(renderScale, renderScale);
    lctx.translate(140, 505);
    drawGununganCarved(lctx, 470, 96, PALETTE.leatherFar);

    const rightBuf = createCanvas(Math.round(300 * renderScale), Math.round(640 * renderScale));
    const rctx = rightBuf.getContext('2d');
    rctx.scale(renderScale, renderScale);
    rctx.translate(150, 585);
    drawGununganCarved(rctx, 555, 106, PALETTE.leatherFar);

    // Subtle softer sepia penumbra since Gunungan stand slightly further behind the cotton screen
    ctx.save();
    ctx.shadowColor = 'rgba(248, 184, 72, 0.38)';
    ctx.shadowBlur = 10;

    ctx.save();
    ctx.translate(18, ROAD_Y + 2);
    ctx.rotate(-0.035);
    ctx.drawImage(leftBuf, -140, -505, 280, 560);
    ctx.restore();

    ctx.save();
    ctx.translate(982, ROAD_Y + 2);
    ctx.rotate(0.035);
    ctx.drawImage(rightBuf, -150, -585, 300, 640);
    ctx.restore();

    ctx.restore();
  });
}

/* ============================================================================
 * 4. DYNAMIC GARUDA-WINGED BRASS OIL LAMP (`BLENCONG`) & WARM FLICKER
 * ========================================================================== */

function drawBlencongLampAndGlow(ctx, globalT, animT, beatPulse) {
  const flicker =
    Math.sin(globalT * 7.3) * 0.45 +
    Math.sin(globalT * 13.7 + 1.2) * 0.3 +
    Math.cos(globalT * 3.9 + 0.4) * 0.25;
  const lampPulse = 1 + flicker * 0.045 + beatPulse * 0.032;

  ctx.save();
  // Breathing golden oil-lamp radiance across the central stage
  const cx = 500 + Math.sin(globalT * 4.1) * 5;
  const cy = 365 + Math.cos(globalT * 5.7) * 3;
  const auraR = 415 * lampPulse;
  const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, auraR);
  glow.addColorStop(0.0, `rgba(255, 246, 204, ${(0.30 + flicker * 0.04).toFixed(3)})`);
  glow.addColorStop(0.32, `rgba(252, 214, 120, ${(0.17 + flicker * 0.025).toFixed(3)})`);
  glow.addColorStop(0.68, 'rgba(232, 148, 48, 0.06)');
  glow.addColorStop(1.0, 'rgba(232, 148, 48, 0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PANEL_SIZE, ROAD_Y + 10);
  ctx.restore();

  // Authentic Javanese Garuda-winged brass `blencong` oil lamp suspended behind the screen!
  const sway = Math.sin(globalT * 1.4) * 0.016;
  ctx.save();
  ctx.translate(500, 0);
  ctx.rotate(sway);

  // Hanging chain & brass hook ring
  ctx.shadowColor = 'rgba(130, 60, 14, 0.36)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = 'rgba(78, 36, 10, 0.44)';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 92);
  ctx.stroke();

  // Sculpted Javanese Garuda-winged oil lamp body (`blencong`) with sweeping upturned wing-tips!
  ctx.fillStyle = 'rgba(72, 32, 9, 0.40)';
  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.quadraticCurveTo(10, 96, 12, 108);
  // Sweeping upturned right Garuda wing
  ctx.bezierCurveTo(32, 108, 56, 98, 72, 82);
  ctx.bezierCurveTo(68, 104, 48, 124, 24, 126);
  // Lower oil reservoir bowl & wick beak spout
  ctx.quadraticCurveTo(14, 142, 0, 146);
  ctx.quadraticCurveTo(-14, 142, -24, 126);
  // Sweeping upturned left Garuda wing
  ctx.bezierCurveTo(-48, 124, -68, 104, -72, 82);
  ctx.bezierCurveTo(-56, 98, -32, 108, -12, 108);
  ctx.quadraticCurveTo(-10, 96, 0, 88);
  ctx.closePath();
  ctx.fill();

  // Bright flickering coconut-oil flame tongue licking UPWARD from the central wick!
  ctx.shadowBlur = 0;
  const flameH = 24 + flicker * 4.5 + beatPulse * 3.5;
  const flameAura = ctx.createRadialGradient(0, 124, 2, 0, 126, 48 * lampPulse);
  flameAura.addColorStop(0.0, 'rgba(255, 253, 232, 0.95)');
  flameAura.addColorStop(0.32, 'rgba(255, 224, 124, 0.52)');
  flameAura.addColorStop(1.0, 'rgba(255, 178, 56, 0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = flameAura;
  ctx.beginPath();
  ctx.arc(0, 125, 48 * lampPulse, 0, Math.PI * 2);
  ctx.fill();

  // Crisp luminous teardrop flame tongue right above oil bowl
  ctx.fillStyle = 'rgba(255, 250, 220, 0.88)';
  ctx.beginPath();
  ctx.moveTo(0, 134);
  ctx.bezierCurveTo(9, 131, 8, 120, Math.sin(globalT * 11) * 2.2, 134 - flameH);
  ctx.bezierCurveTo(-8, 120, -9, 131, 0, 134);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Gentle rising golden lamp-heat dust motes drifting across the warm central beam
  ctx.save();
  const rng = createRng('blencong_motes_v2');
  for (let i = 0; i < 18; i++) {
    const baseX = rng.range(240, 760);
    const speed = rng.range(12, 26);
    const phase = rng.range(0, 100);
    const my = ROAD_Y - 25 - ((animT * speed + phase * 11) % (ROAD_Y - 95));
    const mx = baseX + Math.sin(animT * 1.6 + phase) * 14;
    const rad = rng.range(1.2, 2.7);
    const distCenter = Math.hypot((mx - 500) / 310, (my - 400) / 310);
    const alpha = clamp((1 - distCenter * 0.7) * 0.36, 0, 0.36);
    if (alpha > 0.04) {
      ctx.fillStyle = `rgba(255, 242, 192, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/* ============================================================================
 * 5. TRANSLUCENT BUFFALO-HORN MANIPULATION ROD (`CEMPURIT` / `TUDING`)
 * ========================================================================== */

function drawHornRod(ctx, x0, y0, x1, y1, opts = {}) {
  const {
    tipWidth = 2.8,
    baseWidth = 6.2,
    alpha = 0.94,
    isHero = true,
    showEyelet = true,
  } = opts;

  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Soft outer shadow aura separating shaft from glowing cotton
  ctx.strokeStyle = isHero ? 'rgba(22, 9, 2, 0.48)' : 'rgba(54, 24, 9, 0.24)';
  ctx.lineWidth = (tipWidth + baseWidth) * 0.65 + 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  // Tapered scraped buffalo-horn shaft silhouette
  ctx.fillStyle = isHero ? PALETTE.hornDark : '#3e1e0c';
  ctx.beginPath();
  ctx.moveTo(x0 + nx * (tipWidth * 0.5), y0 + ny * (tipWidth * 0.5));
  ctx.lineTo(x1 + nx * (baseWidth * 0.5), y1 + ny * (baseWidth * 0.5));
  ctx.lineTo(x1 - nx * (baseWidth * 0.5), y1 - ny * (baseWidth * 0.5));
  ctx.lineTo(x0 - nx * (tipWidth * 0.5), y0 - ny * (tipWidth * 0.5));
  ctx.closePath();
  ctx.fill();

  // Translucent backlit honey-amber horn core (glows visibly even over the dark banana trunk!)
  const coreGrad = ctx.createLinearGradient(x0, y0, x1, y1);
  if (isHero) {
    coreGrad.addColorStop(0.0, 'rgba(248, 198, 98, 0.88)');
    coreGrad.addColorStop(0.55, 'rgba(222, 150, 58, 0.82)');
    coreGrad.addColorStop(0.84, 'rgba(186, 114, 42, 0.72)');
    coreGrad.addColorStop(1.0, 'rgba(154, 90, 34, 0.58)');
  } else {
    coreGrad.addColorStop(0.0, 'rgba(224, 156, 66, 0.54)');
    coreGrad.addColorStop(1.0, 'rgba(148, 86, 32, 0.34)');
  }
  ctx.strokeStyle = coreGrad;
  ctx.lineWidth = isHero ? tipWidth * 0.82 : tipWidth * 0.64;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  if (isHero) {
    // Crisp specular edge along lamp-facing side of translucent horn
    ctx.strokeStyle = 'rgba(255, 228, 152, 0.46)';
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * (tipWidth * 0.36), y0 + ny * (tipWidth * 0.36));
    ctx.lineTo(x1 + nx * (baseWidth * 0.34), y1 + ny * (baseWidth * 0.34));
    ctx.stroke();

    // Traditional turned buffalo-horn decorative grip rings (`cincin`) near lower handle
    for (const frac of [0.74, 0.81, 0.88, 0.94]) {
      const rx = lerp(x0, x1, frac);
      const ry = lerp(y0, y1, frac);
      const rw = lerp(tipWidth, baseWidth, frac) * 0.78;
      ctx.strokeStyle = 'rgba(250, 198, 104, 0.62)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(rx - nx * rw, ry - ny * rw);
      ctx.lineTo(rx + nx * rw, ry + ny * rw);
      ctx.stroke();
    }
  }

  // Brass/bone hinge pin & wrapped thread joint right where rod fastens to leather puppet
  if (showEyelet) {
    ctx.fillStyle = isHero ? '#fae090' : 'rgba(235, 178, 84, 0.8)';
    ctx.beginPath();
    ctx.arc(x0, y0, isHero ? 4.5 : 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.leatherHero;
    ctx.beginPath();
    ctx.arc(x0, y0, isHero ? 2.1 : 1.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ============================================================================
 * 6. ARTICULATED WAYANG KULIT SPECTATOR PUPPETS (CLEANLY SEPARATED FROM GUNUNGAN!)
 * ========================================================================== */

function drawWayangSpectator(ctx, spec, animT, qPelicanX, renderScale) {
  const { x, y, facing, style, seed, puppetScale = 0.88 } = spec;
  const dx = qPelicanX - x;
  const dist = Math.abs(dx);

  // Quantized 10fps steps for authentic mechanical puppet-rod reactions
  const stepIdx = Math.floor(animT * 10);
  const stepJitter = Math.sin(stepIdx * 2.7 + seed) * 0.5 + Math.cos(stepIdx * 4.1 + seed) * 0.5;

  // Spectators raise BOTH hinged arms dramatically in stepped amazement across Bar 2!
  const rawExcite = smoothstep(610, 260, dist);
  const linger = facing > 0 ? smoothstep(-10, 520, dx) * 0.86 : smoothstep(10, -520, dx) * 0.86;
  const amaze = clamp(Math.max(rawExcite, linger), 0, 1);

  const beatStep = Math.sin(animT * Math.PI * 2 + seed) * 0.5 + 0.5;
  const liftAmt = clamp(amaze * (0.82 + beatStep * 0.18) + stepJitter * 0.06 * amaze, 0, 1.05);
  const torsoRecoil = -facing * amaze * (0.065 + stepJitter * 0.014);

  const bufW = 320;
  const bufH = 440;
  const originX = 160;
  const originY = 398;
  const buf = getScratchBuffer(`wayang_spec_v2_${seed}`, bufW, bufH, renderScale);
  const pctx = buf.getContext('2d');

  pctx.save();
  pctx.setTransform(1, 0, 0, 1, 0, 0);
  pctx.clearRect(0, 0, buf.width, buf.height);
  pctx.scale(renderScale, renderScale);
  pctx.translate(originX, originY);
  pctx.rotate(torsoRecoil);
  pctx.scale(facing * puppetScale, puppetScale);

  const leather = PALETTE.leatherMid;
  pctx.fillStyle = leather;
  pctx.strokeStyle = leather;
  pctx.lineCap = 'round';
  pctx.lineJoin = 'round';

  // --- A. CLASSIC SLENDER JAVANESE WAYANG PURWA SILHOUETTE ---

  // 1. Ceremonial batik `kain` skirt with graceful S-curved rear train (`ekor kain`)
  pctx.beginPath();
  pctx.moveTo(-24, 0);
  pctx.lineTo(25, 0);
  pctx.lineTo(19, -15);
  pctx.quadraticCurveTo(28, -76, 16, -162);
  pctx.lineTo(-16, -162);
  pctx.bezierCurveTo(-24, -112, -38, -68, -50, -34);
  pctx.quadraticCurveTo(-45, -10, -24, 0);
  pctx.closePath();
  pctx.fill();

  // Flowing front waist sash (`sampur`)
  pctx.beginPath();
  pctx.moveTo(15, -152);
  pctx.bezierCurveTo(42, -124, 48, -78, 38, -28);
  pctx.lineTo(24, -34);
  pctx.bezierCurveTo(30, -76, 24, -114, 9, -144);
  pctx.closePath();
  pctx.fill();

  // 2. Sculpted wasp-waist & broad aristocratic Wayang shoulders
  pctx.beginPath();
  pctx.moveTo(-16, -158);
  pctx.lineTo(16, -158);
  pctx.lineTo(30, -224);
  pctx.quadraticCurveTo(0, -234, -30, -222);
  pctx.closePath();
  pctx.fill();

  // Graceful curved back wing-ornament (`praba`)
  pctx.beginPath();
  pctx.moveTo(-24, -212);
  pctx.bezierCurveTo(-52, -234, -56, -274, -30, -304);
  pctx.bezierCurveTo(-28, -276, -19, -248, -13, -222);
  pctx.closePath();
  pctx.fill();

  // 3. Slender neck + unmistakable sharp Javanese Wayang profile face!
  pctx.beginPath();
  pctx.moveTo(-8, -224);
  pctx.quadraticCurveTo(-7, -244, -4, -256);
  pctx.lineTo(14, -256);
  pctx.quadraticCurveTo(10, -244, 11, -224);
  pctx.closePath();
  pctx.fill();

  pctx.beginPath();
  pctx.moveTo(-10, -254);
  pctx.lineTo(12, -254);
  pctx.lineTo(18, -261); // chin
  pctx.lineTo(16, -267); // lips
  pctx.lineTo(37, -275); // crisp iconic elongated Javanese nose!
  pctx.lineTo(19, -284); // brow
  pctx.lineTo(14, -294);
  pctx.quadraticCurveTo(-6, -299, -17, -284);
  pctx.quadraticCurveTo(-18, -264, -10, -254);
  pctx.closePath();
  pctx.fill();

  // Traditional Javanese Crown / Coiffure
  if (style === 'prince') {
    // Arjuna-style curling `gelung supit urang` (shrimp-claw royal hair coil)
    pctx.beginPath();
    pctx.moveTo(14, -292);
    pctx.bezierCurveTo(11, -320, -16, -340, -44, -332);
    pctx.bezierCurveTo(-65, -325, -66, -290, -44, -280);
    pctx.bezierCurveTo(-30, -274, -24, -292, -34, -302);
    pctx.bezierCurveTo(-40, -309, -32, -317, -22, -311);
    pctx.bezierCurveTo(-13, -305, -18, -285, -14, -276);
    pctx.closePath();
    pctx.fill();
    // Pointed forehead diadem (`jamang`)
    pctx.beginPath();
    pctx.moveTo(12, -292);
    pctx.lineTo(25, -306);
    pctx.lineTo(4, -302);
    pctx.closePath();
    pctx.fill();
  } else {
    // High tiered Javanese court `makuta` pagoda-crown with curling nape ornament
    pctx.beginPath();
    pctx.moveTo(14, -292);
    pctx.lineTo(24, -303);
    pctx.lineTo(11, -305);
    pctx.lineTo(14, -319);
    pctx.lineTo(2, -323);
    pctx.lineTo(-4, -352);
    pctx.lineTo(-14, -324);
    pctx.lineTo(-27, -320);
    pctx.bezierCurveTo(-48, -313, -52, -286, -32, -274);
    pctx.lineTo(-14, -274);
    pctx.closePath();
    pctx.fill();
  }

  // 4. Expressive Hinged Wayang Arms with Classic Angular Javanese Elbow Bend!
  // Front arm: graceful downward-forward elbow bending crisply UPWARD in classical Wayang gesture!
  const fSh = { x: 24, y: -218 };
  const fUpperA = lerp(0.86, 0.24, liftAmt);
  const fForeA = lerp(-0.18, -1.26, liftAmt);
  const fElbow = { x: fSh.x + Math.cos(fUpperA) * 55, y: fSh.y + Math.sin(fUpperA) * 55 };
  const fWrist = { x: fElbow.x + Math.cos(fForeA) * 58, y: fElbow.y + Math.sin(fForeA) * 58 };

  // Rear arm: swings cleanly OUTWARD & UPWARD in silhouette in the luminous space beside Gunungan!
  const bSh = { x: -24, y: -216 };
  const bUpperA = lerp(2.26, 2.84, liftAmt);
  const bForeA = lerp(2.96, 4.24, liftAmt);
  const bElbow = { x: bSh.x + Math.cos(bUpperA) * 48, y: bSh.y + Math.sin(bUpperA) * 48 };
  const bWrist = { x: bElbow.x + Math.cos(bForeA) * 50, y: bElbow.y + Math.sin(bForeA) * 50 };

  const drawWayangArm = (sh, el, wr, handDir) => {
    pctx.lineWidth = 10.2;
    pctx.beginPath();
    pctx.moveTo(sh.x, sh.y);
    pctx.lineTo(el.x, el.y);
    pctx.stroke();

    pctx.lineWidth = 7.4;
    pctx.beginPath();
    pctx.moveTo(el.x, el.y);
    pctx.lineTo(wr.x, wr.y);
    pctx.stroke();

    // Stylized curved Javanese Wayang hand & graceful arched fingers
    const hAng = Math.atan2(wr.y - el.y, wr.x - el.x);
    pctx.save();
    pctx.translate(wr.x, wr.y);
    pctx.rotate(hAng);
    pctx.beginPath();
    pctx.moveTo(0, -3.4);
    pctx.quadraticCurveTo(15, -7.5 * handDir, 26, -11 * handDir);
    pctx.lineTo(16, 0);
    pctx.lineTo(23, 4.5 * handDir);
    pctx.lineTo(9, 4.8);
    pctx.quadraticCurveTo(4, 9.5 * handDir, -2, 4);
    pctx.closePath();
    pctx.fill();
    pctx.restore();
  };

  drawWayangArm(bSh, bElbow, bWrist, -1);
  drawWayangArm(fSh, fElbow, fWrist, 1);

  // --- B. PUNCH JAVANESE `TATAH` FILIGREE PERFORATIONS ---
  pctx.globalCompositeOperation = 'destination-out';
  pctx.fillStyle = '#000';
  pctx.strokeStyle = '#000';

  // Crisp Javanese almond eye slit (`gabahan`)
  punchTeardrop(pctx, 14.5, -279, 9.4, 2.5, 0.14);

  // Crown scrollwork cutouts
  if (style === 'prince') {
    punchCrescent(pctx, -38, -305, 13, 3.2, 0.4, 4.9);
    punchDot(pctx, -38, -305, 3.0);
    punchTeardrop(pctx, -10, -312, 13, 3.4, -0.35);
    punchDot(pctx, 4, -299, 2.4);
  } else {
    punchDiamond(pctx, -4, -328, 4.6, 7.2);
    punchDiamond(pctx, -3, -309, 6.0, 5.0);
    punchCrescent(pctx, -31, -295, 8.2, 2.5, 0.7, 4.6);
    punchDot(pctx, -31, -295, 2.2);
    punchDot(pctx, 6, -298, 2.3);
  }

  // `Praba` wing feathers
  for (let i = 0; i < 4; i++) {
    punchTeardrop(pctx, -31 - Math.sin(i * 0.9) * 8, -234 - i * 16, 12.5 - i * 1.1, 3.0, -1.2 + i * 0.12);
  }

  // Chest necklace (`kalung`), medallion & waist belt (`pending`)
  for (let i = -2; i <= 2; i++) {
    punchDot(pctx, i * 8.2, -212 + Math.abs(i) * 3.2, 2.2);
  }
  punchDiamond(pctx, 0, -190, 6.2, 9.0);
  for (let i = -2; i <= 2; i++) {
    punchDiamond(pctx, i * 6.8, -160, 2.6, 3.4);
  }

  // Batik `kawung` & diagonal lattice on lower `kain`
  for (let row = 0; row < 5; row++) {
    const ry = -130 + row * 25;
    const xMin = lerp(-16, -34, row / 4);
    const xMax = lerp(15, 17, row / 4);
    const cols = row < 2 ? 3 : 4;
    for (let c = 0; c < cols; c++) {
      const rx = lerp(xMin, xMax, c / Math.max(1, cols - 1));
      if ((row + c) % 2 === 0) punchDiamond(pctx, rx, ry, 4.2, 6.0);
      else punchDot(pctx, rx, ry, 2.3);
    }
  }
  for (let s = 0; s < 4; s++) {
    punchTeardrop(pctx, 27 + s * 2.8, -124 + s * 23, 9.5, 2.6, 1.35);
  }

  // Visible brass hinge-pin perforations at shoulders & elbows
  for (const j of [fSh, fElbow, bSh, bElbow]) {
    punchDot(pctx, j.x, j.y, 2.3);
  }

  pctx.restore();

  const toWorld = (lx, ly) => {
    const sx = lx * facing * puppetScale;
    const sy = ly * puppetScale;
    const c = Math.cos(torsoRecoil);
    const s = Math.sin(torsoRecoil);
    return {
      x: x + sx * c - sy * s,
      y: y + sx * s + sy * c,
    };
  };

  const fWristW = toWorld(fWrist.x, fWrist.y);
  const bWristW = toWorld(bWrist.x, bWrist.y);
  const spineW = toWorld(0, -44);

  // Subtle stepped light-rays of Javanese court astonishment above crown in Bar 2!
  if (amaze > 0.45) {
    const headTopW = toWorld(14, -314);
    const rayAlpha = smoothstep(0.45, 0.85, amaze) * (0.48 + beatStep * 0.34);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 236, 160, ${rayAlpha.toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      const a = -Math.PI * 0.5 + facing * 0.34 + k * 0.38;
      ctx.beginPath();
      ctx.moveTo(headTopW.x + Math.cos(a) * 14, headTopW.y + Math.sin(a) * 14);
      ctx.lineTo(headTopW.x + Math.cos(a) * (25 + beatStep * 5), headTopW.y + Math.sin(a) * (25 + beatStep * 5));
      ctx.stroke();
    }
    ctx.restore();
  }

  // Composite perforated spectator with warm backlit rim
  ctx.save();
  ctx.shadowColor = 'rgba(252, 198, 86, 0.48)';
  ctx.shadowBlur = 7;
  ctx.drawImage(buf, x - originX, y - originY, bufW, bufH);
  ctx.restore();

  // Spectator's own visible manipulation rods (`cempurit` + twin `tuding` wrist rods)
  drawHornRod(ctx, spineW.x, spineW.y, x, ROAD_Y + 26, {
    tipWidth: 3.2,
    baseWidth: 4.6,
    alpha: 0.78,
    isHero: false,
    showEyelet: false,
  });
  drawHornRod(ctx, fWristW.x, fWristW.y, fWristW.x + facing * 12 + stepJitter * 3, ROAD_Y + 40, {
    tipWidth: 2.1,
    baseWidth: 3.3,
    alpha: 0.86,
    isHero: false,
    showEyelet: true,
  });
  drawHornRod(ctx, bWristW.x, bWristW.y, bWristW.x - facing * 10 - stepJitter * 2.5, ROAD_Y + 36, {
    tipWidth: 2.0,
    baseWidth: 3.1,
    alpha: 0.82,
    isHero: false,
    showEyelet: true,
  });
}

/* ============================================================================
 * 7. HERO WAYANG KULIT PERFORATED LEATHER PELICAN + BICYCLE + 3 HORN RODS
 * ========================================================================== */

function drawWayangPelicanPuppet(ctx, pose, drawX, drawY, animT, renderScale) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  const stepIdx = Math.floor(animT * 10);
  const twitchA = Math.sin(stepIdx * 2.1) * 4.5 + Math.cos(stepIdx * 3.7) * 2.5;
  const twitchB = Math.cos(stepIdx * 2.9 + 0.7) * 4.2;
  const twitchC = Math.sin(stepIdx * 3.3 + 1.5) * 4.8;

  const bufW = 470;
  const bufH = 410;
  const originX = 220;
  const originY = 358;
  const buf = getScratchBuffer('wayang_pelican_hero_v2', bufW, bufH, renderScale);
  const pctx = buf.getContext('2d');

  pctx.save();
  pctx.setTransform(1, 0, 0, 1, 0, 0);
  pctx.clearRect(0, 0, buf.width, buf.height);
  pctx.scale(renderScale, renderScale);
  pctx.translate(originX, originY);
  pctx.rotate(tilt);
  pctx.scale(scale, scale);
  pctx.lineCap = 'round';
  pctx.lineJoin = 'round';

  const dark = PALETTE.leatherHero;
  pctx.fillStyle = dark;
  pctx.strokeStyle = dark;

  // -------------------------------------------------------------------------
  // PASS 1: UNIFIED BUFFALO-LEATHER SILHOUETTE
  // -------------------------------------------------------------------------

  const drawLeatherWheel = (center) => {
    pctx.save();
    pctx.translate(center.x, center.y);

    // Carved outer leather wheel rim
    pctx.strokeStyle = dark;
    pctx.lineWidth = 8.4;
    pctx.beginPath();
    pctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
    pctx.stroke();

    // Scalloped inner lotus-arch wheel ring + 10 ornate floral spokes
    const spokes = 10;
    pctx.fillStyle = dark;
    for (let i = 0; i < spokes; i++) {
      const a0 = wheelAngle + (i / spokes) * Math.PI * 2;
      const aMid = wheelAngle + ((i + 0.5) / spokes) * Math.PI * 2;
      const a1 = wheelAngle + ((i + 1) / spokes) * Math.PI * 2;

      pctx.beginPath();
      pctx.moveTo(Math.cos(a0) * (r - 4.5), Math.sin(a0) * (r - 4.5));
      pctx.quadraticCurveTo(
        Math.cos(aMid) * (r - 11.2),
        Math.sin(aMid) * (r - 11.2),
        Math.cos(a1) * (r - 4.5),
        Math.sin(a1) * (r - 4.5)
      );
      pctx.lineTo(Math.cos(a1) * (r - 3), Math.sin(a1) * (r - 3));
      pctx.lineTo(Math.cos(a0) * (r - 3), Math.sin(a0) * (r - 3));
      pctx.closePath();
      pctx.fill();

      // Floral petal spoke
      pctx.save();
      pctx.rotate(a0);
      pctx.beginPath();
      pctx.moveTo(7, -1.6);
      pctx.quadraticCurveTo(r * 0.48, -3.9, r - 6, -1.4);
      pctx.lineTo(r - 6, 1.4);
      pctx.quadraticCurveTo(r * 0.48, 3.9, 7, 1.6);
      pctx.closePath();
      pctx.fill();
      pctx.restore();
    }

    // Featured lotus medallion on spoke #0 so 10fps wheel steps snap unmistakably!
    pctx.save();
    pctx.rotate(wheelAngle);
    pctx.beginPath();
    pctx.ellipse(r * 0.56, 0, 7.6, 4.8, 0, 0, Math.PI * 2);
    pctx.fill();
    pctx.restore();

    // Carved hub rosette
    pctx.beginPath();
    pctx.arc(0, 0, 9.2, 0, Math.PI * 2);
    pctx.fill();

    pctx.restore();
  };

  const drawLeatherLeg = (leg, isFar) => {
    pctx.strokeStyle = isFar ? '#241106' : dark;
    pctx.lineWidth = isFar ? 5.2 : 6.0;
    pctx.beginPath();
    pctx.moveTo(leg.root.x, leg.root.y);
    pctx.lineTo(leg.mid.x, leg.mid.y);
    pctx.lineTo(leg.end.x, leg.end.y);
    pctx.stroke();

    pctx.fillStyle = isFar ? '#241106' : dark;
    pctx.beginPath();
    pctx.moveTo(leg.end.x - 6, leg.end.y - 3);
    pctx.lineTo(leg.end.x + 13, leg.end.y + 1);
    pctx.lineTo(leg.end.x + 8, leg.end.y + 6);
    pctx.lineTo(leg.end.x - 7, leg.end.y + 4);
    pctx.closePath();
    pctx.fill();
  };

  // 1. Far leg & far crank
  drawLeatherLeg(pelican.legFar, true);
  pctx.strokeStyle = '#241106';
  pctx.lineWidth = 4.0;
  pctx.beginPath();
  pctx.moveTo(bike.bb.x, bike.bb.y);
  pctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  pctx.stroke();

  // 2. Wheels
  drawLeatherWheel(bike.rearWheel);
  drawLeatherWheel(bike.frontWheel);

  // 3. Carved chainring, chain, diamond bicycle frame & scroll gussets
  pctx.fillStyle = dark;
  pctx.strokeStyle = dark;

  pctx.beginPath();
  pctx.arc(bike.bb.x, bike.bb.y, 13.5, 0, Math.PI * 2);
  pctx.fill();
  pctx.lineWidth = 2.6;
  pctx.beginPath();
  pctx.moveTo(bike.bb.x, bike.bb.y - 11.5);
  pctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 5.5);
  pctx.moveTo(bike.bb.x, bike.bb.y + 11.5);
  pctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 5.5);
  pctx.stroke();

  pctx.lineWidth = 6.2;
  pctx.beginPath();
  pctx.moveTo(bike.rearWheel.x, bike.rearWheel.y);
  pctx.lineTo(bike.bb.x, bike.bb.y);
  pctx.lineTo(bike.seatCluster.x, bike.seatCluster.y);
  pctx.lineTo(bike.rearWheel.x, bike.rearWheel.y);
  pctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  pctx.lineTo(bike.headTop.x, bike.headTop.y);
  pctx.lineTo(bike.headBottom.x, bike.headBottom.y);
  pctx.lineTo(bike.bb.x, bike.bb.y);
  pctx.moveTo(bike.headTop.x, bike.headTop.y);
  pctx.lineTo(bike.frontWheel.x, bike.frontWheel.y);
  pctx.stroke();

  // Head-tube & seat-cluster ornate Javanese scroll gussets
  pctx.beginPath();
  pctx.moveTo(bike.headTop.x - 19, bike.headTop.y - 2);
  pctx.lineTo(bike.headTop.x + 2, bike.headTop.y - 1);
  pctx.lineTo(bike.headBottom.x, bike.headBottom.y + 4);
  pctx.lineTo(bike.headBottom.x - 16, bike.headBottom.y + 14);
  pctx.quadraticCurveTo(bike.headTop.x - 10, bike.headTop.y + 10, bike.headTop.x - 19, bike.headTop.y - 2);
  pctx.closePath();
  pctx.fill();

  pctx.beginPath();
  pctx.moveTo(bike.seatCluster.x - 3, bike.seatCluster.y);
  pctx.lineTo(bike.seatCluster.x + 16, bike.seatCluster.y - 1);
  pctx.lineTo(bike.seatCluster.x + 4, bike.seatCluster.y + 16);
  pctx.closePath();
  pctx.fill();

  // Rear curved mudguard scroll hugging rear wheel
  pctx.lineWidth = 4.2;
  pctx.beginPath();
  pctx.arc(bike.rearWheel.x, bike.rearWheel.y, r + 5.5, Math.PI * 1.12, Math.PI * 1.72);
  pctx.stroke();

  // Seatpost, saddle, stem, handlebars & lotus brass bell
  pctx.lineWidth = 4.6;
  pctx.beginPath();
  pctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  pctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  pctx.moveTo(bike.headTop.x, bike.headTop.y);
  pctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  pctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 6, bike.handleGrip.x, bike.handleGrip.y);
  pctx.stroke();

  pctx.beginPath();
  pctx.ellipse(bike.saddle.x, bike.saddle.y, 17, 6.2, -0.08, 0, Math.PI * 2);
  pctx.fill();

  pctx.beginPath();
  pctx.arc(bike.bell.x, bike.bell.y - 1, 6.0, Math.PI, 0);
  pctx.closePath();
  pctx.fill();

  // 4. Far wing
  pctx.lineWidth = 5.4;
  pctx.beginPath();
  pctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  pctx.quadraticCurveTo(pelican.wingFar.mid.x, pelican.wingFar.mid.y + 7, pelican.wingFar.end.x, pelican.wingFar.end.y);
  pctx.stroke();

  // 5. Ornate Flame-Scroll Tail Plumes + Plump Torso
  pctx.beginPath();
  pctx.moveTo(pelican.tailBase.x + 10, pelican.tailBase.y - 12);
  pctx.quadraticCurveTo(pelican.tailTip.x - 11, pelican.tailTip.y - 16, pelican.tailTip.x - 8, pelican.tailTip.y - 4);
  pctx.quadraticCurveTo(pelican.tailTip.x + 4, pelican.tailTip.y + 2, pelican.tailTip.x - 2, pelican.tailTip.y + 11);
  pctx.quadraticCurveTo(pelican.tailTip.x + 10, pelican.tailTip.y + 18, pelican.tailBase.x + 6, pelican.tailBase.y + 14);
  pctx.closePath();
  pctx.fill();

  pctx.beginPath();
  pctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  pctx.bezierCurveTo(
    pelican.tailBase.x + 10,
    pelican.chest.y - 30,
    pelican.chest.x + 14,
    pelican.chest.y - 24,
    pelican.chest.x + 20,
    pelican.chest.y + 2
  );
  pctx.bezierCurveTo(
    pelican.chest.x + 14,
    pelican.hip.y + 15,
    pelican.hip.x - 15,
    pelican.hip.y + 13,
    pelican.tailBase.x + 2,
    pelican.tailBase.y
  );
  pctx.closePath();
  pctx.fill();

  // 6. Graceful S-Curved Neck
  pctx.beginPath();
  pctx.moveTo(pelican.neckBase.x - 9, pelican.neckBase.y + 6);
  pctx.bezierCurveTo(
    pelican.neckMid.x - 16,
    pelican.neckMid.y + 6,
    pelican.head.x - 16,
    pelican.head.y + 12,
    pelican.head.x - 10,
    pelican.head.y + 1
  );
  pctx.lineTo(pelican.head.x + 10, pelican.head.y + 3);
  pctx.bezierCurveTo(
    pelican.head.x + 5,
    pelican.head.y + 19,
    pelican.neckMid.x + 8,
    pelican.neckMid.y + 9,
    pelican.neckBase.x + 11,
    pelican.neckBase.y + 5
  );
  pctx.closePath();
  pctx.fill();

  // 7. Signature Gular Pouch & Long Hooked Bill
  pctx.beginPath();
  pctx.moveTo(pelican.beakLowBase.x - 2, pelican.beakLowBase.y + 1);
  pctx.bezierCurveTo(
    pelican.pouchCtrl1.x - 2,
    pelican.pouchCtrl1.y + 5,
    pelican.pouchCtrl2.x + 2,
    pelican.pouchCtrl2.y + 4,
    pelican.beakLowTip.x + 1,
    pelican.beakLowTip.y + 1
  );
  pctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 7);
  pctx.closePath();
  pctx.fill();

  pctx.beginPath();
  pctx.moveTo(pelican.beakTopBase.x - 2, pelican.beakTopBase.y - 1);
  pctx.quadraticCurveTo(
    (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
    pelican.beakTopBase.y - 4.5,
    pelican.beakTip.x + 3,
    pelican.beakTip.y - 0.5
  );
  pctx.lineTo(pelican.beakHook.x + 2.5, pelican.beakHook.y + 2.8);
  pctx.lineTo(pelican.beakTip.x - 5, pelican.beakTip.y + 5);
  pctx.lineTo(pelican.beakLowBase.x + 2, pelican.beakLowBase.y - 5);
  pctx.closePath();
  pctx.fill();

  // 8. Noble Head + Sleek Regal Curved Javanese Royal Crown Crest (`Makuta / Gelung`)
  const hx = pelican.head.x;
  const hy = pelican.head.y;
  pctx.beginPath();
  pctx.arc(hx, hy, 15.8, 0, Math.PI * 2);
  pctx.fill();

  // Refined royal Javanese `makuta` spire + curling `gelung` nape scroll atop pelican's head!
  pctx.beginPath();
  pctx.moveTo(hx + 10, hy - 10);
  pctx.lineTo(hx + 17, hy - 20); // crisp diadem point
  pctx.lineTo(hx + 6, hy - 19);
  pctx.lineTo(hx + 2, hy - 36); // regal upturned flame finial!
  pctx.bezierCurveTo(hx - 6, hy - 31, hx - 16, hy - 34, hx - 26, hy - 27);
  pctx.bezierCurveTo(hx - 37, hy - 20, hx - 35, hy - 7, hx - 20, hy - 4);
  pctx.quadraticCurveTo(hx - 29, hy + 4, hx - 18, hy + 8);
  pctx.quadraticCurveTo(hx - 10, hy + 7, hx - 9, hy - 4);
  pctx.closePath();
  pctx.fill();

  // 9. Sculpted Near Wing
  pctx.beginPath();
  pctx.moveTo(pelican.wingNear.root.x - 21, pelican.wingNear.root.y + 4);
  pctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 16,
    pelican.wingNear.mid.y + 19,
    pelican.wingNear.end.x + 3,
    pelican.wingNear.end.y + 4
  );
  pctx.lineTo(pelican.wingNear.end.x + 5, pelican.wingNear.end.y - 5);
  pctx.quadraticCurveTo(
    pelican.wingNear.root.x + 8,
    pelican.wingNear.root.y - 14,
    pelican.wingNear.root.x - 21,
    pelican.wingNear.root.y + 4
  );
  pctx.closePath();
  pctx.fill();

  // 10. Near leg, crank & carved pedal
  drawLeatherLeg(pelican.legNear, false);
  pctx.strokeStyle = dark;
  pctx.lineWidth = 4.4;
  pctx.beginPath();
  pctx.moveTo(bike.bb.x, bike.bb.y);
  pctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  pctx.stroke();
  pctx.fillStyle = dark;
  pctx.fillRect(bike.pedalNear.x - 7, bike.pedalNear.y - 2.6, 14, 5.2);

  // -------------------------------------------------------------------------
  // PASS 2: FINE SURAKARTA-GRADE `TATAH` PERFORATIONS (destination-out!)
  // -------------------------------------------------------------------------
  pctx.globalCompositeOperation = 'destination-out';
  pctx.fillStyle = '#000';
  pctx.strokeStyle = '#000';
  pctx.lineCap = 'round';

  // A. Sleek Regal Javanese Almond Eye (`Gabahan`) — refined proportions keeping strong pelican head!
  punchTeardrop(pctx, pelican.eye.x + 0.5, pelican.eye.y, 8.8, 2.9, -0.06);
  punchDot(pctx, pelican.eye.x - 3.5, pelican.eye.y - 5.8, 1.25);
  punchDot(pctx, pelican.eye.x + 1.0, pelican.eye.y - 6.4, 1.35);
  punchDot(pctx, pelican.eye.x + 5.2, pelican.eye.y - 5.4, 1.2);

  // B. Jewel-like Royal Crown Filigree (smaller delicate cutouts so crown reads crisply!)
  punchDiamond(pctx, hx + 0.5, hy - 22, 2.8, 4.4, -0.15);
  punchCrescent(pctx, hx - 18, hy - 16, 6.2, 2.2, 0.5, 4.5);
  punchDot(pctx, hx - 18, hy - 16, 1.85);
  punchDot(pctx, hx - 8, hy - 24, 1.7);
  punchDot(pctx, hx - 17, hy + 2, 1.7);
  punchDot(pctx, hx + 10, hy - 15.5, 1.45);

  // C. Upper Hooked Bill — crisp linear rhythm of carved diamonds & pinpricks
  for (let i = 0; i < 6; i++) {
    const f = 0.14 + i * 0.14;
    const bx = lerp(pelican.beakTopBase.x, pelican.beakTip.x, f);
    const by = lerp(pelican.beakTopBase.y + 3.2, pelican.beakTip.y + 1.2, f) - Math.sin(f * Math.PI) * 1.4;
    if (i % 2 === 0) punchDiamond(pctx, bx, by, 3.2, 1.85, 0.05);
    else punchDot(pctx, bx, by, 1.65);
  }

  // D. Signature Gular Pouch — crisp bill-split slit + diamond/kawung/scroll lacework!
  pctx.lineWidth = 1.9;
  pctx.beginPath();
  pctx.moveTo(pelican.beakLowBase.x + 6, pelican.beakLowBase.y - 3.5);
  pctx.quadraticCurveTo(
    (pelican.beakLowBase.x + pelican.beakLowTip.x) * 0.5,
    pelican.beakLowBase.y - 1.5 + pose.beakOpen * 3,
    pelican.beakLowTip.x - 5,
    pelican.beakLowTip.y - 1
  );
  pctx.stroke();

  const pStart = { x: pelican.beakLowBase.x + 8, y: pelican.beakLowBase.y + 4 };
  const pEnd = { x: pelican.beakLowTip.x - 8, y: pelican.beakLowTip.y + 2 };
  const pouchMidY = (pelican.pouchCtrl1.y + pelican.pouchCtrl2.y) * 0.5 - 6;
  for (let i = 0; i < 6; i++) {
    const f = (i + 0.6) / 6.4;
    const px = lerp(pStart.x, pEnd.x, f);
    const py = lerp(pStart.y, pEnd.y, f) + Math.sin(f * Math.PI) * 4.5;
    punchDot(pctx, px, py, 1.75);
  }
  const pouchMidX = (pStart.x + pEnd.x) * 0.46;
  punchDiamond(pctx, pouchMidX - 14, pouchMidY - 1.5, 4.2, 5.2, -0.18);
  punchKawungCluster(pctx, pouchMidX + 1.5, pouchMidY + 1.2, 5.4);
  punchDiamond(pctx, pouchMidX + 16.5, pouchMidY - 1.5, 4.0, 4.6, 0.22);
  punchTeardrop(pctx, pStart.x + 4, pouchMidY - 4, 8.6, 2.6, 0.55);
  punchTeardrop(pctx, pEnd.x - 4, pouchMidY - 5, 8.2, 2.3, -0.45);

  // E. Graceful S-Neck — beaded Javanese necklace (`kalung`) perforations
  for (let i = 0; i < 6; i++) {
    const f = (i + 0.5) / 6.2;
    const inv = 1 - f;
    const nx =
      inv * inv * (pelican.head.x - 1) +
      2 * inv * f * (pelican.neckMid.x - 4) +
      f * f * (pelican.neckBase.x + 1);
    const ny =
      inv * inv * (pelican.head.y + 13) +
      2 * inv * f * (pelican.neckMid.y + 7) +
      f * f * (pelican.neckBase.y + 4);
    if (i % 2 === 0) punchDiamond(pctx, nx, ny, 2.9, 3.8, -0.15);
    else punchDot(pctx, nx, ny, 1.9);
  }

  // F. Pelican Torso & Wing — delicate carved separation line + radiating feather teardrops!
  const torsoCx = (pelican.tailBase.x + pelican.chest.x) * 0.5 + 10;
  const torsoCy = (pelican.chest.y + pelican.hip.y) * 0.5 + 2;

  punchKawungCluster(pctx, pelican.chest.x + 6, pelican.chest.y + 3, 5.8);
  punchDiamond(pctx, torsoCx + 10, torsoCy + 11, 4.0, 3.0, -0.15);
  punchDiamond(pctx, torsoCx - 2, torsoCy + 13, 3.8, 3.0, 0.08);
  punchDiamond(pctx, torsoCx - 14, torsoCy + 11, 3.6, 2.8, 0.22);
  punchDot(pctx, pelican.chest.x + 12, pelican.chest.y - 8, 1.9);
  punchDot(pctx, pelican.chest.x + 2, pelican.chest.y - 11, 2.0);

  const wrx = pelican.wingNear.root.x;
  const wry = pelican.wingNear.root.y;
  const wmx = pelican.wingNear.mid.x;
  const wmy = pelican.wingNear.mid.y;
  const wex = pelican.wingNear.end.x;
  const wey = pelican.wingNear.end.y;

  // Fine carved light-seam tracing upper edge of wing so wing separates crisply from torso!
  pctx.lineWidth = 1.65;
  pctx.beginPath();
  pctx.moveTo(wrx - 16, wry + 2);
  pctx.quadraticCurveTo(wrx + 2, wry - 8, wmx + 2, wmy - 3);
  pctx.stroke();

  punchCrescent(pctx, wrx - 5, wry + 2, 5.0, 2.1, 0.4, 4.8);
  punchDot(pctx, wrx - 5, wry + 2, 1.6);

  const wingAng = Math.atan2(wey - wry, wex - wrx);
  for (let i = 0; i < 4; i++) {
    const f = 0.24 + i * 0.21;
    const fx = lerp(wrx - 6, wex - 4, f);
    const fy = lerp(wry + 6, wey + 2, f) + Math.sin(f * Math.PI) * 3.5;
    punchTeardrop(pctx, fx, fy, 10.2 - i * 1.1, 2.4, wingAng + 0.14);
    punchDot(pctx, fx + 1, fy - 5.8, 1.45);
  }
  for (let i = 0; i < 3; i++) {
    const fx = lerp(wrx - 13, wmx - 2, i / 2.2);
    const fy = lerp(wry + 10, wmy + 11, i / 2.2);
    punchDiamond(pctx, fx, fy, 3.0, 2.1, wingAng + 0.35);
  }

  // G. Ornate Tail Plumes
  const tailAng = Math.atan2(pelican.tailTip.y - pelican.tailBase.y, pelican.tailTip.x - pelican.tailBase.x);
  punchTeardrop(
    pctx,
    lerp(pelican.tailBase.x, pelican.tailTip.x, 0.56),
    lerp(pelican.tailBase.y, pelican.tailTip.y, 0.56) - 2,
    12,
    2.8,
    tailAng
  );
  punchTeardrop(
    pctx,
    lerp(pelican.tailBase.x, pelican.tailTip.x, 0.48),
    lerp(pelican.tailBase.y, pelican.tailTip.y, 0.48) + 6,
    10,
    2.4,
    tailAng - 0.3
  );
  punchDot(pctx, pelican.tailBase.x - 2, pelican.tailBase.y + 1, 2.0);

  // H. Ornate Wheel Rim Pinpricks, Hub Rosette, Chainring & Frame Filigree!
  for (const center of [bike.rearWheel, bike.frontWheel]) {
    pctx.save();
    pctx.translate(center.x, center.y);
    const rimDots = 20;
    for (let i = 0; i < rimDots; i++) {
      const a = wheelAngle + (i / rimDots) * Math.PI * 2;
      punchDot(pctx, Math.cos(a) * (r - 1.5), Math.sin(a) * (r - 1.5), i % 2 === 0 ? 1.75 : 1.2);
    }
    for (let i = 0; i < 10; i++) {
      const a = wheelAngle + (i / 10) * Math.PI * 2;
      punchDiamond(pctx, Math.cos(a) * (r * 0.48), Math.sin(a) * (r * 0.48), 2.8, 1.4, a);
    }
    // Distinct diamond aperture inside the rotating lotus wheel marker!
    pctx.save();
    pctx.rotate(wheelAngle);
    punchDiamond(pctx, r * 0.56, 0, 3.8, 2.3, 0);
    pctx.restore();

    punchDot(pctx, 0, 0, 2.8);
    for (let p = 0; p < 5; p++) {
      const a = wheelAngle + (p / 5) * Math.PI * 2;
      punchDot(pctx, Math.cos(a) * 6.0, Math.sin(a) * 6.0, 1.35);
    }
    pctx.restore();
  }

  // Pierced chainring flower (rotating with quantized pedalAngle!)
  pctx.save();
  pctx.translate(bike.bb.x, bike.bb.y);
  for (let i = 0; i < 5; i++) {
    const a = pose.pedalAngle + (i / 5) * Math.PI * 2;
    punchTeardrop(pctx, Math.cos(a) * 7.8, Math.sin(a) * 7.8, 5.2, 2.3, a);
  }
  punchDot(pctx, 0, 0, 2.4);
  pctx.restore();

  // Frame gussets, top-tube pinpricks, saddle dots & knee hinge rivet
  punchDiamond(pctx, bike.headTop.x - 8, bike.headTop.y + 8, 4.0, 4.8, -0.35);
  punchDiamond(pctx, bike.seatCluster.x + 5, bike.seatCluster.y + 5, 2.6, 3.2, 0.35);
  for (const f of [0.35, 0.52, 0.68]) {
    punchDot(pctx, lerp(bike.seatCluster.x, bike.headTop.x, f), lerp(bike.seatCluster.y, bike.headTop.y, f), 1.35);
    punchDot(pctx, lerp(bike.bb.x, bike.headBottom.x, f), lerp(bike.bb.y, bike.headBottom.y, f), 1.35);
  }
  punchDot(pctx, bike.saddle.x - 6, bike.saddle.y, 1.55);
  punchDot(pctx, bike.saddle.x + 2, bike.saddle.y, 1.65);
  punchDot(pctx, bike.saddle.x + 9, bike.saddle.y - 0.5, 1.35);
  punchDot(pctx, pelican.legNear.mid.x, pelican.legNear.mid.y, 1.75);

  // Restore crisp dark leather pupil suspended inside the punched almond eye
  pctx.globalCompositeOperation = 'source-over';
  pctx.fillStyle = dark;
  pctx.beginPath();
  pctx.arc(pelican.eye.x + 1.0, pelican.eye.y - 0.1, 1.75, 0, Math.PI * 2);
  pctx.fill();

  // Subtle scraped-leather warm amber hide sheen
  pctx.globalCompositeOperation = 'source-atop';
  const hideSheen = pctx.createRadialGradient(
    pelican.chest.x + 10,
    pelican.chest.y - 20,
    12,
    pelican.chest.x,
    pelican.chest.y + 20,
    185
  );
  hideSheen.addColorStop(0.0, 'rgba(145, 70, 22, 0.28)');
  hideSheen.addColorStop(0.55, 'rgba(66, 28, 9, 0.16)');
  hideSheen.addColorStop(1.0, 'rgba(18, 8, 3, 0.08)');
  pctx.fillStyle = hideSheen;
  pctx.fillRect(-165, -265, 370, 310);

  pctx.restore();

  // -------------------------------------------------------------------------
  // COMPOSITE HERO PERFORATED PELICAN PUPPET WITH GOLDEN OIL-LAMP RIM HALO
  // -------------------------------------------------------------------------
  const baseY = drawY + jumpY;

  ctx.save();
  ctx.fillStyle = 'rgba(12, 5, 1, 0.44)';
  ctx.beginPath();
  ctx.ellipse(drawX, ROAD_Y + 3, 94, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'rgba(255, 214, 98, 0.78)';
  ctx.shadowBlur = 9;
  ctx.drawImage(buf, drawX - originX, baseY - originY, bufW, bufH);
  ctx.restore();

  // -------------------------------------------------------------------------
  // 3 DISTINCT, CLEARLY VISIBLE TRANSLUCENT BUFFALO-HORN MANIPULATION RODS (`CEMPURIT`)
  // Gracefully fanned so all 3 rods read unmistakably from puppet joint down past `debog`!
  // -------------------------------------------------------------------------
  const rigToPanel = (pt) => {
    const sx = pt.x * scale;
    const sy = pt.y * scale;
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    return {
      x: drawX + sx * c - sy * s,
      y: baseY + sx * s + sy * c,
    };
  };

  // Rod 3: Rear wheel hub
  const rearHubJoint = rigToPanel(bike.rearWheel);
  // Rod 1: Pelican throat / wing-chest joint
  const throatJoint = rigToPanel({
    x: lerp(pelican.wingNear.root.x, pelican.neckBase.x, 0.48),
    y: lerp(pelican.wingNear.root.y + 6, pelican.neckBase.y + 8, 0.5),
  });
  // Rod 2: Bicycle handlebar stem / head-tube joint
  const stemJoint = rigToPanel({
    x: lerp(bike.headTop.x, bike.stemTop.x, 0.52),
    y: lerp(bike.headTop.y, bike.stemTop.y, 0.52),
  });

  const rearBaseX = rearHubJoint.x - 42 + twitchC;
  const throatBaseX = throatJoint.x - 6 + twitchA;
  const stemBaseX = stemJoint.x + 54 + twitchB;

  drawHornRod(ctx, rearHubJoint.x, rearHubJoint.y, rearBaseX, PANEL_SIZE + 14, {
    tipWidth: 3.1,
    baseWidth: 6.6,
    alpha: 0.94,
    isHero: true,
    showEyelet: true,
  });

  drawHornRod(ctx, throatJoint.x, throatJoint.y, throatBaseX, PANEL_SIZE + 14, {
    tipWidth: 3.5,
    baseWidth: 7.4,
    alpha: 0.96,
    isHero: true,
    showEyelet: true,
  });

  drawHornRod(ctx, stemJoint.x, stemJoint.y, stemBaseX, PANEL_SIZE + 14, {
    tipWidth: 3.1,
    baseWidth: 6.6,
    alpha: 0.94,
    isHero: true,
    showEyelet: true,
  });
}

/* ============================================================================
 * 8. TOP-LEFT DARK FILIGREE WAYANG-STYLED ERA TITLE CARD
 * ========================================================================== */

function drawWayangTitleCard(ctx, meta, localT) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const x = 36;
  const y = 32;
  const padX = 26;
  const padY = 15;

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

  const cardW = Math.max(cnW + 64, enW + 50, eraW + 50) + padX * 2;
  const cardH = 108;
  const slideX = (1 - fadeIn) * -14;

  ctx.translate(x + slideX, y);

  ctx.save();
  ctx.shadowColor = 'rgba(252, 202, 88, 0.42)';
  ctx.shadowBlur = 13;

  const c = 10;
  ctx.beginPath();
  ctx.moveTo(c, 0);
  ctx.lineTo(cardW - c, 0);
  ctx.lineTo(cardW, c);
  ctx.lineTo(cardW, cardH - c);
  ctx.lineTo(cardW - c, cardH);
  ctx.lineTo(c, cardH);
  ctx.lineTo(0, cardH - c);
  ctx.lineTo(0, c);
  ctx.closePath();

  const plaqueGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  plaqueGrad.addColorStop(0, 'rgba(22, 10, 4, 0.93)');
  plaqueGrad.addColorStop(0.55, 'rgba(38, 17, 6, 0.91)');
  plaqueGrad.addColorStop(1, 'rgba(18, 8, 3, 0.93)');
  ctx.fillStyle = plaqueGrad;
  ctx.fill();
  ctx.restore();

  // Warm-gold double Wayang border
  ctx.strokeStyle = 'rgba(240, 188, 86, 0.84)';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(c, 0);
  ctx.lineTo(cardW - c, 0);
  ctx.lineTo(cardW, c);
  ctx.lineTo(cardW, cardH - c);
  ctx.lineTo(cardW - c, cardH);
  ctx.lineTo(c, cardH);
  ctx.lineTo(0, cardH - c);
  ctx.lineTo(0, c);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(248, 210, 122, 0.36)';
  ctx.lineWidth = 1.0;
  ctx.strokeRect(6, 6, cardW - 12, cardH - 12);

  // Carved-gold filigree diamond flourishes
  ctx.fillStyle = PALETTE.lampBright;
  for (const [fx, fy] of [
    [12, 12],
    [cardW - 12, 12],
    [12, cardH - 12],
    [cardW - 12, cardH - 12],
  ]) {
    punchDiamond(ctx, fx, fy, 3.8, 3.8);
  }
  ctx.fillStyle = 'rgba(246, 198, 96, 0.92)';
  ctx.fillRect(0, c + 4, 5.5, cardH - (c + 4) * 2);
  punchDiamond(ctx, cardW - 14, cardH * 0.5, 4.4, 6.6);
  punchDot(ctx, cardW - 14, cardH * 0.5 - 14, 1.9);
  punchDot(ctx, cardW - 14, cardH * 0.5 + 14, 1.9);

  // Crisp warm-gold typography
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  ctx.font = '700 16px "Menlo", monospace';
  ctx.fillStyle = PALETTE.lampBright;
  ctx.fillText(String(meta.index).padStart(2, '0'), padX, padY + 9);

  ctx.font = cnFont;
  ctx.fillStyle = PALETTE.titleGold;
  ctx.fillText(meta.cn, padX + 35, padY);

  ctx.font = enFont;
  ctx.fillStyle = PALETTE.titleAmber;
  ctx.fillText(meta.en, padX + 35, padY + 41);

  ctx.font = eraFont;
  ctx.fillStyle = 'rgba(238, 190, 102, 0.92)';
  ctx.fillText(meta.era, padX + 35, padY + 66);

  ctx.restore();
}

/* ============================================================================
 * SCENE 10 MAIN RENDER ENTRY
 * ========================================================================== */

// Cleanly separated from the flanking Gunungan (x=18 & x=982) with luminous golden cotton space!
const SPECTATORS = [
  { x: 168, y: ROAD_Y + 2, facing: 1, style: 'prince', puppetScale: 0.87, seed: 101 },
  { x: 834, y: ROAD_Y + 2, facing: -1, style: 'courtier', puppetScale: 0.87, seed: 102 },
];

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, effectiveScale, beat } = env;
    const scale = effectiveScale || renderScale || 1;

    // RETRO STEPPED TIME QUANTIZATION (10 fps!) for ALL internal puppet/wheel/rod/spectator motion!
    const qFps = META.quantizeFps || 10;
    const animT = quantizeTime(globalT, qFps);
    const stepIdx = Math.floor(globalT * qFps);

    // 1. Baked warm woven cotton shadow screen (`kelir`)
    const kelir = getKelirLayer(renderScale);
    ctx.drawImage(kelir, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Dynamic flickering Garuda-winged oil lamp (`blencong`) + rising warm motes
    drawBlencongLampAndGlow(ctx, globalT, animT, beat.beatPulse);

    // 3. Baked flanking perforated Tree of Life (`Gunungan / Kayon`) silhouettes
    const gunungan = getGununganLayer(renderScale);
    ctx.drawImage(gunungan, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // Quantized interior puppet X hitch (blends smoothly to exact `pelicanLocalX` at x=0 and x=1000
    // so frame crossings into neighboring panels stay 100% seamless!)
    const qPelicanLocalX = getPelicanWorldX(animT) - META.worldX0;
    const interior = smoothstep(55, 165, pelicanLocalX) * smoothstep(945, 835, pelicanLocalX);
    const puppetX = lerp(pelicanLocalX, qPelicanLocalX, interior * 0.55);

    // 4. Two traditional Javanese Wayang Kulit spectator puppets raising hinged rod-arms at 10fps
    for (const spec of SPECTATORS) {
      drawWayangSpectator(ctx, spec, animT, puppetX, scale);
    }

    // 5. Baked dark banana-trunk stage beam (`debog`, ROAD_Y = 790..1000)
    const debog = getDebogLayer(renderScale);
    ctx.drawImage(debog, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 6. Hero Javanese Wayang Kulit perforated leather Pelican + Bicycle + 3 visible horn rods!
    const bar2Focus = smoothstep(1.8, 2.35, localT) * smoothstep(4.2, 3.65, localT);
    const qBeatPhase = ((animT * 2) % 1 + 1) % 1;
    const qBeatKick = Math.pow(1 - qBeatPhase, 2.4);
    const stepRock = (Math.sin(stepIdx * 1.9) * 0.016 + Math.cos(stepIdx * 3.1) * 0.01) * interior;
    const stepLift = -(Math.abs(Math.sin(stepIdx * 1.6)) * 2.6 + qBeatKick * 3.2 * bar2Focus) * interior;

    const pose = computePelicanPose(animT, {
      scale: 1.24,
      worldDistance: animT * BASE_WORLD_SPEED,
      tilt: stepRock,
      jumpY: stepLift,
      headNod: -qBeatKick * 0.65 * bar2Focus,
      beakOpen: qBeatKick * 0.45 * bar2Focus,
    });

    drawWayangPelicanPuppet(ctx, pose, puppetX, ROAD_Y, animT, scale);

    // 7. Soft upper smoky edge shadow
    ctx.save();
    const topVignette = ctx.createLinearGradient(0, 0, 0, 72);
    topVignette.addColorStop(0, 'rgba(22, 9, 3, 0.34)');
    topVignette.addColorStop(1, 'rgba(22, 9, 3, 0)');
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, PANEL_SIZE, 72);
    ctx.restore();

    // 8. Top-left dark filigree Wayang-styled Era Title Card
    drawWayangTitleCard(ctx, META, localT);
  },
};
