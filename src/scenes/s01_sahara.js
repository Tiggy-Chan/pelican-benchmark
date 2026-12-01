/**
 * Scene 01: 撒哈拉岩画 · Saharan Rock Art (c. 4000 BCE, Tassili n'Ajjer Bovidian Pastoral style)
 * Time span: 5.0 – 11.0 s (3 bars @ 120 BPM)
 *
 * Authentic sandstone shelter wall layered with p5.brush mineral-ochre washes and dry charcoal,
 * a frieze of Tassili lyre-horned cattle and slender red-ochre pastoralists who halt mid-stride
 * and turn to stare in bewildered awe as the ochre-painted pelican cycles past along ROAD_Y.
 */

import { PANEL_SIZE, ROAD_Y, SCENES_META, clamp, lerp, smoothstep } from '../beat/timeline.js';
import {
  bakeBrush,
  bakeLayer,
  createRng,
  drawEraTitleCard,
  drawSandstoneTexture,
  isBrushReady,
} from '../kit/index.js';
import { computePelicanPose } from '../rig/pelicanRig.js';

const META = SCENES_META[0];

const PALETTE = {
  sandBase: '#c5925d',
  sandLight: '#dfb986',
  sandDark: '#7b4927',
  ironRed: '#7d2616',
  burntSienna: '#a84321',
  yellowOchre: '#d59238',
  kaolin: '#efe2c6',
  manganese: '#321a0e',
  soot: '#22120a',
};

/**
 * Draw grainy mineral-pigment polyline mimicking ochre rubbed on porous sandstone.
 */
function pigmentPath(ctx, pts, { color = PALETTE.ironRed, width = 5, alpha = 0.88, seed = 1, closed = false } = {}) {
  if (!pts || pts.length < 2) return;
  const rng = createRng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Main mineral stroke + broken grain pass
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const j = pass === 0 ? 0.45 : 1.35;
      const px = pts[i][0] + rng.range(-j, j);
      const py = pts[i][1] + rng.range(-j, j);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    if (closed) ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = pass === 0 ? width : width * 0.55;
    ctx.globalAlpha = pass === 0 ? alpha : alpha * 0.42;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw porous mineral-pigment filled polygon with chipped stone flaking.
 */
function pigmentFill(ctx, drawShape, { fill = PALETTE.ironRed, edge = PALETTE.manganese, alpha = 0.88, seed = 7 } = {}) {
  const rng = createRng(seed);
  ctx.save();
  ctx.globalAlpha = alpha;
  drawShape(ctx);
  ctx.fillStyle = fill;
  ctx.fill();

  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = alpha * 0.48;
    ctx.stroke();
  }

  // Natural sandstone rock-pitting flakes showing stone through pigment
  ctx.clip();
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = rng.chance(0.55) ? 'rgba(218, 178, 128, 0.24)' : 'rgba(65, 32, 16, 0.16)';
    ctx.fillRect(rng.range(-120, 120), rng.range(-210, 40), rng.range(1.5, 4.5), rng.range(1.2, 3.6));
  }
  ctx.restore();
}

/**
 * Hand-wobbly mineral rock-art ring for prehistoric bicycle wheels.
 */
function pigmentCircle(ctx, cx, cy, r, { color = PALETTE.manganese, width = 5.5, alpha = 0.88, seed = 11 } = {}) {
  const rng = createRng(seed);
  const segs = 28;
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const rad = r + rng.range(-1.35, 1.35);
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  pigmentPath(ctx, pts, { color, width, alpha, seed: seed + 101 });
}

/**
 * Draw an ancient Tassili negative hand stencil (kaolin mist around splayed fingers).
 */
function drawHandStencil(ctx, cx, cy, scale, rot, seed) {
  const rng = createRng(seed);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Outer misted kaolin/ochre blow-spatter halo
  for (let i = 0; i < 320; i++) {
    const ang = rng.range(0, Math.PI * 2);
    const dist = Math.pow(rng.float(), 0.65) * 66;
    const x = Math.cos(ang) * dist;
    const y = Math.sin(ang) * dist * 1.15;
    ctx.fillStyle = rng.chance(0.75) ? 'rgba(241, 227, 198, 0.26)' : 'rgba(130, 44, 24, 0.16)';
    const s = rng.range(1.2, 3.2);
    ctx.fillRect(x, y, s, s);
  }

  // Negative sandstone palm & 5 splayed fingers masked in underlying rock tone
  ctx.fillStyle = 'rgba(179, 128, 78, 0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 18, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  const fingers = [
    [-22, 4, -0.78, 24, 5.2],
    [-12, -16, -0.25, 34, 4.8],
    [0, -22, 0.0, 38, 4.9],
    [12, -17, 0.22, 34, 4.7],
    [21, -7, 0.45, 25, 4.4],
  ];
  for (const [fx, fy, fa, flen, fw] of fingers) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fa);
    ctx.beginPath();
    ctx.roundRect(-fw * 0.5, -flen, fw, flen + 8, fw * 0.5);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draw an ancient Tassili spiral sun & grazing gazelle frieze on upper sandstone cliff.
 */
