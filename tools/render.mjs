/**
 * Multi-worker parallel Puppeteer frame renderer (`tools/render.mjs`).
 * Renders deterministic 4K (3840x2160, --scale 2) or 1080p (--scale 1) PNG sequences.
 *
 * Usage:
 *   node tools/render.mjs --from 0 --to 240 --fps 30 --scale 2 --workers 4 --outDir out/frames
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './chrome.mjs';
import { startServer } from './serve.mjs';
import { TOTAL_DURATION } from '../src/beat/timeline.js';

export async function renderFrameSequence(opts = {}) {
  const {
    fps = 30,
    scale = 2,
    startSec = 0,
    endSec = TOTAL_DURATION,
    fromFrame = null,
    toFrame = null,
    workers = 4,
    outDir = 'out/frames',
  } = opts;

  const firstFrame = fromFrame !== null ? fromFrame : Math.floor(startSec * fps);
  const lastFrame = toFrame !== null ? toFrame : Math.ceil(endSec * fps) - 1;
  const totalFrames = Math.max(0, lastFrame - firstFrame + 1);
  const width = Math.round(1920 * scale);
  const height = Math.round(1080 * scale);

  await fs.mkdir(outDir, { recursive: true });
  const srv = await startServer(0);
  const browser = await launchBrowser();

  const tStart = performance.now();
  let tSteadyStart = null;
  let steadyFrames = 0;
  let completed = 0;
  let nextFrame = firstFrame;

  async function workerLoop(workerId) {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`${srv.url}/render.html?scale=${scale}`, { waitUntil: 'networkidle0' });
    const ready = await page.evaluate(() => window.__PELICAN_READY__);
    if (workerId === 0) {
      console.log(`Workers=${workers} | ${ready.width}x${ready.height} @ ${fps}fps | p5.brush=${ready.brushReady}`);
    }

    while (true) {
      const f = nextFrame++;
      if (f > lastFrame) break;
      const t = f / fps;
      await page.evaluate((time) => window.__renderAt(time), t);
      const localIdx = f - firstFrame;
      const fileName = `frame_${String(localIdx).padStart(6, '0')}.png`;
      await page.screenshot({ path: path.join(outDir, fileName), type: 'png' });
      completed++;
      if (completed === Math.min(workers * 2, totalFrames)) {
        tSteadyStart = performance.now();
      } else if (tSteadyStart !== null) {
        steadyFrames++;
      }
      if (completed % 30 === 0 || completed === totalFrames) {
        const elapsedSec = (performance.now() - tStart) / 1000;
        const steadyMs =
          steadyFrames > 0 ? ((performance.now() - tSteadyStart) / steadyFrames).toFixed(1) : 'n/a';
        console.log(
          `Rendered ${completed}/${totalFrames} frames (steady ${steadyMs} ms/frame, ${elapsedSec.toFixed(1)}s elapsed)`
        );
      }
    }
    await page.close();
  }

  try {
    const count = Math.min(workers, Math.max(1, totalFrames));
    await Promise.all(Array.from({ length: count }, (_, i) => workerLoop(i)));
  } finally {
    await browser.close();
    await srv.close();
  }

  const totalMs = performance.now() - tStart;
  const steadyMsPerFrame =
    steadyFrames > 0 && tSteadyStart !== null ? (performance.now() - tSteadyStart) / steadyFrames : totalMs / Math.max(1, totalFrames);
  return {
    totalFrames,
    width,
    height,
    fps,
    totalMs,
    msPerFrame: totalFrames ? totalMs / totalFrames : 0,
    steadyMsPerFrame,
    outDir,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opts = { fps: 30, scale: 2, workers: 4, outDir: 'out/frames' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--fps') opts.fps = Number(argv[++i]);
    else if (a === '--scale') opts.scale = Number(argv[++i]);
    else if (a === '--workers') opts.workers = Number(argv[++i]);
    else if (a === '--from') opts.fromFrame = Number(argv[++i]);
    else if (a === '--to') opts.toFrame = Number(argv[++i]);
    else if (a === '--startSec') opts.startSec = Number(argv[++i]);
    else if (a === '--endSec') opts.endSec = Number(argv[++i]);
    else if (a === '--outDir') opts.outDir = argv[++i];
  }
  await renderFrameSequence(opts);
}
