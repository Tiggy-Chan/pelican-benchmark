/**
 * Scene 18: 蒸汽波 · Vaporwave (2010s retro-futuristic mallsoft & VHS aesthetic)
 * Time span: 107.0 – 113.0 s (3 bars @ 120 BPM)
 *
 * 100% original procedural Vaporwave composition (zero copyrighted album covers or logos):
 * - Vivid pink-purple-cyan twilight sky with twinkling star flecks, low-poly synth mountains,
 *   and a giant glowing horizontally sliced sunset sun
 * - Infinite luminous perspective grid (y = 540..1000) with floating pastel pink-cyan
 *   checkerboard horizon strip and glowing electric-cyan highway track aligned to ROAD_Y = 790
 * - Geometric low-poly faceted palm trees flanking left & right, swaying in a slow breeze
 * - Exquisitely sculpted procedural faceted white classical marble bust on a fluted Doric
 *   pedestal (right-midground), dual-lit in pink and cyan neon, watching in marble stillness
 * - Chrome-and-neon Vaporwave pelican wearing sleek 80s neon shades, leaving a glowing
 *   cyan/magenta dream-trail and subtle floor reflection across the grid
 * - Bar-2 VHS Tape-Skip Stutter Gag (localT = 2.50–3.50s, 4 half-beat skips of 0.25s):
 *   analog horizontal tracking slice tears, cyan/magenta RGB chromatic shift, tracking static
 *   band, and a beat-synced half-beat loop-hitch on grid & pelican motion!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, createCanvas, createRng } from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[17];

const HORIZON_Y = 540;
const VP_X = 500;
const GROUND_H = PANEL_SIZE - HORIZON_Y; // 460

const PALETTE = {
  skyTop: '#1c0836',
  skyUpper: '#56157a',
  skyMid: '#b8329e',
  skyPeach: '#ff88a8',
  skyHorizon: '#4df3ff',
  sunTop: '#fff3a8',
  sunGold: '#ffd166',
  sunPeach: '#ff7b9c',
  sunMagenta: '#e62396',
  neonCyan: '#3cf2ff',
  neonCyanSoft: '#9af8ff',
  neonMagenta: '#ff47b8',
  neonPink: '#ff8fa3',
  groundTop: '#140529',
  groundMid: '#210942',
  groundBot: '#0f0321',
  marbleWhite: '#f6f2fb',
  marblePearl: '#e8dff3',
  marbleMid: '#c6b8dc',
  marbleShadow: '#8c79ab',
  marbleDeep: '#564278',
  marblePink: '#ffb5e0',
  marbleCyan: '#88f5ff',
};

// Reusable pure-render scratch buffer for Bar-2 VHS horizontal tracking slice displacement
// (cleared & overwritten in full on every glitch frame — zero inter-frame state).
let vhsScratchCanvas = null;
function getVhsScratch(pixelSize) {
  const px = Math.max(128, Math.round(pixelSize));
  if (!vhsScratchCanvas) {
    vhsScratchCanvas = createCanvas(px, px);
  } else if (vhsScratchCanvas.width !== px || vhsScratchCanvas.height !== px) {
    vhsScratchCanvas.width = px;
    vhsScratchCanvas.height = px;
  }
  return vhsScratchCanvas;
}

/**
 * Pure VHS analog tape-wow & Bar-2 half-beat tape-skip stutter evaluator.
 * Syncs with the 4 half-beat skips (0.25 s each) across localT = 2.50..3.50 s.
 */
function computeTapeState(localT, isHeroTile) {
  // Subtle 0.5 Hz analog VHS wow/flutter across the entire scene
  const wowX = Math.sin(localT * Math.PI) * 1.15;
  const wowY = Math.cos(localT * Math.PI + 0.7) * 0.65;

  const inWindow = localT >= 2.48 && localT <= 3.54;
  if (!inWindow) {
    return {
      wowX,
      wowY,
      inStutter: false,
      skipIndex: 0,
      skipPhase: 0,
      glitchStrength: 0,
      chromaShift: 1.4,
      pelicanHitchX: 0,
      poseTimeOffset: 0,
      gridTimeOffset: 0,
    };
  }

  const envIn = smoothstep(2.48, 2.50, localT);
  const envOut = 1 - smoothstep(3.46, 3.53, localT);
  const stutterEnv = envIn * envOut;

  const rel = clamp(localT - 2.5, 0, 0.9999);
  const skipIndex = Math.min(3, Math.floor(rel / 0.25));
  const skipPhase = (rel - skipIndex * 0.25) / 0.25; // [0, 1)

  // Sharp impulse on every 0.25s skip hit (peaks right at 2.50, 2.75, 3.00, 3.25)
  const hitSpike = Math.exp(-skipPhase * 4.4);
  const rawGlitch = (0.38 + 0.62 * hitSpike) * stutterEnv;
  const glitchStrength = isHeroTile ? rawGlitch * 0.26 : rawGlitch;

  // Bounded tape-skip loop-hitch smoothly joined at 2.48s and 3.53s
  const saw = -1.0 + skipPhase * 1.32;
  const pelicanHitchX = isHeroTile ? 0 : stutterEnv * saw * 22;
  const poseTimeOffset = isHeroTile ? 0 : stutterEnv * (-0.16 * (1 - skipPhase));
  const gridTimeOffset = isHeroTile ? 0 : stutterEnv * (-skipIndex * 0.23 - (1 - skipPhase) * 0.08);

  return {
    wowX,
    wowY,
    inStutter: stutterEnv > 0.04,
    skipIndex,
    skipPhase,
    glitchStrength,
    chromaShift: 1.4 + glitchStrength * 7.8,
    pelicanHitchX,
    poseTimeOffset,
    gridTimeOffset,
  };
}

/**
 * Draw a filled low-poly triangle facet with optional delicate neon edge highlight.
 */
