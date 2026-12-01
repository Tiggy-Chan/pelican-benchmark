/**
 * Scene 17: 早期聊天窗口 · Early Chat Messenger (2000s)
 * Time span: 101.0 – 107.0 s (3 bars @ 120 BPM)
 *
 * 100% fictional 2000s retro OS desktop & instant messenger ("飞鸽传书 2003 · PigeonTalk v2.4")
 * with crisp 3D-beveled chrome, live rhythmic "对方正在输入…" status bar, embedded 8fps
 * 4x4 Bayer-ordered-dithered 64-color animated GIF of the pelican cycling across a
 * millennium blue-sky green-hills meadow, and strong-beat Window Nudge ("窗口抖动")
 * damped spring shakes at localT = 2.0s & 3.0s while the GIF pelican pedals on unfazed.
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  easeOutCubic,
  getPelicanWorldX,
  lerp,
  quantizeTime,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, createCanvas, createRng } from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[16];

// Authentic 2000s retro desktop & beveled messenger palette
const PAL = {
  desktopTeal: '#3b6d8f',
  desktopTealTop: '#326080',
  desktopTealBot: '#29516d',
  winGray: '#d4d0c8',
  winGrayLight: '#eae7e0',
  bevelHi: '#ffffff',
  bevelMidHi: '#e6e3dc',
  bevelShadow: '#7e7a72',
  bevelDark: '#3c3a35',
  titleBlue0: '#13448c',
  titleBlue1: '#1e56a0',
  titleBlue2: '#4380ce',
  titleBlue3: '#74abe6',
  statusBg: '#f6f2df',
  nudgeOrange: '#d9531e',
  nudgeBg: '#ffefe0',
  nudgeFlashBg: '#ffd4a8',
  textDark: '#161616',
  textMuted: '#57544d',
  linkBlue: '#0038b8',
  senderBlue: '#16478a',
  senderTeal: '#0d6847',
  onlineGreen: '#3be066',
  taskbarFlash: '#e47a28',
};

// Standard gallery pelican scale so frame-crossing matches Scenes 16 & 18 pixel-for-pixel!
const PELICAN_SCALE = 1.24;

// Main chat window resting geometry (ample outer margin for desktop icons & ±20px nudge shake!)
const WIN = {
  x: 124,
  y: 152,
  w: 752,
  h: 764,
};

// Embedded GIF geometry inside the chat window (exact 3x integer blit -> razor-sharp Bayer dots!)
const GIF_SCALE = 3;
const GIF_W = 230; // 230 * 3 = 690 logical px
const GIF_H = 136; // 136 * 3 = 408 logical px
const GIF_RECT = {
  x: 148, // WIN.x + 24 (matches 24px gallery frame thickness!)
  y: 404, // Bottom at 812; ROAD_Y = 790 sits cleanly at GIF pixel y = 128.67 (22px meadow below tires)
  w: GIF_W * GIF_SCALE,
  h: GIF_H * GIF_SCALE,
};

// 4x4 Bayer ordered dithering threshold matrix
const BAYER_4X4 = [
   0,  8,  2, 10,
  12,  4, 14,  6,
   3, 11,  1,  9,
  15,  7, 13,  5,
];

// Reusable deterministic scratch canvases (always cleared before use -> 100% pure render)
let gifScratchCanvas = null;
let gifScratchCtx = null;
let edgeScratchCanvas = null;
let edgeScratchCtx = null;

function ensureGifScratch() {
  if (!gifScratchCanvas) {
    gifScratchCanvas = createCanvas(GIF_W, GIF_H);
    gifScratchCtx = gifScratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  return { canvas: gifScratchCanvas, ctx: gifScratchCtx };
}

function ensureEdgeScratch() {
  if (!edgeScratchCanvas) {
    edgeScratchCanvas = createCanvas(114, 114);
    edgeScratchCtx = edgeScratchCanvas.getContext('2d', { willReadFrequently: true });
  }
  return { canvas: edgeScratchCanvas, ctx: edgeScratchCtx };
}

/**
 * Apply deterministic 4x4 Bayer ordered dithering + 64-color (4x4x4 RGB) palette quantization
 * directly to an ImageData buffer for unmistakable early-2000s dial-up GIF texture.
 */
function applyBayerDither(imgData, { levels = 4, spread = 76, preserveAlpha = false } = {}) {
  const { width, height, data } = imgData;
  const step = 255 / (levels - 1);
  const invStep = (levels - 1) / 255;

  for (let y = 0; y < height; y++) {
    const rowOff = (y & 3) << 2;
    let idx = y * width * 4;
    for (let x = 0; x < width; x++) {
      const a = data[idx + 3];
      if (!preserveAlpha || a >= 110) {
        const b = (BAYER_4X4[rowOff | (x & 3)] + 0.5) * 0.0625 - 0.5;
        const delta = b * spread;

        let r = data[idx] + delta;
        let g = data[idx + 1] + delta;
        let bl = data[idx + 2] + delta;

        r = r < 0 ? 0 : r > 255 ? 255 : r;
        g = g < 0 ? 0 : g > 255 ? 255 : g;
        bl = bl < 0 ? 0 : bl > 255 ? 255 : bl;

        data[idx] = Math.round(r * invStep) * step;
        data[idx + 1] = Math.round(g * invStep) * step;
        data[idx + 2] = Math.round(bl * invStep) * step;
        if (preserveAlpha) data[idx + 3] = 255;
      } else {
        data[idx + 3] = 0;
      }
      idx += 4;
    }
  }
}

/**
 * Classic crisp 2000s 3D beveled rectangle (raised or sunken).
 */
function drawBevelRect(ctx, x, y, w, h, { fill = PAL.winGray, sunken = false, thick = 2 } = {}) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  ctx.save();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
  }

  const outerTL = sunken ? PAL.bevelShadow : PAL.bevelMidHi;
  const innerTL = sunken ? PAL.bevelDark : PAL.bevelHi;
  const innerBR = sunken ? PAL.bevelMidHi : PAL.bevelShadow;
  const outerBR = sunken ? PAL.bevelHi : PAL.bevelDark;

  // Outer 1px bevel
  ctx.fillStyle = outerTL;
  ctx.fillRect(rx, ry, rw - 1, 1);
  ctx.fillRect(rx, ry, 1, rh - 1);

  ctx.fillStyle = outerBR;
  ctx.fillRect(rx, ry + rh - 1, rw, 1);
  ctx.fillRect(rx + rw - 1, ry, 1, rh);

  if (thick >= 2 && rw > 4 && rh > 4) {
    // Inner 1px bevel
    ctx.fillStyle = innerTL;
    ctx.fillRect(rx + 1, ry + 1, rw - 3, 1);
    ctx.fillRect(rx + 1, ry + 1, 1, rh - 3);

    ctx.fillStyle = innerBR;
    ctx.fillRect(rx + 1, ry + rh - 2, rw - 2, 1);
    ctx.fillRect(rx + rw - 2, ry + 1, 1, rh - 2);
  }
  ctx.restore();
}

/**
 * Original 100% fictional PigeonTalk geometric paper-plane icon (zero real logos!).
 */
