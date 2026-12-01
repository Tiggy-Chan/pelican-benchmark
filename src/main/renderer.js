/**
 * Master pure-function frame renderer `renderAt(t)` (`src/main/renderer.js`).
 *
 * Orchestrates:
 * - Intro (0.0 – 5.0 s) with seamless roll into Gallery Strip
 * - Continuous 20-era Gallery Strip (5.0 – 125.0 s):
 *   - Draws visible 1000x1000 panels along the horizontal road using a small pooled
 *     buffer set (native 2000x2000 backing pixels at 4K renderScale=2)
 *   - Clips the pelican across adjacent panels so crossing a picture frame on the strong beat
 *     transforms the pelican from beak to tail across the physical frame molding
 *   - Subtle rhythmic camera punch-in on every frame crossing
 *   - Era-specific camera hooks: Scene 5 (Song zoom-in), Scene 14->15 (electrified shadow),
 *     Scene 19 (9:16 vertical collapse with black pillarboxes)
 * - Outro (125.0 – 137.0 s): 7x3 gallery exhibition wall pull-out + Press Conference Cell 21
 */

import {
  FRAME_THICKNESS,
  INTRO_DURATION,
  PANEL_PITCH,
  PANEL_SIZE,
  ROAD_Y,
  SCENES_END,
  SCENES_META,
  SCENE_COUNT,
  STAGE_H,
  STAGE_W,
  clamp,
  easeInOutCubic,
  getBeatState,
  getPelicanWorldX,
  lerp,
  smoothstep,
} from '../beat/timeline.js';
import {
  bakeLayer,
  createCanvas,
  drawPaperTexture,
  drawPictureFrame,
  initBrushEngine,
  setBrushDensity,
} from '../kit/index.js';
import { computePelicanPose, drawPelicanBike } from '../rig/pelicanRig.js';
import { renderIntro } from '../scenes/intro.js';
import { renderOutro } from '../scenes/outro.js';
import { getScene } from '../scenes/registry.js';

export class PelicanFilmRenderer {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.renderScale = opts.renderScale || 1; // 1 = 1920x1080, 2 = 3840x2160 (4K)
    this.panelBuffers = [];
    this.heroTileCache = new Map();
    this.readyPromise = null;

