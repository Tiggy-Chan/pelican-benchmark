/**
 * MP4 encoder wrapping `ffmpeg-static` (`tools/encode.mjs`).
 *
 * Usage:
 *   node tools/encode.mjs --frames out/frames --fps 30 --out out/pelican_4k.mp4 [--audio out/soundtrack.wav] [--crf 18]
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

export async function encodeMp4({ framesDir, fps = 30, outPath, audioPath = null, crf = 18 }) {
  if (!ffmpegPath) throw new Error('ffmpeg-static binary not found.');
  await fs.mkdir(path.dirname(outPath), { recursive: true });

  const inputPattern = path.join(framesDir, 'frame_%06d.png');
  const args = ['-y', '-framerate', String(fps), '-i', inputPattern];

  if (audioPath) {
    args.push('-i', audioPath, '-c:a', 'aac', '-b:a', '256k', '-shortest');
  }

  args.push(
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    String(crf),
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    outPath
  );

  await execFileAsync(ffmpegPath, args, { maxBuffer: 20 * 1024 * 1024 });
  const stat = await fs.stat(outPath);
  return { outPath, bytes: stat.size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opts = { framesDir: 'out/frames', fps: 30, outPath: 'out/pelican_4k.mp4', audioPath: null, crf: 18 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--frames') opts.framesDir = argv[++i];
    else if (a === '--fps') opts.fps = Number(argv[++i]);
    else if (a === '--out') opts.outPath = argv[++i];
    else if (a === '--audio') opts.audioPath = argv[++i];
    else if (a === '--crf') opts.crf = Number(argv[++i]);
  }
  const res = await encodeMp4(opts);
  console.log(`Encoded ${res.outPath} (${(res.bytes / 1024 / 1024).toFixed(2)} MB)`);
}
