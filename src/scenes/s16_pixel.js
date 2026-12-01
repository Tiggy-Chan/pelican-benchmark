/**
 * Scene 16: 8-bit 像素游戏 · 8-bit Pixel Platformer (1980s)
 * Time span: 95.0 – 101.0 s (3 bars @ 120 BPM)
 *
 * 100% original fictional 1980s side-scrolling platformer ("PELICAN RUN · STAGE 16-1"):
 * - Rendered onto a native 250x250 pixel framebuffer with a strict 14-color palette,
 *   integer rasterization, Bayer dithering, and automatic 1px black sprite outlines,
 *   then nearest-neighbor upscaled 4x (imageSmoothingEnabled = false) to 1000x1000.
 * - All internal sprite, wheel, coin, cloud, and FX motion is quantized to 12fps while
 *   the gallery camera glides smoothly at 60fps.
 * - Bar 2 gag: Pixel pelican launches off the cliff edge in a parabolic wheelie jump over
 *   a deep blue-black pit, gulps 3 spinning golden hexagonal star-coins mid-air (updating
 *   the live pixel HUD), and pops a blinking bright-green "1UP" banner right on beat 3.0s!
 */

import {
  PANEL_SIZE,
  ROAD_Y,
  SCENES_META,
  clamp,
  quantizeTime,
} from '../beat/timeline.js';
import { createCanvas, createRng } from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[15];

// Native 8-bit pixel grid (4x integer upscale -> 1000x1000 logical, 8x at 4K)
const PIX_W = 250;
const PIX_H = 250;
const PIX_SCALE = PANEL_SIZE / PIX_W; // 4
const ROAD_PIX_Y = Math.floor(ROAD_Y / PIX_SCALE); // 197 (spans logical y = 788..792 straddling ROAD_Y = 790)

// Treacherous bottomless pit bounds in 250x250 pixel space (x = 400..528 in 1000-space)
// PIT_L = 100 gives 10 exact intact 10x10 terracotta blocks on the left cliff!
const PIT_L = 100;
const PIT_R = 132;

// Jump kinematics window (evaluated with 12fps quantized animLocalT)
const JUMP_START = 1.94;
const JUMP_END = 3.6;
const JUMP_DUR = JUMP_END - JUMP_START;
const JUMP_HEIGHT = 128; // logical units (-32 native pixels)

// 3 spinning hexagonal star-coins arched symmetrically above the pit (center px = 116)
const COINS = [
  { px: 104, py: 126, collectT: 2.36, points: 100 },
  { px: 118, py: 111, collectT: 2.68, points: 100 },
  { px: 132, py: 118, collectT: 3.0, points: 1000, isOneUp: true },
];

// Strict 14-color classic 8-bit palette (index 0 = transparent for sprites)
const C = {
  NONE: 0,
  SKY: 1,       // #5090f0
  SKY_LT: 2,    // #7cb4fc
  SKY_DK: 3,    // #2450a8
  WHITE: 4,     // #fcfcfc
  ICE: 5,       // #b8d8f8
  GRASS: 6,     // #38b040
  GRASS_DK: 7,  // #186828
  UP_GREEN: 8,  // #40f068
  ORANGE: 9,    // #e88038
  BRICK: 10,    // #c85820
  BRICK_DK: 11, // #782808
  GOLD: 12,     // #f8d830
  RED: 13,      // #e03028
  INK: 14,      // #101018
};

const PALETTE_RGB = [
  [0, 0, 0, 0],
  [0x50, 0x90, 0xf0, 255], // SKY
  [0x7c, 0xb4, 0xfc, 255], // SKY_LT
  [0x24, 0x50, 0xa8, 255], // SKY_DK
  [0xfc, 0xfc, 0xfc, 255], // WHITE
  [0xb8, 0xd8, 0xf8, 255], // ICE
  [0x38, 0xb0, 0x40, 255], // GRASS
  [0x18, 0x68, 0x28, 255], // GRASS_DK
  [0x40, 0xf0, 0x68, 255], // UP_GREEN
  [0xe8, 0x80, 0x38, 255], // ORANGE
  [0xc8, 0x58, 0x20, 255], // BRICK
  [0x78, 0x28, 0x08, 255], // BRICK_DK
  [0xf8, 0xd8, 0x30, 255], // GOLD
  [0xe0, 0x30, 0x28, 255], // RED
  [0x10, 0x10, 0x18, 255], // INK
];

// 2x2 Bayer threshold matrix for authentic 8-bit dithering
const BAYER2 = [
  [0, 2],
  [3, 1],
];

/**
 * Pure integer-grid 8-bit indexed-color framebuffer (zero anti-aliasing!).
 */
class PixelBuffer {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.data = new Uint8Array(w * h);
  }

  clear(colorIdx = 0) {
    this.data.fill(colorIdx);
  }

  copyFrom(other) {
    this.data.set(other.data);
  }

  set(x, y, c) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return;
    this.data[iy * this.w + ix] = c;
  }

  get(x, y) {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= this.w || iy < 0 || iy >= this.h) return 0;
    return this.data[iy * this.w + ix];
  }

  rect(x, y, w, h, c) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.w, (x + w) | 0);
    const y1 = Math.min(this.h, (y + h) | 0);
    for (let py = y0; py < y1; py++) {
      const row = py * this.w;
      for (let px = x0; px < x1; px++) {
        this.data[row + px] = c;
      }
    }
  }

  // Ordered Bayer 2x2 dithered rectangle (level 0..4: 0=all c1, 2=50% checker, 4=all c2)
  ditherRect(x, y, w, h, c1, c2, level = 2) {
    const x0 = Math.max(0, x | 0);
    const y0 = Math.max(0, y | 0);
    const x1 = Math.min(this.w, (x + w) | 0);
    const y1 = Math.min(this.h, (y + h) | 0);
    for (let py = y0; py < y1; py++) {
      const row = py * this.w;
      const bRow = BAYER2[py & 1];
      for (let px = x0; px < x1; px++) {
        this.data[row + px] = bRow[px & 1] < level ? c2 : c1;
      }
    }
  }

  // Exact integer Bresenham line with optional pixel thickness
  line(x0, y0, x1, y1, c, thick = 1) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thick <= 1) {
        this.set(ix0, iy0, c);
      } else if (thick === 2) {
        this.set(ix0, iy0, c);
        this.set(ix0 + 1, iy0, c);
        this.set(ix0, iy0 + 1, c);
        this.set(ix0 + 1, iy0 + 1, c);
      } else {
        this.set(ix0, iy0, c);
        this.set(ix0 - 1, iy0, c);
        this.set(ix0 + 1, iy0, c);
        this.set(ix0, iy0 - 1, c);
        this.set(ix0, iy0 + 1, c);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  // Integer circle outline (midpoint algorithm)
  circleOutline(cx, cy, r, c) {
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    let x = Math.round(r);
    let y = 0;
    let d = 1 - x;
    while (x >= y) {
      this.set(icx + x, icy + y, c);
      this.set(icx + y, icy + x, c);
      this.set(icx - y, icy + x, c);
      this.set(icx - x, icy + y, c);
      this.set(icx - x, icy - y, c);
      this.set(icx - y, icy - x, c);
      this.set(icx + y, icy - x, c);
      this.set(icx + x, icy - y, c);
      y++;
      if (d <= 0) {
        d += 2 * y + 1;
      } else {
        x--;
        d += 2 * (y - x) + 1;
      }
    }
  }

  // Filled integer circle
  fillCircle(cx, cy, r, c) {
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const ir = Math.round(r);
    const r2 = ir * ir + ir * 0.45;
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        if (dx * dx + dy * dy <= r2) {
          this.set(icx + dx, icy + dy, c);
        }
      }
    }
  }

  // Filled integer ellipse
  fillEllipse(cx, cy, rx, ry, c) {
    const icx = Math.round(cx);
    const icy = Math.round(cy);
    const irx = Math.max(1, Math.round(rx));
    const iry = Math.max(1, Math.round(ry));
    for (let dy = -iry; dy <= iry; dy++) {
      const ny = dy / (iry + 0.35);
      const maxX = Math.floor((irx + 0.35) * Math.sqrt(Math.max(0, 1 - ny * ny)));
      for (let dx = -maxX; dx <= maxX; dx++) {
        this.set(icx + dx, icy + dy, c);
      }
    }
  }

  // Exact integer scanline polygon rasterizer (zero anti-aliasing!)
  fillPoly(pts, c) {
    if (!pts || pts.length < 3) return;
    let minY = this.h;
    let maxY = -1;
    for (let i = 0; i < pts.length; i++) {
      const y = pts[i][1];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const yStart = Math.max(0, Math.floor(minY));
    const yEnd = Math.min(this.h - 1, Math.ceil(maxY));
    const xs = [];

    for (let y = yStart; y <= yEnd; y++) {
      const sy = y + 0.5;
      xs.length = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const y0 = pts[j][1];
        const y1 = pts[i][1];
        if ((y0 <= sy && y1 > sy) || (y1 <= sy && y0 > sy)) {
          const t = (sy - y0) / (y1 - y0);
          xs.push(pts[j][0] + t * (pts[i][0] - pts[j][0]));
        }
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(xs[k] - 0.5));
        const x1 = Math.min(this.w - 1, Math.floor(xs[k + 1] - 0.5));
        const row = y * this.w;
        for (let x = x0; x <= x1; x++) {
          this.data[row + x] = c;
        }
      }
    }
  }

  // Draw a string-art bitmap sprite with color map
  drawBitmap(rows, x, y, colorMap, scale = 1) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let col = 0; col < line.length; col++) {
        const ch = line[col];
        const c = colorMap[ch];
        if (!c) continue;
        if (scale === 1) {
          this.set(ix + col, iy + r, c);
        } else {
          this.rect(ix + col * scale, iy + r * scale, scale, scale, c);
        }
      }
    }
  }

  // Add automatic crisp 1px cardinal-neighbor sprite outline around all filled pixels
  applySpriteOutline(outlineColor = C.INK) {
    const w = this.w;
    const h = this.h;
    const src = new Uint8Array(this.data);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        if (src[row + x] !== 0) continue;
        if (
          src[row + x - 1] !== 0 ||
          src[row + x + 1] !== 0 ||
          src[row - w + x] !== 0 ||
          src[row + w + x] !== 0
        ) {
          this.data[row + x] = outlineColor;
        }
      }
    }
  }

  // Blit non-zero pixels from another PixelBuffer (e.g. sprite scratch buffer)
  blitSprite(spr, dx, dy) {
    const ox = Math.round(dx);
    const oy = Math.round(dy);
    const sw = spr.w;
    const sh = spr.h;
    const sdata = spr.data;
    for (let y = 0; y < sh; y++) {
      const ty = oy + y;
      if (ty < 0 || ty >= this.h) continue;
      const srow = y * sw;
      const drow = ty * this.w;
      for (let x = 0; x < sw; x++) {
        const c = sdata[srow + x];
        if (c === 0) continue;
        const tx = ox + x;
        if (tx < 0 || tx >= this.w) continue;
        this.data[drow + tx] = c;
      }
    }
  }

  // Convert indexed pixels into an RGBA ImageData buffer
  writeToImageData(imgData) {
    const out = imgData.data;
    const src = this.data;
    for (let i = 0, p = 0; i < src.length; i++, p += 4) {
      const rgb = PALETTE_RGB[src[i]] || PALETTE_RGB[0];
      out[p] = rgb[0];
      out[p + 1] = rgb[1];
      out[p + 2] = rgb[2];
      out[p + 3] = rgb[3];
    }
  }
}

