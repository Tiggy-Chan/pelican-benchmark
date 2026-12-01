/**
 * Intro Scene (0.0 – 5.0 s, 2.5 bars @ 120 BPM):
 * Archival paper texture, solemn serif documentary captions, corner sketch illustration
 * captioned "图一 鹈鹕骑行图（摹本）", and smooth transition onto the continuous road
 * so the pelican rides through Picture Frame #1 squarely on the strong beat at t = 5.0 s.
 */

import { INTRO_DURATION, STAGE_H, STAGE_W, clamp, easeOutCubic, smoothstep } from '../beat/timeline.js';
import { bakeLayer, drawPaperTexture } from '../kit/index.js';
import { computePelicanPose, drawPelicanBike } from '../rig/pelicanRig.js';

export function renderIntro(ctx, beat, renderScale) {
  const t = beat.t;

  // Bake archival museum paper background once at current renderScale (4K crisp!)
  const paper = bakeLayer('intro_paper', STAGE_W, STAGE_H, renderScale, (pctx, w, h) => {
    drawPaperTexture(pctx, w, h, {
      seed: 'intro_archival_paper',
      baseColor: '#f3ebd8',
      warmTint: '#d8c59e',
      fiberCount: 480,
      speckCount: 900,
      vignette: 0.24,
    });

    // Subtle bookplate double border
    pctx.save();
    pctx.strokeStyle = 'rgba(72, 56, 38, 0.24)';
    pctx.lineWidth = 1.6;
    pctx.strokeRect(48, 44, w - 96, h - 88);
    pctx.strokeStyle = 'rgba(72, 56, 38, 0.12)';
    pctx.lineWidth = 1;
    pctx.strokeRect(58, 54, w - 116, h - 108);
    pctx.restore();
  });

  ctx.drawImage(paper, 0, 0, STAGE_W, STAGE_H);

  // Subtle fade/slide out in final 0.7s as the gallery strip rolls in
  const exitAlpha = 1 - smoothstep(4.25, 4.95, t);
  if (exitAlpha <= 0.001) return;

  ctx.save();
  ctx.globalAlpha = exitAlpha;

  // Corner archival botanical/museum sketch card (bottom-right)
  const sketchFade = easeOutCubic(clamp((t - 0.15) / 0.55, 0, 1));
  ctx.save();
  ctx.globalAlpha = exitAlpha * sketchFade;
  const cardX = 1280;
  const cardY = 530;
  const cardW = 500;
  const cardH = 420;

  // Soft archival plate mat
  ctx.fillStyle = 'rgba(246, 238, 220, 0.85)';
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = 'rgba(66, 52, 36, 0.2)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cardX + 10, cardY + 10, cardW - 20, cardH - 20);

  // Fine cross-hatch ground line in sketch plate
  ctx.strokeStyle = 'rgba(58, 44, 30, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cardX + 54, cardY + 318);
  ctx.lineTo(cardX + cardW - 54, cardY + 318);
  ctx.stroke();

  // Hand-drawn sepia ink sketch of the pelican-bicycle rig (still replica plate)
  const sketchPose = computePelicanPose(0.18, { scale: 1.15 });
  drawPelicanBike(ctx, sketchPose, cardX + cardW * 0.5 - 6, cardY + 315, {
    sketchMode: true,
    bodyFill: '#f6eedc',
    outlineColor: '#3d3022',
    lineWidth: 2.0,
    shadowAlpha: 0,
    spokes: 12,
  });

  // Caption: 图一 鹈鹕骑行图（摹本）
  ctx.fillStyle = '#3c2f21';
  ctx.font = '600 22px "Songti SC", "STSong", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('图一  鹈鹕骑行图（摹本）', cardX + cardW * 0.5, cardY + 354);
  ctx.restore();

  // Documentary header stamp (top-left quiet archive label)
  const headFade = easeOutCubic(clamp((t - 0.1) / 0.45, 0, 1));
  ctx.save();
  ctx.globalAlpha = exitAlpha * headFade * 0.65;
  ctx.fillStyle = '#4f3f2d';
  ctx.font = '500 20px "Georgia", "Songti SC", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('THE PELICAN BENCHMARK · 鹈鹕测试', 110, 96);
  ctx.restore();

  // Line 1 fast fade-in at t = 0.45s
  const line1Fade = easeOutCubic(clamp((t - 0.45) / 0.38, 0, 1));
  if (line1Fade > 0.001) {
    ctx.save();
    ctx.globalAlpha = exitAlpha * line1Fade;
    const dy = (1 - line1Fade) * 14;
    ctx.fillStyle = '#1f1913';
    ctx.font = '700 58px "Songti SC", "STSong", "Georgia", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('「人类自古以来就痴迷于画鹈鹕骑自行车。」', 102, 268 + dy);
    ctx.restore();
  }

  // Line 2 lands squarely on the strong beat at t = 2.0s!
  const line2Fade = easeOutCubic(clamp((t - 2.0) / 0.24, 0, 1));
  if (line2Fade > 0.001) {
    ctx.save();
    ctx.globalAlpha = exitAlpha * line2Fade;
    const punchScale = 1 + (1 - line2Fade) * 0.03;
    ctx.translate(148, 392);
    ctx.scale(punchScale, punchScale);
    ctx.fillStyle = '#7d2419';
    ctx.font = '700 62px "Songti SC", "STSong", "Georgia", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('「——早在自行车被发明之前。」', 0, 0);
    ctx.restore();
  }

  // Small fictional scholarly citation
  const citeFade = easeOutCubic(clamp((t - 2.25) / 0.38, 0, 1));
  if (citeFade > 0.001) {
    ctx.save();
    ctx.globalAlpha = exitAlpha * citeFade * 0.88;
    ctx.fillStyle = '#473726';
    ctx.font = '600 26px "Songti SC", "STSong", serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('——《鹈鹕骑行艺术通史》，卷一', 184, 502);
    ctx.restore();
  }

  ctx.restore();
}
