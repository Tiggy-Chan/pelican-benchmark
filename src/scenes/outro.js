/**
 * Outro Scene: Press Conference (125.0 – 137.0 s, 6 bars = 12.0 s).
 *
 * Layout:
 * - 7x3 gallery exhibition wall occupying ~90% of stage width (1728 px logical -> 3456 px @ 4K),
 *   with centered documentary subtitles below.
 * - Cells 1..20: frozen hero frames of all 20 eras in chronological order.
 * - Cell 21 (row 2, col 6): Empty press conference desk with generic microphones (no logos),
 *   nameplate "鹈鹕（本人）", empty chair.
 *
 * Sequence (outroT in 0..12s):
 * 1. 0.0–3.6s: Pull out to full 7x3 wall; caption "截至目前，人类共提交了 20 份答卷。"
 * 2. 3.6–7.4s: Slow zoom toward Cell 21; camera flashes pop on strong beats (4.0, 5.0, 6.0, 7.0s)
 * 3. 7.4–10.0s: Hold tight on empty press seat; caption "鹈鹕本人对此尚未发表评论。"
 * 4. 10.0–12.0s: Final bar — pelican rides past BEHIND the desk without looking back (10.0–11.15s),
 *    leaving a bell ring, then freezes on the empty seat!
 */