// =============================================================================
// CRISP 4x5 PIXEL BITMAP FONT (for HUD & +100 score popups)
// =============================================================================
const FONT_4X5 = {
  '0': ['0110', '1001', '1001', '1001', '0110'],
  '1': ['0100', '1100', '0100', '0100', '1110'],
  '2': ['1110', '0001', '0110', '1000', '1111'],
  '3': ['1110', '0001', '0110', '0001', '1110'],
  '4': ['1001', '1001', '1111', '0001', '0001'],
  '5': ['1111', '1000', '1110', '0001', '1110'],
  '6': ['0111', '1000', '1110', '1001', '0110'],
  '7': ['1111', '0001', '0010', '0100', '0100'],
  '8': ['0110', '1001', '0110', '1001', '0110'],
  '9': ['0110', '1001', '0111', '0001', '1110'],
  A: ['0110', '1001', '1111', '1001', '1001'],
  B: ['1110', '1001', '1110', '1001', '1110'],
  C: ['0111', '1000', '1000', '1000', '0111'],
  D: ['1110', '1001', '1001', '1001', '1110'],
  E: ['1111', '1000', '1110', '1000', '1111'],
  F: ['1111', '1000', '1110', '1000', '1000'],
  G: ['0111', '1000', '1011', '1001', '0111'],
  H: ['1001', '1001', '1111', '1001', '1001'],
  I: ['1110', '0100', '0100', '0100', '1110'],
  L: ['1000', '1000', '1000', '1000', '1111'],
  M: ['1001', '1111', '1001', '1001', '1001'],
  N: ['1001', '1101', '1011', '1001', '1001'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  P: ['1110', '1001', '1110', '1000', '1000'],
  R: ['1110', '1001', '1110', '1010', '1001'],
  S: ['0111', '1000', '0110', '0001', '1110'],
  T: ['1111', '0100', '0100', '0100', '0100'],
  U: ['1001', '1001', '1001', '1001', '0110'],
  V: ['1001', '1001', '1001', '0110', '0110'],
  W: ['1001', '1001', '1001', '1111', '1001'],
  X: ['1001', '0110', '0110', '1001', '1001'],
  '-': ['0000', '0000', '1110', '0000', '0000'],
  '+': ['0000', '0100', '1110', '0100', '0000'],
  ':': ['0000', '0100', '0000', '0100', '0000'],
  ' ': ['0000', '0000', '0000', '0000', '0000'],
};

function drawPixelText(buf, text, x, y, color, shadowColor = C.NONE, scale = 1) {
  const s = String(text).toUpperCase();
  const adv = 5 * scale;
  for (let i = 0; i < s.length; i++) {
    const glyph = FONT_4X5[s[i]];
    if (!glyph) continue;
    const gx = x + i * adv;
    for (let r = 0; r < 5; r++) {
      const row = glyph[r];
      for (let col = 0; col < 4; col++) {
        if (row[col] === '1') {
          if (shadowColor) {
            buf.rect(gx + col * scale + scale, y + r * scale + scale, scale, scale, shadowColor);
          }
          buf.rect(gx + col * scale, y + r * scale, scale, scale, color);
        }
      }
    }
  }
}

// Chunky arcade "1UP" banner bitmap (23x7 native pixels, drawn at 2x = 46x14 native px!)
const ONE_UP_GLYPH = [
  '..111...11..11..11111..',
  '.1111...11..11..11..11.',
  '...11...11..11..11..11.',
  '...11...11..11..11111..',
  '...11...11..11..11.....',
  '...11...11..11..11.....',
  '.111111..1111...11.....',
];

// =============================================================================
// ORIGINAL 8-BIT SPRITE BITMAPS (100% original — zero Mario/Nintendo motifs!)
// =============================================================================

// 6-frame spinning hexagonal golden star-coin (13x12 — bold & unmistakable!)
const COIN_FULL = [
  '....KKKKK....',
  '...KGGGGGK...',
  '..KGGGGGGOK..',
  '.KGGGWGGGGOK.',
  'KGGGWGGGGOGK.',
  'KGGWWWGGOOGK.',
  'KGGGWGGGOOGK.',
  'KGGGGGGGOOGK.',
  '.KGGGGGOOGK..',
  '..KGOOOOOK...',
  '...KOOOOOK...',
  '....KKKKK....',
];

const COIN_FULL_GLINT = [
  '....KKKKK....',
  '...KWWGGGK...',
  '..KWWGGGGOK..',
  '.KGGGWGGGGOK.',
  'KGGWWWGGOOGK.',
  'KGGWWWGGOOGK.',
  'KGGGWGGGOOGK.',
  'KGGGGGGGOOGK.',
  '.KGGGGGOOGK..',
  '..KGOOOOOK...',
  '...KOOOOOK...',
  '....KKKKK....',
];

const COIN_3Q_A = [
  '.....KKK.....',
  '....KGGGK....',
  '...KGWGGOK...',
  '..KGGWGGGOK..',
  '..KGGWGGOGK..',
  '..KGGWGGOGK..',
  '..KGGWGGOGK..',
  '..KGGGGGOGK..',
  '..KGGOOOGK...',
  '...KOOOOK....',
  '....KKKK.....',
  '.............',
];

const COIN_EDGE = [
  '.....KKK.....',
  '.....KWK.....',
  '.....KWK.....',
  '.....KGK.....',
  '.....KWK.....',
  '.....KGK.....',
  '.....KGK.....',
  '.....KOK.....',
  '.....KOK.....',
  '.....KOK.....',
  '.....KKK.....',
  '.............',
];

const COIN_3Q_B = [
  '.....KKK.....',
  '....KOGGK....',
  '...KOGGGWK...',
  '..KOGGGGWKK..',
  '..KOGGGGWK...',
  '..KOGGGGWK...',
  '..KOGGGGWK...',
  '..KOOGGGGK...',
  '..KOOOGGGK...',
  '...KOOOOK....',
  '....KKKK.....',
  '.............',
];

const COIN_CYCLE = [
  COIN_FULL,
  COIN_FULL_GLINT,
  COIN_3Q_A,
  COIN_EDGE,
  COIN_3Q_B,
  COIN_FULL,
];

// Miniature HUD icons (coin 6x6, pelican life head 8x6)
const HUD_COIN_ICON = [
  '.KKKK.',
  'KGGWGK',
  'KGWOGK',
  'KGGOGK',
  'KOOOGK',
  '.KKKK.',
];

const HUD_BIRD_ICON = [
  '.KKK....',
  'KWWWK...',
  'KWKWKKKK',
  'KWWWOOOK',
  '.KKGGGOK',
  '...KKKK.',
];

// Original flat-bottom cumulus pixel clouds (dithered shading, zero faces!)
const CLOUD_LARGE = [
  '..........WWWWWW..............',
  '........WWWWWWWWWW............',
  '......WWWWWWWWWWWWWW..........',
  '.....WWWWWWWWWWWWWWWW....WWWW.',
  '...WWWWWWWWWWWWWWWWWWWWWWWWWWW',
  '..WWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  '.WWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW',
  'WWWWWIIIIWWWWWWWWWWWWWWIIIIWWW',
  'WIIIIIIIIIIIWWWWWWWWIIIIIIIIII',
  '.IIIIIIIIIIIIIIIIIIIIIIIIIIII.',
  '..II.II.IIIIIIIIIIIIII.II.II..',
];

const CLOUD_SMALL = [
  '......WWWWWW......',
  '....WWWWWWWWWW....',
  '..WWWWWWWWWWWWWW..',
  '.WWWWWWWWWWWWWWWW.',
  'WWWWWWWWWWWWWWWWWW',
  'WWWIIIIWWWWWWIIIWW',
  '.IIIIIIIIIIIIIIII.',
  '..II.II.II.II.II..',
];

// Tiny 2-frame distant flapping sky birds (7x3)
const SKY_BIRD_FRAMES = [
  ['.K...K.', 'K.K.K.K', '...K...'],
  ['.......', 'K..K..K', '.KK.KK.'],
];

// =============================================================================
// STATIC 250x250 PIXEL WORLD BAKER (cached once, zero per-frame allocations!)
// =============================================================================
let cachedStaticWorld = null;
let liveBuffer = null;
let spriteBuffer = null;
let pixCanvas = null;
let pixCtx = null;
let pixImageData = null;

function ensureBuffers() {
  if (!liveBuffer) {
    liveBuffer = new PixelBuffer(PIX_W, PIX_H);
    spriteBuffer = new PixelBuffer(96, 96);
    pixCanvas = createCanvas(PIX_W, PIX_H);
    pixCtx = pixCanvas.getContext('2d', { alpha: false });
    pixImageData = pixCtx.createImageData(PIX_W, PIX_H);
  }
  if (!cachedStaticWorld) {
    cachedStaticWorld = buildStaticPixelWorld();
  }
}

/**
 * Draw an original stepped checkerboard emerald grass hill (pure geometric 8-bit style!).
 */
function drawCheckerHill(buf, cx, baseY, halfW, height) {
  for (let dy = 0; dy < height; dy++) {
    const py = baseY - dy;
    const t = dy / height;
    const span = Math.round(halfW * Math.sqrt(Math.max(0, 1 - t * t * 0.92)));
    const x0 = cx - span;
    const x1 = cx + span;
    for (let px = x0; px <= x1; px++) {
      if (px === x0 || px === x1 || dy === height - 1) {
        buf.set(px, py, C.INK);
      } else if (dy >= height - 3 || px <= x0 + 2) {
        buf.set(px, py, C.UP_GREEN);
      } else {
        // 4x4 geometric emerald checkerboard tile pattern
        const chk = (((px >> 2) + (py >> 2)) & 1) === 0;
        buf.set(px, py, chk ? C.GRASS : C.GRASS_DK);
      }
    }
  }
  const topSpan = Math.round(halfW * Math.sqrt(0.08));
  for (let px = cx - topSpan; px <= cx + topSpan; px++) {
    buf.set(px, baseY - height, C.INK);
  }
}

/**
 * Draw an original beveled geometric terracotta stepping block (10x10 tile with diamond motif).
 */
function drawTerracottaTile(buf, x0, y0, size = 10, isDarkRow = false) {
  const body = isDarkRow ? C.BRICK_DK : C.BRICK;
  const hi = isDarkRow ? C.BRICK : C.ORANGE;
  const lo = isDarkRow ? C.INK : C.BRICK_DK;

  buf.rect(x0, y0, size, size, body);

  for (let i = 0; i < size; i++) {
    buf.set(x0 + i, y0 + size - 1, C.INK);
    buf.set(x0 + size - 1, y0 + i, C.INK);
  }

  for (let i = 0; i < size - 1; i++) {
    buf.set(x0 + i, y0, hi);
    buf.set(x0, y0 + i, hi);
    buf.set(x0 + i, y0 + size - 2, lo);
    buf.set(x0 + size - 2, y0 + i, lo);
  }

  // Original inner geometric diamond recess
  const mid = (size / 2) | 0;
  buf.set(x0 + mid - 1, y0 + mid - 2, lo);
  buf.set(x0 + mid, y0 + mid - 2, lo);
  buf.set(x0 + mid - 2, y0 + mid - 1, lo);
  buf.set(x0 + mid + 1, y0 + mid - 1, hi);
  buf.set(x0 + mid - 2, y0 + mid, lo);
  buf.set(x0 + mid + 1, y0 + mid, hi);
  buf.set(x0 + mid - 1, y0 + mid + 1, hi);
  buf.set(x0 + mid, y0 + mid + 1, hi);
  buf.set(x0 + mid - 1, y0 + mid - 1, isDarkRow ? C.BRICK : C.ORANGE);
  buf.set(x0 + mid, y0 + mid, lo);
}

/**
 * Draw an original floating geometric platform made of terracotta diamond blocks + mossy turf cap.
 */
function drawFloatingPlatform(buf, x0, y0, numTiles, tileSize = 10) {
  const totalW = numTiles * tileSize;
  buf.rect(x0 - 1, y0 - 1, totalW + 2, tileSize + 2, C.INK);
  for (let i = 0; i < numTiles; i++) {
    const tx = x0 + i * tileSize;
    drawTerracottaTile(buf, tx, y0, tileSize, false);
    // Tiny golden center stud
    buf.set(tx + 4, y0 + 4, C.GOLD);
    buf.set(tx + 5, y0 + 4, C.GOLD);
  }
  // Lush green pixel grass cap along top edge
  buf.rect(x0, y0 - 2, totalW, 2, C.GRASS);
  buf.rect(x0, y0 - 2, totalW, 1, C.UP_GREEN);
  buf.rect(x0 - 1, y0 - 3, totalW + 2, 1, C.INK);
  // Decorative hanging pixel vines under platform
  const rng = createRng(`plat_${x0}_${y0}`);
  for (let px = x0 + 2; px < x0 + totalW - 2; px += 5) {
    const vlen = rng.int(2, 5);
    for (let v = 0; v < vlen; v++) {
      buf.set(px, y0 + tileSize + 1 + v, v === vlen - 1 ? C.GRASS_DK : C.GRASS);
    }
  }
}

/**
 * Draw a crisp 8-bit scalloped roadside shrub/bush.
 */
function drawPixelBush(buf, cx, baseY, w, h) {
  const rx = (w * 0.5) | 0;
  buf.fillEllipse(cx, baseY - h * 0.35, rx + 1, h * 0.45 + 1, C.INK);
  buf.fillCircle(cx - rx * 0.45, baseY - h * 0.52, h * 0.44 + 1, C.INK);
  buf.fillCircle(cx + rx * 0.42, baseY - h * 0.48, h * 0.4 + 1, C.INK);
  buf.fillCircle(cx, baseY - h * 0.65, h * 0.48 + 1, C.INK);

  buf.fillEllipse(cx, baseY - h * 0.35, rx, h * 0.45, C.GRASS_DK);
  buf.fillCircle(cx - rx * 0.45, baseY - h * 0.52, h * 0.44, C.GRASS_DK);
  buf.fillCircle(cx + rx * 0.42, baseY - h * 0.48, h * 0.4, C.GRASS_DK);
  buf.fillCircle(cx, baseY - h * 0.65, h * 0.48, C.GRASS_DK);

  buf.fillCircle(cx - rx * 0.42, baseY - h * 0.62, h * 0.32, C.GRASS);
  buf.fillCircle(cx + rx * 0.36, baseY - h * 0.58, h * 0.28, C.GRASS);
  buf.fillCircle(cx, baseY - h * 0.72, h * 0.36, C.GRASS);

  buf.rect(cx - 2, baseY - h - 1, 5, 2, C.UP_GREEN);
  buf.rect(cx - Math.round(rx * 0.5), baseY - Math.round(h * 0.85), 3, 2, C.UP_GREEN);
  buf.rect(cx + Math.round(rx * 0.3), baseY - Math.round(h * 0.78), 3, 2, C.UP_GREEN);

  buf.rect(cx - rx - 3, baseY, w + 6, 8, C.NONE);
}

/**
 * Draw an original stepped pixel evergreen tree.
 */
function drawPixelPine(buf, cx, baseY, tiers = 3) {
  buf.rect(cx - 2, baseY - 8, 5, 8, C.INK);
  buf.rect(cx - 1, baseY - 8, 3, 8, C.BRICK_DK);
  buf.rect(cx - 1, baseY - 8, 1, 8, C.BRICK);

  for (let t = 0; t < tiers; t++) {
    const ty = baseY - 7 - t * 8;
    const half = 9 - t * 2;
    const th = 9;
    for (let dy = 0; dy < th; dy++) {
      const span = Math.max(0, Math.round(half * (1 - dy / th)));
      const py = ty - dy;
      for (let px = cx - span - 1; px <= cx + span + 1; px++) {
        if (px === cx - span - 1 || px === cx + span + 1 || dy === th - 1) {
          buf.set(px, py, C.INK);
        } else if (px < cx - 1) {
          buf.set(px, py, dy > th - 4 ? C.UP_GREEN : C.GRASS);
        } else if (px <= cx + 1) {
          buf.set(px, py, C.GRASS);
        } else {
          buf.set(px, py, C.GRASS_DK);
        }
      }
    }
  }
}

/**
 * Draw an original 8-bit pixel jump-warning wooden signpost right before the pit!
 */
function drawJumpSignpost(buf, x, groundY) {
  buf.rect(x - 1, groundY - 11, 4, 11, C.INK);
  buf.rect(x, groundY - 11, 2, 11, C.BRICK);
  buf.rect(x + 1, groundY - 11, 1, 11, C.BRICK_DK);

  const sx = x - 6;
  const sy = groundY - 21;
  buf.rect(sx, sy, 13, 11, C.INK);
  buf.rect(sx + 1, sy + 1, 11, 9, C.BRICK);
  buf.rect(sx + 1, sy + 1, 11, 1, C.ORANGE);
  buf.rect(sx + 1, sy + 9, 11, 1, C.BRICK_DK);

  // Crisp glowing golden-white upward-jump arrow (↗)
  const arrow = [
    '...GGWW',
    '.....WW',
    '....GWG',
    '...GG.G',
    '..GG...',
    '.GG....',
  ];
  buf.drawBitmap(arrow, sx + 3, sy + 2, { G: C.GOLD, W: C.WHITE });
}

/**
 * Build the static 250x250 pixel environment once.
 */
function buildStaticPixelWorld() {
  const buf = new PixelBuffer(PIX_W, PIX_H);
  const rng = createRng('s16_pixel_world_v2');

  // 1. Rich classic 8-bit sky with ordered Bayer dithering near the low horizon
  buf.rect(0, 0, PIX_W, 134, C.SKY);
  buf.ditherRect(0, 134, PIX_W, 14, C.SKY, C.SKY_LT, 1);
  buf.ditherRect(0, 148, PIX_W, 16, C.SKY, C.SKY_LT, 2);
  buf.ditherRect(0, 164, PIX_W, 14, C.SKY, C.SKY_LT, 3);
  buf.rect(0, 178, PIX_W, ROAD_PIX_Y - 178, C.SKY_LT);

  // Subtle distant low horizon cloud bank along py = 181..196 (gives crisp atmospheric depth!)
  const horizonPuffs = [
    [12, 187, 16, 8],
    [42, 190, 18, 7],
    [88, 191, 14, 6],
    [118, 192, 16, 6],
    [152, 190, 16, 7],
    [194, 188, 18, 8],
    [234, 186, 18, 9],
  ];
  for (const [hx, hy, hr, hry] of horizonPuffs) {
    buf.fillEllipse(hx, hy, hr, hry, C.ICE);
    buf.fillEllipse(hx, hy + 2, hr - 2, hry - 2, C.WHITE);
  }

  // 2. Far distant geometric stepped cobalt mountain range (snow-capped peaks!)
  const peaks = [
    { cx: 18, h: 48, w: 36 },
    { cx: 66, h: 38, w: 32 },
    { cx: 168, h: 42, w: 34 },
    { cx: 220, h: 54, w: 42 },
  ];
  for (const p of peaks) {
    for (let dy = 0; dy < p.h; dy++) {
      const py = ROAD_PIX_Y - dy;
      const stepT = (Math.floor(dy / 2) * 2) / p.h;
      const span = Math.max(2, Math.round(p.w * (1 - stepT * 0.92)));
      for (let px = p.cx - span; px <= p.cx + span; px++) {
        if (dy > p.h - 9) {
          buf.set(px, py, px < p.cx ? C.WHITE : C.ICE);
        } else if (px < p.cx - 2) {
          buf.set(px, py, ((px + py) & 1) === 0 ? C.SKY : C.SKY_DK);
        } else {
          buf.set(px, py, C.SKY_DK);
        }
      }
    }
  }

  // 3. Midground checkerboard emerald grass hills (framing the central pit gap cleanly!)
  drawCheckerHill(buf, 26, ROAD_PIX_Y, 36, 44);
  drawCheckerHill(buf, 70, ROAD_PIX_Y, 24, 26);
  drawCheckerHill(buf, 182, ROAD_PIX_Y, 28, 32);
  drawCheckerHill(buf, 232, ROAD_PIX_Y, 36, 48);

  // Stepped emerald pixel evergreen trees on left & right hills
  drawPixelPine(buf, 15, ROAD_PIX_Y, 3);
  drawPixelPine(buf, 238, ROAD_PIX_Y, 4);
  drawPixelPine(buf, 212, ROAD_PIX_Y, 3);

  // 4. Original floating terracotta geometric stepping platforms — placed high above riding head!
  drawFloatingPlatform(buf, 28, 102, 4, 10);  // Left high stepping terrace (well clear of pelican head!)
  drawFloatingPlatform(buf, 168, 118, 3, 10); // Right mid stepping terrace
  drawFloatingPlatform(buf, 198, 94, 4, 10);  // Right upper terrace (holds fluttering checkpoint flag!)

  // 5. Lush pixel bushes along road shoulder (leaving central pit approaches crisp!)
  drawPixelBush(buf, 46, ROAD_PIX_Y, 24, 12);
  drawPixelBush(buf, 74, ROAD_PIX_Y, 16, 9);
  drawPixelBush(buf, 160, ROAD_PIX_Y, 22, 11);
  drawPixelBush(buf, 196, ROAD_PIX_Y, 28, 13);

  // Wooden pixel jump-warning signpost right before the left cliff lip!
  drawJumpSignpost(buf, 90, ROAD_PIX_Y);

  // 6. Foreground Ground (ROAD_PIX_Y = 197..249) seamlessly connecting x=0 and x=249!
  //    Subsurface terracotta geometric block masonry on LEFT bank (0..PIT_L-1) and RIGHT bank (PIT_R..249)
  const tileSize = 10;
  for (let row = 0; row < 5; row++) {
    const ty = ROAD_PIX_Y + 5 + row * tileSize;
    const isDarkRow = row >= 3;
    for (let tx = 0; tx < PIT_L; tx += tileSize) {
      drawTerracottaTile(buf, tx, ty, tileSize, isDarkRow);
    }
    for (let tx = PIT_R; tx < PIX_W; tx += tileSize) {
      drawTerracottaTile(buf, tx, ty, tileSize, isDarkRow);
    }
  }

  // Treacherous deep blue-black bottomless pit chasm (PIT_L..PIT_R)
  buf.rect(PIT_L, ROAD_PIX_Y, PIT_R - PIT_L, 14, C.SKY_DK);
  buf.ditherRect(PIT_L, ROAD_PIX_Y + 14, PIT_R - PIT_L, 10, C.SKY_DK, C.INK, 1);
  buf.ditherRect(PIT_L, ROAD_PIX_Y + 24, PIT_R - PIT_L, 10, C.SKY_DK, C.INK, 2);
  buf.ditherRect(PIT_L, ROAD_PIX_Y + 34, PIT_R - PIT_L, 8, C.SKY_DK, C.INK, 3);
  buf.rect(PIT_L, ROAD_PIX_Y + 42, PIT_R - PIT_L, PIX_H - (ROAD_PIX_Y + 42), C.INK);

  // Ominous dark-cobalt crystal spike silhouettes way down in the abyss
  for (let sx = PIT_L + 2; sx < PIT_R - 2; sx += 6) {
    buf.line(sx, PIX_H - 1, sx + 2, PIX_H - 6, C.SKY_DK);
    buf.line(sx + 4, PIX_H - 1, sx + 2, PIX_H - 6, C.SKY_DK);
    buf.rect(sx + 1, PIX_H - 4, 3, 4, C.SKY_DK);
    buf.set(sx + 2, PIX_H - 6, C.ICE);
  }

  // Crisp vertical cliff wall edges framing the pit!
  buf.rect(PIT_L - 1, ROAD_PIX_Y, 1, PIX_H - ROAD_PIX_Y, C.INK);
  buf.rect(PIT_L - 2, ROAD_PIX_Y + 5, 1, PIX_H - (ROAD_PIX_Y + 5), C.BRICK_DK);
  buf.rect(PIT_R, ROAD_PIX_Y, 1, PIX_H - ROAD_PIX_Y, C.INK);
  buf.rect(PIT_R + 1, ROAD_PIX_Y + 5, 1, PIX_H - (ROAD_PIX_Y + 5), C.ORANGE);

  // Lush continuous pixel grass turf capping both road banks (seamlessly meeting x=0 and x=249!)
  const drawGrassStrip = (xStart, xEnd) => {
    buf.rect(xStart, ROAD_PIX_Y, xEnd - xStart, 1, C.INK);
    buf.rect(xStart, ROAD_PIX_Y + 1, xEnd - xStart, 1, C.UP_GREEN);
    buf.rect(xStart, ROAD_PIX_Y + 2, xEnd - xStart, 3, C.GRASS);
    for (let px = xStart; px < xEnd; px++) {
      const m = px % 6;
      const drop = m === 1 || m === 2 ? 2 : m === 4 ? 1 : 0;
      buf.set(px, ROAD_PIX_Y + 5, C.GRASS_DK);
      if (drop >= 1) {
        buf.set(px, ROAD_PIX_Y + 5, C.GRASS);
        buf.set(px, ROAD_PIX_Y + 6, C.GRASS_DK);
      }
      if (drop >= 2) {
        buf.set(px, ROAD_PIX_Y + 6, C.GRASS);
        buf.set(px, ROAD_PIX_Y + 7, C.GRASS_DK);
        buf.set(px, ROAD_PIX_Y + 8, C.INK);
      } else {
        buf.set(px, ROAD_PIX_Y + 6 + drop, C.INK);
      }
    }
  };
  drawGrassStrip(0, PIT_L);
  drawGrassStrip(PIT_R, PIX_W);

  // Rounded cliff lip corners
  buf.set(PIT_L - 1, ROAD_PIX_Y, C.SKY_LT);
  buf.set(PIT_L - 1, ROAD_PIX_Y + 1, C.INK);
  buf.set(PIT_R, ROAD_PIX_Y, C.SKY_LT);
  buf.set(PIT_R, ROAD_PIX_Y + 1, C.INK);

  // Subtle decorative pebbles in bottom strata
  for (let i = 0; i < 16; i++) {
    const px = rng.int(4, PIX_W - 6);
    if (px > PIT_L - 4 && px < PIT_R + 4) continue;
    const py = rng.int(ROAD_PIX_Y + 38, PIX_H - 4);
    buf.set(px, py, C.BRICK);
    buf.set(px + 1, py, C.INK);
  }

  return buf;
}

// =============================================================================
// DYNAMIC PIXEL WORLD ELEMENTS (all quantized at 12fps!)
// =============================================================================

function drawAnimatedSkyAndProps(buf, animT) {
  // 1. Gently drifting fluffy dithered pixel clouds (quantized 12fps steps!)
  const drift1 = Math.floor(animT * 4.5);
  const drift2 = Math.floor(animT * 3.0);
  const cloudColorMap = { W: C.WHITE, I: C.ICE };

  const c1x = (((38 - drift1) % 280) + 280) % 280 - 30;
  const c2x = (((206 - drift2) % 280) + 280) % 280 - 20;
  const c3x = (((248 - drift1) % 280) + 280) % 280 - 25;

  buf.drawBitmap(CLOUD_LARGE, c1x, 42, cloudColorMap);
  buf.drawBitmap(CLOUD_SMALL, c2x, 42, cloudColorMap);
  buf.drawBitmap(CLOUD_LARGE, c3x, 66, cloudColorMap);

  // 2. Two tiny 2-frame distant flapping sky birds
  const flapFrame = Math.floor(animT * 4) & 1;
  const birdX = (((186 - Math.floor(animT * 9)) % 270) + 270) % 270 - 10;
  buf.drawBitmap(SKY_BIRD_FRAMES[flapFrame], birdX, 44, { K: C.SKY_DK });
  buf.drawBitmap(SKY_BIRD_FRAMES[flapFrame ^ 1], birdX + 12, 50, { K: C.SKY_DK });

  // 3. Fluttering checkpoint pennant flag on top of the right floating stepping platform!
  const poleX = 216;
  const poleBaseY = 91;
  buf.rect(poleX - 1, poleBaseY - 22, 3, 22, C.INK);
  buf.rect(poleX, poleBaseY - 21, 1, 21, C.WHITE);
  buf.rect(poleX - 1, poleBaseY - 24, 3, 3, C.INK);
  buf.set(poleX, poleBaseY - 23, C.GOLD);
  const flagWave = Math.floor(animT * 6) & 1;
  const flagRows =
    flagWave === 0
      ? [
          'KKKKKK....',
          'KRRRRRKKK.',
          'KRGGRRRRRK',
          'KRRRRRKKK.',
          'KKKKKK....',
        ]
      : [
          'KKKK......',
          'KRRRKKKKK.',
          'KRGGRRRRRK',
          'KRRRRRKKK.',
          'KKKKKK....',
        ];
  buf.drawBitmap(flagRows, poleX + 1, poleBaseY - 21, {
    K: C.INK,
    R: C.RED,
    G: C.GOLD,
  });

  // 4. Tiny roadside pixel wildflowers nodding 1px on the beat
  const sway = Math.floor(animT * 4) & 1;
  const flowers = [
    [22, C.RED],
    [34, C.GOLD],
    [62, C.GOLD],
    [146, C.RED],
    [176, C.GOLD],
    [226, C.RED],
  ];
  for (let i = 0; i < flowers.length; i++) {
    const [fx, col] = flowers[i];
    const s = (sway + i) & 1;
    buf.set(fx, ROAD_PIX_Y - 1, C.GRASS_DK);
    buf.set(fx, ROAD_PIX_Y - 2, C.GRASS);
    buf.set(fx + s, ROAD_PIX_Y - 3, col);
    buf.set(fx + s - 1, ROAD_PIX_Y - 3, C.WHITE);
    buf.set(fx + s, ROAD_PIX_Y - 4, col);
  }

  // 5. Subtle rising abyss depth motes inside the treacherous pit
  const moteTick = Math.floor(animT * 6);
  for (let i = 0; i < 4; i++) {
    const mx = PIT_L + 4 + i * 8;
    const my = ROAD_PIX_Y + 44 - ((moteTick * 2 + i * 11) % 34);
    buf.set(mx, my, my < ROAD_PIX_Y + 24 ? C.SKY : C.SKY_DK);
  }
}

/**
 * Draw the 3 spinning hexagonal star-coins, collection cross-sparkles, and +100 popups.
 */
function drawCoinsAndBursts(buf, animT, animLocalT) {
  const spinFrame = Math.floor(animT * 8) % COIN_CYCLE.length;
  const coinColors = { K: C.INK, G: C.GOLD, O: C.ORANGE, W: C.WHITE };

  for (let i = 0; i < COINS.length; i++) {
    const coin = COINS[i];
    const dt = animLocalT - coin.collectT;

    if (dt < 0) {
      // Uncollected spinning hexagonal star-coin bobbing gently over the pit!
      const bob = Math.round(Math.sin(animT * 6 + i * 1.4) * 1.5);
      const frameIdx = (spinFrame + i * 2) % COIN_CYCLE.length;
      buf.drawBitmap(COIN_CYCLE[frameIdx], coin.px - 6, coin.py - 6 + bob, coinColors);

      // Tiny diagonal glint star pulsing around coin
      if ((Math.floor(animT * 6) + i) % 3 === 0) {
        buf.set(coin.px - 7, coin.py - 6 + bob, C.WHITE);
        buf.set(coin.px + 7, coin.py + 5 + bob, C.GOLD);
      }
    } else if (dt < (coin.isOneUp ? 0.48 : 0.28)) {
      // Collected! Crisp expanding pixel cross-sparkle burst!
      const maxDur = coin.isOneUp ? 0.48 : 0.28;
      const prog = dt / maxDur;
      const dist = Math.round((coin.isOneUp ? 7 : 4) + prog * (coin.isOneUp ? 13 : 10));
      const tick = Math.floor(animT * 12);
      const sparkCol = coin.isOneUp
        ? (tick & 1) === 0
          ? C.UP_GREEN
          : C.GOLD
        : (tick & 1) === 0
          ? C.WHITE
          : C.GOLD;

      // 4 diagonal pixel cross-sparkles (plus 4 cardinal bursts for the grand 1UP coin!)
      const dirs = coin.isOneUp
        ? [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
            [0, -1],
            [0, 1],
            [-1, 0],
            [1, 0],
          ]
        : [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ];
      for (let d = 0; d < dirs.length; d++) {
        const [dx, dy] = dirs[d];
        const scaleDist = d >= 4 ? Math.round(dist * 1.15) : dist;
        const sx = coin.px + dx * scaleDist;
        const sy = coin.py + dy * scaleDist;
        buf.set(sx, sy, C.WHITE);
        buf.set(sx - 1, sy, sparkCol);
        buf.set(sx + 1, sy, sparkCol);
        buf.set(sx, sy - 1, sparkCol);
        buf.set(sx, sy + 1, sparkCol);
      }

      // Small "+100" pixel score pop floating up on Coins 1 & 2 (finishes cleanly before 3.0s!)
      if (!coin.isOneUp) {
        const popY = Math.round(coin.py - 8 - prog * 12);
        drawPixelText(buf, '+100', coin.px - 10, popY, C.WHITE, C.INK, 1);
      }
    }
  }
}

/**
 * Draw crisp takeoff and landing pixel dust puffs!
 */
function drawJumpDustPuffs(buf, animLocalT) {
  // Takeoff wisp behind rear wheel at left cliff edge (1.98s .. 2.34s)
  const dtTakeoff = animLocalT - JUMP_START;
  if (dtTakeoff >= 0 && dtTakeoff < 0.36) {
    const p = dtTakeoff / 0.36;
    const puffX = Math.round(92 - p * 9);
    const puffY = Math.round(ROAD_PIX_Y - 2 - p * 5);
    const r1 = p < 0.5 ? 2 : 1;
    buf.fillCircle(puffX, puffY, r1 + 1, C.INK);
    buf.fillCircle(puffX, puffY, r1, C.WHITE);
    buf.set(puffX - 4, puffY + 1, C.ICE);
    buf.set(puffX - 6, puffY, C.WHITE);
  }

  // Subtle trailing landing dust wisps behind rear tire on right bank (3.60s .. 3.96s)
  const dtLand = animLocalT - JUMP_END;
  if (dtLand >= 0 && dtLand < 0.36) {
    const p = clamp(dtLand / 0.36, 0, 1);
    const trailX = Math.round(136 - p * 3);
    const trailY = Math.round(ROAD_PIX_Y - 2 - p * 4);
    // Crisp pixelated dust motes trailing cleanly on the turf
    buf.rect(trailX, trailY, 2, 2, C.WHITE);
    buf.set(trailX - 2, trailY + 1, C.ICE);
    buf.set(trailX + 3, trailY - 1, C.ICE);
    // Small front tire puff further right
    const frontX = Math.round(170 + p * 6);
    buf.rect(frontX, trailY, 2, 1, C.WHITE);
    buf.set(frontX + 2, trailY - 1, C.ICE);
  }
}

/**
 * Draw the iconic bright-green/white chunky pixelated "1UP" banner on strong beat 3.00s!
 */
function drawOneUpBanner(buf, animT, animLocalT) {
  const dt = animLocalT - 3.0;
  if (dt < 0 || dt > 1.75) return;

  const prog = clamp(dt / 1.75, 0, 1);
  // Crisp upward pixel float (fast pop initially, then buoyant hang in pure open sky!)
  const easeRise = 1 - Math.pow(1 - Math.min(1, prog * 1.45), 2.4);
  const bx = 109; // centered cleanly above mid-air pelican over pit (spans 109..155)
  const by = Math.round(70 - easeRise * 23);

  // Retro 12fps blink flash (2 ticks vivid UP_GREEN, 1 tick bright WHITE-GOLD flash -> both +3.0s & heroT +3.1s shine bright green!)
  const tick = Math.floor(animT * 12);
  if (dt > 1.5 && (tick & 1) === 1) return;

  const isFlashFrame = dt < 0.55 && tick % 3 === 2;
  const mainCol = isFlashFrame ? C.WHITE : C.UP_GREEN;
  const hiCol = isFlashFrame ? C.GOLD : C.WHITE;

  const scale = 2;
  const rows = ONE_UP_GLYPH;
  const gw = rows[0].length * scale;
  const gh = rows.length * scale;

  // Pass 1: hard retro drop shadow + crisp black outline
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < rows[r].length; col++) {
      if (rows[r][col] !== '1') continue;
      const px = bx + col * scale;
      const py = by + r * scale;
      buf.rect(px + 2, py + 2, scale + 1, scale + 1, C.INK);
      buf.rect(px - 1, py - 1, scale + 2, scale + 2, C.INK);
    }
  }

  // Pass 2: vivid bright-green/white 2-tone bevel fill
  for (let r = 0; r < rows.length; r++) {
    for (let col = 0; col < rows[r].length; col++) {
      if (rows[r][col] !== '1') continue;
      const px = bx + col * scale;
      const py = by + r * scale;
      buf.rect(px, py, scale, scale, mainCol);
      if (r <= 1) {
        buf.rect(px, py, scale, 1, hiCol);
      }
    }
  }

  // Twinkling pixel stars flanking the "1UP" banner!
  const starPulse = tick & 1;
  const stars = [
    [bx - 6, by + 2],
    [bx + gw + 4, by + 1],
    [bx - 4, by + gh - 2],
    [bx + gw + 2, by + gh - 1],
  ];
  for (let i = 0; i < stars.length; i++) {
    const [sx, sy] = stars[i];
    const big = ((i + starPulse) & 1) === 0;
    const sc = i % 2 === 0 ? C.GOLD : C.WHITE;
    buf.set(sx, sy, C.WHITE);
    if (big) {
      buf.set(sx - 1, sy, sc);
      buf.set(sx + 1, sy, sc);
      buf.set(sx, sy - 1, sc);
      buf.set(sx, sy + 1, sc);
    }
  }
}

