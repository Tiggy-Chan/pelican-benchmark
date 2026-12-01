/**
 * 4K 30fps vs 60fps camera-panning comparison test (`tools/fps_test.mjs`).
 * Renders a 4.0-second high-motion panning slice (t = 4.6s -> 8.6s, spanning
 * Intro exit -> Picture Frame #1 crossing punch-in -> Scene 1 panning road)
 * at true 4K (3840x2160) in BOTH 30fps and 60fps, and encodes side-by-side MP4 clips.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { encodeMp4 } from './encode.mjs';
import { renderFrameSequence } from './render.mjs';

const startSec = 4.6;
const endSec = 8.6;
const baseDir = 'out/fps_test';

for (const fps of [30, 60]) {
  const framesDir = path.join(baseDir, `frames_${fps}`);
  const outMp4 = path.join(baseDir, `pan_4k_${fps}fps.mp4`);
  await fs.rm(framesDir, { recursive: true, force: true });

  console.log(`\n=== Rendering 4K ${fps}fps test (${startSec}s -> ${endSec}s) ===`);
  const renderRes = await renderFrameSequence({
    fps,
    scale: 2, // True 4K 3840x2160!
    startSec,
    endSec,
    workers: 4,
    outDir: framesDir,
  });

  const encRes = await encodeMp4({ framesDir, fps, outPath: outMp4, crf: 18 });
  const estFullMin = ((renderRes.msPerFrame * (137 * fps)) / 1000 / 60).toFixed(1);
  console.log(
    `Result [${fps}fps 4K]: ${renderRes.totalFrames} frames in ${(renderRes.totalMs / 1000).toFixed(1)}s ` +
      `(${renderRes.msPerFrame.toFixed(1)} ms/frame) | MP4 ${(encRes.bytes / 1024 / 1024).toFixed(2)} MB | ` +
      `Est. full 2:17 film render: ~${estFullMin} min`
  );
}
