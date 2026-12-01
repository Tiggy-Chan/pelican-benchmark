/**
 * Offline Procedural Web Audio WAV Exporter (`tools/render_audio.mjs`).
 * Renders the full 137.0 s (2:17) 48 kHz 16-bit stereo soundtrack via OfflineAudioContext
 * inside headless Chrome so offline MP4 audio and live browser preview are 100% bit-identical.
 *
 * Usage:
 *   node tools/render_audio.mjs [--out out/soundtrack.wav] [--sr 48000]
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from './chrome.mjs';
import { startServer } from './serve.mjs';

export async function renderAudioWav({ outPath = 'out/soundtrack.wav', sampleRate = 48000 } = {}) {
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  const srv = await startServer(0);
  const browser = await launchBrowser();

  const t0 = performance.now();
  try {
    const page = await browser.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') console.error('[audio-browser]', m.text());
    });
    page.on('pageerror', (e) => console.error('[audio-pageerror]', e));

    await page.goto(`${srv.url}/render_audio.html`, { waitUntil: 'networkidle0' });
    console.log(`Rendering 137.0s procedural soundtrack via OfflineAudioContext @ ${sampleRate} Hz...`);

    const res = await page.evaluate((sr) => window.__RENDER_AUDIO__(sr), sampleRate);
    const buf = Buffer.from(res.base64, 'base64');
    await fs.writeFile(outPath, buf);

    const sec = ((performance.now() - t0) / 1000).toFixed(1);
    console.log(
      `Saved ${outPath} (${(buf.length / 1024 / 1024).toFixed(2)} MB) | ` +
        `duration=${res.duration.toFixed(2)}s | peak=${res.peakDb.toFixed(1)} dBFS | ` +
        `RMS=${res.rmsDb.toFixed(1)} dBFS | rendered in ${sec}s`
    );
    return { outPath, bytes: buf.length, ...res };
  } finally {
    await browser.close();
    await srv.close();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  let outPath = 'out/soundtrack.wav';
  let sampleRate = 48000;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out' && argv[i + 1]) outPath = argv[++i];
    else if (argv[i] === '--sr' && argv[i + 1]) sampleRate = Number(argv[++i]) || 48000;
  }
  await renderAudioWav({ outPath, sampleRate });
}
