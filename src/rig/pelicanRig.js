/**
 * Parametric Skeletal Pelican + Bicycle Puppet (`src/rig/pelicanRig.js`).
 * Pure kinematics function `computePelicanPose(t, opts)` returns exact joint positions
 * in rig-local coordinates (ground contact at y = 0, facing +X).
 * Every era scene consumes this exact same pose skeleton with its own art-style renderer
 * so pedaling motion remains 100% continuous across every picture frame transition.
 */

import { BEAT_SEC, PANEL_PITCH, SCENE_DURATION, clamp, lerp } from '../beat/timeline.js';

export const WHEEL_RADIUS = 36;
export const BASE_WORLD_SPEED = PANEL_PITCH / SCENE_DURATION; // 170.667 units/sec

/**
 * Analytic 2-bone IK solver in 2D.
 * bendDir = +1 bends toward positive normal (e.g. knee forward), -1 bends opposite.
 */
export function solveTwoBoneIK(root, target, len1, len2, bendDir = 1) {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy) || 1e-4;
  const maxDist = Math.max(1e-3, len1 + len2 - 0.5);
  const minDist = Math.abs(len1 - len2) + 0.5;
  const dist = clamp(rawDist, minDist, maxDist);

  const baseAngle = Math.atan2(dy, dx);
  const cosA = clamp((len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist), -1, 1);
  const angleA = Math.acos(cosA);
  // In canvas coords (+X right, +Y down), bendDir=+1 rotates clockwise (knee forward for downward leg)
  const jointAngle = baseAngle - bendDir * angleA;

  const mid = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };

  const end =
    rawDist <= maxDist
      ? { x: target.x, y: target.y }
      : {
          x: root.x + (dx / rawDist) * maxDist,
          y: root.y + (dy / rawDist) * maxDist,
        };

  return { root: { ...root }, mid, end };
}

/**
 * Compute full pelican + bicycle skeleton for continuous time `t`.
 * Pedal cadence: 1 complete revolution = 2 beats (1.0 s at 120 BPM).
 */