function drawUpperCliffArt(ctx) {
  // Ancient red-ochre sun spiral in upper-right quiet cliff space
  ctx.save();
  ctx.translate(820, 178);
  const spiralPts = [];
  for (let i = 0; i <= 76; i++) {
    const a = i * 0.24;
    const r = 4 + i * 0.72;
    spiralPts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  pigmentPath(ctx, spiralPts, { color: PALETTE.burntSienna, width: 4.2, alpha: 0.48, seed: 801 });

  // Outer sun rays
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    pigmentPath(
      ctx,
      [
        [Math.cos(a) * 66, Math.sin(a) * 66],
        [Math.cos(a) * 86, Math.sin(a) * 86],
      ],
      { color: PALETTE.yellowOchre, width: 3.2, alpha: 0.42, seed: 820 + k }
    );
  }
  ctx.restore();

  // Two subtle ancient hand stencils on upper shelter wall
  drawHandStencil(ctx, 646, 152, 0.78, -0.22, 911);
  drawHandStencil(ctx, 922, 275, 0.66, 0.28, 912);

  // Subtle faded acacia tree & distant running gazelle silhouettes (green Sahara!)
  ctx.save();
  ctx.globalAlpha = 0.42;
  // Acacia crown & slender trunk at far left-mid behind frieze
  pigmentPath(
    ctx,
    [
      [115, 515],
      [118, 435],
      [92, 396],
    ],
    { color: PALETTE.sandDark, width: 4.5, alpha: 0.55, seed: 940 }
  );
  pigmentPath(
    ctx,
    [
      [118, 438],
      [148, 400],
    ],
    { color: PALETTE.sandDark, width: 3.5, alpha: 0.52, seed: 941 }
  );
  // Flat umbrella canopy strokes
  for (let i = 0; i < 7; i++) {
    const y = 376 + i * 5;
    pigmentPath(
      ctx,
      [
        [46 + i * 6, y],
        [194 - i * 5, y - 3],
      ],
      { color: '#5c4b27', width: 5.5, alpha: 0.42, seed: 950 + i }
    );
  }

  // Distant tiny ochre antelopes leaping along upper rock ledge (y ~ 350)
  const gazelles = [
    { x: 430, y: 318, s: 0.62 },
    { x: 506, y: 306, s: 0.54 },
  ];
  for (const g of gazelles) {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.scale(g.s, g.s);
    ctx.fillStyle = PALETTE.burntSienna;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 8.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    pigmentPath(
      ctx,
      [
        [20, -4],
        [32, -24],
        [44, -22],
      ],
      { color: PALETTE.burntSienna, width: 4.5, alpha: 0.72, seed: g.x }
    );
    // Swept horns
    pigmentPath(
      ctx,
      [
        [33, -24],
        [22, -44],
        [12, -49],
      ],
      { color: PALETTE.manganese, width: 2.2, alpha: 0.65, seed: g.x + 1 }
    );
    // Leaping legs
    pigmentPath(
      ctx,
      [
        [-18, 6],
        [-34, 24],
      ],
      { color: PALETTE.burntSienna, width: 3.0, alpha: 0.7, seed: g.x + 2 }
    );
    pigmentPath(
      ctx,
      [
        [18, 5],
        [35, 22],
      ],
      { color: PALETTE.burntSienna, width: 3.0, alpha: 0.7, seed: g.x + 3 }
    );
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Draw a Tassili Bovidian long-horned cow that turns its head to stare at the passing pelican!
 */
function drawTassiliCow(ctx, cow, pelicanX, globalT) {
  const { x, y, scale, facing, coat, spotColor, seed } = cow;
  const dx = pelicanX - x;
  const awareness = smoothstep(320, 90, Math.abs(dx));
  // Subtle walk bob until pelican enters awareness zone, then freezes to stare!
  const walkAmt = 1 - awareness * 0.92;
  const stepPhase = globalT * 3.2 + seed;
  const legSwing = Math.sin(stepPhase) * 6 * walkAmt;

  // Head gazes toward pelican when nearby
  const lookDir = dx >= 0 ? 1 : -1;
  const turnHead = awareness * (lookDir !== facing ? 1 : 0.45);
  const headPitch = awareness * 0.24;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);

  // Slender delicate Bovidian legs
  const legCoords = [
    [-34, 10, -38 - legSwing, 54],
    [-22, 12, -20 + legSwing * 0.7, 54],
    [24, 11, 22 - legSwing * 0.8, 54],
    [34, 9, 39 + legSwing, 54],
  ];
  for (let i = 0; i < legCoords.length; i++) {
    const [ax, ay, bx, by] = legCoords[i];
    pigmentPath(
      ctx,
      [
        [ax, ay],
        [(ax + bx) * 0.5 + 2, (ay + by) * 0.5],
        [bx, by],
      ],
      { color: coat, width: 4.0, alpha: 0.86, seed: seed + i * 7 }
    );
  }

  // Thin tail with tuft
  pigmentPath(
    ctx,
    [
      [-44, -4],
      [-56, 12],
      [-58 + Math.sin(globalT * 2.5 + seed) * 4, 28],
    ],
    { color: coat, width: 2.4, alpha: 0.82, seed: seed + 30 }
  );

  // Graceful elongated swayback body with dappled white/ochre hide markings
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-46, -4);
      c.bezierCurveTo(-40, -24, -10, -14, 16, -20);
      c.bezierCurveTo(36, -24, 48, -10, 44, 6);
      c.bezierCurveTo(32, 22, -28, 22, -46, -4);
      c.closePath();
    },
    { fill: coat, edge: PALETTE.manganese, alpha: 0.88, seed: seed + 40 }
  );

  // Authentic Tassili dappled hide patches
  if (spotColor) {
    ctx.save();
    ctx.fillStyle = spotColor;
    ctx.globalAlpha = 0.76;
    ctx.beginPath();
    ctx.ellipse(-10, -2, 18, 10, 0.15, 0, Math.PI * 2);
    ctx.ellipse(16, 2, 12, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Neck, head & iconic sweeping Tassili lyre horns (turning in bewilderment toward pelican!)
  ctx.save();
  ctx.translate(40, -12);
  ctx.rotate(-headPitch + turnHead * 0.18);

  // If pelican already passed behind the cow, flip head back over its shoulder!
  const neckFlip = lookDir !== facing && awareness > 0.45 ? -1 : 1;
  ctx.scale(neckFlip, 1);

  // Neck + muzzle
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-8, 10);
      c.quadraticCurveTo(4, -8, 16, -18);
      c.lineTo(36, -8);
      c.lineTo(32, 0);
      c.quadraticCurveTo(14, 2, 6, 16);
      c.closePath();
    },
    { fill: coat, edge: PALETTE.manganese, alpha: 0.88, seed: seed + 55 }
  );

  // Iconic graceful lyre-shaped white-kaolin horns
  pigmentPath(
    ctx,
    [
      [14, -17],
      [6, -34],
      [12, -52],
      [22, -59],
    ],
    { color: PALETTE.kaolin, width: 3.4, alpha: 0.86, seed: seed + 61 }
  );
  pigmentPath(
    ctx,
    [
      [18, -16],
      [28, -32],
      [34, -49],
      [26, -58],
    ],
    { color: PALETTE.kaolin, width: 3.2, alpha: 0.82, seed: seed + 62 }
  );

  // Small startled kaolin eye dot when staring at pelican
  if (awareness > 0.25) {
    ctx.fillStyle = PALETTE.kaolin;
    ctx.beginPath();
    ctx.arc(21, -11, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.soot;
    ctx.beginPath();
    ctx.arc(22, -11, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Draw a slender Tassili pastoralist herder who halts mid-stride, points at the pelican,
 * and emits subtle rock-art concentric wonder-dots!
 */
function drawTassiliHerder(ctx, herder, pelicanX, globalT, beatPulse) {
  const { x, y, scale, poseType, seed } = herder;
  const dx = pelicanX - x;
  const shock = smoothstep(290, 80, Math.abs(dx)) + smoothstep(-20, -240, dx) * 0.7;
  const clampedShock = clamp(shock, 0, 1);
  const faceDir = dx >= -35 ? 1 : -1;

  const stride = (1 - clampedShock) * Math.sin(globalT * 4.2 + seed) * 9;
  const leanBack = -clampedShock * 0.14 * faceDir;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Elongated Tassili legs
  const hipY = -44;
  pigmentPath(
    ctx,
    [
      [-3, hipY],
      [-10 - stride * 0.4, -20],
      [-14 - stride, 4],
    ],
    { color: PALETTE.ironRed, width: 5.2, alpha: 0.9, seed: seed + 1 }
  );
  pigmentPath(
    ctx,
    [
      [3, hipY],
      [10 + stride * 0.4, -20],
      [14 + stride, 4],
    ],
    { color: PALETTE.ironRed, width: 5.2, alpha: 0.9, seed: seed + 2 }
  );

  // Upper body pivoting slightly backward in astonishment
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(leanBack);

  // Characteristic Tassili triangular/hourglass torso & short white loin wrap
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(-11, -38);
      c.lineTo(11, -38);
      c.lineTo(4, -2);
      c.lineTo(-4, -2);
      c.closePath();
    },
    { fill: PALETTE.ironRed, edge: PALETTE.manganese, alpha: 0.9, seed: seed + 5 }
  );

  // Kaolin waist band & feathered loincloth tails
  pigmentPath(
    ctx,
    [
      [-8, -5],
      [8, -5],
    ],
    { color: PALETTE.kaolin, width: 4.5, alpha: 0.85, seed: seed + 6 }
  );
  pigmentPath(
    ctx,
    [
      [-6, -3],
      [-14, 14],
    ],
    { color: PALETTE.kaolin, width: 2.2, alpha: 0.72, seed: seed + 7 }
  );

  // Round profile head with Tassili white-plume hair ornament
  ctx.fillStyle = PALETTE.ironRed;
  ctx.beginPath();
  ctx.ellipse(faceDir * 2, -52, 8.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Plume / feather ornament at crown
  pigmentPath(
    ctx,
    [
      [-faceDir * 3, -60],
      [-faceDir * 14, -71],
    ],
    { color: PALETTE.kaolin, width: 2.4, alpha: 0.84, seed: seed + 8 }
  );

  // Expressive pointing / astonished arms!
  if (poseType === 'pointer') {
    // Front arm lifts sharply to point straight toward the passing pelican!
    const pointAngle = Math.atan2(ROAD_Y - 120 - (y + hipY - 34), dx);
    const armTargetX = lerp(faceDir * 18, Math.cos(pointAngle) * 34, clampedShock);
    const armTargetY = lerp(-18, -32 + Math.sin(pointAngle) * 26, clampedShock);
    pigmentPath(
      ctx,
      [
        [faceDir * 8, -34],
        [armTargetX * 0.55, (armTargetY - 34) * 0.5],
        [armTargetX, armTargetY],
      ],
      { color: PALETTE.ironRed, width: 4.0, alpha: 0.9, seed: seed + 10 }
    );

    // Back arm holds tall wooden herding staff (tilts down loosely when shocked)
    const staffTopX = -faceDir * 24 - clampedShock * faceDir * 12;
    pigmentPath(
      ctx,
      [
        [-faceDir * 8, -34],
        [-faceDir * 18, -22],
        [-faceDir * 22, -16],
      ],
      { color: PALETTE.ironRed, width: 3.8, alpha: 0.88, seed: seed + 11 }
    );
    pigmentPath(
      ctx,
      [
        [staffTopX, -66],
        [-faceDir * 22, -16],
        [-faceDir * 20, 44],
      ],
      { color: PALETTE.manganese, width: 2.8, alpha: 0.82, seed: seed + 12 }
    );
  } else {
    // Both arms fly upward in deadpan prehistoric disbelief (holding small hunting bow!)
    const raise = clampedShock * 26;
    pigmentPath(
      ctx,
      [
        [-8, -34],
        [-22, -24 - raise * 0.7],
        [-28, -14 - raise],
      ],
      { color: PALETTE.ironRed, width: 3.9, alpha: 0.9, seed: seed + 14 }
    );
    pigmentPath(
      ctx,
      [
        [8, -34],
        [22, -24 - raise * 0.7],
        [30, -16 - raise],
      ],
      { color: PALETTE.ironRed, width: 3.9, alpha: 0.9, seed: seed + 15 }
    );
    // Small Tassili hunting bow in raised hand
    pigmentPath(
      ctx,
      [
        [24, -36 - raise],
        [36, -18 - raise],
        [25, 2 - raise],
      ],
      { color: PALETTE.kaolin, width: 2.4, alpha: 0.8, seed: seed + 16 }
    );
  }

  // Subtle prehistoric rock-art wonder dots & radiating ochre dashes above head when shocked!
  if (clampedShock > 0.35) {
    const markAlpha = smoothstep(0.35, 0.85, clampedShock) * (0.62 + beatPulse * 0.25);
    ctx.save();
    ctx.globalAlpha = markAlpha;
    for (let k = -1; k <= 1; k++) {
      const ang = -Math.PI * 0.5 + k * 0.48;
      const r0 = 18;
      const r1 = 30 + beatPulse * 4;
      pigmentPath(
        ctx,
        [
          [faceDir * 2 + Math.cos(ang) * r0, -64 + Math.sin(ang) * r0],
          [faceDir * 2 + Math.cos(ang) * r1, -64 + Math.sin(ang) * r1],
        ],
        { color: PALETTE.kaolin, width: 2.5, alpha: 0.9, seed: seed + 70 + k }
      );
      ctx.fillStyle = PALETTE.yellowOchre;
      ctx.beginPath();
      ctx.arc(faceDir * 2 + Math.cos(ang) * (r1 + 6), -64 + Math.sin(ang) * (r1 + 6), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Era-native Tassili Mineral-Pigment Pelican + Bicycle renderer.
 * Consumes exact skeleton joints from `computePelicanPose(globalT)` so crossing Frame 0->1
 * and Frame 1->2 stays 100% continuous while looking authentically painted on 6000-year-old rock!
 */
function drawSaharaPelican(ctx, pose, x, y) {
  const { bike, pelican, wheelRadius: r, wheelAngle, scale, tilt } = pose;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  // Mineral ground shadow rub
  ctx.save();
  ctx.fillStyle = 'rgba(46, 20, 9, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 92, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Helper: rough prehistoric ochre wheel + hand-drawn spokes
  const drawRockWheel = (center, seedBase) => {
    ctx.save();
    ctx.translate(center.x, center.y);
    for (let i = 0; i < 8; i++) {
      const a = wheelAngle + (i / 8) * Math.PI * 2;
      pigmentPath(
        ctx,
        [
          [0, 0],
          [Math.cos(a) * (r - 2), Math.sin(a) * (r - 2)],
        ],
        { color: PALETTE.kaolin, width: 1.9, alpha: 0.72, seed: seedBase + i }
      );
    }
    pigmentCircle(ctx, 0, 0, r, { color: PALETTE.manganese, width: 6.0, alpha: 0.9, seed: seedBase + 20 });
    pigmentCircle(ctx, 0, 0, r - 3, { color: PALETTE.ironRed, width: 2.2, alpha: 0.65, seed: seedBase + 21 });
    ctx.fillStyle = PALETTE.yellowOchre;
    ctx.beginPath();
    ctx.arc(0, 0, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Helper: ochre bird leg
  const drawRockLeg = (leg, color, seedBase) => {
    pigmentPath(
      ctx,
      [
        [leg.root.x, leg.root.y],
        [leg.mid.x, leg.mid.y],
        [leg.end.x, leg.end.y],
      ],
      { color, width: 4.8, alpha: 0.9, seed: seedBase }
    );
    // Webbed prehistoric claw foot
    pigmentPath(
      ctx,
      [
        [leg.end.x - 4, leg.end.y],
        [leg.end.x + 11, leg.end.y + 2],
      ],
      { color, width: 4.0, alpha: 0.88, seed: seedBase + 2 }
    );
  };

  // 1. Far leg & crank
  drawRockLeg(pelican.legFar, PALETTE.burntSienna, 201);
  pigmentPath(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalFar.x, bike.pedalFar.y],
    ],
    { color: PALETTE.manganese, width: 3.4, alpha: 0.82, seed: 205 }
  );

  // 2. Wheels
  drawRockWheel(bike.rearWheel, 210);
  drawRockWheel(bike.frontWheel, 250);

  // 3. Rock-art red-ochre bicycle frame
  pigmentPath(
    ctx,
    [
      [bike.rearWheel.x, bike.rearWheel.y],
      [bike.bb.x, bike.bb.y],
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.rearWheel.x, bike.rearWheel.y],
    ],
    { color: PALETTE.ironRed, width: 5.0, alpha: 0.92, seed: 301 }
  );
  pigmentPath(
    ctx,
    [
      [bike.seatCluster.x, bike.seatCluster.y],
      [bike.headTop.x, bike.headTop.y],
      [bike.headBottom.x, bike.headBottom.y],
      [bike.bb.x, bike.bb.y],
    ],
    { color: PALETTE.ironRed, width: 5.2, alpha: 0.94, seed: 302 }
  );
  pigmentPath(
    ctx,
    [
      [bike.headTop.x, bike.headTop.y],
      [bike.frontWheel.x, bike.frontWheel.y],
    ],
    { color: PALETTE.ironRed, width: 4.8, alpha: 0.92, seed: 303 }
  );
  // Handlebars & saddle
  pigmentPath(
    ctx,
    [
      [bike.headTop.x, bike.headTop.y],
      [bike.stemTop.x, bike.stemTop.y],
      [bike.handleGrip.x, bike.handleGrip.y],
    ],
    { color: PALETTE.manganese, width: 3.8, alpha: 0.88, seed: 304 }
  );
  pigmentPath(
    ctx,
    [
      [bike.saddle.x - 13, bike.saddle.y],
      [bike.saddle.x + 13, bike.saddle.y - 1],
    ],
    { color: PALETTE.manganese, width: 6.2, alpha: 0.9, seed: 305 }
  );

  // 4. Pelican body (chalky kaolin white pigment + red-ochre rock-art outline & feather hatch!)
  pigmentFill(
    ctx,
    (c) => {
      // Tail + plump curved body
      c.beginPath();
      c.moveTo(pelican.tailBase.x + 6, pelican.tailBase.y - 8);
      c.lineTo(pelican.tailTip.x - 2, pelican.tailTip.y);
      c.lineTo(pelican.tailTip.x + 6, pelican.tailTip.y + 13);
      c.lineTo(pelican.tailBase.x + 4, pelican.tailBase.y + 10);
      c.bezierCurveTo(
        pelican.hip.x - 10,
        pelican.hip.y + 12,
        pelican.chest.x + 12,
        pelican.hip.y + 12,
        pelican.chest.x + 17,
        pelican.chest.y + 2
      );
      c.bezierCurveTo(
        pelican.chest.x + 12,
        pelican.chest.y - 24,
        pelican.tailBase.x + 12,
        pelican.chest.y - 26,
        pelican.tailBase.x + 6,
        pelican.tailBase.y - 8
      );
      c.closePath();
    },
    { fill: PALETTE.kaolin, edge: PALETTE.ironRed, alpha: 0.9, seed: 320 }
  );

  // 5. Graceful Tassili S-neck in warm kaolin + red-ochre dorsal stripe
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.neckBase.x - 7, pelican.neckBase.y + 5);
      c.bezierCurveTo(
        pelican.neckMid.x - 14,
        pelican.neckMid.y + 6,
        pelican.head.x - 14,
        pelican.head.y + 12,
        pelican.head.x - 9,
        pelican.head.y + 2
      );
      c.lineTo(pelican.head.x + 9, pelican.head.y + 3);
      c.bezierCurveTo(
        pelican.head.x + 3,
        pelican.head.y + 18,
        pelican.neckMid.x + 6,
        pelican.neckMid.y + 8,
        pelican.neckBase.x + 9,
        pelican.neckBase.y + 4
      );
      c.closePath();
    },
    { fill: PALETTE.kaolin, edge: PALETTE.ironRed, alpha: 0.9, seed: 330 }
  );

  // 6. Signature gular pouch (warm golden yellow-ochre mineral wash)
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.beakLowBase.x, pelican.beakLowBase.y);
      c.bezierCurveTo(
        pelican.pouchCtrl1.x,
        pelican.pouchCtrl1.y,
        pelican.pouchCtrl2.x,
        pelican.pouchCtrl2.y,
        pelican.beakLowTip.x,
        pelican.beakLowTip.y
      );
      c.lineTo(pelican.beakLowBase.x + 4, pelican.beakLowBase.y - 6);
      c.closePath();
    },
    { fill: PALETTE.yellowOchre, edge: PALETTE.ironRed, alpha: 0.92, seed: 340 }
  );

  // Upper hooked bill in burnt sienna / iron red
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.beakTopBase.x, pelican.beakTopBase.y);
      c.quadraticCurveTo(
        (pelican.beakTopBase.x + pelican.beakTip.x) * 0.52,
        pelican.beakTopBase.y - 2,
        pelican.beakTip.x,
        pelican.beakTip.y
      );
      c.lineTo(pelican.beakHook.x, pelican.beakHook.y);
      c.lineTo(pelican.beakTip.x - 4, pelican.beakTip.y + 4);
      c.lineTo(pelican.beakLowBase.x + 3, pelican.beakLowBase.y - 5);
      c.closePath();
    },
    { fill: PALETTE.burntSienna, edge: PALETTE.manganese, alpha: 0.92, seed: 345 }
  );

  // Head crown + ochre eye dot + crest wisps
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.arc(pelican.head.x, pelican.head.y, 14.5, 0, Math.PI * 2);
    },
    { fill: PALETTE.kaolin, edge: PALETTE.ironRed, alpha: 0.92, seed: 350 }
  );
  pigmentPath(
    ctx,
    [
      [pelican.crest[0].x, pelican.crest[0].y],
      [pelican.crest[1].x, pelican.crest[1].y],
    ],
    { color: PALETTE.ironRed, width: 2.8, alpha: 0.88, seed: 352 }
  );

  // Expressive rock-art eye (ringed manganese dot)
  ctx.fillStyle = PALETTE.manganese;
  ctx.beginPath();
  ctx.arc(pelican.eye.x, pelican.eye.y, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // 7. Near wing painted in rich iron-oxide red with kaolin feather dashes
  pigmentFill(
    ctx,
    (c) => {
      c.beginPath();
      c.moveTo(pelican.wingNear.root.x - 18, pelican.wingNear.root.y + 4);
      c.quadraticCurveTo(
        pelican.wingNear.mid.x - 14,
        pelican.wingNear.mid.y + 16,
        pelican.wingNear.end.x + 2,
        pelican.wingNear.end.y + 3
      );
      c.lineTo(pelican.wingNear.end.x + 3, pelican.wingNear.end.y - 4);
      c.quadraticCurveTo(
        pelican.wingNear.root.x + 6,
        pelican.wingNear.root.y - 10,
        pelican.wingNear.root.x - 18,
        pelican.wingNear.root.y + 4
      );
      c.closePath();
    },
    { fill: PALETTE.burntSienna, edge: PALETTE.manganese, alpha: 0.9, seed: 360 }
  );
  // Decorative prehistoric white pigment feather markings on wing
  pigmentPath(
    ctx,
    [
      [pelican.wingNear.root.x - 10, pelican.wingNear.root.y + 5],
      [pelican.wingNear.mid.x - 4, pelican.wingNear.mid.y + 7],
    ],
    { color: PALETTE.kaolin, width: 2.2, alpha: 0.78, seed: 362 }
  );

  // 8. Near leg & crank
  drawRockLeg(pelican.legNear, PALETTE.yellowOchre, 370);
  pigmentPath(
    ctx,
    [
      [bike.bb.x, bike.bb.y],
      [bike.pedalNear.x, bike.pedalNear.y],
    ],
    { color: PALETTE.manganese, width: 3.8, alpha: 0.9, seed: 375 }
  );

  ctx.restore();
}