/**
 * Draw the original 1980s top-right pixel arcade HUD ("PELICAN RUN · STG 16-1").
 * Positioned strictly in px = 110..244, py = 7..30 to stay cleanly separated from the top-left title card!
 */
function drawPixelHud(buf, animT, animLocalT) {
  let coinsGot = 0;
  let score = 1600;
  for (const coin of COINS) {
    if (animLocalT >= coin.collectT) {
      coinsGot++;
      score += coin.points;
    }
  }
  const hasOneUp = animLocalT >= 3.0;
  const lives = hasOneUp ? 3 : 2;
  const timeLeft = Math.max(0, 6 - Math.floor(animLocalT));

  const x0 = 110;
  const y0 = 7;
  const w = 134;
  const h = 23;

  // Crisp stepped pixel HUD plaque
  buf.rect(x0 + 1, y0, w - 2, h, C.INK);
  buf.rect(x0, y0 + 1, w, h - 2, C.INK);
  buf.rect(x0 + 2, y0 + h, w - 2, 1, C.SKY_DK);
  buf.rect(x0 + w, y0 + 2, 1, h - 2, C.SKY_DK);

  // Inner bright pixel trim border + corner rivets
  buf.rect(x0 + 2, y0 + 1, w - 4, 1, C.SKY_DK);
  buf.rect(x0 + 2, y0 + h - 2, w - 4, 1, C.SKY_DK);
  buf.rect(x0 + 1, y0 + 2, 1, h - 4, C.SKY_DK);
  buf.rect(x0 + w - 2, y0 + 2, 1, h - 4, C.SKY_DK);
  buf.set(x0 + 2, y0 + 2, C.ICE);
  buf.set(x0 + w - 3, y0 + 2, C.ICE);
  buf.set(x0 + 2, y0 + h - 3, C.ICE);
  buf.set(x0 + w - 3, y0 + h - 3, C.ICE);

  // Row 1: Original fictional game title & stage code
  drawPixelText(buf, 'PELICAN RUN', x0 + 6, y0 + 4, C.GOLD);
  drawPixelText(buf, 'STG 16-1', x0 + 90, y0 + 4, C.ICE);

  // Thin divider rule
  buf.rect(x0 + 5, y0 + 11, w - 10, 1, C.SKY_DK);

  // Row 2: Live SCORE · COINS · LIVES · TIME
  const scoreStr = String(score).padStart(6, '0');
  const scoreFlash =
    (animLocalT >= 2.36 && animLocalT < 2.6) ||
    (animLocalT >= 2.68 && animLocalT < 2.9) ||
    (animLocalT >= 3.0 && animLocalT < 3.45);
  const scoreCol = scoreFlash && (Math.floor(animT * 12) & 1) === 0 ? C.GOLD : C.WHITE;
  drawPixelText(buf, scoreStr, x0 + 6, y0 + 14, scoreCol);

  // Coin icon + live counter
  buf.drawBitmap(HUD_COIN_ICON, x0 + 41, y0 + 13, {
    K: C.INK,
    G: C.GOLD,
    O: C.ORANGE,
    W: C.WHITE,
  });
  drawPixelText(buf, String(coinsGot).padStart(2, '0'), x0 + 49, y0 + 14, C.GOLD);

  // Pelican life icon + live count (flashes bright UP_GREEN when 1UP hits!)
  buf.drawBitmap(HUD_BIRD_ICON, x0 + 66, y0 + 13, {
    K: C.INK,
    W: C.WHITE,
    O: C.ORANGE,
    G: C.GOLD,
  });
  const lifeFlash = hasOneUp && animLocalT < 4.1 && Math.floor(animT * 12) % 3 === 2;
  drawPixelText(
    buf,
    `X${lives}`,
    x0 + 76,
    y0 + 14,
    hasOneUp ? (lifeFlash ? C.WHITE : C.UP_GREEN) : C.ICE
  );

  // Stage countdown timer
  drawPixelText(buf, `T${String(timeLeft).padStart(2, '0')}`, x0 + 104, y0 + 14, C.WHITE);
}