export function computePelicanPose(t, opts = {}) {
  const {
    pedalPhaseOffset = 0,
    worldDistance = t * BASE_WORLD_SPEED,
    scale = 1.24,
    tilt = 0,
    jumpY = 0,
    egyptianBlend = 0,
    windStrength = 0,
    eyeMode = 'normal', // 'normal' | 'egyptian' | 'badaWhiteEye' | 'shock' | 'pixel' | 'closed'
    headNod = 0,
    beakOpen = 0,
    bellRing = 0,
  } = opts;

  // 1 pedal revolution = 2 beats (1.0 s)
  const pedalAngle = (t / (BEAT_SEC * 2)) * Math.PI * 2 + pedalPhaseOffset;
  const wheelAngle = worldDistance / (WHEEL_RADIUS * scale);

  // Subtle vertical cycling bounce (2x pedal frequency) + secondary pouch bounce
  const activeMotion = 1 - egyptianBlend * 0.85;
  const bob = Math.sin(pedalAngle * 2 - 0.35) * 2.8 * activeMotion;
  const pouchBounce = Math.sin(pedalAngle * 2 - 1.15) * 3.8 * activeMotion;
  const tailWag = Math.sin(pedalAngle - 0.5) * 2.5 * activeMotion;

  // Bicycle skeleton (ground contact y = 0)
  const r = WHEEL_RADIUS;
  const rearWheel = { x: -58, y: -r };
  const frontWheel = { x: 58, y: -r };
  const bb = { x: -6, y: -r };
  const seatCluster = { x: -24, y: -88 };
  const saddle = { x: -28, y: -96 };
  const headTop = { x: 35, y: -92 };
  const headBottom = { x: 41, y: -76 };
  const stemTop = { x: 31, y: -112 };
  const handleGrip = { x: 18, y: -110 };
  const bell = { x: 33, y: -108 };

  const crankLen = 17;
  const pedalNear = {
    x: bb.x + Math.cos(pedalAngle) * crankLen,
    y: bb.y + Math.sin(pedalAngle) * crankLen,
  };
  const pedalFar = {
    x: bb.x - Math.cos(pedalAngle) * crankLen,
    y: bb.y - Math.sin(pedalAngle) * crankLen,
  };

  // Pelican body joints
  const hip = { x: -25, y: -102 + bob };
  const chest = {
    x: lerp(5, 8, egyptianBlend),
    y: lerp(-124, -130, egyptianBlend) + bob * 0.85,
  };
  const tailBase = { x: -50, y: -108 + bob * 1.1 };
  const tailTip = { x: -75, y: -119 + bob * 1.15 + tailWag };
  const shoulder = { x: -6, y: -124 + bob * 0.9 };

  // Legs via 2-bone IK (thigh + shin)
  const legNear = solveTwoBoneIK(hip, pedalNear, 35, 38, 1);
  const legFar = solveTwoBoneIK({ x: hip.x + 4, y: hip.y - 1 }, pedalFar, 35, 38, 1);

  // Wings gripping handlebars (with optional Egyptian raised-palm canonical pose)
  const nearTarget = {
    x: lerp(handleGrip.x, 42, egyptianBlend),
    y: lerp(handleGrip.y, -136, egyptianBlend),
  };
  const farTarget = {
    x: lerp(handleGrip.x + 5, -34, egyptianBlend),
    y: lerp(handleGrip.y - 2, -138, egyptianBlend),
  };
  const wingNear = solveTwoBoneIK(shoulder, nearTarget, 26, 26, -1);
  const wingFar = solveTwoBoneIK(
    { x: shoulder.x + 6, y: shoulder.y - 2 },
    farTarget,
    26,
    26,
    egyptianBlend > 0.5 ? 1 : -1
  );

  // Graceful S-curved neck & head
  const neckBase = { x: chest.x + 6, y: chest.y - 8 };
  const neckMid = {
    x: lerp(chest.x + 4, chest.x + 12, egyptianBlend),
    y: chest.y - 34 + bob * 0.6,
  };
  const head = {
    x: lerp(chest.x + 16, chest.x + 18, egyptianBlend),
    y: chest.y - 53 + bob * 0.5 + headNod * 5,
  };

  // Head crest, eye, long hooked bill, and signature gular pouch
  const eye = { x: head.x + 5, y: head.y - 3 };
  const crest = [
    { x: head.x - 10, y: head.y - 9 },
    { x: head.x - 20 - windStrength * 6, y: head.y - 11 + Math.sin(t * 7) * windStrength * 2 },
    { x: head.x - 16 - windStrength * 4, y: head.y - 4 + Math.cos(t * 6) * windStrength * 1.5 },
  ];
  const beakTopBase = { x: head.x + 12, y: head.y - 9 };
  const beakTip = { x: head.x + 78, y: head.y - 2 - beakOpen * 7 };
  const beakHook = { x: beakTip.x + 2, y: beakTip.y + 5 };
  const beakLowBase = { x: head.x + 8, y: head.y + 6 };
  const beakLowTip = { x: head.x + 74, y: head.y + 2 + beakOpen * 9 };
  const pouchCtrl1 = { x: head.x + 24, y: head.y + 28 + pouchBounce + beakOpen * 4 };
  const pouchCtrl2 = { x: head.x + 58, y: head.y + 24 + pouchBounce * 0.85 + beakOpen * 5 };

  return {
    t,
    scale,
    tilt,
    jumpY,
    pedalAngle,
    wheelAngle,
    wheelRadius: r,
    egyptianBlend,
    windStrength,
    eyeMode,
    beakOpen,
    bellRing,
    bike: {
      rearWheel,
      frontWheel,
      bb,
      seatCluster,
      saddle,
      headTop,
      headBottom,
      stemTop,
      handleGrip,
      bell,
      pedalNear,
      pedalFar,
    },
    pelican: {
      hip,
      chest,
      tailBase,
      tailTip,
      shoulder,
      legNear,
      legFar,
      wingNear,
      wingFar,
      neckBase,
      neckMid,
      head,
      eye,
      crest,
      beakTopBase,
      beakTip,
      beakHook,
      beakLowBase,
      beakLowTip,
      pouchCtrl1,
      pouchCtrl2,
    },
  };
}

