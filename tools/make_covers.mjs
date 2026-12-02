/**
 * Generate 3 pixel-perfect 1920x1080 high-CTR Bilibili cover candidates by rendering
 * each hero scene directly into clean 1000x1000 canvases (zero cropped margins or clipped cards!).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './chrome.mjs';
import { startServer } from './serve.mjs';

const outDir = 'out/covers';
await fs.mkdir(outDir, { recursive: true });

const srv = await startServer(0);
const browser = await launchBrowser();

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.goto(`${srv.url}/render.html?scale=1`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.__PELICAN_READY__);

  const covers = await page.evaluate(async () => {
    const { SCENES_META, getBeatState, getPelicanWorldX } = await import('/src/beat/timeline.js');
    const { getScene } = await import('/src/scenes/registry.js');
    const { drawPressConferenceCell } = await import('/src/scenes/outro.js');

    // Render any era scene cleanly into an exact 1000x1000 canvas (localT=0 hides title card if desired, or crop cleanly)
    function renderCleanPanel(sceneNum, localT, customPelicanX = null) {
      const idx = sceneNum - 1;
      const meta = SCENES_META[idx];
      const scene = getScene(idx);
      const globalT = meta.startT + localT;
      const beat = getBeatState(globalT);
      const worldX = getPelicanWorldX(globalT);
      const c = document.createElement('canvas');
      c.width = 1000;
      c.height = 1000;
      const ctx = c.getContext('2d');
      scene.render(ctx, {
        meta,
        beat,
        globalT,
        localT,
        rawLocalT: localT,
        pelicanLocalX: customPelicanX !== null ? customPelicanX : worldX - meta.worldX0,
        pelicanWorldX: worldX,
        renderScale: 1,
        effectiveScale: 1,
        camZoom: 1,
        electricPulse: 0,
        isHeroTile: false,
      });
      return c;
    }

    function renderPressDesk(outroT) {
      const c = document.createElement('canvas');
      c.width = 1000;
      c.height = 1000;
      const ctx = c.getContext('2d');
      drawPressConferenceCell(ctx, outroT);
      return c;
    }

    const pEgypt = renderCleanPanel(2, 3.0, 495);
    const pUkiyo = renderCleanPanel(11, 3.0, 495);
    const pVanGogh = renderCleanPanel(12, 3.0, 495);
    const pPixel = renderCleanPanel(16, 3.05, 490);
    const pCode = renderCleanPanel(20, 4.5, 680); // Complete code on left + finished studio pelican on right!
    const pPress = renderPressDesk(10.52);

    function drawBadge(ctx, x, y, text, bg = '#ff3b5c', fg = '#ffffff') {
      ctx.save();
      ctx.font = '900 38px "PingFang SC", "Hiragino Sans GB", sans-serif';
      const w = ctx.measureText(text).width + 44;
      const h = 64;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x + 22, y + h * 0.5 + 1);
      ctx.restore();
    }

    function drawStrokeText(ctx, text, x, y, font, fill, stroke, strokeW, align = 'center') {
      ctx.save();
      ctx.font = font;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.88)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 6;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeW;
      ctx.strokeText(text, x, y);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = fill;
      ctx.fillText(text, x, y);
      ctx.restore();
    }

    // =========================================================================
    // COVER A: 4-Era Vibrant Cinema Strip (Egypt / Starry Night / 8-bit 1UP / SVG Code)
    // Cropped cleanly below internal title cards (sy=145..985) so zero clipped cards peek!
    // =========================================================================
    const cA = document.createElement('canvas');
    cA.width = 1920;
    cA.height = 1080;
    const gA = cA.getContext('2d');
    const panelsA = [
      { img: pEgypt, sx: 215, sy: 145, sw: 540, sh: 830, label: '前1300 · 埃及壁画' },
      { img: pVanGogh, sx: 185, sy: 135, sw: 620, sh: 840, label: '1889 · 星月夜' },
      { img: pPixel, sx: 205, sy: 150, sw: 580, sh: 830, label: '1980s · 8-bit 1UP' },
      { img: pCode, sx: 380, sy: 135, sw: 590, sh: 840, label: '2020s · 纯SVG代码' },
    ];
    const colW = 1920 / 4;
    panelsA.forEach((item, i) => {
      const dx = i * colW;
      gA.drawImage(item.img, item.sx, item.sy, item.sw, item.sh, dx, 0, colW, 1080);
      if (i > 0) {
        gA.fillStyle = '#0c0d11';
        gA.fillRect(dx - 5, 0, 10, 1080);
        gA.fillStyle = '#f5d276';
        gA.fillRect(dx - 1.5, 0, 3, 1080);
      }
      // Subtle top gradient behind era pill
      const tg = gA.createLinearGradient(0, 0, 0, 210);
      tg.addColorStop(0, 'rgba(8,10,16,0.72)');
      tg.addColorStop(1, 'rgba(8,10,16,0)');
      gA.fillStyle = tg;
      gA.fillRect(dx, 0, colW, 210);

      gA.fillStyle = 'rgba(10, 12, 18, 0.78)';
      gA.beginPath();
      gA.roundRect(dx + 22, 122, 260, 44, 9);
      gA.fill();
      gA.strokeStyle = 'rgba(255,255,255,0.22)';
      gA.lineWidth = 1.5;
      gA.stroke();
      gA.fillStyle = '#f8f1de';
      gA.font = '700 24px "PingFang SC", sans-serif';
      gA.textAlign = 'left';
      gA.textBaseline = 'middle';
      gA.fillText(item.label, dx + 38, 145);
    });

    const gradA = gA.createLinearGradient(0, 690, 0, 1080);
    gradA.addColorStop(0, 'rgba(8, 10, 16, 0)');
    gradA.addColorStop(0.45, 'rgba(8, 10, 16, 0.76)');
    gradA.addColorStop(1, 'rgba(8, 10, 16, 0.95)');
    gA.fillStyle = gradA;
    gA.fillRect(0, 690, 1920, 390);

    drawBadge(gA, 38, 30, '4K 60FPS · 0素材纯代码', '#e63950', '#ffffff');
    drawBadge(gA, 1545, 30, 'MIT 全开源', '#111c30', '#7be3ff');

    drawStrokeText(
      gA,
      '20种画风！鹈鹕骑车艺术史',
      960,
      888,
      '900 124px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffd859',
      '#120d08',
      18
    );
    drawStrokeText(
      gA,
      '从6000年前岩画一路骑到SVG代码 · 纯JS手搓逐帧渲染',
      960,
      1006,
      '700 44px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffffff',
      '#0b0d12',
      10
    );

    // =========================================================================
    // COVER B (v2 Safe-Zone): 2-Way Art vs Code Split with badges pulled inward
    // away from Bilibili home-feed corner overlays (top/bottom corners kept clear!)
    // =========================================================================
    const cB = document.createElement('canvas');
    cB.width = 1920;
    cB.height = 1080;
    const gB = cB.getContext('2d');

    // Left: Van Gogh swirling cosmos & impasto pelican (clean crop below title card!)
    gB.drawImage(pVanGogh, 95, 130, 820, 850, 0, 0, 960, 1080);
    // Right: Full Code Aesthetics IDE (BOTH syntax-highlighted SVG code AND studio vector pelican!)
    gB.drawImage(pCode, 18, 155, 950, 825, 960, 0, 960, 1080);

    // Top soft cinema vignette
    const topB = gB.createLinearGradient(0, 0, 0, 190);
    topB.addColorStop(0, 'rgba(6, 9, 16, 0.78)');
    topB.addColorStop(1, 'rgba(6, 9, 16, 0)');
    gB.fillStyle = topB;
    gB.fillRect(0, 0, 1920, 190);

    // Luminous glowing cyan-white portal seam
    gB.save();
    gB.shadowColor = '#4df3ff';
    gB.shadowBlur = 32;
    gB.fillStyle = '#ffffff';
    gB.fillRect(954, 0, 12, 1080);
    gB.restore();

    const gradB = gB.createLinearGradient(0, 680, 0, 1080);
    gradB.addColorStop(0, 'rgba(6, 9, 16, 0)');
    gradB.addColorStop(0.45, 'rgba(6, 9, 16, 0.80)');
    gradB.addColorStop(1, 'rgba(6, 9, 16, 0.96)');
    gB.fillStyle = gradB;
    gB.fillRect(0, 680, 1920, 400);

    // Center-inward safe-zone badges flanking the glowing center divider (zero corner overlap on Bilibili home feed!)
    function drawCenteredBadge(ctx, cx, y, text, bg, fg) {
      ctx.save();
      ctx.font = '900 40px "PingFang SC", "Hiragino Sans GB", sans-serif';
      const w = ctx.measureText(text).width + 52;
      const h = 68;
      const x = cx - w * 0.5;
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 16);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, y + h * 0.5 + 1);
      ctx.restore();
    }

    drawCenteredBadge(gB, 565, 58, '4K · 纯代码0素材', '#f59e0b', '#140c02');
    drawCenteredBadge(gB, 1355, 58, '20种艺术史 · 开源', '#0ea5e9', '#ffffff');

    // Lift bottom text cleanly above Bilibili's bottom play-count / duration (02:17) overlay strip!
    drawStrokeText(
      gB,
      '人类自古就爱画鹈鹕骑车',
      960,
      835,
      '900 128px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffffff',
      '#0b1020',
      18
    );
    drawStrokeText(
      gB,
      '—— 早在自行车被发明之前 ｜ 5万行纯代码 + WebAudio配乐',
      960,
      948,
      '700 42px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffe071',
      '#0b0d12',
      10
    );

    // =========================================================================
    // COVER C: Deadpan Comedy Viral Contrast (Ukiyo-e / Starry Night / Empty Press Seat "鹈鹕（本人）")
    // =========================================================================
    const cC = document.createElement('canvas');
    cC.width = 1920;
    cC.height = 1080;
    const gC = cC.getContext('2d');

    gC.drawImage(pUkiyo, 175, 150, 670, 825, 0, 0, 640, 1080);
    gC.drawImage(pVanGogh, 160, 130, 680, 845, 640, 0, 640, 1080);
    gC.drawImage(pPress, 130, 90, 740, 890, 1280, 0, 640, 1080);

    for (const x of [640, 1280]) {
      gC.fillStyle = '#0e0f14';
      gC.fillRect(x - 6, 0, 12, 1080);
      gC.fillStyle = '#e7c268';
      gC.fillRect(x - 2, 0, 4, 1080);
    }

    const gradC = gC.createLinearGradient(0, 0, 0, 310);
    gradC.addColorStop(0, 'rgba(8, 10, 14, 0.90)');
    gradC.addColorStop(0.68, 'rgba(8, 10, 14, 0.55)');
    gradC.addColorStop(1, 'rgba(8, 10, 14, 0)');
    gC.fillStyle = gradC;
    gC.fillRect(0, 0, 1920, 310);

    const gradC2 = gC.createLinearGradient(0, 840, 0, 1080);
    gradC2.addColorStop(0, 'rgba(8, 10, 14, 0)');
    gradC2.addColorStop(1, 'rgba(8, 10, 14, 0.94)');
    gC.fillStyle = gradC2;
    gC.fillRect(0, 840, 1920, 240);

    drawBadge(gC, 38, 28, '4K 60FPS · 0素材', '#ff3b5c', '#ffffff');
    drawBadge(gC, 1550, 28, 'MIT 开源', '#162033', '#7be3ff');
    drawStrokeText(
      gC,
      '人类交了20份答卷，鹈鹕本人拒绝回应',
      960,
      174,
      '900 94px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffe169',
      '#100c08',
      16
    );
    drawStrokeText(
      gC,
      '纯代码生成 20 种艺术史画风 · 从前4000年一路骑到大模型时代',
      960,
      992,
      '700 42px "PingFang SC", "Hiragino Sans GB", sans-serif',
      '#ffffff',
      '#0b0d12',
      10
    );

    return {
      A: cA.toDataURL('image/jpeg', 0.94),
      B: cB.toDataURL('image/jpeg', 0.94),
      C: cC.toDataURL('image/jpeg', 0.94),
    };
  });

  for (const [k, url] of Object.entries(covers)) {
    const b64 = url.replace(/^data:image\/jpeg;base64,/, '');
    const dest = path.join(outDir, `cover_${k}.jpg`);
    await fs.writeFile(dest, Buffer.from(b64, 'base64'));
    console.log('Saved', dest);
  }
} finally {
  await browser.close();
  await srv.close();
}