// =============================================================================
// TRUE 8-BIT PIXEL PELICAN + BICYCLE SPRITE RASTERIZER (driven by pelicanRig!)
// =============================================================================

function sampleCubic(p0, p1, p2, p3, steps = 8) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    const x =
      mt * mt * mt * p0.x +
      3 * mt * mt * t * p1.x +
      3 * mt * t * t * p2.x +
      t * t * t * p3.x;
    const y =
      mt * mt * mt * p0.y +
      3 * mt * mt * t * p1.y +
      3 * mt * t * t * p2.y +
      t * t * t * p3.y;
    out.push([x, y]);
  }
  return out;
}

function sampleQuad(p0, p1, p2, steps = 6) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const mt = 1 - t;
    out.push([
      mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
      mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    ]);
  }
  return out;
}

/**
 * Rasterize the Pelican + Bicycle skeleton onto our integer `spriteBuffer` (96x96),
 * apply a crisp 1px black cardinal sprite outline, and blit onto the main 250x250 pixel canvas!
 */
function drawPixelPelican(buf, spr, pose, worldPixX, groundPixY) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  // Ground shadow strip (only on solid ground — shrinks with jump height, vanishes over pit!)
  const jumpPixY = Math.round(jumpY / PIX_SCALE);
  const shadowScale = clamp(1 + jumpY / 170, 0.25, 1);
  const shadowHalfW = Math.round(22 * shadowScale);
  for (let sx = worldPixX - shadowHalfW; sx <= worldPixX + shadowHalfW; sx++) {
    if (sx >= PIT_L && sx < PIT_R) continue;
    if (((sx + groundPixY) & 1) === 0 || Math.abs(sx - worldPixX) < shadowHalfW - 4) {
      buf.set(sx, groundPixY + 1, C.GRASS_DK);
      if (Math.abs(sx - worldPixX) < shadowHalfW - 3) {
        buf.set(sx, groundPixY + 2, C.GRASS_DK);
      }
    }
  }

  // Clear 96x96 sprite scratch buffer; anchor ground contact at (48, 82)
  spr.clear(C.NONE);
  const ax = 48;
  const ay = 82;
  const k = scale / PIX_SCALE; // rig unit -> native pixel (~0.305)
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  const tx = (pt) => {
    const rx = pt.x * k;
    const ry = pt.y * k;
    return [ax + rx * cosT - ry * sinT, ay + rx * sinT + ry * cosT];
  };
  const txXY = (x, y) => {
    const rx = x * k;
    const ry = y * k;
    return [ax + rx * cosT - ry * sinT, ay + rx * sinT + ry * cosT];
  };

  // Helper: 8-bit pixel bicycle wheel with rotating spokes!
  const drawWheel = (center) => {
    const [cx, cy] = tx(center);
    const pr = Math.round(r * k);

    for (let i = 0; i < 6; i++) {
      const a = wheelAngle + tilt + (i / 6) * Math.PI * 2;
      spr.line(cx, cy, cx + Math.cos(a) * (pr - 2), cy + Math.sin(a) * (pr - 2), C.ICE, 1);
    }

    spr.circleOutline(cx, cy, pr - 2, C.ICE);
    spr.circleOutline(cx, cy, pr - 1, C.SKY_DK);
    spr.circleOutline(cx, cy, pr, C.SKY_DK);

    spr.fillCircle(cx, cy, 2, C.INK);
    spr.set(Math.round(cx), Math.round(cy), C.GOLD);
  };

  // Helper: 2-bone IK pelican leg + chunky pixel webbed foot
  const drawLeg = (leg, color) => {
    const p0 = tx(leg.root);
    const p1 = tx(leg.mid);
    const p2 = tx(leg.end);
    spr.line(p0[0], p0[1], p1[0], p1[1], color, 2);
    spr.line(p1[0], p1[1], p2[0], p2[1], color, 2);
    const f1 = txXY(leg.end.x - 4, leg.end.y + 1);
    const f2 = txXY(leg.end.x + 12, leg.end.y + 2);
    spr.line(f1[0], f1[1], f2[0], f2[1], color, 2);
  };

  // 1. Far leg & far crank
  drawLeg(pelican.legFar, C.BRICK);
  const bb = tx(bike.bb);
  const pFar = tx(bike.pedalFar);
  spr.line(bb[0], bb[1], pFar[0], pFar[1], C.SKY_DK, 1);

  // 2. Far wing behind body
  const wf0 = tx(pelican.wingFar.root);
  const wf1 = tx(pelican.wingFar.mid);
  const wf2 = tx(pelican.wingFar.end);
  spr.line(wf0[0], wf0[1], wf1[0], wf1[1], C.ICE, 2);
  spr.line(wf1[0], wf1[1], wf2[0], wf2[1], C.ICE, 2);

  // 3. Wheels
  drawWheel(bike.rearWheel);
  drawWheel(bike.frontWheel);

  // 4. Chain & chainring
  const rw = tx(bike.rearWheel);
  const fw = tx(bike.frontWheel);
  spr.circleOutline(bb[0], bb[1], 3, C.SKY_DK);
  spr.line(bb[0], bb[1] - 3, rw[0], rw[1] - 1, C.SKY_DK, 1);
  spr.line(bb[0], bb[1] + 3, rw[0], rw[1] + 1, C.SKY_DK, 1);

  // 5. Vibrant RED 8-bit diamond bicycle frame!
  const sc = tx(bike.seatCluster);
  const ht = tx(bike.headTop);
  const hb = tx(bike.headBottom);
  const st = tx(bike.stemTop);
  const hg = tx(bike.handleGrip);
  const sad = tx(bike.saddle);

  spr.line(rw[0], rw[1], bb[0], bb[1], C.RED, 2);
  spr.line(bb[0], bb[1], sc[0], sc[1], C.RED, 2);
  spr.line(sc[0], sc[1], rw[0], rw[1], C.RED, 1);
  spr.line(sc[0], sc[1], ht[0], ht[1], C.RED, 2);
  spr.line(ht[0], ht[1], hb[0], hb[1], C.RED, 2);
  spr.line(hb[0], hb[1], bb[0], bb[1], C.RED, 2);
  spr.line(ht[0], ht[1], fw[0], fw[1], C.RED, 2);
  spr.line(sc[0], sc[1], ht[0], ht[1], C.ORANGE, 1);

  // Seatpost, handlebar stem, grips, brass bell & saddle
  spr.line(sc[0], sc[1], sad[0], sad[1], C.ICE, 1);
  spr.line(ht[0], ht[1], st[0], st[1], C.ICE, 1);
  spr.line(st[0], st[1], hg[0], hg[1], C.ICE, 2);
  const sadL = txXY(bike.saddle.x - 14, bike.saddle.y);
  const sadR = txXY(bike.saddle.x + 13, bike.saddle.y);
  spr.line(sadL[0], sadL[1], sadR[0], sadR[1], C.BRICK_DK, 2);
  const bellP = tx(bike.bell);
  spr.rect(Math.round(bellP[0]) - 1, Math.round(bellP[1]) - 1, 2, 2, C.GOLD);

  // 6. Pelican tail feathers + plump white torso (2-tone WHITE + ICE belly shading!)
  const tailPoly = [
    txXY(pelican.tailBase.x + 6, pelican.tailBase.y - 8),
    tx(pelican.tailTip),
    txXY(pelican.tailTip.x + 6, pelican.tailTip.y + 8),
    txXY(pelican.tailTip.x + 2, pelican.tailTip.y + 15),
    txXY(pelican.tailBase.x + 4, pelican.tailBase.y + 10),
  ];
  spr.fillPoly(tailPoly, C.ICE);
  spr.line(tailPoly[0][0], tailPoly[0][1], tailPoly[1][0], tailPoly[1][1], C.WHITE, 1);

  const torsoUpper = sampleCubic(
    { x: pelican.tailBase.x + 2, y: pelican.tailBase.y },
    { x: pelican.tailBase.x + 10, y: pelican.chest.y - 26 },
    { x: pelican.chest.x + 12, y: pelican.chest.y - 22 },
    { x: pelican.chest.x + 16, y: pelican.chest.y + 2 },
    8
  );
  const torsoLower = sampleCubic(
    { x: pelican.chest.x + 16, y: pelican.chest.y + 2 },
    { x: pelican.chest.x + 12, y: pelican.hip.y + 13 },
    { x: pelican.hip.x - 14, y: pelican.hip.y + 10 },
    { x: pelican.tailBase.x + 2, y: pelican.tailBase.y },
    8
  );
  const torsoPoly = [...torsoUpper, ...torsoLower].map(([x, y]) => txXY(x, y));
  spr.fillPoly(torsoPoly, C.WHITE);

  const bellyPts = torsoLower.map(([x, y]) => txXY(x, y));
  for (let i = 0; i < bellyPts.length - 1; i++) {
    spr.line(bellyPts[i][0], bellyPts[i][1] - 1, bellyPts[i + 1][0], bellyPts[i + 1][1] - 1, C.ICE, 2);
  }

  // 7. S-Curved Neck (WHITE with subtle ICE dorsal edge)
  const neckLeft = sampleCubic(
    { x: pelican.neckBase.x - 7, y: pelican.neckBase.y + 5 },
    { x: pelican.neckMid.x - 13, y: pelican.neckMid.y + 6 },
    { x: pelican.head.x - 14, y: pelican.head.y + 12 },
    { x: pelican.head.x - 9, y: pelican.head.y + 2 },
    6
  );
  const neckRight = sampleCubic(
    { x: pelican.head.x + 9, y: pelican.head.y + 3 },
    { x: pelican.head.x + 3, y: pelican.head.y + 18 },
    { x: pelican.neckMid.x + 6, y: pelican.neckMid.y + 8 },
    { x: pelican.neckBase.x + 9, y: pelican.neckBase.y + 4 },
    6
  );
  const neckPoly = [...neckLeft, ...neckRight].map(([x, y]) => txXY(x, y));
  spr.fillPoly(neckPoly, C.WHITE);
  const nlTx = neckLeft.map(([x, y]) => txXY(x, y));
  for (let i = 0; i < nlTx.length - 1; i++) {
    spr.line(nlTx[i][0], nlTx[i][1], nlTx[i + 1][0], nlTx[i + 1][1], C.ICE, 1);
  }

  // 8. Signature Golden Gular Pouch!
  const pouchCurve = sampleCubic(
    pelican.beakLowBase,
    pelican.pouchCtrl1,
    pelican.pouchCtrl2,
    pelican.beakLowTip,
    8
  );
  const pouchPoly = [
    ...pouchCurve,
    [pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6],
  ].map(([x, y]) => txXY(x, y));
  spr.fillPoly(pouchPoly, C.GOLD);

  const pCurveTx = pouchCurve.map(([x, y]) => txXY(x, y));
  for (let i = 1; i < pCurveTx.length - 1; i++) {
    spr.line(pCurveTx[i][0], pCurveTx[i][1] - 1, pCurveTx[i + 1][0], pCurveTx[i + 1][1] - 1, C.ORANGE, 1);
  }
  const pouchGlint = txXY(pelican.head.x + 32, pelican.head.y + 10);
  spr.set(Math.round(pouchGlint[0]), Math.round(pouchGlint[1]), C.WHITE);
  spr.set(Math.round(pouchGlint[0]) + 1, Math.round(pouchGlint[1]), C.WHITE);

  // Dark mouth seam between upper bill and pouch
  const mBase = txXY(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 4);
  const mTip = txXY(pelican.beakTip.x - 4, pelican.beakTip.y + 3);
  spr.line(mBase[0], mBase[1], mTip[0], mTip[1], C.INK, 1);

  // 9. Upper Hooked Bill (ORANGE with bright GOLD upper highlight + crisp tip hook)
  const upperBill = sampleQuad(
    pelican.beakTopBase,
    { x: (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52, y: pelican.beakTopBase.y - 2 },
    pelican.beakTip,
    6
  );
  const billPoly = [
    ...upperBill,
    [pelican.beakHook.x, pelican.beakHook.y],
    [pelican.beakTip.x - 4, pelican.beakTip.y + 4],
    [pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5],
  ].map(([x, y]) => txXY(x, y));
  spr.fillPoly(billPoly, C.ORANGE);
  const ubTx = upperBill.map(([x, y]) => txXY(x, y));
  for (let i = 0; i < ubTx.length - 1; i++) {
    spr.line(ubTx[i][0], ubTx[i][1], ubTx[i + 1][0], ubTx[i + 1][1], C.GOLD, 1);
  }

  // 10. Head Crown, Spiky Pixel Crest & Expressive 8-Bit Eye
  const hd = tx(pelican.head);
  spr.fillCircle(hd[0], hd[1], Math.round(15 * k), C.WHITE);
  const c0 = tx(pelican.crest[0]);
  const c1 = tx(pelican.crest[1]);
  const c2 = tx(pelican.crest[2]);
  spr.line(c0[0], c0[1], c1[0], c1[1], C.WHITE, 1);
  spr.line(c0[0], c0[1] + 1, c2[0], c2[1], C.ICE, 1);

  // Crisp expressive 8-bit pixel eye (solid 2x2 jet-black block on bright white crown!)
  const ey = tx(pelican.eye);
  const ex = Math.round(ey[0]);
  const eyy = Math.round(ey[1]);
  spr.rect(ex - 1, eyy - 1, 2, 2, C.INK);

  // 11. Folded Near Wing (ICE + SKY_DK wingtips + internal INK crease!)
  const wLower = sampleQuad(
    { x: pelican.wingNear.root.x - 16, y: pelican.wingNear.root.y + 4 },
    { x: pelican.wingNear.mid.x - 14, y: pelican.wingNear.mid.y + 15 },
    { x: pelican.wingNear.end.x + 2, y: pelican.wingNear.end.y + 3 },
    6
  );
  const wUpper = sampleQuad(
    { x: pelican.wingNear.end.x + 3, y: pelican.wingNear.end.y - 4 },
    { x: pelican.wingNear.root.x + 6, y: pelican.wingNear.root.y - 10 },
    { x: pelican.wingNear.root.x - 16, y: pelican.wingNear.root.y + 4 },
    6
  );
  const wingPoly = [...wLower, ...wUpper].map(([x, y]) => txXY(x, y));
  spr.fillPoly(wingPoly, C.ICE);
  const wfA = txXY(pelican.wingNear.root.x - 11, pelican.wingNear.root.y + 6);
  const wfB = txXY(pelican.wingNear.mid.x - 6, pelican.wingNear.mid.y + 8);
  spr.line(wfA[0], wfA[1], wfB[0], wfB[1], C.SKY_DK, 1);
  const wlTx = wLower.map(([x, y]) => txXY(x, y));
  for (let i = 0; i < wlTx.length - 1; i++) {
    spr.line(wlTx[i][0], wlTx[i][1], wlTx[i + 1][0], wlTx[i + 1][1], C.INK, 1);
  }

  // 12. Near Leg, Near Crank & Pedal on top
  drawLeg(pelican.legNear, C.ORANGE);
  const pNear = tx(bike.pedalNear);
  spr.line(bb[0], bb[1], pNear[0], pNear[1], C.ICE, 1);
  spr.rect(Math.round(pNear[0]) - 2, Math.round(pNear[1]) - 1, 4, 2, C.INK);

  // 13. Apply automatic 1px crisp black outer arcade sprite outline!
  spr.applySpriteOutline(C.INK);

  // 14. Blit sprite cleanly onto main 250x250 pixel canvas!
  buf.blitSprite(spr, worldPixX - ax, groundPixY + jumpPixY - ay);
}