/**
 * Refined default illustrator renderer for the Pelican + Bicycle rig.
 * Used for Phase 1 skeleton, Intro sketch (with `sketch` palette), Outro ride-by,
 * and as a customizable base for era scenes.
 */
export function drawPelicanBike(ctx, pose, x, y, style = {}) {
  const {
    frameColor = '#c0392b',
    tireColor = '#1e1f24',
    rimColor = '#d8dce0',
    spokeColor = 'rgba(70, 76, 86, 0.55)',
    metalColor = '#4a4f57',
    saddleColor = '#5b3921',
    bellColor = '#e2b243',
    bodyFill = '#f8f5ec',
    wingFill = '#ebe5d6',
    wingTipFill = '#35383f',
    outlineColor = '#1f1c18',
    beakColor = '#e99b38',
    pouchColor = '#f4b545',
    legColor = '#df7d2e',
    eyeColor = '#141414',
    lineWidth = 2.6,
    sketchMode = false,
    silhouetteColor = null,
    shadowAlpha = 0.22,
    spokes = 10,
  } = style;

  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt, jumpY } = pose;

  ctx.save();
  ctx.translate(x, y + jumpY);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const strokeCol = silhouetteColor || outlineColor;

  // Ground contact shadow
  if (shadowAlpha > 0 && !silhouetteColor) {
    ctx.save();
    ctx.fillStyle = `rgba(22, 18, 14, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(0, 3 - jumpY / scale, 88, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Helper: wheel
  const drawWheel = (center) => {
    ctx.save();
    ctx.translate(center.x, center.y);

    // Spokes
    ctx.strokeStyle = silhouetteColor || spokeColor;
    ctx.lineWidth = sketchMode ? 1.1 : 1.3;
    for (let i = 0; i < spokes; i++) {
      const a = wheelAngle + (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.stroke();
    }

    // Rim
    if (!sketchMode && !silhouetteColor) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Tire
    ctx.strokeStyle = silhouetteColor || tireColor;
    ctx.lineWidth = sketchMode ? 3.2 : 5.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Hub
    ctx.fillStyle = silhouetteColor || metalColor;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Helper: webbed foot + 2-bone leg
  const drawLeg = (leg, isFar) => {
    ctx.save();
    ctx.strokeStyle = silhouetteColor || (sketchMode ? outlineColor : isFar ? '#b56120' : legColor);
    ctx.lineWidth = sketchMode ? 3.2 : 4.6;
    ctx.beginPath();
    ctx.moveTo(leg.root.x, leg.root.y);
    ctx.lineTo(leg.mid.x, leg.mid.y);
    ctx.lineTo(leg.end.x, leg.end.y);
    ctx.stroke();

    if (!sketchMode && !silhouetteColor) {
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    // Webbed foot resting on pedal
    ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : isFar ? '#b56120' : legColor);
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leg.end.x - 5, leg.end.y - 2);
    ctx.lineTo(leg.end.x + 12, leg.end.y + 1);
    ctx.lineTo(leg.end.x + 7, leg.end.y + 5);
    ctx.lineTo(leg.end.x - 6, leg.end.y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  // 1. Far leg & far crank/pedal
  drawLeg(pelican.legFar, true);
  ctx.strokeStyle = silhouetteColor || metalColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalFar.x, bike.pedalFar.y);
  ctx.stroke();

  // 2. Far wing behind body
  ctx.save();
  ctx.strokeStyle = strokeCol;
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : wingFill);
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(pelican.wingFar.root.x, pelican.wingFar.root.y);
  ctx.quadraticCurveTo(
    pelican.wingFar.mid.x,
    pelican.wingFar.mid.y + 7,
    pelican.wingFar.end.x,
    pelican.wingFar.end.y
  );
  ctx.stroke();
  ctx.restore();

  // 3. Wheels
  drawWheel(bike.rearWheel);
  drawWheel(bike.frontWheel);

  // 4. Chain & chainring
  ctx.save();
  ctx.strokeStyle = silhouetteColor || metalColor;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(bike.bb.x, bike.bb.y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y - 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y - 4);
  ctx.moveTo(bike.bb.x, bike.bb.y + 10);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y + 4);
  ctx.stroke();
  ctx.restore();

  // 5. Bicycle diamond frame & fork
  ctx.save();
  ctx.strokeStyle = silhouetteColor || (sketchMode ? outlineColor : frameColor);
  ctx.lineWidth = sketchMode ? 3.0 : 4.4;
  ctx.beginPath();
  // Rear triangle
  ctx.moveTo(bike.rearWheel.x, bike.rearWheel.y);
  ctx.lineTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.rearWheel.x, bike.rearWheel.y);
  // Main triangle
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.headBottom.x, bike.headBottom.y);
  ctx.lineTo(bike.bb.x, bike.bb.y);
  // Front fork
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.frontWheel.x, bike.frontWheel.y);
  ctx.stroke();

  // Seatpost & handlebar stem + cruiser bars
  ctx.strokeStyle = silhouetteColor || metalColor;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(bike.seatCluster.x, bike.seatCluster.y);
  ctx.lineTo(bike.saddle.x + 2, bike.saddle.y);
  ctx.moveTo(bike.headTop.x, bike.headTop.y);
  ctx.lineTo(bike.stemTop.x, bike.stemTop.y);
  ctx.quadraticCurveTo(bike.stemTop.x - 4, bike.stemTop.y - 4, bike.handleGrip.x, bike.handleGrip.y);
  ctx.stroke();

  // Saddle
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : saddleColor);
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(bike.saddle.x, bike.saddle.y, 15, 5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass bicycle bell
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : bellColor);
  ctx.beginPath();
  ctx.arc(bike.bell.x, bike.bell.y, 4.8, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 6. Pelican tail feathers + plump torso + neck + beak + head + near wing
  ctx.save();
  ctx.fillStyle = silhouetteColor || bodyFill;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = lineWidth;

  // Tail plumage
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
  ctx.lineTo(pelican.tailTip.x, pelican.tailTip.y);
  ctx.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 8);
  ctx.lineTo(pelican.tailTip.x + 2, pelican.tailTip.y + 15);
  ctx.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torso oval
  ctx.beginPath();
  ctx.moveTo(pelican.tailBase.x + 2, pelican.tailBase.y);
  ctx.bezierCurveTo(
    pelican.tailBase.x + 10,
    pelican.chest.y - 26,
    pelican.chest.x + 12,
    pelican.chest.y - 22,
    pelican.chest.x + 16,
    pelican.chest.y + 2
  );
  ctx.bezierCurveTo(
    pelican.chest.x + 12,
    pelican.hip.y + 12,
    pelican.hip.x - 14,
    pelican.hip.y + 10,
    pelican.tailBase.x + 2,
    pelican.tailBase.y
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 7. S-Curved Neck
  ctx.beginPath();
  ctx.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 4);
  ctx.bezierCurveTo(
    pelican.neckMid.x - 13,
    pelican.neckMid.y + 6,
    pelican.head.x - 14,
    pelican.head.y + 12,
    pelican.head.x - 9,
    pelican.head.y + 2
  );
  ctx.lineTo(pelican.head.x + 9, pelican.head.y + 3);
  ctx.bezierCurveTo(
    pelican.head.x + 3,
    pelican.head.y + 18,
    pelican.neckMid.x + 6,
    pelican.neckMid.y + 8,
    pelican.neckBase.x + 9,
    pelican.neckBase.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 8. Gular pouch + lower bill (signature pelican feature!)
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : pouchColor);
  ctx.beginPath();
  ctx.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
  ctx.bezierCurveTo(
    pelican.pouchCtrl1.x,
    pelican.pouchCtrl1.y,
    pelican.pouchCtrl2.x,
    pelican.pouchCtrl2.y,
    pelican.beakLowTip.x,
    pelican.beakLowTip.y
  );
  ctx.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Upper hooked bill
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : beakColor);
  ctx.beginPath();
  ctx.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
  ctx.quadraticCurveTo(
    (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
    pelican.beakTopBase.y - 2,
    pelican.beakTip.x,
    pelican.beakTip.y
  );
  ctx.lineTo(pelican.beakHook.x, pelican.beakHook.y);
  ctx.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
  ctx.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 9. Head crown + wispy crest feathers
  ctx.fillStyle = silhouetteColor || bodyFill;
  ctx.beginPath();
  ctx.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Crest wisps
  ctx.beginPath();
  ctx.moveTo(pelican.crest[0].x, pelican.crest[0].y);
  ctx.quadraticCurveTo(pelican.crest[1].x + 2, pelican.crest[1].y - 4, pelican.crest[1].x, pelican.crest[1].y);
  ctx.moveTo(pelican.crest[0].x - 1, pelican.crest[0].y + 4);
  ctx.lineTo(pelican.crest[2].x, pelican.crest[2].y);
  ctx.stroke();

  // Eye (supports special era expressions!)
  if (!silhouetteColor) {
    const ex = pelican.eye.x;
    const ey = pelican.eye.y;
    if (pose.eyeMode === 'badaWhiteEye') {
      // Iconic Bada Shanren upward-rolling white eye!
      ctx.fillStyle = '#faf6ec';
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 5.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(ex + 0.5, ey - 1.9, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose.eyeMode === 'egyptian') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#14120e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey);
      ctx.quadraticCurveTo(ex, ey - 5, ex + 6, ey);
      ctx.quadraticCurveTo(ex, ey + 4.5, ex - 6, ey);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14120e';
      ctx.beginPath();
      ctx.arc(ex, ey, 2.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = sketchMode ? bodyFill : '#ffffff';
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex + 1.1, ey - 0.3, 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (!sketchMode) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ex + 1.8, ey - 1.1, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 10. Near wing (folded shoulder feathers + forearm reaching handlebar)
  ctx.fillStyle = silhouetteColor || (sketchMode ? bodyFill : wingFill);
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(pelican.wingNear.root.x - 16, pelican.wingNear.root.y + 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.mid.x - 14,
    pelican.wingNear.mid.y + 15,
    pelican.wingNear.end.x + 2,
    pelican.wingNear.end.y + 3
  );
  ctx.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4);
  ctx.quadraticCurveTo(
    pelican.wingNear.root.x + 6,
    pelican.wingNear.root.y - 10,
    pelican.wingNear.root.x - 16,
    pelican.wingNear.root.y + 4
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Dark wingtip primary feathers accent
  if (!sketchMode && !silhouetteColor) {
    ctx.strokeStyle = wingTipFill;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 7);
    ctx.lineTo(pelican.wingNear.mid.x - 6, pelican.wingNear.mid.y + 8);
    ctx.moveTo(pelican.wingNear.root.x - 4, pelican.wingNear.root.y + 3);
    ctx.lineTo(pelican.wingNear.mid.x + 1, pelican.wingNear.mid.y + 5);
    ctx.stroke();
  }
  ctx.restore();

  // 11. Near leg + near crank & pedal on top
  drawLeg(pelican.legNear, false);
  ctx.strokeStyle = silhouetteColor || metalColor;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(bike.bb.x, bike.bb.y);
  ctx.lineTo(bike.pedalNear.x, bike.pedalNear.y);
  ctx.stroke();

  ctx.fillStyle = silhouetteColor || '#262930';
  ctx.fillRect(bike.pedalNear.x - 6, bike.pedalNear.y - 2, 12, 4);

  ctx.restore();
}
