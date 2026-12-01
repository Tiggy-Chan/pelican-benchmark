/**
 * Master 120 BPM timeline, world geometry constants, and 20-era metadata
 * for 《鹈鹕测试》 (4K 3840x2160, 137.0 s = 2:17).
 */

export const BPM = 120;
export const TARGET_FPS = 60; // User-confirmed 4K 60fps final export
export const BEAT_SEC = 60 / BPM; // 0.5 s
export const BAR_BEATS = 4;
export const BAR_SEC = BEAT_SEC * BAR_BEATS; // 2.0 s

export const INTRO_DURATION = 5.0; // 2.5 bars = 10 beats
export const SCENE_DURATION = 6.0; // 3 bars = 12 beats per era
export const SCENE_COUNT = 20;
export const SCENES_END = INTRO_DURATION + SCENE_COUNT * SCENE_DURATION; // 125.0 s
export const OUTRO_DURATION = 12.0; // 6 bars = 24 beats
export const TOTAL_DURATION = SCENES_END + OUTRO_DURATION; // 137.0 s (2:17)

// Logical stage & panel coordinates (4K export renders at scale = 2 -> 3840x2160)
export const STAGE_W = 1920;
export const STAGE_H = 1080;
export const PANEL_SIZE = 1000;
export const FRAME_THICKNESS = 24;
export const PANEL_PITCH = PANEL_SIZE + FRAME_THICKNESS; // 1024 world units per panel
export const ROAD_Y = 790; // Shared continuous road contact line in [0..1000] panel coordinates