// =============================================================================
// CRISP 8-BIT DOUBLE-BORDERED ERA TITLE CARD (drawn on 1000x1000 for 4K clarity!)
// =============================================================================
function drawPixelEraTitleCard(ctx, meta, localT) {
  const fadeIn = Math.min(1, Math.max(0, (localT - 0.1) / 0.42));
  if (fadeIn <= 0.005) return;

  const x = 28;
  const y = 26;
  const cardW = 384;
  const cardH = 112;
  const p = 4; // Aligned strictly to the 4-unit pixel grid!

  ctx.save();
  ctx.globalAlpha = fadeIn;
  const slideX = Math.round(((1 - fadeIn) * -16) / p) * p;
  ctx.translate(x + slideX, y);

  // Hard 8-bit pixel drop shadow
  ctx.fillStyle = 'rgba(16, 16, 24, 0.72)';
  ctx.fillRect(p * 2, p * 2, cardW, cardH);

  // Outer notched 8-bit black border
  ctx.fillStyle = '#101018';
  ctx.fillRect(p, 0, cardW - p * 2, cardH);
  ctx.fillRect(0, p, cardW, cardH - p * 2);

  // Bright white inner pixel border frame
  ctx.fillStyle = '#fcfcfc';
  ctx.fillRect(p * 2, p, cardW - p * 4, cardH - p * 2);
  ctx.fillRect(p, p * 2, cardW - p * 2, cardH - p * 4);

  // Inner cobalt blue accent border
  ctx.fillStyle = '#2450a8';
  ctx.fillRect(p * 3, p * 2, cardW - p * 6, cardH - p * 4);
  ctx.fillRect(p * 2, p * 3, cardW - p * 4, cardH - p * 6);

  // Deep arcade black interior backing
  ctx.fillStyle = '#101018';
  ctx.fillRect(p * 4, p * 3, cardW - p * 8, cardH - p * 6);
  ctx.fillRect(p * 3, p * 4, cardW - p * 6, cardH - p * 8);

  // Corner gold pixel rivets
  ctx.fillStyle = '#f8d830';
  ctx.fillRect(p * 3, p * 3, p, p);
  ctx.fillRect(cardW - p * 4, p * 3, p, p);
  ctx.fillRect(p * 3, cardH - p * 4, p, p);
  ctx.fillRect(cardW - p * 4, cardH - p * 4, p, p);

  // Left bright gold index badge block ("16")
  ctx.fillStyle = '#f8d830';
  ctx.fillRect(p * 5, p * 5, 46, cardH - p * 10);
  ctx.fillStyle = '#e88038';
  ctx.fillRect(p * 5, cardH - p * 6, 46, p);
  ctx.fillStyle = '#101018';
  ctx.font = '800 25px "Menlo", "SF Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(meta.index).padStart(2, '0'), p * 5 + 23, cardH * 0.5 + 1);

  // Crisp 4K-legible Chinese title + English subtitle + Era date
  const tx = p * 5 + 60;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // Chinese title with crisp hard pixel shadow
  ctx.font = '700 31px "PingFang SC", "Hiragino Sans GB", sans-serif';
  ctx.fillStyle = '#2450a8';
  ctx.fillText(meta.cn, tx + 2, 18);
  ctx.fillStyle = '#fcfcfc';
  ctx.fillText(meta.cn, tx, 16);

  // English title in vibrant coin gold
  ctx.font = '700 17px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#f8d830';
  ctx.fillText(meta.en, tx, 56);

  // Era date in bright 1UP green
  ctx.font = '700 16px "Menlo", "SF Mono", monospace';
  ctx.fillStyle = '#40f068';
  ctx.fillText(meta.era, tx, 79);

  ctx.restore();
}