function drawPaperPlaneIcon(ctx, x, y, size, { accent = '#58b4ff' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 20;
  ctx.scale(s, s);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#12315c';
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(1, 9);
  ctx.lineTo(19, 2);
  ctx.lineTo(14, 18);
  ctx.lineTo(8.5, 12.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(19, 2);
  ctx.lineTo(8.5, 12.5);
  ctx.lineTo(10.5, 17);
  ctx.lineTo(12.2, 13.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f5b838';
  ctx.beginPath();
  ctx.moveTo(15.5, 3.3);
  ctx.lineTo(19, 2);
  ctx.lineTo(17.2, 6);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Original geometric 2000s "[开始]" prism emblem (zero Windows flag!).
 */
function drawStartPrismIcon(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  const facets = [
    { pts: [[0, -r], [r * 0.85, -r * 0.15], [0, 0]], col: '#55c2e8' },
    { pts: [[0, -r], [0, 0], [-r * 0.85, -r * 0.15]], col: '#f2b838' },
    { pts: [[0, r], [r * 0.85, r * 0.15], [0, 0]], col: '#2d6ac2' },
    { pts: [[0, r], [0, 0], [-r * 0.85, r * 0.15]], col: '#3fa86a' },
  ];
  for (const f of facets) {
    ctx.fillStyle = f.col;
    ctx.beginPath();
    ctx.moveTo(f.pts[0][0], f.pts[0][1]);
    ctx.lineTo(f.pts[1][0], f.pts[1][1]);
    ctx.lineTo(f.pts[2][0], f.pts[2][1]);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#1d2d3e';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.85, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw an original 2000s geometric desktop shortcut icon + crisp drop-shadow label.
 */
function drawDesktopIcon(ctx, cx, topY, type, label) {
  ctx.save();
  ctx.translate(cx, topY);

  if (type === 'folder') {
    ctx.fillStyle = '#c89b32';
    ctx.fillRect(-16, -2, 14, 5);
    ctx.fillStyle = '#f2cc5c';
    ctx.fillRect(-18, 3, 36, 25);
    ctx.fillStyle = '#ffe594';
    ctx.fillRect(-17, 4, 34, 3);
    ctx.strokeStyle = '#5c4212';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-18, 3, 36, 25);
  } else if (type === 'pigeon') {
    drawBevelRect(ctx, -18, 0, 36, 30, { fill: '#2a6bb8', sunken: false, thick: 2 });
    drawPaperPlaneIcon(ctx, -11, 4, 22, { accent: '#80ccff' });
  } else if (type === 'pc') {
    drawBevelRect(ctx, -17, 0, 34, 24, { fill: '#dad6cd', thick: 2 });
    ctx.fillStyle = '#1b5d80';
    ctx.fillRect(-12, 4, 24, 14);
    ctx.fillStyle = '#6ec8ec';
    ctx.fillRect(-10, 6, 9, 4);
    drawBevelRect(ctx, -11, 24, 22, 6, { fill: '#c8c4bb', thick: 1 });
  } else if (type === 'gif') {
    ctx.fillStyle = '#faf8f2';
    ctx.fillRect(-14, 0, 28, 30);
    ctx.strokeStyle = '#333b42';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-14, 0, 28, 30);
    ctx.fillStyle = '#5aa7e6';
    ctx.fillRect(-10, 4, 20, 10);
    ctx.fillStyle = '#5ab84a';
    ctx.fillRect(-10, 14, 20, 7);
    ctx.fillStyle = '#f2a42b';
    ctx.fillRect(-4, 9, 8, 6);
    ctx.fillStyle = '#1c3e6e';
    ctx.font = '700 8px "Menlo", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('GIF', 0, 21);
  } else if (type === 'net') {
    ctx.strokeStyle = '#d4e9f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, 22);
    ctx.lineTo(11, 22);
    ctx.stroke();
    drawBevelRect(ctx, -18, 2, 16, 14, { fill: '#d6d2c8', thick: 1 });
    ctx.fillStyle = '#2d8ac4';
    ctx.fillRect(-15, 5, 10, 8);
    drawBevelRect(ctx, 2, 8, 16, 14, { fill: '#d6d2c8', thick: 1 });
    ctx.fillStyle = '#38a678';
    ctx.fillRect(5, 11, 10, 8);
  } else if (type === 'bin') {
    ctx.fillStyle = '#d4dde4';
    ctx.strokeStyle = '#2c3d4d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(13, 6);
    ctx.lineTo(10, 29);
    ctx.lineTo(-10, 29);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#a8b7c4';
    ctx.fillRect(-15, 2, 30, 4);
    ctx.strokeRect(-15, 2, 30, 4);
    ctx.beginPath();
    ctx.moveTo(-5, 10);
    ctx.lineTo(-4, 25);
    ctx.moveTo(0, 10);
    ctx.lineTo(0, 25);
    ctx.moveTo(5, 10);
    ctx.lineTo(4, 25);
    ctx.stroke();
  }

  ctx.font = '600 11.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = 'rgba(12, 28, 42, 0.85)';
  ctx.fillText(label, 1, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 0, 35);

  ctx.restore();
}

/**
 * Compute damped spring Window Nudge shake triggered right on Bar-2 strong beats
 * (localT = 2.0s and localT = 3.0s).
 */
function computeNudgeShake(localT) {
  let dx = 0;
  let dy = 0;
  let intensity = 0;
  const dur = 0.44;
  const triggers = [
    { t0: 2.0, dir: 1 },
    { t0: 3.0, dir: -1 },
  ];

  for (const tr of triggers) {
    const dt = localT - tr.t0;
    if (dt >= 0 && dt < dur) {
      const env = Math.exp(-dt * 5.6) * (1 - smoothstep(dur - 0.09, dur, dt));
      dx += tr.dir * Math.cos(dt * 46) * 20 * env;
      dy += tr.dir * Math.sin(dt * 64 + 0.85) * 12 * env;
      if (env > intensity) intensity = env;
    }
  }
  return { dx, dy, intensity };
}

/**
 * Era-native 2000s Retro GIF Pelican + Bicycle renderer.
 * Consumes exact skeleton joints from `computePelicanPose` with punchy pixel-crisp
 * outlines and bright millennium color shading tailored for 4x4 Bayer dithering!
 */
function drawRetroGifPelican(ctx, pose, x, y) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ground contact shadow ellipse
  ctx.fillStyle = 'rgba(20, 42, 56, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 88, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#121822';

  const drawWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // 8 high-contrast spokes (crisp at 230x136 GIF resolution)
    ctx.strokeStyle = '#5a6a7a';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const a = wheelAngle + (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.stroke();
    }

    // Metallic rim
    ctx.strokeStyle = '#e8f0f8';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.stroke();

    // Chunky dark tire
    ctx.strokeStyle = '#181c24';
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Hubcap
    ctx.fillStyle = '#c8d4e0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const drawLeg = (leg, isFar) => {
    ctx.save();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8.0;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    ctx.strokeStyle = isFar ? '#cc6618' : '#ff8c24';
    ctx.lineWidth = 4.6;
    ctx.stroke();

    // Webbed foot
    ctx.fillStyle = isFar ? '#cc6618' : '#ff8c24';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 6, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 14, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 8, leg.end.y + 6);
    ctx.lineTo(leg.end.x - 7, leg.end.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far leg & crank
  drawLeg(pelican.legFar, true);
  ctx.strokeStyle = '#404854';
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.stroke();

  // 2. Far wing behind body
  ctx.strokeStyle = outline;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(pelican.wingFar.mid.x, pelican.wingFar.mid.y + 7, pelican.wingFar.end.x, pelican.wingFar.end.y);
  ctx.stroke();
  ctx.strokeStyle = '#cad8e8';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // 3. Wheels
  drawWheel(bike.rearWheel);
  drawWheel(bike.frontWheel);

  // 4. Chainring & chain
  ctx.strokeStyle = '#2d3540';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();

  // 5. Vivid millennium candy-red diamond bicycle frame + glossy highlight
  const strokeFramePath = () => {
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
  strokeFramePath();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 8.4;
  ctx.stroke();
  ctx.strokeStyle = '#e62a2a';
  ctx.lineWidth = 4.8;
  ctx.stroke();

  // Glossy retro specular stripe along top tube
  ctx.strokeStyle = '#ff8c8c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x + 3, bike.seatCluster.y - 1.5);
  ctx.lineTo(bike.headTop.x - 3, bike.headTop.y - 1.5);
  ctx.stroke();

  // Seatpost & handlebars
  ctx.strokeStyle = outline;
  ctx.lineWidth = 6.2;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();
  ctx.strokeStyle = '#cfd8e4';
  ctx.lineWidth = 3.0;
  ctx.stroke();

  // Saddle & brass bell
  ctx.fillStyle = '#5a3218';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15.5, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffcf38';
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 5.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. Pelican tail & plump torso (sunlit cream -> sky-blue shade for lush Bayer dither!)
  const bodyGrad = ctx.createLinearGradient(0, pelican.chest.y - 26, 0, pelican.hip.y + 16);
  bodyGrad.addColorStop(0, '#ffffff');
  bodyGrad.addColorStop(0.55, '#f4f0e4');
  bodyGrad.addColorStop(1, '#a9c4e0');

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.6;

  // Tail feathers
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x - 2, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 5, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 1, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torso
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 10, pelican.chest.y - 26,
    pelican.chest.x + 12, pelican.chest.y - 22,
    pelican.chest.x + 17, pelican.chest.y + 2
  );
  ctx.bezierCurveTo(
    pelican.chest.x + 12, pelican.hip.y + 13,
    pelican.hip.x - 14, pelican.hip.y + 11,
    pelican.tailBase.x + 2, pelican.tailBase.y
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7. S-Curved Neck
  const neckGrad = ctx.createLinearGradient(pelican.neckBase.x - 14, 0, pelican.head.x + 12, 0);
  neckGrad.addColorStop(0, '#d8e4f0');
  neckGrad.addColorStop(0.6, '#ffffff');
  neckGrad.addColorStop(1, '#fff8e8');
  ctx.fillStyle = neckGrad;
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 5);
  ctx.bezierCurveTo(
    pelican.neckMid.x - 14, pelican.neckMid.y + 6,
    pelican.head.x - 14, pelican.head.y + 12,
    pelican.head.x - 9, pelican.head.y + 2
  );
  ctx.lineTo(pelican.head.x + 9, pelican.head.y + 3);
  ctx.bezierCurveTo(
    pelican.head.x + 3, pelican.head.y + 18,
    pelican.neckMid.x + 6, pelican.neckMid.y + 8,
    pelican.neckBase.x + 9, pelican.neckBase.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 8. Signature Gular Pouch (rich golden-amber gradient -> crisp Bayer halftone!)
  const pouchGrad = ctx.createLinearGradient(0, pelican.beakLowBase.y - 6, 0, pelican.pouchCtrl1.y + 6);
  pouchGrad.addColorStop(0, '#ffda48');
  pouchGrad.addColorStop(0.55, '#f5a024');
  pouchGrad.addColorStop(1, '#d86614');
  ctx.fillStyle = pouchGrad;
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x, pelican.pouchCtrl1.y,
    pelican.pouchCtrl2.x, pelican.pouchCtrl2.y,
    pelican.beakLowTip.x, pelican.beakLowTip.y
  );
  ctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper hooked bill
  const beakGrad = ctx.createLinearGradient(0, pelican.beakTopBase.y, 0, pelican.beakTip.y + 8);
  beakGrad.addColorStop(0, '#ffbb38');
  beakGrad.addColorStop(1, '#e67e1c');
  ctx.fillStyle = beakGrad;
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.quadraticCurveTo(
    (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
    pelican.beakTopBase.y - 2,
    pelican.beakTip.x,
    pelican.beakTip.y
  );
  ctx.lineTo(pelican.beakHook.x + 1, pelican.beakHook.y + 1);
  ctx.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
  ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 9. Head crown, crest wisps & unfazed deadpan retro eye
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 15.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crest
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 4, pelican.crest[1].x, pelican.crest[1].y);
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 4);
  ctx.lineTo(pelican.crest[2].x, pelican.crest[2].y);
  ctx.stroke();

  // Crisp readable eye
  const ex = pelican.eye.x;
  const ey = pelican.eye.y;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0c1018';
  ctx.beginPath();
  ctx.arc(ex + 1.3, ey - 0.3, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ex + 2.2, ey - 1.5, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // 10. Near wing reaching handlebar
  const wingGrad = ctx.createLinearGradient(0, pelican.wingNear.root.y - 12, 0, pelican.wingNear.mid.y + 18);
  wingGrad.addColorStop(0, '#f4f2ea');
  wingGrad.addColorStop(1, '#9ebad6');
  ctx.fillStyle = wingGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 17, pelican.wingNear.root.y + 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 14, pelican.wingNear.mid.y + 16,
    pelican.wingNear.end.x + 2, pelican.wingNear.end.y + 3
  );
  ctx.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.root.x + 6, pelican.wingNear.root.y - 10,
    pelican.wingNear.root.x - 17, pelican.wingNear.root.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark wingtip accents
  ctx.strokeStyle = '#334455';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 7);
  ctx.lineTo(pelican.wingNear.mid.x - 5, pelican.wingNear.mid.y + 9);
  ctx.moveTo(pelican.wingNear.root.x - 4, pelican.wingNear.root.y + 3);
  ctx.lineTo(pelican.wingNear.mid.x + 2, pelican.wingNear.mid.y + 5);
  ctx.stroke();

  // 11. Near leg & near crank on top
  drawLeg(pelican.legNear, false);
  ctx.strokeStyle = '#333b46';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  ctx.fillStyle = '#181c22';
  ctx.fillRect(bike.pedalNear.x - 7, bike.pedalNear.y - 2.5, 14, 5);

  ctx.restore();
}

/**
 * Render the embedded 2000s millennium blue-sky & green-hills animated GIF at 8fps,
 * apply REAL deterministic 4x4 Bayer ordered dithering + 64-color quantization to its ImageData,
 * and return the crisp offscreen GIF canvas ready for nearest-neighbor blitting!
 */
function renderBayerDitheredGif(animT, pelicanGifLogicalX) {
  const { canvas, ctx: gctx } = ensureGifScratch();
  const w = GIF_W;
  const h = GIF_H;
  const roadGifY = (ROAD_Y - GIF_RECT.y) / GIF_SCALE; // ~128.67 px

  gctx.save();
  gctx.setTransform(1, 0, 0, 1, 0, 0);

  // 1. Millennium vivid azure-to-ice-blue sky gradient (Bayer-dithers into iconic dot bands!)
  const sky = gctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#2a78d4');
  sky.addColorStop(0.45, '#68b2f2');
  sky.addColorStop(1, '#cdeaff');
  gctx.fillStyle = sky;
  gctx.fillRect(0, 0, w, h);

  // 2. Warm 2000s radial sun glow in upper-right sky
  const sunX = 188;
  const sunY = 26;
  const sunGlow = gctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 34);
  sunGlow.addColorStop(0, '#ffffaa');
  sunGlow.addColorStop(0.35, '#ffdf66');
  sunGlow.addColorStop(1, 'rgba(130, 195, 250, 0)');
  gctx.fillStyle = sunGlow;
  gctx.beginPath();
  gctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  gctx.fill();

  // 3. Drifting puffy 2000s clouds (scrolling at 8fps!)
  const drawCloud = (cx, cy, s) => {
    gctx.save();
    gctx.translate(cx, cy);
    gctx.scale(s, s);
    gctx.fillStyle = '#aac8e8';
    gctx.beginPath();
    gctx.ellipse(0, 4, 22, 7, 0, 0, Math.PI * 2);
    gctx.fill();
    gctx.fillStyle = '#ffffff';
    gctx.beginPath();
    gctx.arc(-11, 1, 7.5, 0, Math.PI * 2);
    gctx.arc(-2, -3, 10, 0, Math.PI * 2);
    gctx.arc(9, -1, 8.5, 0, Math.PI * 2);
    gctx.arc(16, 2, 5.5, 0, Math.PI * 2);
    gctx.fill();
    gctx.restore();
  };

  const cloudScroll = animT * 8.5;
  const clouds = [
    { x: 42, y: 24, s: 1.05 },
    { x: 132, y: 18, s: 0.85 },
    { x: 210, y: 34, s: 0.72 },
    { x: 86, y: 42, s: 0.62 },
  ];
  for (const c of clouds) {
    const cx = (((c.x - cloudScroll) % (w + 64)) + (w + 64)) % (w + 64) - 32;
    drawCloud(cx, c.y, c.s);
  }

  // Tiny V-shaped distant birds flapping at 8fps
  const birdFlap = Math.floor(animT * 8) % 2 === 0 ? -2 : 1.5;
  gctx.strokeStyle = '#2e5888';
  gctx.lineWidth = 1.2;
  for (let b = 0; b < 2; b++) {
    const bx = (((74 + b * 24 - animT * 11) % (w + 30)) + (w + 30)) % (w + 30) - 15;
    const by = 32 + b * 7;
    gctx.beginPath();
    gctx.moveTo(bx - 4, by + birdFlap);
    gctx.lineTo(bx, by);
    gctx.lineTo(bx + 4, by + birdFlap);
    gctx.stroke();
  }

  // 4. Distant soft blue-teal mountain ridge (slow 8fps parallax)
  const farScroll = (animT * 6) % w;
  gctx.fillStyle = '#74aad4';
  gctx.beginPath();
  gctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) {
    const wx = x + farScroll;
    const ridgeY = 74 + Math.sin(wx * 0.028) * 11 + Math.cos(wx * 0.062) * 5;
    gctx.lineTo(x, ridgeY);
  }
  gctx.lineTo(w, h);
  gctx.closePath();
  gctx.fill();

  // 5. Rolling millennium green hills (midground)
  const midScroll = (animT * 14) % (w * 2);
  const hillGrad = gctx.createLinearGradient(0, 74, 0, 118);
  hillGrad.addColorStop(0, '#7ed64a');
  hillGrad.addColorStop(0.55, '#4da836');
  hillGrad.addColorStop(1, '#2f7c26');
  gctx.fillStyle = hillGrad;
  gctx.beginPath();
  gctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 4) {
    const wx = x + midScroll;
    const hy = 90 + Math.sin(wx * 0.032) * 10 + Math.sin(wx * 0.015 + 1.2) * 6;
    gctx.lineTo(x, hy);
  }
  gctx.lineTo(w, h);
  gctx.closePath();
  gctx.fill();

  // Tiny cheerful red-roofed cottage rolling past on the hill!
  const propScroll = animT * 14;
  const cottageX = (((186 - propScroll) % (w + 90)) + (w + 90)) % (w + 90) - 45;
  const cottageBaseY =
    90 + Math.sin((cottageX + midScroll) * 0.032) * 10 + Math.sin((cottageX + midScroll) * 0.015 + 1.2) * 6;
  gctx.fillStyle = '#f8efd6';
  gctx.fillRect(cottageX - 6, cottageBaseY - 9, 12, 9);
  gctx.fillStyle = '#d43a2a';
  gctx.beginPath();
  gctx.moveTo(cottageX - 8, cottageBaseY - 8);
  gctx.lineTo(cottageX, cottageBaseY - 15);
  gctx.lineTo(cottageX + 8, cottageBaseY - 8);
  gctx.closePath();
  gctx.fill();
  gctx.fillStyle = '#4888cc';
  gctx.fillRect(cottageX - 2, cottageBaseY - 6, 4, 4);

  // Tiny round green trees along hillside
  for (let i = 0; i < 4; i++) {
    const tx = (((36 + i * 74 - propScroll) % (w + 70)) + (w + 70)) % (w + 70) - 35;
    const ty = 92 + Math.sin((tx + midScroll) * 0.032) * 9 + Math.sin((tx + midScroll) * 0.015 + 1.2) * 5;
    gctx.fillStyle = '#6c4422';
    gctx.fillRect(tx - 1, ty - 7, 2.5, 7);
    gctx.fillStyle = '#2e7e28';
    gctx.beginPath();
    gctx.arc(tx, ty - 10, 5.5, 0, Math.PI * 2);
    gctx.fill();
    gctx.fillStyle = '#70cc46';
    gctx.beginPath();
    gctx.arc(tx - 1.5, ty - 11.5, 3, 0, Math.PI * 2);
    gctx.fill();
  }

  // 6. Sunlit foreground meadow + scrolling retro white picket fence + wildflowers
  const foreGrad = gctx.createLinearGradient(0, 108, 0, h);
  foreGrad.addColorStop(0, '#88dd4e');
  foreGrad.addColorStop(1, '#3d8f2c');
  gctx.fillStyle = foreGrad;
  gctx.fillRect(0, 108, w, h - 108);

  // Classic scrolling white wooden fence along far edge of bike path
  const fenceScroll = (animT * 30) % 14;
  gctx.fillStyle = '#d4e2d4';
  gctx.fillRect(0, 113, w, 1.5);
  gctx.fillRect(0, 117, w, 1.5);
  gctx.fillStyle = '#f5f8f2';
  for (let fx = -fenceScroll; fx < w + 14; fx += 14) {
    gctx.fillRect(fx, 110, 2.5, 10);
  }

  const rng = createRng('gif_flowers_2003');
  const flowerScroll = animT * 36;
  for (let i = 0; i < 16; i++) {
    const fx0 = rng.range(0, w + 40);
    const fy = rng.range(112, 121);
    const col = rng.pick(['#ffee44', '#ffffff', '#ff6677', '#ffaa33']);
    const fx = (((fx0 - flowerScroll) % (w + 40)) + (w + 40)) % (w + 40) - 20;
    gctx.fillStyle = col;
    gctx.fillRect(fx, fy, 2, 2);
  }

  // 7. Retro paved country bike path cleanly centered on roadGifY (maps to ROAD_Y = 790!)
  const roadTop = roadGifY - 7;
  const roadGrad = gctx.createLinearGradient(0, roadTop, 0, roadGifY + 5);
  roadGrad.addColorStop(0, '#c6cfd6');
  roadGrad.addColorStop(0.5, '#9eaab4');
  roadGrad.addColorStop(1, '#73828f');
  gctx.fillStyle = roadGrad;
  gctx.fillRect(0, roadTop, w, 12);

  gctx.fillStyle = '#eaf0f4';
  gctx.fillRect(0, roadTop, w, 1);
  gctx.fillStyle = '#4e5d68';
  gctx.fillRect(0, roadTop + 11, w, 1.5);

  // Scrolling road dashes at 8fps
  const dashScroll = (animT * 56) % 24;
  gctx.fillStyle = '#f8f6dc';
  for (let dx = -dashScroll; dx < w + 24; dx += 24) {
    gctx.fillRect(dx, roadGifY - 2, 11, 1.8);
  }

  // 8. Cycling Pelican inside the GIF (exact PELICAN_SCALE = 1.24 for seamless crossing!)
  const pose = computePelicanPose(animT, { scale: PELICAN_SCALE });
  const gifX = (pelicanGifLogicalX - GIF_RECT.x) / GIF_SCALE;

  gctx.save();
  gctx.scale(1 / GIF_SCALE, 1 / GIF_SCALE);
  const pxLogical = gifX * GIF_SCALE;
  const pyLogical = roadGifY * GIF_SCALE;

  // Subtle 8fps speed lines behind rear wheel
  gctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  gctx.lineWidth = 3.2;
  const puffPhase = Math.floor(animT * 8) % 3;
  for (let k = 0; k < 2; k++) {
    const lx = pxLogical - 122 - k * 18 - puffPhase * 9;
    const ly = pyLogical - 28 - k * 24;
    gctx.beginPath();
    gctx.moveTo(lx, ly);
    gctx.lineTo(lx - 26, ly);
    gctx.stroke();
  }

  drawRetroGifPelican(gctx, pose, pxLogical, pyLogical);
  gctx.restore();

  // 9. Apply REAL 4x4 Bayer ordered dithering + 64-color palette quantization!
  const imgData = gctx.getImageData(0, 0, w, h);
  applyBayerDither(imgData, { levels: 4, spread: 76, preserveAlpha: false });
  gctx.putImageData(imgData, 0, 0);

  gctx.restore();
  return canvas;
}

