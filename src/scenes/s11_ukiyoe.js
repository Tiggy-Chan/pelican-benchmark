/**
 * Scene 11: 浮世绘 · Ukiyo-e · Tōkaidō (1830s, Utagawa Hiroshige homage)
 * Time span: 65.0 – 71.0 s (3 bars @ 120 BPM)
 *
 * Authentic Edo multi-block polychrome woodblock print (錦絵 / nishiki-e) in the tradition of
 * Hiroshige's *Fifty-Three Stations of the Tōkaidō* (東海道五十三次, 1833–1834):
 * - Baked warm mulberry washi paper (#ece2c8) with subtle horizontal mountain-cherry woodblock
 *   grain (木目 / mokume), baren rubbing streaks, and classic 22-unit print margins with seamless
 *   Tōkaidō highway portals at x = 0 and x = 1000 along ROAD_Y = 790
 * - Iconic Hiroshige ichimonji bokashi sky (deep Prussian blue wiping down into luminous pale
 *   washi mist, warming to ochre-gold and persimmon along the distant horizon)
 * - Majestic snow-capped Mount Fuji with wide sweeping concave volcanic flanks and sculpted
 *   organic snow-gully tongues (雪渓), rising serenely behind scalloped kasumi mist bands,
 *   misty turquoise-indigo foothills, Suruga Bay sailboats, and terraced celadon-gold rice fields
 * - Thatched Edo roadside teahouse (茶屋) with animated billowing indigo noren curtains (茶 / 休),
 *   carved granite milestone post (東海道), notice board (高札場), and sculpted leaning Tōkaidō
 *   ancient pines (松並木) with jagged needle-shelf canopies
 * - Core gag: 4 expressive Hiroshige Edo travelers (teahouse attendant, sugegasa pilgrim,
 *   shoulder-pole merchant, and an iconic sprinting hikyaku express courier!) freeze, clutch
 *   their wind-tilted straw hats, and whip their heads around in comic astonishment as the
 *   woodblock pelican blasts past them, billowing the noren and sweeping cherry blossom petals
 *   & pine needles across Mt. Fuji during Bar 2
 * - Era-native woodblock Pelican & Bicycle with hand-carved sumi keyblock outlines, vermilion-
 *   lacquer frame, cedar-spoked wheels, miniature traveler's sugegasa straw hat, and fluttering
 *   mameshibori indigo traveler's neck-scarf
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, lerp, smoothstep } from '../beat/timeline.js';
import {
  bakeLayer,
  createRng,
  drawPaperTexture,
  drawSealStamp,
  fbm2D,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[10];

// Authentic 1830s Hiroshige nishiki-e woodblock pigment palette
const PAL = {
  washi: '#ece2c8',
  washiLight: '#f7f0dd',
  washiMargin: '#f1e8d3',
  prussianDeep: '#183b62',
  prussian: '#1e4672',
  prussianMid: '#2d5e8c',
  tsuyukusa: '#5c8db0',
  mistBlue: '#94b5c4',
  persimmon: '#c95432',
  vermilion: '#b93a24',
  ochreGlow: '#e6b462',
  goldAccent: '#dfb459',
  pineDeep: '#1f3d2d',
  pineMid: '#3b6149',
  pineLight: '#6a8d64',
  paddy: '#7c9a6e',
  paddyGold: '#c9b87c',
  roadOchre: '#cfb47e',
  roadLight: '#e4d0a4',
  roadShade: '#a48853',
  thatch: '#b79b6c',
  thatchDark: '#886e46',
  bark: '#6a4b32',
  barkDark: '#452e1d',
  stone: '#9c9684',
  stoneLight: '#beb7a3',
  sumi: '#1b1a18',
  sakuraLight: '#f9dad6',
  sakuraPink: '#e68e92',
  irisDeep: '#453b7d',
  irisMid: '#6e60a8',
};

const MARGIN = 22;
const INNER_W = PANEL_SIZE - MARGIN * 2;
const INNER_H = PANEL_SIZE - MARGIN * 2;
const PORTAL_TOP = 750;
const PORTAL_BOT = 832;

/**
 * Overlay subtle horizontal mountain-cherry woodgrain (木目 / mokume) & circular baren impressions.
 */
function drawWoodblockGrain(ctx, w, h, seed = 'ukiyoe_mokume_v2') {
  const rng = createRng(seed);
  ctx.save();

  for (let y = 10; y < h; y += 8) {
    const wavePhase = rng.range(0, Math.PI * 2);
    const waveAmp = rng.range(2.4, 8.5);
    const isDark = rng.chance(0.62);
    ctx.strokeStyle = isDark
      ? `rgba(88, 66, 42, ${rng.range(0.026, 0.068).toFixed(3)})`
      : `rgba(255, 250, 236, ${rng.range(0.038, 0.088).toFixed(3)})`;
    ctx.lineWidth = rng.range(0.7, 2.1);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 28) {
      const n = (fbm2D(x * 0.0032, y * 0.009, 1833, 3) - 0.5) * 18;
      const py = y + Math.sin(x * 0.0065 + wavePhase) * waveAmp + n;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
  }

  // Subtle concentric mountain-cherry plank wood-knots pressed gently into sky & horizon
  const knots = [
    { cx: 265, cy: 180, rx: 148, ry: 22 },
    { cx: 790, cy: 145, rx: 158, ry: 23 },
    { cx: 470, cy: 360, rx: 192, ry: 26 },
  ];
  for (const k of knots) {
    for (let r = 1; r <= 6; r++) {
      ctx.strokeStyle = `rgba(74, 58, 40, ${(0.036 - r * 0.004).toFixed(3)})`;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(k.cx, k.cy, k.rx * (r / 6), k.ry * (r / 6), -0.04, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draw Hiroshige's iconic ichimonji bokashi sky + stylized woodblock kasumi cloud ribbons.
 */
function drawBokashiSky(ctx) {
  ctx.save();

  const skyGrad = ctx.createLinearGradient(0, MARGIN, 0, 536);
  skyGrad.addColorStop(0.0, PAL.prussianDeep);
  skyGrad.addColorStop(0.085, PAL.prussian);
  skyGrad.addColorStop(0.175, '#336592');
  skyGrad.addColorStop(0.28, '#6f9cb8');
  skyGrad.addColorStop(0.40, '#bccfd2');
  skyGrad.addColorStop(0.52, '#efe5ce');
  skyGrad.addColorStop(0.68, '#f2e6cb');
  skyGrad.addColorStop(0.81, '#e8bc72');
  skyGrad.addColorStop(0.92, '#db814e');
  skyGrad.addColorStop(1.0, '#c95633');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(MARGIN, MARGIN, INNER_W, 520);

  // Hand-wiped ichimonji ("stroke of one") Prussian top strip with soft baren horizontal streaks
  const rng = createRng('bokashi_strokes_v2');
  ctx.fillStyle = PAL.prussianDeep;
  ctx.beginPath();
  ctx.moveTo(MARGIN, MARGIN);
  ctx.lineTo(PANEL_SIZE - MARGIN, MARGIN);
  ctx.lineTo(PANEL_SIZE - MARGIN, 76);
  for (let x = PANEL_SIZE - MARGIN; x >= MARGIN; x -= 30) {
    const dip = Math.sin(x * 0.011) * 6.5 + (fbm2D(x * 0.008, 1.2, 71, 2) - 0.5) * 14;
    ctx.lineTo(x, 74 + dip);
  }
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 34; i++) {
    const sy = 56 + i * 4.3;
    const alpha = Math.max(0.01, (1 - i / 34) * 0.145);
    ctx.strokeStyle = `rgba(24, 59, 98, ${alpha.toFixed(3)})`;
    ctx.lineWidth = rng.range(1.5, 4.2);
    ctx.beginPath();
    ctx.moveTo(MARGIN, sy);
    ctx.quadraticCurveTo(500, sy + rng.range(-3, 3), PANEL_SIZE - MARGIN, sy + rng.range(-2, 2));
    ctx.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const sy = 425 + i * 5.0;
    const alpha = (i / 20) * 0.12;
    ctx.strokeStyle = `rgba(201, 84, 50, ${alpha.toFixed(3)})`;
    ctx.lineWidth = rng.range(1.6, 3.8);
    ctx.beginPath();
    ctx.moveTo(MARGIN, sy);
    ctx.quadraticCurveTo(520, sy + rng.range(-3, 3), PANEL_SIZE - MARGIN, sy + rng.range(-2, 2));
    ctx.stroke();
  }

  // Stylized flat-colored Edo woodblock kasumi clouds hovering gently across mid-sky
  const drawKasumi = (x0, y0, w, h, color, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + w * 0.24, y0 - h * 0.72, x0 + w * 0.5, y0 - h * 0.24);
    ctx.quadraticCurveTo(x0 + w * 0.78, y0 - h * 0.78, x0 + w, y0);
    ctx.quadraticCurveTo(x0 + w * 0.84, y0 + h * 0.55, x0 + w * 0.52, y0 + h * 0.42);
    ctx.quadraticCurveTo(x0 + w * 0.22, y0 + h * 0.62, x0, y0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  drawKasumi(175, 294, 240, 22, PAL.washiLight, 0.58);
  drawKasumi(54, 356, 286, 26, '#f3e7cc', 0.66);
  drawKasumi(758, 314, 212, 21, PAL.washiLight, 0.52);
  drawKasumi(265, 398, 225, 20, '#f4ddc0', 0.55);

  ctx.restore();
}

/**
 * Draw majestic snow-capped Mount Fuji (富士山) with Hiroshige's signature sweeping concave
 * catenary flanks, sculpted organic snow-gully tongues (雪渓), and misty indigo-to-cream base.
 */
function drawMountFuji(ctx) {
  const cx = 632;
  const topY = 178;
  const baseY = 524;

  ctx.save();

  // Wide sweeping graceful concave volcanic slopes (classic Hara / Yoshiwara catenary proportions!)
  const traceFuji = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 348, baseY);
    ctx.bezierCurveTo(cx - 216, baseY - 26, cx - 108, topY + 112, cx - 42, topY + 3);
    // Serene crater rim plateau with characteristic subtle summit peaks
    ctx.lineTo(cx - 20, topY + 8);
    ctx.lineTo(cx + 2, topY + 1);
    ctx.lineTo(cx + 24, topY + 7);
    ctx.lineTo(cx + 44, topY + 2);
    ctx.bezierCurveTo(cx + 110, topY + 114, cx + 224, baseY - 24, cx + 346, baseY);
    ctx.closePath();
  };

  // Lower flanks bokashi (deep Prussian blue fading smoothly downward into soft mist at base!)
  traceFuji();
  const fujiGrad = ctx.createLinearGradient(0, topY + 55, 0, baseY);
  fujiGrad.addColorStop(0.0, '#49789e');
  fujiGrad.addColorStop(0.28, '#285684');
  fujiGrad.addColorStop(0.62, PAL.prussian);
  fujiGrad.addColorStop(0.84, '#244b74');
  fujiGrad.addColorStop(1.0, '#5a81a0');
  ctx.fillStyle = fujiGrad;
  ctx.fill();

  // Clip snow cap, ridges & sunrise catch-light strictly inside Fuji's silhouette
  ctx.save();
  traceFuji();
  ctx.clip();

  // Warm persimmon-ochre dawn catch-light grazing the eastern slope
  const sunRim = ctx.createLinearGradient(cx + 20, topY + 40, cx + 255, baseY - 30);
  sunRim.addColorStop(0, 'rgba(238, 174, 108, 0.28)');
  sunRim.addColorStop(0.55, 'rgba(205, 92, 52, 0.14)');
  sunRim.addColorStop(1, 'rgba(205, 92, 52, 0)');
  ctx.fillStyle = sunRim;
  ctx.fillRect(cx - 8, topY, 370, baseY - topY);

  // Subtle curved volcanic flank shadow striations following the concave slope
  ctx.strokeStyle = 'rgba(18, 42, 70, 0.22)';
  ctx.lineWidth = 1.6;
  for (const [startOx, endOx] of [
    [-34, -225], [-18, -142], [-4, -56], [10, 38], [24, 128], [38, 220],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx + startOx, topY + 86);
    ctx.quadraticCurveTo(cx + lerp(startOx, endOx, 0.42), topY + 215, cx + endOx, baseY);
    ctx.stroke();
  }

  // Asymmetric organic Hiroshige woodblock snow cap & curved snow-finger tongues (雪渓)
  const snowGrad = ctx.createLinearGradient(0, topY, 0, topY + 195);
  snowGrad.addColorStop(0.0, '#fcf7ea');
  snowGrad.addColorStop(0.68, PAL.washiLight);
  snowGrad.addColorStop(1.0, '#e3dfd0');
  ctx.fillStyle = snowGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 210, topY - 12);
  ctx.lineTo(cx + 210, topY - 12);
  ctx.lineTo(cx + 210, topY + 150);
  // Sculpted asymmetric curved snow gullies (never mechanical sawtooth!)
  ctx.quadraticCurveTo(cx + 148, topY + 132, cx + 124, topY + 168);
  ctx.quadraticCurveTo(cx + 106, topY + 140, cx + 88, topY + 116);
  ctx.quadraticCurveTo(cx + 76, topY + 158, cx + 62, topY + 186);
  ctx.quadraticCurveTo(cx + 46, topY + 152, cx + 34, topY + 112);
  ctx.quadraticCurveTo(cx + 22, topY + 144, cx + 10, topY + 168);
  ctx.quadraticCurveTo(cx - 4, topY + 142, cx - 18, topY + 114);
  ctx.quadraticCurveTo(cx - 32, topY + 160, cx - 50, topY + 184);
  ctx.quadraticCurveTo(cx - 64, topY + 144, cx - 80, topY + 120);
  ctx.quadraticCurveTo(cx - 104, topY + 150, cx - 126, topY + 164);
  ctx.quadraticCurveTo(cx - 155, topY + 132, cx - 210, topY + 150);
  ctx.closePath();
  ctx.fill();

  // Delicate slate-dayflower shadow valleys sculpted inside the white snowfield
  ctx.fillStyle = 'rgba(84, 132, 168, 0.24)';
  ctx.beginPath();
  ctx.moveTo(cx - 38, topY + 5);
  ctx.lineTo(cx - 18, topY + 10);
  ctx.quadraticCurveTo(cx - 36, topY + 64, cx - 54, topY + 116);
  ctx.quadraticCurveTo(cx - 72, topY + 102, cx - 82, topY + 116);
  ctx.quadraticCurveTo(cx - 64, topY + 56, cx - 38, topY + 5);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 4, topY + 4);
  ctx.lineTo(cx + 22, topY + 9);
  ctx.quadraticCurveTo(cx + 32, topY + 68, cx + 38, topY + 112);
  ctx.quadraticCurveTo(cx + 22, topY + 110, cx + 12, topY + 118);
  ctx.quadraticCurveTo(cx + 10, topY + 62, cx + 4, topY + 4);
  ctx.closePath();
  ctx.fill();

  // Soft ink keyblock edge accenting the curving snow-gully rim
  ctx.strokeStyle = 'rgba(26, 52, 82, 0.42)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - 118, topY + 146);
  ctx.quadraticCurveTo(cx - 98, topY + 144, cx - 80, topY + 120);
  ctx.quadraticCurveTo(cx - 64, topY + 144, cx - 50, topY + 184);
  ctx.quadraticCurveTo(cx - 32, topY + 160, cx - 18, topY + 114);
  ctx.quadraticCurveTo(cx - 4, topY + 142, cx + 10, topY + 168);
  ctx.quadraticCurveTo(cx + 22, topY + 144, cx + 34, topY + 112);
  ctx.quadraticCurveTo(cx + 46, topY + 152, cx + 62, topY + 186);
  ctx.quadraticCurveTo(cx + 76, topY + 158, cx + 88, topY + 116);
  ctx.quadraticCurveTo(cx + 106, topY + 140, cx + 124, topY + 168);
  ctx.stroke();

  ctx.restore();

  // Crisp hand-carved indigo-black keyblock contour along Fuji's catenary slopes
  ctx.strokeStyle = '#1b334c';
  ctx.lineWidth = 2.05;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 294, baseY - 12);
  ctx.bezierCurveTo(cx - 196, baseY - 34, cx - 104, topY + 110, cx - 42, topY + 3);
  ctx.lineTo(cx - 20, topY + 8);
  ctx.lineTo(cx + 2, topY + 1);
  ctx.lineTo(cx + 24, topY + 7);
  ctx.lineTo(cx + 44, topY + 2);
  ctx.bezierCurveTo(cx + 106, topY + 112, cx + 202, baseY - 32, cx + 298, baseY - 10);
  ctx.stroke();

  // Luminous scalloped woodblock waist mist wrapping softly across Fuji's lower skirt
  const mistGrad = ctx.createLinearGradient(0, 428, 0, 508);
  mistGrad.addColorStop(0, 'rgba(245, 236, 210, 0.0)');
  mistGrad.addColorStop(0.46, 'rgba(245, 236, 210, 0.85)');
  mistGrad.addColorStop(0.75, 'rgba(240, 226, 192, 0.72)');
  mistGrad.addColorStop(1, 'rgba(236, 226, 200, 0.0)');
  ctx.fillStyle = mistGrad;
  ctx.beginPath();
  ctx.moveTo(260, 456);
  ctx.bezierCurveTo(400, 426, 520, 460, 645, 442);
  ctx.bezierCurveTo(775, 424, 875, 458, 976, 434);
  ctx.lineTo(976, 504);
  ctx.bezierCurveTo(815, 514, 675, 488, 525, 502);
  ctx.bezierCurveTo(395, 512, 315, 488, 260, 502);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Draw layered misty turquoise-indigo foothills, Suruga Bay water strip, scalloped valley mist,
 * and patchwork celadon-and-gold Edo rice paddies with an arched wooden footpath bridge.
 */
