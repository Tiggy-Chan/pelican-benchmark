/**
 * p5.js (WEBGL) + p5.brush v3 bridge.
 * Maintains a SINGLE pooled WebGL surface sized to 1000x1000 logical units
 * (2000x2000 physical pixels at 4K renderScale=2) so scenes never exhaust browser
 * WebGL context limits, and exposes deterministic `paintBrush` & `bakeBrush` APIs
 * in intuitive top-left [0..1000] x [0..1000] coordinates.
 */

import { createCanvas } from './cache.js';
import { hashString } from './prng.js';

const brushBakeCache = new Map();
const MAX_BRUSH_CACHE = 80;

let p5Instance = null;
let brushApi = null;
let currentDensity = 1;
let isAvailable = false;
let initPromise = null;

function registerCustomBrushes(brush) {
  // Custom dry-brush "飞白" (flying-white ink bristle)
  try {
    brush.add('ink_feibai', {
      type: 'default',
      weight: 4.5,
      scatter: 4.2,
      sharpness: 0.45,
      grain: 6,
      opacity: 195,
      spacing: 0.35,
      pressure: [1.3, 0.9, 0.35],
      rotate: 'natural',
      noise: 0.35,
    });

    // Soft broad ink wash brush
    brush.add('ink_wash', {
      type: 'default',
      weight: 9.0,
      scatter: 5.5,
      sharpness: 0.18,
      grain: 12,
      opacity: 72,
      spacing: 0.25,
      pressure: [0.8, 1.4, 0.7],
      rotate: 'natural',
      noise: 0.25,
    });

    // Crisp Tang baimiao iron-wire/orchid-leaf ink line
    brush.add('ink_baimiao', {
      type: 'default',
      weight: 1.5,
      scatter: 0.35,
      sharpness: 0.85,
      grain: 28,
      opacity: 235,
      spacing: 0.14,
      pressure: [0.65, 1.3, 0.55],
      rotate: 'natural',
      noise: 0.12,
    });

    // Dry mineral ochre chalk for Saharan rock art
    brush.add('mineral_ochre', {
      type: 'default',
      weight: 6.2,
      scatter: 3.6,
      sharpness: 0.32,
      grain: 7,
      opacity: 185,
      spacing: 0.3,
      pressure: [0.9, 1.25, 0.8],
      rotate: 'random',
      noise: 0.42,
    });

    // Thick expressive oil impasto for Van Gogh / Munch
    brush.add('oil_impasto', {
      type: 'marker',
      weight: 7.0,
      scatter: 1.1,
      opacity: 225,
      spacing: 0.22,
      pressure: [0.9, 1.15, 0.85],
      nib: { angle: 28, thickness: 0.38 },
      rotate: 'natural',
      markerTip: false,
      noise: 0.2,
    });
  } catch (err) {
    console.warn('[kit/brush] Failed registering custom brushes:', err);
  }
}

export function initBrushEngine(renderScale = 1) {
  if (initPromise) return initPromise;

  initPromise = new Promise((resolve) => {
    const P5Ctor = window.p5;
    const brush = window.brush;
    if (!P5Ctor || !brush) {
      console.warn('[kit/brush] window.p5 or window.brush not found; running 2D-only fallback.');
      isAvailable = false;
      resolve(false);
      return;
    }

    currentDensity = Math.max(1, Math.min(2, renderScale));
    const host = document.createElement('div');
    host.id = 'p5-brush-host';
    host.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;width:1000px;height:1000px;overflow:hidden;pointer-events:none;opacity:0;';
    document.body.appendChild(host);

    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      isAvailable = ok;
      resolve(ok);
    };

    try {
      P5Ctor.disableFriendlyErrors = true;
      new P5Ctor((p) => {
        p5Instance = p;
        brushApi = brush;
        if (typeof brush.instance === 'function') {
          brush.instance(p);
        }

        p.setup = () => {
          try {
            p.pixelDensity(currentDensity);
            p.createCanvas(1000, 1000, p.WEBGL);
            p.noLoop();
            if (typeof brush.load === 'function') {
              brush.load();
            }
            if (typeof brush.scaleBrushes === 'function') {
              brush.scaleBrushes(2.2);
            }
            registerCustomBrushes(brush);
            p.clear();
            finish(true);
          } catch (err) {
            console.warn('[kit/brush] WEBGL setup failed:', err);
            finish(false);
          }
        };

        p.draw = () => {
          // Rendered strictly on-demand via paintBrush()
        };
      }, host);
    } catch (err) {
      console.warn('[kit/brush] p5 instantiation failed:', err);
      finish(false);
    }

    // Safety timeout so app never hangs if WebGL fails silently
    setTimeout(() => finish(isAvailable), 2500);
  });

  return initPromise;
}