export const SCENES_META = [
  {
    index: 1,
    id: 's01_sahara',
    cn: '撒哈拉岩画',
    en: 'Saharan Rock Art',
    era: '约前 4000 · c. 4000 BCE',
    heroT: 3.1,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'stone',
    placeholderBg: '#c99b6d',
    placeholderAccent: '#7a331d',
    gag: '赭石岩壁，牧人与牛群停下围观',
  },
  {
    index: 2,
    id: 's02_egypt',
    cn: '埃及壁画',
    en: 'Egyptian Wall Painting',
    era: '约前 1300 · c. 1300 BCE',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'gildedStone',
    placeholderBg: '#e2c98e',
    placeholderAccent: '#1f4f73',
    gag: '王名框写着“鹈鹕测试”，打格底稿，定格标准侧身姿',
    slowdownBar2: true,
  },
  {
    index: 3,
    id: 's03_han',
    cn: '汉画像石拓片',
    en: 'Han Stone Rubbing',
    era: '约 100 · c. 100 CE',
    heroT: 3.0,
    isInk: true,
    quantizeFps: null,
    frameStyle: 'ebony',
    placeholderBg: '#232220',
    placeholderAccent: '#e6dfd0',
    gag: '黑底白线车马出行队列混入一辆鹈鹕自行车',
  },
  {
    index: 4,
    id: 's04_tang',
    cn: '唐代白描',
    en: 'Tang Baimiao Ink Line',
    era: '约 750 · c. 750 CE',
    heroT: 3.2,
    isInk: true,
    quantizeFps: null,
    frameStyle: 'scrollWood',
    placeholderBg: '#ede3ce',
    placeholderAccent: '#25211d',
    gag: '吴带当风：纯墨线羽毛与飘带随风翻飞',
  },
  {
    index: 5,
    id: 's05_song',
    cn: '宋代山水',
    en: 'Song Monumental Landscape',
    era: '约 1000 · c. 1000 CE',
    heroT: 3.2,
    isInk: true,
    quantizeFps: null,
    frameStyle: 'scrollSilk',
    placeholderBg: '#ddd4be',
    placeholderAccent: '#2d312d',
    gag: '巨峰之下鹈鹕极小，镜头推近才找到它',
  },
  {
    index: 6,
    id: 's06_qingming',
    cn: '清明上河图',
    en: 'Along the River Scroll',
    era: '约 1100 · c. 1100 CE',
    heroT: 3.0,
    isInk: true,
    quantizeFps: null,
    frameStyle: 'scrollSilk',
    placeholderBg: '#e6d8b9',
    placeholderAccent: '#587466',
    gag: '水墨淡彩骑过虹桥，桥上路人纷纷回头围观',
  },
  {
    index: 7,
    id: 's07_maya',
    cn: '玛雅抄本',
    en: 'Maya Screenfold Codex',
    era: '约 1200 · c. 1200 CE',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'codex',
    placeholderBg: '#e7d7b4',
    placeholderAccent: '#a83123',
    gag: '折页书一页，玛雅点横数字实时记录踏板圈数',
  },
  {
    index: 8,
    id: 's08_mughal',
    cn: '莫卧儿细密画',
    en: 'Mughal Miniature',
    era: '约 1600 · c. 1600 CE',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'mughalGold',
    placeholderBg: '#274d41',
    placeholderAccent: '#d9aa43',
    gag: '金色花边框与宫廷花园，宾客多视角同时围观',
  },
  {
    index: 9,
    id: 's09_bada',
    cn: '八大山人写意',
    en: 'Bada Shanren Xieyi',
    era: '约 1690 · c. 1690 CE',
    heroT: 3.1,
    isInk: true,
    quantizeFps: null,
    frameStyle: 'scrollWood',
    placeholderBg: '#f2ead9',
    placeholderAccent: '#1a1917',
    gag: '寥寥数笔大片留白，鹈鹕翻出标志性白眼',
  },
  {
    index: 10,
    id: 's10_wayang',
    cn: '爪哇皮影戏',
    en: 'Javanese Wayang Kulit',
    era: '约 1800 · c. 1800 CE',
    heroT: 3.0,
    isInk: false,
    quantizeFps: 10,
    frameStyle: 'bamboo',
    placeholderBg: '#e9c374',
    placeholderAccent: '#2b190d',
    gag: '镂空皮影与操纵杆，8–12fps 顿挫车轮',
  },
  {
    index: 11,
    id: 's11_ukiyoe',
    cn: '浮世绘',
    en: 'Ukiyo-e · Tōkaidō',
    era: '1830s',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'lacquer',
    placeholderBg: '#d8cfb8',
    placeholderAccent: '#234a78',
    gag: '广重东海道风格，骑行在东海道驿路上',
  },
  {
    index: 12,
    id: 's12_vangogh',
    cn: '梵高《星月夜》',
    en: 'The Starry Night',
    era: '1889',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'gildedWood',
    placeholderBg: '#1c3563',
    placeholderAccent: '#f2c744',
    gag: '漩涡星空随自行车轮同步旋转',
  },
  {
    index: 13,
    id: 's13_munch',
    cn: '蒙克《呐喊》',
    en: 'The Scream',
    era: '1893',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'darkWood',
    placeholderBg: '#d46133',
    placeholderAccent: '#23314a',
    gag: '骑过木桥，呐喊者变成被吓到的路人',
  },
  {
    index: 14,
    id: 's14_nosferatu',
    cn: '《诺斯费拉图》',
    en: 'Nosferatu',
    era: '1922',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'filmReel',
    placeholderBg: '#2e2b24',
    placeholderAccent: '#c4b898',
    gag: '楼梯墙上，鹈鹕骑车的长影缓缓爬上去',
  },
  {
    index: 15,
    id: 's15_oscilloscope',
    cn: '示波器矢量图',
    en: 'Oscilloscope Vector',
    era: '1950s',
    heroT: 2.3,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'crtBezel',
    placeholderBg: '#081b0f',
    placeholderAccent: '#39ff7a',
    gag: '14→15影子通电；旋钮转错瞬间扭成李萨如图形再弹回',
  },
  {
    index: 16,
    id: 's16_pixel',
    cn: '8-bit 像素游戏',
    en: '8-bit Pixel Platformer',
    era: '1980s',
    heroT: 3.1,
    isInk: false,
    quantizeFps: 12,
    frameStyle: 'arcade',
    placeholderBg: '#3e7bd6',
    placeholderAccent: '#f7d53b',
    gag: '横版跳坑吃金币，强拍弹出 1UP',
  },
  {
    index: 17,
    id: 's17_chat',
    cn: '早期聊天窗口',
    en: 'Early Chat Messenger',
    era: '2000s',
    heroT: 3.0,
    isInk: false,
    quantizeFps: 8,
    frameStyle: 'retroOs',
    placeholderBg: '#d4d0c8',
    placeholderAccent: '#1f57a8',
    gag: '256色抖动低帧动图，强拍窗口抖动，对方正在输入…',
  },
  {
    index: 18,
    id: 's18_vaporwave',
    cn: '蒸汽波',
    en: 'Vaporwave',
    era: '2010s',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'neonChrome',
    placeholderBg: '#2b1047',
    placeholderAccent: '#ff5cc8',
    gag: '粉紫青渐变、透视网格、低多边形棕榈与大理石胸像',
  },
  {
    index: 19,
    id: 's19_short',
    cn: '竖屏短视频',
    en: 'Vertical Short Video',
    era: '2020s',
    heroT: 3.0,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'phoneDark',
    placeholderBg: '#111218',
    placeholderAccent: '#ff3b6b',
    gag: '9:16 竖屏黑边、点赞与弹幕上飘，进度条走完正好过框',
  },
  {
    index: 20,
    id: 's20_code',
    cn: '代码美学',
    en: 'Code Aesthetics · SVG',
    era: '2020s',
    heroT: 4.8,
    isInk: false,
    quantizeFps: null,
    frameStyle: 'ideDark',
    placeholderBg: '#12151e',
    placeholderAccent: '#69d2ff',
    gag: '深色编辑器逐行写出 SVG，全片最精致的鹈鹕骑车答卷',
  },
].map((meta, idx) => ({
  ...meta,
  startT: INTRO_DURATION + idx * SCENE_DURATION,
  endT: INTRO_DURATION + (idx + 1) * SCENE_DURATION,
  worldX0: idx * PANEL_PITCH,
  worldX1: idx * PANEL_PITCH + PANEL_SIZE,
}));

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = clamp(t, 0, 1);
  return 1 - Math.pow(1 - u, 3);
}

