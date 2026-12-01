/**
 * Scene 05: 宋代山水 · Song Monumental Landscape (c. 1000 CE, Fan Kuan homage)
 * Time span: 29.0 – 35.0 s (3 bars @ 120 BPM)
 *
 * Uses the shared Chinese Ink Engine (`src/kit/ink.js`) + `p5.brush` ink washes:
 * Colossal Northern Song central cliff monolith carpeted with raindrop texture strokes (雨点皴),
 * ridge-crest dark forest, delicate shimmering thread waterfall (飞瀑), luminous mist gorge (云岚),
 * gnarled foreground pines, timber footbridge, tiny bewildered Song scholar, and an absurdly small
 * gongbi ink pelican cycling along the valley path (revealed in crisp 4K detail as the camera
 * zooms in 2.45x during Bar 2!).
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, smoothstep } from '../beat/timeline.js';
import {
  INK_PALETTE,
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

const META = SCENES_META[4];

/**
 * Draw dense Northern Song Fan Kuan "raindrop texture strokes" (雨点皴) inside a mountain silhouette.
 */
function drawRaindropCun(ctx, ridgePts, baseY, seed, count, toneDark = '#211f1b', toneMid = '#46423a') {
  const rng = createRng(seed);
  // Build lookup helper for mountain top Y at any X
  const minX = ridgePts[0][0];
  const maxX = ridgePts[ridgePts.length - 1][0];

  function topYAt(x) {
    if (x <= minX) return ridgePts[0][1];
    if (x >= maxX) return ridgePts[ridgePts.length - 1][1];
    for (let i = 0; i < ridgePts.length - 1; i++) {
      const [x0, y0] = ridgePts[i];
      const [x1, y1] = ridgePts[i + 1];
      if (x >= x0 && x <= x1) {
        const u = (x - x0) / Math.max(1e-4, x1 - x0);
        return y0 + (y1 - y0) * u;
      }
    }
    return baseY;
  }

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = rng.range(minX + 10, maxX - 10);
    const ty = topYAt(x);
    const span = baseY - ty;
    if (span < 20) continue;

    // Concentrate denser strokes near upper cliffs and vertical rock fissures
    const vFrac = Math.pow(rng.float(), 0.78);
    const y = ty + 8 + vFrac * (span - 16);

    // Create sculptural light-dark vertical rock facets (left sunlit-warm, right shadowy-deep)
    const facetWave = Math.sin(x * 0.036 + Math.sin(y * 0.015) * 1.4);
    const isShadow = facetWave > -0.08 || vFrac < 0.22;

    const len = rng.range(4.5, 13.5);
    const tilt = rng.range(-0.18, 0.22);
    ctx.strokeStyle = isShadow ? toneDark : toneMid;
    ctx.globalAlpha = (isShadow ? rng.range(0.18, 0.48) : rng.range(0.08, 0.24)) * (1 - vFrac * 0.55);
    ctx.lineWidth = rng.range(0.9, 2.3);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(tilt) * len, y + len);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw gnarled Song-dynasty ink pine tree with fan-shaped needle clusters (松针).
 */