function drawFoothillsAndPaddies(ctx) {
  ctx.save();

  // 1. Far misty dayflower-blue ridge
  const farGrad = ctx.createLinearGradient(0, 464, 0, 566);
  farGrad.addColorStop(0, '#5482a2');
  farGrad.addColorStop(0.55, '#88acc0');
  farGrad.addColorStop(1, '#d9d8c4');
  ctx.fillStyle = farGrad;
  ctx.beginPath();
  ctx.moveTo(MARGIN, 522);
  ctx.quadraticCurveTo(136, 462, 268, 488);
  ctx.quadraticCurveTo(402, 516, 520, 480);
  ctx.quadraticCurveTo(648, 454, 774, 502);
  ctx.quadraticCurveTo(856, 524, 926, 512);
  ctx.lineTo(PANEL_SIZE - MARGIN, 520);
  ctx.lineTo(PANEL_SIZE - MARGIN, 582);
  ctx.lineTo(MARGIN, 582);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(34, 62, 86, 0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(MARGIN, 522);
  ctx.quadraticCurveTo(136, 462, 268, 488);
  ctx.quadraticCurveTo(402, 516, 520, 480);
  ctx.quadraticCurveTo(648, 454, 774, 502);
  ctx.stroke();

  // 2. Calm Suruga Bay sea sliver peeking on far right (x = 720..978, y = 510..566) with soft misty horizon
  const bayGrad = ctx.createLinearGradient(0, 508, 0, 566);
  bayGrad.addColorStop(0.0, 'rgba(92, 136, 168, 0.0)');
  bayGrad.addColorStop(0.14, '#3a6c96');
  bayGrad.addColorStop(0.5, '#598bb0');
  bayGrad.addColorStop(1.0, '#a9c4cb');
  ctx.fillStyle = bayGrad;
  ctx.fillRect(720, 508, PANEL_SIZE - MARGIN - 720, 60);

  ctx.strokeStyle = 'rgba(26, 61, 98, 0.36)';
  ctx.lineWidth = 1.0;
  for (let sy = 518; sy <= 558; sy += 7) {
    ctx.beginPath();
    ctx.moveTo(742 + (sy % 14) * 2, sy);
    ctx.lineTo(PANEL_SIZE - MARGIN - 8, sy);
    ctx.stroke();
  }

  // 3. Mid rolling pine-green foothills (classic Hiroshige dark-crest ridge bokashi!)
  const midGrad = ctx.createLinearGradient(0, 516, 0, 614);
  midGrad.addColorStop(0, '#325944');
  midGrad.addColorStop(0.46, '#567c5e');
  midGrad.addColorStop(1, '#9ab28c');
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  ctx.moveTo(MARGIN, 560);
  ctx.quadraticCurveTo(165, 512, 332, 548);
  ctx.quadraticCurveTo(492, 578, 636, 536);
  ctx.quadraticCurveTo(740, 512, 836, 554);
  ctx.quadraticCurveTo(912, 568, PANEL_SIZE - MARGIN, 550);
  ctx.lineTo(PANEL_SIZE - MARGIN, 622);
  ctx.lineTo(MARGIN, 622);
  ctx.closePath();
  ctx.fill();

  // Distant crestline miniature woodblock pines
  ctx.fillStyle = PAL.pineDeep;
  for (const [tx, ty] of [
    [120, 530], [133, 526], [146, 528], [160, 525], [174, 527],
    [594, 544], [608, 538], [620, 535], [634, 534], [648, 536], [664, 538],
    [712, 532], [724, 530], [738, 533], [906, 556], [922, 553], [938, 550],
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, 5.5, Math.PI, 0);
    ctx.arc(tx - 4, ty + 2, 4.2, Math.PI, 0);
    ctx.arc(tx + 4, ty + 2, 4.2, Math.PI, 0);
    ctx.fill();
  }

  // 4. Midground Edo celadon & golden-straw rice plain (y = 576..754)
  const plainGrad = ctx.createLinearGradient(0, 576, 0, 754);
  plainGrad.addColorStop(0, '#c6cfa5');
  plainGrad.addColorStop(0.28, '#9ab282');
  plainGrad.addColorStop(0.68, '#78966a');
  plainGrad.addColorStop(1, '#557654');
  ctx.fillStyle = plainGrad;
  ctx.fillRect(MARGIN, 576, INNER_W, 180);

  // Scalloped organic kasumi mist fingers curling gracefully along the foothill base (no hard rectangle!)
  ctx.save();
  for (const [mx, my, mw, mh, a] of [
    [120, 582, 230, 26, 0.54],
    [350, 594, 260, 24, 0.48],
    [605, 580, 250, 26, 0.56],
    [820, 592, 170, 22, 0.46],
  ]) {
    ctx.globalAlpha = a;
    ctx.fillStyle = '#f2e8ce';
    ctx.beginPath();
    ctx.ellipse(mx, my, mw * 0.5, mh * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Patchwork rice paddy parcels (celadon + sunlit golden-straw fields for authentic Hiroshige warmth!)
  ctx.save();
  ctx.fillStyle = PAL.paddyGold;
  ctx.globalAlpha = 0.48;
  ctx.beginPath();
  ctx.moveTo(275, 624);
  ctx.lineTo(432, 620);
  ctx.lineTo(418, 662);
  ctx.lineTo(286, 666);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#c8be86';
  ctx.beginPath();
  ctx.moveTo(646, 616);
  ctx.lineTo(778, 614);
  ctx.lineTo(806, 654);
  ctx.lineTo(656, 656);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1.0;

  ctx.fillStyle = '#739166';
  ctx.beginPath();
  ctx.moveTo(492, 656);
  ctx.lineTo(765, 646);
  ctx.lineTo(815, 704);
  ctx.lineTo(468, 712);
  ctx.closePath();
  ctx.fill();

  // Gentle curving irrigation stream glimmering across the center rice plain
  ctx.fillStyle = '#79a5bc';
  ctx.strokeStyle = 'rgba(34, 62, 86, 0.48)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(432, 594);
  ctx.quadraticCurveTo(518, 626, 488, 664);
  ctx.quadraticCurveTo(465, 694, 565, 738);
  ctx.lineTo(598, 738);
  ctx.quadraticCurveTo(495, 692, 514, 662);
  ctx.quadraticCurveTo(540, 624, 450, 594);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm pale-ochre paddy dike footpaths
  ctx.strokeStyle = '#cab788';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(260, 622);
  ctx.lineTo(785, 614);
  ctx.moveTo(275, 664);
  ctx.lineTo(800, 652);
  ctx.moveTo(295, 708);
  ctx.lineTo(820, 698);
  ctx.moveTo(426, 620);
  ctx.lineTo(398, 708);
  ctx.moveTo(644, 616);
  ctx.lineTo(665, 704);
  ctx.stroke();

  // Charming miniature Hiroshige arched wooden footpath bridge (土橋) spanning the paddy stream!
  ctx.save();
  ctx.translate(499, 662);
  ctx.fillStyle = '#b48d5a';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.quadraticCurveTo(0, -6, 22, 2);
  ctx.lineTo(22, 8);
  ctx.quadraticCurveTo(0, 0, -22, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAL.barkDark;
  ctx.lineWidth = 1.4;
  for (const px of [-14, 0, 14]) {
    ctx.beginPath();
    ctx.moveTo(px, 5);
    ctx.lineTo(px, 14);
    ctx.stroke();
  }
  ctx.restore();

  // Subtle rice-shoot ink hatches across paddies
  ctx.strokeStyle = 'rgba(42, 62, 46, 0.34)';
  ctx.lineWidth = 1.0;
  const rng = createRng('rice_tufts_v2');
  for (let i = 0; i < 62; i++) {
    const rx = rng.range(310, 765);
    const ry = rng.range(618, 725);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 2, ry - 5);
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 2, ry - 4.5);
    ctx.stroke();
  }

  // Two serene miniature white herons (白鷺) wading in the distant rice paddy
  for (const [hx, hy, dir] of [[566, 646, 1], [612, 672, -1]]) {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(dir, 1);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -8);
    ctx.moveTo(2, 0);
    ctx.lineTo(3, -7);
    ctx.stroke();
    ctx.fillStyle = PAL.washiLight;
    ctx.beginPath();
    ctx.ellipse(1, -10, 5.5, 3.0, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, -11);
    ctx.quadraticCurveTo(8, -15, 9, -18);
    ctx.lineTo(13, -17);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw authentic Hiroshige Edo thatched hip-and-gable roof (入母屋茅葺き屋根).
 */
function drawThatchRoof(ctx, cx, ridgeY, halfW, height, opts = {}) {
  const { ridgeHalfW = halfW * 0.56, thatchMain = PAL.thatch, thatchShade = PAL.thatchDark } = opts;
  const botY = ridgeY + height;

  ctx.save();
  const grad = ctx.createLinearGradient(0, ridgeY, 0, botY);
  grad.addColorStop(0, '#c8b080');
  grad.addColorStop(0.55, thatchMain);
  grad.addColorStop(1, thatchShade);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(cx - ridgeHalfW, ridgeY);
  ctx.lineTo(cx + ridgeHalfW, ridgeY);
  ctx.quadraticCurveTo(cx + halfW * 0.84, ridgeY + height * 0.45, cx + halfW, botY);
  ctx.quadraticCurveTo(cx, botY + 5, cx - halfW, botY);
  ctx.quadraticCurveTo(cx - halfW * 0.84, ridgeY + height * 0.45, cx - ridgeHalfW, ridgeY);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(54, 38, 22, 0.34)';
  ctx.lineWidth = 1.05;
  for (let row = 1; row <= 4; row++) {
    const ry = ridgeY + (height * row) / 4.8;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, ry);
    ctx.quadraticCurveTo(cx, ry + 3.5, cx + halfW, ry);
    ctx.stroke();
  }
  const rng = createRng(`thatch_${Math.round(cx)}_${Math.round(ridgeY)}`);
  for (let i = 0; i < 42; i++) {
    const u = rng.float();
    const rx = lerp(cx - halfW + 6, cx + halfW - 6, u);
    const ry = rng.range(ridgeY + 6, botY - 5);
    ctx.strokeStyle = rng.chance(0.55) ? 'rgba(64, 46, 26, 0.28)' : 'rgba(236, 220, 182, 0.32)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + (u - 0.5) * 6, ry + rng.range(8, 16));
    ctx.stroke();
  }
  ctx.restore();

  // Dark carved cedar ridge cap & crossed bamboo tie-poles (千木)
  ctx.fillStyle = PAL.barkDark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.7;
  ctx.fillRect(cx - ridgeHalfW - 4, ridgeY - 6, ridgeHalfW * 2 + 8, 8);
  ctx.strokeRect(cx - ridgeHalfW - 4, ridgeY - 6, ridgeHalfW * 2 + 8, 8);

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.6;
  for (let px = cx - ridgeHalfW + 8; px <= cx + ridgeHalfW - 8; px += 18) {
    ctx.beginPath();
    ctx.moveTo(px - 3, ridgeY - 10);
    ctx.lineTo(px + 3, ridgeY + 3);
    ctx.moveTo(px + 3, ridgeY - 10);
    ctx.lineTo(px - 3, ridgeY + 3);
    ctx.stroke();
  }

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - ridgeHalfW, ridgeY);
  ctx.quadraticCurveTo(cx - halfW * 0.84, ridgeY + height * 0.45, cx - halfW, botY);
  ctx.quadraticCurveTo(cx, botY + 5, cx + halfW, botY);
  ctx.quadraticCurveTo(cx + halfW * 0.84, ridgeY + height * 0.45, cx + ridgeHalfW, ridgeY);
  ctx.stroke();

  ctx.fillStyle = '#5a442a';
  ctx.beginPath();
  ctx.moveTo(cx - halfW + 2, botY);
  ctx.quadraticCurveTo(cx, botY + 5, cx + halfW - 2, botY);
  ctx.lineTo(cx + halfW - 6, botY + 7);
  ctx.quadraticCurveTo(cx, botY + 11, cx - halfW + 6, botY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw left roadside Edo teahouse (茶屋), right post-town cottages & kura storehouse,
 * carved granite milestone post (東海道), and wooden notice board (高札場).
 */
function drawEdoArchitecture(ctx) {
  ctx.save();

  // --- A. Right-side distant post-station cottage cluster & white kura storehouse ---
  ctx.save();
  const kx = 860;
  const ky = 634;
  ctx.fillStyle = PAL.washiLight;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.6;
  ctx.fillRect(kx, ky, 74, 86);
  ctx.strokeRect(kx, ky, 74, 86);
  ctx.fillStyle = '#3b434b';
  ctx.fillRect(kx, ky + 48, 74, 38);
  ctx.strokeRect(kx, ky + 48, 74, 38);
  ctx.strokeStyle = 'rgba(240, 232, 212, 0.45)';
  ctx.lineWidth = 0.85;
  for (let gx = kx + 6; gx < kx + 72; gx += 12) {
    ctx.beginPath();
    ctx.moveTo(gx, ky + 48);
    ctx.lineTo(gx + 10, ky + 86);
    ctx.moveTo(gx + 10, ky + 48);
    ctx.lineTo(gx, ky + 86);
    ctx.stroke();
  }
  ctx.fillStyle = '#242321';
  ctx.fillRect(kx + 27, ky + 14, 18, 16);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(kx + 27, ky + 14, 18, 16);
  ctx.fillStyle = '#475c6e';
  ctx.beginPath();
  ctx.moveTo(kx - 14, ky + 4);
  ctx.quadraticCurveTo(kx + 37, ky - 30, kx + 88, ky + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  // Mid-right Edo thatched wayside inn (x = 766..874)
  ctx.save();
  const rx = 766;
  const ry = 674;
  ctx.fillStyle = '#d7c6a2';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.5;
  ctx.fillRect(rx, ry, 108, 60);
  ctx.strokeRect(rx, ry, 108, 60);
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(rx + 12, ry + 12, 40, 44);
  ctx.fillRect(rx + 60, ry + 12, 36, 44);
  ctx.strokeStyle = PAL.barkDark;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(rx + 12, ry + 12, 40, 44);
  ctx.strokeRect(rx + 60, ry + 12, 36, 44);
  for (let gx = rx + 22; gx <= rx + 42; gx += 10) {
    ctx.beginPath();
    ctx.moveTo(gx, ry + 12);
    ctx.lineTo(gx, ry + 56);
    ctx.stroke();
  }
  for (let gy = ry + 22; gy <= ry + 46; gy += 12) {
    ctx.beginPath();
    ctx.moveTo(rx + 12, gy);
    ctx.lineTo(rx + 52, gy);
    ctx.moveTo(rx + 60, gy);
    ctx.lineTo(rx + 96, gy);
    ctx.stroke();
  }
  drawThatchRoof(ctx, rx + 54, ry - 44, 70, 48, { thatchMain: '#ab9165', thatchShade: '#7d6641' });
  ctx.restore();

  // --- B. Hero Left Roadside Edo Teahouse (茶屋, x = 74..252, ground y = 746) ---
  ctx.save();
  const tx = 74;
  const ty = 668;
  const tw = 178;
  const th = 78;

  ctx.fillStyle = '#604b37';
  ctx.fillRect(tx + 8, ty, tw - 16, th);
  ctx.fillStyle = '#dfd1b1';
  ctx.fillRect(tx + 8, ty, 38, th);

  ctx.fillStyle = '#f2e8cf';
  ctx.strokeStyle = PAL.barkDark;
  ctx.lineWidth = 1.3;
  ctx.fillRect(tx + 54, ty + 6, 54, 52);
  ctx.strokeRect(tx + 54, ty + 6, 54, 52);
  for (let sx = tx + 68; sx < tx + 108; sx += 13) {
    ctx.beginPath();
    ctx.moveTo(sx, ty + 6);
    ctx.lineTo(sx, ty + 58);
    ctx.stroke();
  }
  for (let sy = ty + 18; sy < ty + 56; sy += 13) {
    ctx.beginPath();
    ctx.moveTo(tx + 54, sy);
    ctx.lineTo(tx + 108, sy);
    ctx.stroke();
  }

  ctx.fillStyle = '#9a714a';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.5;
  ctx.fillRect(tx + 2, ty + th - 14, tw - 4, 14);
  ctx.strokeRect(tx + 2, ty + th - 14, tw - 4, 14);

  // Red felt bench with iron teapot & teacups
  ctx.fillStyle = PAL.persimmon;
  ctx.fillRect(tx + 14, ty + th - 26, 62, 16);
  ctx.strokeRect(tx + 14, ty + th - 26, 62, 16);
  ctx.fillStyle = '#2d2b28';
  ctx.beginPath();
  ctx.arc(tx + 34, ty + th - 30, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.washiLight;
  ctx.fillRect(tx + 46, ty + th - 31, 6, 5);
  ctx.strokeRect(tx + 46, ty + th - 31, 6, 5);

  ctx.fillStyle = PAL.bark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.6;
  for (const px of [tx + 6, tx + 48, tx + 114, tx + tw - 12]) {
    ctx.fillRect(px, ty - 2, 7.5, th + 2);
    ctx.strokeRect(px, ty - 2, 7.5, th + 2);
  }
  ctx.fillRect(tx, ty - 4, tw, 9);
  ctx.strokeRect(tx, ty - 4, tw, 9);

  // Glowing Edo hanging paper lantern (提灯)
  ctx.save();
  const lx = tx + tw - 22;
  const ly = ty + 24;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(lx, ty + 5);
  ctx.lineTo(lx, ly - 10);
  ctx.stroke();
  ctx.fillStyle = '#f3d484';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 8.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.vermilion;
  ctx.beginPath();
  ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.sumi;
  ctx.fillRect(lx - 5, ly - 12, 10, 3);
  ctx.fillRect(lx - 5, ly + 10, 10, 3);
  ctx.restore();

  // Rustic wooden menu stand board beside teahouse (名物 茶)
  ctx.save();
  ctx.translate(tx + tw + 4, ty + th - 2);
  ctx.fillStyle = '#d8c295';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(2, -46);
  ctx.lineTo(20, -46);
  ctx.lineTo(16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.sumi;
  ctx.font = '700 11px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('名', 10, -34);
  ctx.fillText('物', 10, -21);
  ctx.fillText('茶', 9, -8);
  ctx.restore();

  drawThatchRoof(ctx, tx + tw * 0.5, ty - 62, tw * 0.64, 65, {
    ridgeHalfW: tw * 0.34,
    thatchMain: PAL.thatch,
    thatchShade: PAL.thatchDark,
  });
  ctx.restore();

  // --- C. Carved Granite Tōkaidō Stone Milestone Post (東海道 道標, x = 296, y = 750) ---
  ctx.save();
  const mx = 296;
  const my = 750;
  ctx.fillStyle = PAL.pineMid;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(mx, my + 2, 24, 7.5, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.stoneLight;
  ctx.beginPath();
  ctx.moveTo(mx - 10.5, my);
  ctx.lineTo(mx - 8.5, my - 68);
  ctx.lineTo(mx + 2, my - 74);
  ctx.lineTo(mx + 10.5, my - 68);
  ctx.lineTo(mx + 11.5, my);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.stone;
  ctx.beginPath();
  ctx.moveTo(mx + 4, my - 72);
  ctx.lineTo(mx + 10.5, my - 68);
  ctx.lineTo(mx + 11.5, my);
  ctx.lineTo(mx + 4, my);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.sumi;
  ctx.font = '700 13.5px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('東', mx - 1.5, my - 54);
  ctx.fillText('海', mx - 1.5, my - 36);
  ctx.fillText('道', mx - 1.5, my - 18);
  ctx.restore();

  // --- D. Classic Edo Timber Highway Notice Board (高札場, x = 720, y = 738) ---
  ctx.save();
  const nx = 720;
  const ny = 738;
  ctx.fillStyle = PAL.bark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.4;
  ctx.fillRect(nx - 17, ny - 54, 4.5, 54);
  ctx.strokeRect(nx - 17, ny - 54, 4.5, 54);
  ctx.fillRect(nx + 13, ny - 54, 4.5, 54);
  ctx.strokeRect(nx + 13, ny - 54, 4.5, 54);
  ctx.fillStyle = '#d9c59b';
  ctx.fillRect(nx - 14, ny - 48, 28, 22);
  ctx.strokeRect(nx - 14, ny - 48, 28, 22);
  ctx.strokeStyle = 'rgba(27, 26, 24, 0.6)';
  ctx.lineWidth = 1.0;
  for (let lx = nx + 9; lx >= nx - 9; lx -= 4.5) {
    ctx.beginPath();
    ctx.moveTo(lx, ny - 44);
    ctx.lineTo(lx, ny - 30);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.barkDark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(nx - 24, ny - 49);
  ctx.lineTo(nx, ny - 60);
  ctx.lineTo(nx + 24, ny - 49);
  ctx.lineTo(nx + 20, ny - 46);
  ctx.lineTo(nx, ny - 54);
  ctx.lineTo(nx - 20, ny - 46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draw authentic sculpted Hiroshige flat-bottomed pine-needle foliage shelf (松葉棚)
 * with jagged needle-tuft crown silhouette and radiating sumi ink needle fans!
 */
function drawPinePad(ctx, cx, cy, rx, ry, seed, opts = {}) {
  const { fillDark = PAL.pineDeep, fillMid = PAL.pineMid, fillLight = PAL.pineLight } = opts;
  const rng = createRng(seed);

  ctx.save();

  // Flat-bottomed, domed & asymmetrically serrated Japanese black-pine shelf silhouette!
  const buildShelfPath = (scale = 1, oy = 0) => {
    const sx = rx * scale;
    const sy = ry * scale;
    const base = cy + oy + sy * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx - sx * 1.02, base);
    // Serrated asymmetric dome across top (sculpted wind-swept needle clusters)
    const tufts = 7;
    for (let i = 0; i < tufts; i++) {
      const u0 = i / tufts;
      const uMid = (i + 0.5) / tufts;
      const u1 = (i + 1) / tufts;
      const archMid = Math.sin(uMid * Math.PI);
      const arch1 = Math.sin(u1 * Math.PI);
      const lift = 0.85 + (i % 2 === 0 ? 0.34 : 0.12);
      const xm = cx + (uMid * 2 - 1) * sx * 1.06;
      const ym = base - sy * (0.45 + archMid * 1.18 * lift);
      const x1 = cx + (u1 * 2 - 1) * sx * 1.02;
      const y1 = base - sy * (0.18 + arch1 * 0.85);
      ctx.quadraticCurveTo(xm, ym, x1, y1);
    }
    // Classic flat slightly undulating underside shelf
    ctx.quadraticCurveTo(cx + sx * 0.4, base + sy * 0.24, cx, base + sy * 0.14);
    ctx.quadraticCurveTo(cx - sx * 0.45, base + sy * 0.26, cx - sx * 1.02, base);
    ctx.closePath();
  };

  // Deep underside shadow layer
  buildShelfPath(1.0, 2.8);
  ctx.fillStyle = fillDark;
  ctx.fill();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.9;
  ctx.stroke();

  // Main mid pine green woodblock layer
  buildShelfPath(0.88, -2.6);
  ctx.fillStyle = fillMid;
  ctx.fill();

  // Sunlit upper pine crown highlight
  buildShelfPath(0.58, -5.8);
  ctx.fillStyle = fillLight;
  ctx.globalAlpha = 0.62;
  ctx.fill();
  ctx.globalAlpha = 1.0;

  // Classic Hiroshige radiating ink pine-needle fans (松葉描き) clustered along the crown!
  const fanCount = Math.max(6, Math.round((rx * ry) / 145));
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (let i = 0; i < fanCount; i++) {
    const fx = cx + rng.range(-rx * 0.72, rx * 0.72);
    const fy = cy + rng.range(-ry * 0.38, ry * 0.36);
    const fanR = rng.range(8.0, 13.5);
    const baseAng = -Math.PI * 0.5 + rng.range(-0.4, 0.4);
    for (let k = -2; k <= 2; k++) {
      const a = baseAng + k * 0.32;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(a) * fanR, fy + Math.sin(a) * fanR);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * Draw a gnarled leaning Tōkaidō highway ancient black pine (東海道松並木).
 */
function drawTokaidoPine(ctx, spec) {
  const { baseX, baseY, pts, baseW, tipW, boughs, pads, seed } = spec;
  const rng = createRng(seed);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const leftSide = [];
  const rightSide = [];
  for (let i = 0; i < pts.length; i++) {
    const u = i / (pts.length - 1);
    const halfW = lerp(baseW, tipW, Math.pow(u, 0.85)) * 0.5;
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    leftSide.push([pts[i][0] + nx * halfW, pts[i][1] + ny * halfW]);
    rightSide.push([pts[i][0] - nx * halfW, pts[i][1] - ny * halfW]);
  }

  ctx.fillStyle = PAL.bark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(baseX - baseW * 0.95, baseY + 5);
  ctx.quadraticCurveTo(baseX - baseW * 0.45, baseY - 6, leftSide[0][0], leftSide[0][1]);
  for (const p of leftSide) ctx.lineTo(p[0], p[1]);
  for (let i = rightSide.length - 1; i >= 0; i--) ctx.lineTo(rightSide[i][0], rightSide[i][1]);
  ctx.quadraticCurveTo(baseX + baseW * 0.52, baseY - 5, baseX + baseW * 1.0, baseY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.clip();
  ctx.fillStyle = PAL.barkDark;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  for (let i = rightSide.length - 1; i >= 0; i--) {
    ctx.lineTo(rightSide[i][0] + 4, rightSide[i][1]);
  }
  ctx.closePath();
  ctx.fill();

  // Plated pine bark scales (松皮)
  ctx.strokeStyle = 'rgba(27, 26, 24, 0.56)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < pts.length - 1; i++) {
    for (let s = 0; s < 4; s++) {
      const f = s / 4;
      const bx = lerp(pts[i][0], pts[i + 1][0], f) + rng.range(-3, 3);
      const by = lerp(pts[i][1], pts[i + 1][1], f);
      const bw = lerp(baseW, tipW, (i + f) / pts.length) * 0.34;
      ctx.beginPath();
      ctx.arc(bx, by, Math.max(2.5, bw), 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(leftSide[0][0], leftSide[0][1]);
  for (const p of leftSide) ctx.lineTo(p[0], p[1]);
  ctx.moveTo(rightSide[0][0], rightSide[0][1]);
  for (const p of rightSide) ctx.lineTo(p[0], p[1]);
  ctx.stroke();

  for (const b of boughs) {
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = b.w + 3.2;
    ctx.beginPath();
    ctx.moveTo(b.pts[0][0], b.pts[0][1]);
    for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i][0], b.pts[i][1]);
    ctx.stroke();

    ctx.strokeStyle = PAL.bark;
    ctx.lineWidth = b.w;
    ctx.stroke();
  }

  pads.forEach((pad, idx) => {
    drawPinePad(ctx, pad[0], pad[1], pad[2], pad[3], `${seed}_pad_${idx}`);
  });

  ctx.restore();
}

/**
 * Draw continuous Tōkaidō packed-ochre post highway (strictly centered on ROAD_Y = 790)
 * + grassy embankments + lower-left Edo wayside iris brook (杜若).
 */
function drawTokaidoRoadAndForeground(ctx) {
  ctx.save();

  // 1. Far grassy shoulder embankment (y = 732..758)
  const bankTopGrad = ctx.createLinearGradient(0, 732, 0, 760);
  bankTopGrad.addColorStop(0, '#5a7e59');
  bankTopGrad.addColorStop(0.6, '#43694c');
  bankTopGrad.addColorStop(1, '#32523c');
  ctx.fillStyle = bankTopGrad;
  ctx.beginPath();
  ctx.moveTo(0, 750);
  ctx.quadraticCurveTo(180, 736, 360, 742);
  ctx.quadraticCurveTo(540, 748, 720, 738);
  ctx.quadraticCurveTo(880, 736, PANEL_SIZE, 750);
  ctx.lineTo(PANEL_SIZE, 762);
  ctx.lineTo(0, 762);
  ctx.closePath();
  ctx.fill();

  // Low split-bamboo fence (竹垣) beside left teahouse & far right edge
  const drawBambooFence = (x0, x1, yBase) => {
    ctx.save();
    for (const railY of [yBase - 14, yBase - 6]) {
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x0, railY);
      ctx.lineTo(x1, railY);
      ctx.stroke();
      ctx.strokeStyle = '#c4a972';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (let x = x0; x <= x1; x += 14) {
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(x, yBase + 2);
      ctx.lineTo(x, yBase - 21);
      ctx.stroke();
      ctx.strokeStyle = '#bfa268';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  };
  drawBambooFence(24, 74, 748);
  drawBambooFence(866, 970, 748);

  // 2. Continuous Packed-Ochre Tōkaidō Highway spanning FULL [0..1000] centered on ROAD_Y = 790!
  const roadGrad = ctx.createLinearGradient(0, 750, 0, 832);
  roadGrad.addColorStop(0.0, '#b49864');
  roadGrad.addColorStop(0.18, PAL.roadOchre);
  roadGrad.addColorStop(0.48, PAL.roadLight);
  roadGrad.addColorStop(0.76, PAL.roadOchre);
  roadGrad.addColorStop(1.0, PAL.roadShade);
  ctx.fillStyle = roadGrad;
  ctx.beginPath();
  ctx.moveTo(0, 752);
  ctx.bezierCurveTo(220, 752, 340, 748, 520, 750);
  ctx.bezierCurveTo(700, 752, 820, 752, PANEL_SIZE, 752);
  ctx.lineTo(PANEL_SIZE, 828);
  ctx.bezierCurveTo(820, 828, 700, 833, 520, 831);
  ctx.bezierCurveTo(340, 829, 220, 828, 0, 828);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, 752);
  ctx.bezierCurveTo(220, 752, 340, 748, 520, 750);
  ctx.bezierCurveTo(700, 752, 820, 752, PANEL_SIZE, 752);
  ctx.moveTo(0, 828);
  ctx.bezierCurveTo(220, 828, 340, 829, 520, 831);
  ctx.bezierCurveTo(700, 833, 820, 828, PANEL_SIZE, 828);
  ctx.stroke();

  const rng = createRng('tokaido_road_v2');
  ctx.strokeStyle = 'rgba(104, 78, 44, 0.25)';
  ctx.lineWidth = 1.25;
  for (let i = 0; i < 24; i++) {
    const rx = rng.range(16, 945);
    const ry = rng.pick([772, 784, 796, 809]) + rng.range(-3, 3);
    const rlen = rng.range(24, 72);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + rlen * 0.5, ry + rng.range(-1.5, 1.5), rx + rlen, ry);
    ctx.stroke();
  }
  for (let i = 0; i < 36; i++) {
    const px = rng.range(18, 982);
    const py = rng.range(757, 824);
    ctx.fillStyle = rng.chance(0.55) ? '#9a8052' : '#7a684b';
    ctx.beginPath();
    ctx.ellipse(px, py, rng.range(1.6, 3.6), rng.range(0.9, 1.8), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Foreground Bottom Grassy Embankment & Wayside Edo Iris Brook (y = 828..978)
  const fgGrass = ctx.createLinearGradient(0, 828, 0, PANEL_SIZE - MARGIN);
  fgGrass.addColorStop(0.0, '#6a8b63');
  fgGrass.addColorStop(0.36, '#486e50');
  fgGrass.addColorStop(0.76, '#33553f');
  fgGrass.addColorStop(1.0, '#264231');
  ctx.fillStyle = fgGrass;
  ctx.fillRect(MARGIN, 828, INNER_W, PANEL_SIZE - MARGIN - 828);

  // Subtle sunny grassy contour mounds on lower-right foreground
  ctx.fillStyle = 'rgba(130, 162, 114, 0.28)';
  ctx.beginPath();
  ctx.ellipse(760, 872, 165, 28, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Winding wayside brook sweeping across lower-left to lower-center
  const brookGrad = ctx.createLinearGradient(0, 862, 0, 978);
  brookGrad.addColorStop(0, '#5a8cad');
  brookGrad.addColorStop(0.52, '#2d5e8a');
  brookGrad.addColorStop(1, '#1b4066');
  ctx.fillStyle = brookGrad;
  ctx.beginPath();
  ctx.moveTo(MARGIN, 876);
  ctx.bezierCurveTo(160, 866, 305, 898, 445, 926);
  ctx.bezierCurveTo(545, 946, 625, 954, 712, PANEL_SIZE - MARGIN);
  ctx.lineTo(MARGIN, PANEL_SIZE - MARGIN);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(MARGIN, 876);
  ctx.bezierCurveTo(160, 866, 305, 898, 445, 926);
  ctx.bezierCurveTo(545, 946, 625, 954, 712, PANEL_SIZE - MARGIN);
  ctx.stroke();

  // Classic Hiroshige pale water-flow bands & drifting fallen sakura petals on the brook!
  ctx.strokeStyle = 'rgba(242, 234, 212, 0.45)';
  ctx.lineWidth = 1.45;
  for (const [wx, wy, wl] of [
    [62, 904, 68], [182, 916, 78], [312, 938, 72],
    [112, 942, 86], [262, 960, 92], [442, 958, 76], [516, 968, 62],
  ]) {
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + wl * 0.5, wy - 3.6, wx + wl, wy);
    ctx.stroke();
  }
  for (const [fx, fy] of [[144, 922], [296, 934], [412, 948], [484, 962]]) {
    ctx.fillStyle = PAL.sakuraLight;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 3.2, 1.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rustic wooden plank footbridge over the lower-left wayside brook
  ctx.save();
  ctx.translate(222, 902);
  ctx.rotate(0.24);
  ctx.fillStyle = '#9b744b';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-42, -9, 84, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 28, 16, 0.5)';
  ctx.lineWidth = 1.0;
  for (let px = -30; px <= 30; px += 15) {
    ctx.beginPath();
    ctx.moveTo(px, -9);
    ctx.lineTo(px, 9);
    ctx.stroke();
  }
  ctx.restore();

  // Foreground mossy boulders on lower-right embankment
  const drawRock = (rx, ry, rw, rh) => {
    ctx.save();
    ctx.fillStyle = '#8b8572';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(rx, ry, rw, rh, -0.08, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#aba490';
    ctx.beginPath();
    ctx.ellipse(rx - rw * 0.18, ry - rh * 0.28, rw * 0.48, rh * 0.42, -0.1, Math.PI, 0);
    ctx.fill();
    ctx.restore();
  };
  drawRock(748, 938, 36, 17);
  drawRock(786, 944, 24, 12);
  drawRock(868, 916, 28, 13);

  // Asymmetric organic Hiroshige reed & marsh-grass clusters (varied widths, leans & heights — never uniform stamps!)
  const drawOrganicReeds = (gx, gy, count, heightMin, heightMax, leanBias, rSeed) => {
    const trng = createRng(rSeed);
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ox = trng.range(-18, 18);
      const h = trng.range(heightMin, heightMax);
      const sway = leanBias + trng.range(-14, 14);
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = trng.range(2.3, 3.3);
      ctx.beginPath();
      ctx.moveTo(gx + ox, gy + trng.range(-3, 3));
      ctx.quadraticCurveTo(gx + ox + sway * 0.45, gy - h * 0.58, gx + ox + sway, gy - h);
      ctx.stroke();
      ctx.strokeStyle = i % 3 === 0 ? PAL.pineLight : PAL.pineMid;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  };

  // Subtle shoulder grass accents along north edge of road
  for (const [gx, gy, cnt, seed] of [
    [42, 752, 5, 'nr1'], [278, 750, 4, 'nr2'], [438, 750, 4, 'nr3'],
    [594, 750, 4, 'nr4'], [696, 746, 5, 'nr5'], [822, 748, 5, 'nr6'],
  ]) {
    drawOrganicReeds(gx, gy, cnt, 11, 21, 3, seed);
  }
  // Lush foreground brookside & corner marsh-reed clusters
  drawOrganicReeds(54, 912, 9, 24, 48, 8, 'fr1');
  drawOrganicReeds(312, 898, 7, 16, 32, 6, 'fr2');
  drawOrganicReeds(618, 944, 8, 22, 42, -5, 'fr3');
  drawOrganicReeds(716, 944, 8, 20, 44, 6, 'fr4');
  drawOrganicReeds(838, 922, 7, 18, 36, -6, 'fr5');
  drawOrganicReeds(920, 888, 6, 16, 30, -8, 'fr6');

  // Blooming Edo Purple Irises (杜若 / kakitsubata) along the wayside brook!
  const drawIrisClump = (ix, iy, scale) => {
    ctx.save();
    ctx.translate(ix, iy);
    ctx.scale(scale, scale);
    for (const [dx, h] of [[-14, 40], [-5, 50], [5, 46], [15, 34]]) {
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dx * 0.5, -h * 0.55, dx, -h);
      ctx.stroke();
      ctx.strokeStyle = '#4f7d58';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    for (const [bx, by] of [[-7, -48], [9, -37]]) {
      ctx.fillStyle = PAL.irisDeep;
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(bx - 5.5, by + 3, 5.8, 3.3, -0.45, 0, Math.PI * 2);
      ctx.ellipse(bx + 5.5, by + 3, 5.8, 3.3, 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PAL.irisMid;
      ctx.beginPath();
      ctx.ellipse(bx, by - 3, 4.6, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f2da7d';
      ctx.beginPath();
      ctx.arc(bx, by + 1, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  drawIrisClump(94, 952, 1.12);
  drawIrisClump(168, 960, 0.98);
  drawIrisClump(384, 960, 1.08);
  drawIrisClump(558, 958, 0.96);

  ctx.restore();
}

/**
 * Draw authentic 22-unit Edo washi print border, carved sumi keyblock inner frame (with seamless
 * open highway portals at y = 750..832 on x = 0 and x = 1000!), and crisp Hiroshige vertical
 * series cartouche + red publisher/artist seals!
 */
function drawWoodblockPrintBorder(ctx) {
  ctx.save();

  ctx.fillStyle = PAL.washiMargin;
  ctx.fillRect(0, 0, PANEL_SIZE, MARGIN);
  ctx.fillRect(0, PANEL_SIZE - MARGIN, PANEL_SIZE, MARGIN);
  ctx.fillRect(0, MARGIN, MARGIN, PORTAL_TOP - MARGIN);
  ctx.fillRect(0, PORTAL_BOT, MARGIN, PANEL_SIZE - MARGIN - PORTAL_BOT);
  ctx.fillRect(PANEL_SIZE - MARGIN, MARGIN, MARGIN, PORTAL_TOP - MARGIN);
  ctx.fillRect(PANEL_SIZE - MARGIN, PORTAL_BOT, MARGIN, PANEL_SIZE - MARGIN - PORTAL_BOT);

  const rng = createRng('washi_margin_fibers_v2');
  ctx.strokeStyle = 'rgba(116, 94, 62, 0.08)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 60; i++) {
    const horizontal = rng.chance(0.5);
    const x = horizontal
      ? rng.range(0, PANEL_SIZE)
      : rng.chance(0.5)
        ? rng.range(2, MARGIN - 2)
        : rng.range(PANEL_SIZE - MARGIN + 2, PANEL_SIZE - 2);
    const y = horizontal
      ? rng.chance(0.5)
        ? rng.range(2, MARGIN - 2)
        : rng.range(PANEL_SIZE - MARGIN + 2, PANEL_SIZE - 2)
      : rng.range(20, PORTAL_TOP - 8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rng.range(-8, 8), y + rng.range(-5, 5));
    ctx.stroke();
  }

  // Crisp hand-carved black keyblock inner frame breaking cleanly at left/right road portals!
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'square';
  ctx.beginPath();
  ctx.moveTo(MARGIN, MARGIN);
  ctx.lineTo(PANEL_SIZE - MARGIN, MARGIN);
  ctx.moveTo(MARGIN, PANEL_SIZE - MARGIN);
  ctx.lineTo(PANEL_SIZE - MARGIN, PANEL_SIZE - MARGIN);
  ctx.moveTo(MARGIN, MARGIN);
  ctx.lineTo(MARGIN, PORTAL_TOP);
  ctx.moveTo(MARGIN, PORTAL_BOT);
  ctx.lineTo(MARGIN, PANEL_SIZE - MARGIN);
  ctx.moveTo(PANEL_SIZE - MARGIN, MARGIN);
  ctx.lineTo(PANEL_SIZE - MARGIN, PORTAL_TOP);
  ctx.moveTo(PANEL_SIZE - MARGIN, PORTAL_BOT);
  ctx.lineTo(PANEL_SIZE - MARGIN, PANEL_SIZE - MARGIN);
  ctx.stroke();

  // 1. Upper-right authentic Hiroshige vertical cream-washi colophon cartouche (high contrast over Prussian sky!)
  ctx.save();
  const cx = 924;
  const cy = 44;
  const cw = 36;
  const ch = 122;
  ctx.fillStyle = '#f6eed7';
  ctx.fillRect(cx - cw * 0.5, cy, cw, ch);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(cx - cw * 0.5, cy, cw, ch);
  ctx.strokeStyle = PAL.vermilion;
  ctx.lineWidth = 1.0;
  ctx.strokeRect(cx - cw * 0.5 + 3, cy + 3, cw - 6, ch - 6);

  ctx.fillStyle = PAL.sumi;
  ctx.font = '700 22px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ['東', '海', '道', '驛'].forEach((chStr, idx) => {
    ctx.fillText(chStr, cx, cy + 20 + idx * 27);
  });
  ctx.restore();

  // Classic red square artist seal「鹈鹕测试」right below the vertical cartouche
  drawSealStamp(ctx, 924, 198, '鹈鹕测试', {
    size: 42,
    style: 'baiwen',
    color: PAL.vermilion,
    seed: 'ukiyoe_seal_top_v2',
  });

  // 2. Lower-right authentic 1830s Edo round kiwame censor seal (極) + vermilion publisher gourd seal
  ctx.save();
  const sx = 934;
  const sy = 930;
  ctx.strokeStyle = PAL.vermilion;
  ctx.fillStyle = PAL.vermilion;
  ctx.globalAlpha = 0.88;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(sx, sy, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '700 16px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('極', sx, sy + 1);

  ctx.beginPath();
  ctx.arc(sx - 30, sy - 6, 6.5, 0, Math.PI * 2);
  ctx.arc(sx - 30, sy + 7, 9.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAL.washiLight;
  ctx.font = '700 9px "Songti SC", "STSong", serif';
  ctx.fillText('保', sx - 30, sy - 5.5);
  ctx.fillText('永', sx - 30, sy + 7.5);
  ctx.restore();

  ctx.restore();
}

/**
 * Draw animated fluttering indigo noren curtains (暖簾: 茶 / 休) hanging from the left teahouse!
 * Billows energetically upward & rightward as the pelican's wind wake sweeps past!
 */
function drawTeahouseNoren(ctx, globalT, pelicanLocalX) {
  // Generous wake envelope so noren stays dramatically billowed across +1.5s, +2.5s & +3.0s Hero Frame!
  const dx = pelicanLocalX - 225;
  const gust = Math.exp(-(dx * dx) / (195 * 195)) * smoothstep(20, 120, pelicanLocalX);
  const trailWake = smoothstep(140, 230, pelicanLocalX) * (1 - smoothstep(540, 790, pelicanLocalX));
  const wind = 0.16 + gust * 1.45 + trailWake * 0.85;

  const panels = [
    { x: 100, ch: '茶' },
    { x: 129, ch: null },
    { x: 158, ch: '休' },
    { x: 187, ch: null },
  ];
  const topY = 674;
  const panelW = 26;
  const panelH = 38;

  ctx.save();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(94, topY);
  ctx.lineTo(220, topY);
  ctx.stroke();
  ctx.strokeStyle = '#c8ae74';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  panels.forEach((p, idx) => {
    const phase = globalT * (4.4 + wind * 4.2) - idx * 0.72;
    const flutter = Math.sin(phase) * (2.6 + wind * 8.0) + Math.cos(phase * 1.7) * wind * 2.8;
    const blowX = wind * 26 + flutter;
    const liftY = wind * 13 + Math.abs(flutter) * 0.3;

    const x0 = p.x;
    const x1 = p.x + panelW;
    const bx0 = x0 + blowX;
    const bx1 = x1 + blowX * 1.07;
    const by0 = topY + panelH - liftY;
    const by1 = topY + panelH - liftY * 1.14;
    const midX = (x0 + bx0) * 0.5 + wind * 6;
    const midY = (topY + by0) * 0.5 - wind * 2.5;

    ctx.fillStyle = idx % 2 === 0 ? PAL.prussian : '#234d7c';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(x0, topY);
    ctx.lineTo(x1, topY);
    ctx.quadraticCurveTo((x1 + bx1) * 0.5 + wind * 7, midY, bx1, by1);
    ctx.lineTo(bx0, by0);
    ctx.quadraticCurveTo(midX, midY, x0, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const cx = (x0 + x1 + bx0 + bx1) * 0.25;
    const cy = (topY * 2 + by0 + by1) * 0.25;
    const tilt = Math.atan2(blowX, panelH - liftY);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-tilt * 0.52);
    if (p.ch) {
      ctx.fillStyle = '#fbf5e4';
      ctx.font = '700 18.5px "Songti SC", "STSong", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.ch, 0, 1);
    } else {
      ctx.strokeStyle = '#fbf5e4';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fbf5e4';
      for (let d = 0; d < 3; d++) {
        const a = (d / 3) * Math.PI * 2 - Math.PI * 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 3.0, Math.sin(a) * 3.0, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Draw distant migrating V-formation woodblock wild geese (雁) & Suruga Bay miniature sailboats.
 */
function drawDistantAtmosphere(ctx, globalT) {
  ctx.save();

  // 1. Miniature white Edo wasen triangular sails gliding peacefully on Suruga Bay
  const sails = [
    { x: 794, y: 530, s: 1.0 },
    { x: 854, y: 523, s: 0.78 },
    { x: 916, y: 534, s: 0.9 },
  ];
  for (let i = 0; i < sails.length; i++) {
    const sl = sails[i];
    const drift = Math.sin(globalT * 0.45 + i * 2.1) * 4;
    const sx = sl.x + drift;
    const sy = sl.y;
    ctx.fillStyle = PAL.washiLight;
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 5.5 * sl.s, sy - 13 * sl.s);
    ctx.lineTo(sx + 9 * sl.s, sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.barkDark;
    ctx.fillRect(sx - 2 * sl.s, sy, 13 * sl.s, 2.2 * sl.s);
  }

  // 2. Serene Hiroshige V-formation wild geese flying across upper bokashi sky
  const gooseBaseX = 435 + ((globalT * 11) % 210) - 90;
  const gooseBaseY = 178;
  const formation = [
    [0, 0, 1.0],
    [-26, -12, 0.88],
    [-50, -21, 0.78],
    [-28, 14, 0.86],
    [-56, 25, 0.74],
  ];
  ctx.strokeStyle = PAL.sumi;
  ctx.lineCap = 'round';
  formation.forEach(([ox, oy, sc], idx) => {
    const gx = gooseBaseX + ox;
    const gy = gooseBaseY + oy + Math.sin(globalT * 2.6 + idx) * 2.4;
    const flap = Math.sin(globalT * 6.2 + idx * 1.1) * 4.2 * sc;
    ctx.lineWidth = 1.65 * sc;
    ctx.beginPath();
    ctx.moveTo(gx - 10 * sc, gy - 3 * sc + flap);
    ctx.quadraticCurveTo(gx - 4 * sc, gy - 6 * sc + flap * 0.4, gx, gy);
    ctx.quadraticCurveTo(gx + 5 * sc, gy - 6 * sc + flap * 0.4, gx + 10 * sc, gy - 2 * sc + flap);
    ctx.stroke();
  });

  ctx.restore();
}

/**
 * Helper: Draw classic Hiroshige conical woven sugegasa straw hat (菅笠).
 */
function drawSugegasaHat(ctx, x, y, rW, h, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);

  const grad = ctx.createLinearGradient(0, -h, 0, 5);
  grad.addColorStop(0, '#f0d696');
  grad.addColorStop(0.55, '#d6b064');
  grad.addColorStop(1, '#aa8240');
  ctx.fillStyle = grad;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.9;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-rW, 4);
  ctx.quadraticCurveTo(-rW * 0.35, -h * 0.78, 0, -h);
  ctx.quadraticCurveTo(rW * 0.35, -h * 0.78, rW, 4);
  ctx.quadraticCurveTo(0, 10, -rW, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woven concentric straw rings & radial ribs
  ctx.strokeStyle = 'rgba(72, 50, 22, 0.48)';
  ctx.lineWidth = 0.95;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, -h + 1);
    ctx.lineTo((i / 3.5) * rW, 5);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-rW * 0.62, -h * 0.25);
  ctx.quadraticCurveTo(0, -h * 0.08, rW * 0.62, -h * 0.25);
  ctx.stroke();

  ctx.fillStyle = PAL.barkDark;
  ctx.beginPath();
  ctx.arc(0, -h, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw expressive Hiroshige comic woodblock face (calm profile or startled double-take!).
 */
function drawEdoFace(ctx, x, y, lookDir, shock, opts = {}) {
  const { headscarf = false, hachimaki = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(lookDir, 1);

  ctx.fillStyle = '#f4e6ca';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7.8, 9.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (headscarf) {
    ctx.fillStyle = PAL.washiLight;
    ctx.beginPath();
    ctx.arc(0, -1, 8.6, Math.PI * 0.85, Math.PI * 2.08);
    ctx.lineTo(4, -5);
    ctx.quadraticCurveTo(-4, -3, -8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = PAL.sumi;
    ctx.beginPath();
    ctx.arc(-1.5, -2.5, 7.6, Math.PI * 0.72, Math.PI * 1.9);
    ctx.closePath();
    ctx.fill();
    if (hachimaki) {
      ctx.fillStyle = PAL.washiLight;
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 1.25;
      ctx.fillRect(-8.2, -6.6, 16.4, 3.8);
      ctx.strokeRect(-8.2, -6.6, 16.4, 3.8);
    }
  }

  ctx.fillStyle = PAL.sumi;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.35;
  if (shock > 0.32) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(3.4, -1.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.sumi;
    ctx.beginPath();
    ctx.arc(4.1, -1.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1.0, -5.2);
    ctx.quadraticCurveTo(3.6, -7.0, 6.2, -4.8);
    ctx.stroke();
    ctx.fillStyle = '#8b2f24';
    ctx.beginPath();
    ctx.ellipse(4.4, 4.2, 2.4, 3.1 * Math.min(1, shock), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(3.6, -1.0, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(2.4, 3.6);
    ctx.lineTo(5.2, 3.4);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Character 1: Teahouse Attendant (茶屋娘) at x = 238, y = 754 holding a steaming lacquer tea tray.
 */
function drawTeahouseAttendant(ctx, globalT, pelicanLocalX) {
  const x = 238;
  const y = 754;
  const charScale = 1.22;
  const startle = smoothstep(75, 185, pelicanLocalX) * (1 - smoothstep(520, 780, pelicanLocalX));
  const lookRight = pelicanLocalX > x - 20 ? 1 : -1;
  const lean = startle * 0.14 * lookRight;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(charScale, charScale);

  ctx.fillStyle = 'rgba(27, 26, 24, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 14, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(lean);

  ctx.fillStyle = PAL.washiLight;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.4;
  ctx.fillRect(-8, -6, 6, 6);
  ctx.strokeRect(-8, -6, 6, 6);
  ctx.fillRect(2, -6, 6, 6);
  ctx.strokeRect(2, -6, 6, 6);

  ctx.fillStyle = '#385d82';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-12, -5);
  ctx.lineTo(-10, -48);
  ctx.lineTo(10, -48);
  ctx.lineTo(13, -5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.persimmon;
  ctx.fillRect(-10.5, -35, 21, 7);
  ctx.strokeRect(-10.5, -35, 21, 7);
  ctx.fillStyle = PAL.washiLight;
  ctx.fillRect(-8, -28, 16, 21);
  ctx.strokeRect(-8, -28, 16, 21);

  ctx.fillStyle = '#4c759a';
  ctx.beginPath();
  ctx.moveTo(-12, -47);
  ctx.lineTo(-15, -32);
  ctx.lineTo(-7, -30);
  ctx.lineTo(-7, -47);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawEdoFace(ctx, 0, -56, lookRight, startle, { headscarf: true });

  const trayX = 11 * lookRight;
  const trayY = -36 - startle * 5;
  const trayTilt = startle * 0.17 * lookRight;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4 * lookRight, -44);
  ctx.lineTo(trayX - 4 * lookRight, trayY + 2);
  ctx.stroke();
  ctx.strokeStyle = '#4c759a';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  ctx.save();
  ctx.translate(trayX, trayY);
  ctx.rotate(trayTilt);
  ctx.fillStyle = '#25211d';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (const cx of [-5, 4]) {
    ctx.fillStyle = PAL.washiLight;
    ctx.fillRect(cx - 2.5, -4, 5, 5);
    ctx.strokeRect(cx - 2.5, -4, 5, 5);
    ctx.strokeStyle = 'rgba(246, 239, 220, 0.85)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, -5);
    const blow = 3 + startle * 18;
    ctx.quadraticCurveTo(
      cx + blow * 0.5,
      -12 + Math.sin(globalT * 6 + cx) * 2,
      cx + blow,
      -18 + startle * 5
    );
    ctx.stroke();
    ctx.strokeStyle = PAL.sumi;
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Character 2: Classic Hiroshige Pilgrim / Scholar Traveler (旅人・菅笠) at x = 342, y = 766.
 * Strolls peacefully rightward, then halts mid-stride, jolts back, clutches his wind-tilting
 * sugegasa straw hat (chin-cord visible!), and whips his head around staring in comic disbelief!
 */
function drawPilgrimTraveler(ctx, globalT, pelicanLocalX) {
  const baseX = 342;
  const baseY = 766;
  const charScale = 1.26;

  const approachShock = smoothstep(205, 310, pelicanLocalX);
  const peakShock = smoothstep(225, 330, pelicanLocalX) * (1 - smoothstep(820, 1060, pelicanLocalX));
  const passed = smoothstep(325, 390, pelicanLocalX);
  const walkAmt = 1 - approachShock;
  const stride = Math.sin(globalT * 5.2) * walkAmt;

  const lookDir = pelicanLocalX > baseX - 18 ? 1 : -1;
  const joltLean = -0.15 * Math.sin(clamp((pelicanLocalX - 235) / 145, 0, Math.PI)) + passed * 0.08;
  const hatTilt = -0.32 * peakShock + Math.sin(globalT * 11) * 0.05 * peakShock;

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(charScale, charScale);

  ctx.fillStyle = 'rgba(27, 26, 24, 0.17)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 16, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();

  const drawTravelLeg = (hipX, footX, footY) => {
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, -32);
    ctx.lineTo((hipX + footX) * 0.5 + 2, -16);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.strokeStyle = PAL.washiLight;
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.fillStyle = '#c5a05f';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(footX + 2, footY + 1, 6.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  drawTravelLeg(-4, -8 - stride * 9, -1);
  drawTravelLeg(4, 9 + stride * 9, -1 - Math.max(0, stride) * 3);

  ctx.save();
  ctx.translate(0, -32);
  ctx.rotate(joltLean);

  // Wrapped blue-and-white furoshiki shoulder pack
  ctx.fillStyle = '#4e7ea2';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(-13, -17, 10.5, 12.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = PAL.washiLight;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-17, -25);
  ctx.lineTo(-7, -9);
  ctx.stroke();

  // Indigo travel cloak (道中合羽) billowing in wind wake
  const capeFlare = peakShock * 10 + Math.sin(globalT * 9) * peakShock * 2.5;
  ctx.fillStyle = PAL.prussian;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(-11, -30);
  ctx.lineTo(11, -30);
  ctx.lineTo(16 + capeFlare * 0.45, 2);
  ctx.quadraticCurveTo(0, 6, -18 - capeFlare * 0.5, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.ochreGlow;
  ctx.fillRect(-10, -29, 20, 5);
  ctx.strokeRect(-10, -29, 20, 5);

  // Wooden walking staff raised in surprise
  const staffLift = peakShock * 9;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(15, 31 - staffLift);
  ctx.lineTo(19 + peakShock * 6, -36 - staffLift);
  ctx.stroke();
  ctx.strokeStyle = '#9e7648';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  drawEdoFace(ctx, 1, -39, lookDir, peakShock);

  // Visible red chin-cord holding the wind-tilting sugegasa straw hat!
  if (peakShock > 0.2) {
    ctx.strokeStyle = PAL.vermilion;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -45);
    ctx.quadraticCurveTo(0, -32, 7, -46);
    ctx.stroke();
  }
  drawSugegasaHat(ctx, -peakShock * 2, -46 - peakShock * 3.5, 27, 15.5, hatTilt);

  // Near arm reaches up dramatically to grab the tipping straw hat brim!
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-3, -24);
  if (peakShock > 0.25) {
    const handX = lerp(9, -12, peakShock);
    const handY = lerp(-12, -45, peakShock);
    ctx.lineTo(-15, -28);
    ctx.lineTo(handX, handY);
  } else {
    ctx.lineTo(6, -15);
    ctx.lineTo(15, -18);
  }
  ctx.stroke();
  ctx.strokeStyle = '#2d5e8c';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Crisp woodblock vermilion exclamation shock bursts above hat!
  if (peakShock > 0.42 && pelicanLocalX < 680) {
    ctx.strokeStyle = PAL.vermilion;
    ctx.lineWidth = 2.0;
    ctx.globalAlpha = clamp((peakShock - 0.35) * 1.6, 0, 0.95);
    for (const [ax, ay, bx, by] of [
      [18, -62, 26, -72],
      [23, -54, 34, -59],
      [11, -68, 15, -78],
    ]) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Character 3: Traveling Merchant with Bamboo Shoulder Pole & Woven Baskets (行商人) at x = 640, y = 768.
 * Freezes wide-eyed as the pelican zooms in, clutches his tipping hat as his suspended hampers swing!
 */
function drawMerchantTraveler(ctx, globalT, pelicanLocalX) {
  const baseX = 640;
  const baseY = 768;
  const charScale = 1.26;

  const approachAlert = smoothstep(405, 545, pelicanLocalX);
  const passShock = smoothstep(535, 660, pelicanLocalX);
  const shock = Math.max(approachAlert * 0.78, passShock);
  const lookDir = pelicanLocalX > baseX - 10 ? 1 : -1;
  const walkAmt = 1 - approachAlert;
  const stride = Math.sin(globalT * 4.8 + 1.4) * walkAmt;

  const basketSwing =
    Math.sin(globalT * 3.8) * 0.06 * walkAmt +
    passShock * (0.3 + Math.sin(globalT * 10.5) * 0.13) -
    approachAlert * (1 - passShock) * 0.11;

  const hatTilt = (passShock * -0.28 + approachAlert * 0.14) * lookDir;

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(charScale, charScale);

  ctx.fillStyle = 'rgba(27, 26, 24, 0.17)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 17, 4.0, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const [hx, fx, fy] of [
    [-4, -8 + stride * 8, -1],
    [4, 9 - stride * 8, -1 - Math.max(0, -stride) * 2.5],
  ]) {
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 6.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx, -31);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    ctx.strokeStyle = '#d9be95';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.fillStyle = '#c5a05f';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(fx + 2 * lookDir, fy + 1, 6, 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(0, -31);
  ctx.rotate(passShock * 0.11 - approachAlert * (1 - passShock) * 0.09);

  ctx.fillStyle = '#4c6e54';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(-12, -30);
  ctx.lineTo(12, -30);
  ctx.lineTo(15, 2);
  ctx.lineTo(-15, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#8b5733';
  ctx.fillRect(-13, -12, 26, 6.5);
  ctx.strokeRect(-13, -12, 26, 6.5);

  // Bamboo carrying pole + swinging woven Edo hampers
  ctx.save();
  ctx.translate(0, -25);
  ctx.rotate(-0.08 + basketSwing * 0.36);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-36, 2);
  ctx.quadraticCurveTo(0, -4, 36, 2);
  ctx.stroke();
  ctx.strokeStyle = '#cba866';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  for (const bx of [-33, 33]) {
    ctx.save();
    ctx.translate(bx, 2);
    ctx.rotate(basketSwing);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, 17);
    ctx.moveTo(0, 0);
    ctx.lineTo(8, 17);
    ctx.stroke();
    ctx.fillStyle = '#c89f60';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, 16, 20, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.persimmon;
    ctx.fillRect(-10, 16, 20, 4.5);
    ctx.strokeRect(-10, 16, 20, 4.5);
    ctx.restore();
  }
  ctx.restore();

  drawEdoFace(ctx, 0, -39, lookDir, shock);
  drawSugegasaHat(ctx, 0, -46 - shock * 2.0, 25, 13.5, hatTilt);

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 5.0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(3 * lookDir, -24);
  if (shock > 0.28) {
    ctx.lineTo(13 * lookDir, -33);
    ctx.lineTo(11 * lookDir, -45);
  } else {
    ctx.lineTo(12, -24);
    ctx.lineTo(16, -26);
  }
  ctx.stroke();
  ctx.strokeStyle = '#5e8266';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  if (shock > 0.55) {
    ctx.strokeStyle = PAL.vermilion;
    ctx.lineWidth = 1.9;
    ctx.globalAlpha = clamp((shock - 0.48) * 1.8, 0, 0.92);
    const sx = -18 * lookDir;
    for (const [ax, ay, bx, by] of [
      [sx, -60, sx - 8 * lookDir, -69],
      [sx - 4 * lookDir, -53, sx - 13 * lookDir, -56],
    ]) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Character 4: Iconic Edo Express Courier (飛脚 / Hikyaku) — the fastest runner on the Tōkaidō!
 * Sprints briskly rightward along x = 838..884 carrying an official red-wrapped letter box (文箱)
 * on a bamboo pole — stays cleanly unobscured in Hero Frame (+3.0s) AND skids to a stunned halt
 * grabbing his headband at +4.8s & +5.8s as the bicycling pelican effortlessly laps him!
 */
function drawHikyakuCourier(ctx, globalT, localT, pelicanLocalX) {
  const jogProgress = smoothstep(0.0, 4.1, localT);
  const baseX = 786 + jogProgress * 42;
  const baseY = 768;
  const charScale = 1.26;

  const glanceBack = smoothstep(450, 660, pelicanLocalX);
  const overtaken = smoothstep(735, 845, pelicanLocalX);
  const sprintAmt = 1 - overtaken;
  const runPhase = globalT * 12.8;
  const legSwing = Math.sin(runPhase) * sprintAmt;

  const lookDir = overtaken > 0.5 ? 1 : glanceBack > 0.35 ? -1 : 1;
  const bodyLean = lerp(0.24, -0.2, overtaken);

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(charScale, charScale);

  ctx.fillStyle = 'rgba(27, 26, 24, 0.17)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 19, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (overtaken > 0.12 && overtaken < 0.96) {
    ctx.fillStyle = 'rgba(238, 226, 198, 0.88)';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.2;
    for (const [dx, dy, r] of [[14, -4, 5.8], [23, -7, 4.4]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  const drawSprintLeg = (ang, isNear) => {
    const hipX = 0;
    const hipY = -30;
    const kneeX = hipX + Math.sin(ang) * 16 + overtaken * (isNear ? 10 : -8);
    const kneeY = hipY + Math.cos(ang) * 15;
    const footX = kneeX + Math.sin(ang - 0.65 * sprintAmt) * 16 + overtaken * (isNear ? 6 : -4);
    const footY = Math.min(-1, kneeY + Math.cos(ang - 0.65 * sprintAmt) * 15);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 6.0;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(hipX, hipY);
    ctx.lineTo(kneeX, kneeY);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.strokeStyle = isNear ? '#deb88a' : '#c79f72';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#c5a05f';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(footX + 2, footY + 1, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };
  drawSprintLeg(-legSwing * 0.85, false);
  drawSprintLeg(legSwing * 0.85, true);

  ctx.save();
  ctx.translate(0, -30 - Math.abs(legSwing) * 3.5);
  ctx.rotate(bodyLean);

  ctx.fillStyle = PAL.prussianDeep;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.moveTo(-10, -28);
  ctx.lineTo(10, -28);
  ctx.lineTo(13, 0);
  ctx.lineTo(-13, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.washiLight;
  ctx.fillRect(-11, -7, 22, 5);
  ctx.strokeRect(-11, -7, 22, 5);
  ctx.fillRect(-2, -28, 4, 21);

  // Bamboo dispatch pole + swinging red official letter box (御用文箱) & brass bell
  ctx.save();
  ctx.translate(2, -24);
  ctx.rotate(-0.36 - overtaken * 0.25);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-16, 4);
  ctx.lineTo(44, -12);
  ctx.stroke();
  ctx.strokeStyle = '#cba866';
  ctx.lineWidth = 1.9;
  ctx.stroke();

  ctx.save();
  ctx.translate(38, -10);
  const boxSwing = Math.sin(globalT * 11) * (0.14 + overtaken * 0.3) + overtaken * 0.38;
  ctx.rotate(boxSwing + 0.36);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 10);
  ctx.stroke();
  ctx.fillStyle = PAL.vermilion;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.55;
  ctx.fillRect(-11, 9, 22, 12);
  ctx.strokeRect(-11, 9, 22, 12);
  ctx.fillStyle = PAL.washiLight;
  ctx.fillRect(-3.5, 9, 7, 12);
  ctx.strokeRect(-3.5, 9, 7, 12);
  ctx.fillStyle = PAL.goldAccent;
  ctx.beginPath();
  ctx.arc(10, 14, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  drawEdoFace(ctx, 1, -37, lookDir, Math.max(glanceBack * 0.72, overtaken), { hachimaki: true });

  // Fluttering white hachimaki headband tails
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  const tailDir = -lookDir;
  const tailWave = Math.sin(globalT * 14) * 3.5;
  ctx.moveTo(tailDir * 7, -42);
  ctx.quadraticCurveTo(tailDir * 15, -45 + tailWave, tailDir * 22, -41 - tailWave);
  ctx.stroke();
  ctx.strokeStyle = PAL.washiLight;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Arm pumping while sprinting, or clutching flying headband in total disbelief when lapped!
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 5.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -22);
  if (overtaken > 0.35) {
    ctx.lineTo(-12, -32);
    ctx.lineTo(-6, -42);
  } else {
    ctx.lineTo(-10 - legSwing * 7, -14);
    ctx.lineTo(-4 - legSwing * 10, -6);
  }
  ctx.stroke();
  ctx.strokeStyle = '#deb88a';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Comic shock bursts above courier when lapped
  if (overtaken > 0.38) {
    ctx.strokeStyle = PAL.vermilion;
    ctx.lineWidth = 1.9;
    ctx.globalAlpha = clamp((overtaken - 0.3) * 1.6, 0, 0.95);
    for (const [ax, ay, bx, by] of [
      [-12, -52, -20, -61],
      [-4, -55, -7, -65],
      [6, -54, 11, -63],
    ]) {
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.globalAlpha = 1.0;
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw lively Bar 2 woodblock cherry blossom petals (桜吹雪), dark pine needles & elegant
 * wind-wake ribbons sweeping across Mount Fuji and the Tōkaidō highway!
 */
function drawSakuraAndBreeze(ctx, globalT, localT, pelicanLocalX) {
  const bar2Strength = smoothstep(1.25, 2.15, localT) * (1 - smoothstep(4.65, 5.75, localT));
  const petalAlpha = 0.3 + bar2Strength * 0.7;

  ctx.save();
  ctx.beginPath();
  ctx.rect(MARGIN + 2, MARGIN + 2, INNER_W - 4, INNER_H - 4);
  ctx.clip();

  // 1. Subtle Hiroshige woodblock breeze ribbons trailing behind the speeding pelican
  if (pelicanLocalX > 30 && pelicanLocalX < 985) {
    ctx.save();
    ctx.strokeStyle = 'rgba(247, 240, 221, 0.62)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const sy = 618 + i * 38 + Math.sin(globalT * 5 + i * 1.9) * 5;
      const len = 52 + (i % 2) * 32;
      const sx = pelicanLocalX - 102 - i * 24 - ((globalT * 98 + i * 37) % 58);
      ctx.globalAlpha = 0.36 + bar2Strength * 0.3;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - len * 0.5, sy - 5, sx - len, sy + 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Generous swirling flurry of woodblock sakura petals & crisp dark pine needles across Mt. Fuji!
  const rng = createRng('tokaido_petals_1833_v2');
  const count = 42;
  for (let i = 0; i < count; i++) {
    const startX = rng.range(120, 960);
    const startY = rng.range(110, 620);
    const speedX = rng.range(58, 122);
    const speedY = rng.range(26, 58);
    const phase = rng.range(0, Math.PI * 2);
    const isPineNeedle = i % 4 === 0;
    const scale = rng.range(1.0, 1.72);

    const px = ((startX + globalT * speedX) % (INNER_W + 80)) - 40 + MARGIN;
    const rawPy =
      ((startY + globalT * speedY + Math.sin(globalT * 2.9 + phase) * 20) % 620) + 105;
    // Keep crisp pine needles below upper geese lane so geese silhouette stays serene
    const py = isPineNeedle ? Math.max(295, rawPy) : rawPy;
    const rot = globalT * rng.range(1.6, 3.4) + phase;

    const vis = i < 14 ? 0.78 : bar2Strength;
    if (vis <= 0.02) continue;

    ctx.save();
    ctx.globalAlpha = clamp(vis * petalAlpha, 0, 0.96);
    ctx.translate(px, py);
    ctx.rotate(rot);
    const itemScale = isPineNeedle ? scale * 0.72 : scale;
    ctx.scale(itemScale, itemScale);

    if (isPineNeedle) {
      ctx.strokeStyle = PAL.pineDeep;
      ctx.lineWidth = 1.65;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7.5, 0);
      ctx.lineTo(7.5, -2.6);
      ctx.moveTo(-7.5, 0);
      ctx.lineTo(7.0, 2.6);
      ctx.stroke();
    } else {
      ctx.fillStyle = i % 2 === 0 ? PAL.sakuraLight : PAL.sakuraPink;
      ctx.strokeStyle = 'rgba(136, 52, 52, 0.72)';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(-6.2, 0);
      ctx.quadraticCurveTo(-2, -5.4, 5.8, -2.7);
      ctx.lineTo(3.2, 0);
      ctx.lineTo(5.8, 2.7);
      ctx.quadraticCurveTo(-2, 5.4, -6.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw the Era-Native Ukiyo-e Nishiki-e Woodblock Pelican & Vermilion-Lacquer Edo Bicycle!
 * Strictly driven by `computePelicanPose(globalT, { scale: 1.22 })` for 100% seamless continuity.
 */
function drawUkiyoePelican(ctx, pose, x, y, globalT) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Subtle woodblock sumi-wash contact shadow
  ctx.save();
  ctx.fillStyle = 'rgba(27, 26, 24, 0.17)';
  ctx.beginPath();
  ctx.ellipse(0, 2.5 - jumpY / scale, 84, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Carved Edo cedar-and-iron spoked woodblock wheel
  const drawEdoWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    const spokes = 10;
    for (let i = 0; i < spokes; i++) {
      const a = wheelAngle + (i / spokes) * Math.PI * 2;
      const ex = Math.cos(a) * (r - 3.5);
      const ey = Math.sin(a) * (r - 3.5);
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.strokeStyle = '#b48a54';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    ctx.strokeStyle = '#6c3823';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, r - 4.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = PAL.goldAccent;
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.vermilion;
    ctx.beginPath();
    ctx.arc(0, 0, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Woodblock pelican leg & webbed foot
  const drawUkiyoeLeg = (leg, isFar) => {
    ctx.save();
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 7.0;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    ctx.strokeStyle = isFar ? '#b56124' : '#dc7c2d';
    ctx.lineWidth = 3.8;
    ctx.stroke();

    ctx.fillStyle = isFar ? '#b56124' : '#dc7c2d';
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12.5, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7.5, leg.end.y + 5.5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far leg & crank
  drawUkiyoeLeg(pelican.legFar, true);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.stroke();

  // 2. Far wing reaching handlebar behind torso
  ctx.save();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x,
    pelican.wingFar.mid.y + 7,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.stroke();
  ctx.strokeStyle = PAL.tsuyukusa;
  ctx.lineWidth = 3.0;
  ctx.stroke();
  ctx.restore();

  // 3. Wooden-spoked Edo wheels
  drawEdoWheel(bike.rearWheel);
  drawEdoWheel(bike.frontWheel);

  // 4. Chain & brass chainring
  ctx.save();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PAL.goldAccent;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4.2);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4.2);
  ctx.stroke();
  ctx.restore();

  // 5. Vermilion-Lacquer Edo Diamond Bicycle Frame with crisp keyblock outlines & gold maki-e lugs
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
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 7.8;
  ctx.stroke();
  traceFrame();
  ctx.strokeStyle = PAL.persimmon;
  ctx.lineWidth = 4.6;
  ctx.stroke();

  ctx.fillStyle = PAL.goldAccent;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.1;
  for (const pt of [bike.seatCluster, bike.headTop, bike.headBottom]) {
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();
  ctx.strokeStyle = '#5a554c';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Miniature strapped indigo furoshiki travel bundle tucked behind rear saddle!
  ctx.fillStyle = PAL.prussian;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x - 16, bike.saddle.y + 9, 9.5, 6.8, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.washiLight;
  ctx.beginPath();
  ctx.arc(bike.saddle.x - 18, bike.saddle.y + 8, 1.5, 0, Math.PI * 2);
  ctx.arc(bike.saddle.x - 13, bike.saddle.y + 10, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5d341d';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15.5, 5.2, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.goldAccent;
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Woodblock Nishiki-e Pelican
  ctx.save();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.75;

  // Tail plumage
  ctx.fillStyle = PAL.prussian;
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream-washi torso with pale tsuyukusa woodblock shading & delicate kachō-ga feather arcs
  const traceTorso = () => {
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
  };
  ctx.save();
  ctx.translate(0.7, 0.5);
  traceTorso();
  ctx.fillStyle = PAL.washiLight;
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceTorso();
  ctx.clip();
  ctx.fillStyle = 'rgba(132, 168, 192, 0.34)';
  ctx.beginPath();
  ctx.ellipse(pelican.hip.x + 6, pelican.hip.y + 10, 38, 17, -0.14, 0, Math.PI * 2);
  ctx.fill();
  // Subtle woodblock breast feather arcs
  ctx.strokeStyle = 'rgba(92, 141, 176, 0.45)';
  ctx.lineWidth = 1.1;
  for (const [fx, fy] of [[pelican.chest.x + 2, pelican.chest.y - 2], [pelican.chest.x - 6, pelican.chest.y + 8]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 7, 0.25, Math.PI * 0.85);
    ctx.stroke();
  }
  ctx.restore();

  traceTorso();
  ctx.stroke();

  // Graceful S-curved neck
  ctx.fillStyle = PAL.washiLight;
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

  // Fluttering Indigo Mameshibori Edo Traveler's Neck-Scarf (藍染豆絞り手ぬぐい)!
  ctx.save();
  const scarfX = pelican.neckMid.x - 4;
  const scarfY = pelican.neckMid.y + 8;
  const wave1 = Math.sin(globalT * 11.5) * 4.6;
  const wave2 = Math.cos(globalT * 10.2) * 5.2;

  ctx.fillStyle = PAL.prussian;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(scarfX - 4, scarfY - 3);
  ctx.bezierCurveTo(scarfX - 24, scarfY - 12 + wave1, scarfX - 42, scarfY - 3 + wave2, scarfX - 58, scarfY - 8 + wave1);
  ctx.lineTo(scarfX - 54, scarfY + 5 + wave1);
  ctx.bezierCurveTo(scarfX - 38, scarfY + 9 + wave2, scarfX - 22, scarfY + 1 + wave1, scarfX - 3, scarfY + 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PAL.washiLight;
  for (let d = 1; d <= 4; d++) {
    const u = d / 4.8;
    const dx = scarfX - 4 - u * 50;
    const dy = scarfY + 1 + Math.sin(u * Math.PI) * wave1 * 0.65;
    ctx.beginPath();
    ctx.arc(dx, dy, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = PAL.prussianMid;
  ctx.beginPath();
  ctx.ellipse(scarfX + 5, scarfY + 1, 11.5, 5.2, 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Persimmon-Gold Bokashi Gular Pouch
  const pouchGrad = ctx.createLinearGradient(
    pelican.beakLowBase.x,
    pelican.beakLowBase.y - 4,
    pelican.pouchCtrl1.x,
    pelican.pouchCtrl1.y + 6
  );
  pouchGrad.addColorStop(0, '#f3be56');
  pouchGrad.addColorStop(0.62, '#e69b3d');
  pouchGrad.addColorStop(1, '#cf6632');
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

  ctx.strokeStyle = 'rgba(130, 56, 26, 0.45)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x + 12, pelican.beakLowBase.y + 6);
  ctx.quadraticCurveTo(pelican.pouchCtrl1.x + 14, pelican.pouchCtrl1.y - 7, pelican.beakLowTip.x - 14, pelican.beakLowTip.y + 2);
  ctx.stroke();

  // Upper hooked bill
  ctx.fillStyle = '#df8d36';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.6;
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
  ctx.fillStyle = PAL.vermilion;
  ctx.beginPath();
  ctx.arc(pelican.beakTip.x - 1, pelican.beakTip.y + 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Head crown + crest wisps
  ctx.fillStyle = PAL.washiLight;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.65;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 4, pelican.crest[1].x, pelican.crest[1].y);
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 4);
  ctx.lineTo(pelican.crest[2].x, pelican.crest[2].y);
  ctx.stroke();

  // Determined Kachō-ga woodblock bird eye
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = '#fff9ea';
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.65;
  ctx.beginPath();
  ctx.ellipse(ex, ey, 4.4, 3.6, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PAL.sumi;
  ctx.beginPath();
  ctx.arc(ex + 1.1, ey - 0.2, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff9ea';
  ctx.beginPath();
  ctx.arc(ex + 1.7, ey - 1.0, 0.75, 0, Math.PI * 2);
  ctx.fill();

  // Jaunty Miniature Edo Traveler's Woven Straw Hat (菅笠) perched snugly on the pelican's crown!
  ctx.strokeStyle = PAL.vermilion;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pelican.head.x - 8, pelican.head.y - 10);
  ctx.quadraticCurveTo(pelican.head.x - 3, pelican.head.y + 12, pelican.head.x + 8, pelican.head.y - 8);
  ctx.stroke();
  // Little vermilion chin-cord knot beneath jaw
  ctx.fillStyle = PAL.vermilion;
  ctx.beginPath();
  ctx.arc(pelican.head.x - 2, pelican.head.y + 10.5, 2.1, 0, Math.PI * 2);
  ctx.fill();
  drawSugegasaHat(
    ctx,
    pelican.head.x - 2.5,
    pelican.head.y - 11.5,
    24.5,
    12.0,
    -0.19 + Math.sin(globalT * 6.5) * 0.03
  );

  // Near Wing: Layered Prussian-blue, dayflower-blue & cream-washi woodblock plumage!
  const traceNearWing = () => {
    ctx.beginPath();
    ctx.moveTo(pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4);
    ctx.quadraticCurveTo(
      pelican.wingNear.mid.x - 14,
      pelican.wingNear.mid.y + 16,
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
  };

  traceNearWing();
  ctx.fillStyle = PAL.washiLight;
  ctx.fill();

  ctx.save();
  traceNearWing();
  ctx.clip();
  ctx.fillStyle = PAL.tsuyukusa;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 18, pelican.wingNear.root.y + 2);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 2,
    pelican.wingNear.mid.y + 2,
    pelican.wingNear.end.x + 6,
    pelican.wingNear.end.y - 4
  );
  ctx.lineTo(pelican.wingNear.end.x + 6, pelican.wingNear.mid.y + 24);
  ctx.lineTo(pelican.wingNear.root.x - 22, pelican.wingNear.mid.y + 24);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = PAL.prussian;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 18, pelican.wingNear.root.y + 9);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 6,
    pelican.wingNear.mid.y + 9,
    pelican.wingNear.end.x + 6,
    pelican.wingNear.end.y + 1
  );
  ctx.lineTo(pelican.wingNear.end.x + 6, pelican.wingNear.mid.y + 26);
  ctx.lineTo(pelican.wingNear.root.x - 22, pelican.wingNear.mid.y + 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  traceNearWing();
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.65;
  ctx.stroke();

  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 11, pelican.wingNear.root.y + 7);
  ctx.quadraticCurveTo(pelican.wingNear.mid.x - 7, pelican.wingNear.mid.y + 9, pelican.wingNear.mid.x + 2, pelican.wingNear.mid.y + 8);
  ctx.moveTo(pelican.wingNear.root.x - 6, pelican.wingNear.root.y + 2);
  ctx.quadraticCurveTo(pelican.wingNear.mid.x - 1, pelican.wingNear.mid.y + 4, pelican.wingNear.mid.x + 7, pelican.wingNear.mid.y + 3);
  ctx.stroke();
  ctx.restore();

  // 7. Near leg & wooden pedal
  drawUkiyoeLeg(pelican.legNear, false);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();
  ctx.strokeStyle = '#686258';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = PAL.barkDark;
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.4;
  ctx.fillRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.4, 13, 4.8);
  ctx.strokeRect(bike.pedalNear.x - 6.5, bike.pedalNear.y - 2.4, 13, 4.8);

  ctx.restore();
}

/**
 * Draw authentic Hiroshige Bi-Color Cartouche Era Title Card (双色短册题签框)
 * displaying Chinese + English + Date (11 浮世绘 / Ukiyo-e · Tōkaidō / 1830s) cleanly at 1080p & 4K!
 */
function drawHiroshigeTitleCard(ctx, meta, localT) {
  const fadeIn = clamp((localT - 0.1) / 0.42, 0, 1);
  if (fadeIn <= 0.005) return;

  const x = 42;
  const y = 38;
  const cardW = 296;
  const cardH = 112;
  const badgeW = 46;
  const slideX = (1 - fadeIn) * -14;

  ctx.save();
  ctx.globalAlpha = fadeIn;
  ctx.translate(x + slideX, y);

  ctx.fillStyle = 'rgba(20, 32, 48, 0.28)';
  ctx.fillRect(4, 4, cardW, cardH);

  // Iconic Hiroshige bi-color bokashi panel (luminous cream-washi grading into warm imperial ochre)
  const panelGrad = ctx.createLinearGradient(badgeW, 0, badgeW, cardH);
  panelGrad.addColorStop(0.0, '#f7f0da');
  panelGrad.addColorStop(0.58, '#f4e6be');
  panelGrad.addColorStop(1.0, '#e8c473');
  ctx.fillStyle = panelGrad;
  ctx.fillRect(0, 0, cardW, cardH);

  // Upper persimmon-vermilion cartouche accent strip
  const topBandGrad = ctx.createLinearGradient(badgeW, 0, cardW, 0);
  topBandGrad.addColorStop(0, PAL.vermilion);
  topBandGrad.addColorStop(0.65, PAL.persimmon);
  topBandGrad.addColorStop(1, '#d87643');
  ctx.fillStyle = topBandGrad;
  ctx.fillRect(badgeW, 0, cardW - badgeW, 11);

  // Left vertical vermilion-lacquer index badge (`11`)
  const badgeGrad = ctx.createLinearGradient(0, 0, 0, cardH);
  badgeGrad.addColorStop(0, PAL.vermilion);
  badgeGrad.addColorStop(0.6, '#a93421');
  badgeGrad.addColorStop(1, '#7f2416');
  ctx.fillStyle = badgeGrad;
  ctx.fillRect(0, 0, badgeW, cardH);

  // Double-framed keyblock border (二重枠)
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(0, 0, cardW, cardH);
  ctx.lineWidth = 1.3;
  ctx.strokeRect(4, 4, cardW - 8, cardH - 8);
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(badgeW, 0);
  ctx.lineTo(badgeW, cardH);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(244, 215, 142, 0.72)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(5.5, 5.5, badgeW - 11, cardH - 11);

  ctx.fillStyle = '#fbf4df';
  ctx.font = '700 22px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(meta.index).padStart(2, '0'), badgeW * 0.5, 42);
  ctx.fillStyle = 'rgba(248, 224, 166, 0.88)';
  ctx.font = '600 13px "Songti SC", "STSong", serif';
  ctx.fillText('錦', badgeW * 0.5, 72);
  ctx.fillText('繪', badgeW * 0.5, 90);

  const tx = badgeW + 18;
  ctx.fillStyle = PAL.sumi;
  ctx.font = '700 33px "Songti SC", "STSong", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(meta.cn, tx, 20);

  // Miniature vermilion edition stamp right beside Chinese title
  ctx.fillStyle = PAL.vermilion;
  ctx.fillRect(cardW - 58, 24, 42, 22);
  ctx.strokeStyle = PAL.sumi;
  ctx.lineWidth = 1.0;
  ctx.strokeRect(cardW - 58, 24, 42, 22);
  ctx.fillStyle = '#faf2dd';
  ctx.font = '700 11.5px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('錦絵版', cardW - 37, 35.5);

  ctx.fillStyle = '#2d241c';
  ctx.font = 'italic 600 17.5px "Georgia", "Bodoni 72", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(meta.en, tx, 61);

  ctx.fillStyle = '#7c2b19';
  ctx.font = '700 15px "Menlo", "PingFang SC", sans-serif';
  ctx.fillText(meta.era, tx, 85);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale } = env;

    // 1. Baked Edo Nishiki-e Woodblock Print Layer
    const bg = bakeLayer('s11_ukiyoe_bg_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      drawPaperTexture(bctx, w, h, {
        seed: 'ukiyoe_washi_1833_v2',
        baseColor: PAL.washi,
        warmTint: '#d4be92',
        fiberCount: 380,
        speckCount: 620,
        vignette: 0.08,
      });

      bctx.save();
      bctx.beginPath();
      bctx.rect(MARGIN, MARGIN, INNER_W, INNER_H);
      bctx.clip();

      drawBokashiSky(bctx);
      drawMountFuji(bctx);
      drawFoothillsAndPaddies(bctx);
      drawEdoArchitecture(bctx);

      // Signature row of bold leaning Tōkaidō ancient pines (松並木) with sculpted Hiroshige foliage shelves!
      const pines = [
        {
          seed: 'pine_farL_v2',
          baseX: 48,
          baseY: 750,
          baseW: 24,
          tipW: 7,
          pts: [[48, 750], [44, 684], [52, 616], [70, 548], [102, 494]],
          boughs: [
            { w: 7, pts: [[50, 618], [88, 594], [122, 598]] },
            { w: 6, pts: [[68, 554], [34, 536], [22, 540]] },
            { w: 5.5, pts: [[80, 526], [128, 504], [162, 512]] },
          ],
          pads: [
            [42, 536, 38, 17],
            [112, 486, 52, 22],
            [164, 512, 44, 18],
            [126, 592, 38, 16],
            [70, 504, 42, 18],
          ],
        },
        {
          seed: 'pine_midL_v2',
          baseX: 392,
          baseY: 744,
          baseW: 23,
          tipW: 6.5,
          pts: [[392, 744], [384, 678], [372, 608], [384, 538], [414, 482], [438, 446]],
          boughs: [
            { w: 7.5, pts: [[376, 588], [322, 566], [284, 574]] },
            { w: 6.5, pts: [[388, 532], [444, 514], [480, 520]] },
            { w: 5.5, pts: [[406, 492], [360, 466], [328, 472]] },
            { w: 5.0, pts: [[428, 462], [470, 452], [492, 458]] },
          ],
          pads: [
            [284, 570, 46, 19],
            [332, 556, 40, 17],
            [334, 468, 44, 18],
            [436, 438, 52, 21],
            [482, 458, 38, 16],
            [476, 518, 44, 18],
            [392, 476, 40, 17],
          ],
        },
        {
          seed: 'pine_midR_v2',
          baseX: 836,
          baseY: 740,
          baseW: 20,
          tipW: 6,
          pts: [[836, 740], [844, 676], [834, 610], [810, 550], [788, 504]],
          boughs: [
            { w: 6.5, pts: [[834, 616], [784, 594], [752, 600]] },
            { w: 5.5, pts: [[820, 568], [868, 550], [898, 556]] },
            { w: 5.0, pts: [[800, 526], [758, 516], [736, 522]] },
          ],
          pads: [
            [752, 596, 40, 17],
            [786, 496, 48, 20],
            [740, 522, 36, 16],
            [894, 554, 42, 18],
            [836, 540, 40, 17],
          ],
        },
        {
          seed: 'pine_farR_v2',
          baseX: 944,
          baseY: 748,
          baseW: 25,
          tipW: 7,
          pts: [[944, 748], [950, 676], [938, 596], [924, 522], [906, 462]],
          boughs: [
            { w: 7.0, pts: [[938, 592], [892, 578], [862, 584]] },
            { w: 6.0, pts: [[926, 528], [964, 510], [978, 514]] },
            { w: 5.5, pts: [[916, 488], [872, 474], [848, 480]] },
          ],
          pads: [
            [906, 454, 48, 20],
            [854, 480, 40, 17],
            [956, 512, 38, 18],
            [870, 582, 38, 16],
          ],
        },
      ];
      for (const p of pines) drawTokaidoPine(bctx, p);

      bctx.restore();

      drawTokaidoRoadAndForeground(bctx);
      drawWoodblockGrain(bctx, w, h, 'ukiyoe_mokume_1833_v2');
      drawWoodblockPrintBorder(bctx);
    });

    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Distant drifting wild geese & Suruga Bay sailboats
    drawDistantAtmosphere(ctx, globalT);

    // 3. Animated billowing indigo teahouse noren curtains (茶 / 休)
    drawTeahouseNoren(ctx, globalT, pelicanLocalX);

    // 4. Four expressive Hiroshige Edo travelers along the far shoulder reacting dynamically!
    drawTeahouseAttendant(ctx, globalT, pelicanLocalX);
    drawPilgrimTraveler(ctx, globalT, pelicanLocalX);
    drawMerchantTraveler(ctx, globalT, pelicanLocalX);
    drawHikyakuCourier(ctx, globalT, localT, pelicanLocalX);

    // 5. Era-native Nishiki-e Woodblock Pelican & Vermilion-Lacquer Edo Bicycle!
    const windStrength = 0.55 + 0.45 * smoothstep(1.3, 2.3, localT) * (1 - smoothstep(4.6, 5.8, localT));
    const pose = computePelicanPose(globalT, {
      scale: 1.22,
      windStrength,
    });
    drawUkiyoePelican(ctx, pose, pelicanLocalX, ROAD_Y, globalT);

    // 6. Swirling cherry blossom petals (桜吹雪), pine needles & woodblock breeze streaks!
    drawSakuraAndBreeze(ctx, globalT, localT, pelicanLocalX);

    // 7. Top-left classic Hiroshige bi-color cartouche Era Title Card
    drawHiroshigeTitleCard(ctx, META, localT);
  },
};