export function isBrushReady() {
  return isAvailable && !!p5Instance && !!brushApi;
}

export function setBrushDensity(renderScale) {
  const target = Math.max(1, Math.min(2, renderScale));
  if (!isBrushReady() || target === currentDensity) return;
  currentDensity = target;
  try {
    p5Instance.pixelDensity(target);
    p5Instance.resizeCanvas(1000, 1000, false);
    brushBakeCache.clear();
  } catch (err) {
    console.warn('[kit/brush] resize failed:', err);
  }
}

/**
 * Draw into the shared 1000x1000 WebGL p5.brush surface using top-left [0..1000] coordinates.
 * Returns the HTMLCanvasElement backing the WebGL surface (valid until next paintBrush call).
 */
export function paintBrush(seed, drawFn, opts = {}) {
  if (!isBrushReady()) return null;

  const p = p5Instance;
  const brush = brushApi;
  const numericSeed = typeof seed === 'string' ? hashString(seed) : seed >>> 0;

  p.randomSeed(numericSeed);
  p.noiseSeed(numericSeed);
  if (typeof brush.seed === 'function') {
    brush.seed(numericSeed);
  }

  p.push();
  p.resetMatrix();
  // Flush any previously queued p5.brush strokes before clearing so strokes never leak across scenes
  if (typeof brush.load === 'function') {
    brush.load();
  }
  if (opts.clearColor) {
    p.background(opts.clearColor);
  } else {
    p.clear();
  }

  // Shift origin from WebGL center to intuitive top-left (0, 0) -> (1000, 1000)
  p.translate(-500, -500);

  // Reset brush states defensively so scenes never leak state into each other
  try {
    brush.noField();
    brush.noClip();
    brush.noFill();
    brush.noHatch();
    if (typeof brush.noWash === 'function') brush.noWash();
    brush.noStroke();
  } catch (_) {}

  drawFn(brush, p);

  if (typeof brush.render === 'function') {
    brush.render();
  }
  if (typeof brush.load === 'function') {
    brush.load();
  }
  p.pop();

  return p.canvas;
}

/**
 * Paint once with p5.brush and snapshot into a cached 2D canvas so per-frame
 * rendering blits in <0.5ms.
 */
export function bakeBrush(key, seed, renderScale, drawFn, opts = {}) {
  if (!isBrushReady()) return null;
  setBrushDensity(renderScale);

  const fullKey = `${key}@s${currentDensity}`;
  if (brushBakeCache.has(fullKey)) {
    const cached = brushBakeCache.get(fullKey);
    brushBakeCache.delete(fullKey);
    brushBakeCache.set(fullKey, cached);
    return cached;
  }

  const glCanvas = paintBrush(seed, drawFn, opts);
  if (!glCanvas) return null;

  const snap = createCanvas(glCanvas.width, glCanvas.height);
  const ctx = snap.getContext('2d');
  ctx.drawImage(glCanvas, 0, 0);

  brushBakeCache.set(fullKey, snap);
  if (brushBakeCache.size > MAX_BRUSH_CACHE) {
    const oldest = brushBakeCache.keys().next().value;
    brushBakeCache.delete(oldest);
  }
  return snap;
}
