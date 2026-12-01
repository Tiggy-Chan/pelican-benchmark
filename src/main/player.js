/**
 * Interactive Browser Preview Player (`src/main/player.js`).
 */

import { LiveAudioPlayer } from '../../audio/engine.js';
import { SCENES_END, SCENES_META, TOTAL_DURATION, clamp } from '../beat/timeline.js';
import { isBrushReady } from '../kit/index.js';
import { PelicanFilmRenderer } from './renderer.js';

function formatTime(sec) {
  const s = clamp(sec, 0, TOTAL_DURATION);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(2).padStart(5, '0')}`;
}

function describeBeat(beat) {
  if (beat.section === 'intro') return 'Intro · 纪录片开场';
  if (beat.section === 'outro') return 'Outro · 新闻发布会';
  const m = beat.sceneMeta;
  return `${String(m.index).padStart(2, '0')} ${m.cn} · ${m.era}`;
}

async function main() {
  const canvas = document.getElementById('stage');
  const btnPlay = document.getElementById('btn-play');
  const btnMute = document.getElementById('btn-mute');
  const scrubber = document.getElementById('scrubber');
  const timecode = document.getElementById('timecode');
  const eraLabel = document.getElementById('era-label');
  const sceneJump = document.getElementById('scene-jump');
  const resSelect = document.getElementById('res-select');
  const statusPill = document.getElementById('status-pill');
  const audio = new LiveAudioPlayer();

  // Populate quick jump menu
  const jumpItems = [
    { label: 'Intro · 开场 (0:00)', t: 0 },
    ...SCENES_META.map((m) => ({
      label: `${String(m.index).padStart(2, '0')} ${m.cn} (${formatTime(m.startT).slice(0, 5)})`,
      t: m.startT + 0.05,
    })),
    { label: 'Outro · 新闻发布会 (2:05)', t: SCENES_END + 0.05 },
  ];
  for (const item of jumpItems) {
    const opt = document.createElement('option');
    opt.value = String(item.t);
    opt.textContent = item.label;
    sceneJump.appendChild(opt);
  }

  const params = new URLSearchParams(window.location.search);
  const initialScale = Number(params.get('scale')) === 2 ? 2 : 1;
  resSelect.value = String(initialScale);

  const renderer = new PelicanFilmRenderer(canvas, { renderScale: initialScale });
  await renderer.init();

  let currentT = clamp(Number(params.get('t')) || 0, 0, TOTAL_DURATION);
  let playing = false;
  let lastWallMs = 0;

  function syncSliderVisual() {
    scrubber.value = currentT.toFixed(2);
    scrubber.style.setProperty('--attr-min', scrubber.min || '0');
    scrubber.style.setProperty('--attr-max', scrubber.max || String(TOTAL_DURATION));
    scrubber.style.setProperty('--control-value', scrubber.value);
    scrubber.setAttribute('aria-valuetext', formatTime(currentT));
  }

  function drawFrame() {
    const beat = renderer.renderAt(currentT);
    syncSliderVisual();
    timecode.textContent = `${formatTime(currentT)} / ${formatTime(TOTAL_DURATION)}`;
    eraLabel.textContent = describeBeat(beat);
    if (document.activeElement !== sceneJump) {
      const targetIdx =
        beat.section === 'intro' ? 0 : beat.section === 'outro' ? SCENES_META.length + 1 : beat.sceneIndex + 1;
      if (sceneJump.selectedIndex !== targetIdx) {
        sceneJump.selectedIndex = targetIdx;
      }
    }
  }

  async function setPlaying(next) {
    playing = next;
    btnPlay.textContent = playing ? '⏸ 暂停' : '▶ 播放';
    if (playing) {
      if (currentT >= TOTAL_DURATION - 0.02) currentT = 0;
      lastWallMs = performance.now();
      await audio.start(currentT);
      if (playing) {
        lastWallMs = performance.now();
        requestAnimationFrame(tick);
      }
    } else {
      audio.stop();
    }
  }

  function tick(nowMs) {
    if (!playing) return;
    if (audio.playing) {
      currentT = audio.getFilmTime();
    } else {
      const dt = Math.min(0.1, (nowMs - lastWallMs) / 1000);
      currentT += dt;
    }
    lastWallMs = nowMs;
    if (currentT >= TOTAL_DURATION) {
      currentT = TOTAL_DURATION;
      drawFrame();
      setPlaying(false);
      return;
    }
    drawFrame();
    requestAnimationFrame(tick);
  }

  btnPlay.addEventListener('click', () => setPlaying(!playing));

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      const nextMuted = !audio.muted;
      audio.setMuted(nextMuted);
      btnMute.textContent = nextMuted ? '🔇 静音' : '🔊 声音';
    });
  }

  scrubber.addEventListener('input', () => {
    currentT = clamp(Number(scrubber.value), 0, TOTAL_DURATION);
    drawFrame();
    if (playing) {
      audio.start(currentT);
    }
  });

  sceneJump.addEventListener('change', () => {
    currentT = clamp(Number(sceneJump.value), 0, TOTAL_DURATION);
    drawFrame();
    if (playing) {
      audio.start(currentT);
    }
  });

  resSelect.addEventListener('change', () => {
    const scale = Number(resSelect.value) === 2 ? 2 : 1;
    renderer.setRenderScale(scale);
    drawFrame();
    statusPill.textContent = `${scale === 2 ? '4K (3840×2160)' : '1080p'} · p5.brush ${isBrushReady() ? 'ON' : '2D'}`;
    statusPill.classList.remove('hidden');
    setTimeout(() => statusPill.classList.add('hidden'), 1800);
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;
    if (e.code === 'Space') {
      e.preventDefault();
      setPlaying(!playing);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      setPlaying(false);
      currentT = clamp(currentT + (e.shiftKey ? 2.0 : 1 / 30), 0, TOTAL_DURATION);
      drawFrame();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      setPlaying(false);
      currentT = clamp(currentT - (e.shiftKey ? 2.0 : 1 / 30), 0, TOTAL_DURATION);
      drawFrame();
    }
  });

  statusPill.textContent = `${initialScale === 2 ? '4K (3840×2160)' : '1080p'} · p5.brush ${isBrushReady() ? 'ON' : '2D'}`;
  drawFrame();
  setTimeout(() => statusPill.classList.add('hidden'), 2400);
}

main();