    this._resizeBacking();
  }

  async init() {
    if (!this.readyPromise) {
      this.readyPromise = initBrushEngine(this.renderScale);
    }
    await this.readyPromise;
    return this;
  }

  setRenderScale(scale) {
    const next = clamp(scale, 0.5, 2);
    if (next === this.renderScale) return;
    this.renderScale = next;
    this.heroTileCache.clear();
    this.panelBuffers = [];
    setBrushDensity(next);
    this._resizeBacking();
  }

  _resizeBacking() {
    this.canvas.width = Math.round(STAGE_W * this.renderScale);
    this.canvas.height = Math.round(STAGE_H * this.renderScale);
  }

  _getPanelBuffer(slot, pixelSize = Math.round(PANEL_SIZE * this.renderScale)) {
    const px = Math.max(100, Math.round(pixelSize));
    while (this.panelBuffers.length <= slot) {
      this.panelBuffers.push(createCanvas(px, px));
    }
    const buf = this.panelBuffers[slot];
    if (buf.width !== px || buf.height !== px) {
      buf.width = px;
      buf.height = px;
    }
    return buf;
  }

  /**
   * Render a frozen iconic hero frame of scene `idx` once for the Outro 7x3 exhibition wall.
   */
  _getSceneHeroTile(idx, renderScale) {
    const key = `${idx}@${renderScale}`;
    if (this.heroTileCache.has(key)) {
      return this.heroTileCache.get(key);
    }

    const meta = SCENES_META[idx];
    const scene = getScene(idx);
    const tilePx = Math.round(520 * Math.min(2, renderScale));
    const tileCanvas = createCanvas(tilePx, tilePx);
    const tctx = tileCanvas.getContext('2d');

    const heroGlobalT = meta.startT + meta.heroT;
    const heroBeat = getBeatState(heroGlobalT);
    const heroWorldX = getPelicanWorldX(heroGlobalT);

    tctx.save();
    tctx.scale(tilePx / PANEL_SIZE, tilePx / PANEL_SIZE);
    scene.render(tctx, {
      meta,
      beat: heroBeat,
      globalT: heroGlobalT,
      localT: meta.heroT,
      pelicanLocalX: heroWorldX - meta.worldX0,
      pelicanWorldX: heroWorldX,
      renderScale,
      isHeroTile: true,
    });
    tctx.restore();

    this.heroTileCache.set(key, tileCanvas);
    return tileCanvas;
  }

  /**
   * Compute gallery camera transform (world X, world Y, zoom) plus optional special
   * viewport modifiers (Song zoom-in, Short-Video 9:16 pillarboxes, 14->15 electric pulse).
   */
  _computeCamera(beat, pelicanWorldX) {
    const t = beat.t;

    // Base vertical center of 1000x1000 panels is y = 500
    let camX = pelicanWorldX + 40;
    let camY = PANEL_SIZE * 0.5;

    // Subtle punch-in pulse on every picture frame crossing (lands on strong beat!)
    let camZoom = 1.0 + beat.framePulse * 0.042;

    // Intro entry ramp (t = 4.2 -> 5.0s): slide smoothly from intro into gallery frame 1
    if (t < INTRO_DURATION) {
      const leadIn = smoothstep(4.0, INTRO_DURATION, t);
      camX = lerp(-240, pelicanWorldX + 40, leadIn);
    }

    // Scene 5 (Song monumental landscape, index 4): bar 2 camera zoom-in to spot the tiny pelican!
    if (beat.section === 'scenes' && beat.sceneIndex === 4) {
      const lt = beat.localT;
      const zoomIn = smoothstep(1.25, 2.35, lt) * (1 - smoothstep(4.25, 5.45, lt));
      const z = easeInOutCubic(zoomIn);
      camZoom = lerp(camZoom, 2.45, z);
      camX = lerp(camX, pelicanWorldX + 12, z);
      camY = lerp(camY, ROAD_Y - 34, z);
    }

    // Scene 19 (Vertical Short Video, index 18): collapse cleanly to 9:16 vertical viewport!
    let verticalMask = 0;
    if (beat.section === 'scenes' && beat.sceneIndex === 18) {
      const lt = beat.localT;
      verticalMask = smoothstep(0.06, 0.42, lt) * (1 - smoothstep(5.6, 5.95, lt));
      const meta19 = SCENES_META[18];
      camX = lerp(camX, meta19.worldX0 + PANEL_SIZE * 0.5, verticalMask);
      camZoom = lerp(camZoom, 1.08, verticalMask);
    }

    // Special 14 -> 15 electrified shadow transition (crossing at t = 89.0 s)
    let electricPulse = 0;
    const cross1415 = SCENES_META[14].startT; // 89.0 s
    const dt15 = Math.abs(t - cross1415);
    if (dt15 < 0.65) {
      electricPulse = Math.pow(1 - dt15 / 0.65, 1.8);
    }

    return { camX, camY, camZoom, verticalMask, electricPulse };
  }

  /**
   * Render the continuous gallery strip (used from t = 4.0s through 125.0s).
   */
  _renderGalleryStrip(ctx, beat) {
    const t = beat.t;
    const pelicanWorldX = getPelicanWorldX(t);
    const { camX, camY, camZoom, verticalMask, electricPulse } = this._computeCamera(
      beat,
      pelicanWorldX
    );

    // Subtle dark museum gallery wall behind frames
    const wall = bakeLayer('gallery_strip_wall', STAGE_W, STAGE_H, this.renderScale, (wctx, w, h) => {
      drawPaperTexture(wctx, w, h, {
        seed: 'gallery_strip_bg',
        baseColor: '#1f1d1a',
        warmTint: '#2e2923',
        fiberCount: 110,
        speckCount: 240,
        vignette: 0.32,
      });
    });
    ctx.drawImage(wall, 0, 0, STAGE_W, STAGE_H);

    // Apply gallery camera transform
    ctx.save();
    ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);

    // Compute visible world X range
    const halfViewW = (STAGE_W * 0.5) / camZoom + 140;
    const minWorldX = camX - halfViewW;
    const maxWorldX = camX + halfViewW;

    // Pre-Frame-1 approach road (so during t = 4.2..5.0s the pelican rides cleanly onto Frame #1!)
    if (minWorldX < 0) {
      ctx.save();
      ctx.fillStyle = '#efe6d2';
      ctx.fillRect(-1024, 0, 1000, PANEL_SIZE);
      ctx.strokeStyle = 'rgba(72, 56, 38, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-1024, ROAD_Y);
      ctx.lineTo(-FRAME_THICKNESS, ROAD_Y);
      ctx.stroke();

      // Draw pelican approaching Frame #1 on paper sketch road
      const approachPose = computePelicanPose(t, { scale: 1.24 });
      ctx.beginPath();
      ctx.rect(-1024, 0, 1000, PANEL_SIZE);
      ctx.clip();
      drawPelicanBike(ctx, approachPose, pelicanWorldX, ROAD_Y, {
        sketchMode: true,
        bodyFill: '#efe6d2',
        outlineColor: '#362a1d',
        lineWidth: 2.3,
        shadowAlpha: 0.14,
      });
      ctx.restore();
    }

    // Determine visible era panels (at most 3 panels simultaneously -> fast & lean!)
    const firstIdx = clamp(Math.floor(minWorldX / PANEL_PITCH), 0, SCENE_COUNT - 1);
    const lastIdx = clamp(Math.floor(maxWorldX / PANEL_PITCH), 0, SCENE_COUNT - 1);

    let bufferSlot = 0;
    for (let idx = firstIdx; idx <= lastIdx; idx++) {
      const meta = SCENES_META[idx];
      const scene = getScene(idx);
      // Supersample zoomed-in active panel (e.g., Scene 5 Song 2.45x zoom) to stay native-4K crisp
      const isActiveZoomed = beat.section === 'scenes' && beat.sceneIndex === idx && camZoom > 1.3;
      const effectiveScale = isActiveZoomed
        ? Math.min(4.0, this.renderScale * Math.min(2.0, camZoom))
        : this.renderScale;
      const buf = this._getPanelBuffer(bufferSlot++, Math.round(PANEL_SIZE * effectiveScale));
      const pctx = buf.getContext('2d');

      // Local scene time clamped sensibly for neighboring peeking panels
      const rawLocalT = t - meta.startT;
      const localT = clamp(rawLocalT, 0, 6.0);
      const pelicanLocalX = pelicanWorldX - meta.worldX0;

      pctx.save();
      pctx.setTransform(1, 0, 0, 1, 0, 0);
      pctx.clearRect(0, 0, buf.width, buf.height);
      pctx.scale(effectiveScale, effectiveScale);

      // Render era scene strictly inside its [0..1000] x [0..1000] panel buffer
      scene.render(pctx, {
        meta,
        beat,
        globalT: t,
        localT,
        rawLocalT,
        pelicanLocalX,
        pelicanWorldX,
        renderScale: this.renderScale,
        effectiveScale,
        camZoom,
        electricPulse: idx === 13 || idx === 14 ? electricPulse : 0,
        isHeroTile: false,
      });

      pctx.restore();

      // Blit panel buffer onto gallery strip at [worldX0, 0]
      ctx.drawImage(buf, meta.worldX0, 0, PANEL_SIZE, PANEL_SIZE);

      // Draw physical picture frame around each panel
      drawPictureFrame(ctx, meta.worldX0, 0, meta.frameStyle, {
        electricGlow: idx === 14 ? electricPulse : 0,
      });
    }

    // Special 14->15 electric spark arcs leaping across Frame #15 seam on strong beat!
    if (electricPulse > 0.02) {
      const seamX = SCENES_META[14].worldX0 - FRAME_THICKNESS * 0.5;
      ctx.save();
      ctx.strokeStyle = '#6bff9a';
      ctx.shadowColor = '#2eff72';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = electricPulse;
      for (let k = 0; k < 5; k++) {
        const y0 = ROAD_Y - 190 + k * 42;
        ctx.beginPath();
        ctx.moveTo(seamX - 38 * electricPulse, y0);
        ctx.lineTo(seamX - 6, y0 + Math.sin(t * 48 + k * 2.1) * 16);
        ctx.lineTo(seamX + 42 * electricPulse, y0 + Math.cos(t * 53 + k) * 14);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();

    // Scene 19: 9:16 vertical short-video pillarbox mask (607.5 x 1080 centered!)
    if (verticalMask > 0.005) {
      const targetSlotW = STAGE_H * (9 / 16); // 607.5 logical units -> 1215 px @ 4K
      const curW = lerp(STAGE_W, targetSlotW, verticalMask);
      const sideBarW = (STAGE_W - curW) * 0.5;
      ctx.save();
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, sideBarW + 1, STAGE_H);
      ctx.fillRect(STAGE_W - sideBarW - 1, 0, sideBarW + 1, STAGE_H);

      // Crisp subtle phone-frame vertical hairline
      ctx.strokeStyle = `rgba(255, 255, 255, ${(verticalMask * 0.16).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sideBarW, 0);
      ctx.lineTo(sideBarW, STAGE_H);
      ctx.moveTo(STAGE_W - sideBarW, 0);
      ctx.lineTo(STAGE_W - sideBarW, STAGE_H);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Pure-function entry point: draws the exact complete frame for time `t` (seconds).
   */
  renderAt(t) {
    const beat = getBeatState(t);
    const ctx = this.ctx;

    ctx.save();
    ctx.setTransform(this.renderScale, 0, 0, this.renderScale, 0, 0);

    if (beat.t < INTRO_DURATION) {
      // During final 0.8s of Intro, reveal the continuous gallery strip underneath as Intro fades out
      if (beat.t >= 4.0) {
        this._renderGalleryStrip(ctx, beat);
      }
      renderIntro(ctx, beat, this.renderScale);
    } else if (beat.t < SCENES_END) {
      this._renderGalleryStrip(ctx, beat);
    } else {
      renderOutro(ctx, beat, this.renderScale, (idx, scale) => this._getSceneHeroTile(idx, scale));
    }

    ctx.restore();
    return beat;
  }
}
