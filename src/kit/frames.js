/**
 * Physical picture frames (画框) separating the 20 eras along the continuous gallery strip,
 * plus crisp, era-styled title cards (中文名 + 英文名 + 年代) legible at both 1080p and 4K.
 */

import { FRAME_THICKNESS, PANEL_SIZE } from '../beat/timeline.js';

const FRAME_STYLES = {
  stone: { outer: '#61422c', inner: '#9b7450', highlight: '#c9a37b', dark: '#372113' },
  gildedStone: { outer: '#8c6927', inner: '#d4af4f', highlight: '#f2d984', dark: '#4a330e' },
  ebony: { outer: '#1d1c1a', inner: '#3f3b35', highlight: '#6c655a', dark: '#0b0a09' },
  scrollWood: { outer: '#523823', inner: '#8a623f', highlight: '#bfa07a', dark: '#2c1c10' },
  scrollSilk: { outer: '#7e6c4f', inner: '#c8ba98', highlight: '#e5dbc2', dark: '#4c3f2a' },
  codex: { outer: '#6d3020', inner: '#b36b3e', highlight: '#e0b37a', dark: '#3d160c' },
  mughalGold: { outer: '#7a5414', inner: '#e2b646', highlight: '#fff0a8', dark: '#3f2806' },
  bamboo: { outer: '#4b3316', inner: '#9b7236', highlight: '#d4ae66', dark: '#291908' },
  lacquer: { outer: '#3a1410', inner: '#7a251c', highlight: '#c48a46', dark: '#1c0806' },
  gildedWood: { outer: '#70511a', inner: '#c99b38', highlight: '#f5dc82', dark: '#3a2709' },
  darkWood: { outer: '#2c1c16', inner: '#5a392b', highlight: '#8a604b', dark: '#150c09' },
  filmReel: { outer: '#181818', inner: '#3c3c3c', highlight: '#767676', dark: '#080808' },
  crtBezel: { outer: '#1d2420', inner: '#3d4a43', highlight: '#738c7e', dark: '#0b0f0d' },
  arcade: { outer: '#191a2e', inner: '#383d6b', highlight: '#66c2ff', dark: '#0b0b14' },
  retroOs: { outer: '#7d7a72', inner: '#c9c5bc', highlight: '#ffffff', dark: '#3f3d38' },
  neonChrome: { outer: '#291042', inner: '#7a2fa8', highlight: '#ff6ae6', dark: '#120521' },
  phoneDark: { outer: '#111216', inner: '#262830', highlight: '#4b4f5e', dark: '#050507' },
  ideDark: { outer: '#141821', inner: '#273042', highlight: '#52b8ff', dark: '#090b10' },
};

/**
 * Draw the physical 3D-molded picture frame border surrounding a 1000x1000 panel
 * (drawn in gallery world space around [x0, y0, PANEL_SIZE, PANEL_SIZE]).
 */
export function drawPictureFrame(ctx, x0, y0, styleKey = 'gildedWood', opts = {}) {
  const s = FRAME_STYLES[styleKey] || FRAME_STYLES.gildedWood;
  const t = FRAME_THICKNESS;
  const half = t * 0.5;
  const ox = x0 - half;
  const oy = y0 - half;
  const ow = PANEL_SIZE + t;
  const oh = PANEL_SIZE + t;

  ctx.save();

  // Soft gallery drop shadow behind frame
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 8;

  // Outer molding rectangle (stroked so interior stays untouched)
  ctx.strokeStyle = s.outer;
  ctx.lineWidth = t;
  ctx.strokeRect(ox, oy, ow, oh);

  ctx.shadowColor = 'transparent';

  // Inner beveled molding band
  ctx.strokeStyle = s.inner;
  ctx.lineWidth = t * 0.46;
  ctx.strokeRect(ox, oy, ow, oh);

  // Crisp top-left highlight & bottom-right rabbet shadow
  ctx.strokeStyle = s.highlight;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0 - 2, y0 - 2, PANEL_SIZE + 4, PANEL_SIZE + 4);

  ctx.strokeStyle = s.dark;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x0 - t + 1, y0 - t + 1, PANEL_SIZE + t * 2 - 2, PANEL_SIZE + t * 2 - 2);

  // Subtle corner mitre joints for authentic gallery picture frame look
  ctx.strokeStyle = s.dark;
  ctx.lineWidth = 1.4;
  ctx.globalAlpha = 0.45;
  const corners = [
    [x0 - t, y0 - t, x0, y0],
    [x0 + PANEL_SIZE + t, y0 - t, x0 + PANEL_SIZE, y0],
    [x0 - t, y0 + PANEL_SIZE + t, x0, y0 + PANEL_SIZE],
    [x0 + PANEL_SIZE + t, y0 + PANEL_SIZE + t, x0 + PANEL_SIZE, y0 + PANEL_SIZE],
  ];
  ctx.beginPath();
  for (const [ax, ay, bx, by] of corners) {
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
  }
  ctx.stroke();

  // Optional glowing pulse when electrified (14->15 special transition!)
  if (opts.electricGlow && opts.electricGlow > 0.01) {
    ctx.globalAlpha = opts.electricGlow;
    ctx.strokeStyle = '#52ff8b';
    ctx.shadowColor = '#39ff7a';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0 - half, y0 - half);
    ctx.lineTo(x0 - half, y0 + PANEL_SIZE + half);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Era-styled title card inside each 1000x1000 panel (中文名 + 英文名 + 年代).
 * Guaranteed crisp legibility at 1080p and 4K.
 */