const CATTLE = [
  { x: 148, y: 518, scale: 0.9, facing: 1, coat: PALETTE.burntSienna, spotColor: PALETTE.kaolin, seed: 101 },
  { x: 348, y: 492, scale: 0.84, facing: 1, coat: PALETTE.ironRed, spotColor: PALETTE.yellowOchre, seed: 102 },
  { x: 642, y: 502, scale: 0.9, facing: -1, coat: PALETTE.ironRed, spotColor: PALETTE.kaolin, seed: 103 },
  { x: 766, y: 534, scale: 0.94, facing: -1, coat: PALETTE.manganese, spotColor: PALETTE.kaolin, seed: 104 },
  { x: 904, y: 506, scale: 0.82, facing: -1, coat: PALETTE.burntSienna, spotColor: PALETTE.kaolin, seed: 105 },
];

const HERDERS = [
  { x: 248, y: 556, scale: 1.05, poseType: 'pointer', seed: 201 },
  { x: 515, y: 548, scale: 1.12, poseType: 'amazed', seed: 202 },
  { x: 830, y: 564, scale: 1.04, poseType: 'pointer', seed: 203 },
];

export default {
  meta: META,
  render(ctx, env) {
    const { localT, globalT, pelicanLocalX, renderScale, beat } = env;

    // 1. Baked 4K Tassili sandstone shelter wall + p5.brush mineral pigment washes
    const wall = bakeLayer('s01_sahara_wall_v2', PANEL_SIZE, PANEL_SIZE, renderScale, (bctx, w, h) => {
      // Base stratified Saharan sandstone
      drawSandstoneTexture(bctx, w, h, {
        seed: 4000,
        baseColor: PALETTE.sandBase,
        darkColor: PALETTE.sandDark,
        lightColor: PALETTE.sandLight,
        cracks: 16,
      });

      // Layer real p5.brush mineral-ochre watercolor staining & subtle dry charcoal rock strata
      if (isBrushReady()) {
        const brushLayer = bakeBrush(
          's01_sahara_p5brush_v2',
          4002,
          renderScale,
          (brush) => {
            // Warm mineral iron-oxide washes seeping gently across rock shelter wall
            brush.noStroke();
            brush.fill('#9a4421', 46);
            brush.circle(260, 460, 290);
            brush.fill('#b3622d', 42);
            brush.circle(740, 390, 320);
            brush.fill('#5a2d15', 38);
            brush.circle(500, 920, 380);
            brush.noFill();

            // Subtle dry charcoal & ochre strata ledges (delicate, never overpowering figures!)
            brush.set('charcoal', '#61331a', 0.9);
            brush.spline([
              [0, 588, 0.8],
              [310, 578, 1.0],
              [670, 596, 0.7],
              [1000, 584, 0.9],
            ]);
            brush.set('charcoal', '#482412', 1.1);
            brush.spline([
              [0, 774, 0.9],
              [310, 780, 1.1],
              [700, 776, 0.9],
              [1000, 782, 1.0],
            ]);
          },
          { clearColor: PALETTE.sandBase }
        );
        if (brushLayer) {
          bctx.save();
          bctx.globalCompositeOperation = 'multiply';
          bctx.globalAlpha = 0.48;
          bctx.drawImage(brushLayer, 0, 0, w, h);
          bctx.restore();
        }
      }

      // Soft natural rock-shelter overhang shadow along the very top edge (no stripey bars!)
      const rng = createRng('sahara_overhang');
      bctx.save();
      const topShadow = bctx.createLinearGradient(0, 0, 0, 145);
      topShadow.addColorStop(0, 'rgba(54, 26, 12, 0.42)');
      topShadow.addColorStop(0.55, 'rgba(64, 32, 14, 0.14)');
      topShadow.addColorStop(1, 'rgba(64, 32, 14, 0)');
      bctx.fillStyle = topShadow;
      bctx.beginPath();
      bctx.moveTo(0, 0);
      bctx.lineTo(w, 0);
      bctx.lineTo(w, 95);
      for (let x = w; x >= 0; x -= 55) {
        bctx.lineTo(x, 82 + rng.range(-18, 42));
      }
      bctx.closePath();
      bctx.fill();
      bctx.restore();

      // Upper cliff Tassili frieze art (spiral sun, hand stencils, acacia, leaping gazelles)
      drawUpperCliffArt(bctx);

      // Continuous ochre stone shelf road aligned cleanly to ROAD_Y = 790
      const roadGrad = bctx.createLinearGradient(0, ROAD_Y - 14, 0, PANEL_SIZE);
      roadGrad.addColorStop(0, 'rgba(92, 46, 22, 0.24)');
      roadGrad.addColorStop(0.2, 'rgba(78, 38, 17, 0.42)');
      roadGrad.addColorStop(1, 'rgba(46, 22, 10, 0.68)');
      bctx.fillStyle = roadGrad;
      bctx.fillRect(0, ROAD_Y - 6, w, h - (ROAD_Y - 6));

      // Hand-painted ochre road register line (connects smoothly at x=0 and x=1000!)
      pigmentPath(
        bctx,
        [
          [0, ROAD_Y + 2],
          [240, ROAD_Y + 4],
          [520, ROAD_Y + 1],
          [780, ROAD_Y + 4],
          [1000, ROAD_Y + 2],
        ],
        { color: PALETTE.ironRed, width: 5.5, alpha: 0.78, seed: 440 }
      );
      pigmentPath(
        bctx,
        [
          [0, ROAD_Y + 12],
          [320, ROAD_Y + 15],
          [660, ROAD_Y + 11],
          [1000, ROAD_Y + 13],
        ],
        { color: PALETTE.kaolin, width: 2.2, alpha: 0.45, seed: 441 }
      );

      // Foreground grass tufts & rough sandstone pebbles below road
      for (let i = 0; i < 24; i++) {
        const px = rng.range(16, 984);
        const py = rng.range(ROAD_Y + 28, 968);
        bctx.fillStyle = rng.chance(0.55) ? 'rgba(68, 30, 14, 0.34)' : 'rgba(222, 184, 130, 0.24)';
        bctx.beginPath();
        bctx.ellipse(px, py, rng.range(6, 18), rng.range(3, 8), rng.range(-0.3, 0.3), 0, Math.PI * 2);
        bctx.fill();
      }

      // Diagonal warm desert sunbeam illuminating the sandstone wall + cave-edge shadow vignette
      const sun = bctx.createLinearGradient(120, 0, 820, 900);
      sun.addColorStop(0, 'rgba(255, 228, 170, 0.18)');
      sun.addColorStop(0.5, 'rgba(255, 214, 140, 0.04)');
      sun.addColorStop(1, 'rgba(34, 16, 8, 0.28)');
      bctx.fillStyle = sun;
      bctx.fillRect(0, 0, w, h);

      const vig = bctx.createRadialGradient(w * 0.5, h * 0.48, 280, w * 0.5, h * 0.5, 720);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(36, 16, 7, 0.36)');
      bctx.fillStyle = vig;
      bctx.fillRect(0, 0, w, h);
    });

    ctx.drawImage(wall, 0, 0, PANEL_SIZE, PANEL_SIZE);

    // 2. Reactive midground frieze: Tassili lyre-horned cattle & slender pastoralists
    for (const cow of CATTLE) {
      drawTassiliCow(ctx, cow, pelicanLocalX, globalT);
    }
    for (const herder of HERDERS) {
      drawTassiliHerder(ctx, herder, pelicanLocalX, globalT, beat.beatPulse);
    }

    // 3. Era-native ochre rock-art Pelican + Bicycle riding along ROAD_Y
    const pose = computePelicanPose(globalT, { scale: 1.24 });
    drawSaharaPelican(ctx, pose, pelicanLocalX, ROAD_Y);

    // 4. Era-styled carved sandstone title card (top-left quiet zone)
    drawEraTitleCard(ctx, META, localT, {
      bg: 'rgba(237, 218, 184, 0.88)',
      border: 'rgba(110, 44, 22, 0.56)',
      accent: PALETTE.ironRed,
      titleColor: '#2d150a',
      subColor: '#5c2f18',
      cnFont: '700 31px "Songti SC", "STSong", serif',
      enFont: 'italic 600 17px "Georgia", serif',
      eraFont: '600 15px "Menlo", "PingFang SC", sans-serif',
      x: 40,
      y: 36,
    });
  },
};
