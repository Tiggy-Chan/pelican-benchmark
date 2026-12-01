/**
 * Labeled color-block placeholder scene generator for Phase 1 skeleton.
 * Shows each era's palette, era title card, continuous road at y = ROAD_Y,
 * gag note, and the live pedaling Pelican + Bicycle rig (plus a p5.brush sample stroke
 * on Scene 1 so Phase 1 verifies the WebGL p5.brush pipeline end-to-end!).
 */

import { PANEL_SIZE, ROAD_Y, quantizeTime } from '../beat/timeline.js';
import { bakeBrush, drawEraTitleCard, drawInkWash, drawPaperTexture, drawSealStamp, isBrushReady } from '../kit/index.js';
import { computePelicanPose, drawPelicanBike } from '../rig/pelicanRig.js';

export function createPlaceholderScene(meta) {
  return {
    meta,
    render(ctx, env) {
      const { localT, globalT, pelicanLocalX, renderScale, beat } = env;
      const animT = meta.quantizeFps ? quantizeTime(globalT, meta.quantizeFps) : globalT;
      const localAnimT = meta.quantizeFps ? quantizeTime(localT, meta.quantizeFps) : localT;

      // 1. Era color block ground
      ctx.fillStyle = meta.placeholderBg;
      ctx.fillRect(0, 0, PANEL_SIZE, PANEL_SIZE);

      // Subtle tactile texture / p5.brush demo accent
      if (meta.index === 1 && isBrushReady()) {
        const brushLayer = bakeBrush(
          'placeholder_p5brush_demo',
          4001,
          renderScale,
          (brush) => {
            brush.fill('#9a4424', 85);
            brush.noStroke();
            brush.circle(740, 320, 165);
            brush.noFill();
            brush.set('mineral_ochre', '#5c2411', 2.4);
            brush.line(80, 620, 920, 600);
            brush.set('charcoal', '#3b1e0e', 1.8);
            brush.spline([
              [120, 420, 1],
              [340, 360, 1.4],
              [560, 410, 0.9],
              [840, 350, 1.2],
            ]);
          },
          { clearColor: meta.placeholderBg }
        );
        if (brushLayer) {
          ctx.drawImage(brushLayer, 0, 0, PANEL_SIZE, PANEL_SIZE);
        }
      } else if (meta.isInk) {
        drawPaperTexture(ctx, PANEL_SIZE, PANEL_SIZE, {
          seed: `ph_ink_${meta.index}`,
          baseColor: meta.placeholderBg,
          warmTint: meta.index === 3 ? '#10100e' : '#c8b691',
          fiberCount: 90,
          speckCount: 180,
          vignette: 0.12,
        });
        drawInkWash(ctx, 730, 310, 180, 95, {
          color: meta.index === 3 ? '#d8d0c0' : '#4a453d',
          alpha: meta.index === 3 ? 0.12 : 0.16,
          seed: `ph_wash_${meta.index}`,
        });
        drawSealStamp(ctx, 916, 84, '鹈鹕测试', { size: 42, seed: `ph_seal_${meta.index}` });
      }

      // Subtle architectural grid watermark to inspect 1000x1000 framing
      const isDark =
        meta.index === 3 ||
        meta.index === 8 ||
        meta.index === 12 ||
        meta.index === 14 ||
        meta.index === 15 ||
        meta.index === 18 ||
        meta.index === 19 ||
        meta.index === 20;

      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(20,16,12,0.08)';
      ctx.lineWidth = 1;
      for (let g = 100; g < PANEL_SIZE; g += 100) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, PANEL_SIZE);
        ctx.moveTo(0, g);
        ctx.lineTo(PANEL_SIZE, g);
        ctx.stroke();
      }

      // Large muted era number watermark
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(25,20,14,0.09)';
      ctx.font = '700 220px "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(meta.index).padStart(2, '0'), 500, 445);

      // Gag summary note (for Phase 1 review)
      ctx.fillStyle = isDark ? 'rgba(244,240,232,0.72)' : 'rgba(38,29,20,0.72)';
      ctx.font = '500 24px "PingFang SC", "Hiragino Sans GB", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`占位版块 · ${meta.gag}`, 500, 568);

      if (meta.quantizeFps) {
        ctx.font = '600 18px "Menlo", monospace';
        ctx.fillStyle = meta.placeholderAccent;
        ctx.fillText(`[内部量化帧率: ${meta.quantizeFps} fps]`, 500, 606);
      }
      ctx.restore();

      // 2. Continuous shared road strip aligned at ROAD_Y = 790 across all 20 panels!
      ctx.save();
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(42,32,20,0.14)';
      ctx.fillRect(0, ROAD_Y - 12, PANEL_SIZE, 74);

      ctx.strokeStyle = meta.placeholderAccent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, ROAD_Y);
      ctx.lineTo(PANEL_SIZE, ROAD_Y);
      ctx.stroke();

      // Rhythmic road distance dashes
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(42,32,20,0.28)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([28, 22]);
      ctx.beginPath();
      ctx.moveTo(0, ROAD_Y + 26);
      ctx.lineTo(PANEL_SIZE, ROAD_Y + 26);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 3. Live Pelican + Bicycle rig (clips automatically at [0, 1000] panel edges!)
      const egyptianBlend =
        meta.index === 2
          ? Math.max(0, Math.min(1, 1 - Math.abs(localAnimT - 3.0) / 1.1))
          : 0;
      const pose = computePelicanPose(animT, {
        scale: meta.index === 5 ? 0.42 : 1.24,
        egyptianBlend,
        eyeMode: meta.index === 9 ? 'badaWhiteEye' : meta.index === 2 ? 'egyptian' : 'normal',
        jumpY: meta.index === 16 && localAnimT > 2.2 && localAnimT < 3.4 ? -Math.sin(((localAnimT - 2.2) / 1.2) * Math.PI) * 84 : 0,
      });

      const rigStyle =
        meta.index === 14
          ? { silhouetteColor: 'rgba(10, 9, 8, 0.85)', shadowAlpha: 0 }
          : meta.index === 15
            ? {
                sketchMode: true,
                bodyFill: meta.placeholderBg,
                outlineColor: '#42ff84',
                lineWidth: 2.6,
                shadowAlpha: 0,
              }
            : meta.index === 3
              ? {
                  sketchMode: true,
                  bodyFill: meta.placeholderBg,
                  outlineColor: '#ebe3d2',
                  lineWidth: 2.4,
                  shadowAlpha: 0,
                }
              : {
                  frameColor: meta.placeholderAccent,
                  outlineColor: isDark ? '#f2eee4' : '#1f1b16',
                };

      drawPelicanBike(ctx, pose, pelicanLocalX, ROAD_Y, rigStyle);

      // 4. Era Title Card (中文名 + 英文名 + 年代)
      drawEraTitleCard(
        ctx,
        meta,
        localT,
        meta.index === 19
          ? {
              bg: 'rgba(14, 16, 22, 0.82)',
              border: 'rgba(255, 255, 255, 0.28)',
              accent: meta.placeholderAccent,
              titleColor: '#f7f4ec',
              subColor: 'rgba(232, 228, 218, 0.82)',
              cnFont: '700 28px "PingFang SC", "Hiragino Sans GB", sans-serif',
              enFont: '600 14px "Menlo", monospace',
              eraFont: '600 14px "Menlo", sans-serif',
              x: 245,
              y: 38,
            }
          : null
      );

      // Bar 2 subtle beat indicator pulse in placeholder mode
      if (beat.localBar >= 1 && beat.localBar < 2) {
        ctx.save();
        ctx.fillStyle = meta.placeholderAccent;
        ctx.globalAlpha = 0.25 + beat.beatPulse * 0.45;
        ctx.beginPath();
        ctx.arc(946, 946, 10 + beat.beatPulse * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  };
}