/**
 * Render the edge-continuity pelican riding across the left/right desktop margins
 * (localT < 0.75s and localT > 5.15s) at exact PELICAN_SCALE = 1.24 using the SAME
 * 4x4 Bayer-dithered sprite pipeline so crossing Frames 16->17 & 17->18 is pixel-seamless!
 */
function drawDesktopEdgePelican(ctx, globalT, pelicanLocalX, winX, winY, winW, winH) {
  if (pelicanLocalX > 275 && pelicanLocalX < 725) return;

  const { canvas, ctx: ectx } = ensureEdgeScratch();
  const s = GIF_SCALE;
  const sw = canvas.width;
  const sh = canvas.height;
  const anchorX = 57; // Logical 171 from left
  const anchorY = 102; // Logical 306 from top

  const pose = computePelicanPose(globalT, { scale: PELICAN_SCALE });

  ectx.save();
  ectx.setTransform(1, 0, 0, 1, 0, 0);
  ectx.clearRect(0, 0, sw, sh);
  ectx.scale(1 / s, 1 / s);
  drawRetroGifPelican(ectx, pose, anchorX * s, anchorY * s);
  ectx.restore();

  const imgData = ectx.getImageData(0, 0, sw, sh);
  applyBayerDither(imgData, { levels: 4, spread: 68, preserveAlpha: true });
  ectx.putImageData(imgData, 0, 0);

  // Clip strictly OUTSIDE the chat window so the pelican rides smoothly into/out of the window bezel!
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, PANEL_SIZE, PANEL_SIZE);
  ctx.rect(winX, winY, winW, winH);
  ctx.clip('evenodd');

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    canvas,
    Math.round(pelicanLocalX - anchorX * s),
    Math.round(ROAD_Y - anchorY * s),
    sw * s,
    sh * s
  );
  ctx.restore();
}

