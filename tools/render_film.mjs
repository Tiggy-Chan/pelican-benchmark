/**
 * Resumable Zero-Disk Streaming 4K 60fps Full-Film Exporter (`tools/render_film.mjs`).
 *
 * Splits the 137.0 s film (8,220 frames @ 4K 3840x2160, 60fps) into short ~10-second chunks
 * (~600 frames each) processed across parallel workers where EACH chunk runs in its own fresh,
 * isolated Chrome browser instance (eliminating long-run shared GPU process saturation!) and
 * pipes high-quality frames directly in RAM into `ffmpeg` stdin -> chunk MP4.
 *
 * Features:
 * - Isolated browser per chunk -> zero GPU memory leaks across 8,220 4K frames
 * - Atomic `.part.mp4` -> `.mp4` commit -> automatic resume if interrupted
 * - Per-chunk retry on any transient Chrome/CDP hiccup
 * - Lossless `-c:v copy` concat + 48 kHz AAC mux with `out/soundtrack.wav`
 *
 * Usage:
 *   node tools/render_film.mjs [--fps 60] [--scale 2] [--workers 4] [--chunkSec 10] [--crf 17] [--out out/pelican_test_4k_60fps.mp4]
 */

import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';
import { TARGET_FPS, TOTAL_DURATION } from '../src/beat/timeline.js';
import { launchBrowser } from './chrome.mjs';
import { renderAudioWav } from './render_audio.mjs';
import { startServer } from './serve.mjs';

const execFileAsync = promisify(execFile);

function parseArgs(argv) {
  const opts = {
    fps: TARGET_FPS || 60,
    scale: 2, // True 4K 3840x2160
    workers: 4,
    chunkSec: 10, // ~600 frames per fresh browser session -> fast & rock-solid
    crf: 17,
    format: 'jpeg',
    audioPath: 'out/soundtrack.wav',
    outPath: 'out/pelican_test_4k_60fps.mp4',
    chunkDir: 'out/_film_chunks',
    startSec: 0,
    endSec: TOTAL_DURATION,
    keepChunks: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--fps') opts.fps = Number(argv[++i]) || 60;
    else if (a === '--scale') opts.scale = Number(argv[++i]) || 2;
    else if (a === '--workers') opts.workers = Number(argv[++i]) || 4;
    else if (a === '--chunkSec') opts.chunkSec = Number(argv[++i]) || 10;
    else if (a === '--crf') opts.crf = Number(argv[++i]) || 17;
    else if (a === '--format') opts.format = argv[++i] === 'png' ? 'png' : 'jpeg';
    else if (a === '--audio') opts.audioPath = argv[++i];
    else if (a === '--out') opts.outPath = argv[++i];
    else if (a === '--chunkDir') opts.chunkDir = argv[++i];
    else if (a === '--startSec') opts.startSec = Number(argv[++i]);
    else if (a === '--endSec') opts.endSec = Number(argv[++i]);
    else if (a === '--keepChunks') opts.keepChunks = true;
  }
  return opts;
}

async function fileExistsNonEmpty(p) {
  try {
    const st = await fs.stat(p);
    return st.size > 1024;
  } catch {
    return false;
  }
}

