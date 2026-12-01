/**
 * Scene 19: 竖屏短视频 · Vertical Short Video (2020s)
 * Time span: 113.0 – 119.0 s (3 bars @ 120 BPM)
 *
 * Viewport collapses cleanly to 9:16 vertical frame with matte black pillarboxes
 * (visible logical window inside [0..1000] is x in [218.75, 781.25], y in [0, 1000]).
 * 100% fictional short-video app "微帧 · ClipSnap" (zero real logos/icons),
 * dusk waterfront bike-lane handheld tracking shot, upward floating hearts & danmaku comments,
 * and a bottom progress bar that hits exact 100% as the pelican crosses Frame #20!
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, SCENE_DURATION, clamp, lerp, smoothstep } from '../beat/timeline.js';
import { createRng, drawEraTitleCard } from '../kit/index.js';
import { computePelicanPose, drawPelicanBike } from '../rig/pelicanRig.js';

const META = SCENES_META[18];
const VIEW_X0 = 218.75;
const VIEW_X1 = 781.25;
const VIEW_W = VIEW_X1 - VIEW_X0; // 562.5 (exact 9:16 for height 1000)

const DANMAKU_COMMENTS = [
  { user: '路人甲', text: '这鸟骑得比我还稳', delay: 0.25, lane: 0 },
  { user: '骑行UP主', text: '踏频正好 60 RPM 踩点绝了', delay: 1.05, lane: 1 },
  { user: '艺术史博士', text: '确实，比自行车早四千年', delay: 1.9, lane: 0 },
  { user: '基准测试官', text: '鹈鹕测试 20/20 满分通过', delay: 2.75, lane: 2 },
  { user: '热心网友', text: '前面别挡路，马上过画框了！', delay: 3.6, lane: 1 },
  { user: '摄影师小王', text: '竖屏跟拍稳得像上了云台', delay: 4.4, lane: 0 },
];

/**
 * Draw crisp original vector heart at (cx, cy).
 */