export function drawEraTitleCard(ctx, meta, localT, customTheme = null) {
  // Smooth fade-in on entry (0.12s -> 0.55s) and gentle hold across the panel
  const fadeIn = Math.min(1, Math.max(0, (localT - 0.1) / 0.42));
  if (fadeIn <= 0.005) return;

  const isDarkBg =
    meta.index === 3 ||
    meta.index === 8 ||
    meta.index === 12 ||
    meta.index === 14 ||
    meta.index === 15 ||
    meta.index === 18 ||
    meta.index === 19 ||
    meta.index === 20;

  const theme = customTheme || {
    bg: isDarkBg ? 'rgba(14, 16, 22, 0.78)' : 'rgba(248, 242, 228, 0.86)',
    border: isDarkBg ? 'rgba(255, 255, 255, 0.28)' : 'rgba(54, 40, 24, 0.34)',
    accent: meta.placeholderAccent || '#b63527',
    titleColor: isDarkBg ? '#f7f4ec' : '#1d1712',
    subColor: isDarkBg ? 'rgba(232, 228, 218, 0.82)' : 'rgba(58, 46, 34, 0.82)',
    cnFont: meta.isInk
      ? '700 32px "Songti SC", "STSong", serif'
      : meta.index >= 15
        ? '700 29px "PingFang SC", "Hiragino Sans GB", sans-serif'
        : '700 31px "Songti SC", "Hiragino Sans GB", serif',
    enFont: meta.index >= 15
      ? '600 15px "Menlo", "SF Mono", monospace'
      : 'italic 500 17px "Georgia", "Bodoni 72", serif',
    eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
    x: 42,
    y: 38,
  };

  const x = theme.x ?? 42;
  const y = theme.y ?? 38;
  const padX = 22;
  const padY = 14;

  ctx.save();
  ctx.globalAlpha = fadeIn;

  // Measure text to fit card snugly
  ctx.font = theme.cnFont;
  const cnW = ctx.measureText(meta.cn).width;
  ctx.font = theme.enFont;
  const enW = ctx.measureText(meta.en).width;
  ctx.font = theme.eraFont;
  const eraW = ctx.measureText(meta.era).width;

  const numBadge = String(meta.index).padStart(2, '0');
  const cardW = Math.max(cnW + 58, enW + 18, eraW + 18) + padX * 2;
  const cardH = 104;

  // Subtle slide-in from left
  const slideX = (1 - fadeIn) * -14;
  ctx.translate(x + slideX, y);

  // Card backing
  ctx.fillStyle = theme.bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, cardW, cardH, 6);
  ctx.fill();

  // Border + left era accent stripe
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = theme.accent;
  ctx.beginPath();
  ctx.roundRect(0, 0, 6, cardH, [6, 0, 0, 6]);
  ctx.fill();

  // Era index numeral
  ctx.font = '700 15px "Menlo", monospace';
  ctx.fillStyle = theme.subColor;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(numBadge, padX, padY + 9);

  // Chinese title
  ctx.font = theme.cnFont;
  ctx.fillStyle = theme.titleColor;
  ctx.fillText(meta.cn, padX + 34, padY);

  // English subtitle
  ctx.font = theme.enFont;
  ctx.fillStyle = theme.subColor;
  ctx.fillText(meta.en, padX + 34, padY + 40);

  // Date / Era line
  ctx.font = theme.eraFont;
  ctx.fillStyle = theme.subColor;
  ctx.fillText(meta.era, padX + 34, padY + 64);

  ctx.restore();
}
