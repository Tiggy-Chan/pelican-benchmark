/**
 * Clean Headless Render Page controller (`src/main/renderPage.js`).
 * Driven by Puppeteer tools (`shot.mjs`, `sheet.mjs`, `render.mjs`, `fps_test.mjs`).
 */

import { isBrushReady } from '../kit/index.js';
import { applySceneOverridesFromUrl } from '../scenes/registry.js';
import { PelicanFilmRenderer } from './renderer.js';

const params = new URLSearchParams(window.location.search);
const scale = Number(params.get('scale')) || 2; // Default 4K (3840x2160)
const canvas = document.getElementById('stage');
const renderer = new PelicanFilmRenderer(canvas, { renderScale: scale });

window.__PELICAN_READY__ = (async () => {
  await applySceneOverridesFromUrl();
  await renderer.init();
  await document.fonts.ready;
  window.__renderAt = (t) => {
    const beat = renderer.renderAt(t);
    return {
      t: beat.t,
      section: beat.section,
      sceneIndex: beat.sceneIndex,
      width: canvas.width,
      height: canvas.height,
      brushReady: isBrushReady(),
    };
  };
  // Render initial t if supplied via query string
  if (params.has('t')) {
    window.__renderAt(Number(params.get('t')) || 0);
  }
  return {
    width: canvas.width,
    height: canvas.height,
    brushReady: isBrushReady(),
  };
})();
