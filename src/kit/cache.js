/**
 * Resolution-aware deterministic offscreen canvas cache (kit.bake).
 * Automatically renders backing pixels at `renderScale` (e.g., 2x for 4K) while
 * exposing logical pixel coordinates to callers.
 */

const MAX_CACHE_ENTRIES = 120;
const cacheMap = new Map();

export function createCanvas(pixelW, pixelH) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(pixelW));
  canvas.height = Math.max(1, Math.round(pixelH));
  return canvas;
}

export function clearBakeCache() {
  cacheMap.clear();
}

export function bakeLayer(key, logicalW, logicalH, renderScale, drawFn) {
  const fullKey = `${key}@s${renderScale}@${logicalW}x${logicalH}`;
  if (cacheMap.has(fullKey)) {
    const existing = cacheMap.get(fullKey);
    // Refresh LRU order
    cacheMap.delete(fullKey);
    cacheMap.set(fullKey, existing);
    return existing;
  }

  const canvas = createCanvas(logicalW * renderScale, logicalH * renderScale);
  const ctx = canvas.getContext('2d');
  ctx.save();
  ctx.scale(renderScale, renderScale);
  drawFn(ctx, logicalW, logicalH);
  ctx.restore();

  cacheMap.set(fullKey, canvas);
  if (cacheMap.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cacheMap.keys().next().value;
    cacheMap.delete(oldestKey);
  }
  return canvas;
}
