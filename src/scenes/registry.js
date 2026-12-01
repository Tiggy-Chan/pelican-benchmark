/**
 * Master Scene Registry — ALL 20 ART-HISTORY ERAS WIRED!
 * Every single era (01 through 20) is an original, museum-grade procedural scene.
 */

import { SCENES_META } from '../beat/timeline.js';
import s01Sahara from './s01_sahara.js';
import s02Egypt from './s02_egypt.js';
import s03Han from './s03_han.js';
import s04Tang from './s04_tang.js';
import s05Song from './s05_song.js';
import s06Qingming from './s06_qingming.js';
import s07Maya from './s07_maya.js';
import s08Mughal from './s08_mughal.js';
import s09Bada from './s09_bada.js';
import s10Wayang from './s10_wayang.js';
import s11Ukiyoe from './s11_ukiyoe.js';
import s12Vangogh from './s12_vangogh.js';
import s13Munch from './s13_munch.js';
import s14Nosferatu from './s14_nosferatu.js';
import s15Oscilloscope from './s15_oscilloscope.js';
import s16Pixel from './s16_pixel.js';
import s17Chat from './s17_chat.js';
import s18Vaporwave from './s18_vaporwave.js';
import s19Short from './s19_short.js';
import s20Code from './s20_code.js';

export const SCENES = [
  s01Sahara,
  s02Egypt,
  s03Han,
  s04Tang,
  s05Song,
  s06Qingming,
  s07Maya,
  s08Mughal,
  s09Bada,
  s10Wayang,
  s11Ukiyoe,
  s12Vangogh,
  s13Munch,
  s14Nosferatu,
  s15Oscilloscope,
  s16Pixel,
  s17Chat,
  s18Vaporwave,
  s19Short,
  s20Code,
];

if (SCENES.length !== SCENES_META.length) {
  throw new Error(`Expected ${SCENES_META.length} scenes, found ${SCENES.length}`);
}

export function getScene(index) {
  return SCENES[index];
}

export async function applySceneOverridesFromUrl() {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('override');
  if (!raw) return;
  for (const part of raw.split(',')) {
    const [numStr, fileName] = part.split(':').map((s) => s.trim());
    const idx = Number(numStr) - 1;
    if (!Number.isInteger(idx) || idx < 0 || idx >= SCENES.length) continue;
    if (!/^[a-z0-9_]+\.js$/i.test(fileName || '')) continue;
    const mod = await import(`./${fileName}`);
    if (mod && mod.default) {
      SCENES[idx] = mod.default;
    }
  }
}