async function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${ms}ms in ${label}`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

async function renderSingleChunk({ url, chunk, fps, scale, width, height, crf, format, onFrameDone }) {
  const partPath = chunk.chunkPath.replace(/\.mp4$/, '.part.mp4');
  await fs.rm(partPath, { force: true });

  const browser = await launchBrowser();
  const inputCodec = format === 'png' ? 'png' : 'mjpeg';
  const ff = spawn(
    ffmpegPath,
    [
      '-y',
      '-f', 'image2pipe',
      '-vcodec', inputCodec,
      '-framerate', String(fps),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', String(crf),
      '-profile:v', 'high',
      '-level:v', '5.2',
      '-pix_fmt', 'yuv420p',
      '-r', String(fps),
      '-video_track_timescale', '15360',
      '-g', String(fps),
      '-bf', '2',
      '-an',
      partPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  let stderrTail = '';
  ff.stderr.on('data', (d) => {
    stderrTail = (stderrTail + d.toString()).slice(-1200);
  });

  const ffExit = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg chunk ${chunk.id} exited with code ${code}: ${stderrTail}`));
    });
  });

  let framesSent = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.goto(`${url}/render.html?scale=${scale}`, { waitUntil: 'networkidle0' });
    await page.evaluate(() => window.__PELICAN_READY__);

    const shotOpts = format === 'png' ? { type: 'png' } : { type: 'jpeg', quality: 98 };
    for (let f = chunk.firstFrame; f <= chunk.lastFrame; f++) {
      const t = f / fps;
      await withTimeout(page.evaluate((time) => window.__renderAt(time), t), 20000, `renderAt(${t.toFixed(2)})`);
      const frameBuf = await withTimeout(page.screenshot(shotOpts), 20000, `screenshot(${t.toFixed(2)})`);
      if (!ff.stdin.write(frameBuf)) {
        await withTimeout(once(ff.stdin, 'drain'), 20000, `ffmpeg-drain(${chunk.id})`);
      }
      framesSent++;
      onFrameDone(1);
    }

    ff.stdin.end();
    await ffExit;
    await fs.rename(partPath, chunk.chunkPath);
  } catch (err) {
    try {
      ff.kill('SIGKILL');
    } catch (_) {}
    await fs.rm(partPath, { force: true });
    if (framesSent > 0) onFrameDone(-framesSent);
    throw err;
  } finally {
    await browser.close().catch(() => {});
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const width = Math.round(1920 * opts.scale);
  const height = Math.round(1080 * opts.scale);
  const firstFrame = Math.floor(opts.startSec * opts.fps);
  const lastFrame = Math.ceil(opts.endSec * opts.fps) - 1;
  const totalFrames = Math.max(1, lastFrame - firstFrame + 1);
  const framesPerChunk = Math.max(60, Math.round(opts.chunkSec * opts.fps));

  if (!(await fileExistsNonEmpty(opts.audioPath))) {
    await renderAudioWav({ outPath: opts.audioPath, sampleRate: 48000 });
  }

  await fs.mkdir(opts.chunkDir, { recursive: true });
  await fs.mkdir(path.dirname(opts.outPath), { recursive: true });

  const chunks = [];
  for (let f0 = firstFrame, id = 0; f0 <= lastFrame; f0 += framesPerChunk, id++) {
    const f1 = Math.min(lastFrame, f0 + framesPerChunk - 1);
    chunks.push({
      id,
      firstFrame: f0,
      lastFrame: f1,
      count: f1 - f0 + 1,
      chunkPath: path.join(opts.chunkDir, `chunk_${String(id).padStart(3, '0')}.mp4`),
    });
  }

  // Resume check: skip already-completed chunks
  let doneFrames = 0;
  const pending = [];
  for (const c of chunks) {
    if (await fileExistsNonEmpty(c.chunkPath)) {
      doneFrames += c.count;
    } else {
      pending.push(c);
    }
  }

  console.log(
    `\n=== 《鹈鹕测试》 Resumable 4K 60fps Film Render ===\n` +
      `Resolution: ${width}x${height} @ ${opts.fps}fps | ${totalFrames} frames across ${chunks.length} chunks (${pending.length} pending)\n` +
      `Workers: ${opts.workers} isolated Chrome instances | pipe=${opts.format} -> ${opts.outPath}\n`
  );

  const srv = await startServer(0);
  const tStart = performance.now();
  const initialDone = doneFrames;
  let lastLogged = doneFrames;

  const onFrameDone = (delta) => {
    doneFrames += delta;
    if (doneFrames - lastLogged >= 120 || doneFrames === totalFrames) {
      lastLogged = doneFrames;
      const elapsed = (performance.now() - tStart) / 1000;
      const renderedNow = Math.max(1, doneFrames - initialDone);
      const speed = renderedNow / Math.max(0.1, elapsed);
      const etaMin = (totalFrames - doneFrames) / Math.max(0.01, speed) / 60;
      console.log(
        `[${((doneFrames / totalFrames) * 100).toFixed(1).padStart(5)}%] ${doneFrames}/${totalFrames} frames | ` +
          `${speed.toFixed(2)} fps (${(1000 / speed).toFixed(0)} ms/f) | elapsed ${elapsed.toFixed(0)}s | ETA ${etaMin.toFixed(1)} min`
      );
    }
  };

  let cursor = 0;
  async function workerLoop(workerId) {
    while (true) {
      const idx = cursor++;
      if (idx >= pending.length) break;
      const chunk = pending[idx];
      let attempt = 0;
      while (attempt < 3) {
        attempt++;
        const ct0 = performance.now();
        try {
          await renderSingleChunk({
            url: srv.url,
            chunk,
            fps: opts.fps,
            scale: opts.scale,
            width,
            height,
            crf: opts.crf,
            format: opts.format,
            onFrameDone,
          });
          const sec = ((performance.now() - ct0) / 1000).toFixed(1);
          const st = await fs.stat(chunk.chunkPath);
          console.log(
            `  ✓ Chunk ${String(chunk.id).padStart(2, '0')}/${chunks.length - 1} (${chunk.count}f, ${(chunk.firstFrame / opts.fps).toFixed(1)}s-${((chunk.lastFrame + 1) / opts.fps).toFixed(1)}s) done in ${sec}s (${(st.size / 1024 / 1024).toFixed(1)} MB) [w${workerId}]`
          );
          break;
        } catch (err) {
          console.warn(`  ! Chunk ${chunk.id} attempt ${attempt} failed: ${err.message}`);
          if (attempt >= 3) throw err;
        }
      }
    }
  }

  try {
    const count = Math.min(opts.workers, Math.max(1, pending.length));
    if (pending.length > 0) {
      await Promise.all(Array.from({ length: count }, (_, i) => workerLoop(i)));
    }
  } finally {
    await srv.close();
  }

  // Losslessly concat all chunks + mux 48 kHz soundtrack WAV
  const concatListPath = path.join(opts.chunkDir, 'concat.txt');
  const concatText = chunks.map((c) => `file '${path.resolve(c.chunkPath)}'`).join('\n') + '\n';
  await fs.writeFile(concatListPath, concatText, 'utf8');

  const isPartial = opts.startSec > 0 || opts.endSec < TOTAL_DURATION;
  const muxArgs = ['-y', '-f', 'concat', '-safe', '0', '-i', concatListPath];
  if (isPartial) {
    muxArgs.push('-ss', String(opts.startSec), '-t', String(opts.endSec - opts.startSec), '-i', opts.audioPath);
  } else {
    muxArgs.push('-i', opts.audioPath);
  }
  muxArgs.push(
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '256k',
    '-ar', '48000',
    '-shortest',
    '-movflags', '+faststart',
    opts.outPath
  );

  console.log('\nMuxing all chunks + 48 kHz soundtrack into final 4K 60fps MP4...');
  await execFileAsync(ffmpegPath, muxArgs, { maxBuffer: 20 * 1024 * 1024 });

  if (!opts.keepChunks) {
    await fs.rm(opts.chunkDir, { recursive: true, force: true });
  }

  const stat = await fs.stat(opts.outPath);
  const totalSec = ((performance.now() - tStart) / 1000).toFixed(1);
  console.log(`\nDONE! ${opts.outPath} (${(stat.size / 1024 / 1024).toFixed(2)} MB) in ${totalSec}s`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