import {
  PANEL_SIZE,
  SCENES_META,
  STAGE_H,
  STAGE_W,
  clamp,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import { bakeLayer, drawPaperTexture } from '../kit/index.js';
import { computePelicanPose, drawPelicanBike } from '../rig/pelicanRig.js';

const COLS = 7;
const ROWS = 3;
const WALL_W = STAGE_W * 0.9; // 1728 logical units (~90% width)
const CELL_GAP = 14;
const CELL_SIZE = (WALL_W - CELL_GAP * (COLS - 1)) / COLS; // ~234.86
const WALL_H = CELL_SIZE * ROWS + CELL_GAP * (ROWS - 1); // ~732.57
const WALL_X0 = (STAGE_W - WALL_W) * 0.5; // 96
const WALL_Y0 = 76;

export function getCellRect(cellIndex) {
  const col = cellIndex % COLS;
  const row = Math.floor(cellIndex / COLS);
  return {
    x: WALL_X0 + col * (CELL_SIZE + CELL_GAP),
    y: WALL_Y0 + row * (CELL_SIZE + CELL_GAP),
    w: CELL_SIZE,
    h: CELL_SIZE,
  };
}

/**
 * Draw Cell 21: Empty press conference seat in 1000x1000 logical coordinates.
 */
export function drawPressConferenceCell(ctx, outroT) {
  ctx.save();

  // Muted press-room backdrop wall (neutral museum blue-grey, zero real brand logos!)
  const bg = ctx.createLinearGradient(0, 0, 0, PANEL_SIZE);
  bg.addColorStop(0, '#2b323d');
  bg.addColorStop(0.65, '#3b4350');
  bg.addColorStop(1, '#222730');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);

  // Repeating geometric press-backdrop step-and-repeat pattern (abstract neutral circles/bars only)
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.font = '600 22px "Georgia", serif';
  ctx.textAlign = 'center';
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const gx = 125 + col * 250 + (row % 2) * 110;
      const gy = 90 + row * 125;
      ctx.fillText('PRESS · 发布会', gx, gy);
    }
  }
  ctx.restore();

  // Soft overhead conference spotlight cone
  const spot = ctx.createRadialGradient(500, 120, 40, 500, 520, 540);
  spot.addColorStop(0, 'rgba(255, 250, 236, 0.24)');
  spot.addColorStop(0.55, 'rgba(255, 248, 228, 0.06)');
  spot.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);

  // Rear hallway / passing track behind the empty chair!
  // During final beat (outroT 10.0 -> 11.15s), the pelican zips right across behind the seat!
  if (outroT >= 9.95 && outroT <= 11.25) {
    const passU = clamp((outroT - 10.0) / 1.12, 0, 1);
    const passX = lerp(-180, PANEL_SIZE + 220, passU);
    const passPose = computePelicanPose(outroT * 1.45, { scale: 1.42 });
    drawPelicanBike(ctx, passPose, passX, 558, {
      frameColor: '#c93c2b',
      shadowAlpha: 0.16,
    });

    // Visual little bell-ring wave rings trailing behind the handlebar when passing center
    if (passU > 0.35 && passU < 0.88) {
      const ringAge = (passU - 0.35) / 0.53;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 122, ${(1 - ringAge) * 0.88})`;
      ctx.lineWidth = 4.5;
      for (let k = 0; k < 2; k++) {
        const rad = 24 + (ringAge + k * 0.18) * 84;
        ctx.beginPath();
        ctx.arc(passX + 48, 402, rad, -0.85, 0.75);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Empty executive/conference chair behind the table (low enough so passing pelican is unmistakably seen!)
  ctx.save();
  // Chair back cushion
  ctx.fillStyle = '#1b1f27';
  ctx.strokeStyle = '#485060';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(380, 442, 240, 198, [30, 30, 10, 10]);
  ctx.fill();
  ctx.stroke();

  // Subtle leather tufting crease
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(402, 464, 196, 154, 18);
  ctx.stroke();

  // Armrests
  ctx.fillStyle = '#252a34';
  ctx.fillRect(348, 558, 36, 92);
  ctx.fillRect(616, 558, 36, 92);
  ctx.restore();

  // Conference desk with draped tablecloth
  ctx.save();
  // Desk top surface
  ctx.fillStyle = '#5a412d';
  ctx.beginPath();
  ctx.moveTo(60, 635);
  ctx.lineTo(940, 635);
  ctx.lineTo(980, 695);
  ctx.lineTo(20, 695);
  ctx.closePath();
  ctx.fill();

  // Front navy/charcoal conference skirt
  const cloth = ctx.createLinearGradient(0, 695, 0, PANEL_SIZE);
  cloth.addColorStop(0, '#232a36');
  cloth.addColorStop(1, '#12161e');
  ctx.fillStyle = cloth;
  ctx.fillRect(20, 695, 960, 305);

  // Tablecloth vertical folds
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 3;
  for (let fx = 80; fx < 940; fx += 95) {
    ctx.beginPath();
    ctx.moveTo(fx, 698);
    ctx.lineTo(fx, PANEL_SIZE);
    ctx.stroke();
  }
  ctx.restore();

  // Row of generic unbranded press microphones on the desk (zero real logos!)
  const micSpecs = [
    { x: 255, lean: 0.22, foam: '#25272d' },
    { x: 342, lean: 0.14, foam: '#343842' },
    { x: 425, lean: 0.06, foam: '#202228' },
    { x: 575, lean: -0.06, foam: '#2d313a' },
    { x: 658, lean: -0.14, foam: '#202228' },
    { x: 745, lean: -0.22, foam: '#383d47' },
  ];

  for (const m of micSpecs) {
    ctx.save();
    // Weighted circular stand base
    ctx.fillStyle = '#181a1f';
    ctx.beginPath();
    ctx.ellipse(m.x, 668, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gooseneck stem
    const tipX = m.x + Math.sin(m.lean) * 78;
    const tipY = 664 - 118;
    ctx.strokeStyle = '#6c7382';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(m.x, 665);
    ctx.quadraticCurveTo(m.x + Math.sin(m.lean) * 18, 600, tipX, tipY);
    ctx.stroke();

    // Unbranded foam windscreen capsule
    ctx.translate(tipX, tipY);
    ctx.rotate(m.lean * 1.4);
    ctx.fillStyle = m.foam;
    ctx.strokeStyle = '#525866';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -36, 28, 44, 14);
    ctx.fill();
    ctx.stroke();

    // Neutral plain flag collar (no text/logo)
    ctx.fillStyle = '#484f5e';
    ctx.fillRect(-13, 8, 26, 12);
    ctx.restore();
  }

  // Nameplate tent card: "鹈鹕（本人）"
  ctx.save();
  ctx.translate(500, 748);
  // Crisp white acrylic/paper tent card
  ctx.fillStyle = '#f5f2ea';
  ctx.strokeStyle = '#9b968a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-188, -46);
  ctx.lineTo(188, -46);
  ctx.lineTo(202, 54);
  ctx.lineTo(-202, 54);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle gold trim bar on nameplate
  ctx.fillStyle = '#b48d3c';
  ctx.fillRect(-176, -34, 352, 6);

  ctx.fillStyle = '#191a1d';
  ctx.font = '700 44px "Songti SC", "PingFang SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('鹈鹕（本人）', 0, 12);
  ctx.restore();

  // Camera flash bursts on strong beats (outroT = 4.0, 5.0, 6.0, 7.0 s)
  const flashTimes = [4.0, 5.0, 6.0, 7.0];
  let flashPower = 0;
  for (const ft of flashTimes) {
    const dt = outroT - ft;
    if (dt >= 0 && dt < 0.28) {
      flashPower = Math.max(flashPower, Math.pow(1 - dt / 0.28, 2.4));
    }
  }
  if (flashPower > 0.005) {
    const fg = ctx.createRadialGradient(500, 440, 40, 500, 500, 680);
    fg.addColorStop(0, `rgba(255, 255, 255, ${(flashPower * 0.78).toFixed(3)})`);
    fg.addColorStop(1, `rgba(220, 236, 255, ${(flashPower * 0.34).toFixed(3)})`);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);
  }

  ctx.restore();
}

/**
 * Render the full Outro sequence (7x3 exhibition wall -> zoom into Cell 21 -> empty seat + ride-by).
 */
export function renderOutro(ctx, beat, renderScale, getSceneHeroTile) {
  const outroT = beat.localT; // 0..12s

  // Gallery wall backing
  const wallBg = bakeLayer('outro_wall_bg', STAGE_W, STAGE_H, renderScale, (wctx, w, h) => {
    drawPaperTexture(wctx, w, h, {
      seed: 'outro_gallery_wall',
      baseColor: '#1b1a18',
      warmTint: '#2b2722',
      fiberCount: 160,
      speckCount: 380,
      vignette: 0.35,
    });
  });
  ctx.drawImage(wallBg, 0, 0, STAGE_W, STAGE_H);

  // Camera zoom choreography:
  // 0.0–1.0s: pull back from cell 19 (scene 20) into full 7x3 gallery view
  // 1.0–3.6s: hold panoramic 7x3 wall
  // 3.6–7.4s: slowly push in toward Cell 21 (bottom-right empty press seat)
  // 7.4–12.0s: hold tightly on Cell 21
  const cell20 = getCellRect(19);
  const cell21 = getCellRect(20);

  let camCenterX = STAGE_W * 0.5;
  let camCenterY = STAGE_H * 0.5;
  let camZoom = 1.0;

  if (outroT < 1.1) {
    const u = easeOutCubic(clamp(outroT / 1.1, 0, 1));
    camCenterX = lerp(cell20.x + cell20.w * 0.5, STAGE_W * 0.5, u);
    camCenterY = lerp(cell20.y + cell20.h * 0.5, STAGE_H * 0.5, u);
    camZoom = lerp(3.8, 1.0, u);
  } else if (outroT >= 3.6) {
    const u = easeInOutCubic(clamp((outroT - 3.6) / 3.8, 0, 1));
    // Target Cell 21 centered comfortably above bottom subtitle margin
    const targetZoom = 3.55;
    camZoom = lerp(1.0, targetZoom, u);
    camCenterX = lerp(STAGE_W * 0.5, cell21.x + cell21.w * 0.5, u);
    camCenterY = lerp(STAGE_H * 0.5, cell21.y + cell21.h * 0.5 + 24, u);
  }

  ctx.save();
  ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);
  ctx.scale(camZoom, camZoom);
  ctx.translate(-camCenterX, -camCenterY);

  // Draw the 20 era hero cells
  for (let i = 0; i < 20; i++) {
    const rect = getCellRect(i);
    const tile = getSceneHeroTile(i, renderScale);

    // Subtle gallery frame border
    ctx.fillStyle = '#0e0d0c';
    ctx.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
    ctx.drawImage(tile, rect.x, rect.y, rect.w, rect.h);

    ctx.strokeStyle = 'rgba(235, 220, 185, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    // Subtle caption index tag at bottom corner of each cell
    ctx.fillStyle = 'rgba(14, 12, 10, 0.68)';
    ctx.fillRect(rect.x + 6, rect.y + rect.h - 24, 96, 18);
    ctx.fillStyle = '#efe8d8';
    ctx.font = '600 11px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${String(i + 1).padStart(2, '0')} ${SCENES_META[i].cn}`, rect.x + 11, rect.y + rect.h - 15);
  }

  // Draw Cell 21 (Press Conference) live at full resolution
  ctx.save();
  ctx.fillStyle = '#0c0c0d';
  ctx.fillRect(cell21.x - 4, cell21.y - 4, cell21.w + 8, cell21.h + 8);
  ctx.beginPath();
  ctx.rect(cell21.x, cell21.y, cell21.w, cell21.h);
  ctx.clip();
  ctx.translate(cell21.x, cell21.y);
  ctx.scale(cell21.w / PANEL_SIZE, cell21.h / PANEL_SIZE);
  drawPressConferenceCell(ctx, outroT);
  ctx.restore();

  ctx.strokeStyle = 'rgba(240, 224, 180, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(cell21.x, cell21.y, cell21.w, cell21.h);

  ctx.restore();

  // Stage-wide soft flash rim on press camera flashes (4.0, 5.0, 6.0, 7.0s)
  const flashTimes = [4.0, 5.0, 6.0, 7.0];
  let stageFlash = 0;
  for (const ft of flashTimes) {
    const dt = outroT - ft;
    if (dt >= 0 && dt < 0.22) {
      stageFlash = Math.max(stageFlash, Math.pow(1 - dt / 0.22, 2.5));
    }
  }
  if (stageFlash > 0.005) {
    ctx.fillStyle = `rgba(255, 255, 255, ${(stageFlash * 0.28).toFixed(3)})`;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }

  // Centered documentary subtitles in the bottom band (y ~ 920)
  const drawCaption = (text, alpha) => {
    if (alpha <= 0.005) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft dark legibility pill behind subtitle during close-up
    ctx.font = '600 44px "Songti SC", "STSong", serif';
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(14, 13, 12, 0.72)';
    ctx.beginPath();
    ctx.roundRect(STAGE_W * 0.5 - tw * 0.5 - 38, 916, tw + 76, 76, 10);
    ctx.fill();

    ctx.fillStyle = '#f7f2e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, STAGE_W * 0.5, 955);
    ctx.restore();
  };

  // Caption 1: Panoramic view (0.7s -> 3.8s)
  const cap1 = smoothstep(0.65, 1.1, outroT) * (1 - smoothstep(3.4, 3.9, outroT));
  drawCaption('「截至目前，人类共提交了 20 份答卷。」', cap1);

  // Caption 2: Empty press conference seat (7.45s -> 11.9s)
  const cap2 = smoothstep(7.45, 7.85, outroT);
  drawCaption('「鹈鹕本人对此尚未发表评论。」', cap2);
}