export function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutBack(t, s = 1.45) {
  const u = clamp(t, 0, 1) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

/**
 * Quantize internal animation time for retro scenes while preserving smooth camera motion.
 */
export function quantizeTime(t, fps) {
  if (!fps) return t;
  return Math.floor(t * fps) / fps;
}

/**
 * Compute continuous progress u in [0, 1] across a single 6-second scene.
 * Scenes with `slowdownBar2` (e.g. Egyptian wall painting) decelerate gracefully into
 * a pose hold in bar 2 and accelerate smoothly back to cross the next frame on the beat.
 */
export function sceneProgressU(localT, meta) {
  const raw = clamp(localT / SCENE_DURATION, 0, 1);
  if (!meta || !meta.slowdownBar2) {
    return raw;
  }
  // Smooth S-curve plateau around u = 0.50 during localT in [2.1, 3.8]
  // Constructed as monotonic blend: u(0)=0, u(1)=1, u'(0.5) ~= 0.08
  const k = 0.82;
  const centered = raw - 0.5;
  return raw - (k / (2 * Math.PI)) * Math.sin(2 * Math.PI * raw) * Math.exp(-3.2 * centered * centered);
}

/**
 * Compute continuous pelican center world X for any time t in [0, TOTAL_DURATION].
 * At every frame crossing t = 5 + i*6, worldX lands cleanly on the picture frame seam
 * (i * PANEL_PITCH - FRAME_THICKNESS / 2).
 */
export function getPelicanWorldX(t) {
  const seamOffset = -FRAME_THICKNESS * 0.5;
  const speed = PANEL_PITCH / SCENE_DURATION; // 170.667 units/sec

  if (t < INTRO_DURATION) {
    // Approaches Frame 1 from the left so it hits seam 0 right at t = 5.0
    return seamOffset - (INTRO_DURATION - t) * speed;
  }

  if (t < SCENES_END) {
    const idx = clamp(Math.floor((t - INTRO_DURATION) / SCENE_DURATION), 0, SCENE_COUNT - 1);
    const meta = SCENES_META[idx];
    const localT = t - meta.startT;
    const u = sceneProgressU(localT, meta);
    return meta.worldX0 + seamOffset + u * PANEL_PITCH;
  }

  // After exiting scene 20 (t >= 125.0)
  return SCENE_COUNT * PANEL_PITCH + seamOffset + (t - SCENES_END) * speed;
}

/**
 * Beat, bar, section, and pedal kinematics timing state at time t.
 */
export function getBeatState(rawT) {
  const t = clamp(rawT, 0, TOTAL_DURATION);
  const beat = t / BEAT_SEC;
  const beatIndex = Math.floor(beat);
  const beatPhase = beat - beatIndex;
  const bar = t / BAR_SEC;
  const barIndex = Math.floor(bar);
  const barPhase = bar - barIndex;
  const beatInBar = beatIndex % BAR_BEATS;

  // Pedal revolution: 1 full turn per 2 beats (1.0 s)
  const pedalCycles = t / (BEAT_SEC * 2);
  const pedalAngle = pedalCycles * Math.PI * 2;

  let section = 'scenes';
  let sceneIndex = -1;
  let sceneMeta = null;
  let localT = t;
  let localBar = 0;
  let localBeat = 0;
  let localProgress = 0;

  if (t < INTRO_DURATION) {
    section = 'intro';
    localT = t;
    localBeat = localT / BEAT_SEC;
    localBar = localT / BAR_SEC;
    localProgress = localT / INTRO_DURATION;
  } else if (t < SCENES_END) {
    section = 'scenes';
    sceneIndex = clamp(Math.floor((t - INTRO_DURATION) / SCENE_DURATION), 0, SCENE_COUNT - 1);
    sceneMeta = SCENES_META[sceneIndex];
    localT = t - sceneMeta.startT;
    localBeat = localT / BEAT_SEC;
    localBar = localT / BAR_SEC;
    localProgress = localT / SCENE_DURATION;
  } else {
    section = 'outro';
    localT = t - SCENES_END;
    localBeat = localT / BEAT_SEC;
    localBar = localT / BAR_SEC;
    localProgress = localT / OUTRO_DURATION;
  }

  // Distance in seconds to nearest picture frame crossing (t = 5, 11, 17, ..., 125)
  let framePulse = 0;
  if (t >= INTRO_DURATION - 0.12 && t <= SCENES_END + 0.6) {
    const k = Math.round((t - INTRO_DURATION) / SCENE_DURATION);
    const crossT = INTRO_DURATION + clamp(k, 0, SCENE_COUNT) * SCENE_DURATION;
    const dt = t - crossT;
    if (dt >= -0.08 && dt <= 0.52) {
      if (dt < 0) {
        framePulse = smoothstep(-0.08, 0, dt);
      } else {
        framePulse = Math.pow(1 - dt / 0.52, 2.2);
      }
    }
  }

  // Sharp pulse on every beat (peaks at beatPhase = 0)
  const beatPulse = Math.pow(1 - beatPhase, 3);
  // Downbeat pulse inside scenes (beats 0, 4, 8 of each 12-beat scene)
  const downbeatPhase = ((t - INTRO_DURATION) % BAR_SEC + BAR_SEC) % BAR_SEC / BAR_SEC;
  const strongBeatPulse = Math.pow(1 - downbeatPhase, 3.5);

  return {
    t,
    beat,
    beatIndex,
    beatPhase,
    bar,
    barIndex,
    barPhase,
    beatInBar,
    pedalCycles,
    pedalAngle,
    beatPulse,
    strongBeatPulse,
    framePulse,
    section,
    sceneIndex,
    sceneMeta,
    localT,
    localBeat,
    localBar,
    localProgress,
  };
}