function drawHeart(ctx, cx, cy, size, color, alpha = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 24, size / 24);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.bezierCurveTo(-14, -2, -14, -13, -6, -13);
  ctx.bezierCurveTo(-2, -13, 0, -9.5, 0, -7.5);
  ctx.bezierCurveTo(0, -9.5, 2, -13, 6, -13);
  ctx.bezierCurveTo(14, -13, 14, -2, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw crisp original five-point star icon.
 */
function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw dusk waterfront city skyline, soft bokeh lights, parallax waterfront lamps & bike lane.
 */
function drawVlogBackdrop(ctx, localT, globalT) {
  // Vibrant twilight sky gradient (indigo -> twilight violet -> sunset peach horizon)
  const sky = ctx.createLinearGradient(0, 0, 0, ROAD_Y);
  sky.addColorStop(0, '#12162b');
  sky.addColorStop(0.38, '#281d48');
  sky.addColorStop(0.72, '#69335c');
  sky.addColorStop(0.95, '#d66e56');
  sky.addColorStop(1, '#f3a16b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PANEL_SIZE, ROAD_Y);

  // Subtle glowing sunset haze orb behind distant skyline
  const sunGlow = ctx.createRadialGradient(480, 560, 20, 480, 560, 320);
  sunGlow.addColorStop(0, 'rgba(255, 198, 128, 0.48)');
  sunGlow.addColorStop(0.5, 'rgba(244, 118, 92, 0.16)');
  sunGlow.addColorStop(1, 'rgba(244, 118, 92, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 240, PANEL_SIZE, 540);

  // Parallax distant city silhouette
  const farScroll = (localT * 52) % 420;
  ctx.save();
  ctx.fillStyle = '#1b1630';
  const rngCity = createRng('short_city_skyline');
  const buildings = [];
  for (let i = 0; i < 18; i++) {
    buildings.push({
      x: i * 48,
      w: rngCity.range(28, 52),
      h: rngCity.range(60, 195),
      lit: rngCity.chance(0.75),
    });
  }
  for (let rep = -1; rep <= 2; rep++) {
    for (const b of buildings) {
      const bx = b.x + rep * 420 - farScroll;
      if (bx + b.w < 0 || bx > PANEL_SIZE) continue;
      const by = 605 - b.h;
      ctx.fillStyle = '#1d1834';
      ctx.fillRect(bx, by, b.w, b.h + 40);
      if (b.lit) {
        ctx.fillStyle = 'rgba(255, 224, 152, 0.34)';
        for (let wy = by + 12; wy < 595; wy += 16) {
          for (let wx = bx + 6; wx < bx + b.w - 8; wx += 11) {
            if (((wx * 7 + wy * 3) % 5) < 2) {
              ctx.fillRect(wx, wy, 5, 7);
            }
          }
        }
      }
    }
  }

  // Waterfront reflection lagoon (y = 605..725)
  const water = ctx.createLinearGradient(0, 605, 0, 735);
  water.addColorStop(0, '#2a2244');
  water.addColorStop(0.5, '#4b2d56');
  water.addColorStop(1, '#20263a');
  ctx.fillStyle = water;
  ctx.fillRect(0, 605, PANEL_SIZE, 130);

  // Shimmering neon water reflection streaks
  const midScroll = (localT * 140) % 240;
  for (let i = 0; i < 14; i++) {
    const rx = ((i * 95 - midScroll + 1200) % 1100) - 50;
    const ry = 620 + (i % 5) * 20;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 166, 110, 0.28)' : 'rgba(94, 214, 255, 0.24)';
    ctx.fillRect(rx, ry, 34 + Math.sin(globalT * 4 + i) * 10, 3);
  }

  // Shallow depth-of-field bokeh light orbs floating across twilight background
  const bokehSpecs = [
    { x: 280, y: 260, r: 26, c: 'rgba(255, 118, 158, 0.16)', sp: 24 },
    { x: 640, y: 210, r: 34, c: 'rgba(98, 224, 255, 0.14)', sp: 18 },
    { x: 420, y: 340, r: 19, c: 'rgba(255, 212, 130, 0.18)', sp: 32 },
    { x: 710, y: 390, r: 24, c: 'rgba(255, 92, 148, 0.15)', sp: 28 },
    { x: 310, y: 455, r: 22, c: 'rgba(130, 232, 255, 0.16)', sp: 36 },
  ];
  for (const bk of bokehSpecs) {
    const bx = ((bk.x - localT * bk.sp + 1400) % 720) + 140;
    ctx.fillStyle = bk.c;
    ctx.beginPath();
    ctx.arc(bx, bk.y + Math.sin(globalT * 1.5 + bk.x) * 6, bk.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fast-scrolling waterfront boardwalk railing & glowing streetlamps (y = 700..770)
  const fastScroll = (localT * 340) % 220;
  ctx.strokeStyle = 'rgba(218, 228, 245, 0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 718);
  ctx.lineTo(PANEL_SIZE, 718);
  ctx.moveTo(0, 744);
  ctx.lineTo(PANEL_SIZE, 744);
  ctx.stroke();

  for (let x = -fastScroll; x < PANEL_SIZE + 220; x += 220) {
    // Railing post
    ctx.strokeStyle = 'rgba(190, 204, 226, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, 716);
    ctx.lineTo(x, 766);
    ctx.stroke();

    // Sleek modern streetlamp pole & warm LED halo
    ctx.strokeStyle = 'rgba(40, 48, 68, 0.72)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x + 110, 766);
    ctx.lineTo(x + 110, 445);
    ctx.quadraticCurveTo(x + 110, 424, x + 132, 424);
    ctx.stroke();

    const lampGlow = ctx.createRadialGradient(x + 132, 428, 3, x + 132, 428, 56);
    lampGlow.addColorStop(0, 'rgba(255, 242, 200, 0.9)');
    lampGlow.addColorStop(0.35, 'rgba(255, 194, 128, 0.32)');
    lampGlow.addColorStop(1, 'rgba(255, 194, 128, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(x + 132, 428, 56, 0, Math.PI * 2);
    ctx.fill();
  }

  // Modern urban asphalt bike lane centered around ROAD_Y = 790 (seamless edge continuity!)
  const roadGrad = ctx.createLinearGradient(0, 760, 0, PANEL_SIZE);
  roadGrad.addColorStop(0, '#242d42');
  roadGrad.addColorStop(0.28, '#1b2234');
  roadGrad.addColorStop(1, '#0d1019');
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 760, PANEL_SIZE, PANEL_SIZE - 760);

  // Colored turquoise urban cycle-track surface stripe
  ctx.fillStyle = 'rgba(42, 148, 168, 0.32)';
  ctx.fillRect(0, ROAD_Y - 16, PANEL_SIZE, 48);

  // Crisp coral/white road edge line at exact ROAD_Y
  ctx.strokeStyle = '#ff4b78';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, ROAD_Y - 16);
  ctx.lineTo(PANEL_SIZE, ROAD_Y - 16);
  ctx.stroke();

  // Scrolling dashed bike lane stripes
  const dashScroll = (localT * 420) % 90;
  ctx.strokeStyle = 'rgba(244, 248, 255, 0.65)';
  ctx.lineWidth = 4;
  ctx.setLineDash([42, 48]);
  ctx.lineDashOffset = dashScroll;
  ctx.beginPath();
  ctx.moveTo(0, ROAD_Y + 8);
  ctx.lineTo(PANEL_SIZE, ROAD_Y + 8);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bottom vignette gradient for legible white App captions & comments
  const botGrad = ctx.createLinearGradient(0, 760, 0, PANEL_SIZE);
  botGrad.addColorStop(0, 'rgba(8, 10, 16, 0)');
  botGrad.addColorStop(0.55, 'rgba(8, 10, 16, 0.56)');
  botGrad.addColorStop(1, 'rgba(6, 7, 12, 0.92)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, 760, PANEL_SIZE, PANEL_SIZE - 760);

  // Subtle top vignette for crisp app header tabs
  const topGrad = ctx.createLinearGradient(0, 0, 0, 175);
  topGrad.addColorStop(0, 'rgba(6, 8, 14, 0.72)');
  topGrad.addColorStop(1, 'rgba(6, 8, 14, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, PANEL_SIZE, 175);

  ctx.restore();
}

/**
 * Draw 100% fictional short-video app chrome ("微帧 · ClipSnap") cleanly inside the 9:16 safe window.
 */
function drawFictionalAppUI(ctx, localT, globalT, beat, uiAlpha) {
  if (uiAlpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = uiAlpha;

  // Clip all UI elements strictly to the 9:16 phone viewport [VIEW_X0..VIEW_X1]
  ctx.beginPath();
  ctx.rect(VIEW_X0, 0, VIEW_W, PANEL_SIZE);
  ctx.clip();

  // 1. Minimal smartphone status bar (y = 22)
  ctx.fillStyle = 'rgba(246, 248, 252, 0.88)';
  ctx.font = '600 14px "SF Pro Text", "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('21:17', VIEW_X0 + 20, 22);

  // Fictional app wordmark pill top-right
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(246, 248, 252, 0.78)';
  ctx.font = '600 13px "PingFang SC", "Menlo", sans-serif';
  ctx.fillText('5G · 微帧 ClipSnap', VIEW_X1 - 20, 22);

  // Top feed tabs: "关注 | 推荐"
  ctx.textAlign = 'center';
  ctx.font = '500 18px "PingFang SC", sans-serif';
  ctx.fillStyle = 'rgba(240, 244, 252, 0.56)';
  ctx.fillText('关注', 456, 54);
  ctx.font = '700 19px "PingFang SC", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('推荐', 536, 54);
  // Crisp glowing underline under active tab
  ctx.fillStyle = '#ff4b78';
  ctx.beginPath();
  ctx.roundRect(520, 67, 32, 3.5, 2);
  ctx.fill();

  // 2. Floating upward hearts surging from right edge on every beat!
  const heartColors = ['#ff3b6b', '#ff7597', '#ffd166', '#56e3ff'];
  for (let i = 0; i < 11; i++) {
    const cycle = 2.6;
    const age = ((localT + i * 0.42) % cycle) / cycle; // 0..1
    const hx = VIEW_X1 - 44 + Math.sin(age * Math.PI * 3 + i * 1.7) * 24 - age * 14;
    const hy = 576 - age * 310;
    const ha = smoothstep(0, 0.14, age) * (1 - smoothstep(0.68, 1.0, age)) * 0.88;
    const hSize = lerp(13, 22, smoothstep(0, 0.25, age)) * (1 - age * 0.25);
    drawHeart(ctx, hx, hy, hSize, heartColors[i % heartColors.length], ha);
  }

  // 3. Upward floating danmaku comments (评论弹幕往上飘) cleanly in the sky zone ABOVE the pelican!
  for (const c of DANMAKU_COMMENTS) {
    const dt = localT - c.delay;
    if (dt < 0 || dt > 3.1) continue;
    const u = dt / 3.1; // 0..1 rising smoothly across twilight sky [y = 516 -> 208]
    const cy = lerp(516, 208, u);
    const cx = VIEW_X0 + 18 + c.lane * 12;
    const alpha = smoothstep(0, 0.14, u) * (1 - smoothstep(0.76, 1.0, u));

    ctx.save();
    ctx.globalAlpha = uiAlpha * alpha;
    ctx.font = '600 14.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
    const userLabel = `${c.user}：`;
    const uW = ctx.measureText(userLabel).width;
    const tW = ctx.measureText(c.text).width;
    const pillW = Math.min(395, uW + tW + 26);

    ctx.fillStyle = 'rgba(14, 17, 28, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(cx, cy - 16, pillW, 32, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd06b';
    ctx.fillText(userLabel, cx + 13, cy);
    ctx.fillStyle = '#f6f8fc';
    ctx.fillText(c.text, cx + 13 + uW, cy);
    ctx.restore();
  }

  // 4. Right vertical interaction rail (100% original icons, zero brand logos!)
  const railX = VIEW_X1 - 44;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 1;

  // Original Pelican creator circular avatar + coral '+' badge
  ctx.save();
  ctx.fillStyle = '#25314d';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(railX, 502, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Cute mini pelican beak glyph inside avatar
  ctx.fillStyle = '#f8f5ec';
  ctx.beginPath();
  ctx.arc(railX - 4, 500, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3a93b';
  ctx.beginPath();
  ctx.moveTo(railX + 2, 496);
  ctx.lineTo(railX + 18, 500);
  ctx.quadraticCurveTo(railX + 10, 512, railX + 1, 505);
  ctx.closePath();
  ctx.fill();
  // Follow '+' badge
  ctx.fillStyle = '#ff3b6b';
  ctx.beginPath();
  ctx.arc(railX, 526, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(railX - 4, 526);
  ctx.lineTo(railX + 4, 526);
  ctx.moveTo(railX, 522);
  ctx.lineTo(railX, 530);
  ctx.stroke();
  ctx.restore();

  // Pulsing Like heart + live incrementing count
  const heartScale = 1 + beat.strongBeatPulse * 0.22;
  drawHeart(ctx, railX, 594, 30 * heartScale, '#ff3b6b', 1);
  const likeNum = (12.8 + localT * 0.14).toFixed(1);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 13.5px "PingFang SC", "Menlo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${likeNum}w`, railX, 616);

  // Comment speech bubble (original rounded pill + tail)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.roundRect(railX - 15, 658, 30, 23, 8);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(railX - 6, 680);
  ctx.lineTo(railX - 12, 688);
  ctx.lineTo(railX + 1, 680);
  ctx.closePath();
  ctx.fill();
  // 3 dots inside bubble
  ctx.fillStyle = '#1b2030';
  for (const dx of [-7, 0, 7]) {
    ctx.beginPath();
    ctx.arc(railX + dx, 669.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('4,209', railX, 694);

  // Star bookmark
  drawStar(ctx, railX, 748, 15, '#ffd166');
  ctx.fillStyle = '#ffffff';
  ctx.fillText('3.9w', railX, 768);

  // Original curved share arrow
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(railX - 12, 834);
  ctx.quadraticCurveTo(railX - 10, 816, railX + 7, 816);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(railX + 14, 816);
  ctx.lineTo(railX + 4, 808);
  ctx.lineTo(railX + 4, 824);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('8,612', railX, 842);

  // Spinning vinyl disc badge at bottom-right
  ctx.save();
  ctx.translate(railX, 906);
  ctx.rotate(globalT * 2.4);
  ctx.fillStyle = '#151822';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Disc grooves
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.stroke();
  // Colorful coral center label
  ctx.fillStyle = '#ff3b6b';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, -5, 2, 5);
  ctx.restore();
  ctx.restore(); // End right-rail shadow scope

  // 5. Bottom-left fictional author caption & audio marquee
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const capX = VIEW_X0 + 20;

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('@鹈鹕本人_official', capX, 846);

  ctx.fillStyle = 'rgba(244, 246, 252, 0.92)';
  ctx.font = '500 15.5px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillText('人类自古以来就痴迷于画我骑车', capX, 876);

  ctx.fillStyle = '#7de2ff';
  ctx.font = '600 14.5px "PingFang SC", sans-serif';
  ctx.fillText('#鹈鹕测试  #艺术史  #丝滑过画框', capX, 901);

  ctx.fillStyle = 'rgba(232, 236, 246, 0.78)';
  ctx.font = '500 13.5px "PingFang SC", "Menlo", sans-serif';
  ctx.fillText('♪ 原创配乐 · 鹈鹕骑行主旋律 (Pop Beat)', capX, 929);
  ctx.restore();

  // 6. Edge-to-edge bottom video progress bar hitting EXACT 100% as pelican crosses Frame #20!
  const prog = clamp(localT / SCENE_DURATION, 0, 1);
  const barY = 980;
  const barX0 = VIEW_X0 + 16;
  const barW = VIEW_W - 32;

  // Time stamp above right end of progress bar
  ctx.fillStyle = 'rgba(235, 240, 250, 0.72)';
  ctx.font = '600 12.5px "Menlo", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`00:0${Math.min(6, Math.floor(localT))} / 00:06`, VIEW_X1 - 16, barY - 6);

  // Track background
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.roundRect(barX0, barY, barW, 4.5, 2.5);
  ctx.fill();

  // Active luminous progress fill
  const fillW = barW * prog;
  const pGrad = ctx.createLinearGradient(barX0, 0, barX0 + barW, 0);
  pGrad.addColorStop(0, '#ff3b6b');
  pGrad.addColorStop(1, '#ff9a5a');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.roundRect(barX0, barY, Math.max(4, fillW), 4.5, 2.5);
  ctx.fill();

  // Glowing playhead thumb
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ff3b6b';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(barX0 + fillW, barY + 2.25, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.restore();
}

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, beat } = env;

    // 1. Twilight waterfront bike-lane vlog backdrop
    drawVlogBackdrop(ctx, localT, globalT);

    // 2. Seamless frame-crossing X -> centered vertical tracking shot -> exact Frame #20 exit!
    // At localT=0 and localT=6, blend = 0 so drawX === pelicanLocalX (pixel-exact frame seam!).
    // During the vertical video (0.45..5.55s), smoothly holds the pelican hero-centered inside 9:16!
    const trackBlend = smoothstep(0.08, 0.55, localT) * (1 - smoothstep(5.45, 5.92, localT));
    const centeredTrackX = lerp(430, 520, clamp(localT / SCENE_DURATION, 0, 1));
    const drawX = lerp(pelicanLocalX, centeredTrackX, trackBlend);

    // Subtle smartphone handheld stabilization micro-bob
    const handheldY = Math.sin(globalT * 5.2) * 2.2 * trackBlend;
    const pose = computePelicanPose(globalT, {
      scale: 1.24,
      headNod: Math.sin(beat.beat * Math.PI) * 0.14,
    });

    // Soft neon rim glow behind the pelican for crisp modern social-video pop
    ctx.save();
    const rim = ctx.createRadialGradient(drawX, ROAD_Y - 105 + handheldY, 18, drawX, ROAD_Y - 105 + handheldY, 165);
    rim.addColorStop(0, 'rgba(255, 118, 168, 0.22)');
    rim.addColorStop(0.6, 'rgba(92, 220, 255, 0.1)');
    rim.addColorStop(1, 'rgba(92, 220, 255, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(drawX - 180, ROAD_Y - 280, 360, 320);
    ctx.restore();

    drawPelicanBike(ctx, pose, drawX, ROAD_Y + handheldY, {
      frameColor: '#ff3b6b',
      tireColor: '#171923',
      rimColor: '#7be3ff',
      spokeColor: 'rgba(180, 232, 255, 0.6)',
      bodyFill: '#ffffff',
      wingFill: '#e9eef8',
      wingTipFill: '#24293d',
      outlineColor: '#141724',
      beakColor: '#ff9e3d',
      pouchColor: '#ffc252',
      legColor: '#ff7a33',
      lineWidth: 2.8,
      shadowAlpha: 0.34,
    });

    // 3. Fictional short-video app chrome ("微帧 · ClipSnap") fading cleanly in/out with 9:16 bars
    const uiAlpha = smoothstep(0.16, 0.45, localT) * (1 - smoothstep(5.55, 5.88, localT));
    drawFictionalAppUI(ctx, localT, globalT, beat, uiAlpha);

    // 4. Era Title Card neatly anchored inside 9:16 top-left safe area (never clipped by pillarboxes!)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(14, 17, 28, 0.76)',
      border: 'rgba(255, 255, 255, 0.24)',
      accent: '#ff3b6b',
      titleColor: '#ffffff',
      subColor: 'rgba(232, 238, 250, 0.84)',
      cnFont: '700 26px "PingFang SC", "Hiragino Sans GB", sans-serif',
      enFont: '600 13.5px "Menlo", monospace',
      eraFont: '600 13.5px "Menlo", sans-serif',
      x: VIEW_X0 + 18,
      y: 84,
    });
  },
};
