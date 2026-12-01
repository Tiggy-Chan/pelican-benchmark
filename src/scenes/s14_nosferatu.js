/**
 * Scene 14: 《诺斯费拉图》 · Nosferatu (1922, German Expressionist Silent Cinema)
 * Time span: 83.0 – 89.0 s (3 bars @ 120 BPM)
 *
 * Authentic 1922 F.W. Murnau silent-film silver-gelatin / warm sepia chiaroscuro interior:
 * a towering weathered Gothic castle staircase wall slashed by atmospheric diagonal moonlight
 * from a recessed pointed-arch barred window, flanked by a weathered moonlit oak landing door
 * and raked by a flickering low-left stairwell candle.
 *
 * CORE GAG: No physical pelican appears — ONLY its menacingly stretched, pitch-black
 * German Expressionist wall shadow creeps steadily up the diagonal stone staircase wall,
 * pedaling a spindly spoked cruiser bicycle (complete with handlebar bell, swinging gular pouch,
 * spiky Orlok crest wisps, and spindly handlebar-gripping feather talons) with 100% continuous
 * skeletal kinematics from `computePelicanPose`.
 *
 * SPECIAL 14 → 15 TRANSITION (`env.electricPulse`, peaking at t = 89.0 s):
 * As the shadow descends the right return stairs toward ROAD_Y = 790, crackling CRT
 * phosphor-green oscilloscope vector lines ignite along its silhouette contour and leap
 * across the right picture frame into Scene 15!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createCanvas,
  createRng,
  drawFilmGrain,
  fbm2D,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[13];

const PALETTE = {
  highlightCream: '#e3d8bc',
  litPlaster: '#c7ba9a',
  midPlaster: '#9a8e74',
  mottledWall: '#7f745d',
  shadowStone: '#3c362b',
  deepStone: '#211d17',
  pitchShadow: '#0d0c0a',
  voidBlack: '#070605',
  electricCore: '#dcffea',
  electricMain: '#42ff84',
  electricBloom: '#19c458',
};

// Balanced Gothic staircase geometry (seamlessly aligned to ROAD_Y = 790 at x = 0 and x = 1000)
const STAIR = {
  climbStartX: 58,
  climbEndX: 608,
  landingEndX: 676,
  descendEndX: 946,
  summitY: 626,
  ascendSteps: 13,
  descendSteps: 8,
};

// Reusable pooled offscreen buffers (completely cleared every frame -> 100% pure function of env)
const scratchBuffers = new Map();

function getScratchBuffer(name, logicalW, logicalH, scale) {
  const pw = Math.max(64, Math.round(logicalW * scale));
  const ph = Math.max(64, Math.round(logicalH * scale));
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
 * STAIRCASE PROFILE & SHADOW CHOREOGRAPHY TRACK
 * ========================================================================== */

/**
 * Smooth architectural envelope of the staircase surface at horizontal coordinate `x`.
 * Guarantees exact ROAD_Y = 790 near x = 0 and x = 1000.
 */
function evalSmoothStairY(x) {
  const climbRise = ROAD_Y - STAIR.summitY; // 164 px

  // Smooth diagonal rise across climbStartX -> climbEndX
  const upT = clamp((x - STAIR.climbStartX) / (STAIR.climbEndX - STAIR.climbStartX), 0, 1);
  const upCurve =
    upT < 0.14
      ? (upT * upT) / (2 * 0.14 * 0.86)
      : upT > 0.86
        ? 1 - ((1 - upT) * (1 - upT)) / (2 * 0.14 * 0.86)
        : (upT - 0.07) / 0.86;

  // Smooth poised descent across landingEndX -> descendEndX
  const downT = clamp((x - STAIR.landingEndX) / (STAIR.descendEndX - STAIR.landingEndX), 0, 1);
  const downCurve = smoothstep(0, 1, downT);

  return ROAD_Y - climbRise * clamp(upCurve, 0, 1) * (1 - downCurve);
}

/**
 * Stepped architectural stone stair profile (13 ascending steps, upper landing, 8 descending steps).
 */
function buildStaircasePolygonPoints() {
  const pts = [];
  pts.push([0, ROAD_Y]);
  pts.push([STAIR.climbStartX, ROAD_Y]);

  const ascendDx = (STAIR.climbEndX - STAIR.climbStartX) / STAIR.ascendSteps;
  const ascendDy = (ROAD_Y - STAIR.summitY) / STAIR.ascendSteps;
  for (let i = 0; i < STAIR.ascendSteps; i++) {
    const x0 = STAIR.climbStartX + i * ascendDx;
    const x1 = x0 + ascendDx;
    const yStep = ROAD_Y - (i + 1) * ascendDy;
    pts.push([x0, yStep]);
    pts.push([x1, yStep]);
  }

  // Upper landing
  pts.push([STAIR.landingEndX, STAIR.summitY]);

  // Descending return stairs
  const descendDx = (STAIR.descendEndX - STAIR.landingEndX) / STAIR.descendSteps;
  const descendDy = (ROAD_Y - STAIR.summitY) / STAIR.descendSteps;
  for (let i = 0; i < STAIR.descendSteps; i++) {
    const x0 = STAIR.landingEndX + i * descendDx;
    const x1 = x0 + descendDx;
    const yStep = STAIR.summitY + (i + 1) * descendDy;
    pts.push([x0, yStep]);
    pts.push([x1, yStep]);
  }

  pts.push([PANEL_SIZE, ROAD_Y]);
  return pts;
}

/**
 * Compute continuous Expressionist shadow position, uphill/downhill tilt, vertical elongation,
 * and forward shear along the staircase wall.
 * Matches standard scale = 1.24, y = ROAD_Y, tilt = 0 seamlessly at both frame seams (x = 0, x = 1000).
 */
function getShadowTrack(x) {
  const y = evalSmoothStairY(x);
  const eps = 14;
  const dy = evalSmoothStairY(x + eps) - evalSmoothStairY(x - eps);
  const rawSlope = Math.atan2(dy, eps * 2);

  // Fade tilt cleanly to 0 near left/right frame seams; keep downhill tilt poised & upright!
  const seamMask = smoothstep(24, 102, x) * smoothstep(974, 902, x);
  const clampedSlope = rawSlope < 0 ? Math.max(-0.29, rawSlope * 0.96) : Math.min(0.17, rawSlope * 0.36);
  const tilt = clampedSlope * seamMask;

  // Expressionist looming factor: climbs tall & looming across Bars 1 & 2, then eases smoothly
  // back to normal 1.24 proportion as it descends toward the right picture frame into Scene 15!
  const riseIn = smoothstep(30, 300, x);
  const settleOut = smoothstep(940, 690, x);
  const loom = clamp(riseIn * settleOut, 0, 1);

  const scaleX = lerp(1.24, 1.37, loom);
  const scaleY = lerp(1.24, 1.84, loom);
  // Forward Expressionist projection shear peaks during uphill climb, relaxes cleanly on descent
  // so the pelican shadow NEVER looks like it's pitching nose-first off the return stairs!
  const climbShearMask = smoothstep(45, 240, x) * smoothstep(795, 620, x);
  const shearX = -0.20 * climbShearMask;
  const wallLiftY = -6 * loom;

  return {
    x,
    y: y + wallLiftY,
    stairY: y,
    tilt,
    loom,
    scaleX,
    scaleY,
    shearX,
  };
}

/* ============================================================================
 * 1. BAKED 1922 GOTHIC CASTLE STAIRCASE WALL & CHIAROSCURO LIGHTING
 * ========================================================================== */