function drawFacet(ctx, p0, p1, p2, fill, edgeColor = null, edgeWidth = 0.8, edgeAlpha = 0.45) {
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.lineTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edgeColor) {
    ctx.save();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = edgeWidth;
    ctx.globalAlpha *= edgeAlpha;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Draw a filled low-poly polygon with subtle edge definition.
 */
function drawPoly(ctx, pts, fill, edgeColor = null, edgeWidth = 0.85, edgeAlpha = 0.42) {
  if (!pts || pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edgeColor) {
    ctx.save();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = edgeWidth;
    ctx.globalAlpha *= edgeAlpha;
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Baked static Vaporwave twilight sky, soft dreamy horizon clouds, low-poly distant mountain
 * range, and deep twilight ground plane.
 */
function getBackdropLayer(renderScale) {
  return bakeLayer('s18_vaporwave_backdrop_v1', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    const rng = createRng('vaporwave_sky_1988');

    // 1. Vivid pink-purple-cyan neon twilight sky (y = 0..HORIZON_Y)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
    skyGrad.addColorStop(0.0, PALETTE.skyTop);
    skyGrad.addColorStop(0.28, '#4a1270');
    skyGrad.addColorStop(0.56, PALETTE.skyMid);
    skyGrad.addColorStop(0.81, PALETTE.skyPeach);
    skyGrad.addColorStop(0.95, '#ffbad2');
    skyGrad.addColorStop(1.0, PALETTE.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, HORIZON_Y + 2);

    // Subtle starry zenith nebula bloom
    const zenithGlow = ctx.createRadialGradient(500, 390, 40, 500, 420, 480);
    zenithGlow.addColorStop(0, 'rgba(255, 160, 210, 0.36)');
    zenithGlow.addColorStop(0.45, 'rgba(205, 58, 175, 0.14)');
    zenithGlow.addColorStop(1, 'rgba(28, 8, 54, 0)');
    ctx.fillStyle = zenithGlow;
    ctx.fillRect(0, 0, w, HORIZON_Y);

    // Static distant star dust flecks in upper twilight sky
    for (let i = 0; i < 110; i++) {
      const sx = rng.range(10, w - 10);
      const sy = Math.pow(rng.float(), 1.45) * 320;
      const sr = rng.range(0.6, 1.9);
      const col = rng.chance(0.4)
        ? 'rgba(130, 248, 255, 0.72)'
        : rng.chance(0.5)
          ? 'rgba(255, 224, 245, 0.78)'
          : 'rgba(255, 215, 140, 0.65)';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft dreamy pastel vapor clouds floating horizontally across mid-sky
    const cloudBands = [
      { cx: 235, cy: 268, rx: 145, ry: 22, col: 'rgba(255, 162, 214, 0.16)' },
      { cx: 790, cy: 235, rx: 165, ry: 24, col: 'rgba(138, 240, 255, 0.14)' },
      { cx: 310, cy: 365, rx: 190, ry: 18, col: 'rgba(255, 185, 215, 0.18)' },
      { cx: 745, cy: 350, rx: 170, ry: 16, col: 'rgba(255, 154, 218, 0.15)' },
    ];
    for (const c of cloudBands) {
      const g = ctx.createRadialGradient(c.cx, c.cy, 6, c.cx, c.cy, c.rx);
      g.addColorStop(0, c.col);
      g.addColorStop(1, 'rgba(255, 160, 210, 0)');
      ctx.save();
      ctx.translate(c.cx, c.cy);
      ctx.scale(1, c.ry / c.rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Distant low-poly faceted synthwave mountain ridges flanking the sunset (leaving center gap for sun!)
    const leftPeaks = [
      [0, 488],
      [62, 466],
      [130, 492],
      [196, 456],
      [268, 498],
      [338, 478],
      [415, 524],
      [455, HORIZON_Y],
    ];
    const rightPeaks = [
      [545, HORIZON_Y],
      [592, 518],
      [655, 480],
      [730, 502],
      [818, 458],
      [898, 486],
      [956, 462],
      [1000, 482],
    ];

    const drawMountainRange = (peaks, sunOnRight) => {
      for (let i = 0; i < peaks.length - 1; i++) {
        const a = peaks[i];
        const b = peaks[i + 1];
        const midX = (a[0] + b[0]) * 0.5;
        const baseA = [a[0], HORIZON_Y];
        const baseMid = [midX, HORIZON_Y];
        const baseB = [b[0], HORIZON_Y];

        const peak = a[1] < b[1] ? a : b;
        // Split each mountain ridge into a magenta sun-facing facet & cyan/violet shadow facet
        const leftShade = sunOnRight ? '#2a0d4f' : '#531978';
        const rightShade = sunOnRight ? '#5c1a7d' : '#260c49';
        drawFacet(ctx, a, peak, baseMid, leftShade, '#ff5cc8', 0.85, 0.35);
        drawFacet(ctx, peak, b, baseMid, rightShade, '#3cf2ff', 0.85, 0.38);
        drawFacet(ctx, a, baseA, baseMid, '#1d0738', null);
        drawFacet(ctx, b, baseMid, baseB, '#1a0634', null);
      }
      // Glowing synth ridge outline
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(peaks[0][0], peaks[0][1]);
      for (let i = 1; i < peaks.length; i++) {
        ctx.lineTo(peaks[i][0], peaks[i][1]);
      }
      ctx.strokeStyle = sunOnRight ? 'rgba(255, 110, 212, 0.7)' : 'rgba(92, 245, 255, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    };

    drawMountainRange(leftPeaks, true);
    drawMountainRange(rightPeaks, false);

    // 2. Ground plane base below horizon (y = HORIZON_Y..1000)
    const groundGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, h);
    groundGrad.addColorStop(0.0, '#2a0c52');
    groundGrad.addColorStop(0.14, PALETTE.groundMid);
    groundGrad.addColorStop(0.55, '#15052e');
    groundGrad.addColorStop(1.0, PALETTE.groundBot);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, HORIZON_Y, w, h - HORIZON_Y);

    // Horizon electric-cyan + pink atmospheric glow band straddling y = 540
    const horizonBloom = ctx.createLinearGradient(0, HORIZON_Y - 32, 0, HORIZON_Y + 56);
    horizonBloom.addColorStop(0.0, 'rgba(77, 243, 255, 0)');
    horizonBloom.addColorStop(0.38, 'rgba(77, 243, 255, 0.45)');
    horizonBloom.addColorStop(0.52, 'rgba(255, 128, 206, 0.36)');
    horizonBloom.addColorStop(1.0, 'rgba(77, 243, 255, 0)');
    ctx.fillStyle = horizonBloom;
    ctx.fillRect(0, HORIZON_Y - 32, w, 88);

    // Subtle analog film/VHS fine grain patina across backdrop
    for (let i = 0; i < 1400; i++) {
      const gx = rng.range(0, w);
      const gy = rng.range(0, h);
      ctx.fillStyle = rng.chance(0.5)
        ? 'rgba(255, 220, 255, 0.032)'
        : 'rgba(18, 4, 38, 0.045)';
      ctx.fillRect(gx, gy, rng.range(1, 2.6), 1.2);
    }
  });
}

/**
 * Baked subtle VHS scanline overlay (drawn once per frame with a single drawImage!).
 */
function getScanlinesLayer(renderScale) {
  return bakeLayer('s18_vhs_scanlines_v1', PANEL_SIZE, PANEL_SIZE, renderScale, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(12, 2, 26, 0.14)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 1.4);
    }
    // Delicate CRT/VHS edge vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, 340, w * 0.5, h * 0.5, 730);
    vig.addColorStop(0, 'rgba(12, 2, 28, 0)');
    vig.addColorStop(1, 'rgba(14, 2, 30, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  });
}

/**
 * Exquisitely sculpted 100% original procedural Greco-Roman faceted white marble bust
 * resting on a fluted Doric pedestal, dual-lit in pink (left/sunset) & electric cyan (right).
 * Cached at native renderScale for razor-sharp 4K sculptural facets & marble veining!
 */
function getClassicalMarbleBustLayer(renderScale) {
  const W = 340;
  const H = 460;
  return bakeLayer('s18_marble_bust_v2', W, H, renderScale, (ctx) => {
    const cx = 170;
    const rng = createRng('classical_marble_bust_18');

    // Subtle cool-magenta/cyan architectural halo glow directly behind the marble bust
    const aura = ctx.createRadialGradient(cx, 175, 28, cx, 195, 155);
    aura.addColorStop(0, 'rgba(255, 130, 215, 0.24)');
    aura.addColorStop(0.55, 'rgba(60, 242, 255, 0.12)');
    aura.addColorStop(1, 'rgba(60, 242, 255, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, W, H);

    // =========================================================================
    // 1. FLUTED DORIC PEDESTAL & BASE PLINTH (y = 306..444)
    // =========================================================================
    // Glowing neon reflection ring underneath plinth on the grid floor
    ctx.save();
    const baseGlow = ctx.createRadialGradient(cx, 441, 14, cx, 441, 88);
    baseGlow.addColorStop(0, 'rgba(60, 242, 255, 0.48)');
    baseGlow.addColorStop(0.5, 'rgba(255, 71, 184, 0.24)');
    baseGlow.addColorStop(1, 'rgba(255, 71, 184, 0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath();
    ctx.ellipse(cx, 441, 88, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Base plinth steps (lower wide marble slab + upper torus molding)
    drawPoly(
      ctx,
      [
        [cx - 66, 442],
        [cx + 66, 442],
        [cx + 60, 428],
        [cx - 60, 428],
      ],
      '#d9cce9',
      '#7af6ff',
      0.9,
      0.45
    );
    // Pink left bevel + cyan right bevel on base
    drawPoly(
      ctx,
      [
        [cx - 66, 442],
        [cx - 24, 442],
        [cx - 20, 428],
        [cx - 60, 428],
      ],
      '#f8c2e5'
    );
    drawPoly(
      ctx,
      [
        [cx + 26, 442],
        [cx + 66, 442],
        [cx + 60, 428],
        [cx + 22, 428],
      ],
      '#84d8f2'
    );

    // Tapered Doric Column Shaft (y = 330..428)
    const colTopW = 45;
    const colBotW = 52;
    const colTopY = 330;
    const colBotY = 428;
    const shaftGrad = ctx.createLinearGradient(cx - colBotW, 0, cx + colBotW, 0);
    shaftGrad.addColorStop(0.0, '#ff9cd8'); // Left sunset pink rim
    shaftGrad.addColorStop(0.16, '#f6effb'); // Bright marble pearl
    shaftGrad.addColorStop(0.48, '#ddd1ee');
    shaftGrad.addColorStop(0.76, '#9f8ec0'); // Sculptural lavender core shadow
    shaftGrad.addColorStop(0.91, '#719dc4');
    shaftGrad.addColorStop(1.0, '#6af5ff'); // Right electric cyan rim
    drawPoly(
      ctx,
      [
        [cx - colTopW, colTopY],
        [cx + colTopW, colTopY],
        [cx + colBotW, colBotY],
        [cx - colBotW, colBotY],
      ],
      shaftGrad,
      '#ffffff',
      0.8,
      0.28
    );

    // 7 Crisp Concave Doric Vertical Flutes
    const fluteCount = 7;
    for (let i = 0; i < fluteCount; i++) {
      const u0 = -0.92 + (i / fluteCount) * 1.84;
      const u1 = -0.92 + ((i + 0.82) / fluteCount) * 1.84;
      const uMid = (u0 + u1) * 0.5;
      const topX0 = cx + u0 * colTopW;
      const topX1 = cx + u1 * colTopW;
      const botX0 = cx + u0 * colBotW;
      const botX1 = cx + u1 * colBotW;

      const fGrad = ctx.createLinearGradient(topX0, 0, topX1, 0);
      const isRightSide = uMid > 0.15;
      fGrad.addColorStop(0.0, isRightSide ? 'rgba(84, 62, 122, 0.52)' : 'rgba(128, 92, 165, 0.34)');
      fGrad.addColorStop(0.55, isRightSide ? 'rgba(130, 232, 255, 0.22)' : 'rgba(255, 224, 246, 0.30)');
      fGrad.addColorStop(1.0, isRightSide ? 'rgba(125, 245, 255, 0.45)' : 'rgba(255, 255, 255, 0.46)');

      drawPoly(
        ctx,
        [
          [topX0, colTopY + 5],
          [topX1, colTopY + 5],
          [botX1, colBotY - 3],
          [botX0, colBotY - 3],
        ],
        fGrad
      );

      // Sharp vertical arris ridge highlight between flutes
      ctx.save();
      ctx.strokeStyle = i < 3 ? 'rgba(255, 215, 244, 0.65)' : 'rgba(130, 248, 255, 0.55)';
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(topX1, colTopY + 3);
      ctx.lineTo(botX1, colBotY - 2);
      ctx.stroke();
      ctx.restore();
    }

    // Cast shadow right below capital echinus
    const capShadow = ctx.createLinearGradient(0, colTopY, 0, colTopY + 18);
    capShadow.addColorStop(0, 'rgba(54, 30, 92, 0.52)');
    capShadow.addColorStop(1, 'rgba(54, 30, 92, 0)');
    ctx.fillStyle = capShadow;
    ctx.fillRect(cx - colTopW, colTopY, colTopW * 2, 18);

    // Doric Capital: Necking ring + Echinus flare + Square Abacus slab (y = 304..332)
    drawPoly(
      ctx,
      [
        [cx - 49, 330],
        [cx + 49, 330],
        [cx + 58, 318],
        [cx - 58, 318],
      ],
      '#e4d8f4',
      '#ffffff',
      0.8,
      0.35
    );
    drawPoly(
      ctx,
      [
        [cx - 49, 330],
        [cx - 12, 330],
        [cx - 14, 318],
        [cx - 58, 318],
      ],
      '#ffc2e8'
    );
    drawPoly(
      ctx,
      [
        [cx + 22, 330],
        [cx + 49, 330],
        [cx + 58, 318],
        [cx + 28, 318],
      ],
      '#7fdcf2'
    );

    // Abacus slab
    const abacusGrad = ctx.createLinearGradient(cx - 64, 0, cx + 64, 0);
    abacusGrad.addColorStop(0.0, '#ffafe0');
    abacusGrad.addColorStop(0.22, '#faf6ff');
    abacusGrad.addColorStop(0.68, '#cbbbe0');
    abacusGrad.addColorStop(1.0, '#72f3ff');
    drawPoly(
      ctx,
      [
        [cx - 64, 318],
        [cx + 64, 318],
        [cx + 64, 305],
        [cx - 64, 305],
      ],
      abacusGrad,
      '#ffffff',
      0.9,
      0.4
    );

    // =========================================================================
    // 2. CLASSICAL BUST SOCLE & DRAPED GRECO-ROMAN SHOULDERS (y = 222..305)
    // =========================================================================
    // Turned circular marble pedestal foot (socle) supporting bust chest
    const socleGrad = ctx.createLinearGradient(cx - 32, 0, cx + 32, 0);
    socleGrad.addColorStop(0, '#ff9bd6');
    socleGrad.addColorStop(0.28, '#f5effc');
    socleGrad.addColorStop(0.72, '#9c88bd');
    socleGrad.addColorStop(1, '#6ef2ff');
    drawPoly(
      ctx,
      [
        [cx - 34, 305],
        [cx + 34, 305],
        [cx + 24, 294],
        [cx + 18, 282],
        [cx - 18, 282],
        [cx - 24, 294],
      ],
      socleGrad,
      '#ffffff',
      0.8,
      0.35
    );

    // Sculpted Bust Torso & Shoulders (classical curved truncation, faceted planes!)
    // Outer silhouette points:
    const shL = [cx - 72, 246];
    const shLT = [cx - 56, 224];
    const neckBL = [cx - 24, 212];
    const neckBR = [cx + 26, 210];
    const shRT = [cx + 62, 224];
    const shR = [cx + 76, 246];
    const chestMid = [cx - 6, 242];
    const chestBotL = [cx - 46, 274];
    const chestBotC = [cx, 286];
    const chestBotR = [cx + 48, 274];

    // Left sunlit-pink pectoral & draped fold facets
    drawFacet(ctx, shL, shLT, chestBotL, '#ffd2ee', '#ffffff', 0.7, 0.32);
    drawFacet(ctx, shLT, neckBL, chestMid, '#fcf8ff', '#ffd6f0', 0.7, 0.35);
    drawFacet(ctx, shLT, chestMid, chestBotL, '#f0e5fb', '#ffffff', 0.7, 0.25);
    drawFacet(ctx, neckBL, [cx - 4, 222], chestMid, '#f7f1fd', null);
    drawFacet(ctx, chestBotL, chestMid, chestBotC, '#ddd0ef', '#ffffff', 0.6, 0.22);

    // Right cyan-rim & cool lavender shaded chest + chlamys toga drape
    drawFacet(ctx, neckBL, neckBR, [cx - 4, 222], '#e2d6f4', null);
    drawFacet(ctx, [cx - 4, 222], neckBR, chestMid, '#cec0e6', null);
    drawFacet(ctx, neckBR, shRT, [cx + 34, 242], '#bfb0db', '#a2f6ff', 0.7, 0.3);
    drawFacet(ctx, chestMid, neckBR, [cx + 34, 242], '#b6a5d4', null);
    drawFacet(ctx, chestMid, [cx + 34, 242], chestBotC, '#a28fc4', null);
    drawFacet(ctx, [cx + 34, 242], shRT, shR, '#94d9f2', '#6ef5ff', 0.9, 0.55);
    drawFacet(ctx, [cx + 34, 242], shR, chestBotR, '#7ea8cc', '#6ef5ff', 0.85, 0.45);
    drawFacet(ctx, chestBotC, [cx + 34, 242], chestBotR, '#8873ae', null);

    // Crisp classical toga fold slash across right shoulder
    drawPoly(
      ctx,
      [
        [cx + 18, 214],
        [cx + 46, 222],
        [cx + 66, 246],
        [cx + 38, 274],
        [cx + 12, 266],
        [cx + 28, 240],
      ],
      'rgba(240, 232, 255, 0.36)',
      '#7ef5ff',
      1.0,
      0.45
    );
    drawPoly(
      ctx,
      [
        [cx + 12, 266],
        [cx + 38, 274],
        [cx + 24, 282],
        [cx - 4, 278],
      ],
      'rgba(96, 72, 138, 0.46)'
    );

    // =========================================================================
    // 3. SCULPTED NECK (sternocleidomastoid planes, y = 178..224)
    // =========================================================================
    const nTL = [cx - 22, 180];
    const nTM = [cx - 2, 188];
    const nTR = [cx + 24, 174];
    const nML = [cx - 23, 204];
    const nMM = [cx - 4, 212];
    const nMR = [cx + 25, 200];

    drawFacet(ctx, nTL, nTM, nML, '#f6e2f5', null);
    drawFacet(ctx, nTM, nMM, nML, '#ede4f8', null);
    drawFacet(ctx, nTM, nTR, nMM, '#b5a2d4', null);
    drawFacet(ctx, nTR, nMR, nMM, '#907cb5', '#7bf4ff', 0.8, 0.38);
    drawFacet(ctx, nML, nMM, neckBL, '#f7ebf8', null);
    drawFacet(ctx, nMM, nMR, neckBR, '#9e8ac2', null);
    drawFacet(ctx, neckBL, nMM, [cx - 4, 222], '#e9ddf7', null);
    drawFacet(ctx, nMM, neckBR, [cx - 4, 222], '#b09ed0', null);

    // Cast jaw shadow on upper neck (classic sculptural depth!)
    drawPoly(
      ctx,
      [
        [cx - 21, 182],
        [cx - 4, 195],
        [cx + 22, 178],
        [cx + 23, 190],
        [cx - 2, 204],
        [cx - 22, 192],
      ],
      'rgba(78, 52, 122, 0.44)'
    );

    // =========================================================================
    // 4. GRECO-ROMAN FACETED HEAD & CLASSICAL PROFILE (3/4 turn facing left!)
    // =========================================================================
    // Key sculptural landmarks (facing subtly left toward approaching pelican & sunset):
    const browL = [cx - 34, 108];
    const browC = [cx - 18, 106];
    const browR = [cx + 12, 109];
    const templeR = [cx + 34, 114];
    const foreL = [cx - 32, 82];
    const foreC = [cx - 14, 78];
    const foreR = [cx + 18, 82];

    const noseBridgeTop = [cx - 21, 111];
    const noseTip = [cx - 32, 144];
    const noseBaseL = [cx - 26, 149];
    const noseBaseC = [cx - 19, 151];
    const noseWingR = [cx - 13, 145];

    const cheekL = [cx - 36, 138];
    const cheekLowL = [cx - 33, 162];
    const cheekR = [cx + 6, 141];
    const cheekOuterR = [cx + 30, 146];

    const mouthL = [cx - 26, 166];
    const mouthC = [cx - 17, 167];
    const mouthR = [cx - 6, 166];
    const chinL = [cx - 24, 187];
    const chinC = [cx - 15, 193];
    const chinR = [cx - 2, 189];
    const jawMidR = [cx + 16, 178];
    const jawBackR = [cx + 29, 158];

    // Forehead planes (bright pink-pearl left, soft lavender-cyan right)
    drawFacet(ctx, foreL, foreC, browL, '#ffd8f0', '#ffffff', 0.7, 0.35);
    drawFacet(ctx, foreC, browC, browL, '#ffffff', '#ffe0f5', 0.7, 0.4);
    drawFacet(ctx, foreC, foreR, browC, '#f5effc', null);
    drawFacet(ctx, foreR, browR, browC, '#e2d7f5', null);
    drawFacet(ctx, foreR, templeR, browR, '#b4a5d6', '#7ef5ff', 0.85, 0.45);

    // Eye socket shadow hollows (sculptural Greco-Roman serenity!)
    const eyeSocketL = [
      browL,
      browC,
      [cx - 23, 124],
      [cx - 35, 124],
    ];
    const eyeSocketR = [
      browC,
      browR,
      [cx + 8, 127],
      [cx - 11, 127],
    ];
    drawPoly(ctx, eyeSocketL, '#c2a8db');
    drawPoly(ctx, eyeSocketR, '#a38ec8');

    // Blank classical carved marble eyes (almond lids, zero cartoon pupils!)
    // Left eye (foreshortened in 3/4 view)
    drawPoly(
      ctx,
      [
        [cx - 33, 120],
        [cx - 27, 117],
        [cx - 22, 120],
        [cx - 28, 123],
      ],
      '#f7f2fc',
      '#7860a0',
      0.85,
      0.7
    );
    // Right eye (prominent sculpted classical almond)
    drawPoly(
      ctx,
      [
        [cx - 10, 121],
        [cx - 1, 117.5],
        [cx + 8, 121],
        [cx - 1, 124.5],
      ],
      '#f1eafb',
      '#6c5496',
      0.9,
      0.72
    );
    // Crisp classical upper eyelid crease
    ctx.save();
    ctx.strokeStyle = 'rgba(80, 58, 122, 0.75)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(cx - 11, 119.5);
    ctx.quadraticCurveTo(cx - 1, 114.5, cx + 9, 119.5);
    ctx.moveTo(cx - 34, 119);
    ctx.quadraticCurveTo(cx - 28, 115, cx - 22, 119);
    ctx.stroke();
    ctx.restore();

    // Cheekbone & lateral face planes (graceful classical taper along left jaw!)
    drawFacet(ctx, browL, [cx - 35, 124], cheekL, '#ffcce9', null);
    drawFacet(ctx, [cx - 35, 124], noseBaseL, cheekL, '#faf0fc', null);
    drawFacet(ctx, [cx - 11, 127], [cx + 8, 127], cheekR, '#e7dcf6', null);
    drawFacet(ctx, [cx - 11, 127], cheekR, noseWingR, '#efe6fa', null);
    drawFacet(ctx, browR, templeR, cheekOuterR, '#b7a6d6', '#7cf5ff', 0.75, 0.4);
    drawFacet(ctx, browR, cheekOuterR, [cx + 8, 127], '#cbbce5', null);
    drawFacet(ctx, [cx + 8, 127], cheekOuterR, cheekR, '#d7c9ee', null);

    // Lower cheek, jaw & chin planes (smooth sculptural jawline contour)
    drawFacet(ctx, cheekL, noseBaseL, mouthL, '#fae2f5', null);
    drawFacet(ctx, cheekL, mouthL, cheekLowL, '#f2c8e8', null);
    drawFacet(ctx, cheekLowL, mouthL, chinL, '#e8c4e8', null);
    drawFacet(ctx, noseBaseL, noseBaseC, mouthC, '#fbf5fe', null);
    drawFacet(ctx, noseBaseL, mouthC, mouthL, '#eddaf4', null);
    drawFacet(ctx, noseBaseC, noseWingR, mouthR, '#e3d5f3', null);
    drawFacet(ctx, noseBaseC, mouthR, mouthC, '#d6c6eb', null);
    drawFacet(ctx, noseWingR, cheekR, mouthR, '#e4daf5', null);

    drawFacet(ctx, cheekR, cheekOuterR, jawBackR, '#a997cc', '#7ef5ff', 0.85, 0.5);
    drawFacet(ctx, cheekR, jawBackR, jawMidR, '#beb0dc', null);
    drawFacet(ctx, cheekR, jawMidR, mouthR, '#d1c3ea', null);
    drawFacet(ctx, mouthR, jawMidR, chinR, '#c1b2de', null);
    drawFacet(ctx, mouthL, mouthC, chinL, '#f2dff7', null);
    drawFacet(ctx, mouthC, mouthR, chinR, '#d9ccf0', null);
    drawFacet(ctx, mouthC, chinR, chinC, '#f8f2fd', '#ffffff', 0.7, 0.35);
    drawFacet(ctx, mouthC, chinC, chinL, '#ffd5ef', null);
    drawFacet(ctx, chinR, jawMidR, jawBackR, '#9480ba', '#6ef3ff', 0.8, 0.4);

    // Prominent Straight Greek Nose (sculpted 3D bridge, side wall & dark underside!)
    drawFacet(ctx, browC, noseBridgeTop, noseTip, '#ffffff', '#ffe5f6', 0.85, 0.55);
    drawFacet(ctx, noseBridgeTop, [cx - 25, 134], noseTip, '#ffccf0', null);
    drawFacet(ctx, browC, noseWingR, noseTip, '#dcd0f0', null);
    drawFacet(ctx, noseTip, noseWingR, noseBaseC, '#8a74b0', null);
    drawFacet(ctx, noseTip, noseBaseC, noseBaseL, '#9c86c2', null);

    // Sculpted Classical Serene Lips (upper lip shadow plane + lower lip sunlit plane!)
    drawPoly(
      ctx,
      [
        mouthL,
        [cx - 21, 162],
        [cx - 18, 164],
        [cx - 13, 162],
        mouthR,
        mouthC,
      ],
      '#b29dd1',
      '#7860a0',
      0.7,
      0.5
    );
    drawPoly(
      ctx,
      [
        mouthL,
        mouthC,
        mouthR,
        [cx - 11, 173],
        [cx - 20, 174],
      ],
      '#f9e8f8',
      '#9d84c4',
      0.65,
      0.4
    );
    // Subtle chin cleft shadow beneath lower lip
    drawFacet(ctx, [cx - 22, 174], [cx - 12, 173], [cx - 17, 180], 'rgba(116, 94, 158, 0.42)');

    // Sculpted Ear peeking beneath right temple curls
    drawPoly(
      ctx,
      [
        [cx + 28, 128],
        [cx + 37, 124],
        [cx + 40, 144],
        [cx + 31, 152],
      ],
      '#b3a1d6',
      '#7ff6ff',
      0.85,
      0.5
    );

    // =========================================================================
    // 5. CLASSICAL SCULPTED CURLY GRECO-ROMAN HAIR (faceted marble curls!)
    // =========================================================================
    // Back cranium volume behind right ear & neck
    drawPoly(
      ctx,
      [
        [cx + 28, 154],
        [cx + 49, 148],
        [cx + 55, 114],
        [cx + 46, 78],
        [cx + 24, 54],
        [cx - 8, 46],
        [cx - 34, 58],
        [cx - 42, 84],
        foreL,
        foreC,
        foreR,
        templeR,
        [cx + 36, 130],
      ],
      '#d5c7ec'
    );

    // Sculpted layered Greco-Roman curls (each curl has lit plane + shaded crescent facet!)
    const curls = [
      // Crown & forehead curls (catching bright sunset pink & pure white)
      { x: cx - 34, y: 74, rx: 14, ry: 12, rot: -0.35, lit: '#ffcae9', dark: '#c7aedd', rim: '#ffffff' },
      { x: cx - 22, y: 63, rx: 16, ry: 13, rot: -0.2, lit: '#fff4fc', dark: '#d3c2ec', rim: '#ffbbe6' },
      { x: cx - 4, y: 56, rx: 18, ry: 14, rot: 0.08, lit: '#ffffff', dark: '#cfc0ea', rim: '#ffffff' },
      { x: cx + 16, y: 60, rx: 17, ry: 13, rot: 0.25, lit: '#ece3fa', dark: '#ae9ad1', rim: '#92f7ff' },
      { x: cx + 33, y: 70, rx: 16, ry: 14, rot: 0.45, lit: '#d8cef0', dark: '#9682bc', rim: '#6cf4ff' },
      // Mid-brow sculptural wave curls
      { x: cx - 37, y: 92, rx: 11, ry: 12, rot: -0.4, lit: '#ffbedf', dark: '#be9fd2', rim: '#ffffff' },
      { x: cx - 18, y: 76, rx: 14, ry: 10, rot: -0.1, lit: '#ffffff', dark: '#d5c6ee', rim: '#ffd4ef' },
      { x: cx + 4, y: 73, rx: 15, ry: 11, rot: 0.15, lit: '#f3ecfc', dark: '#c0afd9', rim: '#ffffff' },
      { x: cx + 25, y: 84, rx: 15, ry: 12, rot: 0.35, lit: '#ddd4f2', dark: '#9e8ac4', rim: '#84f5ff' },
      // Side & back cascading curls (catching bright electric-cyan right rim!)
      { x: cx + 44, y: 90, rx: 15, ry: 14, rot: 0.55, lit: '#c5d7f5', dark: '#806ba8', rim: '#4cf3ff' },
      { x: cx + 49, y: 112, rx: 15, ry: 15, rot: 0.2, lit: '#b5d6f5', dark: '#7560a0', rim: '#3cf2ff' },
      { x: cx + 47, y: 135, rx: 14, ry: 14, rot: -0.1, lit: '#a4d5f4', dark: '#6d5898', rim: '#3cf2ff' },
      { x: cx + 38, y: 154, rx: 13, ry: 13, rot: -0.25, lit: '#9dc6ec', dark: '#685294', rim: '#5cf3ff' },
      { x: cx + 32, y: 104, rx: 13, ry: 11, rot: 0.3, lit: '#d7cce9', dark: '#9a86c0', rim: '#92f7ff' },
      { x: cx + 36, y: 122, rx: 12, ry: 11, rot: 0.1, lit: '#c8bee5', dark: '#8d78b5', rim: '#7ef5ff' },
      // Forehead accent curl lock
      { x: cx - 8, y: 86, rx: 11, ry: 8, rot: 0.22, lit: '#fbf6ff', dark: '#c7b8e2', rim: '#ffffff' },
    ];

    for (const c of curls) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      // Faceted hexagonal sculpted marble curl (2 halves: lit & shadowed)
      const p0 = [-c.rx, 0];
      const p1 = [-c.rx * 0.45, -c.ry];
      const p2 = [c.rx * 0.52, -c.ry * 0.92];
      const p3 = [c.rx, 0.1 * c.ry];
      const p4 = [c.rx * 0.42, c.ry];
      const p5 = [-c.rx * 0.52, c.ry * 0.88];
      const ctr = [-c.rx * 0.08, -c.ry * 0.12];

      drawFacet(ctx, p0, p1, ctr, c.lit, c.rim, 0.75, 0.45);
      drawFacet(ctx, p1, p2, ctr, c.lit, c.rim, 0.8, 0.5);
      drawFacet(ctx, p2, p3, ctr, c.dark, c.rim, 0.75, 0.42);
      drawFacet(ctx, p3, p4, ctr, c.dark, null);
      drawFacet(ctx, p4, p5, ctr, c.dark, null);
      drawFacet(ctx, p5, p0, ctr, c.lit, null);
      ctx.restore();
    }

    // =========================================================================
    // 6. SUBTLE CARRARA MARBLE STONE VEINING & DUAL NEON RIM SPECULAR
    // =========================================================================
    ctx.save();
    ctx.strokeStyle = 'rgba(104, 82, 146, 0.18)';
    ctx.lineWidth = 1.05;
    for (let v = 0; v < 9; v++) {
      let vx = cx + rng.range(-52, 48);
      let vy = rng.range(110, 405);
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += rng.range(-12, 16);
        vy += rng.range(4, 15);
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Luminous pink sunset edge specular along left profile (nose, brow, chin, left shoulder)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 168, 224, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(foreL[0], foreL[1]);
    ctx.lineTo(browL[0], browL[1]);
    ctx.moveTo(noseBridgeTop[0], noseBridgeTop[1]);
    ctx.lineTo(noseTip[0], noseTip[1]);
    ctx.moveTo(chinL[0], chinL[1]);
    ctx.lineTo(chinC[0], chinC[1]);
    ctx.moveTo(shLT[0], shLT[1]);
    ctx.lineTo(shL[0], shL[1]);
    ctx.stroke();

    // Electric cyan neon edge specular along right hair, shoulder & Doric column edge
    ctx.strokeStyle = 'rgba(84, 245, 255, 0.88)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx + 46, 76);
    ctx.lineTo(cx + 56, 112);
    ctx.lineTo(cx + 52, 144);
    ctx.moveTo(shRT[0], shRT[1]);
    ctx.lineTo(shR[0], shR[1]);
    ctx.lineTo(chestBotR[0], chestBotR[1]);
    ctx.moveTo(cx + colTopW, colTopY);
    ctx.lineTo(cx + colBotW, colBotY);
    ctx.stroke();
    ctx.restore();
  });
}

/**
 * Giant glowing horizontally sliced Vaporwave sunset sun with subtle VHS wobble
 * and Bar-2 chromatic aberration ghosting.
 */
function drawSlicedSunset(ctx, globalT, tape, beatPulse) {
  const sunX = VP_X + tape.wowX * 0.9;
  const sunY = 392 + tape.wowY * 0.8;
  const sunR = 160;

  ctx.save();
  // Clip cleanly at the horizon line so the sun dips naturally into the cyan horizon
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_SIZE, HORIZON_Y);
  ctx.clip();

  // Atmospheric radial bloom behind the sun
  const bloomR = sunR * (1.72 + beatPulse * 0.05);
  const bloom = ctx.createRadialGradient(sunX, sunY, sunR * 0.45, sunX, sunY, bloomR);
  bloom.addColorStop(0.0, 'rgba(255, 214, 128, 0.42)');
  bloom.addColorStop(0.42, 'rgba(255, 92, 184, 0.28)');
  bloom.addColorStop(0.75, 'rgba(184, 50, 158, 0.12)');
  bloom.addColorStop(1.0, 'rgba(184, 50, 158, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(sunX, sunY, bloomR, 0, Math.PI * 2);
  ctx.fill();

  // Build horizontal slice bands (solid sun bands separated by progressively widening scan gaps)
  const drawSunBody = (offsetX, fillStyle, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(sunX + offsetX, sunY, sunR, 0, Math.PI * 2);
    ctx.clip();

    // Solid upper hemisphere down to y = sunY + 12
    const bandSpecs = [
      [sunY - sunR - 2, sunY + 14],
      [sunY + 19, sunY + 41],
      [sunY + 48, sunY + 67],
      [sunY + 76, sunY + 91],
      [sunY + 102, sunY + 114],
      [sunY + 126, sunY + 134],
      [sunY + 144, sunY + 150],
    ];

    ctx.fillStyle = fillStyle;
    for (let i = 0; i < bandSpecs.length; i++) {
      const [y0, y1] = bandSpecs[i];
      const wobble =
        Math.sin(globalT * 2.1 + i * 0.85) * 1.1 +
        (tape.inStutter ? Math.sin(tape.skipIndex * 7.3 + i * 3.1) * tape.glitchStrength * 11 : 0);
      ctx.fillRect(sunX - sunR - 24 + offsetX + wobble, y0, sunR * 2 + 48, y1 - y0);
    }
    ctx.restore();
  };

  // Subtle cyan & magenta VHS chromatic aberration ghosts on the sun
  const shift = tape.chromaShift;
  drawSunBody(-shift, 'rgba(60, 242, 255, 0.55)', 0.42 + tape.glitchStrength * 0.3);
  drawSunBody(shift, 'rgba(255, 56, 178, 0.55)', 0.42 + tape.glitchStrength * 0.3);

  // Main gold-to-magenta sunset gradient disk
  const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, HORIZON_Y);
  sunGrad.addColorStop(0.0, PALETTE.sunTop);
  sunGrad.addColorStop(0.28, PALETTE.sunGold);
  sunGrad.addColorStop(0.56, PALETTE.sunPeach);
  sunGrad.addColorStop(0.82, PALETTE.sunMagenta);
  sunGrad.addColorStop(1.0, '#a61b8d');
  drawSunBody(0, sunGrad, 1.0);

  ctx.restore();
}

/**
 * Infinite luminous perspective grid (y = 540..1000) with floating pastel pink-cyan
 * checkerboard horizon strip, sun reflection, and glowing cyan highway track along ROAD_Y = 790.
 */
function drawPerspectiveGridAndRoad(ctx, globalT, pelicanWorldX, tape, beatPulse) {
  ctx.save();

  // Clip ground plane below horizon
  ctx.beginPath();
  ctx.rect(0, HORIZON_Y, PANEL_SIZE, GROUND_H);
  ctx.clip();

  // Effective grid scroll time (hitches crisply with Bar-2 tape skips!)
  const gridT = globalT + tape.gridTimeOffset;
  const zSpeed = 1.65; // depth cells per second rushing toward viewer
  const zPhase = ((gridT * zSpeed) % 1 + 1) % 1;

  // Gentle lateral perspective drift synced to cycling travel (+X)
  const lateralSpeed = 0.24;
  const latPhase = (((pelicanWorldX / 260) * lateralSpeed + tape.gridTimeOffset * 0.5) % 1 + 1) % 1;

  // 1. Shimmering vertical sunset reflection on glossy perspective floor
  const sunRefl = ctx.createLinearGradient(0, HORIZON_Y, 0, ROAD_Y - 12);
  sunRefl.addColorStop(0.0, 'rgba(255, 165, 198, 0.34)');
  sunRefl.addColorStop(0.32, 'rgba(255, 82, 184, 0.20)');
  sunRefl.addColorStop(0.75, 'rgba(92, 42, 165, 0.08)');
  sunRefl.addColorStop(1.0, 'rgba(92, 42, 165, 0)');
  ctx.fillStyle = sunRefl;
  ctx.beginPath();
  ctx.moveTo(VP_X - 155, HORIZON_Y);
  ctx.lineTo(VP_X + 155, HORIZON_Y);
  ctx.lineTo(VP_X + 280, ROAD_Y);
  ctx.lineTo(VP_X - 280, ROAD_Y);
  ctx.closePath();
  ctx.fill();

  // 2. Subtle floating pink-cyan checkerboard horizon strip (y = 540..592) in true perspective!
  const checkerRows = 4;
  const checkerK = 460;
  for (let row = 0; row < checkerRows; row++) {
    const zNear = 9.0 + row * 3.1;
    const zFar = zNear + 3.1;
    const y0 = HORIZON_Y + checkerK / zFar;
    const y1 = HORIZON_Y + checkerK / zNear;
    const alpha = (0.40 - row * 0.065) * (0.9 + beatPulse * 0.14);

    for (let col = -18; col <= 18; col++) {
      const u0 = (col - latPhase) * 1.1;
      const u1 = u0 + 1.1;
      const xFar0 = VP_X + u0 * (y0 - HORIZON_Y) * 1.85;
      const xFar1 = VP_X + u1 * (y0 - HORIZON_Y) * 1.85;
      const xNear0 = VP_X + u0 * (y1 - HORIZON_Y) * 1.85;
      const xNear1 = VP_X + u1 * (y1 - HORIZON_Y) * 1.85;

      if (Math.max(xFar1, xNear1) < -20 || Math.min(xFar0, xNear0) > PANEL_SIZE + 20) continue;

      const isCyan = ((col + row) & 1) === 0;
      ctx.fillStyle = isCyan
        ? `rgba(77, 243, 255, ${alpha.toFixed(3)})`
        : `rgba(255, 118, 210, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(xFar0, y0);
      ctx.lineTo(xFar1, y0);
      ctx.lineTo(xNear1, y1);
      ctx.lineTo(xNear0, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Radial longitudinal perspective lines converging to (VP_X, HORIZON_Y)
  const cellBottomW = 148;
  ctx.lineCap = 'butt';
  for (let i = -14; i <= 14; i++) {
    const xBot = VP_X + (i - latPhase) * cellBottomW;
    const distFromCenter = Math.abs(xBot - VP_X) / 900;
    const isOuterMagenta = Math.abs(i) % 3 === 1;

    // Soft outer glow pass
    ctx.strokeStyle = isOuterMagenta
      ? `rgba(255, 71, 184, ${clamp(0.28 - distFromCenter * 0.1, 0.08, 0.3).toFixed(3)})`
      : `rgba(60, 242, 255, ${clamp(0.32 - distFromCenter * 0.1, 0.1, 0.34).toFixed(3)})`;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(VP_X + tape.wowX * 0.5, HORIZON_Y);
    ctx.lineTo(xBot, PANEL_SIZE);
    ctx.stroke();

    // Crisp luminous core wire
    ctx.strokeStyle = isOuterMagenta ? 'rgba(255, 130, 214, 0.78)' : 'rgba(130, 248, 255, 0.84)';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(VP_X + tape.wowX * 0.5, HORIZON_Y);
    ctx.lineTo(xBot, PANEL_SIZE);
    ctx.stroke();
  }

  // 4. Horizontal depth lines rushing smoothly toward the viewer
  const K = 460;
  const dz = 0.82;
  for (let n = 0; n < 24; n++) {
    const z = (n + (1 - zPhase)) * dz + 0.38;
    const y = HORIZON_Y + K / z;
    if (y > PANEL_SIZE + 4 || y < HORIZON_Y + 3) continue;

    const depthFactor = clamp((y - HORIZON_Y) / GROUND_H, 0, 1);
    const isMagentaBand = n % 2 === 1;
    const alpha = clamp(0.18 + depthFactor * 0.72, 0.18, 0.9);
    const coreW = 0.9 + depthFactor * 1.4;

    // Glow pass
    ctx.strokeStyle = isMagentaBand
      ? `rgba(255, 71, 184, ${(alpha * 0.36).toFixed(3)})`
      : `rgba(60, 242, 255, ${(alpha * 0.38).toFixed(3)})`;
    ctx.lineWidth = coreW * 3.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PANEL_SIZE, y);
    ctx.stroke();

    // Crisp neon core
    ctx.strokeStyle = isMagentaBand
      ? `rgba(255, 146, 224, ${alpha.toFixed(3)})`
      : `rgba(140, 250, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = coreW;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(PANEL_SIZE, y);
    ctx.stroke();
  }

  // 5. Crisp Electric-Cyan Horizon Laser Line at y = HORIZON_Y
  ctx.strokeStyle = 'rgba(77, 243, 255, 0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y + 1);
  ctx.lineTo(PANEL_SIZE, HORIZON_Y + 1);
  ctx.stroke();

  // =========================================================================
  // 6. ILLUMINATED NEON CYAN HIGHWAY TRACK ALIGNED TO ROAD_Y = 790 (x = 0..1000)
  // =========================================================================
  const trackTop = ROAD_Y - 22;
  const trackBot = ROAD_Y + 26;

  // Glossy dark translucent asphalt/glass lane overlay so pelican & bike pop cleanly
  const laneGrad = ctx.createLinearGradient(0, trackTop, 0, trackBot);
  laneGrad.addColorStop(0.0, 'rgba(20, 6, 44, 0.12)');
  laneGrad.addColorStop(0.24, 'rgba(18, 6, 44, 0.76)');
  laneGrad.addColorStop(0.78, 'rgba(22, 8, 52, 0.76)');
  laneGrad.addColorStop(1.0, 'rgba(20, 6, 44, 0.12)');
  ctx.fillStyle = laneGrad;
  ctx.fillRect(0, trackTop, PANEL_SIZE, trackBot - trackTop);

  // Outer electric-cyan neon double highway rails (connects cleanly at x = 0 & x = 1000!)
  const drawNeonRail = (ry, color, glowColor, width) => {
    ctx.save();
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = width * 3.8;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(PANEL_SIZE, ry);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(0, ry);
    ctx.lineTo(PANEL_SIZE, ry);
    ctx.stroke();
    ctx.restore();
  };

  drawNeonRail(ROAD_Y - 14, '#7cf7ff', 'rgba(60, 242, 255, 0.34)', 2.1);
  drawNeonRail(ROAD_Y + 1, '#c8feff', 'rgba(60, 242, 255, 0.45)', 2.8); // exact ROAD_Y contact rail!
  drawNeonRail(ROAD_Y + 17, '#ff78cb', 'rgba(255, 71, 184, 0.32)', 2.0);

  // Scrolling hot-magenta neon lane dashes gliding leftward beneath the wheels
  const dashSpacing = 74;
  const dashLen = 30;
  const dashShift = ((pelicanWorldX * 0.75 + tape.gridTimeOffset * 120) % dashSpacing + dashSpacing) % dashSpacing;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 118, 212, 0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = -dashShift; x < PANEL_SIZE + dashSpacing; x += dashSpacing) {
    ctx.moveTo(x, ROAD_Y + 9);
    ctx.lineTo(x + dashLen, ROAD_Y + 9);
  }
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Geometric Low-Poly Faceted Tropical Palm Tree with dual pink/cyan facet shading,
 * crisp wireframe highlights, and gentle hypnotic Vaporwave sway.
 */
function drawLowPolyPalm(ctx, cfg, globalT) {
  const {
    baseX,
    baseY,
    topOffsetX,
    height,
    trunkBaseW,
    trunkTopW,
    scale = 1,
    swayPhase = 0,
    lightSide = 'right', // 'right' means sunset/center is to the right of this tree
  } = cfg;

  const sway = Math.sin(globalT * 1.15 + swayPhase) * 9 * scale;
  const segs = 10;

  ctx.save();

  // Compute curved low-poly trunk spine points
  const spine = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const curve = Math.pow(u, 1.45);
    const sx = baseX + topOffsetX * curve + sway * u * u;
    const sy = baseY - height * u;
    const hw = lerp(trunkBaseW, trunkTopW, Math.pow(u, 0.72)) * 0.5;
    spine.push({ x: sx, y: sy, hw });
  }

  // Soft neon base pool + low-poly geometric anchor mound under palm trunk
  const rootGlow = ctx.createRadialGradient(baseX, baseY + 4, 4, baseX, baseY + 4, 48 * scale);
  rootGlow.addColorStop(0, 'rgba(255, 71, 184, 0.44)');
  rootGlow.addColorStop(0.55, 'rgba(60, 242, 255, 0.22)');
  rootGlow.addColorStop(1, 'rgba(60, 242, 255, 0)');
  ctx.fillStyle = rootGlow;
  ctx.beginPath();
  ctx.ellipse(baseX, baseY + 4, 48 * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  drawFacet(
    ctx,
    [baseX - 28 * scale, baseY + 5 * scale],
    [baseX, baseY - 8 * scale],
    [baseX, baseY + 6 * scale],
    '#2a0f54',
    '#3cf2ff',
    0.8,
    0.45
  );
  drawFacet(
    ctx,
    [baseX, baseY - 8 * scale],
    [baseX + 28 * scale, baseY + 5 * scale],
    [baseX, baseY + 6 * scale],
    '#5c1a7a',
    '#ff66c8',
    0.8,
    0.5
  );

  // Draw faceted segmented trunk rings (split into lit left/right triangular facets!)
  for (let i = 0; i < segs; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    const pBL = [a.x - a.hw, a.y];
    const pBR = [a.x + a.hw, a.y];
    const pTL = [b.x - b.hw, b.y];
    const pTR = [b.x + b.hw, b.y];
    const pMidB = [a.x + (lightSide === 'right' ? -a.hw * 0.08 : a.hw * 0.08), a.y];
    const pMidT = [b.x + (lightSide === 'right' ? -b.hw * 0.08 : b.hw * 0.08), b.y];

    const alt = i % 2 === 0;
    const cyanLit = alt ? '#23d2ea' : '#1b9dc4';
    const magentaLit = alt ? '#e03fa8' : '#b82a8f';
    const darkShade = alt ? '#2d1157' : '#3a166b';

    const leftCol = lightSide === 'right' ? darkShade : cyanLit;
    const rightCol = lightSide === 'right' ? magentaLit : darkShade;
    const leftAccent = lightSide === 'right' ? '#3cf2ff' : '#8efaff';
    const rightAccent = lightSide === 'right' ? '#ff8ad8' : '#ff47b8';

    // Left trunk facet (2 triangles)
    drawFacet(ctx, pBL, pMidB, pTL, leftCol, leftAccent, 0.75, 0.35);
    drawFacet(ctx, pMidB, pMidT, pTL, alt ? '#3f1a78' : leftCol, leftAccent, 0.65, 0.25);

    // Right trunk facet (2 triangles)
    drawFacet(ctx, pMidB, pBR, pMidT, rightCol, rightAccent, 0.75, 0.4);
    drawFacet(ctx, pBR, pTR, pMidT, alt ? '#ff69c6' : rightCol, rightAccent, 0.75, 0.45);
  }

  // Crown apex & gracefully arching low-poly tropical palm fronds
  const crown = spine[segs];
  const frondSpecs = [
    { ang: -2.85, len: 126, droop: 0.78, flip: -1, colA: '#28e3f7', colB: '#1c6d99', rim: '#8ef9ff' },
    { ang: -2.38, len: 150, droop: 0.72, flip: -1, colA: '#ff52be', colB: '#6a1c8a', rim: '#ffb3e6' },
    { ang: -1.85, len: 136, droop: 0.64, flip: -1, colA: '#3cf2ff', colB: '#36238a', rim: '#b4fbff' },
    { ang: -1.26, len: 132, droop: 0.64, flip: 1, colA: '#ff66c8', colB: '#5a1b82', rim: '#ffc4eb' },
    { ang: -0.74, len: 152, droop: 0.74, flip: 1, colA: '#2ce0f5', colB: '#1f5a8f', rim: '#8af8ff' },
    { ang: -0.26, len: 128, droop: 0.80, flip: 1, colA: '#e83da8', colB: '#4a146b', rim: '#ff96dc' },
    { ang: 0.14, len: 98, droop: 0.74, flip: 1, colA: '#24b4d8', colB: '#281459', rim: '#6cf3ff' },
    { ang: -3.16, len: 94, droop: 0.72, flip: -1, colA: '#d4369a', colB: '#2a1258', rim: '#ff8ad8' },
  ];

  for (let f = 0; f < frondSpecs.length; f++) {
    const spec = frondSpecs[f];
    const frondSway = Math.sin(globalT * 1.45 + swayPhase + f * 0.7) * 0.045;
    const baseAng = spec.ang + frondSway;
    const totalLen = spec.len * scale;
    const leafSegs = 6;

    let px = crown.x;
    let py = crown.y;
    let prevTop = [px, py];
    let prevBot = [px, py];

    for (let s = 1; s <= leafSegs; s++) {
      const u = s / leafSegs;
      const curAng = baseAng + spec.droop * spec.flip * Math.pow(u, 1.55);
      const segLen = totalLen / leafSegs;
      const nx = px + Math.cos(curAng) * segLen;
      const ny = py + Math.sin(curAng) * segLen;

      // Tapered feathery palm blade envelope (drooping fuller on lower edge)
      const widthEnv = Math.sin(Math.pow(u, 0.72) * Math.PI) * 19 * scale;
      const perpX = -Math.sin(curAng);
      const perpY = Math.cos(curAng);
      const curTop = [nx + perpX * widthEnv * 0.52, ny + perpY * widthEnv * 0.52];
      const curBot = [nx - perpX * widthEnv * 1.15, ny - perpY * widthEnv * 1.15];

      // Upper bright faceted blade & lower shadowed faceted blade
      if (s === 1) {
        drawFacet(ctx, [px, py], curTop, [nx, ny], spec.colA, spec.rim, 0.85, 0.55);
        drawFacet(ctx, [px, py], [nx, ny], curBot, spec.colB, spec.rim, 0.65, 0.3);
      } else if (s === leafSegs) {
        drawFacet(ctx, prevTop, [nx, ny], [px, py], spec.colA, spec.rim, 0.85, 0.62);
        drawFacet(ctx, [px, py], [nx, ny], prevBot, spec.colB, spec.rim, 0.7, 0.34);
      } else {
        // Serrated low-poly palm leaflet chevron notches!
        const notchTop = [
          lerp(prevTop[0], curTop[0], 0.55) + perpX * 3.5 * scale,
          lerp(prevTop[1], curTop[1], 0.55) + perpY * 3.5 * scale,
        ];
        const notchBot = [
          lerp(prevBot[0], curBot[0], 0.55) - perpX * 6.5 * scale,
          lerp(prevBot[1], curBot[1], 0.55) - perpY * 6.5 * scale,
        ];
        drawFacet(ctx, [px, py], prevTop, notchTop, spec.colA, spec.rim, 0.8, 0.52);
        drawFacet(ctx, [px, py], notchTop, [nx, ny], s % 2 === 0 ? spec.colA : '#6c29a8', spec.rim, 0.75, 0.45);
        drawFacet(ctx, [px, py], [nx, ny], notchBot, spec.colB, null);
        drawFacet(ctx, [px, py], notchBot, prevBot, '#250c4a', spec.rim, 0.6, 0.25);
      }

      // Luminous central frond rib
      ctx.save();
      ctx.strokeStyle = spec.rim;
      ctx.lineWidth = Math.max(0.8, (1.6 - u) * scale);
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.restore();

      px = nx;
      py = ny;
      prevTop = curTop;
      prevBot = curBot;
    }
  }

  // Faceted neon coconut cluster at crown center
  const coconuts = [
    [-6 * scale, 5 * scale, 6.2 * scale, '#ff6ec7'],
    [6 * scale, 6 * scale, 5.8 * scale, '#3cf2ff'],
    [0, 10 * scale, 5.5 * scale, '#8e38c7'],
  ];
  for (const [ox, oy, r, col] of coconuts) {
    drawPoly(
      ctx,
      [
        [crown.x + ox, crown.y + oy - r],
        [crown.x + ox + r * 0.9, crown.y + oy],
        [crown.x + ox, crown.y + oy + r],
        [crown.x + ox - r * 0.9, crown.y + oy],
      ],
      col,
      '#ffffff',
      0.8,
      0.5
    );
  }

  ctx.restore();
}

/**
 * Floating dreamy full-width fictional Vaporwave aesthetic caption in upper-right sky
 * (`ＡＥＳＴＨＥＴＩＣ · 鹈 鹕 商 场 １９８８`), balanced opposite the top-left Era Title Card.
 */
function drawAestheticBanner(ctx, localT, tape) {
  const fade = smoothstep(0.18, 0.72, localT);
  if (fade <= 0.01) return;

  const x = 958 + tape.wowX * 0.7;
  const y = 54 + tape.wowY * 0.6;
  const caption = 'ＡＥＳＴＨＥＴＩＣ · 鹈 鹕 商 场 １９８８';

  ctx.save();
  ctx.globalAlpha = fade * 0.92;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.font = '600 18px "PingFang SC", "Hiragino Sans GB", "Menlo", sans-serif';

  // Sleek translucent frosted accent pill behind banner for crystal readability
  const tw = ctx.measureText(caption).width;
  const padX = 16;
  ctx.fillStyle = 'rgba(22, 7, 46, 0.44)';
  ctx.beginPath();
  ctx.roundRect(x - tw - padX, y - 7, tw + padX * 2, 34, 4);
  ctx.fill();

  const lineGrad = ctx.createLinearGradient(x - tw - padX, 0, x + padX, 0);
  lineGrad.addColorStop(0, 'rgba(60, 242, 255, 0.75)');
  lineGrad.addColorStop(0.5, 'rgba(255, 118, 212, 0.78)');
  lineGrad.addColorStop(1, 'rgba(255, 214, 118, 0.75)');
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Chromatic cyan & magenta ghost text
  const ch = 1.5 + tape.glitchStrength * 3.8;
  ctx.fillStyle = 'rgba(60, 242, 255, 0.72)';
  ctx.fillText(caption, x - ch, y);
  ctx.fillStyle = 'rgba(255, 71, 184, 0.72)';
  ctx.fillText(caption, x + ch, y);

  // Crisp luminous pearl-white main caption
  ctx.fillStyle = '#fff5fe';
  ctx.fillText(caption, x, y);

  // Subtle decorative retro diamond-divider micro line beneath banner
  ctx.strokeStyle = 'rgba(130, 248, 255, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - tw + 40, y + 36);
  ctx.lineTo(x, y + 36);
  ctx.stroke();

  ctx.fillStyle = '#ff6ec7';
  ctx.beginPath();
  ctx.moveTo(x - tw + 30, y + 32);
  ctx.lineTo(x - tw + 35, y + 36);
  ctx.lineTo(x - tw + 30, y + 40);
  ctx.lineTo(x - tw + 25, y + 36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Era-native Chrome-and-Neon Vaporwave Pelican & Bicycle Renderer.
 * Consumes exact skeleton joints from `computePelicanPose` for seamless cross-frame continuity.
 */
function drawVaporwavePelican(ctx, pose, x, y, globalT, tape, beatPulse) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  // 1. Glowing Neon Cyan/Magenta Dream-Trail gliding across the highway behind the wheels!
  ctx.save();
  const trailLen = 280;
  const trailStart = x - trailLen;
  const trailEnd = x + 68;

  const cyanTrail = ctx.createLinearGradient(trailStart, 0, trailEnd, 0);
  cyanTrail.addColorStop(0.0, 'rgba(60, 242, 255, 0)');
  cyanTrail.addColorStop(0.48, 'rgba(60, 242, 255, 0.42)');
  cyanTrail.addColorStop(0.92, 'rgba(176, 253, 255, 0.85)');
  cyanTrail.addColorStop(1.0, 'rgba(176, 253, 255, 0)');

  ctx.fillStyle = cyanTrail;
  ctx.beginPath();
  ctx.moveTo(trailStart, y - 3);
  ctx.lineTo(trailEnd, y - 12);
  ctx.lineTo(trailEnd, y + 4);
  ctx.lineTo(trailStart, y + 2);
  ctx.closePath();
  ctx.fill();

  // Razor-sharp bright laser core hugging ROAD_Y behind the rear wheel
  ctx.strokeStyle = cyanTrail;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(trailStart + 30, y - 1);
  ctx.lineTo(x + 56, y - 1);
  ctx.stroke();

  const magTrail = ctx.createLinearGradient(trailStart + 18, 0, x + 22, 0);
  magTrail.addColorStop(0.0, 'rgba(255, 71, 184, 0)');
  magTrail.addColorStop(0.55, 'rgba(255, 71, 184, 0.46)');
  magTrail.addColorStop(0.94, 'rgba(255, 162, 232, 0.78)');
  magTrail.addColorStop(1.0, 'rgba(255, 162, 232, 0)');

  ctx.fillStyle = magTrail;
  ctx.beginPath();
  ctx.moveTo(trailStart + 22, y + 2);
  ctx.lineTo(x + 22, y + 1);
  ctx.lineTo(x + 22, y + 12);
  ctx.lineTo(trailStart + 22, y + 5);
  ctx.closePath();
  ctx.fill();

  // Trailing floating neon starlight motes kicked up by the neon rims
  for (let m = 0; m < 10; m++) {
    const phase = ((globalT * 2.2 + m * 0.31) % 1 + 1) % 1;
    const mx = x - 54 - phase * 205;
    const my = y - 6 - Math.sin(phase * Math.PI) * (18 + (m % 3) * 11);
    const ms = (1 - phase) * (2.4 + (m % 2) * 1.5);
    ctx.fillStyle = m % 2 === 0 ? `rgba(110, 248, 255, ${(1 - phase) * 0.88})` : `rgba(255, 118, 214, ${(1 - phase) * 0.88})`;
    ctx.beginPath();
    ctx.arc(mx, my, ms, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2. Subtle glossy mall-floor reflection directly below ROAD_Y
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y + 1, PANEL_SIZE, PANEL_SIZE - (y + 1));
  ctx.clip();
  ctx.translate(x, y + 4);
  ctx.scale(scale, -scale * 0.46);
  ctx.globalAlpha = 0.28;

  // Reflected glowing wheels
  for (const wCenter of [bike.rearWheel, bike.frontWheel]) {
    ctx.strokeStyle = '#3cf2ff';
    ctx.lineWidth = 6.8;
    ctx.beginPath();
    ctx.arc(wCenter.x, wCenter.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ff47b8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(wCenter.x, wCenter.y, r - 4, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reflected pearlescent body glow
  const reflGlow = ctx.createRadialGradient(0, -110, 12, 0, -110, 88);
  reflGlow.addColorStop(0, 'rgba(255, 165, 226, 0.78)');
  reflGlow.addColorStop(0.55, 'rgba(77, 243, 255, 0.44)');
  reflGlow.addColorStop(1, 'rgba(77, 243, 255, 0)');
  ctx.fillStyle = reflGlow;
  ctx.beginPath();
  ctx.ellipse(8, -115, 86, 54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper to draw a sleek neon-chrome bicycle wheel
  const drawNeonWheel = (center, isFront) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // Subtle glowing radial disk mist inside wheel
    const wheelAura = ctx.createRadialGradient(0, 0, 6, 0, 0, r + 9);
    wheelAura.addColorStop(0, 'rgba(60, 242, 255, 0.16)');
    wheelAura.addColorStop(0.76, isFront ? 'rgba(60, 242, 255, 0.26)' : 'rgba(255, 71, 184, 0.24)');
    wheelAura.addColorStop(1, 'rgba(60, 242, 255, 0)');
    ctx.fillStyle = wheelAura;
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.fill();

    // Sleek rotating chrome-cyan spokes
    const spokes = 10;
    for (let i = 0; i < spokes; i++) {
      const a = wheelAngle + (i / spokes) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(154, 248, 255, 0.75)' : 'rgba(255, 148, 224, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 3.5), Math.sin(a) * (r - 3.5));
      ctx.stroke();
    }

    // Dark obsidian glossy tire
    ctx.strokeStyle = '#1b0833';
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Electric cyan outer neon rim ring
    ctx.strokeStyle = '#3cf2ff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 1.2, 0, Math.PI * 2);
    ctx.stroke();

    // Hot magenta inner neon rim ring
    ctx.strokeStyle = '#ff47b8';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.4, 0, Math.PI * 2);
    ctx.stroke();

    // Chrome hub cap with bright specular dot
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ff47b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // Helper to draw metallic sunset-coral pelican leg & webbed foot
  const drawVaporLeg = (leg, isFar) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark neon-violet backing stroke
    ctx.strokeStyle = '#240b46';
    ctx.lineWidth = 6.6;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    // Luminous coral-magenta-gold leg gradient
    const legGrad = ctx.createLinearGradient(leg.root.x, leg.root.y, leg.end.x, leg.end.y);
    legGrad.addColorStop(0, isFar ? '#b53a86' : '#ff6ec7');
    legGrad.addColorStop(0.55, isFar ? '#cc6678' : '#ffa26b');
    legGrad.addColorStop(1, isFar ? '#d49052' : '#ffd878');
    ctx.strokeStyle = legGrad;
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Webbed neon-rimmed foot
    ctx.fillStyle = isFar ? '#c4587e' : '#ff9868';
    ctx.strokeStyle = isFar ? '#3b155e' : '#fff0ff';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7, leg.end.y + 5.5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 3. Main Rig Transform
  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle deep-violet backdrop separation halo so pelican pops cleanly even over the marble pedestal!
  ctx.save();
  const sepHalo = ctx.createRadialGradient(4, -108, 18, 4, -108, 108);
  sepHalo.addColorStop(0, 'rgba(24, 6, 52, 0.42)');
  sepHalo.addColorStop(0.65, 'rgba(32, 8, 66, 0.16)');
  sepHalo.addColorStop(1, 'rgba(32, 8, 66, 0)');
  ctx.fillStyle = sepHalo;
  ctx.beginPath();
  ctx.ellipse(4, -108, 114, 96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle neon ground contact glow oval
  const groundPool = ctx.createRadialGradient(0, 2, 12, 0, 2, 92);
  groundPool.addColorStop(0, 'rgba(60, 242, 255, 0.34)');
  groundPool.addColorStop(0.6, 'rgba(255, 71, 184, 0.16)');
  groundPool.addColorStop(1, 'rgba(255, 71, 184, 0)');
  ctx.fillStyle = groundPool;
  ctx.beginPath();
  ctx.ellipse(0, 3, 92, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Chromatic aberration silhouette pass during Bar-2 tape stutter!
  if (tape.glitchStrength > 0.08) {
    const chOff = (2.8 + tape.glitchStrength * 5.2) / scale;
    const drawGhost = (dx, col) => {
      ctx.save();
      ctx.translate(dx, 0);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = 0.42 * tape.glitchStrength;
      ctx.beginPath();
      ctx.arc(bike.rearWheel.x, bike.rearWheel.y, r, 0, Math.PI * 2);
      ctx.moveTo(bike.frontWheel.x + r, bike.frontWheel.y);
      ctx.arc(bike.frontWheel.x, bike.frontWheel.y, r, 0, Math.PI * 2);
      ctx.moveTo(pelican.head.x + 15, pelican.head.y);
      ctx.arc(pelican.head.x, pelican.head.y, 15, 0, Math.PI * 2);
      ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
      ctx.lineTo(pelican.beakTip.x, pelican.beakTip.y);
      ctx.lineTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
      ctx.stroke();
      ctx.restore();
    };
    drawGhost(-chOff, '#3cf2ff');
    drawGhost(chOff, '#ff47b8');
  }

  // Far leg & far crank
  drawVaporLeg(pelican.legFar, true);
  ctx.strokeStyle = '#9aa7d8';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.stroke();

  // Far wing reaching handlebar behind body
  ctx.save();
  ctx.strokeStyle = '#a095d8';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x,
    pelican.wingFar.mid.y + 7,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.stroke();
  ctx.strokeStyle = '#6cf3ff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Neon Wheels
  drawNeonWheel(bike.rearWheel, false);
  drawNeonWheel(bike.frontWheel, true);

  // Glowing Neon Chain & Chrome Chainring
  ctx.save();
  ctx.strokeStyle = '#d8e4ff';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(130, 248, 255, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10.5);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();
  ctx.restore();

  // Airbrushed 80s Horizon-Chrome Bicycle Diamond Frame
  ctx.save();
  const chromeGrad = ctx.createLinearGradient(0, -112, 0, -34);
  chromeGrad.addColorStop(0.0, '#ffffff');
  chromeGrad.addColorStop(0.22, '#8ef7ff');
  chromeGrad.addColorStop(0.46, '#2a1258'); // sharp dark chrome horizon reflection band!
  chromeGrad.addColorStop(0.64, '#ff64c4');
  chromeGrad.addColorStop(0.84, '#ffe194');
  chromeGrad.addColorStop(1.0, '#ffffff');

  const traceFrame = () => {
    ctx.beginPath();
    // Rear triangle
    ctx.moveTo(bike.rearWheel.x, bike.rearWheel.y);
    ctx.lineTo(bike.bb.x, bike.bb.y);
    ctx.lineTo(bike.seatCluster.x, bike.seatCluster.y);
    ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y);
    // Main triangle
    ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
    ctx.lineTo(bike.headTop.x, bike.headTop.y);
    ctx.lineTo(bike.headBottom.x, bike.headBottom.y);
    ctx.lineTo(bike.bb.x, bike.bb.y);
    // Front fork
    ctx.moveTo(bike.headTop.x, bike.headTop.y);
    ctx.lineTo(bike.frontWheel.x, bike.frontWheel.y);
  };

  // Subtle neon outer frame bloom + crisp dark rim + chrome metallic core + white specular glint
  traceFrame();
  ctx.strokeStyle = 'rgba(60, 242, 255, 0.34)';
  ctx.lineWidth = 9.0;
  ctx.stroke();

  traceFrame();
  ctx.strokeStyle = '#1b0836';
  ctx.lineWidth = 6.2;
  ctx.stroke();

  traceFrame();
  ctx.strokeStyle = chromeGrad;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  traceFrame();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.15;
  ctx.stroke();

  // Chrome Seatpost & Cruiser Handlebars with electric-cyan grip
  ctx.strokeStyle = chromeGrad;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();

  // Neon cyan handlebar grip accent
  ctx.strokeStyle = '#3cf2ff';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(bike.handleGrip.x + 5, bike.handleGrip.y - 1);
  ctx.lineTo(bike.handleGrip.x - 3, bike.handleGrip.y + 1);
  ctx.stroke();

  // Sleek dark-violet saddle with hot-magenta trim
  ctx.fillStyle = '#290b4a';
  ctx.strokeStyle = '#ff5ec4';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15.5, 5.2, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gleaming chrome bicycle bell
  ctx.fillStyle = '#fff0b3';
  ctx.strokeStyle = '#3cf2ff';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 4.9, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // =========================================================================
  // 4. LUMINOUS PEARLESCENT VAPORWAVE PELICAN BODY, NECK, POUCH & 80s SHADES
  // =========================================================================
  ctx.save();

  // Pearlescent plumage gradient (bright pearl top, soft pink sunset glow, electric cyan belly rim!)
  const bodyGrad = ctx.createLinearGradient(-68, -155, 22, -88);
  bodyGrad.addColorStop(0.0, '#ffd4f2');
  bodyGrad.addColorStop(0.32, '#ffffff');
  bodyGrad.addColorStop(0.68, '#eadcf8');
  bodyGrad.addColorStop(0.92, '#b6e9ff');
  bodyGrad.addColorStop(1.0, '#6cf4ff');

  const outlineCol = '#2a0d54';

  // Tail plumage feathers with cyan/magenta neon edge glow
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x - 2, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 1, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plump glossy pearlescent torso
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
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Soft white-magenta rim light hugging the pelican's back & breast
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 130, 218, 0.85)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 8, pelican.tailBase.y - 6);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 16,
    pelican.chest.y - 22,
    pelican.chest.x + 8,
    pelican.chest.y - 18,
    pelican.chest.x + 14,
    pelican.chest.y - 1
  );
  ctx.stroke();
  ctx.restore();

  // Graceful S-Curved Pearlescent Neck
  const neckGrad = ctx.createLinearGradient(
    pelican.neckBase.x - 12,
    pelican.head.y,
    pelican.head.x + 12,
    pelican.neckBase.y
  );
  neckGrad.addColorStop(0.0, '#ffd4f2');
  neckGrad.addColorStop(0.45, '#ffffff');
  neckGrad.addColorStop(0.82, '#e2d2f7');
  neckGrad.addColorStop(1.0, '#8ff5ff');

  ctx.fillStyle = neckGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.3;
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

  // Signature Gular Pouch reflecting the Vaporwave sunset (warm gold -> peach -> hot magenta!)
  const pouchGrad = ctx.createLinearGradient(
    pelican.beakLowBase.x,
    pelican.beakLowBase.y - 6,
    pelican.beakLowTip.x,
    pelican.pouchCtrl1.y + 6
  );
  pouchGrad.addColorStop(0.0, '#ffe88a');
  pouchGrad.addColorStop(0.38, '#ff9978');
  pouchGrad.addColorStop(0.75, '#ff4fb5');
  pouchGrad.addColorStop(1.0, '#b8259c');

  ctx.fillStyle = pouchGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.3;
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

  // Translucent glossy sunset reflection stripe across pouch
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 12, pelican.beakLowBase.y + 8);
  ctx.quadraticCurveTo(
    pelican.pouchCtrl1.x + 16,
    pelican.pouchCtrl1.y - 5,
    pelican.beakLowTip.x - 14,
    pelican.beakLowTip.y + 4
  );
  ctx.stroke();
  ctx.restore();

  // Upper Hooked Bill in airbrushed Sunset-Gold Chrome gradient
  const beakGrad = ctx.createLinearGradient(
    pelican.beakTopBase.x,
    pelican.beakTopBase.y - 3,
    pelican.beakTip.x,
    pelican.beakTip.y + 8
  );
  beakGrad.addColorStop(0.0, '#fff4b8');
  beakGrad.addColorStop(0.35, '#ffbe5c');
  beakGrad.addColorStop(0.72, '#ff6ca8');
  beakGrad.addColorStop(1.0, '#ff3ca8');

  ctx.fillStyle = beakGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.quadraticCurveTo(
    (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
    pelican.beakTopBase.y - 2.5,
    pelican.beakTip.x,
    pelican.beakTip.y
  );
  ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
  ctx.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
  ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Razor-sharp white chrome highlight along top of hooked bill
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x + 4, pelican.beakTopBase.y + 0.5);
  ctx.lineTo(pelican.beakTip.x - 7, pelican.beakTip.y - 0.5);
  ctx.stroke();

  // Pearlescent Head Crown + Electric-Pink & Cyan Crest Feathers
  const headGrad = ctx.createRadialGradient(
    pelican.head.x - 4,
    pelican.head.y - 5,
    2,
    pelican.head.x,
    pelican.head.y,
    16
  );
  headGrad.addColorStop(0.0, '#ffffff');
  headGrad.addColorStop(0.65, '#f6e4fb');
  headGrad.addColorStop(1.0, '#b5e8ff');

  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wind-swept glowing crest wisps
  ctx.strokeStyle = '#ff6ad2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 4, pelican.crest[1].x, pelican.crest[1].y);
  ctx.stroke();
  ctx.strokeStyle = '#3cf2ff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 4);
  ctx.lineTo(pelican.crest[2].x, pelican.crest[2].y);
  ctx.stroke();

  // =========================================================================
  // 5. COOL 80s VAPORWAVE REFLECTIVE NEON VISOR / SHADES OVER PELICAN EYE!
  // =========================================================================
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.save();
  // Temple arm wrapping smoothly back over crown
  ctx.strokeStyle = '#3cf2ff';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(ex - 14.5, ey - 1.5);
  ctx.lineTo(ex - 5, ey - 1.5);
  ctx.stroke();

  // Sleek bold angled wraparound 80s neon visor lens
  const lensGrad = ctx.createLinearGradient(ex - 7, ey - 6, ex + 12, ey + 6);
  lensGrad.addColorStop(0.0, '#14042e');
  lensGrad.addColorStop(0.42, '#5a1282');
  lensGrad.addColorStop(0.54, '#ff47b8'); // crisp reflected Vaporwave sunset horizon inside shades!
  lensGrad.addColorStop(0.74, '#24d8f5');
  lensGrad.addColorStop(1.0, '#0e0324');

  ctx.fillStyle = lensGrad;
  ctx.strokeStyle = '#70f8ff';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(ex - 7.5, ey - 5.2);
  ctx.lineTo(ex + 11.2, ey - 4.4);
  ctx.lineTo(ex + 9.4, ey + 4.0);
  ctx.quadraticCurveTo(ex + 1.5, ey + 6.4, ex - 6.4, ey + 3.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp 80s white diagonal specular slashes across lens + subtle beat star glint!
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(ex - 2.2, ey - 3.6);
  ctx.lineTo(ex + 2.0, ey + 3.4);
  ctx.moveTo(ex + 3.8, ey - 3.4);
  ctx.lineTo(ex + 6.4, ey + 1.2);
  ctx.stroke();

  // Animated neon 4-point star sparkle at visor corner on strong beats
  const glintR = 3.8 + beatPulse * 3.8;
  ctx.strokeStyle = 'rgba(255, 245, 255, 0.95)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(ex + 10.2 - glintR, ey - 4.2);
  ctx.lineTo(ex + 10.2 + glintR, ey - 4.2);
  ctx.moveTo(ex + 10.2, ey - 4.2 - glintR);
  ctx.lineTo(ex + 10.2, ey - 4.2 + glintR);
  ctx.stroke();
  ctx.restore();

  // =========================================================================
  // 6. NEAR WING (iridescent chrome-pearl with pink & cyan feather accents)
  // =========================================================================
  const wingGrad = ctx.createLinearGradient(
    pelican.wingNear.root.x - 16,
    pelican.wingNear.root.y - 10,
    pelican.wingNear.end.x + 4,
    pelican.wingNear.mid.y + 16
  );
  wingGrad.addColorStop(0.0, '#ffffff');
  wingGrad.addColorStop(0.42, '#f5d6f7');
  wingGrad.addColorStop(0.78, '#a69ef0');
  wingGrad.addColorStop(1.0, '#5ceeff');

  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = outlineCol;
  ctx.lineWidth = 2.3;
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

  // Stylish neon feather rib lines on wing
  ctx.strokeStyle = '#ff5ec4';
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 6);
  ctx.lineTo(pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 8);
  ctx.stroke();
  ctx.strokeStyle = '#3cf2ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 4, pelican.wingNear.root.y + 2);
  ctx.lineTo(pelican.wingNear.mid.x + 2, pelican.wingNear.mid.y + 4);
  ctx.stroke();
  ctx.restore();

  // Near leg + chrome crank & glowing cyan pedal on top
  drawVaporLeg(pelican.legNear, false);
  ctx.strokeStyle = '#eaf4ff';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  ctx.fillStyle = '#3cf2ff';
  ctx.strokeStyle = '#1b0836';
  ctx.lineWidth = 1.2;
  ctx.fillRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.2, 13, 4.4);
  ctx.strokeRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.2, 13, 4.4);

  ctx.restore();
}

/**
 * Sleek Neon-Magenta & Cyan Frosted Glass Era Title Card (`18 蒸汽波 / Vaporwave / 2010s`).
 */
function drawVaporwaveTitleCard(ctx, localT, tape) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const x = 38 + (1 - fadeIn) * -14;
  const y = 34;
  const cardW = 266;
  const cardH = 108;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.translate(x, y);

  // Subtle frosted neon outer aura
  ctx.shadowColor = 'rgba(255, 71, 184, 0.36)';
  ctx.shadowBlur = 18;

  // Frosted ultraviolet glass backing
  const bgGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  bgGrad.addColorStop(0.0, 'rgba(24, 8, 52, 0.84)');
  bgGrad.addColorStop(0.55, 'rgba(42, 12, 76, 0.78)');
  bgGrad.addColorStop(1.0, 'rgba(18, 12, 54, 0.84)');
  ctx.fillStyle = bgGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 7);
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // Subtle diagonal frosted glass sheen
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 7);
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, cardW, cardH);
  sheen.addColorStop(0.0, 'rgba(120, 248, 255, 0.14)');
  sheen.addColorStop(0.42, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1.0, 'rgba(255, 71, 184, 0.14)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, cardW, cardH);
  ctx.restore();

  // Dual neon cyan-to-magenta glass border
  const borderGrad = ctx.createLinearGradient(0, 0, cardW, cardH);
  borderGrad.addColorStop(0.0, '#4df3ff');
  borderGrad.addColorStop(0.52, '#ff66cc');
  borderGrad.addColorStop(1.0, '#ffd166');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 7);
  ctx.stroke();

  // Glowing left accent stripe
  const accentGrad = ctx.createLinearGradient(0, 0, 0, cardH);
  accentGrad.addColorStop(0, '#3cf2ff');
  accentGrad.addColorStop(0.55, '#ff47b8');
  accentGrad.addColorStop(1, '#ffd166');
  ctx.fillStyle = accentGrad;
  ctx.beginPath();
  ctx.roundRect(0, 0, 6, cardH, [7, 0, 0, 7]);
  ctx.fill();

  // Era index numeral `18`
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = '700 16px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#5ef5ff';
  ctx.fillText('18', 22, 23);

  // Chinese Title `蒸汽波` with slight retro chromatic sheen
  ctx.font = '700 31px "PingFang SC", "Hiragino Sans GB", sans-serif';
  const ch = 0.8 + tape.glitchStrength * 2.2;
  ctx.fillStyle = 'rgba(255, 71, 184, 0.65)';
  ctx.fillText(META.cn, 56 + ch, 14);
  ctx.fillStyle = '#fff8ff';
  ctx.fillText(META.cn, 56, 14);

  // English Subtitle `Vaporwave`
  ctx.font = '600 17px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#86f9ff';
  ctx.fillText(META.en, 56, 53);

  // Era Date `2010s`
  ctx.font = '600 16px "Menlo", "PingFang SC", sans-serif';
  ctx.fillStyle = '#ffdf8c';
  ctx.fillText(META.era, 56, 78);

  // Subtle decorative VHS channel badge in card corner
  ctx.textAlign = 'right';
  ctx.font = '600 11px "Menlo", monospace';
  ctx.fillStyle = 'rgba(255, 168, 226, 0.72)';
  ctx.fillText('CH-18', cardW - 14, 14);

  ctx.restore();
}

/**
 * Subtle retro VHS camcorder OSD in bottom-left (`PLAY ►` switching to `TRACKING ◄►`
 * during Bar-2's tape-skip stutter!).
 */
function drawVhsOsd(ctx, localT, globalT, tape) {
  const fade = smoothstep(0.15, 0.5, localT);
  if (fade <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = fade * (tape.inStutter ? 0.86 : 0.62);
  ctx.font = '700 15px "Menlo", "SF Mono", monospace';
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'left';

  const statusText = tape.inStutter ? 'TRACKING ◄►  AUTO' : 'PLAY ►   SP   HI-FI';
  const secs = Math.floor(globalT);
  const mins = Math.floor(secs / 60);
  const remS = secs % 60;
  const frames = Math.floor((globalT % 1) * 60);
  const tc = `00:${String(mins).padStart(2, '0')}:${String(remS).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;

  const x = 36 + (tape.inStutter ? (tape.skipIndex % 2 === 0 ? -2 : 2) : 0);
  const y = 958;

  // Cyan/magenta phosphor shadow
  ctx.fillStyle = tape.inStutter ? 'rgba(255, 71, 184, 0.8)' : 'rgba(60, 242, 255, 0.55)';
  ctx.fillText(statusText, x + 1.5, y - 18);
  ctx.fillStyle = tape.inStutter ? '#ffe5f8' : '#e6faff';
  ctx.fillText(statusText, x, y - 18);

  ctx.font = '600 13px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = 'rgba(180, 245, 255, 0.78)';
  ctx.fillText(tc, x, y);

  ctx.restore();
}

/**
 * Core Vaporwave scene render pass (called either directly onto `ctx` or onto the VHS
 * scratch buffer when Bar-2 tracking slice displacement is active).
 */
function renderVaporwaveCore(ctx, env, tape) {
  const { localT, globalT, pelicanLocalX, pelicanWorldX, renderScale, beat } = env;
  const beatPulse = beat ? beat.beatPulse : 0;

  // 1. Baked twilight sky, low-poly synth mountains & ground base
  const backdrop = getBackdropLayer(renderScale);
  ctx.drawImage(backdrop, 0, 0, PANEL_SIZE, PANEL_SIZE);

  // 2. Dynamic twinkling star flecks & vaporwave 4-point star glints in upper sky
  ctx.save();
  const twinkleStars = [
    [138, 178, 3.6, 0.4],
    [325, 112, 4.4, 1.3],
    [438, 86, 3.2, 2.2],
    [605, 134, 4.8, 0.9],
    [712, 168, 3.5, 2.8],
    [872, 136, 4.2, 1.7],
    [945, 206, 3.4, 3.1],
    [258, 212, 3.0, 2.5],
  ];
  for (const [sx, sy, sr, ph] of twinkleStars) {
    const tw = 0.45 + 0.55 * Math.sin(globalT * 2.8 + ph);
    ctx.strokeStyle = `rgba(215, 252, 255, ${(tw * 0.85).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    const len = sr * (0.75 + tw * 0.65);
    ctx.beginPath();
    ctx.moveTo(sx - len, sy);
    ctx.lineTo(sx + len, sy);
    ctx.moveTo(sx, sy - len);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Giant glowing horizontally sliced Vaporwave sunset sun
  drawSlicedSunset(ctx, globalT, tape, beatPulse);

  // 4. Infinite luminous perspective grid + pink-cyan horizon checkerboard + neon ROAD_Y track
  drawPerspectiveGridAndRoad(ctx, globalT, pelicanWorldX, tape, beatPulse);

  // 5. Distant background low-poly palm (left-midground depth anchor)
  drawLowPolyPalm(
    ctx,
    {
      baseX: 204,
      baseY: 608,
      topOffsetX: 24,
      height: 196,
      trunkBaseW: 16,
      trunkTopW: 7,
      scale: 0.64,
      swayPhase: 1.4,
      lightSide: 'right',
    },
    globalT
  );

  // 6. Exquisitely sculpted Classical White Marble Bust on Fluted Doric Pedestal (x ≈ 762, y ≈ 465)
  const bustCanvas = getClassicalMarbleBustLayer(renderScale);
  const bustX = 592; // center cx = 170 -> world x = 762 (clean visual breathing room from right palm!)
  const bustY = 295; // face/bust center around world y = 465!

  // Clean geometric Vaporwave double-ring + subtle diamond halo centered behind the marble crown
  ctx.save();
  ctx.translate(762, 428);
  ctx.rotate(Math.sin(globalT * 0.45) * 0.05);
  ctx.strokeStyle = `rgba(60, 242, 255, ${(0.36 + beatPulse * 0.14).toFixed(3)})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 71, 184, ${(0.32 + beatPulse * 0.12).toFixed(3)})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 94, -Math.PI * 0.85, Math.PI * 0.15);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 214, 128, ${(0.24 + beatPulse * 0.1).toFixed(3)})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(86, 0);
  ctx.lineTo(0, 104);
  ctx.lineTo(-86, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  // Subtle Bar-2 chromatic ghost behind marble bust
  if (tape.glitchStrength > 0.05) {
    ctx.save();
    ctx.globalAlpha = 0.28 * tape.glitchStrength;
    ctx.drawImage(bustCanvas, bustX - tape.chromaShift * 0.85, bustY, 340, 460);
    ctx.drawImage(bustCanvas, bustX + tape.chromaShift * 0.85, bustY, 340, 460);
    ctx.restore();
  }
  ctx.drawImage(bustCanvas, bustX, bustY, 340, 460);

  // Soft breathing dual pink/cyan neon rim sheen over the still marble sculpture
  ctx.save();
  const bustPulseAlpha = 0.08 + beatPulse * 0.07;
  const bustSheen = ctx.createRadialGradient(738, 430, 18, 762, 460, 128);
  bustSheen.addColorStop(0, `rgba(255, 130, 215, ${bustPulseAlpha.toFixed(3)})`);
  bustSheen.addColorStop(0.65, `rgba(60, 242, 255, ${(bustPulseAlpha * 0.7).toFixed(3)})`);
  bustSheen.addColorStop(1, 'rgba(60, 242, 255, 0)');
  ctx.fillStyle = bustSheen;
  ctx.fillRect(615, 320, 290, 280);
  ctx.restore();

  // 7. Flanking Hero Low-Poly Faceted Palm Trees (Left & Right Framing!)
  // Left hero palm (canopy sits cleanly below top-left Era Title Card!)
  drawLowPolyPalm(
    ctx,
    {
      baseX: 68,
      baseY: 760,
      topOffsetX: 44,
      height: 406,
      trunkBaseW: 27,
      trunkTopW: 11,
      scale: 0.97,
      swayPhase: 0.2,
      lightSide: 'right',
    },
    globalT
  );
  // Right hero palm framing the classical marble bust with clean sky corridor between them
  drawLowPolyPalm(
    ctx,
    {
      baseX: 960,
      baseY: 760,
      topOffsetX: -14,
      height: 414,
      trunkBaseW: 26,
      trunkTopW: 11,
      scale: 0.94,
      swayPhase: 2.3,
      lightSide: 'left',
    },
    globalT
  );

  // 8. Floating full-width fictional aesthetic banner in upper-right sky
  drawAestheticBanner(ctx, localT, tape);

  // 9. Era-native Chrome-and-Neon Vaporwave Pelican & Bicycle riding along ROAD_Y = 790
  const poseAnimT = globalT + tape.poseTimeOffset;
  const pose = computePelicanPose(poseAnimT, {
    scale: 1.24,
    worldDistance: pelicanWorldX + tape.pelicanHitchX,
  });
  drawVaporwavePelican(ctx, pose, pelicanLocalX + tape.pelicanHitchX, ROAD_Y, globalT, tape, beatPulse);

  // 10. Sleek Neon Frosted Glass Era Title Card (top-left quiet sky zone)
  drawVaporwaveTitleCard(ctx, localT, tape);

  // 11. Subtle retro VHS OSD (bottom-left)
  drawVhsOsd(ctx, localT, globalT, tape);

  // 12. Baked translucent VHS horizontal scanlines & gentle vignette
  const scanlines = getScanlinesLayer(renderScale);
  ctx.drawImage(scanlines, 0, 0, PANEL_SIZE, PANEL_SIZE);
}

/**
 * Analog VHS tracking glitch slices & neon static interference overlay synced with
 * Bar-2 half-beat tape-skip skips (localT = 2.50..3.50s).
 */
function applyVhsTrackingGlitch(ctx, scratch, scale, localT, tape) {
  const g = tape.glitchStrength;
  if (g <= 0.015) return;

  const rng = createRng(`vhs_glitch_${tape.skipIndex}_${Math.floor(localT * 24)}`);

  ctx.save();

  // 1. Crisp horizontal VHS tracking tear slices displaced left/right!
  // Kept cleanly below y = 152 so Era Title Card & upper aesthetic banner always stay razor-sharp!
  const sliceCount = Math.round(4 + g * 6);
  for (let i = 0; i < sliceCount; i++) {
    const sy = rng.range(154, PANEL_SIZE - 68);
    const sh = rng.range(9, 34);
    const dx = (rng.chance(0.5) ? 1 : -1) * rng.range(8, 28) * g;

    // Subtle analog RGB chromatic bleed flanking the displaced VHS slice
    ctx.save();
    ctx.globalAlpha = 0.26 * g;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(
      scratch,
      0,
      Math.round(sy * scale),
      Math.round(PANEL_SIZE * scale),
      Math.round(sh * scale),
      dx - 5.5 * g,
      sy,
      PANEL_SIZE,
      sh
    );
    ctx.restore();

    // Blit displaced horizontal strip from clean frame
    ctx.drawImage(
      scratch,
      0,
      Math.round(sy * scale),
      Math.round(PANEL_SIZE * scale),
      Math.round(sh * scale),
      dx,
      sy,
      PANEL_SIZE,
      sh
    );

    // Chromatic cyan & magenta tear edge scanlines framing the glitched strip
    ctx.fillStyle = `rgba(60, 242, 255, ${(0.28 * g).toFixed(3)})`;
    ctx.fillRect(0, sy, PANEL_SIZE, 2.2);
    ctx.fillStyle = `rgba(255, 71, 184, ${(0.28 * g).toFixed(3)})`;
    ctx.fillRect(0, sy + sh - 2.2, PANEL_SIZE, 2.2);
  }

  // 2. Classic drifting VHS tracking static interference bar with crisp white/cyan/magenta snow streaks
  const trackY = ((tape.skipIndex * 215 + tape.skipPhase * 110 + 185) % (PANEL_SIZE - 140)) + 70;
  const bandH = 26 + g * 24;

  const bandGrad = ctx.createLinearGradient(0, trackY, 0, trackY + bandH);
  bandGrad.addColorStop(0, 'rgba(60, 242, 255, 0)');
  bandGrad.addColorStop(0.35, `rgba(255, 225, 255, ${(0.18 * g).toFixed(3)})`);
  bandGrad.addColorStop(0.65, `rgba(60, 242, 255, ${(0.20 * g).toFixed(3)})`);
  bandGrad.addColorStop(1, 'rgba(255, 71, 184, 0)');
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, trackY, PANEL_SIZE, bandH);

  // Horizontal analog static dropout streaks inside the tracking band
  const streakCount = Math.round(18 + g * 28);
  for (let s = 0; s < streakCount; s++) {
    const sx = rng.range(0, PANEL_SIZE - 40);
    const sy = trackY + rng.range(2, bandH - 4);
    const sw = rng.range(14, 130);
    const sh = rng.range(1.2, 2.8);
    ctx.fillStyle = rng.chance(0.55)
      ? `rgba(255, 255, 255, ${(rng.range(0.28, 0.72) * g).toFixed(3)})`
      : rng.chance(0.5)
        ? `rgba(60, 242, 255, ${(rng.range(0.32, 0.75) * g).toFixed(3)})`
        : `rgba(255, 71, 184, ${(rng.range(0.32, 0.75) * g).toFixed(3)})`;
    ctx.fillRect(sx, sy, sw, sh);
  }

  // 3. Momentary subtle full-width RGB chromatic flash tint right on the 0.25s skip beat
  if (tape.skipPhase < 0.18) {
    const flash = (1 - tape.skipPhase / 0.18) * g * 0.1;
    ctx.fillStyle = tape.skipIndex % 2 === 0
      ? `rgba(60, 242, 255, ${flash.toFixed(3)})`
      : `rgba(255, 71, 184, ${flash.toFixed(3)})`;
    ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);
  }

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, renderScale, effectiveScale, isHeroTile } = env;
    const tape = computeTapeState(localT, Boolean(isHeroTile));

    // When VHS tracking glitch slices are active (Bar-2 stutter), render cleanly into scratch
    // buffer first so we can blit authentic displaced horizontal tracking slices cleanly!
    if (tape.glitchStrength > 0.015) {
      const s = effectiveScale || renderScale || 1;
      const scratch = getVhsScratch(PANEL_SIZE * s);
      const sctx = scratch.getContext('2d');

      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, scratch.width, scratch.height);
      sctx.scale(s, s);
      renderVaporwaveCore(sctx, env, tape);
      sctx.restore();

      // Blit complete clean frame onto panel canvas, then layer crisp VHS tracking tear slices
      ctx.drawImage(scratch, 0, 0, PANEL_SIZE, PANEL_SIZE);
      applyVhsTrackingGlitch(ctx, scratch, s, localT, tape);
    } else {
      renderVaporwaveCore(ctx, env, tape);
    }
  },
};