// =============================================================================
// SCENE EXPORT
// =============================================================================
export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX } = env;

    ensureBuffers();

    // Authentic 12fps quantized internal animation time (camera glides at 60fps!)
    const animT = quantizeTime(globalT, META.quantizeFps || 12);
    const animLocalT = clamp(animT - META.startT, 0, 6.0);

    // 1. Copy pre-baked static 250x250 pixel world into live framebuffer
    liveBuffer.copyFrom(cachedStaticWorld);

    // 2. Animated 12fps clouds, flapping sky birds, fluttering flag, flowers & pit shimmer
    drawAnimatedSkyAndProps(liveBuffer, animT);

    // 3. Spinning golden hexagonal star-coins & collection cross-sparkle bursts
    drawCoinsAndBursts(liveBuffer, animT, animLocalT);

    // 4. Takeoff & landing pixel dust puffs
    drawJumpDustPuffs(liveBuffer, animLocalT);

    // 5. Parabolic bicycle jump & playful wheelie tilt across the pit (Bar 2!)
    let jumpY = 0;
    let tilt = 0;
    if (animLocalT > JUMP_START && animLocalT < JUMP_END) {
      const u = (animLocalT - JUMP_START) / JUMP_DUR;
      jumpY = -JUMP_HEIGHT * 4 * u * (1 - u);
      tilt = -0.22 * Math.sin(u * Math.PI * 2) * (1 - 0.35 * u) - 0.08 * Math.sin(u * Math.PI);
    }

    // Playful beak chomp opening right as pelican gulps each coin mid-jump!
    let beakOpen = 0;
    for (const coin of COINS) {
      const dt = Math.abs(animLocalT - (coin.collectT - 0.04));
      if (dt < 0.16) {
        beakOpen = Math.max(beakOpen, (1 - dt / 0.16) * 0.85);
      }
    }

    // 6. Rasterize 8-bit Pixel Pelican + Bicycle from exact continuous rig pose (12fps!)
    const pose = computePelicanPose(animT, {
      scale: 1.22,
      jumpY,
      tilt,
      beakOpen,
      eyeMode: 'pixel',
    });
    const pelicanPixX = Math.round(pelicanLocalX / PIX_SCALE);
    drawPixelPelican(liveBuffer, spriteBuffer, pose, pelicanPixX, ROAD_PIX_Y);

    // 7. Iconic strong-beat "1UP" blinking pixel banner at localT = 3.00s!
    drawOneUpBanner(liveBuffer, animT, animLocalT);

    // 8. Live top-right 8-bit arcade HUD ("PELICAN RUN · STG 16-1")
    drawPixelHud(liveBuffer, animT, animLocalT);

    // 9. Flush 250x250 pixel framebuffer to offscreen pixel canvas & nearest-neighbor blit 4x!
    liveBuffer.writeToImageData(pixImageData);
    pixCtx.putImageData(pixImageData, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixCanvas, 0, 0, PANEL_SIZE, PANEL_SIZE);
    ctx.restore();

    // 10. Crisp 8-bit stepped double-bordered Era Title Card (top-left quiet zone)
    drawPixelEraTitleCard(ctx, META, localT);
  },
};