/**
 * Draw the custom 2000s 3D-beveled dialog Era Title Card in the top-left desktop zone
 * (y = 18..126, guaranteed clear of the chat window even at peak upward shake!).
 */
function drawRetroTitleCard(ctx, localT) {
  const fadeIn = clamp((localT - 0.08) / 0.36, 0, 1);
  if (fadeIn <= 0.005) return;

  const ease = easeOutCubic(fadeIn);
  const x = 22 - (1 - ease) * 14;
  const y = 18;
  const w = 408;
  const h = 108;

  ctx.save();
  ctx.globalAlpha = fadeIn;

  // Classic crisp desktop shadow
  ctx.fillStyle = 'rgba(10, 24, 38, 0.38)';
  ctx.fillRect(Math.round(x + 5), Math.round(y + 5), w, h);

  // Outer raised 3D dialog frame
  drawBevelRect(ctx, x, y, w, h, { fill: PAL.winGray, sunken: false, thick: 2 });

  // Mini royal-blue gradient titlebar
  const tbGrad = ctx.createLinearGradient(x + 3, 0, x + w - 3, 0);
  tbGrad.addColorStop(0, PAL.titleBlue0);
  tbGrad.addColorStop(0.55, PAL.titleBlue2);
  tbGrad.addColorStop(1, PAL.titleBlue3);
  ctx.fillStyle = tbGrad;
  ctx.fillRect(x + 3, y + 3, w - 6, 24);

  drawPaperPlaneIcon(ctx, x + 7, y + 6, 16, { accent: '#90d0ff' });
  ctx.font = '700 13px "Menlo", "PingFang SC", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('ERA_17 · 时代档案', x + 28, y + 15);

  // Tiny raised [?] [x] dialog chrome
  for (let i = 0; i < 2; i++) {
    const bx = x + w - 42 + i * 19;
    const by = y + 6;
    drawBevelRect(ctx, bx, by, 17, 17, { fill: PAL.winGray, thick: 1 });
    ctx.fillStyle = '#181818';
    ctx.font = '700 11px "Menlo", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(i === 0 ? '?' : '×', bx + 8.5, by + 9);
  }

  // Sunken warm-cream info panel inside
  drawBevelRect(ctx, x + 8, y + 32, w - 16, h - 40, { fill: '#faf8f2', sunken: true, thick: 2 });

  // Left era index badge
  drawBevelRect(ctx, x + 16, y + 40, 44, 52, { fill: '#e6eff8', sunken: false, thick: 1 });
  ctx.fillStyle = PAL.titleBlue0;
  ctx.font = '700 22px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('17', x + 38, y + 66);

  // Chinese title
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#141414';
  ctx.font = '700 28px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText(META.cn, x + 72, y + 39);

  // English subtitle
  ctx.fillStyle = '#15468a';
  ctx.font = '700 15px "Menlo", "SF Mono", monospace';
  ctx.fillText(META.en, x + 72, y + 73);

  // Sunken 2000s era stamp pill
  drawBevelRect(ctx, x + w - 76, y + 70, 60, 22, { fill: '#e8e5dc', sunken: true, thick: 1 });
  ctx.fillStyle = '#24221e';
  ctx.font = '700 14px "Menlo", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(META.era, x + w - 46, y + 81);

  ctx.restore();
}

