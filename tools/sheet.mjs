/**
 * Contact Sheet Generator (`tools/sheet.mjs`).
 * Renders multiple timestamps and composites them onto a clean labeled contact-sheet PNG
 * inside Chrome so we can visually inspect whole scenes or the entire film in one glance.
 *
 * Usage:
 *   node tools/sheet.mjs --mode overview --out out/sheets/overview.png
 *   node tools/sheet.mjs --scene 1 --out out/sheets/s01.png
 *   node tools/sheet.mjs --t 0.8,2.2,4.6,5.0,8.0,11.0 --cols 3 --out out/sheets/custom.png
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './chrome.mjs';
import { startServer } from './serve.mjs';
import { INTRO_DURATION, SCENES_END, SCENES_META, SCENE_DURATION } from '../src/beat/timeline.js';

function parseArgs(argv) {
  const args = {
    mode: 'overview',
    scene: null,
    times: null,
    override: null,
    cols: 4,
    tileW: 640,
    scale: 1,
    out: 'out/sheets/sheet.png',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode' && argv[i + 1]) args.mode = argv[++i];
    else if (a === '--scene' && argv[i + 1]) args.scene = Number(argv[++i]);
    else if (a === '--override' && argv[i + 1]) args.override = argv[++i];
    else if (a === '--t' && argv[i + 1]) {
      args.times = argv[++i].split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n));
    } else if (a === '--cols' && argv[i + 1]) args.cols = Number(argv[++i]) || 4;
    else if (a === '--tileW' && argv[i + 1]) args.tileW = Number(argv[++i]) || 640;
    else if (a === '--scale' && argv[i + 1]) args.scale = Number(argv[++i]) || 1;
    else if (a === '--out' && argv[i + 1]) args.out = argv[++i];
  }
  return args;
}

function buildEntries(args) {
  if (args.times && args.times.length) {
    return args.times.map((t) => ({ t, label: `t = ${t.toFixed(2)}s` }));
  }
  if (args.scene) {
    const meta = SCENES_META[args.scene - 1];
    if (!meta) throw new Error(`Invalid --scene ${args.scene} (must be 1..20)`);
    const offsets = [0.0, 0.5, 1.5, 2.5, 3.0, 3.8, 4.8, 5.8];
    return offsets.map((dt) => ({
      t: meta.startT + dt,
      label: `S${String(meta.index).padStart(2, '0')} ${meta.cn} · +${dt.toFixed(1)}s (t=${(meta.startT + dt).toFixed(1)}s)`,
    }));
  }
  // Full-film overview: Intro + all 20 eras + Outro moments = 24 tiles (4x6 grid!)
  return [
    { t: 2.3, label: 'Intro · 强拍落字 (2.3s)' },
    { t: 5.0, label: '穿框 0→1 强拍 (5.0s)' },
    ...SCENES_META.map((m) => ({
      t: m.startT + m.heroT,
      label: `${String(m.index).padStart(2, '0')} ${m.cn} (${(m.startT + m.heroT).toFixed(1)}s)`,
    })),
    { t: SCENES_END + 2.2, label: 'Outro · 7×3 展墙全景 (127.2s)' },
    { t: SCENES_END + 10.55, label: 'Outro · 鹈鹕掠过空席 (135.55s)' },
  ];
}

const args = parseArgs(process.argv.slice(2));
const entries = buildEntries(args);
const cols = args.cols;
const rows = Math.ceil(entries.length / cols);
const tileW = args.tileW;
const tileH = Math.round((tileW * 9) / 16);
const labelH = 30;
const pad = 14;
const sheetW = pad + cols * (tileW + pad);
const sheetH = pad + rows * (tileH + labelH + pad);

await fs.mkdir(path.dirname(args.out), { recursive: true });
const srv = await startServer(0);
const browser = await launchBrowser();

try {
  const page = await browser.newPage();
  const stageW = Math.round(1920 * args.scale);
  const stageH = Math.round(1080 * args.scale);
  await page.setViewport({ width: stageW, height: stageH, deviceScaleFactor: 1 });
  page.on('pageerror', (err) => console.error('[pageerror]', err));

  const overrideQ = args.override ? `&override=${encodeURIComponent(args.override)}` : '';
  await page.goto(`${srv.url}/render.html?scale=${args.scale}${overrideQ}`, { waitUntil: 'networkidle0' });
  const info = await page.evaluate(() => window.__PELICAN_READY__);
  console.log(`Contact sheet (${entries.length} frames, ${cols}x${rows}) | brush=${info.brushReady}`);

  const dataUrl = await page.evaluate(
    ({ entries, cols, tileW, tileH, labelH, pad, sheetW, sheetH }) => {
      const sheet = document.createElement('canvas');
      sheet.width = sheetW;
      sheet.height = sheetH;
      const sctx = sheet.getContext('2d');
      sctx.fillStyle = '#111216';
      sctx.fillRect(0, 0, sheetW, sheetH);

      const src = document.getElementById('stage');

      entries.forEach((entry, idx) => {
        window.__renderAt(entry.t);
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = pad + col * (tileW + pad);
        const y = pad + row * (tileH + labelH + pad);

        sctx.drawImage(src, x, y, tileW, tileH);
        sctx.strokeStyle = 'rgba(255,255,255,0.18)';
        sctx.lineWidth = 1;
        sctx.strokeRect(x, y, tileW, tileH);

        sctx.fillStyle = '#1b1d24';
        sctx.fillRect(x, y + tileH, tileW, labelH);
        sctx.fillStyle = '#ece6da';
        sctx.font = '600 15px "PingFang SC", "Menlo", sans-serif';
        sctx.textBaseline = 'middle';
        sctx.textAlign = 'left';
        sctx.fillText(entry.label, x + 10, y + tileH + labelH * 0.5);
      });

      return sheet.toDataURL('image/png');
    },
    { entries, cols, tileW, tileH, labelH, pad, sheetW, sheetH }
  );

  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  await fs.writeFile(args.out, Buffer.from(base64, 'base64'));
  console.log(`Saved contact sheet: ${args.out} (${sheetW}x${sheetH})`);
} finally {
  await browser.close();
  await srv.close();
}
