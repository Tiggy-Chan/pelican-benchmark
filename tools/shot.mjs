/**
 * Single / multi-timestamp screenshot tool (`tools/shot.mjs`).
 *
 * Usage:
 *   node tools/shot.mjs --t 2.2,5.0,8.0 --scale 2 --out out/shots
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from './chrome.mjs';
import { startServer } from './serve.mjs';

function parseArgs(argv) {
  const args = { times: [0], scale: 2, outDir: 'out/shots', prefix: 'shot' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--t' && argv[i + 1]) {
      args.times = argv[++i].split(',').map((v) => Number(v.trim())).filter((n) => !Number.isNaN(n));
    } else if (a === '--scale' && argv[i + 1]) {
      args.scale = Number(argv[++i]) || 2;
    } else if (a === '--out' && argv[i + 1]) {
      args.outDir = argv[++i];
    } else if (a === '--prefix' && argv[i + 1]) {
      args.prefix = argv[++i];
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
const width = Math.round(1920 * args.scale);
const height = Math.round(1080 * args.scale);

await fs.mkdir(args.outDir, { recursive: true });
const srv = await startServer(0);
const browser = await launchBrowser();

try {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error('[browser]', msg.text());
  });
  page.on('pageerror', (err) => console.error('[pageerror]', err));

  await page.goto(`${srv.url}/render.html?scale=${args.scale}`, { waitUntil: 'networkidle0' });
  const info = await page.evaluate(() => window.__PELICAN_READY__);
  console.log(`Renderer ready: ${info.width}x${info.height} | p5.brush=${info.brushReady}`);

  for (const t of args.times) {
    const t0 = performance.now();
    await page.evaluate((time) => window.__renderAt(time), t);
    const fname = `${args.prefix}_t${t.toFixed(2).replace('.', '_')}.png`;
    const dest = path.join(args.outDir, fname);
    await page.screenshot({ path: dest, type: 'png' });
    const ms = (performance.now() - t0).toFixed(1);
    console.log(`Saved ${dest} (t=${t.toFixed(2)}s, ${ms}ms)`);
  }
} finally {
  await browser.close();
  await srv.close();
}