/**
 * Draw the centered classic 3D-beveled 2000s chat window ("飞鸽传书 2003") + live GIF + nudge gag!
 */
function drawChatWindow(ctx, env, shake) {
  const { localT, globalT, pelicanLocalX, beat } = env;
  const wx = Math.round(WIN.x + shake.dx);
  const wy = Math.round(WIN.y + shake.dy);
  const ww = WIN.w;
  const wh = WIN.h;

  const hasNudge1 = localT >= 2.0;
  const hasNudge2 = localT >= 3.0;
  const isShaking = shake.intensity > 0.04;

  ctx.save();

  // 1. Kinetic 2000s vibration echo + pixel-crisp shake arcs during Window Nudge peak!
  if (isShaking) {
    const gx = Math.round(WIN.x - shake.dx * 0.65);
    const gy = Math.round(WIN.y - shake.dy * 0.65);

    ctx.save();
    ctx.globalAlpha = shake.intensity * 0.28;
    ctx.fillStyle = '#d4d0c8';
    ctx.fillRect(gx, gy, ww, wh);
    ctx.fillStyle = PAL.titleBlue2;
    ctx.fillRect(gx + 3, gy + 3, ww - 6, 36);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, ww, wh);
    ctx.restore();

    // Crisp retro kinetic shake brackets (( )) flanking the window in pure open wallpaper
    ctx.save();
    ctx.globalAlpha = clamp(shake.intensity * 0.96, 0, 1);
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const baseX = side < 0 ? wx - 11 : wx + ww + 11;
      const arcCenterY = wy + 468;
      for (let arc = 0; arc < 2; arc++) {
        const ax = baseX + side * arc * 11;
        const r = 34 + arc * 12;
        ctx.beginPath();
        if (side < 0) {
          ctx.arc(ax + r * 0.68, arcCenterY, r, Math.PI * 0.72, Math.PI * 1.28);
        } else {
          ctx.arc(ax - r * 0.68, arcCenterY, r, -Math.PI * 0.28, Math.PI * 0.28);
        }
        ctx.strokeStyle = '#c84a12';
        ctx.lineWidth = 6.2;
        ctx.stroke();
        ctx.strokeStyle = '#ffea94';
        ctx.lineWidth = 3.0;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 2. Crisp desktop drop shadow behind window
  ctx.fillStyle = 'rgba(8, 22, 36, 0.42)';
  ctx.fillRect(wx + 8, wy + 8, ww, wh);

  // 3. Outer classic 3D raised bevel window body
  drawBevelRect(ctx, wx, wy, ww, wh, { fill: PAL.winGray, sunken: false, thick: 2 });

  // 4. Royal-blue gradient Title Bar
  const tbX = wx + 4;
  const tbY = wy + 4;
  const tbW = ww - 8;
  const tbH = 38;
  const tbGrad = ctx.createLinearGradient(tbX, tbY, tbX + tbW, tbY);
  tbGrad.addColorStop(0, PAL.titleBlue0);
  tbGrad.addColorStop(0.42, PAL.titleBlue1);
  tbGrad.addColorStop(0.78, PAL.titleBlue2);
  tbGrad.addColorStop(1, PAL.titleBlue3);
  ctx.fillStyle = tbGrad;
  ctx.fillRect(tbX, tbY, tbW, tbH);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(tbX, tbY, tbW, 1.5);

  // Titlebar paper-plane icon + bright online green LED
  drawPaperPlaneIcon(ctx, tbX + 8, tbY + 8, 22, { accent: '#8ad0ff' });
  ctx.fillStyle = PAL.onlineGreen;
  ctx.strokeStyle = '#0e4720';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(tbX + 38, tbY + 19, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Titlebar text
  ctx.font = '700 18.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const titleText = '好友：鹈鹕（在线） — 飞鸽传书 2003';
  ctx.fillStyle = 'rgba(8, 24, 52, 0.72)';
  ctx.fillText(titleText, tbX + 51, tbY + 20.5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(titleText, tbX + 50, tbY + 19.5);

  // Classic raised 3D titlebar buttons [_] [□] [×]
  const btnW = 26;
  const btnH = 24;
  const btnY = tbY + 7;
  const btnRight = tbX + tbW - 7;
  const btns = [
    { kind: 'min', bx: btnRight - btnW * 3 - 8 },
    { kind: 'max', bx: btnRight - btnW * 2 - 4 },
    { kind: 'close', bx: btnRight - btnW },
  ];
  for (const b of btns) {
    drawBevelRect(ctx, b.bx, btnY, btnW, btnH, { fill: PAL.winGray, sunken: false, thick: 2 });
    ctx.strokeStyle = '#181818';
    ctx.fillStyle = '#181818';
    if (b.kind === 'min') {
      ctx.fillRect(b.bx + 7, btnY + 16, 11, 2.6);
    } else if (b.kind === 'max') {
      ctx.lineWidth = 1.8;
      ctx.strokeRect(b.bx + 6.5, btnY + 6.5, 13, 11);
      ctx.fillRect(b.bx + 6, btnY + 5.5, 14, 3);
    } else {
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(b.bx + 8, btnY + 7);
      ctx.lineTo(b.bx + 18, btnY + 17);
      ctx.moveTo(b.bx + 18, btnY + 7);
      ctx.lineTo(b.bx + 8, btnY + 17);
      ctx.stroke();
    }
  }

  // 5. Top Status Strip: crisp "✎ 对方正在输入…" with beat-synced cycling ellipsis dots!
  const stX = wx + 8;
  const stY = wy + 46;
  const stW = ww - 16;
  const stH = 34;
  drawBevelRect(ctx, stX, stY, stW, stH, { fill: PAL.statusBg, sunken: true, thick: 1 });

  const dotPhase = Math.floor(globalT * 2.0) % 3; // 0, 1, 2 on each 0.5s beat
  const activeDotCount = dotPhase + 1;

  ctx.font = '700 18px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#123e7a';
  const typingLabel = '✎ 对方正在输入';
  ctx.fillText(typingLabel, stX + 12, stY + 17.5);
  const labelW = ctx.measureText(typingLabel).width;

  for (let d = 0; d < 3; d++) {
    const isLit = d < activeDotCount;
    const isLead = d === dotPhase;
    const hop = isLead ? -beat.beatPulse * 3.5 : 0;
    ctx.fillStyle = isLead ? PAL.nudgeOrange : isLit ? '#123e7a' : '#b2becd';
    ctx.beginPath();
    ctx.arc(stX + 20 + labelW + d * 11, stY + 20 + hop, isLead ? 3.4 : 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Right side of status strip: fictional client tag + blinking 56K modem LEDs
  ctx.font = '600 13.5px "Menlo", "PingFang SC", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#524e45';
  ctx.fillText('PigeonTalk v2.4 · 56K 已连接', stX + stW - 32, stY + 17.5);
  const ledBlink = Math.floor(globalT * 4) % 2 === 0;
  ctx.fillStyle = ledBlink ? '#2ecc40' : '#1b6b28';
  ctx.fillRect(stX + stW - 23, stY + 13, 6, 8);
  ctx.fillStyle = !ledBlink ? '#ffaa22' : '#7a5216';
  ctx.fillRect(stX + stW - 14, stY + 13, 6, 8);

  // 6. Sunken White Message Log Box (with classic 18px vertical scrollbar!)
  const logX = wx + 10;
  const logY = wy + 84;
  const logW = ww - 20;
  const logH = 586;
  drawBevelRect(ctx, logX, logY, logW, logH, { fill: '#ffffff', sunken: true, thick: 2 });

  // Vertical scrollbar on right inside chat log
  const sbW = 18;
  const sbX = logX + logW - sbW - 2;
  const sbY = logY + 2;
  const sbH = logH - 4;
  ctx.fillStyle = '#e7e4dc';
  ctx.fillRect(sbX, sbY, sbW, sbH);
  ctx.fillStyle = '#f5f3ee';
  for (let sy = sbY + 18; sy < sbY + sbH - 18; sy += 4) {
    ctx.fillRect(sbX + 2, sy, 2, 2);
    ctx.fillRect(sbX + 6, sy + 2, 2, 2);
    ctx.fillRect(sbX + 10, sy, 2, 2);
    ctx.fillRect(sbX + 14, sy + 2, 2, 2);
  }
  drawBevelRect(ctx, sbX, sbY, sbW, 18, { fill: PAL.winGray, thick: 1 });
  drawBevelRect(ctx, sbX, sbY + sbH - 18, sbW, 18, { fill: PAL.winGray, thick: 1 });
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.moveTo(sbX + 9, sbY + 6);
  ctx.lineTo(sbX + 13, sbY + 12);
  ctx.lineTo(sbX + 5, sbY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(sbX + 9, sbY + sbH - 6);
  ctx.lineTo(sbX + 13, sbY + sbH - 12);
  ctx.lineTo(sbX + 5, sbY + sbH - 12);
  ctx.closePath();
  ctx.fill();

  const thumbH = 190;
  const thumbY = sbY + 20 + Math.round((sbH - 40 - thumbH) * (hasNudge1 ? 0.96 : 0.72));
  drawBevelRect(ctx, sbX, thumbY, sbW, thumbH, { fill: PAL.winGray, thick: 2 });

  // Clip interior of message log
  ctx.save();
  ctx.beginPath();
  ctx.rect(logX + 3, logY + 3, logW - sbW - 6, logH - 6);
  ctx.clip();

  const gx = wx + (GIF_RECT.x - WIN.x);
  const gy = wy + (GIF_RECT.y - WIN.y);
  const gw = GIF_RECT.w;
  const gh = GIF_RECT.h;

  const msgLeft = gx;
  const msg1Y = logY + (hasNudge1 ? 6 : 10);
  const msg2Y = logY + (hasNudge1 ? 53 : 60);

  // Tiny original geometric pixel avatar next to each sender name
  const drawMiniAvatar = (ax, ay, isPelican) => {
    drawBevelRect(ctx, ax, ay, 17, 17, { fill: isPelican ? '#dceeff' : '#efe7d6', thick: 1 });
    if (isPelican) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ax + 3, ay + 4, 6, 9);
      ctx.fillStyle = '#f29c24';
      ctx.fillRect(ax + 8, ay + 6, 6, 4);
      ctx.fillStyle = '#181818';
      ctx.fillRect(ax + 6, ay + 5, 2, 2);
    } else {
      ctx.fillStyle = '#3a5270';
      ctx.fillRect(ax + 4, ay + 11, 9, 5);
      ctx.fillStyle = '#d9b48a';
      ctx.fillRect(ax + 5, ay + 4, 7, 7);
      ctx.fillStyle = '#181818';
      ctx.fillRect(ax + 5.5, ay + 6.5, 2, 1.5);
      ctx.fillRect(ax + 9.5, ay + 6.5, 2, 1.5);
    }
  };

  // Message 1: Skeptical art-history chat buddy
  drawMiniAvatar(msgLeft, msg1Y, false);
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = '700 15px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = PAL.senderBlue;
  ctx.fillText('艺术史群友  21:15', msgLeft + 23, msg1Y + 0.5);
  ctx.font = '600 18px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = PAL.textDark;
  ctx.fillText('我还是不信鹈鹕能骑车', msgLeft + 23, msg1Y + 20);

  // Message 2: The Pelican itself sending the 48 KB dial-up GIF
  drawMiniAvatar(msgLeft, msg2Y, true);
  ctx.font = '700 15px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = PAL.senderTeal;
  ctx.fillText('鹈鹕（本人）  21:16', msgLeft + 23, msg2Y + 0.5);
  ctx.font = '600 17.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = PAL.textDark;
  const prefixTxt = '已发送动图 ';
  ctx.fillText(prefixTxt, msgLeft + 23, msg2Y + 20);
  const preW = ctx.measureText(prefixTxt).width;
  const fileTxt = 'pelican_ride_v2.gif (48 KB)';
  ctx.fillStyle = PAL.linkBlue;
  ctx.fillText(fileTxt, msgLeft + 23 + preW, msg2Y + 20);
  const fileW = ctx.measureText(fileTxt).width;
  ctx.fillRect(msgLeft + 23 + preW, msg2Y + 40, fileW, 1.4);

  // System Notice Strip right above GIF header:
  // Before localT = 2.0s -> subtle retro dial-up file-received strip (no empty gap!)
  // At localT >= 2.0s -> INSTANT bold orange Window Nudge system alert (escalating ×2 at 3.0s!)
  if (hasNudge1) {
    const alertY = logY + 101;
    const alertH = 37;

    ctx.save();
    ctx.fillStyle = isShaking ? PAL.nudgeFlashBg : PAL.nudgeBg;
    ctx.fillRect(gx, alertY, gw, alertH);
    ctx.strokeStyle = isShaking ? PAL.nudgeOrange : '#e2966d';
    ctx.lineWidth = isShaking ? 2.2 : 1.4;
    ctx.strokeRect(gx + 0.5, alertY + 0.5, gw - 1, alertH - 1);

    // Bold left orange indicator stripe
    ctx.fillStyle = PAL.nudgeOrange;
    ctx.fillRect(gx, alertY, 6, alertH);

    // Crisp bold orange-red system alert text
    ctx.font = '700 18px "PingFang SC", "Hiragino Sans GB", sans-serif';
    ctx.fillStyle = '#bd3208';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const nudgeTxt = '⚡ 对方给你发送了一个窗口抖动！';
    ctx.fillText(nudgeTxt, gx + 15, alertY + alertH * 0.5 + 0.5);

    // Vivid ×2 badge on second strong beat (localT >= 3.0s)
    if (hasNudge2) {
      const tw = ctx.measureText(nudgeTxt).width;
      const bx = gx + 23 + tw;
      const by = alertY + 7.5;
      ctx.fillStyle = PAL.nudgeOrange;
      ctx.fillRect(bx, by, 38, 22);
      ctx.font = '700 14px "Menlo", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText('×2', bx + 19, by + 11.5);
    }

    // Timestamp on right
    ctx.font = '600 13.5px "Menlo", monospace';
    ctx.fillStyle = '#994e2c';
    ctx.textAlign = 'right';
    ctx.fillText(hasNudge2 ? '21:17:03' : '21:17:02', gx + gw - 12, alertY + alertH * 0.5 + 0.5);
    ctx.restore();
  } else {
    const infoY = logY + 112;
    const infoH = 24;
    ctx.fillStyle = '#f3f6fa';
    ctx.fillRect(gx, infoY, gw, infoH);
    ctx.strokeStyle = '#d4dee8';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx + 0.5, infoY + 0.5, gw - 1, infoH - 1);
    ctx.font = '600 13px "PingFang SC", "Menlo", sans-serif';
    ctx.fillStyle = '#4f657d';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓ 56K 拨号接收完成：pelican_ride_v2.gif (48 KB · 正在循环播放)', gx + 10, infoY + 12.5);
  }

  // 7. Embedded 256-Color Bayer-Dithered 8fps Pelican GIF Bubble!
  const hdrY = gy - 25;
  drawBevelRect(ctx, gx - 2, hdrY, gw + 4, 25, { fill: '#e6edf6', sunken: false, thick: 1 });
  ctx.fillStyle = '#1e56a0';
  ctx.fillRect(gx + 5, hdrY + 5, 34, 15);
  ctx.font = '700 11.5px "Menlo", monospace';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GIF', gx + 22, hdrY + 13);

  ctx.font = '600 12.5px "Menlo", "PingFang SC", monospace';
  ctx.fillStyle = '#203858';
  ctx.textAlign = 'left';
  ctx.fillText('pelican_ride_v2.gif  ·  230×136  ·  64色抖动  ·  8 fps', gx + 47, hdrY + 13);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#106b3f';
  ctx.fillText('48 KB · 接收完成 ✓', gx + gw - 8, hdrY + 13);

  // Sunken frame border surrounding the GIF
  drawBevelRect(ctx, gx - 2, gy - 2, gw + 4, gh + 4, { fill: '#222830', sunken: true, thick: 2 });

  // True 8fps quantized time for the GIF animation!
  const animT = quantizeTime(globalT, 8);
  const qLocalX = getPelicanWorldX(animT) - META.worldX0;
  // Match exact 60fps X right at the left/right window edges so beak-to-body stays seamless,
  // and step at authentic 8fps horizontally across the entire interior of the GIF!
  const insideFactor = smoothstep(140, 230, pelicanLocalX) * (1 - smoothstep(750, 845, pelicanLocalX));
  const gifPelicanX = lerp(pelicanLocalX, qLocalX, insideFactor);

  const gifCanvas = renderBayerDitheredGif(animT, gifPelicanX);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(gifCanvas, gx, gy, gw, gh);
  ctx.restore();

  ctx.restore(); // End message log clip

  // 8. Bottom Retro Toolbar (with interactive ⚡ 窗口抖动 button + electric nudge sparks!)
  const tb2X = wx + 10;
  const tb2Y = wy + 675;
  const tb2W = ww - 20;
  const tb2H = 30;

  ctx.fillStyle = PAL.winGray;
  ctx.fillRect(tb2X, tb2Y, tb2W, tb2H);
  ctx.fillStyle = PAL.bevelShadow;
  ctx.fillRect(tb2X, tb2Y, tb2W, 1);
  ctx.fillStyle = PAL.bevelHi;
  ctx.fillRect(tb2X, tb2Y + 1, tb2W, 1);

  const drawToolBtn = (bx, by, bw, bh, label, { active = false, accent = false } = {}) => {
    const fill = active ? '#ffd8ad' : accent ? '#f0e5d5' : PAL.winGray;
    drawBevelRect(ctx, bx, by, bw, bh, { fill, sunken: active, thick: 1 });
    if (active || accent) {
      ctx.strokeStyle = active ? PAL.nudgeOrange : 'rgba(217, 83, 30, 0.42)';
      ctx.lineWidth = active ? 1.8 : 1;
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    }
    ctx.font = active || accent
      ? '700 14px "PingFang SC", "Hiragino Sans GB", sans-serif'
      : '600 13.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
    ctx.fillStyle = active ? '#b52e06' : accent ? '#9a3a10' : '#24221e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + bw * 0.5 + (active ? 1 : 0), by + bh * 0.5 + (active ? 1 : 0.5));
  };

  drawToolBtn(tb2X + 2, tb2Y + 4, 68, 24, 'A 字体');
  drawToolBtn(tb2X + 76, tb2Y + 4, 70, 24, '☺ 表情');
  drawToolBtn(tb2X + 152, tb2Y + 4, 114, 24, '⚡ 窗口抖动', { active: isShaking, accent: true });
  drawToolBtn(tb2X + 272, tb2Y + 4, 86, 24, '🖼 发图片');
  drawToolBtn(tb2X + tb2W - 96, tb2Y + 4, 94, 24, '◷ 聊天记录');

  // Crisp tiny electric sparks popping off the ⚡ 窗口抖动 button on nudge strong beats!
  if (isShaking) {
    ctx.save();
    ctx.globalAlpha = clamp(shake.intensity, 0, 1);
    ctx.strokeStyle = PAL.nudgeOrange;
    ctx.lineWidth = 2.2;
    const sx = tb2X + 209;
    const sy = tb2Y + 3;
    const rays = [
      [-22, -4, -30, -10],
      [0, -5, 0, -13],
      [22, -4, 30, -10],
    ];
    ctx.beginPath();
    for (const [x0, y0, x1, y1] of rays) {
      ctx.moveTo(sx + x0, sy + y0);
      ctx.lineTo(sx + x1, sy + y1);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 9. Bottom Sunken Input Box & Classic 3D Send Button
  const inpX = wx + 10;
  const inpY = wy + 709;
  const inpW = ww - 140;
  const inpH = 44;
  drawBevelRect(ctx, inpX, inpY, inpW, inpH, { fill: '#ffffff', sunken: true, thick: 2 });

  // Deadpan draft text reacting to the two strong-beat Window Nudges!
  let draftText = '这图肯定是P的吧';
  if (hasNudge2) {
    draftText = '别抖了！！算我信了行吧';
  } else if (hasNudge1) {
    draftText = '别抖了！！我还在看图呢';
  }
  ctx.font = '600 17px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = PAL.textDark;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(draftText, inpX + 12, inpY + inpH * 0.5);

  // Blinking classic vertical text caret
  if (Math.floor(globalT * 2.5) % 2 === 0) {
    const caretX = inpX + 15 + ctx.measureText(draftText).width;
    ctx.fillStyle = '#181818';
    ctx.fillRect(caretX, inpY + 11, 2, 22);
  }

  // Classic raised 3D "发送(S)" button with dotted inner focus border
  const sendX = inpX + inpW + 10;
  const sendY = inpY;
  const sendW = 110;
  const sendH = inpH;
  drawBevelRect(ctx, sendX, sendY, sendW, sendH, { fill: PAL.winGray, sunken: false, thick: 2 });
  ctx.save();
  ctx.strokeStyle = '#5c5952';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 2]);
  ctx.strokeRect(sendX + 5.5, sendY + 5.5, sendW - 11, sendH - 11);
  ctx.restore();
  ctx.font = '700 16.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = '#181818';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('发送(S)', sendX + sendW * 0.5, sendY + sendH * 0.5 + 0.5);

  ctx.restore();
}

/**
 * Draw the fictional 2000s bottom taskbar (always on top of desktop, with live beat-blinking
 * dial-up modem icon & orange taskbar alert flash on Window Nudge!).
 */
function drawTaskbar(ctx, globalT, shake) {
  const barY = 946;
  const barH = 54;

  ctx.save();

  // Raised grey taskbar backing
  ctx.fillStyle = PAL.winGray;
  ctx.fillRect(0, barY, PANEL_SIZE, barH);
  ctx.fillStyle = PAL.bevelHi;
  ctx.fillRect(0, barY, PANEL_SIZE, 2);
  ctx.fillStyle = PAL.bevelMidHi;
  ctx.fillRect(0, barY + 2, PANEL_SIZE, 1);

  // 1. Fictional [开始] button with original geometric prism icon
  drawBevelRect(ctx, 8, barY + 7, 106, 40, { fill: PAL.winGray, sunken: false, thick: 2 });
  drawStartPrismIcon(ctx, 30, barY + 27, 12);
  ctx.font = '700 18px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = '#141414';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('开始', 50, barY + 28);

  // Vertical etched separator
  ctx.fillStyle = PAL.bevelShadow;
  ctx.fillRect(122, barY + 9, 1, 36);
  ctx.fillStyle = PAL.bevelHi;
  ctx.fillRect(123, barY + 9, 1, 36);

  // Quick-launch mini icons
  drawPaperPlaneIcon(ctx, 134, barY + 17, 20, { accent: '#62b8ff' });
  ctx.fillStyle = '#fff5cf';
  ctx.strokeStyle = '#384654';
  ctx.lineWidth = 1.4;
  ctx.fillRect(162, barY + 20, 20, 14);
  ctx.strokeRect(162, barY + 20, 20, 14);
  ctx.beginPath();
  ctx.moveTo(162, barY + 20);
  ctx.lineTo(172, barY + 28);
  ctx.lineTo(182, barY + 20);
  ctx.stroke();

  ctx.fillStyle = PAL.bevelShadow;
  ctx.fillRect(190, barY + 9, 1, 36);
  ctx.fillStyle = PAL.bevelHi;
  ctx.fillRect(191, barY + 9, 1, 36);

  // 2. Active task pill: "飞鸽传书 2003" (flashes retro alert amber on Window Nudge!)
  const flashing = shake.intensity > 0.08;
  drawBevelRect(ctx, 200, barY + 7, 256, 40, {
    fill: flashing ? PAL.taskbarFlash : PAL.winGrayLight,
    sunken: !flashing,
    thick: 2,
  });
  drawPaperPlaneIcon(ctx, 211, barY + 17, 20, { accent: flashing ? '#ffe082' : '#58b4ff' });
  ctx.font = '700 16px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = flashing ? '#ffffff' : '#181818';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('飞鸽传书 2003 - 鹈鹕', 239, barY + 28);

  // 3. Inactive task pill: "pelican_ride_v2.gif"
  drawBevelRect(ctx, 464, barY + 7, 224, 40, { fill: PAL.winGray, sunken: false, thick: 2 });
  ctx.fillStyle = '#5ba8e8';
  ctx.fillRect(475, barY + 18, 16, 10);
  ctx.fillStyle = '#5cb846';
  ctx.fillRect(475, barY + 28, 16, 7);
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.strokeRect(475, barY + 18, 16, 17);
  ctx.font = '500 15px "Menlo", "PingFang SC", monospace';
  ctx.fillStyle = '#282622';
  ctx.fillText('pelican_ride_v2.gif', 498, barY + 28);

  // 4. Sunken System Tray + Blinking Dial-Up Indicator + Clock "21:17"
  const trayX = 816;
  const trayW = 176;
  drawBevelRect(ctx, trayX, barY + 7, trayW, 40, { fill: '#ccc8c0', sunken: true, thick: 1 });

  const blink = Math.floor(globalT * 4) % 2 === 0;
  ctx.fillStyle = '#404850';
  ctx.fillRect(trayX + 12, barY + 17, 11, 9);
  ctx.fillStyle = blink ? '#38e8ff' : '#185468';
  ctx.fillRect(trayX + 14, barY + 19, 7, 5);
  ctx.fillStyle = '#404850';
  ctx.fillRect(trayX + 20, barY + 25, 11, 9);
  ctx.fillStyle = !blink ? '#48ff6a' : '#1d682a';
  ctx.fillRect(trayX + 22, barY + 27, 7, 5);

  drawPaperPlaneIcon(ctx, trayX + 40, barY + 18, 18, { accent: '#62b8ff' });

  ctx.fillStyle = '#464440';
  ctx.fillRect(trayX + 66, barY + 23, 5, 8);
  ctx.beginPath();
  ctx.moveTo(trayX + 71, barY + 23);
  ctx.lineTo(trayX + 78, barY + 18);
  ctx.lineTo(trayX + 78, barY + 36);
  ctx.lineTo(trayX + 71, barY + 31);
  ctx.closePath();
  ctx.fill();

  ctx.font = '700 17px "Menlo", monospace';
  ctx.fillStyle = '#181818';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('21:17', trayX + trayW - 14, barY + 28);

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale } = env;

    // 1. Baked 4K classic 2000s teal-blue desktop wallpaper, diagonal texture, icons & ROAD_Y rail
    const desktopBg = bakeLayer('s17_chat_desktop_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      // Classic 2000s teal-blue wallpaper gradient
      const bgGrad = bctx.createLinearGradient(0, 0, 0, h - 54);
      bgGrad.addColorStop(0, PAL.desktopTealTop);
      bgGrad.addColorStop(0.5, PAL.desktopTeal);
      bgGrad.addColorStop(1, PAL.desktopTealBot);
      bctx.fillStyle = bgGrad;
      bctx.fillRect(0, 0, w, h);

      // Subtle diagonal 2000s desktop grid texture
      bctx.save();
      bctx.strokeStyle = 'rgba(255, 255, 255, 0.042)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      for (let d = -h; d < w + h; d += 18) {
        bctx.moveTo(d, 0);
        bctx.lineTo(d + h, h);
      }
      bctx.stroke();

      bctx.strokeStyle = 'rgba(10, 26, 40, 0.055)';
      bctx.beginPath();
      for (let d = -h; d < w + h; d += 18) {
        bctx.moveTo(d, h);
        bctx.lineTo(d + h, 0);
      }
      bctx.stroke();

      // Subtle CRT micro-scanlines across wallpaper
      bctx.fillStyle = 'rgba(8, 22, 34, 0.04)';
      for (let sy = 0; sy < h - 54; sy += 4) {
        bctx.fillRect(0, sy, w, 1);
      }

      // Soft ambient corner vignette
      const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, 260, w * 0.5, h * 0.5, 720);
      vig.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
      vig.addColorStop(1, 'rgba(10, 24, 38, 0.28)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, w, h);
      bctx.restore();

      // Continuous subtle light-grey horizontal road guide along ROAD_Y = 790 (seamless at x=0 and x=1000!)
      const railTop = ROAD_Y - 10;
      const railGrad = bctx.createLinearGradient(0, railTop, 0, ROAD_Y + 18);
      railGrad.addColorStop(0, 'rgba(224, 236, 244, 0.44)');
      railGrad.addColorStop(0.45, 'rgba(186, 202, 214, 0.52)');
      railGrad.addColorStop(1, 'rgba(116, 138, 154, 0.38)');
      bctx.fillStyle = railGrad;
      bctx.fillRect(0, railTop, w, 28);

      bctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      bctx.fillRect(0, railTop, w, 2);
      bctx.fillStyle = 'rgba(232, 240, 246, 0.78)';
      bctx.fillRect(0, ROAD_Y, w, 2.5);
      bctx.fillStyle = 'rgba(30, 54, 72, 0.44)';
      bctx.fillRect(0, railTop + 26, w, 2);

      // Subtle retro pixel dashes along the desktop guide rail
      bctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      for (let rx = 8; rx < w; rx += 24) {
        bctx.fillRect(rx, ROAD_Y - 6, 10, 2);
      }

      // Fictional 2000s desktop shortcut icons tucked cleanly in left & right outer margins
      // (100% clear of the chat window & shake arcs even at peak ±20px Window Nudge!)
      drawDesktopIcon(bctx, 44, 174, 'folder', '我的文档');
      drawDesktopIcon(bctx, 44, 264, 'pigeon', '飞鸽传书');
      drawDesktopIcon(bctx, 44, 354, 'pc', '我的电脑');
      drawDesktopIcon(bctx, 44, 444, 'gif', '动图.gif');

      drawDesktopIcon(bctx, 954, 44, 'net', '网上邻居');
      drawDesktopIcon(bctx, 954, 138, 'bin', '回收站');
    });

    ctx.drawImage(desktopBg, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Compute Bar-2 strong-beat Window Nudge spring shake (localT = 2.0s & 3.0s)
    const shake = computeNudgeShake(localT);

    // 3. Edge-continuity Bayer-dithered pelican on left/right desktop margins (localT < 0.75s & > 5.15s)
    drawDesktopEdgePelican(
      ctx,
      globalT,
      pelicanLocalX,
      Math.round(WIN.x + shake.dx),
      Math.round(WIN.y + shake.dy),
      WIN.w,
      WIN.h
    );

    // 4. Centered 3D-beveled 2000s chat window + 8fps 64-color Bayer-dithered Pelican GIF
    drawChatWindow(ctx, env, shake);

    // 5. Top-left 2000s dialog-styled Era Title Card (cleanly above the chat window!)
    drawRetroTitleCard(ctx, localT);

    // 6. Fictional bottom 2000s OS taskbar (always cleanly on top)
    drawTaskbar(ctx, globalT, shake);
  },
};