function drawGothicPlasterBase(ctx, w, h) {
  const rng = createRng('nosferatu_plaster_1922_v2');

  // Silver-gelatin base gradient: darker Gothic vaulted edges, luminous mid-wall
  const baseGrad = ctx.createRadialGradient(485, 468, 65, 500, 495, 695);
  baseGrad.addColorStop(0.0, '#c0b394');
  baseGrad.addColorStop(0.42, '#9a8e74');
  baseGrad.addColorStop(0.76, '#615746');
  baseGrad.addColorStop(1.0, '#2a251d');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Organic damp plaster mottling & aged lime-wash clouds (smooth fBM blobs, zero blocky artifacts)
  ctx.save();
  for (let i = 0; i < 68; i++) {
    const cx = rng.range(-40, w + 40);
    const cy = rng.range(-20, ROAD_Y + 40);
    const rad = rng.range(60, 220);
    const n = fbm2D(cx * 0.0044, cy * 0.0044, 1922, 3);
    const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
    if (n > 0.5) {
      rg.addColorStop(0, 'rgba(222, 210, 180, 0.17)');
      rg.addColorStop(1, 'rgba(222, 210, 180, 0)');
    } else {
      rg.addColorStop(0, 'rgba(32, 27, 21, 0.23)');
      rg.addColorStop(1, 'rgba(32, 27, 21, 0)');
    }
    ctx.fillStyle = rg;
    ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // Hand-plastered lime trowel sweeps across the castle staircase wall
  ctx.lineCap = 'round';
  for (let i = 0; i < 105; i++) {
    const sx = rng.range(0, w);
    const sy = rng.range(55, ROAD_Y);
    const len = rng.range(48, 165);
    const ang = rng.range(-0.28, 0.28);
    ctx.strokeStyle = rng.chance(0.55)
      ? `rgba(226, 215, 186, ${rng.range(0.03, 0.085).toFixed(3)})`
      : `rgba(38, 33, 25, ${rng.range(0.04, 0.105).toFixed(3)})`;
    ctx.lineWidth = rng.range(3, 12);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(
      sx + Math.cos(ang) * len * 0.5,
      sy + Math.sin(ang) * len * 0.5 + rng.range(-10, 10),
      sx + Math.cos(ang) * len,
      sy + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  // Subtle exposed medieval stone rubble peeking organically near arch corners & lower plaster edge
  const chippedZones = [
    { cx: 74, cy: 365, rx: 42, ry: 58, seed: 301 },
    { cx: 718, cy: 398, rx: 46, ry: 30, seed: 304 },
    { cx: 230, cy: 598, rx: 44, ry: 22, seed: 303 },
  ];
  for (const z of chippedZones) {
    const zRng = createRng(z.seed);
    ctx.save();
    ctx.beginPath();
    const verts = 14;
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const rr = zRng.range(0.74, 1.16);
      const px = z.cx + Math.cos(a) * z.rx * rr;
      const py = z.cy + Math.sin(a) * z.ry * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = 'rgba(42, 37, 29, 0.11)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(226, 214, 184, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.clip();
    for (let r = -2; r <= 2; r++) {
      const sy = z.cy + r * 20;
      const off = (Math.abs(r) % 2) * 18;
      for (let c = -2; c <= 2; c++) {
        const bx = z.cx + c * 38 + off + zRng.range(-4, 4);
        const bw = zRng.range(28, 36);
        const bh = zRng.range(15, 19);
        ctx.fillStyle = zRng.chance(0.5) ? 'rgba(62, 55, 43, 0.14)' : 'rgba(136, 124, 100, 0.09)';
        ctx.beginPath();
        ctx.roundRect(bx, sy, bw, bh, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(22, 19, 14, 0.15)';
        ctx.lineWidth = 1.0;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Vertical dampness streaks weeping down from ceiling vault & window sill
  for (let i = 0; i < 26; i++) {
    const dx = rng.range(36, w - 36);
    const dy = rng.range(24, 410);
    const dlen = rng.range(85, 280);
    const sg = ctx.createLinearGradient(dx, dy, dx, dy + dlen);
    sg.addColorStop(0, 'rgba(30, 26, 20, 0.19)');
    sg.addColorStop(0.65, 'rgba(30, 26, 20, 0.07)');
    sg.addColorStop(1, 'rgba(30, 26, 20, 0)');
    ctx.strokeStyle = sg;
    ctx.lineWidth = rng.range(2.5, 10);
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.quadraticCurveTo(dx + rng.range(-6, 6), dy + dlen * 0.5, dx + rng.range(-4, 4), dy + dlen);
    ctx.stroke();
  }

  // Hairline Gothic plaster fissures & cracks
  for (let c = 0; c < 16; c++) {
    let x = rng.range(70, w - 70);
    let y = rng.range(80, ROAD_Y - 60);
    let ang = rng.range(0.6, 2.5);
    const segs = rng.int(7, 16);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < segs; s++) {
      ang += rng.range(-0.48, 0.48);
      x += Math.cos(ang) * rng.range(8, 22);
      y += Math.sin(ang) * rng.range(8, 22);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(26, 22, 16, 0.34)';
    ctx.lineWidth = rng.range(0.8, 1.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226, 214, 184, 0.16)';
    ctx.lineWidth = 0.8;
    ctx.translate(1.1, 0.9);
    ctx.stroke();
    ctx.translate(-1.1, -0.9);
  }

  // Fine mineral lime grit speckles
  for (let i = 0; i < 1500; i++) {
    const x = rng.range(0, w);
    const y = rng.range(0, ROAD_Y + 30);
    const sz = rng.range(0.7, 2.1);
    ctx.fillStyle = rng.chance(0.58) ? 'rgba(24, 20, 15, 0.14)' : 'rgba(238, 228, 200, 0.13)';
    ctx.fillRect(x, y, sz, sz);
  }
  ctx.restore();
}

/**
 * Draw the upper-right pointed-arch barred Gothic window + deep splayed stone embrasure
 * AND cast soft layered volumetric diagonal moonlight shafts & window-pane grid across the wall.
 */
function drawGothicWindowAndMoonlight(ctx, w, h) {
  const winCx = 824;
  const winTopY = 74;
  const winSpringY = 178;
  const winBottomY = 350;
  const winHalfW = 58;

  const tracePointedArch = (cx, topY, springY, bottomY, hw) => {
    ctx.beginPath();
    ctx.moveTo(cx - hw, bottomY);
    ctx.lineTo(cx - hw, springY);
    ctx.quadraticCurveTo(cx - hw * 0.96, (topY + springY) * 0.44, cx, topY);
    ctx.quadraticCurveTo(cx + hw * 0.96, (topY + springY) * 0.44, cx + hw, springY);
    ctx.lineTo(cx + hw, bottomY);
    ctx.closePath();
  };

  // 1. Soft atmospheric layered volumetric moonlight shafts pouring down-left across the castle wall!
  ctx.save();
  // Outer soft hazy moonlight bloom cone (feathered gradient edges -> no harsh cutout line!)
  const hazeGrad = ctx.createLinearGradient(winCx, winTopY + 50, 140, 720);
  hazeGrad.addColorStop(0.0, 'rgba(236, 226, 198, 0.30)');
  hazeGrad.addColorStop(0.38, 'rgba(222, 210, 178, 0.20)');
  hazeGrad.addColorStop(0.74, 'rgba(202, 189, 156, 0.10)');
  hazeGrad.addColorStop(1.0, 'rgba(190, 176, 142, 0.0)');
  ctx.fillStyle = hazeGrad;
  ctx.beginPath();
  ctx.moveTo(winCx - winHalfW - 24, winTopY + 55);
  ctx.lineTo(winCx + winHalfW + 10, winBottomY + 18);
  ctx.lineTo(315, 790);
  ctx.lineTo(40, 505);
  ctx.closePath();
  ctx.fill();

  // Three distinct diagonal sub-rays streaming between the iron window stanchions!
  const subRays = [
    { topX: winCx - 42, topY: winSpringY - 38, botX: 112, botY: 575, wTop: 26, wBot: 74, alpha: 0.15 },
    { topX: winCx - 2, topY: winSpringY - 46, botX: 192, botY: 650, wTop: 30, wBot: 86, alpha: 0.18 },
    { topX: winCx + 34, topY: winSpringY - 12, botX: 274, botY: 735, wTop: 24, wBot: 78, alpha: 0.13 },
  ];
  for (const ray of subRays) {
    const rg = ctx.createLinearGradient(ray.topX, ray.topY, ray.botX, ray.botY);
    rg.addColorStop(0, `rgba(244, 235, 208, ${ray.alpha})`);
    rg.addColorStop(0.55, `rgba(228, 216, 184, ${(ray.alpha * 0.55).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(220, 208, 174, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(ray.topX - ray.wTop * 0.5, ray.topY);
    ctx.lineTo(ray.topX + ray.wTop * 0.5, ray.topY + 14);
    ctx.lineTo(ray.botX + ray.wBot * 0.5, ray.botY);
    ctx.lineTo(ray.botX - ray.wBot * 0.5, ray.botY - 26);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Projected Expressionist barred window-pane light pool on the central staircase wall
  ctx.save();
  ctx.translate(454, 444);
  ctx.transform(1, -0.26, -0.44, 1, 0, 0);

  const patchGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 240);
  patchGrad.addColorStop(0.0, 'rgba(236, 226, 198, 0.38)');
  patchGrad.addColorStop(0.55, 'rgba(218, 206, 174, 0.24)');
  patchGrad.addColorStop(1.0, 'rgba(198, 185, 152, 0)');
  ctx.fillStyle = patchGrad;
  tracePointedArch(0, -172, -62, 138, 138);
  ctx.fill();

  ctx.clip();
  ctx.fillStyle = 'rgba(34, 30, 23, 0.21)';
  ctx.fillRect(-52, -180, 12, 340);
  ctx.fillRect(40, -180, 12, 340);
  ctx.fillRect(-150, -68, 300, 11);
  ctx.fillRect(-150, 18, 300, 11);
  ctx.fillRect(-150, 96, 300, 11);
  ctx.restore();
  ctx.restore();

  // 3. Recessed Gothic window architectural surround (carved stone voussoirs & deep splayed reveal)
  ctx.save();
  tracePointedArch(winCx, winTopY - 22, winSpringY - 6, winBottomY + 14, winHalfW + 24);
  const surroundGrad = ctx.createLinearGradient(winCx - 85, winTopY, winCx + 85, winBottomY);
  surroundGrad.addColorStop(0, '#5e5543');
  surroundGrad.addColorStop(0.55, '#2b261e');
  surroundGrad.addColorStop(1, '#14120e');
  ctx.fillStyle = surroundGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(12, 10, 8, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Carved radial voussoir stone joints around the pointed arch
  ctx.save();
  tracePointedArch(winCx, winTopY - 22, winSpringY - 6, winBottomY + 14, winHalfW + 24);
  ctx.clip();
  ctx.strokeStyle = 'rgba(14, 12, 9, 0.45)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const ay = lerp(winTopY - 12, winSpringY + 6, t);
    ctx.beginPath();
    ctx.moveTo(winCx - winHalfW - 28, ay - 6);
    ctx.lineTo(winCx - winHalfW + 6, ay + 4);
    ctx.moveTo(winCx + winHalfW + 28, ay - 6);
    ctx.lineTo(winCx + winHalfW - 6, ay + 4);
    ctx.stroke();
  }
  ctx.restore();

  // Deep splayed left stone jamb catching pale silver moonlight
  ctx.save();
  tracePointedArch(winCx, winTopY - 6, winSpringY - 2, winBottomY + 2, winHalfW + 10);
  ctx.fillStyle = '#181511';
  ctx.fill();
  ctx.clip();

  const revealGrad = ctx.createLinearGradient(winCx - winHalfW - 10, winSpringY, winCx - winHalfW + 24, winSpringY);
  revealGrad.addColorStop(0, '#b5a889');
  revealGrad.addColorStop(0.65, '#827760');
  revealGrad.addColorStop(1, '#2d2820');
  ctx.fillStyle = revealGrad;
  ctx.beginPath();
  ctx.moveTo(winCx - winHalfW - 12, winBottomY + 4);
  ctx.lineTo(winCx - winHalfW - 12, winTopY - 8);
  ctx.lineTo(winCx + 10, winTopY - 8);
  ctx.lineTo(winCx + 10, winTopY + 10);
  ctx.lineTo(winCx - winHalfW + 16, winSpringY + 6);
  ctx.lineTo(winCx - winHalfW + 16, winBottomY + 4);
  ctx.closePath();
  ctx.fill();

  // Moonlit inner sill bevel
  const sillGrad = ctx.createLinearGradient(winCx, winBottomY - 18, winCx, winBottomY + 12);
  sillGrad.addColorStop(0, '#cbc0a0');
  sillGrad.addColorStop(1, '#3d362b');
  ctx.fillStyle = sillGrad;
  ctx.fillRect(winCx - winHalfW - 14, winBottomY - 12, (winHalfW + 14) * 2, 18);
  ctx.restore();

  // 4. Luminous moonlit Gothic casement glass interior
  ctx.save();
  tracePointedArch(winCx + 8, winTopY + 6, winSpringY + 2, winBottomY - 10, winHalfW - 8);
  const glassGrad = ctx.createLinearGradient(winCx - 40, winTopY, winCx + 45, winBottomY);
  glassGrad.addColorStop(0.0, '#f0e7cc');
  glassGrad.addColorStop(0.38, '#d8cca9');
  glassGrad.addColorStop(0.78, '#a89c7e');
  glassGrad.addColorStop(1.0, '#6e644e');
  ctx.fillStyle = glassGrad;
  ctx.fill();
  ctx.clip();

  // Eerie moon halo & jagged distant Carpathian castle turret silhouette
  const moonGrad = ctx.createRadialGradient(winCx + 14, winTopY + 74, 4, winCx + 14, winTopY + 74, 54);
  moonGrad.addColorStop(0, 'rgba(255, 250, 232, 0.94)');
  moonGrad.addColorStop(0.45, 'rgba(232, 222, 192, 0.44)');
  moonGrad.addColorStop(1, 'rgba(232, 222, 192, 0)');
  ctx.fillStyle = moonGrad;
  ctx.fillRect(winCx - 60, winTopY, 140, 180);

  ctx.fillStyle = 'rgba(42, 37, 29, 0.44)';
  ctx.beginPath();
  ctx.moveTo(winCx - 60, winBottomY);
  ctx.lineTo(winCx - 42, winBottomY - 48);
  ctx.lineTo(winCx - 16, winBottomY - 34);
  ctx.lineTo(winCx - 6, winBottomY - 76);
  ctx.lineTo(winCx + 2, winBottomY - 98);
  ctx.lineTo(winCx + 11, winBottomY - 74);
  ctx.lineTo(winCx + 22, winBottomY - 40);
  ctx.lineTo(winCx + 68, winBottomY - 62);
  ctx.lineTo(winCx + 68, winBottomY);
  ctx.closePath();
  ctx.fill();

  // Leaded diamond quarry panes
  ctx.strokeStyle = 'rgba(26, 22, 17, 0.30)';
  ctx.lineWidth = 1.1;
  for (let d = -260; d <= 260; d += 22) {
    ctx.beginPath();
    ctx.moveTo(winCx - 70, winTopY + d);
    ctx.lineTo(winCx + 80, winTopY + d + 150);
    ctx.moveTo(winCx + 80, winTopY + d);
    ctx.lineTo(winCx - 70, winTopY + d + 150);
    ctx.stroke();
  }

  // Heavy wrought-iron Gothic security bars
  ctx.strokeStyle = '#12100d';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(winCx - 12, winTopY);
  ctx.lineTo(winCx - 12, winBottomY);
  ctx.moveTo(winCx + 28, winTopY);
  ctx.lineTo(winCx + 28, winBottomY);
  ctx.stroke();

  ctx.lineWidth = 3.4;
  for (const barY of [180, 238, 294]) {
    ctx.beginPath();
    ctx.moveTo(winCx - 60, barY);
    ctx.lineTo(winCx + 70, barY);
    ctx.stroke();
  }

  // Gothic tracery ring at window apex
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(winCx + 8, winTopY + 62, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Crisp sill shadow ledge below window
  ctx.fillStyle = '#191612';
  ctx.fillRect(winCx - winHalfW - 28, winBottomY + 8, (winHalfW + 28) * 2, 14);
  ctx.fillStyle = 'rgba(212, 200, 170, 0.28)';
  ctx.fillRect(winCx - winHalfW - 26, winBottomY + 8, (winHalfW + 26) * 2, 2.5);
  const underSill = ctx.createLinearGradient(0, winBottomY + 22, 0, winBottomY + 62);
  underSill.addColorStop(0, 'rgba(13, 12, 10, 0.56)');
  underSill.addColorStop(1, 'rgba(13, 12, 10, 0)');
  ctx.fillStyle = underSill;
  ctx.fillRect(winCx - winHalfW - 24, winBottomY + 22, (winHalfW + 24) * 2, 40);
  ctx.restore();
}

/**
 * Draw the sculpted Gothic vaulted ceiling arch, left stone pier, pale moonlit oak Gothic door
 * on the right landing (echoing Nosferatu's famous staircase door AND guaranteeing high contrast
 * behind the descending shadow!), diagonal stone stairs, & ROAD_Y = 790 stone plinth.
 */
function drawGothicArchitectureAndStairs(ctx, w, h) {
  const rng = createRng('nosferatu_stairs_1922_v2');

  // 1. Weathered pale moonlit Gothic oak door on right wall (classic 1922 Nosferatu staircase door!)
  // Lit in dusty mid-sepia wood so the pitch-black descending shadow reads starkly against it!
  ctx.save();
  const doorCx = 862;
  const doorTopY = 446;
  const doorSpringY = 532;
  const doorBottomY = ROAD_Y;
  const doorHw = 68;

  const traceDoor = (hw, topOff = 0) => {
    ctx.beginPath();
    ctx.moveTo(doorCx - hw, doorBottomY);
    ctx.lineTo(doorCx - hw, doorSpringY);
    ctx.quadraticCurveTo(doorCx - hw * 0.94, (doorTopY + topOff + doorSpringY) * 0.45, doorCx, doorTopY + topOff);
    ctx.quadraticCurveTo(doorCx + hw * 0.94, (doorTopY + topOff + doorSpringY) * 0.45, doorCx + hw, doorSpringY);
    ctx.lineTo(doorCx + hw, doorBottomY);
    ctx.closePath();
  };

  // Carved stone Gothic doorway arch surround
  traceDoor(doorHw + 20, -18);
  const frameGrad = ctx.createLinearGradient(doorCx - doorHw - 20, doorTopY, doorCx + doorHw + 20, doorBottomY);
  frameGrad.addColorStop(0, '#5a5140');
  frameGrad.addColorStop(0.55, '#3b352a');
  frameGrad.addColorStop(1, '#1e1a14');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.strokeStyle = '#12100d';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Carved radial voussoirs around doorway arch
  ctx.save();
  traceDoor(doorHw + 20, -18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(14, 12, 9, 0.45)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const ay = lerp(doorTopY - 10, doorSpringY + 4, t);
    ctx.beginPath();
    ctx.moveTo(doorCx - doorHw - 22, ay - 6);
    ctx.lineTo(doorCx - doorHw + 4, ay + 3);
    ctx.moveTo(doorCx + doorHw + 22, ay - 6);
    ctx.lineTo(doorCx + doorHw - 4, ay + 3);
    ctx.stroke();
  }
  ctx.restore();

  // Moonlit pale oak medieval door planks (dusty warm silver-sepia so dark shadow & green vectors POP!)
  ctx.save();
  traceDoor(doorHw, 0);
  const oakGrad = ctx.createLinearGradient(doorCx - doorHw, doorTopY, doorCx + doorHw, doorBottomY);
  oakGrad.addColorStop(0.0, '#998d73');
  oakGrad.addColorStop(0.45, '#857a62');
  oakGrad.addColorStop(0.85, '#695f4c');
  oakGrad.addColorStop(1.0, '#4f4739');
  ctx.fillStyle = oakGrad;
  ctx.fill();
  ctx.clip();

  // Vertical aged oak plank seams & faint wood grain lines
  ctx.strokeStyle = 'rgba(26, 22, 17, 0.44)';
  ctx.lineWidth = 1.7;
  for (let px = doorCx - doorHw + 22; px < doorCx + doorHw; px += 23) {
    ctx.beginPath();
    ctx.moveTo(px, doorTopY);
    ctx.lineTo(px, doorBottomY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(218, 206, 176, 0.14)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(px + 2, doorTopY);
    ctx.lineTo(px + 2, doorBottomY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(26, 22, 17, 0.44)';
    ctx.lineWidth = 1.7;
  }

  // Wrought-iron decorative Gothic hinge straps & iron ring pull (iconic Nosferatu doorway cue!)
  ctx.fillStyle = 'rgba(22, 19, 15, 0.62)';
  ctx.strokeStyle = 'rgba(22, 19, 15, 0.70)';
  for (const hy of [548, 668]) {
    ctx.fillRect(doorCx + doorHw - 58, hy, 58, 7);
    ctx.beginPath();
    ctx.moveTo(doorCx + doorHw - 58, hy + 3.5);
    ctx.lineTo(doorCx + doorHw - 70, hy - 3);
    ctx.lineTo(doorCx + doorHw - 66, hy + 3.5);
    ctx.lineTo(doorCx + doorHw - 70, hy + 10);
    ctx.closePath();
    ctx.fill();
  }
  // Iron ring latch on left side of door
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(doorCx - 38, 616, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(doorCx - 38, 606, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Soft depth shadow cast by deep stone arch surround onto top-left edge of oak door
  const doorReveal = ctx.createLinearGradient(doorCx - doorHw, doorTopY, doorCx - doorHw + 24, doorTopY + 26);
  doorReveal.addColorStop(0, 'rgba(14, 12, 9, 0.56)');
  doorReveal.addColorStop(1, 'rgba(14, 12, 9, 0)');
  ctx.fillStyle = doorReveal;
  ctx.fillRect(doorCx - doorHw, doorTopY, doorHw * 2, doorBottomY - doorTopY);

  // Subtle diagonal contact shadow cast by the descending foreground stone steps onto the oak planks
  const stairOverlapShadow = ctx.createLinearGradient(doorCx - doorHw, 650, doorCx + 28, 760);
  stairOverlapShadow.addColorStop(0, 'rgba(12, 10, 8, 0.42)');
  stairOverlapShadow.addColorStop(0.55, 'rgba(12, 10, 8, 0.14)');
  stairOverlapShadow.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = stairOverlapShadow;
  ctx.beginPath();
  ctx.moveTo(doorCx - doorHw, 652);
  ctx.lineTo(doorCx + doorHw, 772);
  ctx.lineTo(doorCx + doorHw, doorBottomY);
  ctx.lineTo(doorCx - doorHw, doorBottomY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Crisp inner doorframe shadow stroke
  traceDoor(doorHw, 0);
  ctx.strokeStyle = 'rgba(12, 10, 8, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();

  // 2. Sculpted overhead Gothic ribbed stone vault arch & dark left stone pier
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, 128);
  ctx.quadraticCurveTo(855, 36, 515, 22);
  ctx.quadraticCurveTo(182, 20, 48, 178);
  ctx.lineTo(34, 540);
  ctx.lineTo(0, 565);
  ctx.closePath();

  const vaultGrad = ctx.createLinearGradient(0, 0, 0, 185);
  vaultGrad.addColorStop(0, '#0f0e0b');
  vaultGrad.addColorStop(0.75, '#1b1813');
  vaultGrad.addColorStop(1, '#26211b');
  ctx.fillStyle = vaultGrad;
  ctx.fill();

  // Radial sculpted stone voussoirs along the overhead Gothic vault arch!
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(130, 118, 94, 0.16)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i <= 18; i++) {
    const ax = (i / 18) * w;
    const tilt = (ax - 515) * 0.0011;
    ctx.beginPath();
    ctx.moveTo(ax, 0);
    ctx.lineTo(ax - tilt * 120, 140);
    ctx.stroke();
  }
  // Left stone pier courses
  for (let y = 175; y < 555; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(44, y + 2);
    ctx.stroke();
  }
  ctx.restore();

  // Molded stone arch rib rim catching grazing silver moonlight + central keystone accent
  ctx.strokeStyle = 'rgba(154, 142, 114, 0.36)';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(48, 178);
  ctx.quadraticCurveTo(182, 24, 515, 26);
  ctx.quadraticCurveTo(855, 40, w, 130);
  ctx.stroke();

  // Carved Gothic keystone wedge at arch apex
  ctx.fillStyle = '#252019';
  ctx.strokeStyle = 'rgba(156, 144, 116, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(498, 2);
  ctx.lineTo(532, 2);
  ctx.lineTo(525, 34);
  ctx.lineTo(505, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Soft atmospheric ceiling vault shadow falling onto upper wall
  const ceilingShadow = ctx.createLinearGradient(0, 16, 0, 185);
  ceilingShadow.addColorStop(0, 'rgba(10, 9, 7, 0.62)');
  ceilingShadow.addColorStop(0.55, 'rgba(16, 14, 11, 0.20)');
  ceilingShadow.addColorStop(1, 'rgba(16, 14, 11, 0)');
  ctx.fillStyle = ceilingShadow;
  ctx.fillRect(0, 0, w, 185);
  ctx.restore();

  // 3. Subtle stair-stringer wall shadow projected just above the diagonal steps
  ctx.save();
  const stairPts = buildStaircasePolygonPoints();
  ctx.strokeStyle = 'rgba(18, 16, 12, 0.22)';
  ctx.lineWidth = 14;
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  for (let i = 0; i < stairPts.length; i++) {
    const [sx, sy] = stairPts[i];
    if (i === 0) ctx.moveTo(sx, sy - 6);
    else ctx.lineTo(sx, sy - 6);
  }
  ctx.stroke();
  ctx.restore();

  // 4. Diagonal Gothic stone staircase mass & chiseled foreground masonry
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < stairPts.length; i++) {
    const [sx, sy] = stairPts[i];
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();

  const stairFill = ctx.createLinearGradient(0, STAIR.summitY, 0, h);
  stairFill.addColorStop(0.0, '#2c271f');
  stairFill.addColorStop(0.32, '#1d1a14');
  stairFill.addColorStop(0.68, '#13110d');
  stairFill.addColorStop(1.0, '#0a0907');
  ctx.fillStyle = stairFill;
  ctx.fill();

  // Clip inside staircase masonry for ashlar courses + blind Gothic relief arcade + cellar niche
  ctx.save();
  ctx.clip();

  for (let row = 0; row < 12; row++) {
    const sy = STAIR.summitY + row * 31;
    const off = (row % 2) * 34;
    for (let x = -40 + off; x < w + 40; x += 68) {
      const bw = 64 + rng.range(-4, 4);
      const bh = 27 + rng.range(-2, 2);
      const shade = rng.range(0.04, 0.14);
      ctx.fillStyle = rng.chance(0.5)
        ? `rgba(132, 120, 96, ${shade.toFixed(3)})`
        : `rgba(8, 7, 5, ${(shade * 1.6).toFixed(3)})`;
      ctx.fillRect(x, sy, bw, bh);
      ctx.strokeStyle = 'rgba(7, 6, 5, 0.54)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x, sy, bw, bh);
    }
  }

  // Carved Gothic blind-arcade flanking niches + central iron-grated under-stair cellar arch!
  const drawUnderArch = (cx, topY, springY, hw, hasGrate) => {
    ctx.beginPath();
    ctx.moveTo(cx - hw, ROAD_Y + 4);
    ctx.lineTo(cx - hw, springY);
    ctx.quadraticCurveTo(cx - hw * 0.9, (topY + springY) * 0.46, cx, topY);
    ctx.quadraticCurveTo(cx + hw * 0.9, (topY + springY) * 0.46, cx + hw, springY);
    ctx.lineTo(cx + hw, ROAD_Y + 4);
    ctx.closePath();
    ctx.fillStyle = hasGrate ? '#090806' : 'rgba(10, 9, 7, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(146, 134, 106, 0.24)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    if (hasGrate) {
      ctx.strokeStyle = 'rgba(86, 78, 62, 0.28)';
      ctx.lineWidth = 2.0;
      for (let gx = cx - hw + 16; gx <= cx + hw - 16; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx, topY + 10);
        ctx.lineTo(gx, ROAD_Y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - hw + 4, springY + 16);
      ctx.lineTo(cx + hw - 4, springY + 16);
      ctx.stroke();
    }
  };
  drawUnderArch(428, 718, 748, 30, false);
  drawUnderArch(534, 682, 724, 48, true);
  drawUnderArch(640, 688, 728, 36, false);
  drawUnderArch(736, 716, 748, 30, false);
  ctx.restore();

  // 5. Crisp silver moonlight rim-highlights on EVERY stone stair tread top edge!
  ctx.save();
  ctx.lineCap = 'square';
  for (let i = 0; i < stairPts.length - 1; i++) {
    const [ax, ay] = stairPts[i];
    const [bx, by] = stairPts[i + 1];
    const isHorizontalTread = Math.abs(ay - by) < 0.5 && Math.abs(bx - ax) > 4;
    if (isHorizontalTread) {
      const midX = (ax + bx) * 0.5;
      const moonHit = smoothstep(55, 340, midX) * smoothstep(935, 600, midX);
      const treadAlpha = lerp(0.28, 0.68, moonHit);
      ctx.strokeStyle = `rgba(222, 210, 180, ${treadAlpha.toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 1.5);
      ctx.lineTo(bx, by + 1.5);
      ctx.stroke();

      // Deep beveled lip shadow beneath stone nosing
      ctx.strokeStyle = 'rgba(8, 7, 5, 0.86)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 5);
      ctx.lineTo(bx, by + 5);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#090806';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Low carved Gothic stone newel finials framing foot & summit landing
  const drawNewelPost = (nx, baseY, height) => {
    ctx.save();
    ctx.fillStyle = '#15130f';
    ctx.fillRect(nx - 9, baseY - height, 18, height + 18);
    ctx.beginPath();
    ctx.moveTo(nx - 11, baseY - height);
    ctx.lineTo(nx, baseY - height - 20);
    ctx.lineTo(nx + 11, baseY - height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(202, 190, 160, 0.38)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(nx, baseY - height - 20);
    ctx.lineTo(nx + 11, baseY - height);
    ctx.lineTo(nx + 9, baseY);
    ctx.stroke();
    ctx.restore();
  };
  drawNewelPost(56, ROAD_Y, 32);
  drawNewelPost(618, STAIR.summitY, 26);
  drawNewelPost(678, STAIR.summitY, 26);

  // 7. Continuous stone corridor plinth / baseboard seamlessly meeting ROAD_Y = 790 at x = 0 and x = 1000!
  ctx.save();
  const plinthGrad = ctx.createLinearGradient(0, ROAD_Y, 0, h);
  plinthGrad.addColorStop(0.0, '#1e1b15');
  plinthGrad.addColorStop(0.05, '#12100d');
  plinthGrad.addColorStop(0.45, '#0d0c09');
  plinthGrad.addColorStop(1.0, '#070605');
  ctx.fillStyle = plinthGrad;
  ctx.fillRect(0, ROAD_Y, w, h - ROAD_Y);

  // Continuous carved stone ledge line along ROAD_Y = 790 (unbroken across panel borders!)
  const roadLineGrad = ctx.createLinearGradient(0, 0, w, 0);
  roadLineGrad.addColorStop(0.0, 'rgba(186, 174, 146, 0.50)');
  roadLineGrad.addColorStop(0.16, 'rgba(150, 138, 112, 0.28)');
  roadLineGrad.addColorStop(0.5, 'rgba(134, 122, 98, 0.20)');
  roadLineGrad.addColorStop(0.84, 'rgba(150, 138, 112, 0.30)');
  roadLineGrad.addColorStop(1.0, 'rgba(186, 174, 146, 0.50)');
  ctx.strokeStyle = roadLineGrad;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(0, ROAD_Y + 1);
  ctx.lineTo(w, ROAD_Y + 1);
  ctx.stroke();

  // Secondary lower dado molding band
  ctx.strokeStyle = 'rgba(118, 108, 86, 0.18)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, ROAD_Y + 34);
  ctx.lineTo(w, ROAD_Y + 34);
  ctx.stroke();
  ctx.restore();

  // 8. Lower-left wrought-iron wall sconce bracket (motivates low-angle upward raking light!)
  ctx.save();
  const sx = 42;
  const sy = 696;
  ctx.strokeStyle = '#0d0c0a';
  ctx.fillStyle = '#0d0c0a';
  ctx.lineWidth = 4.2;
  ctx.fillRect(sx - 22, sy - 28, 8, 66);
  ctx.beginPath();
  ctx.moveTo(sx - 16, sy + 18);
  ctx.quadraticCurveTo(sx + 6, sy + 24, sx + 12, sy - 6);
  ctx.lineTo(sx + 20, sy - 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(sx + 16, sy - 6, 11, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c4b796';
  ctx.fillRect(sx + 12, sy - 30, 8, 24);
  ctx.fillStyle = '#e4d8b8';
  ctx.fillRect(sx + 12, sy - 30, 3, 12);
  ctx.fillRect(sx + 17, sy - 27, 2.5, 8);
  ctx.restore();

  ctx.restore();
}

function getCastleWallLayer(renderScale) {
  return bakeLayer('s14_nosferatu_wall_v4', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
    // 1. Weathered silver-gelatin Gothic plaster base
    drawGothicPlasterBase(bctx, w, h);

    // 2. Subtle p5.brush charcoal Expressionist backdrop washes (safely matched clearColor!)
    if (isBrushReady()) {
      const brushLayer = bakeBrush(
        's14_nosferatu_charcoal_v3',
        1922,
        renderScale,
        (brush) => {
          brush.noStroke();
          brush.fill('#3b3529', 46);
          brush.circle(180, 165, 250);
          brush.fill('#332d23', 42);
          brush.circle(865, 620, 260);
          brush.fill('#474032', 38);
          brush.circle(510, 840, 310);
          brush.noFill();

          brush.set('charcoal', '#1d1a14', 1.0);
          brush.spline([
            [18, 220, 1.0],
            [140, 145, 0.7],
            [290, 96, 0.4],
          ]);
          brush.spline([
            [640, 470, 0.55],
            [790, 415, 0.85],
            [970, 355, 0.95],
          ]);
        },
        { clearColor: '#9a8e74' }
      );
      if (brushLayer) {
        bctx.save();
        bctx.globalCompositeOperation = 'multiply';
        bctx.globalAlpha = 0.38;
        bctx.drawImage(brushLayer, 0, 0, w, h);
        bctx.restore();
      }
    }

    // 3. Dramatic pointed-arch barred Gothic window + soft layered diagonal moonlight shafts
    drawGothicWindowAndMoonlight(bctx, w, h);

    // 4. Raking low-angle candlelight pool warming the central & lower-left staircase wall
    bctx.save();
    const keyPool = bctx.createRadialGradient(465, 490, 38, 475, 488, 415);
    keyPool.addColorStop(0.0, 'rgba(232, 222, 192, 0.36)');
    keyPool.addColorStop(0.48, 'rgba(208, 196, 164, 0.18)');
    keyPool.addColorStop(1.0, 'rgba(180, 168, 138, 0)');
    bctx.fillStyle = keyPool;
    bctx.fillRect(0, 0, w, ROAD_Y);

    // Extra subtle stairwell sconce lift at lower-left so the entering shadow at +0.0s/+0.5s pops cleanly!
    const leftLift = bctx.createRadialGradient(95, 675, 16, 125, 665, 220);
    leftLift.addColorStop(0.0, 'rgba(232, 222, 192, 0.28)');
    leftLift.addColorStop(0.55, 'rgba(210, 198, 166, 0.12)');
    leftLift.addColorStop(1.0, 'rgba(190, 178, 146, 0)');
    bctx.fillStyle = leftLift;
    bctx.fillRect(0, 440, 360, 360);
    bctx.restore();

    // 5. Vaulted ceiling arch, moonlit Gothic oak door, diagonal stone stairs, & ROAD_Y = 790 plinth
    drawGothicArchitectureAndStairs(bctx, w, h);
  });
}

/* ============================================================================
 * 2. LIVE FLICKERING CANDLELIGHT & DRIFTING MOONBEAM DUST
 * ========================================================================== */

function drawCandleAndDust(ctx, globalT, candleFlicker) {
  ctx.save();

  // Low-left tallow candle flame & warm silver-sepia wall glow
  const fx = 58;
  const fy = 661;
  const sway = Math.sin(globalT * 11.4) * 1.4 + candleFlicker * 18;
  const flameH = 18 + candleFlicker * 42;

  const haloR = 190 + candleFlicker * 210;
  const halo = ctx.createRadialGradient(fx, fy - 4, 2, fx + 36, fy - 34, haloR);
  halo.addColorStop(0.0, 'rgba(248, 238, 208, 0.56)');
  halo.addColorStop(0.30, 'rgba(222, 208, 172, 0.24)');
  halo.addColorStop(1.0, 'rgba(200, 186, 150, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(fx + 36, fy - 34, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Outer flame teardrop
  ctx.fillStyle = 'rgba(228, 214, 176, 0.88)';
  ctx.beginPath();
  ctx.moveTo(fx, fy + 5);
  ctx.quadraticCurveTo(fx - 7, fy - 2, fx + sway, fy - flameH);
  ctx.quadraticCurveTo(fx + 7, fy - 2, fx, fy + 5);
  ctx.fill();

  // Bright silver-white inner flame core
  ctx.fillStyle = '#fcf7e8';
  ctx.beginPath();
  ctx.moveTo(fx, fy + 3);
  ctx.quadraticCurveTo(fx - 3.2, fy - 1, fx + sway * 0.6, fy - flameH * 0.58);
  ctx.quadraticCurveTo(fx + 3.2, fy - 1, fx, fy + 3);
  ctx.fill();

  // Floating dust motes drifting lazily through the diagonal moonlight beam
  const rng = createRng('nosferatu_motes');
  for (let i = 0; i < 24; i++) {
    const baseT = rng.range(0, 1);
    const mx = lerp(210, 770, baseT) + Math.sin(globalT * (0.6 + (i % 4) * 0.22) + i * 1.7) * 16;
    const my = lerp(580, 175, baseT) + rng.range(-85, 85) + Math.cos(globalT * 0.55 + i * 2.3) * 12;
    const r = rng.range(0.9, 2.2);
    const alpha = (0.14 + 0.14 * Math.sin(globalT * 2.1 + i * 1.9)) * smoothstep(790, 620, my);
    ctx.fillStyle = `rgba(236, 226, 196, ${clamp(alpha, 0, 0.34).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/* ============================================================================
 * 3. EXPRESSIONIST PELICAN-ON-BICYCLE SILHOUETTE GEOMETRY
 * ========================================================================== */

/**
 * Draw the complete Expressionist Pelican + Bicycle silhouette (solid shadow OR glowing CRT
 * phosphor-green oscilloscope vector contour!) from exact `computePelicanPose` skeletal joints.
 */
function traceAndRenderExpressionistPelican(ctx, pose, opts = {}) {
  const {
    loom = 0,
    mode = 'shadowFill', // 'shadowFill' | 'electricStroke'
    color = PALETTE.pitchShadow,
    strokeWidth = 2.6,
    jitterSeed = 0,
    jitterAmp = 0,
  } = opts;

  const { bike, pelican, wheelRadius: r, wheelAngle } = pose;
  const rng = jitterAmp > 0 ? createRng(jitterSeed) : null;
  const jx = (x) => (rng ? x + rng.range(-jitterAmp, jitterAmp) : x);
  const jy = (y) => (rng ? y + rng.range(-jitterAmp, jitterAmp) : y);

  // Subtle Expressionist elongation of iconic Nosferatu features (hooked beak, spiky tufts, feather talons!)
  const beakExtraX = 18 * loom;
  const beakHookDrop = 7 * loom;
  const crestStretch = 13 * loom;
  const tailStretch = 12 * loom;
  const clawStretch = 6 * loom;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  const isFill = mode === 'shadowFill';

  const emitShape = (lwMult = 1.0) => {
    if (isFill) {
      ctx.fill();
    } else {
      ctx.lineWidth = strokeWidth * lwMult;
      ctx.stroke();
    }
  };

  // --- A. Spindly Gothic Bicycle Wheels & Rotating Spokes ---
  const drawWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    const spokes = 10;
    ctx.lineWidth = isFill ? 1.55 : Math.max(1.0, strokeWidth * 0.45);
    ctx.beginPath();
    for (let i = 0; i < spokes; i++) {
      const a = wheelAngle + (i / spokes) * Math.PI * 2;
      ctx.moveTo(jx(0), jy(0));
      ctx.lineTo(jx(Math.cos(a) * (r - 2)), jy(Math.sin(a) * (r - 2)));
    }
    ctx.stroke();

    ctx.lineWidth = isFill ? 5.2 : strokeWidth * 1.15;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    if (isFill) {
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = strokeWidth * 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawWheel(bike.rearWheel);
  drawWheel(bike.frontWheel);

  // --- B. Chainring, Chain & Diamond Bicycle Frame ---
  ctx.lineWidth = isFill ? 2.4 : strokeWidth * 0.7;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = isFill ? 1.6 : strokeWidth * 0.55;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();

  // Diamond frame tubes & front fork
  ctx.lineWidth = isFill ? 4.4 : strokeWidth * 0.95;
  ctx.beginPath();
  ctx.moveTo(jx(bike.rearWheel.x), jy(bike.rearWheel.y));
  ctx.lineTo(jx(bike.bb.x), jy(bike.bb.y));
  ctx.lineTo(jx(bike.seatCluster.x), jy(bike.seatCluster.y));
  ctx.lineTo(jx(bike.rearWheel.x), jy(bike.rearWheel.y));

  ctx.moveTo(jx(bike.seatCluster.x), jy(bike.seatCluster.y));
  ctx.lineTo(jx(bike.headTop.x), jy(bike.headTop.y));
  ctx.lineTo(jx(bike.headBottom.x), jy(bike.headBottom.y));
  ctx.lineTo(jx(bike.bb.x), jy(bike.bb.y));

  ctx.moveTo(jx(bike.headTop.x), jy(bike.headTop.y));
  ctx.lineTo(jx(bike.frontWheel.x), jy(bike.frontWheel.y));
  ctx.stroke();

  // Seatpost, stem & curved cruiser handlebars
  ctx.lineWidth = isFill ? 3.4 : strokeWidth * 0.85;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();

  // Saddle & miniature brass bicycle bell silhouette
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15, 5, -0.06, 0, Math.PI * 2);
  emitShape(0.8);

  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.4, Math.PI, 0);
  ctx.closePath();
  emitShape(0.8);

  // Cranks & pedals
  ctx.lineWidth = isFill ? 3.4 : strokeWidth * 0.78;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  // --- C. Articulated 2-Bone Pelican Legs & Spindly Expressionist Webbed Feet ---
  const drawLeg = (leg) => {
    ctx.lineWidth = isFill ? 4.4 : strokeWidth * 0.88;
    ctx.beginPath();
    ctx.moveTo(jx(leg.root.x), jy(leg.root.y));
    ctx.lineTo(jx(leg.mid.x), jy(leg.mid.y));
    ctx.lineTo(jx(leg.end.x), jy(leg.end.y));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 13 + clawStretch, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 8 + clawStretch * 0.6, leg.end.y + 5.5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    emitShape(0.75);
  };
  drawLeg(pelican.legFar);
  drawLeg(pelican.legNear);

  // --- D. Jagged Expressionist Tail Plume & Hunched Pelican Torso ---
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(jx(pelican.tailTip.x - tailStretch), jy(pelican.tailTip.y - 4 * loom));
  ctx.lineTo(pelican.tailTip.x + 4 - tailStretch * 0.4, pelican.tailTip.y + 5);
  ctx.lineTo(jx(pelican.tailTip.x - tailStretch * 0.65), jy(pelican.tailTip.y + 12));
  ctx.lineTo(pelican.tailBase.x + 5, pelican.tailBase.y + 11);
  ctx.closePath();
  emitShape(0.9);

  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 10,
    pelican.chest.y - 26 - 3 * loom,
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
  emitShape(1.0);

  // --- E. Far & Near Wings + Spindly Nosferatu Wingtip "Talons" Curving Around Handlebar! ---
  ctx.lineWidth = isFill ? 3.2 : strokeWidth * 0.78;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x,
    pelican.wingFar.mid.y + 7,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.stroke();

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
  emitShape(0.95);

  if (loom > 0.12) {
    ctx.lineWidth = isFill ? 2.4 : strokeWidth * 0.65;
    const gx = pelican.wingNear.end.x + 1;
    const gy = pelican.wingNear.end.y;
    for (let f = 0; f < 3; f++) {
      const fLen = (10 + f * 4.5) * loom;
      const ang = -0.45 + f * 0.38;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 2 + f * 2);
      ctx.quadraticCurveTo(
        gx + Math.cos(ang) * fLen * 0.6,
        gy + Math.sin(ang) * fLen * 0.38 - 3,
        gx + Math.cos(ang) * fLen,
        gy + Math.sin(ang) * fLen + 3
      );
      ctx.stroke();
    }
  }

  // --- F. Gaunt S-Curved Neck ---
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 4);
  ctx.bezierCurveTo(
    pelican.neckMid.x - 14,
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
  emitShape(1.0);

  // --- G. Signature Gular Pouch + Elongated Wickedly Hooked Nosferatu Pelican Bill ---
  const tipX = pelican.beakTip.x + beakExtraX;
  const tipY = pelican.beakTip.y - 2 * loom;
  const hookX = pelican.beakHook.x + beakExtraX + 3.5 * loom;
  const hookY = pelican.beakHook.y + beakHookDrop;
  const lowTipX = pelican.beakLowTip.x + beakExtraX * 0.94;
  const lowTipY = pelican.beakLowTip.y;

  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x + 4 * loom,
    pelican.pouchCtrl1.y + 4.5 * loom,
    pelican.pouchCtrl2.x + beakExtraX * 0.65,
    pelican.pouchCtrl2.y + 3.5 * loom,
    jx(lowTipX),
    jy(lowTipY)
  );
  ctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
  ctx.closePath();
  emitShape(1.0);

  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.quadraticCurveTo(
    (pelican.beakTopBase.x + tipX) * 0.54,
    pelican.beakTopBase.y - 3,
    jx(tipX),
    jy(tipY)
  );
  ctx.lineTo(jx(hookX), jy(hookY));
  ctx.lineTo(tipX - 5, tipY + 5);
  ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
  ctx.closePath();
  emitShape(1.0);

  // --- H. Head Crown & Spiky Expressionist Orlok Crest Tufts ---
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  emitShape(1.0);

  ctx.lineWidth = isFill ? 3.4 : strokeWidth * 0.78;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(
    pelican.crest[1].x - crestStretch * 0.4,
    pelican.crest[1].y - 7 - 3.5 * loom,
    jx(pelican.crest[1].x - crestStretch),
    jy(pelican.crest[1].y - 5 * loom)
  );
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 3);
  ctx.lineTo(jx(pelican.crest[2].x - crestStretch * 0.92), jy(pelican.crest[2].y + 1));
  ctx.moveTo(pelican.head.x - 5, pelican.head.y - 12);
  ctx.lineTo(jx(pelican.head.x - 16 - crestStretch * 0.72), jy(pelican.head.y - 22 - 4.5 * loom));
  ctx.stroke();

  ctx.restore();
}

/**
 * Render ONLY the eerie stretched Expressionist wall shadow (with multi-ring soft optical
 * candlelight penumbra, unified seam-free offscreen compositing, and subtle plaster bleed-through).
 * NO solid colored pelican is ever drawn!
 */
function drawNosferatuPelicanShadow(ctx, pose, track, renderScale, candleFlicker, ePulse) {
  const bufScale = clamp(renderScale || 1, 1, 2);
  const scratch = getScratchBuffer('s14_shadow_sil', PANEL_SIZE, PANEL_SIZE, bufScale);
  const sctx = scratch.getContext('2d');

  // Clear pooled scratch canvas completely (pure function guarantee!)
  sctx.save();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  sctx.clearRect(0, 0, scratch.width, scratch.height);
  sctx.scale(bufScale, bufScale);

  const liveShear = track.shearX - candleFlicker * 0.20 * (0.25 + track.loom);
  sctx.translate(track.x, track.y);
  sctx.rotate(track.tilt);
  sctx.transform(1, 0, liveShear, 1, 0, 0);
  sctx.scale(track.scaleX, track.scaleY);

  traceAndRenderExpressionistPelican(sctx, pose, {
    loom: track.loom,
    mode: 'shadowFill',
    color: PALETTE.pitchShadow,
  });
  sctx.restore();

  // Slightly hollow the solid black core at peak electricPulse so glowing CRT vectors take over!
  const umbraAlpha = lerp(0.92, 0.54, ePulse * ePulse);
  const penumbraSpread = lerp(2.8, 8.2, track.loom);

  ctx.save();
  // Clip cleanly so shadow projects onto the plaster wall & treads above the deep cellar plinth
  const stairPts = buildStaircasePolygonPoints();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(PANEL_SIZE, 0);
  ctx.lineTo(PANEL_SIZE, ROAD_Y + 14);
  for (let i = stairPts.length - 1; i >= 0; i--) {
    const [sx, sy] = stairPts[i];
    ctx.lineTo(sx, sy + 14);
  }
  ctx.closePath();
  ctx.clip();

  // Pass 1: Wide dreamy optical candlelight penumbra ring (8 radial taps -> zero aliasing!)
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.085 * (1 - ePulse * 0.45);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.drawImage(
      scratch,
      Math.cos(a) * penumbraSpread,
      Math.sin(a) * penumbraSpread - penumbraSpread * 0.15,
      PANEL_SIZE,
      PANEL_SIZE
    );
  }

  // Pass 2: Medium-tight inner penumbra halo
  ctx.globalAlpha = 0.15 * (1 - ePulse * 0.4);
  const innerR = penumbraSpread * 0.42;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    ctx.drawImage(scratch, Math.cos(a) * innerR, Math.sin(a) * innerR, PANEL_SIZE, PANEL_SIZE);
  }

  // Pass 3: Deep velvety pitch-black umbra core (multiply + source-over hybrid lets plaster grain breathe!)
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.64 * umbraAlpha;
  ctx.drawImage(scratch, 0, 0, PANEL_SIZE, PANEL_SIZE);

  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 0.78 * umbraAlpha;
  ctx.drawImage(scratch, 0, 0, PANEL_SIZE, PANEL_SIZE);

  // Subtle localized contact shadows grounding rear & front wheels cleanly on the stone treads!
  const wheelSpan = 58 * track.scaleX;
  const rearX = track.x - Math.cos(track.tilt) * wheelSpan;
  const frontX = track.x + Math.cos(track.tilt) * wheelSpan;
  ctx.fillStyle = `rgba(10, 9, 7, ${(0.36 * (1 - ePulse * 0.5)).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(rearX, evalSmoothStairY(rearX) + 1.5, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(frontX, evalSmoothStairY(frontX) + 1.5, 22, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/* ============================================================================
 * 4. SPECIAL 14 → 15 ELECTRIFIED SHADOW TRANSITION (CRT PHOSPHOR GREEN!)
 * ========================================================================== */

function drawElectrifiedShadowVectors(ctx, pose, track, globalT, ePulse) {
  if (ePulse <= 0.005) return;

  const sparkTick = Math.floor(globalT * 30);
  const rng = createRng(`s14_elec_${sparkTick}`);
  const liveShear = track.shearX;

  ctx.save();

  // 1. Eerie phosphor-green CRT light spill illuminating the Gothic oak door, stone wall & right frame!
  const spillX = clamp(track.x + 20, 720, 1000);
  const spillY = track.y - 115;
  const spillR = 240 + ePulse * 145;
  const wallGlow = ctx.createRadialGradient(spillX, spillY, 16, spillX, spillY, spillR);
  wallGlow.addColorStop(0.0, `rgba(66, 255, 132, ${(0.30 * ePulse).toFixed(3)})`);
  wallGlow.addColorStop(0.45, `rgba(25, 196, 88, ${(0.15 * ePulse).toFixed(3)})`);
  wallGlow.addColorStop(1.0, 'rgba(25, 196, 88, 0)');
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = wallGlow;
  ctx.fillRect(Math.max(0, spillX - spillR), Math.max(0, spillY - spillR), spillR * 2, spillR * 2);

  // Subtle green electric edge charge along right picture-frame border & ROAD_Y = 790 threshold!
  const edgeGrad = ctx.createLinearGradient(935, 0, PANEL_SIZE, 0);
  edgeGrad.addColorStop(0, 'rgba(66, 255, 132, 0)');
  edgeGrad.addColorStop(1, `rgba(66, 255, 132, ${(0.38 * ePulse).toFixed(3)})`);
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(935, ROAD_Y - 320, 65, 360);

  // Energized CRT green horizon baseline spreading along ROAD_Y = 790 toward Frame 15!
  ctx.globalCompositeOperation = 'lighter';
  const baseStart = lerp(960, 825, ePulse);
  const baseGrad = ctx.createLinearGradient(baseStart, ROAD_Y, PANEL_SIZE, ROAD_Y);
  baseGrad.addColorStop(0, 'rgba(66, 255, 132, 0)');
  baseGrad.addColorStop(0.6, `rgba(66, 255, 132, ${(0.65 * ePulse).toFixed(3)})`);
  baseGrad.addColorStop(1, `rgba(220, 255, 234, ${(0.90 * ePulse).toFixed(3)})`);
  ctx.strokeStyle = baseGrad;
  ctx.shadowColor = PALETTE.electricMain;
  ctx.shadowBlur = 10 * ePulse;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(baseStart, ROAD_Y + 1);
  ctx.lineTo(PANEL_SIZE, ROAD_Y + 1);
  ctx.stroke();

  // 2. Multi-pass CRT Oscilloscope Phosphor-Green Vector Contours tracing the shadow silhouette!
  ctx.save();
  ctx.translate(track.x, track.y);
  ctx.rotate(track.tilt);
  ctx.transform(1, 0, liveShear, 1, 0, 0);
  ctx.scale(track.scaleX, track.scaleY);

  // Pass A: Broad phosphor bloom afterglow halo
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = PALETTE.electricMain;
  ctx.shadowBlur = 18 * ePulse;
  ctx.globalAlpha = clamp(0.48 * ePulse, 0, 0.74);
  traceAndRenderExpressionistPelican(ctx, pose, {
    loom: track.loom,
    mode: 'electricStroke',
    color: PALETTE.electricBloom,
    strokeWidth: 5.4,
    jitterSeed: sparkTick * 7 + 1,
    jitterAmp: 1.45 * ePulse,
  });

  // Pass B: Crisp glowing CRT phosphor-green vector trace
  ctx.shadowBlur = 10 * ePulse;
  ctx.globalAlpha = clamp(0.94 * ePulse, 0, 1);
  traceAndRenderExpressionistPelican(ctx, pose, {
    loom: track.loom,
    mode: 'electricStroke',
    color: PALETTE.electricMain,
    strokeWidth: 2.55,
    jitterSeed: sparkTick * 7 + 2,
    jitterAmp: 0.9 * ePulse,
  });

  // Pass C: Incandescent white-green CRT electron beam core
  ctx.shadowBlur = 0;
  ctx.globalAlpha = clamp(0.88 * Math.pow(ePulse, 0.78), 0, 0.96);
  traceAndRenderExpressionistPelican(ctx, pose, {
    loom: track.loom,
    mode: 'electricStroke',
    color: PALETTE.electricCore,
    strokeWidth: 1.15,
    jitterSeed: sparkTick * 7 + 3,
    jitterAmp: 0.35 * ePulse,
  });
  ctx.restore();

  // 3. Crackling high-voltage electric arcs snapping off shadow toward the right seam (x = 1000)!
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arcOrigins = [
    { x: track.x + 86 * track.scaleX, y: track.y - 172 * track.scaleY }, // hooked beak tip
    { x: track.x + 56 * track.scaleX, y: track.y - 36 * track.scaleY }, // front wheel hub
    { x: track.x + 28 * track.scaleX, y: track.y - 110 * track.scaleY }, // handlebars
    { x: track.x - 16 * track.scaleX, y: track.y - 148 * track.scaleY }, // crest/shoulder
  ];

  const arcCount = ePulse > 0.32 ? arcOrigins.length : 2;
  for (let i = 0; i < arcCount; i++) {
    const o = arcOrigins[i];
    const reachX = Math.min(PANEL_SIZE + 8, o.x + rng.range(38, 102) * (0.4 + ePulse * 0.88));
    const reachY = o.y + rng.range(-36, 36);
    const segs = 5;

    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    for (let s = 1; s < segs; s++) {
      const f = s / segs;
      const px = lerp(o.x, reachX, f) + rng.range(-7, 7);
      const py = lerp(o.y, reachY, f) + rng.range(-13, 13);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(reachX, reachY);

    ctx.strokeStyle = PALETTE.electricMain;
    ctx.shadowColor = PALETTE.electricMain;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2.6 * ePulse + 0.85;
    ctx.globalAlpha = 0.86 * ePulse;
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = PALETTE.electricCore;
    ctx.lineWidth = 1.05;
    ctx.globalAlpha = 0.92 * ePulse;
    ctx.stroke();
  }

  // Tiny sizzling phosphor sparks orbiting the energized silhouette
  const sparkCount = Math.round(16 * ePulse);
  ctx.shadowBlur = 0;
  for (let i = 0; i < sparkCount; i++) {
    const sx = track.x + rng.range(-95, 135);
    const sy = track.y - rng.range(8, 235);
    const sz = rng.range(1.4, 3.2);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.electricCore : PALETTE.electricMain;
    ctx.globalAlpha = rng.range(0.45, 0.95) * ePulse;
    ctx.fillRect(sx, sy, sz, sz);
  }

  ctx.restore();
}

/* ============================================================================
 * 5. AUTHENTIC 1922 SILENT-FILM STOCK OVERLAYS (GRAIN, SCRATCHES, FLICKER, IRIS)
 * ========================================================================== */

function drawSilentFilmOverlays(ctx, globalT, flickerVal, ePulse) {
  const filmFrame = Math.floor(globalT * 18); // Authentic 1922 ~18fps silent film cadence
  const rng = createRng(`nosferatu_film_${filmFrame}`);

  ctx.save();

  // 1. Subtle 1920s projector exposure flicker
  if (Math.abs(flickerVal) > 0.002) {
    ctx.fillStyle =
      flickerVal > 0
        ? `rgba(234, 224, 194, ${Math.min(0.055, flickerVal * 0.9).toFixed(4)})`
        : `rgba(10, 9, 7, ${Math.min(0.065, -flickerVal * 1.1).toFixed(4)})`;
    ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);
  }

  // 2. Deterministic silver-gelatin film grain
  drawFilmGrain(ctx, PANEL_SIZE, PANEL_SIZE, filmFrame, 0.088);

  // 3. Fine vertical silent-film celluloid emulsion scratches & dust flecks
  const scratchCount = 3 + (filmFrame % 2);
  for (let i = 0; i < scratchCount; i++) {
    const trackSeed = createRng(`scratch_track_${i}_${Math.floor(filmFrame / 14)}`);
    const baseX = trackSeed.range(70, 930);
    const sx = baseX + rng.range(-2.2, 2.2);
    const isLight = i % 2 === 0;
    const y0 = rng.chance(0.55) ? 0 : rng.range(0, 320);
    const y1 = rng.chance(0.6) ? PANEL_SIZE : rng.range(620, PANEL_SIZE);
    ctx.strokeStyle = isLight
      ? `rgba(230, 220, 190, ${rng.range(0.08, 0.16).toFixed(3)})`
      : `rgba(10, 9, 7, ${rng.range(0.10, 0.20).toFixed(3)})`;
    ctx.lineWidth = rng.range(0.6, 1.35);
    ctx.beginPath();
    ctx.moveTo(sx, y0);
    ctx.lineTo(sx + rng.range(-1.5, 1.5), y1);
    ctx.stroke();
  }

  for (let d = 0; d < 9; d++) {
    const dx = rng.range(50, 950);
    const dy = rng.range(50, 950);
    const dr = rng.range(0.8, 2.2);
    ctx.fillStyle = rng.chance(0.65) ? 'rgba(12, 10, 8, 0.28)' : 'rgba(235, 226, 198, 0.26)';
    ctx.beginPath();
    ctx.arc(dx, dy, dr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Dramatic Circular Silent-Cinema Iris Vignette (classic 1922 Murnau framing!)
  // Shifts slightly open toward the right seam during electrification so green CRT vectors punch cleanly
  const irisCx = 502 + ePulse * 42;
  const irisCy = 488;
  const irisInner = 348 + ePulse * 48;
  const irisOuter = 656 + ePulse * 40;
  const irisGrad = ctx.createRadialGradient(irisCx, irisCy, irisInner, irisCx, irisCy, irisOuter);
  irisGrad.addColorStop(0.0, 'rgba(8, 7, 5, 0)');
  irisGrad.addColorStop(0.56, 'rgba(10, 9, 7, 0.13)');
  irisGrad.addColorStop(0.82, 'rgba(10, 9, 7, 0.54)');
  irisGrad.addColorStop(0.95, 'rgba(8, 7, 5, 0.82)');
  irisGrad.addColorStop(1.0, 'rgba(6, 5, 4, 0.92)');
  ctx.fillStyle = irisGrad;
  ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);

  // Subtle rounded vintage silent-film projection gate hairline
  ctx.strokeStyle = 'rgba(208, 196, 164, 0.11)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(10, 10, PANEL_SIZE - 20, PANEL_SIZE - 20, 26);
  ctx.stroke();

  ctx.restore();
}

/* ============================================================================
 * 6. 1922 GERMAN EXPRESSIONIST ART DECO SILENT-FILM INTERTITLE TITLE CARD
 * ========================================================================== */

function drawNosferatuIntertitle(ctx, localT) {
  const fadeIn = smoothstep(0.08, 0.48, localT);
  if (fadeIn <= 0.005) return;

  const x = 34;
  const y = 28;
  const cardW = 356;
  const cardH = 118;
  const cream = '#f2e9cf';
  const muted = '#d1c4a2';
  const goldLine = 'rgba(218, 206, 174, 0.82)';

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.translate(x - (1 - fadeIn) * 12, y);

  // Matte velvet silent-intertitle card backing
  ctx.fillStyle = 'rgba(11, 10, 8, 0.91)';
  ctx.fillRect(0, 0, cardW, cardH);

  // Outer crisp hairline border
  ctx.strokeStyle = goldLine;
  ctx.lineWidth = 1.9;
  ctx.strokeRect(4, 4, cardW - 8, cardH - 8);

  // Inner Art Deco stepped hairline frame
  ctx.strokeStyle = 'rgba(204, 191, 158, 0.50)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(10, 10, cardW - 20, cardH - 20);

  // Expressionist geometric Art Deco corner brackets + tiny diamond lozenges
  const corners = [
    [4, 4, 1, 1],
    [cardW - 4, 4, -1, 1],
    [4, cardH - 4, 1, -1],
    [cardW - 4, cardH - 4, -1, -1],
  ];
  ctx.strokeStyle = cream;
  ctx.fillStyle = cream;
  ctx.lineWidth = 2.0;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 18, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * 18);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + dx * 12, cy + dy * 6);
    ctx.lineTo(cx + dx * 6, cy + dy * 6);
    ctx.lineTo(cx + dx * 6, cy + dy * 12);
    ctx.stroke();

    const lx = cx + dx * 13;
    const ly = cy + dy * 13;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 2.6);
    ctx.lineTo(lx + 2.6, ly);
    ctx.lineTo(lx, ly + 2.6);
    ctx.lineTo(lx - 2.6, ly);
    ctx.closePath();
    ctx.fill();
  }

  // Era numeral cartouche (`14`) on left side
  ctx.strokeStyle = 'rgba(218, 206, 174, 0.60)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(22, 23, 36, 36);
  ctx.fillStyle = cream;
  ctx.font = '700 18px "Georgia", "Bodoni 72", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('14', 40, 42);

  // Chinese Title: 《诺斯费拉图》
  ctx.fillStyle = cream;
  ctx.font = '700 32px "Songti SC", "STSong", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(META.cn, 68, 22);

  // Art Deco horizontal divider rule with central lozenge
  const divY = 66;
  ctx.strokeStyle = 'rgba(218, 206, 174, 0.56)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(24, divY);
  ctx.lineTo(164, divY);
  ctx.moveTo(192, divY);
  ctx.lineTo(cardW - 24, divY);
  ctx.stroke();

  ctx.fillStyle = muted;
  ctx.beginPath();
  ctx.moveTo(178, divY - 4.2);
  ctx.lineTo(185, divY);
  ctx.lineTo(178, divY + 4.2);
  ctx.lineTo(171, divY);
  ctx.closePath();
  ctx.fill();

  // Crisp English title + silent-film date (`Nosferatu  —  1922`)
  ctx.fillStyle = cream;
  ctx.font = 'italic 600 20px "Georgia", "Bodoni 72", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(META.en, 32, 74);

  ctx.fillStyle = muted;
  ctx.font = '700 18px "Georgia", "Menlo", serif';
  ctx.textAlign = 'right';
  ctx.fillText(`— ${META.era} —`, cardW - 28, 75);

  ctx.restore();
}

/* ============================================================================
 * SCENE EXPORT
 * ========================================================================== */

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, effectiveScale, electricPulse = 0 } = env;

    // 1. Baked 4K Gothic Castle Staircase Wall + Pointed-Arch Barred Window + Moonlit Oak Door
    const wall = getCastleWallLayer(renderScale);
    ctx.drawImage(wall, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // Deterministic 1922 silent-film flicker & candlelight sway
    const filmStep = Math.floor(globalT * 18);
    const rngFlick = createRng(`nos_flick_${filmStep}`);
    const flickerVal =
      Math.sin(globalT * 19.7) * 0.014 +
      Math.sin(globalT * 41.3) * 0.009 +
      (rngFlick.float() - 0.5) * 0.024;
    const candleFlicker =
      Math.sin(globalT * 13.1) * 0.03 + Math.sin(globalT * 29.3) * 0.02 + flickerVal * 0.5;

    // 2. Live flickering stairwell candle & lazy drifting dust motes in the moonlight beam
    drawCandleAndDust(ctx, globalT, candleFlicker);

    // 3. Compute 14 -> 15 Electrified Shadow Transition intensity (starts gently at localT > 5.12s,
    //    surges smoothly with env.electricPulse peaking right at t = 89.0s crossing into Scene 15!)
    const preSpark = smoothstep(5.12, 5.45, localT) * 0.24;
    const ePulse = clamp(Math.max(electricPulse, preSpark), 0, 1);

    // 4. CORE GAG: NO physical pelican — ONLY its grotesque elongated Expressionist shadow
    //    creeping up the staircase wall, then electrifying into CRT phosphor green at the right seam!
    if (pelicanLocalX > -175 && pelicanLocalX < PANEL_SIZE + 175) {
      const track = getShadowTrack(pelicanLocalX);

      // Eerie beak-opening croak right at the Bar 2 staircase peak (localT ~ 2.4..3.8s)
      const eerieOpen = smoothstep(2.35, 2.95, localT) * (1 - smoothstep(3.35, 3.95, localT)) * 0.26;
      const pose = computePelicanPose(globalT, {
        scale: 1.24,
        tilt: 0,
        beakOpen: eerieOpen,
        headNod: Math.sin(globalT * 2.4) * 0.18 * track.loom,
      });

      // Pitch-black Expressionist wall shadow with soft optical candlelight penumbra
      drawNosferatuPelicanShadow(
        ctx,
        pose,
        track,
        effectiveScale || renderScale,
        candleFlicker,
        ePulse
      );

      // Special 14 -> 15 electrified green oscilloscope vector contour ignition!
      drawElectrifiedShadowVectors(ctx, pose, track, globalT, ePulse);
    }

    // 5. Authentic 1922 silent-film grain, fine vertical scratches, projector flicker & circular iris vignette
    drawSilentFilmOverlays(ctx, globalT, flickerVal, ePulse);

    // 6. Top-left 1922 Weimar Art Deco Silent-Film Intertitle Era Title Card
    drawNosferatuIntertitle(ctx, localT);
  },
};