function drawSongPine(ctx, x, y, scale, flip, seed) {
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * flip, scale);

  // Twisted trunk
  const trunk = [
    [0, 0],
    [-6, -36],
    [8, -74],
    [-4, -118],
    [12, -152],
  ];
  drawInkStroke(ctx, trunk, { mode: 'xieyi', color: INK_PALETTE.jiao, width: 11, alpha: 0.92, seed: seed + 1 });

  // Extending gnarled branches
  const branches = [
    [
      [4, -66],
      [44, -74],
      [78, -62],
    ],
    [
      [-2, -104],
      [-48, -116],
      [-76, -106],
    ],
    [
      [5, -124],
      [52, -142],
      [88, -134],
    ],
    [
      [10, -148],
      [-26, -168],
      [34, -172],
    ],
  ];

  const foliageAnchors = [];
  branches.forEach((b, idx) => {
    drawInkStroke(ctx, b, { mode: 'xieyi', color: INK_PALETTE.nong, width: 5.5 - idx * 0.6, alpha: 0.88, seed: seed + 10 + idx });
    foliageAnchors.push(b[1], b[2]);
  });

  // Song-style semi-circular pine needle fans (松针) + ink moss wash behind
  for (let i = 0; i < foliageAnchors.length; i++) {
    const [fx, fy] = foliageAnchors[i];
    drawInkWash(ctx, fx, fy - 6, 32, 14, {
      color: INK_PALETTE.zhong,
      alpha: 0.24,
      seed: seed + 50 + i,
      edgeRing: false,
    });

    // Crisp individual pine-needle fan spokes
    ctx.save();
    for (let cluster = 0; cluster < 4; cluster++) {
      const cx = fx + rng.range(-24, 24);
      const cy = fy + rng.range(-10, 8);
      const fans = 9;
      for (let n = 0; n < fans; n++) {
        const ang = -Math.PI + (n / (fans - 1)) * Math.PI + rng.range(-0.08, 0.08);
        const r = rng.range(11, 18);
        ctx.strokeStyle = n % 2 === 0 ? INK_PALETTE.jiao : INK_PALETTE.nong;
        ctx.globalAlpha = rng.range(0.62, 0.9);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.72);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draw tiny Song mountain temple eaves nestled inside the misty middle gorge.
 */
function drawMountainTemple(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.82, 0.82);

  // Subtle mist pocket around temple base
  drawInkWash(ctx, 0, 12, 54, 18, { color: INK_PALETTE.xuan, alpha: 0.55, seed: 'temple_mist', edgeRing: false });

  // Main timber pavilion wall
  ctx.fillStyle = 'rgba(220, 206, 176, 0.82)';
  ctx.fillRect(-18, -10, 36, 20);
  ctx.strokeStyle = INK_PALETTE.zhong;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-18, -10, 36, 20);

  // Upturned Song tiled hip-and-gable roof
  ctx.fillStyle = INK_PALETTE.nong;
  ctx.beginPath();
  ctx.moveTo(-34, -8);
  ctx.quadraticCurveTo(-14, -14, -8, -24);
  ctx.lineTo(8, -24);
  ctx.quadraticCurveTo(14, -14, 34, -8);
  ctx.quadraticCurveTo(0, -11, -34, -8);
  ctx.closePath();
  ctx.fill();

  // Secondary lower wing roof
  ctx.fillStyle = INK_PALETTE.zhong;
  ctx.beginPath();
  ctx.moveTo(16, 2);
  ctx.quadraticCurveTo(30, -2, 34, -10);
  ctx.lineTo(48, -10);
  ctx.quadraticCurveTo(54, -1, 64, 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Valley road vertical contour: gentle 10-unit arch across the central wooden footbridge (x=420..580),
 * returning smoothly to exact ROAD_Y = 790 at both x=0 and x=1000.
 */
function songRoadYAt(x) {
  const bridgeU = smoothstep(395, 455, x) * (1 - smoothstep(545, 605, x));
  return ROAD_Y - bridgeU * 11;
}

/**
 * Draw tiny Song Dynasty scholar holding a bamboo staff by the footbridge,
 * turning his head to stare in serene bewilderment at the miniature cycling pelican.
 */
function drawTinyScholar(ctx, x, y, pelicanX) {
  const dx = pelicanX - x;
  const lookingLeft = dx < 0;
  const dir = lookingLeft ? -1 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.54, 0.54);

  // Ground ink shadow
  ctx.fillStyle = 'rgba(34, 30, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing pale scholar robe (长衫) with delicate ink fold lines
  ctx.fillStyle = '#ece3ce';
  ctx.strokeStyle = INK_PALETTE.nong;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-8, -56);
  ctx.lineTo(8, -56);
  ctx.lineTo(15, -2);
  ctx.lineTo(-14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wide sleeve & hand holding crooked staff
  ctx.beginPath();
  ctx.moveTo(dir * 5, -50);
  ctx.lineTo(dir * 18, -34);
  ctx.lineTo(dir * 11, -24);
  ctx.stroke();

  // Crooked bamboo walking staff
  ctx.strokeStyle = INK_PALETTE.jiao;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(dir * 20, -64);
  ctx.quadraticCurveTo(dir * 16, -34, dir * 19, 2);
  ctx.stroke();

  // Head + traditional Song scholar futou/cap (幅巾) turning toward the pelican
  ctx.fillStyle = '#e7d5b8';
  ctx.strokeStyle = INK_PALETTE.jiao;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(dir * 2, -66, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Expressive tiny profile dot eye & subtle wispy scholar goatee
  ctx.fillStyle = INK_PALETTE.jiao;
  ctx.beginPath();
  ctx.arc(dir * 5.2, -66.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK_PALETTE.zhong;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(dir * 5, -60);
  ctx.quadraticCurveTo(dir * 7, -53, dir * 4, -49);
  ctx.stroke();

  // Dark ink scholar cap
  ctx.fillStyle = INK_PALETTE.jiao;
  ctx.beginPath();
  ctx.arc(dir * 1, -70, 7.0, Math.PI, 0);
  ctx.fill();
  // Cap ribbon trailing gently
  ctx.beginPath();
  ctx.moveTo(-dir * 5, -69);
  ctx.lineTo(-dir * 13, -63);
  ctx.stroke();

  ctx.restore();
}

/**
 * Ultra-refined miniature Song Gongbi Ink Pelican & Bamboo-Wood Bicycle (`scale ~ 0.29`).
 * Because `renderer.js` supersamples Scene 5 during the 2.45x bar-2 zoom-in, these
 * hairline gongbi ink strokes stay razor-sharp in 4K!
 */
function drawSongInkPelican(ctx, pose, x, y) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt } = pose;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft ink-wash shadow on dirt mountain road
  ctx.fillStyle = 'rgba(30, 26, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 86, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Delicate ink wheels
  const drawInkWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.strokeStyle = 'rgba(42, 38, 32, 0.6)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const a = wheelAngle + (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 2), Math.sin(a) * (r - 2));
      ctx.stroke();
    }
    ctx.strokeStyle = INK_PALETTE.jiao;
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  // Far leg
  ctx.strokeStyle = INK_PALETTE.zhong;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(pelican.legFar.root.x, pelican.legFar.root.y);
  ctx.lineTo(pelican.legFar.mid.x, pelican.legFar.mid.y);
  ctx.lineTo(pelican.legFar.end.x, pelican.legFar.end.y);
  ctx.stroke();

  drawInkWheel(bike.rearWheel);
  drawInkWheel(bike.frontWheel);

  // Delicate bamboo-ochre & ink bicycle frame
  ctx.strokeStyle = '#5c4328';
  ctx.lineWidth = 4.6;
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
  ctx.stroke();

  // Handlebars & saddle in crisp scorched ink
  ctx.strokeStyle = INK_PALETTE.jiao;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x, bike.saddle.y);
  ctx.stroke();

  // Gongbi white-wash pelican body + tail + S-neck
  ctx.fillStyle = '#f4eee0';
  ctx.strokeStyle = INK_PALETTE.jiao;
  ctx.lineWidth = 3.1;

  // Tail
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 13);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Plump Song bird torso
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

  // Neck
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

  // Pale mineral-ochre tinted gular pouch & beak (Song light color wash 浅绛!)
  ctx.fillStyle = '#dfb56b';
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

  ctx.fillStyle = '#c48d44';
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

  // Head + crisp ink eye
  ctx.fillStyle = '#f4eee0';
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = INK_PALETTE.jiao;
  ctx.beginPath();
  ctx.arc(pelican.eye.x + 1, pelican.eye.y, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Folded wing with delicate gongbi ink feather tips
  ctx.fillStyle = '#e7dec9';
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

  // Near leg & crank
  ctx.strokeStyle = '#9d622e';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(pelican.legNear.root.x, pelican.legNear.root.y);
  ctx.lineTo(pelican.legNear.mid.x, pelican.legNear.mid.y);
  ctx.lineTo(pelican.legNear.end.x, pelican.legNear.end.y);
  ctx.stroke();

  ctx.strokeStyle = INK_PALETTE.jiao;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, effectiveScale } = env;
    // Use effectiveScale (boosted up to 4x when zoomed in!) for crisp mountain detail!
    const bakeScale = Math.min(3.0, Math.max(renderScale, effectiveScale || renderScale));

    // 1. Baked monumental Northern Song ink landscape
    const bg = bakeLayer('s05_song_landscape_v2', PANEL_SIZE, PANEL_SIZE, bakeScale, (bctx, w, h) => {
      // Aged Northern Song silk scroll ground
      drawXuanPaper(bctx, w, h, {
        seed: 'song_silk_1000',
        aged: true,
        baseColor: '#dfd3b6',
        warmTint: '#b89f72',
        vignette: 0.22,
      });

      // Soft far-distance misty sky tone
      const skyGrad = bctx.createLinearGradient(0, 0, 0, 560);
      skyGrad.addColorStop(0, 'rgba(92, 84, 68, 0.14)');
      skyGrad.addColorStop(0.55, 'rgba(232, 222, 198, 0.1)');
      skyGrad.addColorStop(1, 'rgba(235, 226, 203, 0.45)');
      bctx.fillStyle = skyGrad;
      bctx.fillRect(0, 0, w, 560);

      // Subtle p5.brush watercolor ink mountain underpainting (layered atmospheric depth!)
      if (isBrushReady()) {
        const inkUnder = bakeBrush(
          's05_song_p5brush_v2',
          1002,
          renderScale,
          (brush) => {
            brush.noStroke();
            brush.fill('#524e45', 110);
            brush.polygon([
              [192, 590],
              [244, 330],
              [288, 205],
              [348, 126],
              [445, 78],
              [552, 88],
              [648, 134],
              [706, 228],
              [738, 588],
            ]);
            brush.fill('#393731', 120);
            brush.polygon([
              [744, 595],
              [754, 245],
              [842, 198],
              [920, 232],
              [988, 326],
              [1000, 595],
            ]);
            brush.fill('#635e54', 90);
            brush.polygon([
              [0, 610],
              [72, 340],
              [172, 282],
              [265, 345],
              [315, 600],
            ]);
            brush.noFill();

            // Expressive dry-brush vertical cliff fissures
            brush.set('ink_feibai', '#25231f', 2.2);
            brush.spline([
              [356, 132, 1.2],
              [326, 295, 1.5],
              [296, 495, 0.9],
            ]);
            brush.spline([
              [568, 96, 1.0],
              [596, 255, 1.3],
              [628, 468, 0.9],
            ]);
          },
          { clearColor: '#dfd3b6' }
        );
        if (inkUnder) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.72;
          bctx.drawImage(inkUnder, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Craggy Fan Kuan central monolith with natural stepped granite notches
      const mainRidge = [
        [198, 585],
        [222, 438],
        [252, 315],
        [278, 224],
        [314, 178],
        [346, 132],
        [388, 118],
        [434, 84],
        [492, 74],
        [542, 88],
        [584, 82],
        [632, 116],
        [668, 148],
        [694, 196],
        [720, 256],
        [734, 585],
      ];

      bctx.save();
      const peakGrad = bctx.createLinearGradient(0, 74, 0, 590);
      peakGrad.addColorStop(0, 'rgba(30, 28, 24, 0.84)');
      peakGrad.addColorStop(0.45, 'rgba(54, 51, 45, 0.68)');
      peakGrad.addColorStop(0.84, 'rgba(116, 110, 96, 0.34)');
      peakGrad.addColorStop(1, 'rgba(223, 211, 182, 0.0)');
      bctx.fillStyle = peakGrad;
      bctx.beginPath();
      bctx.moveTo(mainRidge[0][0], mainRidge[0][1]);
      for (let i = 1; i < mainRidge.length; i++) bctx.lineTo(mainRidge[i][0], mainRidge[i][1]);
      bctx.closePath();
      bctx.fill();
      bctx.restore();

      // Right cliff monolith across waterfall chasm
      const rightRidge = [
        [746, 585],
        [752, 250],
        [784, 218],
        [826, 202],
        [870, 224],
        [912, 218],
        [956, 288],
        [1000, 340],
        [1000, 585],
      ];
      bctx.save();
      const rGrad = bctx.createLinearGradient(0, 202, 0, 585);
      rGrad.addColorStop(0, 'rgba(36, 34, 30, 0.80)');
      rGrad.addColorStop(0.65, 'rgba(72, 68, 59, 0.48)');
      rGrad.addColorStop(1, 'rgba(223, 211, 182, 0.0)');
      bctx.fillStyle = rGrad;
      bctx.beginPath();
      bctx.moveTo(rightRidge[0][0], rightRidge[0][1]);
      for (let i = 1; i < rightRidge.length; i++) bctx.lineTo(rightRidge[i][0], rightRidge[i][1]);
      bctx.closePath();
      bctx.fill();
      bctx.restore();

      // Left distant crag behind mist
      const leftRidge = [
        [0, 595],
        [0, 384],
        [48, 348],
        [96, 322],
        [146, 288],
        [192, 314],
        [232, 348],
        [278, 595],
      ];
      bctx.save();
      const lGrad = bctx.createLinearGradient(0, 288, 0, 595);
      lGrad.addColorStop(0, 'rgba(66, 63, 56, 0.62)');
      lGrad.addColorStop(0.75, 'rgba(130, 124, 110, 0.25)');
      lGrad.addColorStop(1, 'rgba(223, 211, 182, 0.0)');
      bctx.fillStyle = lGrad;
      bctx.beginPath();
      bctx.moveTo(leftRidge[0][0], leftRidge[0][1]);
      for (let i = 1; i < leftRidge.length; i++) bctx.lineTo(leftRidge[i][0], leftRidge[i][1]);
      bctx.closePath();
      bctx.fill();
      bctx.restore();

      // Dense Fan Kuan raindrop texture strokes (雨点皴) across all three mountain masses!
      drawRaindropCun(bctx, mainRidge, 565, 5001, 2400, '#191714', '#4a463d');
      drawRaindropCun(bctx, rightRidge, 560, 5002, 760, '#1d1b17', '#524e44');
      drawRaindropCun(bctx, leftRidge, 570, 5003, 540, '#3a3731', '#6e685c');

      // Craggy ink mountain ridge outlines
      drawInkStroke(bctx, mainRidge.slice(1, -1), {
        mode: 'shanshui',
        color: INK_PALETTE.jiao,
        width: 3.8,
        alpha: 0.74,
        seed: 'main_outline',
      });
      drawInkStroke(bctx, rightRidge.slice(1, -2), {
        mode: 'shanshui',
        color: INK_PALETTE.nong,
        width: 3.4,
        alpha: 0.68,
        seed: 'right_outline',
      });

      // Fine organic highland bush/shrub crown (峰顶密林苔点 — layered tiny stipple clusters!)
      const rng = createRng('song_crown_v2');
      for (let i = 0; i < 420; i++) {
        const u = rng.float();
        const segIdx = Math.min(mainRidge.length - 3, Math.floor(u * (mainRidge.length - 3)) + 1);
        const p0 = mainRidge[segIdx];
        const p1 = mainRidge[segIdx + 1];
        const f = rng.float();
        const bx = p0[0] + (p1[0] - p0[0]) * f + rng.range(-16, 16);
        const by = p0[1] + (p1[1] - p0[1]) * f + rng.range(-6, 32);
        bctx.fillStyle = rng.chance(0.58) ? INK_PALETTE.jiao : INK_PALETTE.nong;
        bctx.globalAlpha = rng.range(0.32, 0.78);
        bctx.beginPath();
        bctx.ellipse(bx, by, rng.range(2.2, 6.2), rng.range(2.8, 7.2), rng.range(-0.6, 0.6), 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.globalAlpha = 1;

      // Luminous misty gorge band (云岚留白) floating between giant cliff and mid-ground hills!
      const mistGrad = bctx.createLinearGradient(0, 495, 0, 690);
      mistGrad.addColorStop(0, 'rgba(232, 222, 198, 0)');
      mistGrad.addColorStop(0.45, 'rgba(235, 226, 203, 0.86)');
      mistGrad.addColorStop(0.78, 'rgba(232, 222, 198, 0.60)');
      mistGrad.addColorStop(1, 'rgba(223, 211, 182, 0)');
      bctx.fillStyle = mistGrad;
      bctx.fillRect(0, 495, w, 195);

      for (let c = 0; c < 9; c++) {
        drawInkWash(bctx, 60 + c * 115, 588 + Math.sin(c * 1.4) * 22, 120, 38, {
          color: '#efe6cf',
          alpha: 0.44,
          seed: `mist_${c}`,
          edgeRing: false,
        });
      }

      // Sculpted organic mid-ground wooded hills with irregular rocky ridges (no straight triangles!)
      const midHillLeft = [
        [0, 790],
        [0, 636],
        [46, 622],
        [98, 632],
        [148, 612],
        [198, 628],
        [248, 646],
        [296, 678],
        [342, 704],
        [384, 742],
        [426, 782],
        [426, 790],
      ];
      const midHillRight = [
        [566, 790],
        [572, 768],
        [604, 728],
        [648, 698],
        [692, 666],
        [744, 650],
        [796, 626],
        [854, 614],
        [914, 626],
        [966, 638],
        [1000, 650],
        [1000, 790],
      ];
      for (const poly of [midHillLeft, midHillRight]) {
        const hg = bctx.createLinearGradient(0, 612, 0, 790);
        hg.addColorStop(0, 'rgba(68, 63, 52, 0.42)');
        hg.addColorStop(0.75, 'rgba(92, 86, 72, 0.24)');
        hg.addColorStop(1, 'rgba(132, 122, 100, 0.12)');
        bctx.fillStyle = hg;
        bctx.beginPath();
        bctx.moveTo(poly[0][0], poly[0][1]);
        for (let i = 1; i < poly.length; i++) bctx.lineTo(poly[i][0], poly[i][1]);
        bctx.closePath();
        bctx.fill();
        drawRaindropCun(bctx, poly.slice(1, -1), 782, poly[1][0] + 802, 420, '#2a2823', '#5c574c');
        drawInkStroke(bctx, poly.slice(1, -1), {
          mode: 'shanshui',
          color: INK_PALETTE.zhong,
          width: 2.2,
          alpha: 0.56,
          seed: `mid_outline_${poly[1][0]}`,
        });
      }

      // Tiny remote mountain monastery tucked in the right misty grove
      drawMountainTemple(bctx, 682, 656);

      // Organic meandering mountain stream emerging softly out of valley mist (no hard trapezoid top!)
      bctx.save();
      const streamGrad = bctx.createLinearGradient(490, 625, 460, 1000);
      streamGrad.addColorStop(0, 'rgba(235, 226, 203, 0)');
      streamGrad.addColorStop(0.22, 'rgba(241, 234, 214, 0.55)');
      streamGrad.addColorStop(0.55, 'rgba(226, 219, 198, 0.72)');
      streamGrad.addColorStop(1, 'rgba(182, 174, 152, 0.45)');
      bctx.fillStyle = streamGrad;
      bctx.beginPath();
      bctx.moveTo(474, 625);
      bctx.bezierCurveTo(486, 680, 444, 730, 434, 790);
      bctx.bezierCurveTo(422, 860, 386, 922, 342, 1000);
      bctx.lineTo(578, 1000);
      bctx.bezierCurveTo(560, 910, 558, 845, 540, 790);
      bctx.bezierCurveTo(528, 735, 540, 682, 514, 625);
      bctx.closePath();
      bctx.fill();

      // Soft mossy bank washes along the stream edges
      for (let i = 0; i < 7; i++) {
        const wy = 824 + i * 24;
        drawInkWash(bctx, 412 - i * 8, wy, 26, 12, { color: INK_PALETTE.dan, alpha: 0.16, seed: `bankL_${i}`, edgeRing: false });
        drawInkWash(bctx, 552 + i * 4, wy, 26, 12, { color: INK_PALETTE.dan, alpha: 0.16, seed: `bankR_${i}`, edgeRing: false });
      }

      // Delicate calligraphic water ripple & boulder foam lines
      for (let i = 0; i < 14; i++) {
        const wy = 710 + i * 20;
        const wx = 485 - Math.max(0, wy - 780) * 0.18 + Math.sin(i * 1.4) * 18;
        drawInkStroke(
          bctx,
          [
            [wx - 20, wy],
            [wx, wy - 2.5],
            [wx + 22, wy + 1],
          ],
          { mode: 'baimiao', color: INK_PALETTE.dan, width: 1.15, alpha: 0.34, seed: `wave_${i}` }
        );
      }
      bctx.restore();

      // Continuous winding dirt mountain road aligned cleanly to ROAD_Y = 790 at both edges!
      bctx.save();
      const pathTop = [];
      const pathBot = [];
      for (let x = 0; x <= 1000; x += 20) {
        const ry = songRoadYAt(x);
        pathTop.push([x, ry - 7]);
        pathBot.push([x, ry + 13]);
      }
      bctx.fillStyle = 'rgba(220, 206, 174, 0.90)';
      bctx.beginPath();
      bctx.moveTo(pathTop[0][0], pathTop[0][1]);
      for (const [px, py] of pathTop) bctx.lineTo(px, py);
      for (let i = pathBot.length - 1; i >= 0; i--) bctx.lineTo(pathBot[i][0], pathBot[i][1]);
      bctx.closePath();
      bctx.fill();

      // Soft ink-wash earthen embankment beneath road (organic earthy wash, no harsh brown bar!)
      for (let x = 20; x < 980; x += 38) {
        if (x > 410 && x < 590) continue;
        drawInkWash(bctx, x, songRoadYAt(x) + 19, 32, 10, {
          color: '#6b5a42',
          alpha: 0.22,
          seed: `embank_${x}`,
          edgeRing: false,
        });
      }

      drawInkStroke(bctx, pathTop, { mode: 'shanshui', color: INK_PALETTE.zhong, width: 1.5, alpha: 0.48, seed: 'road_top' });
      drawInkStroke(bctx, pathBot, { mode: 'shanshui', color: INK_PALETTE.nong, width: 1.8, alpha: 0.54, seed: 'road_bot' });
      bctx.restore();

      // Delicate Song wooden plank footbridge over the rocky valley stream (x = 418..582)
      bctx.save();
      const deckPts = [];
      for (let x = 418; x <= 582; x += 12) {
        deckPts.push([x, songRoadYAt(x) + 2]);
      }
      for (const px of [446, 500, 554]) {
        const py = songRoadYAt(px) + 4;
        drawInkStroke(
          bctx,
          [
            [px, py],
            [px - 2, py + 44],
          ],
          { mode: 'jiehua', color: INK_PALETTE.nong, width: 3.2, alpha: 0.86, seed: `pier_${px}` }
        );
      }
      drawInkStroke(bctx, deckPts, { mode: 'jiehua', color: '#4d3a24', width: 5.0, alpha: 0.9, seed: 'bridge_deck' });
      const railPts = deckPts.map(([x, y]) => [x, y - 14]);
      drawInkStroke(bctx, railPts, { mode: 'jiehua', color: INK_PALETTE.zhong, width: 1.5, alpha: 0.68, seed: 'bridge_rail' });
      for (let x = 426; x <= 574; x += 24) {
        const py = songRoadYAt(x);
        bctx.strokeStyle = INK_PALETTE.zhong;
        bctx.lineWidth = 1.3;
        bctx.beginPath();
        bctx.moveTo(x, py + 1);
        bctx.lineTo(x, py - 14);
        bctx.stroke();
      }
      bctx.restore();

      // Sculpted craggy Song foreground granite boulders (斧劈皴 facets + moss dots!)
      const drawForegroundBoulder = (pts, seed) => {
        bctx.save();
        const bgGrad = bctx.createLinearGradient(0, 805, 0, 1000);
        bgGrad.addColorStop(0, 'rgba(82, 77, 66, 0.72)');
        bgGrad.addColorStop(0.42, 'rgba(42, 39, 34, 0.86)');
        bgGrad.addColorStop(1, 'rgba(20, 19, 17, 0.94)');
        bctx.fillStyle = bgGrad;
        bctx.beginPath();
        bctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) bctx.lineTo(pts[i][0], pts[i][1]);
        bctx.closePath();
        bctx.fill();

        // Clip internal axe-cut rock facets (斧劈皴) inside the boulder
        bctx.save();
        bctx.clip();
        const r = createRng(seed);
        for (let f = 0; f < 45; f++) {
          const fx = r.range(pts[0][0], pts[pts.length - 1][0] + 220);
          const fy = r.range(815, 995);
          bctx.strokeStyle = r.chance(0.55) ? 'rgba(14, 13, 11, 0.45)' : 'rgba(220, 208, 182, 0.16)';
          bctx.lineWidth = r.range(1.4, 3.8);
          bctx.beginPath();
          bctx.moveTo(fx, fy);
          bctx.lineTo(fx + r.range(-26, 26), fy + r.range(12, 34));
          bctx.stroke();
        }
        bctx.restore();

        drawInkStroke(bctx, pts, { mode: 'xieyi', color: INK_PALETTE.jiao, width: 3.8, alpha: 0.86, seed });
        // Scattered dark ink moss dots (苔点) along upper rock ridge
        const rm = createRng(`${seed}_moss`);
        for (let m = 1; m < pts.length - 2; m++) {
          for (let k = 0; k < 5; k++) {
            const u = rm.float();
            const mx = pts[m][0] + (pts[m + 1][0] - pts[m][0]) * u + rm.range(-6, 6);
            const my = pts[m][1] + (pts[m + 1][1] - pts[m][1]) * u + rm.range(-4, 8);
            bctx.fillStyle = INK_PALETTE.jiao;
            bctx.globalAlpha = rm.range(0.55, 0.85);
            bctx.beginPath();
            bctx.ellipse(mx, my, rm.range(2.2, 4.8), rm.range(1.5, 3.2), rm.range(-0.5, 0.5), 0, Math.PI * 2);
            bctx.fill();
          }
        }
        bctx.restore();
      };

      drawForegroundBoulder(
        [
          [0, 1000],
          [0, 836],
          [42, 822],
          [88, 828],
          [126, 816],
          [168, 842],
          [214, 858],
          [252, 896],
          [290, 938],
          [328, 1000],
        ],
        'boulder_left_v2'
      );
      drawForegroundBoulder(
        [
          [668, 1000],
          [702, 944],
          [734, 892],
          [782, 868],
          [826, 838],
          [878, 826],
          [928, 818],
          [972, 830],
          [1000, 832],
          [1000, 1000],
        ],
        'boulder_right_v2'
      );

      // Gnarled foreground Song pine trees framing left and right valley flanks
      drawSongPine(bctx, 138, 834, 1.05, 1, 701);
      drawSongPine(bctx, 886, 830, 1.12, -1, 702);

      // Authentic Song vertical inscription + cinnabar seal stamp in upper-right quiet silk sky
      bctx.save();
      bctx.fillStyle = INK_PALETTE.nong;
      bctx.globalAlpha = 0.82;
      bctx.font = '600 28px "Songti SC", "STSong", serif';
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      const colText = ['溪', '山', '骑', '行', '图'];
      colText.forEach((ch, idx) => {
        bctx.fillText(ch, 932, 86 + idx * 34);
      });
      bctx.restore();

      drawSealStamp(bctx, 932, 272, '鹈鹕测试', { size: 40, style: 'baiwen', seed: 'song_seal_1' });
    });

    ctx.drawImage(bg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Live shimmering vertical thread waterfall (飞瀑) plunging down right cliff chasm!
    ctx.save();
    const fallX = 738;
    const fallTop = 248;
    const fallBot = 572;
    const fallGrad = ctx.createLinearGradient(0, fallTop, 0, fallBot);
    fallGrad.addColorStop(0, 'rgba(246, 240, 224, 0.78)');
    fallGrad.addColorStop(0.82, 'rgba(244, 238, 222, 0.65)');
    fallGrad.addColorStop(1, 'rgba(244, 238, 222, 0)');
    ctx.fillStyle = fallGrad;
    ctx.fillRect(fallX - 3.5, fallTop, 7, fallBot - fallTop);

    // Gently falling silk-white water shimmer threads
    ctx.strokeStyle = 'rgba(255, 252, 244, 0.72)';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 5; k++) {
      const yOff = ((globalT * 64 + k * 66) % (fallBot - fallTop));
      const sy = fallTop + yOff;
      const sx = fallX + Math.sin(k * 2.3) * 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx, Math.min(fallBot, sy + 28));
      ctx.stroke();
    }
    // Soft mist puff where waterfall hits valley clouds
    const puff = 1 + Math.sin(globalT * 2.2) * 0.08;
    drawInkWash(ctx, fallX, fallBot - 6, 36 * puff, 18 * puff, {
      color: '#f2ead6',
      alpha: 0.52,
      seed: 'fall_mist',
      edgeRing: false,
    });
    ctx.restore();

    // 3. Tiny Song scholar standing by the wooden footbridge, turning head in quiet wonder
    drawTinyScholar(ctx, 616, songRoadYAt(616) + 2, pelicanLocalX);

    // 4. Minuscule Song gongbi ink Pelican + Bicycle pedaling beneath the stupendous cliff!
    const roadY = songRoadYAt(clamp(pelicanLocalX, 0, PANEL_SIZE));
    const slope = (songRoadYAt(clamp(pelicanLocalX + 12, 0, PANEL_SIZE)) - songRoadYAt(clamp(pelicanLocalX - 12, 0, PANEL_SIZE))) / 24;
    const pose = computePelicanPose(globalT, {
      scale: 0.29,
      tilt: Math.atan(slope) * 0.85,
    });
    drawSongInkPelican(ctx, pose, pelicanLocalX, roadY);

    // 5. Era-styled silk-mounted title card (fade out subtly during deep zoom so it doesn't clutter)
    const titleFade = 1 - smoothstep(1.35, 2.0, localT) * (1 - smoothstep(4.45, 5.1, localT));
    if (titleFade > 0.02) {
      ctx.save();
      ctx.globalAlpha = titleFade;
      drawEraTitleCard(ctx, META, localT, {
        bg: 'rgba(241, 232, 210, 0.88)',
        border: 'rgba(54, 48, 38, 0.44)',
        accent: INK_PALETTE.cinnabar,
        titleColor: INK_PALETTE.jiao,
        subColor: '#4c463b',
        cnFont: '700 31px "Songti SC", "STSong", serif',
        enFont: 'italic 500 17px "Georgia", serif',
        eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
        x: 38,
        y: 36,
      });
      ctx.restore();
    }
  },
};
