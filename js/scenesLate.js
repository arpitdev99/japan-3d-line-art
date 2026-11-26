/**
 * Chapters 4 & 5 — True 3D Living-Line Choreography for "SEN 線 — The Red Thread of Dawn":
 *   - Chapter 4 (`tsuru`): True 3D Articulated Faceted Origami Crane Flock (10 Orizuru),
 *                          Lush Multi-Strand Parallel 3D Sakura/Vermilion Silk Wind Ribbon-Sheets,
 *                          40 Swirling 3D Sakura Petals & Full-Depth 3D Taiko-Bashi Arched Drum Bridge
 *   - Chapter 5 (`kintsugi`): True 3D 4-Legged Hyperbolic Vermilion & Gold Tokyo Tower,
 *                             15 Architectural 3D Wireframe Skyscrapers,
 *                             Grand Sweeping 3D Curved Shinkansen Viaduct & Kinetic Speed-Streak Trains,
 *                             Sharp Jagged Branching 3D Molten-Gold Kintsugi Ceramic Fractures &
 *                             Monumental 16-Ring Concentric 3D Rising Dawn Sun Mandala
 *
 * Right-handed 3D world space: +X right, +Y up, -Z forward.
 * 100% living 3D lines via `state.draw` (`strokePath3D`, `polyLine3D`, `line3D`, `arc3D`).
 */

import { evaluateCameraTrack3D } from './lineEngine.js';

const CINEMATIC_LOOP_SECONDS = 16.0;

/* ============================================================================
 * Shared Utilities & 3D Math Helpers
 * ========================================================================== */

function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function subProgress(enter, start, end, clamp) {
  if (end <= start) return enter >= end ? 1 : 0;
  return clamp((enter - start) / (end - start), 0, 1);
}

/**
 * Returns an orthonormal `{ u, v }` basis for a 3D plane tilted by pitch (rx), yaw (ry), and spin (rz).
 */
function makeTiltedBasis(rx, ry, rz = 0) {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const u0x = cz;
  const u0y = sz;
  const v0x = -sz;
  const v0y = cz;

  const rotXY = (x, y) => {
    const y1 = y * cx;
    const z1 = y * sx;
    return {
      x: x * cy + z1 * sy,
      y: y1,
      z: -x * sy + z1 * cy,
    };
  };

  return {
    u: rotXY(u0x, u0y),
    v: rotXY(v0x, v0y),
  };
}

/**
 * Draws a crisp 3D 3-axis star-cross (X, Y, Z) at a world position.
 */
function drawStarCross3D(draw, x, y, z, size, opts) {
  const s = size;
  draw.line3D({ x: x - s, y, z }, { x: x + s, y, z }, opts);
  draw.line3D({ x, y: y - s, z }, { x, y: y + s, z }, opts);
  draw.line3D({ x, y, z: z - s }, { x, y, z: z + s }, opts);
}

function getThemeColors(palette, styleMode, chapterId) {
  if (styleMode === 'wireframe') {
    return {
      ink: '#A8EEFF',
      inkMid: 'rgba(130, 232, 255, 0.66)',
      inkSoft: 'rgba(116, 224, 255, 0.30)',
      accent: chapterId === 'tsuru' ? '#FF87A2' : '#7AF4FF',
      secondary: '#FF6B57',
      gold: '#FFE082',
      goldHot: '#FFF5CC',
      blossomLight: '#C4F4FF',
      cyan: '#7AF4FF',
      lavender: '#9CD8FF',
      indigoRidge: 'rgba(116, 224, 255, 0.38)',
      woodWarm: '#B8EEFF',
      crackBase: 'rgba(130, 232, 255, 0.42)',
      towerBandLight: '#D8F8FF',
      glowBoost: 1.25,
    };
  }

  if (styleMode === 'kintsugi') {
    return {
      ink: '#EAE2CF',
      inkMid: 'rgba(234, 226, 207, 0.58)',
      inkSoft: 'rgba(234, 226, 207, 0.26)',
      accent: '#EFC25C',
      secondary: '#E2573E',
      gold: '#F2C65E',
      goldHot: '#FFF2C2',
      blossomLight: '#F3D29B',
      cyan: '#D6B16A',
      lavender: '#C8A25C',
      indigoRidge: 'rgba(218, 182, 108, 0.36)',
      woodWarm: '#EAE2CF',
      crackBase: 'rgba(234, 226, 207, 0.32)',
      towerBandLight: '#FFF0C2',
      glowBoost: 1.35,
    };
  }

  if (chapterId === 'tsuru') {
    return {
      ink: palette?.ink || '#F7F3EB',
      inkMid: 'rgba(247, 243, 235, 0.64)',
      inkSoft: palette?.inkSoft || 'rgba(247, 243, 235, 0.30)',
      accent: '#FF7EA8',
      secondary: '#FF5447',
      gold: '#F7C96B',
      goldHot: '#FFF0C2',
      blossomLight: '#FFC2D8',
      cyan: '#78D2FF',
      lavender: '#B996FF',
      indigoRidge: '#6E7CC9',
      woodWarm: '#E8D5C8',
      crackBase: 'rgba(247, 243, 235, 0.28)',
      towerBandLight: '#F7F3EB',
      glowBoost: 0,
    };
  }

  // Chapter 5 'kintsugi' in sumi mode (zero shadowBlur for 60 FPS optical clarity)
  return {
    ink: palette?.ink || '#E9E2D0',
    inkMid: 'rgba(233, 226, 208, 0.56)',
    inkSoft: palette?.inkSoft || 'rgba(233, 226, 208, 0.26)',
    accent: palette?.accent || '#E8BC52',
    secondary: palette?.secondary || '#DF4B38',
    gold: '#ECC056',
    goldHot: '#FFF0B8',
    blossomLight: '#F4CE7C',
    cyan: '#8CA8CC',
    lavender: '#A2A0CC',
    indigoRidge: '#7082A8',
    woodWarm: '#E9E2D0',
    crackBase: 'rgba(136, 154, 188, 0.45)',
    towerBandLight: '#F5ECDC',
    glowBoost: 0,
  };
}

/* ============================================================================
 * CHAPTER 4 — TSURU (鶴): 3D Origami Crane Flock, Sakura Wind & Drum Bridge
 * ========================================================================== */

function createTsuruScene() {
  let initialized = false;
  let cranes = [];
  let petals = [];
  let distantHills = [];
  let riverLines = [];
  let nightStars = [];
  let riverLanterns = [];

  const WATER_Y = -3.2;

  function init() {
    if (initialized) return;
    initialized = true;

    const rng = createRng(40419);

    // 1. Two restrained distant 3D misty Yozakura mountain valley contours
    distantHills = [
      { zBase: -50, zBow: 10, yBase: WATER_Y + 0.4, amp: 4.8, freq: 1.35, phase: 0.5, alpha: 0.36 },
      { zBase: -68, zBow: 14, yBase: WATER_Y + 1.6, amp: 7.4, freq: 1.1, phase: 2.3, alpha: 0.24 },
    ];

    // 1b. 24 Yozakura night sky stars across the upper dome
    nightStars = [];
    for (let i = 0; i < 24; i++) {
      nightStars.push({
        x: -34 + rng() * 82,
        y: 9.0 + rng() * 19.0,
        z: -56 + rng() * 30,
        size: 0.20 + rng() * 0.20,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 0.7,
        tintIndex: i % 3,
      });
    }

    // 2. 7 Cleanly Spaced True 3D Faceted Origami Cranes (Orizuru) above the moat & Hirosaki keep
    const formation = [
      // Hero lead ivory origami crane soaring above the moat center-right
      { x: 5.4, y: 6.0, z: -13.5, scale: 2.05, yaw: 0.28, pitch: 0.14, flap: 2.42, phase: 0.25, paper: 'ivory' },
      // Vermilion wingman soaring above the crimson drum bridge
      { x: 11.8, y: 4.9, z: -15.8, scale: 1.72, yaw: 0.22, pitch: 0.12, flap: 2.62, phase: 1.35, paper: 'vermilion' },
      // Kinpaku gold crane banking beside Hirosaki Castle roof
      { x: -1.4, y: 8.6, z: -20.5, scale: 1.68, yaw: 0.34, pitch: 0.13, flap: 2.54, phase: 2.25, paper: 'gold' },
      // Ivory mid-flock glider between the bridge and castle keep
      { x: 2.6, y: 6.4, z: -18.0, scale: 1.64, yaw: 0.26, pitch: 0.14, flap: 2.74, phase: 3.15, paper: 'ivory' },
      // Vermilion eastern crane climbing toward the crescent moon
      { x: 13.4, y: 8.4, z: -21.2, scale: 1.58, yaw: 0.18, pitch: 0.12, flap: 2.82, phase: 4.10, paper: 'vermilion' },
      // High-sky ivory glider left of the crescent moon
      { x: 6.2, y: 10.6, z: -25.4, scale: 1.50, yaw: 0.24, pitch: 0.11, flap: 2.94, phase: 1.90, paper: 'ivory' },
      // Far gold crane rising past the castle spire
      { x: 10.2, y: 9.8, z: -27.8, scale: 1.44, yaw: 0.20, pitch: 0.11, flap: 3.06, phase: 0.70, paper: 'gold' },
    ];

    cranes = formation.map((f, idx) => ({
      baseX: f.x,
      baseY: f.y,
      baseZ: f.z,
      scale: f.scale,
      yaw: f.yaw,
      pitch: f.pitch,
      flapSpeed: f.flap,
      phase: f.phase,
      paper: f.paper,
      hasTrail: idx < 4,
      orbitRx: 1.6 + rng() * 1.1,
      orbitRy: 0.55 + rng() * 0.4,
      orbitRz: 1.5 + rng() * 1.0,
      orbitSpeed: 0.42 + rng() * 0.20,
      enterStart: 0.10 + idx * 0.06,
    }));

    // 3. 24 Swirling 3D Sakura Petals drifting gently across the moat breeze
    petals = [];
    for (let i = 0; i < 24; i++) {
      const band = i % 3;
      const zHome = band === 0 ? -4.5 - rng() * 9 : band === 1 ? -14 - rng() * 10 : -24 - rng() * 10;
      petals.push({
        x: -15 + rng() * 44,
        y: WATER_Y + 1.0 + rng() * 13.5,
        z: zHome,
        vx: 2.1 + rng() * 2.2,
        vy: 0.20 + (rng() - 0.38) * 1.0,
        vz: (rng() - 0.5) * 1.1,
        size: 0.34 + rng() * 0.30,
        yaw: rng() * Math.PI * 2,
        pitch: rng() * Math.PI * 2,
        roll: rng() * Math.PI * 2,
        spinYaw: (rng() - 0.5) * 2.2,
        spinPitch: (rng() - 0.5) * 2.0,
        spinRoll: (rng() - 0.5) * 2.4,
        helixPhase: rng() * Math.PI * 2,
        helixFreq: 1.1 + rng() * 1.2,
        tint: i % 3,
      });
    }

    // 4. 14 Tranquil 3D castle moat water lines beneath and around the crimson drum bridge
    riverLines = [];
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      riverLines.push({
        xStart: -11 + rng() * 22,
        length: 7.0 + rng() * 12.0,
        z: -8 - u * 23 + (rng() - 0.5) * 1.6,
        phase: rng() * Math.PI * 2,
        speed: 0.48 + rng() * 0.50,
        alpha: 0.34 + (1 - Math.abs(u - 0.45)) * 0.16,
        tint: i % 3,
      });
    }

    // 5. 6 Floating Pagoda-Cap Tōrō Nagashi Paper River Lanterns drifting gently along the moat
    riverLanterns = [];
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      riverLanterns.push({
        x0: -6.0 + u * 22.0,
        z: -10.5 - (i % 3) * 3.8 - rng() * 1.5,
        speed: 0.52 + rng() * 0.36,
        phase: rng() * Math.PI * 2,
        size: 0.46 + rng() * 0.12,
        bobAmp: 0.035 + rng() * 0.025,
      });
    }
  }

  // 8-Keyframe Full-3D Multi-Act Director Spline for Chapter 4 (16s cycle):
  // Showcases Hirosaki Castle Keep + Ishigaki + Crimson Drum Bridge + Sakura Trees + Cranes + Tōrō Nagashi lanterns cleanly!
  const TSURU_TRACK = [
    {
      pos: { x: -3.2, y: 3.4, z: 11.2 },
      target: { x: 3.6, y: 3.6, z: -20.0 },
      roll: -0.012,
      fov: 58,
      shot: 'Hirosaki Castle & Drum Bridge',
    },
    {
      // Low moat glide skimming past the floating Tōrō Nagashi lanterns under the arched bridge toward the castle keep
      pos: { x: 14.8, y: 1.2, z: -1.8 },
      target: { x: 4.2, y: 2.2, z: -18.5 },
      roll: -0.032,
      fov: 59,
      shot: 'Lanterns & Bridge Arch',
    },
    {
      // Sweeping past the eastern flowering sakura boughs & golden bridge Giboshi finials
      pos: { x: 24.5, y: 6.2, z: -7.5 },
      target: { x: 4.5, y: 3.8, z: -18.5 },
      roll: -0.036,
      fov: 58,
      shot: 'Yozakura Bank & Finials',
    },
    {
      // Wingman aerial sweep above & beside the 7 spaced 3D origami cranes overlooking the moat
      pos: { x: 21.5, y: 12.2, z: -25.5 },
      target: { x: 2.5, y: 4.6, z: -19.5 },
      roll: -0.028,
      fov: 58,
      shot: 'Soaring With Origami Cranes',
    },
    {
      // Elevated architectural showcase of Hirosaki Castle Keep (Tenshukaku), Chidori-hafu gable & Ishigaki wall
      pos: { x: 7.5, y: 11.4, z: -10.5 },
      target: { x: -2.8, y: 5.4, z: -26.5 },
      roll: 0.018,
      fov: 56,
      shot: 'Hirosaki Castle Keep Aerial',
    },
    {
      // Western sakura bank panorama gazing across the mirror moat at both castle & crimson bridge
      pos: { x: -16.8, y: 5.8, z: -10.2 },
      target: { x: 4.0, y: 3.4, z: -18.8 },
      roll: 0.032,
      fov: 58,
      shot: 'Across the Sakura Moat',
    },
    {
      // Low water-level sweep framing the battered Ishigaki stone wall & moat reflections
      pos: { x: -14.2, y: 2.0, z: 3.8 },
      target: { x: 2.4, y: 3.2, z: -21.0 },
      roll: 0.018,
      fov: 58,
      shot: 'Stone Rampart & Reflections',
    },
    {
      pos: { x: -8.6, y: 3.2, z: 10.4 },
      target: { x: 3.6, y: 3.6, z: -20.0 },
      roll: 0.008,
      fov: 58,
      shot: 'Moonlit Moat Return',
    },
  ];

  function getDefaultCamera() {
    return {
      pos: { x: -3.2, y: 3.4, z: 11.2 },
      target: { x: 3.6, y: 3.6, z: -20.0 },
      roll: 0,
      fov: 58,
      shot: 'Hirosaki Castle & Drum Bridge',
    };
  }

  function getCinematicCamera(t, enter, reducedMotion) {
    if (reducedMotion) return getDefaultCamera();
    const time = Number.isFinite(t) ? t : 0;
    const u = (time / CINEMATIC_LOOP_SECONDS) % 1;
    const frame = evaluateCameraTrack3D(TSURU_TRACK, u, { loop: true });
    frame.pos.y += Math.sin(time * 0.85) * 0.22;
    return frame;
  }

  function transformCranePoint(pt, cx, cy, cz, scale, yaw, pitch, roll) {
    const lx = pt[0] * scale;
    const ly = pt[1] * scale;
    const lz = pt[2] * scale;

    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const y1 = ly * cr - lz * sr;
    const z1 = ly * sr + lz * cr;

    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const x2 = lx * cp - y1 * sp;
    const y2 = lx * sp + y1 * cp;

    const cyw = Math.cos(yaw);
    const syw = Math.sin(yaw);
    const x3 = x2 * cyw + z1 * syw;
    const z3 = -x2 * syw + z1 * cyw;

    return {
      x: cx + x3,
      y: cy + y2,
      z: cz + z3,
    };
  }

  function renderAkaiItoThread3D(state, colors, exitAlpha, t, motionScale, windBiasY) {
    const { draw, enter } = state;
    const rp = draw.easeInOutCubic(subProgress(enter, 0.08, 0.58, draw.clamp));
    if (rp <= 0.01) return;

    const fogOpts = { fogStart: 42, fogEnd: 170 };
    const steps = 26;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = -18 + u * 42;
      const arc = Math.sin(u * Math.PI);
      const theta = u * Math.PI * 2.2 - t * 0.36 * motionScale + 0.5;
      const y = 2.6 + u * 9.6 + Math.sin(theta) * 1.15 + arc * 1.8 + windBiasY * u * 0.6;
      const z = -12.0 - u * 16.0 - Math.cos(theta * 0.85) * 3.2 - arc * 2.4;
      pts.push({ x, y, z });
    }

    // Optical two-pass zero-glow Akai Ito red thread + pale-gold companion filament
    draw.strokePath3D(pts, {
      ...fogOpts,
      color: colors.secondary,
      width: 5.0,
      alpha: 0.18 * exitAlpha,
      progress: rp,
      taper: true,
      glow: 0,
    });
    draw.strokePath3D(pts, {
      ...fogOpts,
      color: colors.secondary,
      width: 2.3,
      alpha: 0.94 * exitAlpha,
      progress: rp,
      taper: true,
      glow: 0,
    });

    const filamentPts = pts.map((pt, idx) => ({
      x: pt.x,
      y: pt.y + Math.sin(idx * 0.58 - t * 1.9 * motionScale) * 0.14,
      z: pt.z + 0.10,
    }));
    draw.strokePath3D(filamentPts, {
      ...fogOpts,
      color: colors.goldHot,
      width: 0.9,
      alpha: 0.50 * exitAlpha,
      progress: rp,
      taper: true,
      glow: 0,
    });
  }

  function renderOrigamiCrane3D(crane, state, colors, exitAlpha, t, motionScale, windBiasX, windBiasY) {
    const { draw, enter } = state;
    const p = draw.easeOutCubic(subProgress(enter, crane.enterStart, crane.enterStart + 0.40, draw.clamp));
    if (p <= 0.01) return;

    const evalCranePos = (timeVal) => {
      const o = timeVal * crane.orbitSpeed * motionScale + crane.phase;
      return {
        x: crane.baseX + Math.cos(o * 0.72) * crane.orbitRx + windBiasX * 0.65,
        y: crane.baseY + Math.sin(o) * crane.orbitRy + windBiasY * 0.45,
        z: crane.baseZ + Math.sin(o * 0.58) * crane.orbitRz,
      };
    };

    const osc = t * crane.orbitSpeed * motionScale + crane.phase;
    const cx = crane.baseX + Math.cos(osc * 0.72) * crane.orbitRx + windBiasX * 0.65;
    const cy = crane.baseY + Math.sin(osc) * crane.orbitRy + windBiasY * 0.45;
    const cz = crane.baseZ + Math.sin(osc * 0.58) * crane.orbitRz;

    // Analytic 3D flight velocity tangent so each origami crane turns & banks naturally into its 3D trajectory!
    const vx = -Math.sin(osc * 0.72) * crane.orbitRx * 0.72 * crane.orbitSpeed;
    const vy = Math.cos(osc) * crane.orbitRy * crane.orbitSpeed;
    const vz = Math.cos(osc * 0.58) * crane.orbitRz * 0.58 * crane.orbitSpeed;
    const horizSpeed = Math.hypot(vx, vz);

    const flapPhase = t * crane.flapSpeed * motionScale + crane.phase;
    const flapAmp = 0.58;
    const innerAngle = Math.sin(flapPhase) * flapAmp + 0.34;
    const outerAngle = Math.sin(flapPhase - 0.52) * (flapAmp * 1.15) + 0.28;

    const dynamicYaw = horizSpeed > 0.08 && motionScale > 0 ? Math.atan2(-vz, vx) : crane.yaw;
    const dynamicPitch =
      horizSpeed > 0.08 && motionScale > 0
        ? draw.clamp(Math.atan2(vy, horizSpeed) * 0.75, -0.32, 0.34)
        : crane.pitch;
    const roll =
      Math.sin(osc * 0.72) * 0.28 * motionScale - windBiasX * 0.05;
    const pitch = dynamicPitch + Math.cos(flapPhase) * 0.05 * motionScale + windBiasY * 0.04;
    const yaw = dynamicYaw;

    const frontChest = [0.42, -0.02, 0.0];
    const rearRump = [-0.40, 0.02, 0.0];
    const dorsalPeak = [0.02, 0.28, 0.0];
    const ventralKeel = [0.02, -0.22, 0.0];
    const leftHip = [0.02, 0.02, -0.22];
    const rightHip = [0.02, 0.02, 0.22];

    const neckMid = [0.68, 0.38, 0.0];
    const headCrown = [0.90, 0.62, 0.0];
    const beakTip = [1.14, 0.50, 0.0];
    const throatFold = [0.80, 0.44, 0.0];

    const tailTip = [-0.96, 0.64, 0.0];
    const tailBase = [-0.48, 0.18, 0.0];

    const innerSpan = 0.56;
    const outerSpan = 1.38;

    const rInnerY = 0.06 + Math.sin(innerAngle) * innerSpan;
    const rInnerZ = 0.21 + Math.cos(innerAngle) * innerSpan;
    const rTipY = rInnerY + Math.sin(outerAngle) * (outerSpan - innerSpan);
    const rTipZ = rInnerZ + Math.cos(outerAngle) * (outerSpan - innerSpan);

    const rCreaseFront = [0.26, rInnerY, rInnerZ];
    const rCreaseBack = [-0.16, rInnerY - 0.04, rInnerZ * 0.92];
    const rWingTip = [-0.02, rTipY, rTipZ];

    const lCreaseFront = [0.26, rInnerY, -rInnerZ];
    const lCreaseBack = [-0.16, rInnerY - 0.04, -rInnerZ * 0.92];
    const lWingTip = [-0.02, rTipY, -rTipZ];

    const xf = (pt) => transformCranePoint(pt, cx, cy, cz, crane.scale, yaw, pitch, roll);

    const W = {
      frontChest: xf(frontChest),
      rearRump: xf(rearRump),
      dorsalPeak: xf(dorsalPeak),
      ventralKeel: xf(ventralKeel),
      leftHip: xf(leftHip),
      rightHip: xf(rightHip),
      neckMid: xf(neckMid),
      headCrown: xf(headCrown),
      beakTip: xf(beakTip),
      throatFold: xf(throatFold),
      tailTip: xf(tailTip),
      tailBase: xf(tailBase),
      rCreaseFront: xf(rCreaseFront),
      rCreaseBack: xf(rCreaseBack),
      rWingTip: xf(rWingTip),
      lCreaseFront: xf(lCreaseFront),
      lCreaseBack: xf(lCreaseBack),
      lWingTip: xf(lWingTip),
    };

    const baseAlpha = 0.96 * exitAlpha;
    let mainColor;
    let creaseColor;
    let crestColor;
    if (crane.paper === 'vermilion') {
      mainColor = colors.secondary;
      creaseColor = colors.blossomLight;
      crestColor = colors.gold;
    } else if (crane.paper === 'gold') {
      mainColor = colors.gold;
      creaseColor = colors.goldHot;
      crestColor = colors.secondary;
    } else {
      mainColor = colors.ink;
      creaseColor = colors.cyan;
      crestColor = colors.accent;
    }

    const mainWidth = 1.95;
    const fogOpts = { fogStart: 40, fogEnd: 160 };

    // Sleek 4-point trailing flight slipstream air-ribbon behind the 6 primary/foreground cranes
    if (crane.hasTrail && p > 0.35) {
      const trailPts = [W.tailTip];
      for (let k = 1; k <= 3; k++) {
        const past = evalCranePos(t - k * 0.14);
        trailPts.push({ x: past.x, y: past.y + crane.scale * 0.12, z: past.z });
      }
      draw.strokePath3D(trailPts, {
        ...fogOpts,
        color: crestColor,
        width: 1.35,
        alpha: 0.42 * p * exitAlpha,
        progress: p,
        taper: true,
        glow: 0,
      });
    }

    // Central Faceted 3D Origami Diamond Pyramid Hull
    draw.polyLine3D([W.frontChest, W.dorsalPeak, W.rearRump, W.ventralKeel, W.frontChest], {
      ...fogOpts, color: mainColor, width: mainWidth, alpha: baseAlpha * 0.96, progress: p, glow: 0,
    });
    draw.polyLine3D([W.leftHip, W.dorsalPeak, W.rightHip, W.ventralKeel, W.leftHip], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.65, alpha: baseAlpha * 0.72, progress: p, glow: 0,
    });
    draw.polyLine3D([W.frontChest, W.leftHip, W.rearRump, W.rightHip, W.frontChest], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.62, alpha: baseAlpha * 0.62, progress: p, glow: 0,
    });

    // Folded Neck, Head & Crisp Beak
    draw.polyLine3D([W.frontChest, W.neckMid, W.headCrown, W.beakTip, W.throatFold, W.frontChest], {
      ...fogOpts, color: mainColor, width: mainWidth * 1.06, alpha: baseAlpha, progress: p, glow: 0,
    });
    draw.polyLine3D([W.leftHip, W.neckMid, W.rightHip], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.56, alpha: baseAlpha * 0.58, progress: p, glow: 0,
    });
    draw.line3D(W.neckMid, W.headCrown, {
      ...fogOpts, color: crestColor, width: mainWidth * 0.95, alpha: baseAlpha * 0.90, progress: p, taper: true, glow: 0,
    });

    // Upturned Folded 3D Tail Spike
    draw.polyLine3D([W.rearRump, W.tailTip, W.tailBase, W.dorsalPeak], {
      ...fogOpts, color: mainColor, width: mainWidth * 0.98, alpha: baseAlpha * 0.95, progress: p, glow: 0,
    });
    draw.polyLine3D([W.leftHip, W.tailBase, W.rightHip], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.54, alpha: baseAlpha * 0.54, progress: p, glow: 0,
    });

    // Left Wing + Transparent Facet Creases
    draw.polyLine3D([W.frontChest, W.lCreaseFront, W.lWingTip, W.lCreaseBack, W.rearRump], {
      ...fogOpts, color: mainColor, width: mainWidth * 1.04, alpha: baseAlpha * 0.95, progress: p, glow: 0,
    });
    draw.polyLine3D([W.leftHip, W.lCreaseFront, W.lCreaseBack, W.leftHip], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.64, alpha: baseAlpha * 0.70, progress: p, glow: 0,
    });
    draw.polyLine3D([W.dorsalPeak, W.lCreaseFront, W.ventralKeel, W.lCreaseBack, W.dorsalPeak], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.52, alpha: baseAlpha * 0.52, progress: p, glow: 0,
    });
    draw.line3D(W.dorsalPeak, W.lWingTip, {
      ...fogOpts, color: crestColor, width: mainWidth * 0.72, alpha: baseAlpha * 0.74, progress: p, taper: true, glow: 0,
    });

    // Right Wing + Transparent Facet Creases
    draw.polyLine3D([W.frontChest, W.rCreaseFront, W.rWingTip, W.rCreaseBack, W.rearRump], {
      ...fogOpts, color: mainColor, width: mainWidth * 1.08, alpha: baseAlpha, progress: p, glow: 0,
    });
    draw.polyLine3D([W.rightHip, W.rCreaseFront, W.rCreaseBack, W.rightHip], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.64, alpha: baseAlpha * 0.72, progress: p, glow: 0,
    });
    draw.polyLine3D([W.dorsalPeak, W.rCreaseFront, W.ventralKeel, W.rCreaseBack, W.dorsalPeak], {
      ...fogOpts, color: creaseColor, width: mainWidth * 0.52, alpha: baseAlpha * 0.54, progress: p, glow: 0,
    });
    draw.line3D(W.dorsalPeak, W.rWingTip, {
      ...fogOpts, color: crestColor, width: mainWidth * 0.74, alpha: baseAlpha * 0.76, progress: p, taper: true, glow: 0,
    });
  }

  function renderDrumBridge3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter, styleMode } = state;
    const bridgeP = draw.easeOutCubic(subProgress(enter, 0.10, 0.70, draw.clamp));
    if (bridgeP <= 0.01) return;

    const balusterP = draw.easeOutCubic(subProgress(enter, 0.22, 0.80, draw.clamp));

    // Elevated cleanly above the moat & framed on a crisp diagonal beside Hirosaki Castle!
    const bx = 8.8;
    const waterY = WATER_Y;
    const bz = -15.2;
    const span = 16.4;
    const archH = 4.4;
    const halfDepth = 1.65;
    const railH = 1.38;
    const deckThick = 0.72;
    const bridgeYaw = 0.28;
    const cosY = Math.cos(bridgeYaw);
    const sinY = Math.sin(bridgeYaw);

    const toWorld = (lx, y, lz) => ({
      x: bx + lx * cosY + lz * sinY,
      y,
      z: bz - lx * sinY + lz * cosY,
    });

    const samples = 24;
    const frontDeck = [];
    const backDeck = [];
    const frontLower = [];
    const midLower = [];
    const backLower = [];
    const frontLowerRail = [];
    const backLowerRail = [];
    const frontMidRail = [];
    const backMidRail = [];
    const frontTopRail = [];
    const backTopRail = [];
    const frontRefl = [];
    const backRefl = [];

    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const lx = (u - 0.5) * span;
      const archCurve = Math.pow(Math.sin(u * Math.PI), 0.86);
      const yDeck = waterY + 0.42 + archCurve * archH;
      const yLower = yDeck - deckThick * (0.68 + 0.48 * (1 - archCurve));
      const yTop = yDeck + railH;
      const yMid = yDeck + railH * 0.54;
      const yLowRail = yDeck + railH * 0.22;

      frontDeck.push(toWorld(lx, yDeck, halfDepth));
      backDeck.push(toWorld(lx, yDeck, -halfDepth));
      frontLower.push(toWorld(lx, yLower, halfDepth));
      midLower.push(toWorld(lx, yLower - 0.08, 0));
      backLower.push(toWorld(lx, yLower, -halfDepth));
      frontLowerRail.push(toWorld(lx, yLowRail, halfDepth));
      backLowerRail.push(toWorld(lx, yLowRail, -halfDepth));
      frontMidRail.push(toWorld(lx, yMid, halfDepth));
      backMidRail.push(toWorld(lx, yMid, -halfDepth));
      frontTopRail.push(toWorld(lx, yTop, halfDepth));
      backTopRail.push(toWorld(lx, yTop, -halfDepth));

      // Shimmering 3D mirrored reflection curving underneath the water plane
      const wave = Math.sin(t * 1.45 * motionScale + u * 12) * (0.14 + archCurve * 0.22);
      const yRefl = waterY - (yDeck - waterY) * 0.36;
      frontRefl.push(toWorld(lx + wave, yRefl, halfDepth));
      backRefl.push(toWorld(lx - wave, yRefl, -halfDepth));
    }

    const railColor = styleMode === 'wireframe' ? colors.accent : colors.secondary;
    const structureColor = colors.ink;
    const deckPlankColor = colors.woodWarm;
    const fogOpts = { fogStart: 42, fogEnd: 165 };

    // 1. 3D River Surface Flow Lines & Mirrored Arch Reflections (cyan & sakura/lavender shimmer, glow: 0)
    draw.strokePath3D(frontRefl, {
      ...fogOpts, color: colors.cyan, width: 1.35, alpha: 0.44 * exitAlpha, progress: bridgeP, taper: true, dryBrush: true, glow: 0,
    });
    draw.strokePath3D(backRefl, {
      ...fogOpts, color: colors.accent, width: 1.05, alpha: 0.30 * exitAlpha, progress: bridgeP, taper: true, glow: 0,
    });

    for (let i = 0; i < riverLines.length; i++) {
      const rl = riverLines[i];
      const drift = Math.sin(t * rl.speed * motionScale + rl.phase) * 1.3;
      const rlColor = rl.tint === 0 ? colors.cyan : rl.tint === 1 ? colors.lavender : colors.accent;
      draw.line3D(
        { x: rl.xStart + drift, y: waterY, z: rl.z },
        { x: rl.xStart + rl.length + drift, y: waterY, z: rl.z + 0.32 },
        { ...fogOpts, color: rlColor, width: rl.tint === 2 ? 1.2 : 0.95, alpha: rl.alpha * exitAlpha * bridgeP, taper: true, glow: 0 }
      );
    }

    // 2. Sculpted Curved Underside Arch Ribs (front, center spine, back) + Underside Cross-Struts & Support Piers
    draw.strokePath3D(backLower, { ...fogOpts, color: railColor, width: 1.5, alpha: 0.54 * exitAlpha, progress: bridgeP, taper: true, glow: 0 });
    draw.strokePath3D(midLower, { ...fogOpts, color: railColor, width: 1.35, alpha: 0.48 * exitAlpha, progress: bridgeP, taper: true, glow: 0 });
    draw.strokePath3D(frontLower, { ...fogOpts, color: railColor, width: 2.0, alpha: 0.80 * exitAlpha, progress: bridgeP, taper: true, dryBrush: true, glow: 0 });

    // Curved underside cross-ribs & deck-to-arch structural struts (visible when looking beneath the dome!)
    for (let i = 2; i <= samples - 2; i += 2) {
      draw.line3D(frontLower[i], backLower[i], {
        ...fogOpts, color: railColor, width: 0.95, alpha: 0.44 * exitAlpha, progress: bridgeP, taper: false, glow: 0,
      });
      draw.line3D(frontDeck[i], frontLower[i], {
        ...fogOpts, color: railColor, width: 0.9, alpha: 0.48 * exitAlpha, progress: bridgeP, taper: false, glow: 0,
      });
      draw.line3D(backDeck[i], backLower[i], {
        ...fogOpts, color: railColor, width: 0.8, alpha: 0.36 * exitAlpha, progress: bridgeP, taper: false, glow: 0,
      });
    }

    const pierIndices = [3, 6, samples - 6, samples - 3];
    for (let i = 0; i < pierIndices.length; i++) {
      const idx = pierIndices[i];
      const fp = frontLower[idx];
      const bp = backLower[idx];
      const fpBot = { x: fp.x, y: waterY - 0.15, z: fp.z };
      const bpBot = { x: bp.x, y: waterY - 0.15, z: bp.z };

      draw.line3D(fp, fpBot, { ...fogOpts, color: structureColor, width: 1.55, alpha: 0.66 * exitAlpha, progress: bridgeP, taper: false, glow: 0 });
      draw.line3D(bp, bpBot, { ...fogOpts, color: structureColor, width: 1.25, alpha: 0.48 * exitAlpha, progress: bridgeP, taper: false, glow: 0 });
      const braceY = waterY + (fp.y - waterY) * 0.48;
      draw.line3D(
        { x: fp.x, y: braceY, z: fp.z },
        { x: bp.x, y: braceY, z: bp.z },
        { ...fogOpts, color: colors.inkMid, width: 1.0, alpha: 0.48 * exitAlpha, progress: bridgeP, taper: false, glow: 0 }
      );
    }

    // 3. Twin 3D Curved Deck Arches & Dense Rhythmic Wooden Cross-Planks
    draw.strokePath3D(backDeck, { ...fogOpts, color: structureColor, width: 2.25, alpha: 0.78 * exitAlpha, progress: bridgeP, taper: true, glow: 0 });
    draw.strokePath3D(frontDeck, { ...fogOpts, color: structureColor, width: 2.9, alpha: 0.94 * exitAlpha, progress: bridgeP, taper: true, dryBrush: true, glow: 0 });

    for (let i = 1; i < samples; i++) {
      draw.line3D(frontDeck[i], backDeck[i], {
        ...fogOpts, color: i % 2 === 0 ? deckPlankColor : railColor, width: i % 2 === 0 ? 1.15 : 0.9, alpha: (i % 2 === 0 ? 0.64 : 0.44) * exitAlpha, progress: bridgeP, taper: false, glow: 0,
      });
    }

    // 4. Approach Landings & Ornate 3D Golden Giboshi Finials with bright inner goldHot highlight
    const approachLen = 2.0;
    const drawGiboshi3D = (pt, alphaScale) => {
      const fh = 0.54;
      const fw = 0.25;
      const fx = pt.x;
      const fy = pt.y;
      const fz = pt.z;
      const a = 0.96 * alphaScale * exitAlpha;
      draw.polyLine3D(
        [
          { x: fx, y: fy + fh, z: fz },
          { x: fx + fw, y: fy + fh * 0.42, z: fz },
          { x: fx, y: fy, z: fz },
          { x: fx - fw, y: fy + fh * 0.42, z: fz },
          { x: fx, y: fy + fh, z: fz },
        ],
        { ...fogOpts, color: colors.gold, width: 1.4, alpha: a, glow: 0 }
      );
      draw.polyLine3D(
        [
          { x: fx, y: fy + fh, z: fz },
          { x: fx, y: fy + fh * 0.42, z: fz + fw },
          { x: fx, y: fy, z: fz },
          { x: fx, y: fy + fh * 0.42, z: fz - fw },
          { x: fx, y: fy + fh, z: fz },
        ],
        { ...fogOpts, color: colors.gold, width: 1.2, alpha: a * 0.88, glow: 0 }
      );
      draw.line3D(
        { x: fx, y: fy + 0.08, z: fz },
        { x: fx, y: fy + fh * 0.9, z: fz },
        { ...fogOpts, color: colors.goldHot, width: 1.15, alpha: a * 0.9, taper: true, glow: 0 }
      );
    };

    if (balusterP > 0.01) {
      for (const endSign of [-1, 1]) {
        const lx0 = endSign * (span * 0.5);
        const lx1 = lx0 + endSign * approachLen;
        const yBase = waterY + 0.42;
        const yTop = yBase + railH;
        const yMid = yBase + railH * 0.54;

        for (const zSign of [1, -1]) {
          const lz = zSign * halfDepth;
          const isFront = zSign > 0;
          const pOuterBot = toWorld(lx1, yBase, lz);
          const pOuterTop = toWorld(lx1, yTop + 0.40, lz);
          const pInnerTop = toWorld(lx0, yTop, lz);
          const pInnerMid = toWorld(lx0, yMid, lz);
          const pOuterMid = toWorld(lx1, yMid, lz);

          draw.line3D(pOuterBot, pOuterTop, { ...fogOpts, color: railColor, width: isFront ? 1.95 : 1.55, alpha: (isFront ? 0.92 : 0.72) * exitAlpha, progress: balusterP, taper: false, glow: 0 });
          draw.line3D(pInnerTop, toWorld(lx1, yTop, lz), { ...fogOpts, color: railColor, width: isFront ? 2.15 : 1.75, alpha: (isFront ? 0.92 : 0.72) * exitAlpha, progress: balusterP, taper: false, glow: 0 });
          draw.line3D(pInnerMid, pOuterMid, { ...fogOpts, color: railColor, width: isFront ? 1.35 : 1.05, alpha: (isFront ? 0.76 : 0.56) * exitAlpha, progress: balusterP, taper: false, glow: 0 });
          if (balusterP > 0.55) {
            drawGiboshi3D(pOuterTop, (isFront ? 1 : 0.78) * ((balusterP - 0.55) / 0.45));
          }
        }
        draw.line3D(toWorld(lx1, yBase, halfDepth), toWorld(lx1, yBase, -halfDepth), {
          ...fogOpts, color: structureColor, width: 1.5, alpha: 0.68 * exitAlpha, progress: balusterP, taper: false, glow: 0,
        });
      }

      // 5. Vertical Balusters & Golden Giboshi Finials across the Arch
      const balusterCount = 12;
      for (let i = 0; i <= balusterCount; i++) {
        const idx = Math.round((i / balusterCount) * samples);
        const isKeyPost = i === 0 || i === balusterCount || i === 4 || i === balusterCount - 4;
        const postExtend = isKeyPost ? 0.38 : 0;

        for (let side = 0; side < 2; side++) {
          const isFront = side === 0;
          const bot = isFront ? frontDeck[idx] : backDeck[idx];
          const top = isFront ? frontTopRail[idx] : backTopRail[idx];
          const topExt = { x: top.x, y: top.y + postExtend, z: top.z };

          draw.line3D(bot, topExt, {
            ...fogOpts,
            color: isKeyPost ? railColor : structureColor,
            width: (isKeyPost ? 1.9 : 1.15) * (isFront ? 1 : 0.85),
            alpha: (isKeyPost ? 0.92 : 0.62) * (isFront ? 1 : 0.78) * exitAlpha,
            progress: balusterP,
            taper: false,
            glow: 0,
          });

          if (isKeyPost && balusterP > 0.55) {
            drawGiboshi3D(topExt, (isFront ? 1 : 0.76) * ((balusterP - 0.55) / 0.45));
          }
        }
      }

      // 6. Triple Curved Vermilion Handrails (Top, Mid, Lower Curb on BOTH Faces!)
      draw.strokePath3D(backLowerRail, { ...fogOpts, color: railColor, width: 0.95, alpha: 0.44 * exitAlpha, progress: balusterP, taper: true, glow: 0 });
      draw.strokePath3D(backMidRail, { ...fogOpts, color: railColor, width: 1.2, alpha: 0.58 * exitAlpha, progress: balusterP, taper: true, glow: 0 });
      draw.strokePath3D(backTopRail, { ...fogOpts, color: railColor, width: 2.0, alpha: 0.82 * exitAlpha, progress: balusterP, taper: true, glow: 0 });
      draw.strokePath3D(frontLowerRail, { ...fogOpts, color: railColor, width: 1.15, alpha: 0.64 * exitAlpha, progress: balusterP, taper: true, glow: 0 });
      draw.strokePath3D(frontMidRail, { ...fogOpts, color: railColor, width: 1.5, alpha: 0.80 * exitAlpha, progress: balusterP, taper: true, glow: 0 });
      draw.strokePath3D(frontTopRail, { ...fogOpts, color: railColor, width: 2.55, alpha: 0.96 * exitAlpha, progress: balusterP, taper: true, dryBrush: true, glow: 0 });
    }
  }

  function renderSakuraPetals3D(state, colors, exitAlpha, t, motionScale, windBiasX, windBiasY) {
    const { draw, enter, dt } = state;
    const petalP = draw.easeOutCubic(subProgress(enter, 0.24, 0.88, draw.clamp));
    if (petalP <= 0.01) return;

    const stepDt = Math.min(0.05, dt || 0.016) * motionScale;
    const petalPalette = [colors.accent, colors.blossomLight, colors.goldHot];

    const localPetal = [
      [-0.58, 0.0],
      [-0.10, -0.56],
      [0.40, -0.48],
      [0.64, -0.15],
      [0.34, 0.0],
      [0.64, 0.15],
      [0.40, 0.48],
      [-0.10, 0.56],
      [-0.58, 0.0],
    ];

    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i];

      if (stepDt > 0) {
        const swirl = t * pt.helixFreq + pt.helixPhase;
        pt.x += (pt.vx + windBiasX * 1.6) * stepDt;
        pt.y += (pt.vy + Math.cos(swirl) * 0.65 + windBiasY * 1.1) * stepDt;
        pt.z += (pt.vz + Math.sin(swirl) * 0.75) * stepDt;

        pt.yaw += pt.spinYaw * stepDt;
        pt.pitch += pt.spinPitch * stepDt;
        pt.roll += pt.spinRoll * stepDt;

        if (pt.x > 34) pt.x = -18;
        else if (pt.x < -20) pt.x = 32;
        if (pt.y > 15.5) pt.y = WATER_Y + 0.8;
        else if (pt.y < WATER_Y) pt.y = 14.5;
        if (pt.z > 4.5) pt.z = -34;
        else if (pt.z < -36) pt.z = 3.5;
      }

      const cy = Math.cos(pt.yaw);
      const sy = Math.sin(pt.yaw);
      const cp = Math.cos(pt.pitch);
      const sp = Math.sin(pt.pitch);
      const cr = Math.cos(pt.roll);
      const sr = Math.sin(pt.roll);

      const s = pt.size;
      const worldPts = new Array(localPetal.length);
      for (let k = 0; k < localPetal.length; k++) {
        const lx = localPetal[k][0] * s;
        const ly = localPetal[k][1] * s;
        const rx = lx * cr - ly * sr;
        const ry = lx * sr + ly * cr;
        const py = ry * cp;
        const pz = ry * sp;
        worldPts[k] = {
          x: pt.x + rx * cy + pz * sy,
          y: pt.y + py,
          z: pt.z - rx * sy + pz * cy,
        };
      }

      draw.strokePath3D(worldPts, {
        color: petalPalette[pt.tint],
        width: 1.35,
        alpha: 0.86 * petalP * exitAlpha,
        taper: false,
        glow: 0,
        fogStart: 32,
        fogEnd: 125,
      });
    }
  }

  function renderHirosakiCastle3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const castleP = draw.easeOutCubic(subProgress(enter, 0.08, 0.64, draw.clamp));
    if (castleP <= 0.01) return;

    const roofP = draw.easeOutCubic(subProgress(enter, 0.18, 0.78, draw.clamp));
    const CASTLE_POS = { x: -3.0, y: WATER_Y, z: -26.5 };
    const castleYaw = 0.24;
    const cosY = Math.cos(castleYaw);
    const sinY = Math.sin(castleYaw);
    const fogOpts = { fogStart: 50, fogEnd: 190 };

    const toW = (lx, ly, lz) => ({
      x: CASTLE_POS.x + lx * cosY + lz * sinY,
      y: CASTLE_POS.y + ly,
      z: CASTLE_POS.z - lx * sinY + lz * cosY,
    });

    const rectPts = (hw, hd) => [
      [-hw, hd],
      [hw, hd],
      [hw, -hd],
      [-hw, -hd],
    ];

    const drawRectAt = (y, hw, hd, color, width, alpha, prog = castleP) => {
      const c = rectPts(hw, hd).map(([x, z]) => toW(x, y, z));
      draw.polyLine3D([...c, c[0]], {
        ...fogOpts,
        color,
        width,
        alpha: alpha * exitAlpha,
        progress: prog,
        glow: 0,
      });
    };

    const drawWindowBay = (cx, yBot, w, h, wallCoord, isFrontWall) => {
      const hw = w * 0.5;
      const pts = isFrontWall
        ? [
            toW(cx - hw, yBot, wallCoord),
            toW(cx + hw, yBot, wallCoord),
            toW(cx + hw, yBot + h, wallCoord),
            toW(cx - hw, yBot + h, wallCoord),
          ]
        : [
            toW(wallCoord, yBot, cx - hw),
            toW(wallCoord, yBot, cx + hw),
            toW(wallCoord, yBot + h, cx + hw),
            toW(wallCoord, yBot + h, cx - hw),
          ];
      draw.polyLine3D([...pts, pts[0]], {
        ...fogOpts,
        color: colors.woodWarm,
        width: 1.15,
        alpha: 0.80 * exitAlpha,
        progress: castleP,
        glow: 0,
      });
      // Warm interior shoji glow mullions (zero shadowBlur!)
      for (const frac of [-0.24, 0.24]) {
        const p0 = isFrontWall
          ? toW(cx + w * frac, yBot + 0.08, wallCoord)
          : toW(wallCoord, yBot + 0.08, cx + w * frac);
        const p1 = isFrontWall
          ? toW(cx + w * frac, yBot + h - 0.08, wallCoord)
          : toW(wallCoord, yBot + h - 0.08, cx + w * frac);
        draw.line3D(p0, p1, {
          ...fogOpts,
          color: frac < 0 ? colors.goldHot : colors.gold,
          width: 1.35,
          alpha: 0.78 * exitAlpha,
          progress: castleP,
          taper: false,
          glow: 0,
        });
      }
    };

    const drawSoriRoof = (yBase, hwTop, hdTop, yTop, eaveHw, eaveHd, soriRise, eaveCol, ribCol, wMain) => {
      const cornersBase = rectPts(eaveHw, eaveHd);
      const cornersTop = rectPts(hwTop, hdTop);
      const midSag = 0.08;

      for (let side = 0; side < 4; side++) {
        const a = cornersBase[side];
        const b = cornersBase[(side + 1) % 4];
        const sidePts = [];
        for (let k = 0; k <= 4; k++) {
          const u = k / 4;
          const tEdge = (u - 0.5) * 2;
          const lift = soriRise * (tEdge * tEdge) - midSag * (1 - tEdge * tEdge);
          sidePts.push(toW(a[0] + (b[0] - a[0]) * u, yBase + lift, a[1] + (b[1] - a[1]) * u));
        }
        const isFrontRight = side === 0 || side === 1;
        draw.strokePath3D(sidePts, {
          ...fogOpts,
          color: eaveCol,
          width: isFrontRight ? wMain : wMain * 0.78,
          alpha: (isFrontRight ? 0.94 : 0.68) * exitAlpha,
          progress: roofP,
          taper: false,
          glow: 0,
        });
        if (isFrontRight) {
          const inset = 0.22;
          draw.line3D(
            toW(a[0] * (1 - inset / eaveHw), yBase + soriRise * 0.72 - 0.14, a[1] * (1 - inset / eaveHd)),
            toW(b[0] * (1 - inset / eaveHw), yBase + soriRise * 0.72 - 0.14, b[1] * (1 - inset / eaveHd)),
            { ...fogOpts, color: ribCol, width: wMain * 0.55, alpha: 0.52 * exitAlpha, progress: roofP, taper: false, glow: 0 }
          );
        }
      }

      for (let c = 0; c < 4; c++) {
        const cb = cornersBase[c];
        const ct = cornersTop[c];
        const midX = (cb[0] + ct[0]) * 0.5;
        const midZ = (cb[1] + ct[1]) * 0.5;
        const midY = yBase + soriRise * 0.24 + (yTop - yBase) * 0.38;
        draw.strokePath3D(
          [toW(cb[0], yBase + soriRise, cb[1]), toW(midX, midY, midZ), toW(ct[0], yTop, ct[1])],
          {
            ...fogOpts,
            color: c < 2 ? eaveCol : ribCol,
            width: c < 2 ? wMain * 0.92 : wMain * 0.72,
            alpha: (c < 2 ? 0.88 : 0.58) * exitAlpha,
            progress: roofP,
            taper: false,
            glow: 0,
          }
        );
      }

      for (const frac of [-0.46, 0, 0.46]) {
        draw.line3D(
          toW(eaveHw * frac, yBase - 0.04, eaveHd),
          toW(hwTop * frac, yTop, hdTop),
          { ...fogOpts, color: ribCol, width: 0.95, alpha: 0.44 * exitAlpha, progress: roofP, taper: false, glow: 0 }
        );
      }
      for (const frac of [-0.44, 0.44]) {
        draw.line3D(
          toW(eaveHw, yBase - 0.04, eaveHd * frac),
          toW(hwTop, yTop, hdTop * frac),
          { ...fogOpts, color: ribCol, width: 0.9, alpha: 0.38 * exitAlpha, progress: roofP, taper: false, glow: 0 }
        );
      }
    };

    // 1. Battered Stone Rampart (Ishigaki) rising from castle moat WATER_Y to y = 4.8
    const ishigakiDim = (u) => {
      const curve = Math.pow(u, 1.28);
      return {
        hw: 5.4 - 1.2 * curve,
        hd: 4.8 - 1.1 * curve,
        y: -0.15 + 4.95 * u,
      };
    };

    const cornersOrder = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (let c = 0; c < 4; c++) {
      const [sx, sz] = cornersOrder[c];
      const qPts = [0, 0.25, 0.5, 0.75, 1.0].map((u) => {
        const d = ishigakiDim(u);
        return toW(sx * d.hw, d.y, sz * d.hd);
      });
      draw.strokePath3D(qPts, {
        ...fogOpts,
        color: c < 2 ? colors.ink : colors.indigoRidge,
        width: c < 2 ? 2.0 : 1.45,
        alpha: (c < 2 ? 0.90 : 0.62) * exitAlpha,
        progress: castleP,
        taper: false,
        glow: 0,
      });
    }

    const courses = [
      { u: 0.04, col: colors.cyan, w: 1.5, a: 0.68 },
      { u: 0.34, col: colors.indigoRidge, w: 1.25, a: 0.62 },
      { u: 0.66, col: colors.indigoRidge, w: 1.25, a: 0.66 },
      { u: 1.0, col: colors.ink, w: 1.95, a: 0.90 },
    ];
    for (const cs of courses) {
      const d = ishigakiDim(cs.u);
      drawRectAt(d.y, d.hw, d.hd, cs.col, cs.w, cs.a);
    }

    // Ashlar stone masonry vertical joint ticks along visible front & right rampart walls
    const lowerA = ishigakiDim(0.05);
    const lowerB = ishigakiDim(0.34);
    const midB = ishigakiDim(0.66);
    const topD = ishigakiDim(1.0);
    for (const xf of [-0.62, -0.15, 0.34, 0.72]) {
      draw.line3D(
        toW(lowerA.hw * xf, lowerA.y, lowerA.hd),
        toW(lowerB.hw * xf, lowerB.y, lowerB.hd),
        { ...fogOpts, color: colors.indigoRidge, width: 0.95, alpha: 0.48 * exitAlpha, progress: castleP, taper: false, glow: 0 }
      );
      draw.line3D(
        toW(midB.hw * (-xf), midB.y, midB.hd),
        toW(topD.hw * (-xf), topD.y, topD.hd),
        { ...fogOpts, color: colors.indigoRidge, width: 0.95, alpha: 0.50 * exitAlpha, progress: castleP, taper: false, glow: 0 }
      );
    }
    for (const zf of [-0.45, 0.12, 0.58]) {
      draw.line3D(
        toW(lowerB.hw, lowerB.y, lowerB.hd * zf),
        toW(midB.hw, midB.y, midB.hd * zf),
        { ...fogOpts, color: colors.indigoRidge, width: 0.95, alpha: 0.44 * exitAlpha, progress: castleP, taper: false, glow: 0 }
      );
    }

    // White Plaster Parapet Wall (Dobei) crowning the Ishigaki rampart rim
    drawRectAt(4.82, 4.02, 3.52, colors.ink, 1.3, 0.78);
    drawRectAt(5.46, 4.08, 3.58, colors.ink, 1.55, 0.86);
    for (const [sx, sz] of cornersOrder) {
      draw.line3D(toW(sx * 4.02, 4.8, sz * 3.52), toW(sx * 4.02, 5.54, sz * 3.52), {
        ...fogOpts, color: colors.woodWarm, width: 1.35, alpha: 0.78 * exitAlpha, progress: castleP, taper: false, glow: 0,
      });
    }

    // 2. Keep Tier 1 (6.8 x 5.8 x 2.9 atop rampart y = 4.8)
    const hw1 = 3.4;
    const hd1 = 2.9;
    const y1Bot = 4.8;
    const y1Top = 7.7;
    drawRectAt(y1Bot, hw1, hd1, colors.ink, 1.7, 0.88);
    drawRectAt(y1Top - 0.15, hw1, hd1, colors.ink, 1.7, 0.88);
    for (let c = 0; c < 4; c++) {
      const [sx, sz] = cornersOrder[c];
      draw.line3D(toW(sx * hw1, y1Bot, sz * hd1), toW(sx * hw1, y1Top, sz * hd1), {
        ...fogOpts, color: c < 2 ? colors.ink : colors.indigoRidge, width: c < 2 ? 2.05 : 1.45, alpha: (c < 2 ? 0.92 : 0.62) * exitAlpha, progress: castleP, taper: false, glow: 0,
      });
    }
    for (const fx of [-1.75, 0, 1.75]) {
      drawWindowBay(fx, y1Bot + 0.85, 0.95, 1.15, hd1, true);
    }
    for (const fz of [-1.15, 1.15]) {
      drawWindowBay(fz, y1Bot + 0.85, 0.92, 1.15, hw1, false);
    }
    drawSoriRoof(7.55, 2.55, 2.15, 8.45, 4.35, 3.75, 0.42, colors.ink, colors.indigoRidge, 2.25);

    // 3. Keep Tier 2 (5.1 x 4.3 x 2.6) + Signature Triangular Chidori-Hafu Gable Dormer
    const hw2 = 2.55;
    const hd2 = 2.15;
    const y2Bot = 8.45;
    const y2Top = 11.05;
    drawRectAt(y2Bot, hw2, hd2, colors.ink, 1.55, 0.86);
    drawRectAt(y2Top - 0.15, hw2, hd2, colors.ink, 1.55, 0.86);
    for (let c = 0; c < 4; c++) {
      const [sx, sz] = cornersOrder[c];
      draw.line3D(toW(sx * hw2, y2Bot, sz * hd2), toW(sx * hw2, y2Top, sz * hd2), {
        ...fogOpts, color: c < 2 ? colors.ink : colors.indigoRidge, width: c < 2 ? 1.85 : 1.35, alpha: (c < 2 ? 0.90 : 0.60) * exitAlpha, progress: castleP, taper: false, glow: 0,
      });
    }
    for (const fx of [-1.25, 1.25]) {
      drawWindowBay(fx, y2Bot + 0.78, 0.85, 1.05, hd2, true);
    }
    for (const fz of [-0.95, 0.95]) {
      drawWindowBay(fz, y2Bot + 0.78, 0.82, 1.05, hw2, false);
    }

    // Front moat-facing Chidori-Hafu plover gable projecting cleanly over Tier 1/2
    const gL = toW(-1.42, 8.20, hd2 + 0.95);
    const gMidL = toW(-0.68, 9.48, hd2 + 0.68);
    const gApex = toW(0, 10.22, hd2 + 0.48);
    const gMidR = toW(0.68, 9.48, hd2 + 0.68);
    const gR = toW(1.42, 8.20, hd2 + 0.95);
    draw.strokePath3D([gL, gMidL, gApex, gMidR, gR], {
      ...fogOpts, color: colors.ink, width: 2.2, alpha: 0.95 * exitAlpha, progress: roofP, taper: false, glow: 0,
    });
    draw.line3D(gApex, toW(0, 10.22, hd2 - 0.25), {
      ...fogOpts, color: colors.accent, width: 1.65, alpha: 0.88 * exitAlpha, progress: roofP, taper: false, glow: 0,
    });
    draw.line3D(toW(-1.20, 8.42, hd2 + 0.82), toW(1.20, 8.42, hd2 + 0.82), {
      ...fogOpts, color: colors.ink, width: 1.35, alpha: 0.82 * exitAlpha, progress: roofP, taper: false, glow: 0,
    });
    draw.line3D(gApex, toW(0, 9.52, hd2 + 0.56), {
      ...fogOpts, color: colors.goldHot, width: 1.5, alpha: 0.90 * exitAlpha, progress: roofP, taper: true, glow: 0,
    });
    drawWindowBay(0, 8.55, 0.68, 0.82, hd2 + 0.68, true);

    drawSoriRoof(10.85, 1.75, 1.45, 11.65, 3.42, 2.92, 0.36, colors.ink, colors.indigoRidge, 2.05);

    // 4. Keep Tier 3 Watchtower Gallery (3.5 x 2.9 x 2.4) + Crowning Irimoya Roof & Shachihoko
    const hw3 = 1.75;
    const hd3 = 1.45;
    const y3Bot = 11.65;
    const y3Top = 14.05;
    // Traditional Mawari-en outer gallery balustrade
    drawRectAt(y3Bot + 0.48, 2.10, 1.78, colors.woodWarm, 1.3, 0.80, roofP);
    drawRectAt(y3Bot + 0.14, 2.04, 1.72, colors.secondary, 1.0, 0.58, roofP);
    for (const [sx, sz] of cornersOrder) {
      draw.line3D(toW(sx * 2.06, y3Bot + 0.05, sz * 1.74), toW(sx * 2.10, y3Bot + 0.54, sz * 1.78), {
        ...fogOpts, color: colors.woodWarm, width: 1.1, alpha: 0.72 * exitAlpha, progress: roofP, taper: false, glow: 0,
      });
    }

    drawRectAt(y3Bot, hw3, hd3, colors.ink, 1.5, 0.86);
    drawRectAt(y3Top - 0.15, hw3, hd3, colors.ink, 1.5, 0.88);
    for (let c = 0; c < 4; c++) {
      const [sx, sz] = cornersOrder[c];
      draw.line3D(toW(sx * hw3, y3Bot, sz * hd3), toW(sx * hw3, y3Top, sz * hd3), {
        ...fogOpts, color: c < 2 ? colors.ink : colors.indigoRidge, width: c < 2 ? 1.75 : 1.3, alpha: (c < 2 ? 0.92 : 0.62) * exitAlpha, progress: castleP, taper: false, glow: 0,
      });
    }
    for (const fx of [-0.72, 0.72]) {
      drawWindowBay(fx, y3Bot + 0.72, 0.78, 0.92, hd3, true);
    }
    drawWindowBay(0, y3Bot + 0.72, 0.88, 0.92, hw3, false);

    // Crowning Irimoya Hip-and-Gable Roof
    const y3Eave = 13.85;
    const ew3 = 2.55;
    const ed3 = 2.15;
    const sori3 = 0.38;
    const yGableBreak = 14.80;
    const gx3 = 1.42;
    const gz3 = 0.56;
    const ridgeHalfX = 1.24;
    const yRidge = 15.65;

    const crownCorners = rectPts(ew3, ed3);
    for (let side = 0; side < 4; side++) {
      const a = crownCorners[side];
      const b = crownCorners[(side + 1) % 4];
      const ePts = [];
      for (let k = 0; k <= 4; k++) {
        const u = k / 4;
        const te = (u - 0.5) * 2;
        const lift = sori3 * (te * te) - 0.06 * (1 - te * te);
        ePts.push(toW(a[0] + (b[0] - a[0]) * u, y3Eave + lift, a[1] + (b[1] - a[1]) * u));
      }
      draw.strokePath3D(ePts, {
        ...fogOpts, color: colors.ink, width: side < 2 ? 2.1 : 1.65, alpha: (side < 2 ? 0.96 : 0.70) * exitAlpha, progress: roofP, taper: false, glow: 0,
      });
    }
    const hipTopPts = [
      [-gx3, gz3],
      [gx3, gz3],
      [gx3, -gz3],
      [-gx3, -gz3],
    ];
    for (let c = 0; c < 4; c++) {
      const cb = crownCorners[c];
      const ct = hipTopPts[c];
      const mx = (cb[0] + ct[0]) * 0.5;
      const mz = (cb[1] + ct[1]) * 0.5;
      draw.strokePath3D(
        [toW(cb[0], y3Eave + sori3, cb[1]), toW(mx, y3Eave + 0.52, mz), toW(ct[0], yGableBreak, ct[1])],
        { ...fogOpts, color: c < 2 ? colors.ink : colors.indigoRidge, width: 1.75, alpha: (c < 2 ? 0.90 : 0.62) * exitAlpha, progress: roofP, taper: false, glow: 0 }
      );
    }

    // Irimoya side gable triangles + Golden Ōmune main ridge beam + Twin Golden Shachihoko finials
    for (const sx of [-1, 1]) {
      draw.polyLine3D(
        [toW(sx * gx3, yGableBreak, gz3), toW(sx * ridgeHalfX, yRidge, 0), toW(sx * gx3, yGableBreak, -gz3)],
        { ...fogOpts, color: colors.ink, width: 1.85, alpha: 0.92 * exitAlpha, progress: roofP, glow: 0 }
      );
      draw.line3D(toW(sx * gx3, yGableBreak, gz3), toW(sx * gx3, yGableBreak, -gz3), {
        ...fogOpts, color: colors.gold, width: 1.15, alpha: 0.72 * exitAlpha, progress: roofP, taper: false, glow: 0,
      });
      // Twin upturned golden Shachihoko finials at both ridge ends
      const baseSh = toW(sx * ridgeHalfX, yRidge, 0);
      const midSh = toW(sx * (ridgeHalfX + 0.16), yRidge + 0.30, 0);
      const tipSh = toW(sx * (ridgeHalfX - 0.04), yRidge + 0.56, 0);
      draw.strokePath3D([baseSh, midSh, tipSh], {
        ...fogOpts, color: colors.goldHot, width: 1.8, alpha: 0.96 * exitAlpha, progress: roofP, taper: true, glow: 0,
      });
      draw.line3D(baseSh, toW(sx * (ridgeHalfX + 0.08), yRidge + 0.24, 0), {
        ...fogOpts, color: colors.gold, width: 2.3, alpha: 0.78 * exitAlpha, progress: roofP, taper: true, glow: 0,
      });
    }
    draw.line3D(toW(-ridgeHalfX, yRidge, 0), toW(ridgeHalfX, yRidge, 0), {
      ...fogOpts, color: colors.goldHot, width: 2.35, alpha: 0.96 * exitAlpha, progress: roofP, taper: false, glow: 0,
    });
    draw.line3D(toW(-ridgeHalfX, yRidge - 0.12, 0.12), toW(ridgeHalfX, yRidge - 0.12, 0.12), {
      ...fogOpts, color: colors.gold, width: 1.35, alpha: 0.72 * exitAlpha, progress: roofP, taper: false, glow: 0,
    });

    // 5. Calm Castle Moat Waterline Ripple & Horizontal Water Reflections (zero shadowBlur!)
    draw.arc3D(
      { x: CASTLE_POS.x + 0.4, y: WATER_Y + 0.02, z: CASTLE_POS.z + 1.2 },
      6.6,
      'xz',
      -Math.PI * 0.15,
      Math.PI * 0.92,
      { ...fogOpts, color: colors.cyan, width: 1.25, alpha: 0.46 * exitAlpha, progress: castleP, taper: true, glow: 0, segments: 24 }
    );
    const reflRows = [
      { y: -0.26, hw: 4.5, col: colors.cyan, a: 0.42 },
      { y: -0.58, hw: 3.6, col: colors.gold, a: 0.34 },
      { y: -0.92, hw: 2.6, col: colors.cyan, a: 0.30 },
      { y: -1.28, hw: 1.8, col: colors.goldHot, a: 0.28 },
    ];
    for (let r = 0; r < reflRows.length; r++) {
      const rr = reflRows[r];
      const wave = Math.sin(t * 1.15 * motionScale + r * 1.3) * 0.32;
      draw.line3D(
        toW(-rr.hw + wave, rr.y, 4.9 + r * 0.35),
        toW(rr.hw + wave, rr.y, 4.9 + r * 0.35),
        { ...fogOpts, color: rr.col, width: 1.25, alpha: rr.a * exitAlpha * castleP, taper: true, glow: 0 }
      );
    }
  }

  function drawSakuraFloret3D(draw, cx, cy, cz, radius, basis, petalCol, centerCol, alpha, progress, fogOpts) {
    const pts = [];
    for (let p = 0; p < 5; p++) {
      const baseAngle = (p / 5) * Math.PI * 2 - Math.PI * 0.5;
      const offsets = [
        [-0.36, 0.24],
        [-0.22, 0.98],
        [0.0, 0.78],
        [0.22, 0.98],
        [0.36, 0.24],
      ];
      for (let k = 0; k < offsets.length; k++) {
        const ang = baseAngle + offsets[k][0];
        const r = radius * offsets[k][1];
        const cu = Math.cos(ang) * r;
        const cv = Math.sin(ang) * r;
        pts.push({
          x: cx + basis.u.x * cu + basis.v.x * cv,
          y: cy + basis.u.y * cu + basis.v.y * cv,
          z: cz + basis.u.z * cu + basis.v.z * cv,
        });
      }
    }
    pts.push(pts[0]);

    draw.strokePath3D(pts, {
      ...fogOpts,
      color: petalCol,
      width: 1.25,
      alpha,
      progress,
      taper: false,
      glow: 0,
    });

    const sr = radius * 0.24;
    draw.line3D(
      { x: cx - basis.u.x * sr, y: cy - basis.u.y * sr, z: cz - basis.u.z * sr },
      { x: cx + basis.u.x * sr, y: cy + basis.u.y * sr, z: cz + basis.u.z * sr },
      { ...fogOpts, color: centerCol, width: 1.15, alpha: alpha * 0.95, progress, taper: false, glow: 0 }
    );
    draw.line3D(
      { x: cx - basis.v.x * sr, y: cy - basis.v.y * sr, z: cz - basis.v.z * sr },
      { x: cx + basis.v.x * sr, y: cy + basis.v.y * sr, z: cz + basis.v.z * sr },
      { ...fogOpts, color: centerCol, width: 1.15, alpha: alpha * 0.95, progress, taper: false, glow: 0 }
    );
  }

  function renderSakuraTrees3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const treeP = draw.easeOutCubic(subProgress(enter, 0.14, 0.76, draw.clamp));
    if (treeP <= 0.01) return;

    const fogOpts = { fogStart: 42, fogEnd: 165 };

    const trees = [
      // Eastern flowering Yozakura leaning beside the right bridge approach
      { x: 19.6, z: -13.0, leanX: -3.0, leanZ: 1.4, h: 7.0, dir: -1, phase: 0.4 },
      // Western moat-side cherry tree flanking the left approach without overlapping the castle keep
      { x: -12.6, z: -19.5, leanX: 2.5, leanZ: 1.6, h: 6.4, dir: 1, phase: 2.3 },
    ];

    const blossomColors = [colors.accent, colors.blossomLight, colors.lavender];

    for (let ti = 0; ti < trees.length; ti++) {
      const tr = trees[ti];
      const swayX = Math.sin(t * 0.92 * motionScale + tr.phase) * 0.28;
      const swayZ = Math.cos(t * 0.76 * motionScale + tr.phase) * 0.20;

      // Grounded 3D stone embankment shoreline contour arcs (zero hoop clutter)
      for (let b = 0; b < 2; b++) {
        draw.arc3D(
          { x: tr.x + tr.dir * (0.35 - b * 0.5), y: WATER_Y + 0.06 + b * 0.20, z: tr.z },
          3.1 + b * 1.15,
          'xz',
          -Math.PI * 0.25,
          Math.PI * 1.05,
          {
            ...fogOpts,
            color: colors.cyan,
            width: 1.25 - b * 0.22,
            alpha: (0.44 - b * 0.12) * exitAlpha,
            progress: treeP,
            taper: true,
            glow: 0,
            segments: 18,
          }
        );
      }

      // Gnarled 3D curving cherry trunk
      const root = { x: tr.x, y: WATER_Y + 0.10, z: tr.z };
      const knee = { x: tr.x + tr.leanX * 0.26, y: WATER_Y + tr.h * 0.36, z: tr.z + tr.leanZ * 0.26 };
      const fork = { x: tr.x + tr.leanX * 0.62 + swayX * 0.3, y: WATER_Y + tr.h * 0.70, z: tr.z + tr.leanZ * 0.58 + swayZ * 0.3 };
      const crown = { x: tr.x + tr.leanX * 1.02 + swayX * 0.8, y: WATER_Y + tr.h, z: tr.z + tr.leanZ * 0.92 + swayZ * 0.75 };

      draw.strokePath3D([root, knee, fork, crown], {
        ...fogOpts,
        color: colors.woodWarm,
        width: 3.1,
        alpha: 0.90 * exitAlpha,
        progress: treeP,
        taper: true,
        dryBrush: true,
        glow: 0,
      });

      // 4 Primary Spreading Boughs + Forked Secondary Twigs + Authentic 5-Petal Sakura Florets
      const boughs = [
        { start: crown, tip: { x: crown.x + tr.dir * 2.5 + swayX, y: crown.y + 0.25, z: crown.z + 1.5 + swayZ } },
        { start: fork, tip: { x: fork.x + tr.dir * 3.1 + swayX * 0.9, y: fork.y + 1.35, z: fork.z - 1.7 + swayZ * 0.8 } },
        { start: fork, tip: { x: fork.x - tr.dir * 2.0 + swayX * 0.6, y: fork.y + 1.75, z: fork.z + 1.6 + swayZ * 0.6 } },
        { start: knee, tip: { x: knee.x + tr.dir * 2.3 + swayX * 0.5, y: knee.y + 2.1, z: knee.z - 0.8 + swayZ * 0.5 } },
      ];

      for (let bi = 0; bi < boughs.length; bi++) {
        const bg = boughs[bi];
        const mid = {
          x: (bg.start.x + bg.tip.x) * 0.5,
          y: Math.max(bg.start.y, bg.tip.y) + 0.45,
          z: (bg.start.z + bg.tip.z) * 0.5,
        };
        draw.strokePath3D([bg.start, mid, bg.tip], {
          ...fogOpts,
          color: colors.woodWarm,
          width: 1.85 - bi * 0.22,
          alpha: 0.82 * exitAlpha,
          progress: treeP,
          taper: true,
          dryBrush: true,
          glow: 0,
        });

        // Two delicate forked twigs + 3 crisp 5-petal florets per bough
        const twigA = {
          x: bg.tip.x + tr.dir * 0.85 + swayX * 0.4,
          y: bg.tip.y + 0.52,
          z: bg.tip.z + 0.65,
        };
        const twigB = {
          x: mid.x + tr.dir * 0.65,
          y: mid.y + 0.72,
          z: mid.z - 0.75,
        };
        draw.line3D(bg.tip, twigA, {
          ...fogOpts, color: colors.woodWarm, width: 1.05, alpha: 0.74 * exitAlpha, progress: treeP, taper: true, glow: 0,
        });
        draw.line3D(mid, twigB, {
          ...fogOpts, color: colors.woodWarm, width: 1.0, alpha: 0.70 * exitAlpha, progress: treeP, taper: true, glow: 0,
        });

        const floretSpots = [
          { pt: bg.tip, r: 0.54, tilt: [0.35, 0.25 + bi, 0.15] },
          { pt: twigA, r: 0.44, tilt: [-0.28, 0.8 + bi, 0.4] },
          { pt: twigB, r: 0.40, tilt: [0.42, -0.5 + ti, 0.2] },
        ];
        for (let fi = 0; fi < floretSpots.length; fi++) {
          if (bi === 3 && fi === 2) continue; // ~11 crisp florets per tree
          const fl = floretSpots[fi];
          const basis = makeTiltedBasis(fl.tilt[0], fl.tilt[1], fl.tilt[2]);
          drawSakuraFloret3D(
            draw,
            fl.pt.x,
            fl.pt.y,
            fl.pt.z,
            fl.r,
            basis,
            blossomColors[(bi + fi) % 3],
            colors.goldHot,
            0.88 * exitAlpha,
            treeP,
            fogOpts
          );
        }

        // Slender swaying weeping blossom sprig with tip bud below upper 3 boughs
        if (bi < 3) {
          const drop = 1.65 + (bi % 2) * 0.45;
          const vSway = Math.sin(t * 1.55 * motionScale + tr.phase + bi) * 0.36;
          const sprigTip = { x: bg.tip.x + vSway, y: bg.tip.y - drop, z: bg.tip.z + vSway * 0.4 };
          draw.strokePath3D(
            [
              bg.tip,
              { x: bg.tip.x + vSway * 0.45, y: bg.tip.y - drop * 0.52, z: bg.tip.z + vSway * 0.2 },
              sprigTip,
            ],
            {
              ...fogOpts,
              color: blossomColors[bi % 3],
              width: 1.15,
              alpha: 0.72 * exitAlpha,
              progress: treeP,
              taper: true,
              glow: 0,
            }
          );
          drawSakuraFloret3D(
            draw,
            sprigTip.x,
            sprigTip.y,
            sprigTip.z,
            0.28,
            makeTiltedBasis(0.2, bi * 0.7, 0.3),
            blossomColors[(bi + 1) % 3],
            colors.goldHot,
            0.78 * exitAlpha,
            treeP,
            fogOpts
          );
        }
      }
    }
  }

  function renderRiverLanterns3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const lanP = draw.easeOutCubic(subProgress(enter, 0.20, 0.82, draw.clamp));
    if (lanP <= 0.01) return;

    const fogOpts = { fogStart: 40, fogEnd: 155 };
    const spanX = 36;

    for (let i = 0; i < riverLanterns.length; i++) {
      const rl = riverLanterns[i];
      // Seamless downstream drift beneath & around the crimson drum bridge across [-11..+25]
      const rawX = rl.x0 + 11 + t * rl.speed * motionScale;
      const lx = -11 + (((rawX % spanX) + spanX) % spanX);
      const lz = rl.z + Math.sin(t * 0.55 * motionScale + rl.phase) * 0.32;
      const ly = WATER_Y + 0.04 + Math.sin(t * 1.8 * motionScale + rl.phase) * rl.bobAmp;
      const s = rl.size;
      const floatW = s * 1.38;
      const boxW = s * 0.85;
      const h = s * 1.45;
      const roofW = s * 1.24;
      const roofPeakY = ly + h + s * 0.48;

      const floatCorners = [
        { x: lx - floatW, y: ly, z: lz - floatW },
        { x: lx + floatW, y: ly, z: lz - floatW },
        { x: lx + floatW, y: ly, z: lz + floatW },
        { x: lx - floatW, y: ly, z: lz + floatW },
      ];
      const baseCorners = [
        { x: lx - boxW, y: ly + 0.06, z: lz - boxW },
        { x: lx + boxW, y: ly + 0.06, z: lz - boxW },
        { x: lx + boxW, y: ly + 0.06, z: lz + boxW },
        { x: lx - boxW, y: ly + 0.06, z: lz + boxW },
      ];
      const topCorners = [
        { x: lx - boxW, y: ly + h, z: lz - boxW },
        { x: lx + boxW, y: ly + h, z: lz - boxW },
        { x: lx + boxW, y: ly + h, z: lz + boxW },
        { x: lx - boxW, y: ly + h, z: lz + boxW },
      ];
      const roofEaves = [
        { x: lx - roofW, y: ly + h - 0.04, z: lz - roofW },
        { x: lx + roofW, y: ly + h - 0.04, z: lz - roofW },
        { x: lx + roofW, y: ly + h - 0.04, z: lz + roofW },
        { x: lx - roofW, y: ly + h - 0.04, z: lz + roofW },
      ];
      const roofPeak = { x: lx, y: roofPeakY, z: lz };

      // 1. Wide Cedar Wood Float Platform + Paper Box Frame with Lattice Ribs
      draw.polyLine3D([...floatCorners, floatCorners[0]], {
        ...fogOpts, color: colors.woodWarm, width: 1.45, alpha: 0.86 * lanP * exitAlpha, progress: lanP, glow: 0,
      });
      draw.polyLine3D([...baseCorners, baseCorners[0]], {
        ...fogOpts, color: colors.gold, width: 1.15, alpha: 0.78 * lanP * exitAlpha, progress: lanP, glow: 0,
      });
      draw.polyLine3D([...topCorners, topCorners[0]], {
        ...fogOpts, color: colors.goldHot, width: 1.25, alpha: 0.88 * lanP * exitAlpha, progress: lanP, glow: 0,
      });
      for (let c = 0; c < 4; c++) {
        draw.line3D(baseCorners[c], topCorners[c], {
          ...fogOpts, color: colors.woodWarm, width: 1.05, alpha: 0.74 * lanP * exitAlpha, progress: lanP, taper: false, glow: 0,
        });
      }
      // Vertical paper lattice mullion on front face
      draw.line3D(
        { x: lx, y: ly + 0.08, z: lz + boxW },
        { x: lx, y: ly + h, z: lz + boxW },
        { ...fogOpts, color: colors.gold, width: 0.85, alpha: 0.66 * lanP * exitAlpha, progress: lanP, taper: false, glow: 0 }
      );

      // 2. Flared 4-Corner Pagoda Roof Cap (Kasa) & Golden Finial Tip
      draw.polyLine3D([...roofEaves, roofEaves[0]], {
        ...fogOpts, color: colors.ink, width: 1.45, alpha: 0.88 * lanP * exitAlpha, progress: lanP, glow: 0,
      });
      for (let c = 0; c < 4; c++) {
        draw.line3D(roofEaves[c], roofPeak, {
          ...fogOpts, color: c >= 2 ? colors.secondary : colors.ink, width: 1.15, alpha: 0.78 * lanP * exitAlpha, progress: lanP, taper: false, glow: 0,
        });
      }
      draw.line3D(roofPeak, { x: lx, y: roofPeakY + s * 0.22, z: lz }, {
        ...fogOpts, color: colors.goldHot, width: 1.4, alpha: 0.94 * lanP * exitAlpha, progress: lanP, taper: true, glow: 0,
      });

      // 3. Crisp Double-Stroke Inner Lantern Flame (zero shadowBlur!)
      const flick = 0.78 + 0.22 * Math.sin(t * 4.2 * motionScale + rl.phase);
      draw.line3D(
        { x: lx, y: ly + h * 0.22, z: lz },
        { x: lx + Math.sin(t * 5.0 + rl.phase) * 0.025, y: ly + h * 0.78, z: lz },
        { ...fogOpts, color: colors.secondary, width: 2.8, alpha: 0.88 * flick * lanP * exitAlpha, taper: true, glow: 0 }
      );
      draw.line3D(
        { x: lx, y: ly + h * 0.28, z: lz },
        { x: lx, y: ly + h * 0.68, z: lz },
        { ...fogOpts, color: colors.goldHot, width: 1.3, alpha: 0.96 * lanP * exitAlpha, taper: true, glow: 0 }
      );

      // 4. Expanding Water Ripple Ring & Mirror Reflection Dashes
      const ripPhase = ((t * 0.34 * motionScale + rl.phase * 0.2) % 1);
      draw.arc3D({ x: lx, y: WATER_Y + 0.02, z: lz }, floatW * 1.12 + ripPhase * 1.05, 'xz', 0, Math.PI * 2, {
        ...fogOpts,
        color: i % 2 === 0 ? colors.cyan : colors.gold,
        width: 0.9,
        alpha: (1 - ripPhase) * 0.38 * lanP * exitAlpha,
        closed: true,
        taper: false,
        glow: 0,
        segments: 14,
      });
      draw.line3D(
        { x: lx - boxW * 0.85, y: WATER_Y - 0.18, z: lz },
        { x: lx + boxW * 0.85, y: WATER_Y - 0.18, z: lz },
        { ...fogOpts, color: colors.gold, width: 1.25, alpha: 0.42 * lanP * exitAlpha, taper: true, glow: 0 }
      );
      draw.line3D(
        { x: lx - boxW * 0.55, y: WATER_Y - 0.36, z: lz },
        { x: lx + boxW * 0.55, y: WATER_Y - 0.36, z: lz },
        { ...fogOpts, color: colors.secondary, width: 0.95, alpha: 0.32 * lanP * exitAlpha, taper: true, glow: 0 }
      );
    }
  }

  function render(state) {
    if (!initialized) init();

    const { time, enter, exit, pointer, palette, styleMode, reducedMotion, draw } = state;
    const exitAlpha = 1 - draw.clamp(exit || 0, 0, 1);
    if (exitAlpha <= 0.005) return;

    const colors = getThemeColors(palette, styleMode, 'tsuru');
    const motionScale = reducedMotion ? 0.0 : 1.0;
    const t = reducedMotion ? 1.8 : time;

    const windBiasX = pointer && pointer.active ? ((pointer.nx ?? 0.5) - 0.5) * 1.8 : 0;
    const windBiasY = pointer && pointer.active ? (0.5 - (pointer.ny ?? 0.5)) * 1.2 : 0;

    // Layer 1: Sculpted 3D Crescent Moon (Mikazuki), Wind Halos & Night Sky Stars (glow: 0!)
    const moonP = draw.easeOutCubic(subProgress(enter, 0.02, 0.54, draw.clamp));
    if (moonP > 0.01) {
      const moonCenter = { x: 15.8, y: 13.8, z: -45 };
      const moonR = 6.0;
      const moonTilt = 0.38;
      const cosT = Math.cos(moonTilt);
      const sinT = Math.sin(moonTilt);
      const toMoonPt = (lx, ly) => ({
        x: moonCenter.x + lx * cosT - ly * sinT,
        y: moonCenter.y + lx * sinT + ly * cosT,
        z: moonCenter.z,
      });

      const cuspAngle = Math.PI * 0.56;
      const outerArc = [];
      const terminatorArc = [];
      const earthshineArc = [];
      const segs = 28;
      const xCusp = -Math.cos(cuspAngle) * moonR;
      const yCusp = Math.sin(cuspAngle) * moonR;

      for (let i = 0; i <= segs; i++) {
        const s = i / segs;
        const a = -cuspAngle + s * (cuspAngle * 2);
        outerArc.push(toMoonPt(-Math.cos(a) * moonR, Math.sin(a) * moonR));

        const bulge = Math.pow(Math.sin(s * Math.PI), 0.85) * (moonR * 0.70);
        const ix = xCusp - bulge;
        const iy = yCusp - s * (yCusp * 2);
        terminatorArc.push(toMoonPt(ix, iy));

        const ea = cuspAngle + s * (Math.PI * 2 - cuspAngle * 2);
        earthshineArc.push(toMoonPt(-Math.cos(ea) * moonR, Math.sin(ea) * moonR));
      }

      // Crisp optical two-pass outer crescent silhouette (zero shadowBlur!)
      draw.strokePath3D(outerArc, {
        color: colors.gold,
        width: 5.8,
        alpha: 0.18 * exitAlpha,
        progress: moonP,
        taper: true,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });
      draw.strokePath3D(outerArc, {
        color: colors.goldHot,
        width: 3.3,
        alpha: 0.94 * exitAlpha,
        progress: moonP,
        taper: true,
        dryBrush: true,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });
      draw.strokePath3D(terminatorArc, {
        color: colors.gold,
        width: 1.9,
        alpha: 0.72 * exitAlpha,
        progress: moonP,
        taper: true,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });
      draw.strokePath3D(earthshineArc, {
        color: colors.lavender,
        width: 0.9,
        alpha: 0.22 * exitAlpha,
        progress: moonP,
        taper: false,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });

      const rot = t * 0.06 * motionScale;
      draw.arc3D(moonCenter, moonR * 1.18, makeTiltedBasis(0.24, -0.32, -rot), Math.PI * 0.14, Math.PI * 1.56, {
        color: colors.lavender,
        width: 1.15,
        alpha: 0.40 * exitAlpha,
        progress: moonP,
        taper: true,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });
      draw.arc3D(moonCenter, moonR * 1.32, makeTiltedBasis(-0.22, 0.28, rot * 0.7), -Math.PI * 0.48, Math.PI * 0.88, {
        color: colors.cyan,
        width: 0.95,
        alpha: 0.32 * exitAlpha,
        progress: moonP,
        taper: true,
        glow: 0,
        fogStart: 75,
        fogEnd: 240,
      });

      // 24 crisp 2-axis twinkling night sky stars
      const starPalette = [colors.goldHot, colors.cyan, colors.blossomLight];
      for (let i = 0; i < nightStars.length; i++) {
        const st = nightStars[i];
        const twinkle = 0.34 + 0.50 * (0.5 + 0.5 * Math.sin(t * st.speed * motionScale + st.phase));
        const s = st.size;
        const col = starPalette[st.tintIndex];
        const alpha = twinkle * moonP * exitAlpha;
        draw.line3D(
          { x: st.x - s, y: st.y, z: st.z },
          { x: st.x + s, y: st.y, z: st.z },
          { color: col, width: 1.0, alpha, taper: true, glow: 0, fogStart: 75, fogEnd: 240 }
        );
        draw.line3D(
          { x: st.x, y: st.y - s, z: st.z },
          { x: st.x, y: st.y + s, z: st.z },
          { color: col, width: 1.0, alpha, taper: true, glow: 0, fogStart: 75, fogEnd: 240 }
        );
      }
    }

    // Layer 2: Distant 3D Misty Yozakura Mountain Ridges (2 restrained horizon contours)
    const hillP = draw.easeOutCubic(subProgress(enter, 0.04, 0.56, draw.clamp));
    if (hillP > 0.01) {
      for (let hIdx = 0; hIdx < distantHills.length; hIdx++) {
        const hill = distantHills[hIdx];
        const pts = [];
        const steps = 26;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = -56 + u * 128;
          const archZ = Math.pow((u - 0.5) * 2, 2) * hill.zBow;
          const y =
            hill.yBase +
            Math.sin(u * Math.PI * hill.freq + hill.phase) * hill.amp +
            draw.fbm(u * 2.8 + hIdx * 4.1, hIdx * 1.7, 2) * hill.amp * 0.55;
          pts.push({ x, y, z: hill.zBase + archZ });
        }
        draw.strokePath3D(pts, {
          color: hIdx === 1 ? colors.lavender : colors.indigoRidge,
          width: 1.5,
          alpha: hill.alpha * exitAlpha,
          progress: hillP,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 70,
          fogEnd: 220,
        });
      }
    }

    // Layer 3: Clean Single Vermilion Akai Ito Thread & Pale-Gold Silk Filament
    renderAkaiItoThread3D(state, colors, exitAlpha, t, motionScale, windBiasY);

    // Layer 4: Hirosaki Castle Keep (Tenshukaku + Ishigaki), Flowering Sakura Trees, Crimson Drum Bridge & Tōrō Nagashi
    renderHirosakiCastle3D(state, colors, exitAlpha, t, motionScale);
    renderSakuraTrees3D(state, colors, exitAlpha, t, motionScale);
    renderDrumBridge3D(state, colors, exitAlpha, t, motionScale);
    renderRiverLanterns3D(state, colors, exitAlpha, t, motionScale);

    // Layer 5: 7 Cleanly Spaced 3D Articulated Faceted Origami Cranes (Orizuru) + Air Trails
    for (let i = 0; i < cranes.length; i++) {
      renderOrigamiCrane3D(cranes[i], state, colors, exitAlpha, t, motionScale, windBiasX, windBiasY);
    }

    // Layer 6: 24 Swirling 3D Night Sakura Petals (zero shadowBlur!)
    renderSakuraPetals3D(state, colors, exitAlpha, t, motionScale, windBiasX, windBiasY);
  }

  return {
    id: 'tsuru',
    init,
    getDefaultCamera,
    getCinematicCamera,
    render,
  };
}

/* ============================================================================
 * CHAPTER 5 — KINTSUGI (金継ぎ): 3D Tokyo Metropolis, Tokyo Tower & Golden Dawn
 * ========================================================================== */

function createKintsugiScene() {
  let initialized = false;
  let stars = [];
  let skyscrapers = [];
  let crackBranches = [];
  let trains = [];
  let bayRipples = [];
  let expressTraffic = [];

  const GROUND_Y = -5.2;
  const TOWER_POS = { x: 8.2, y: GROUND_Y, z: -24.0 };
  const TOWER_H = 21.6;
  const SUN_CENTER = { x: 7.4, y: 10.6, z: -52.0 };
  const VIADUCT_Y = -2.2;

  function buildFractureBranch3D(rng, start, dir, length, depth, maxDepth, startAt, out, maxBranches) {
    if (out.length >= maxBranches) return;
    const segments = Math.max(5, Math.min(10, Math.round(length / 2.6)));
    const pts = [{ x: start.x, y: start.y, z: start.z }];

    let cx = start.x;
    let cy = start.y;
    let cz = start.z;
    let dx = dir.x;
    let dy = dir.y;
    let dz = dir.z;
    const baseStep = length / segments;

    const childSpecs = [];
    for (let i = 1; i <= segments; i++) {
      const zigSign = i % 2 === 0 ? 1 : -1;
      const kScale = depth === 0 ? 0.56 : 0.68;
      dx += zigSign * 0.24 + (rng() - 0.5) * kScale;
      dy += -zigSign * 0.22 + (rng() - 0.5) * kScale;
      dz += (rng() - 0.5) * kScale * 0.55;

      dx = dx * 0.72 + dir.x * 0.28;
      dy = dy * 0.72 + dir.y * 0.28;
      dz = dz * 0.78 + dir.z * 0.22;

      const mag = Math.hypot(dx, dy, dz) || 1;
      dx /= mag;
      dy /= mag;
      dz /= mag;

      const segLen = baseStep * (0.62 + rng() * 0.78);
      cx += dx * segLen;
      cy += dy * segLen;
      cz += dz * segLen;

      if (cy < GROUND_Y + 3.2) {
        cy = GROUND_Y + 3.2;
        dy = Math.abs(dy) * 0.65;
      }

      pts.push({ x: cx, y: cy, z: cz });

      if (
        depth < maxDepth &&
        childSpecs.length < (depth === 0 ? 2 : 1) &&
        i >= 2 &&
        i < segments - 1 &&
        rng() < (depth === 0 ? 0.52 : 0.36)
      ) {
        const sign = childSpecs.length % 2 === 0 ? 1 : -1;
        let fx = dx * 0.48 - dy * 0.84 * sign + (rng() - 0.5) * 0.25;
        let fy = dy * 0.48 + dx * 0.84 * sign + (rng() - 0.5) * 0.25;
        let fz = dz * 0.55 + (rng() - 0.5) * 0.55;
        const fMag = Math.hypot(fx, fy, fz) || 1;
        childSpecs.push({
          start: { x: cx, y: cy, z: cz },
          dir: { x: fx / fMag, y: fy / fMag, z: fz / fMag },
          len: length * (0.38 + rng() * 0.24),
          startAt: startAt + (i / segments) * 0.16,
        });
      }
    }

    const mid = pts[Math.floor(pts.length * 0.5)];
    out.push({
      pts,
      depth,
      mid,
      startAt,
      sparkPhase: rng() * Math.PI * 2,
      sparkIdx: Math.max(1, Math.floor(rng() * (pts.length - 1))),
    });

    for (let c = 0; c < childSpecs.length; c++) {
      const ch = childSpecs[c];
      buildFractureBranch3D(rng, ch.start, ch.dir, ch.len, depth + 1, maxDepth, ch.startAt, out, maxBranches);
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;

    const rng = createRng(50589);

    // 1. 18 Restrained Deep-Sky 3D Star-Crosses for tranquil twilight spacing (Ma)
    stars = [];
    for (let i = 0; i < 18; i++) {
      stars.push({
        x: -44 + rng() * 94,
        y: 4.0 + rng() * 23.0,
        z: -16 - rng() * 44,
        size: 0.22 + rng() * 0.32,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 1.4,
        isGold: i % 3 === 0,
      });
    }

    // 2. 9 Sleek Flanking Tokyo Skyline Silhouettes (Left & Right Canyon Wings only — clear center around Tokyo Tower!)
    skyscrapers = [
      // Left wing (5 well-spaced towers)
      { x: -24.5, z: -28.0, w: 4.8, d: 4.4, h: 12.2, roof: 'stepped', antenna: true, beacon: false, goldRim: false, seed: 11 },
      { x: -17.5, z: -35.0, w: 5.4, d: 4.8, h: 16.0, roof: 'twin', antenna: true, beacon: true, goldRim: true, seed: 22 },
      { x: -11.8, z: -23.5, w: 4.2, d: 4.0, h: 10.4, roof: 'slanted', antenna: false, beacon: false, goldRim: false, seed: 33 },
      { x: -6.8, z: -36.5, w: 4.8, d: 4.4, h: 14.4, roof: 'crown', antenna: true, beacon: true, goldRim: true, seed: 44 },
      { x: -3.8, z: -26.5, w: 4.2, d: 4.0, h: 11.4, roof: 'helipad', antenna: false, beacon: false, goldRim: true, seed: 55 },
      // Right wing (4 well-spaced towers)
      { x: 17.8, z: -34.5, w: 5.2, d: 4.8, h: 15.8, roof: 'stepped', antenna: true, beacon: true, goldRim: true, seed: 88 },
      { x: 19.6, z: -24.5, w: 4.4, d: 4.2, h: 12.8, roof: 'helipad', antenna: false, beacon: false, goldRim: true, seed: 99 },
      { x: 25.2, z: -32.0, w: 5.4, d: 4.8, h: 16.8, roof: 'twin', antenna: true, beacon: true, goldRim: true, seed: 112 },
      { x: 30.5, z: -27.5, w: 4.4, d: 4.0, h: 11.6, roof: 'slanted', antenna: false, beacon: false, goldRim: false, seed: 123 },
    ];

    // 3. 3 Clean Sculptural Molten-Gold Kintsugi Sky Seams framing upper sky away from Tokyo Tower spire
    crackBranches = [];
    const fractureOrigins = [
      { start: { x: -24.0, y: 20.5, z: -12.0 }, dir: { x: 0.76, y: -0.34, z: -0.55 }, len: 20, startAt: 0.14 },
      { start: { x: 31.0, y: 22.0, z: -10.5 }, dir: { x: -0.64, y: -0.36, z: -0.68 }, len: 21, startAt: 0.18 },
      { start: { x: 18.0, y: 25.5, z: -30.0 }, dir: { x: -0.82, y: -0.22, z: -0.52 }, len: 19, startAt: 0.24 },
    ];

    const maxBranches = 11;
    for (let i = 0; i < fractureOrigins.length; i++) {
      const o = fractureOrigins[i];
      const mag = Math.hypot(o.dir.x, o.dir.y, o.dir.z) || 1;
      buildFractureBranch3D(
        rng,
        o.start,
        { x: o.dir.x / mag, y: o.dir.y / mag, z: o.dir.z / mag },
        o.len,
        0,
        2,
        o.startAt,
        crackBranches,
        maxBranches
      );
    }

    // 4. Twin Kinetic Shinkansen Bullet Trains along the grand foreground-to-skyline 3D viaduct (unchanged animation)
    trains = [
      { dir: 1, speed: 0.21, offset: 0.24, trackDz: 0.48, bodySpan: 0.125, trailSpan: 0.25, isGold: true },
      { dir: -1, speed: 0.18, offset: 0.78, trackDz: -0.48, bodySpan: 0.105, trailSpan: 0.20, isGold: false },
    ];

    // 5. Calm Eastern Tokyo Bay water ripples (6 clean strokes) & Shuto Expressway ground car-light trails (4 strokes)
    bayRipples = [];
    for (let i = 0; i < 6; i++) {
      const u = i / 5;
      bayRipples.push({
        x: 23.0 + rng() * 19.0,
        z: -6.5 - u * 16.5 + (rng() - 0.5) * 1.2,
        len: 4.5 + rng() * 6.5,
        speed: 0.45 + rng() * 0.40,
        phase: rng() * Math.PI * 2,
        isCyan: i % 3 !== 2,
      });
    }

    expressTraffic = [
      { dir: 1, speed: 0.14, offset: 0.12, laneOff: 0.52, span: 0.065, isHeadlight: true },
      { dir: 1, speed: 0.15, offset: 0.64, laneOff: 0.52, span: 0.060, isHeadlight: true },
      { dir: -1, speed: 0.14, offset: 0.28, laneOff: -0.52, span: 0.060, isHeadlight: false },
      { dir: -1, speed: 0.15, offset: 0.78, laneOff: -0.52, span: 0.065, isHeadlight: false },
    ];
  }

  // 8-Keyframe Full-3D Multi-Act Director Spline for Chapter 5 (16s cycle):
  const KINTSUGI_TRACK = [
    {
      pos: { x: -7.5, y: 4.8, z: 13.8 },
      target: { x: 7.4, y: 6.2, z: -24.0 },
      roll: -0.016,
      fov: 56,
      shot: 'Tokyo Dusk Skyline',
    },
    {
      pos: { x: 15.8, y: 1.1, z: 2.2 },
      target: { x: 8.6, y: 5.8, z: -23.5 },
      roll: -0.052,
      fov: 61,
      shot: 'Shinkansen Viaduct Speed Pass',
    },
    {
      pos: { x: 35.5, y: 7.6, z: -5.5 },
      target: { x: 8.0, y: 6.4, z: -24.0 },
      roll: -0.046,
      fov: 58,
      shot: 'Slicing the Skyscraper Canyon',
    },
    {
      pos: { x: 31.5, y: 17.6, z: -38.0 },
      target: { x: 8.2, y: 7.4, z: -24.0 },
      roll: -0.032,
      fov: 60,
      shot: 'Spiraling Around Tokyo Tower',
    },
    {
      pos: { x: 1.5, y: 21.8, z: -9.0 },
      target: { x: 7.8, y: 6.4, z: -24.5 },
      roll: 0.026,
      fov: 59,
      shot: 'Through the Molten-Gold Sky',
    },
    {
      pos: { x: -20.5, y: 14.2, z: -4.5 },
      target: { x: 7.6, y: 7.4, z: -26.0 },
      roll: 0.044,
      fov: 56,
      shot: 'Celestial Dawn Mandala',
    },
    {
      pos: { x: -24.0, y: 7.2, z: 10.8 },
      target: { x: 7.2, y: 5.4, z: -23.5 },
      roll: 0.024,
      fov: 59,
      shot: 'Rising Gold Metropolis',
    },
    {
      pos: { x: -13.5, y: 4.8, z: 14.2 },
      target: { x: 7.4, y: 6.2, z: -24.0 },
      roll: 0.01,
      fov: 56,
      shot: 'Tokyo Dusk Skyline',
    },
  ];

  function getDefaultCamera() {
    return {
      pos: { x: -8.2, y: 5.2, z: 14.5 },
      target: { x: 6.8, y: 6.2, z: -24.0 },
      roll: 0,
      fov: 56,
      shot: 'Tokyo Tower & Golden Dawn',
    };
  }

  function getCinematicCamera(t, enter, reducedMotion) {
    if (reducedMotion) return getDefaultCamera();
    const time = Number.isFinite(t) ? t : 0;
    const u = (time / CINEMATIC_LOOP_SECONDS) % 1;
    const frame = evaluateCameraTrack3D(KINTSUGI_TRACK, u, { loop: true });
    frame.pos.y += Math.sin(time * 0.72) * 0.24;
    return frame;
  }

  function viaductPoint(u, trackOffset = 0, dyOffset = 0) {
    const p0 = { x: -28.0, z: -3.2 };
    const p1 = { x: 5.5, z: -7.8 };
    const p2 = { x: 32.0, z: -14.8 };
    const p3 = { x: 18.5, z: -38.5 };

    const t = Math.min(1.15, Math.max(-0.15, u));
    const mt = 1 - t;
    const mt2 = mt * mt;
    const t2 = t * t;

    const x = mt2 * mt * p0.x + 3 * mt2 * t * p1.x + 3 * mt * t2 * p2.x + t2 * t * p3.x;
    const z = mt2 * mt * p0.z + 3 * mt2 * t * p1.z + 3 * mt * t2 * p2.z + t2 * t * p3.z;

    const dx = 3 * mt2 * (p1.x - p0.x) + 6 * mt * t * (p2.x - p1.x) + 3 * t2 * (p3.x - p2.x);
    const dz = 3 * mt2 * (p1.z - p0.z) + 6 * mt * t * (p2.z - p1.z) + 3 * t2 * (p3.z - p2.z);
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;

    return {
      x: x + nx * trackOffset,
      y: VIADUCT_Y + dyOffset,
      z: z + nz * trackOffset,
    };
  }

  function shutoPoint(u, trackOffset = 0, dyOffset = 0) {
    const pt = viaductPoint(u, trackOffset * 0.92 + 0.35, 0);
    return {
      x: pt.x + 1.1,
      y: GROUND_Y + 0.18 + dyOffset,
      z: pt.z + 2.8,
    };
  }

  function renderHorizonLandmarks3D(state, colors, exitAlpha) {
    const { draw, enter } = state;
    const p = draw.easeOutCubic(subProgress(enter, 0.08, 0.62, draw.clamp));
    if (p <= 0.01) return;

    const fogOpts = { fogStart: 100, fogEnd: 300, glow: 0 };

    // Whisper-soft distant Mount Fuji silhouette on the open western horizon tying Chapter 5 back to Chapter 1
    const fx = -20.0;
    const fz = -58.0;
    const fujiCurve = [
      { x: fx - 13.0, y: GROUND_Y, z: fz },
      { x: fx - 8.4, y: GROUND_Y + 2.6, z: fz },
      { x: fx - 4.8, y: GROUND_Y + 6.8, z: fz },
      { x: fx - 2.1, y: GROUND_Y + 11.4, z: fz },
      { x: fx, y: GROUND_Y + 11.0, z: fz },
      { x: fx + 2.1, y: GROUND_Y + 11.6, z: fz },
      { x: fx + 4.8, y: GROUND_Y + 7.0, z: fz },
      { x: fx + 8.4, y: GROUND_Y + 2.7, z: fz },
      { x: fx + 13.0, y: GROUND_Y, z: fz },
    ];
    draw.strokePath3D(fujiCurve, {
      ...fogOpts, color: colors.indigoRidge, width: 1.35, alpha: 0.36 * exitAlpha, progress: p, taper: true,
    });
    const snowCap = [
      { x: fx - 3.8, y: GROUND_Y + 7.9, z: fz + 0.2 },
      { x: fx - 2.2, y: GROUND_Y + 6.9, z: fz + 0.2 },
      { x: fx - 0.9, y: GROUND_Y + 8.3, z: fz + 0.2 },
      { x: fx + 0.4, y: GROUND_Y + 7.0, z: fz + 0.2 },
      { x: fx + 1.8, y: GROUND_Y + 8.2, z: fz + 0.2 },
      { x: fx + 3.8, y: GROUND_Y + 7.8, z: fz + 0.2 },
    ];
    draw.strokePath3D(snowCap, {
      ...fogOpts, color: colors.cyan, width: 0.95, alpha: 0.32 * exitAlpha, progress: p, taper: true,
    });
  }

  function renderTokyoBayAndBridge3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const bp = draw.easeOutCubic(subProgress(enter, 0.14, 0.74, draw.clamp));
    if (bp <= 0.01) return;

    const fogOpts = { fogStart: 52, fogEnd: 215, glow: 0 };
    const A = { x: 24.5, y: GROUND_Y, z: -7.5 };
    const B = { x: 46.5, y: GROUND_Y, z: -19.5 };
    const dx = B.x - A.x;
    const dz = B.z - A.z;
    const len = Math.hypot(dx, dz) || 1;
    const rx = -dz / len;
    const rz = dx / len;
    const halfW = 0.70;
    const deckY = GROUND_Y + 1.6;
    const towerTopY = GROUND_Y + 8.4;

    const bayPt = (u, sideOff, y) => ({
      x: A.x + dx * u + rx * sideOff,
      y,
      z: A.z + dz * u + rz * sideOff,
    });

    // 1. 6 Calm Eastern Tokyo Bay Horizontal Water Shimmer Lines
    for (let i = 0; i < bayRipples.length; i++) {
      const rp = bayRipples[i];
      const drift = Math.sin(t * rp.speed * motionScale + rp.phase) * 0.85;
      draw.line3D(
        { x: rp.x + drift, y: GROUND_Y - 0.04, z: rp.z },
        { x: rp.x + rp.len + drift, y: GROUND_Y - 0.04, z: rp.z + 0.14 },
        { ...fogOpts, color: rp.isCyan ? colors.cyan : colors.indigoRidge, width: 0.9, alpha: 0.30 * bp * exitAlpha, taper: true }
      );
    }

    // 2. Single Clean Illuminated Rainbow Bridge Span
    const deckSamples = 14;
    const fPts = [];
    const bPts = [];
    const midPts = [];
    for (let i = 0; i <= deckSamples; i++) {
      const u = i / deckSamples;
      const arch = Math.sin(u * Math.PI) * 0.42;
      fPts.push(bayPt(u, halfW, deckY + arch));
      bPts.push(bayPt(u, -halfW, deckY + arch));
      midPts.push(bayPt(u, 0, deckY + 0.05 + arch));
    }
    draw.strokePath3D(fPts, { ...fogOpts, color: colors.ink, width: 1.5, alpha: 0.72 * exitAlpha, progress: bp, taper: false });
    draw.strokePath3D(bPts, { ...fogOpts, color: colors.inkMid, width: 1.15, alpha: 0.48 * exitAlpha, progress: bp, taper: false });
    draw.strokePath3D(midPts, { ...fogOpts, color: colors.gold, width: 0.95, alpha: 0.52 * exitAlpha, progress: bp, taper: true });

    // 3. Twin White H-Frame Suspension Towers + Subtle Water Reflection Dashes
    const towerUs = [0.28, 0.72];
    for (const uT of towerUs) {
      draw.line3D(bayPt(uT, halfW, GROUND_Y), bayPt(uT, halfW, towerTopY), {
        ...fogOpts, color: colors.towerBandLight, width: 1.7, alpha: 0.84 * exitAlpha, progress: bp, taper: false,
      });
      draw.line3D(bayPt(uT, -halfW, GROUND_Y), bayPt(uT, -halfW, towerTopY), {
        ...fogOpts, color: colors.towerBandLight, width: 1.4, alpha: 0.68 * exitAlpha, progress: bp, taper: false,
      });
      for (const hFrac of [0.58, 0.94]) {
        const yBar = GROUND_Y + (towerTopY - GROUND_Y) * hFrac;
        draw.line3D(bayPt(uT, halfW, yBar), bayPt(uT, -halfW, yBar), {
          ...fogOpts, color: hFrac > 0.9 ? colors.gold : colors.towerBandLight, width: 1.25, alpha: 0.78 * exitAlpha, progress: bp, taper: false,
        });
      }

      for (let r = 0; r < 2; r++) {
        const ry = GROUND_Y - 0.42 - r * 0.62;
        const rWave = Math.sin(t * 1.4 * motionScale + r * 1.5 + uT * 5) * 0.25;
        draw.line3D(
          bayPt(uT + rWave * 0.015, -halfW * (0.85 - r * 0.2), ry),
          bayPt(uT + rWave * 0.015, halfW * (0.85 - r * 0.2), ry),
          { ...fogOpts, color: r === 0 ? colors.gold : colors.cyan, width: 1.05, alpha: (0.36 - r * 0.10) * bp * exitAlpha, taper: true }
        );
      }
    }

    // 4. Sweeping Parabolic Suspension Cables & 7 Slender Hanger Strings
    const evalCableY = (u) => {
      if (u < 0.28) {
        const k = u / 0.28;
        return deckY + (towerTopY - deckY) * Math.pow(k, 1.55);
      }
      if (u <= 0.72) {
        const k = (u - 0.28) / 0.44;
        const s = (k - 0.5) * 2;
        return GROUND_Y + 2.55 + (towerTopY - (GROUND_Y + 2.55)) * (s * s);
      }
      const k = (1 - u) / 0.28;
      return deckY + (towerTopY - deckY) * Math.pow(k, 1.55);
    };

    for (const sOff of [halfW, -halfW]) {
      const cablePts = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        cablePts.push(bayPt(u, sOff, evalCableY(u)));
      }
      draw.strokePath3D(cablePts, {
        ...fogOpts,
        color: sOff > 0 ? colors.goldHot : colors.gold,
        width: sOff > 0 ? 1.4 : 1.0,
        alpha: (sOff > 0 ? 0.78 : 0.52) * exitAlpha,
        progress: bp,
        taper: false,
      });
    }

    const hangerUs = [0.14, 0.36, 0.43, 0.50, 0.57, 0.64, 0.86];
    for (let i = 0; i < hangerUs.length; i++) {
      const u = hangerUs[i];
      draw.line3D(bayPt(u, halfW, evalCableY(u)), bayPt(u, halfW, deckY + Math.sin(u * Math.PI) * 0.42), {
        ...fogOpts, color: colors.inkMid, width: 0.75, alpha: 0.40 * exitAlpha, progress: bp, taper: false,
      });
    }
  }

  function renderUrbanGroundAndTraffic3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const gp = draw.easeOutCubic(subProgress(enter, 0.08, 0.68, draw.clamp));
    if (gp <= 0.01) return;

    const fogOpts = { fogStart: 48, fogEnd: 195, glow: 0 };

    // 1. Calm Whisper-Soft Ground Perspective Lines + Subtle Tokyo Tower Plaza Ring
    for (const gx of [-18, 0, 18]) {
      draw.line3D(
        { x: gx, y: GROUND_Y, z: 4 },
        { x: gx, y: GROUND_Y, z: -48 },
        { ...fogOpts, color: colors.inkSoft, width: 0.8, alpha: 0.15 * gp * exitAlpha, taper: false }
      );
    }
    draw.line3D(
      { x: -34, y: GROUND_Y, z: -24 },
      { x: 38, y: GROUND_Y, z: -24 },
      { ...fogOpts, color: colors.inkSoft, width: 0.8, alpha: 0.15 * gp * exitAlpha, taper: false }
    );
    draw.arc3D({ x: TOWER_POS.x, y: GROUND_Y + 0.03, z: TOWER_POS.z }, 5.8, 'xz', 0, Math.PI * 2, {
      ...fogOpts, color: colors.cyan, width: 0.95, alpha: 0.28 * gp * exitAlpha, closed: true, taper: false, segments: 24,
    });

    // 2. Clean Ground-Level Shuto Expressway + 4 Gentle Traffic Light Trails
    const roadSamples = 20;
    const roadCenter = [];
    const roadEdge = [];
    for (let i = 0; i <= roadSamples; i++) {
      const u = i / roadSamples;
      roadCenter.push(shutoPoint(u, 0, 0));
      roadEdge.push(shutoPoint(u, 0.95, 0));
    }
    draw.strokePath3D(roadCenter, { ...fogOpts, color: colors.gold, width: 0.85, alpha: 0.26 * exitAlpha, progress: gp, taper: true });
    draw.strokePath3D(roadEdge, { ...fogOpts, color: colors.indigoRidge, width: 1.0, alpha: 0.34 * exitAlpha, progress: gp, taper: true });

    for (let i = 0; i < expressTraffic.length; i++) {
      const car = expressTraffic[i];
      const cyc = ((t * car.speed * motionScale + car.offset) % 1.24) - 0.12;
      const uFront = car.dir > 0 ? cyc : 1.0 - cyc;
      const trailPts = [];
      for (let s = 0; s <= 5; s++) {
        const frac = s / 5;
        const uPos = uFront - car.dir * car.span * (1 - frac);
        if (uPos < -0.02 || uPos > 1.02) continue;
        trailPts.push(shutoPoint(uPos, car.laneOff, 0.14));
      }
      if (trailPts.length >= 2) {
        draw.strokePath3D(trailPts, {
          ...fogOpts,
          color: car.isHeadlight ? colors.goldHot : colors.secondary,
          width: car.isHeadlight ? 2.0 : 1.85,
          alpha: 0.80 * gp * exitAlpha,
          taper: true,
        });
      }
    }
  }

  function renderSunMandala3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter, styleMode } = state;
    const sunP = draw.easeOutCubic(subProgress(enter, 0.08, 0.80, draw.clamp));
    if (sunP <= 0.01) return;

    const riseY = SUN_CENTER.y - (1 - sunP) * 4.2;
    const center = { x: SUN_CENTER.x, y: riseY, z: SUN_CENTER.z };
    const baseR = 14.4;
    const pulse = 1 + Math.sin(t * 1.05 * motionScale) * 0.015;
    const rot = t * 0.08 * motionScale;
    const fogOpts = { fogStart: 105, fogEnd: 310, glow: 0 };

    // 1. 16 Subtle Outer Dawn Rays
    const rayP = draw.easeOutCubic(subProgress(enter, 0.22, 0.90, draw.clamp));
    if (rayP > 0.01) {
      const rayCount = 16;
      for (let i = 0; i < rayCount; i++) {
        const ang = (i / rayCount) * Math.PI * 2 + rot * 0.2;
        const isMajor = i % 2 === 0;
        const innerR = baseR * 0.72;
        const outerBase = baseR * (isMajor ? 1.15 : 1.05);
        const breathe = Math.sin(t * 1.5 * motionScale + i * 0.6) * 0.22;
        const outerR = innerR + (outerBase - innerR + breathe) * rayP;

        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);
        const p1 = { x: center.x + cosA * innerR, y: center.y + sinA * innerR, z: center.z };
        const p2 = { x: center.x + cosA * outerR, y: Math.max(GROUND_Y, center.y + sinA * outerR), z: center.z };
        if (p1.y < GROUND_Y - 0.5) continue;

        draw.line3D(p1, p2, {
          ...fogOpts,
          color: isMajor ? colors.gold : colors.secondary,
          width: 0.9,
          alpha: 0.26 * exitAlpha,
          taper: true,
        });
      }
    }

    // 2. 5 Spacious Concentric Golden & Vermilion Dawn Orbital Arcs
    const ringSpecs = [
      { r: 1.08, rx: 0.02, ry: -0.03, dir: 0.22, a0: -Math.PI * 0.92, a1: Math.PI * 0.94, col: 'inkSoft', w: 1.0, a: 0.40 },
      { r: 1.00, rx: 0.03, ry: -0.04, dir: -0.36, a0: -Math.PI * 0.88, a1: Math.PI * 1.16, col: 'gold', w: 3.0, a: 0.94, hero: true, dry: true },
      { r: 0.84, rx: -0.06, ry: 0.07, dir: 0.48, a0: Math.PI * 0.06, a1: Math.PI * 1.84, col: 'secondary', w: 2.2, a: 0.82, hero: true, dry: true },
      { r: 0.64, rx: 0.07, ry: -0.05, dir: -0.62, a0: -Math.PI * 0.45, a1: Math.PI * 1.52, col: 'goldHot', w: 1.75, a: 0.82 },
      { r: 0.42, rx: 0.0, ry: 0.0, dir: 0.40, a0: 0.0, a1: Math.PI * 1.94, col: 'gold', w: 1.25, a: 0.58 },
    ];

    for (let i = 0; i < ringSpecs.length; i++) {
      const rs = ringSpecs[i];
      const basis =
        rs.rx === 0 && rs.ry === 0
          ? 'xy'
          : makeTiltedBasis(rs.rx, rs.ry + rot * rs.dir * 0.25, rot * rs.dir);
      const col =
        rs.col === 'goldHot'
          ? colors.goldHot
          : rs.col === 'secondary'
          ? colors.secondary
          : rs.col === 'inkSoft'
          ? colors.inkSoft
          : colors.gold;

      if (rs.hero) {
        draw.arc3D(center, baseR * rs.r * pulse, basis, rs.a0, rs.a1, {
          ...fogOpts,
          color: col,
          width: rs.w * 2.1,
          alpha: 0.18 * exitAlpha,
          progress: sunP,
          taper: true,
        });
      }
      draw.arc3D(center, baseR * rs.r * pulse, basis, rs.a0, rs.a1, {
        ...fogOpts,
        color: col,
        width: rs.w,
        alpha: rs.a * exitAlpha,
        progress: sunP,
        taper: true,
        dryBrush: Boolean(rs.dry),
        dash: styleMode === 'wireframe' && i === 0 ? [6, 6] : null,
      });
    }
  }

  function renderTokyoTower3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter, styleMode } = state;
    const p = draw.easeOutCubic(subProgress(enter, 0.10, 0.68, draw.clamp));
    if (p <= 0.01) return;

    const latticeP = draw.easeOutCubic(subProgress(enter, 0.20, 0.78, draw.clamp));

    const cx = TOWER_POS.x;
    const baseY = TOWER_POS.y;
    const cz = TOWER_POS.z;
    const totalH = TOWER_H;
    const spireTopY = baseY + totalH + 3.8;

    const hwAt = (u) => 4.65 * Math.pow(1 - u, 2.08) + 0.36;

    const tiers = 12;
    const cornerSigns = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ];
    const legs = [[], [], [], []];

    for (let i = 0; i <= tiers; i++) {
      const u = i / tiers;
      const y = baseY + u * totalH;
      const hw = hwAt(u);
      for (let c = 0; c < 4; c++) {
        legs[c].push({
          x: cx + cornerSigns[c][0] * hw,
          y,
          z: cz + cornerSigns[c][1] * hw,
        });
      }
    }

    const towerRed = styleMode === 'wireframe' ? colors.ink : colors.secondary;
    const towerWhite = styleMode === 'wireframe' ? colors.inkMid : colors.towerBandLight;
    const goldColor = colors.gold;
    const fogOpts = { fogStart: 54, fogEnd: 205, glow: 0 };

    // 1. Four Parabolic Sweeping 3D Legs
    for (let c = 0; c < 4; c++) {
      draw.polyLine3D(legs[c], {
        ...fogOpts, color: towerRed, width: 4.4, alpha: 0.18 * exitAlpha, progress: p,
      });
      draw.polyLine3D(legs[c], {
        ...fogOpts, color: towerRed, width: 2.35, alpha: 0.96 * exitAlpha, progress: p,
      });
    }

    // 2. Iconic 4-Sided Parabolic Base Arches
    const baseHW = hwAt(0);
    const archH = 2.9;
    const archSteps = 6;
    for (let f = 0; f < 4; f++) {
      const cA = cornerSigns[f];
      const cB = cornerSigns[(f + 1) % 4];
      const archPts = [];
      for (let s = 0; s <= archSteps; s++) {
        const frac = s / archSteps;
        const tEdge = 0.12 + frac * 0.76;
        const ax = cx + (cA[0] * (1 - tEdge) + cB[0] * tEdge) * baseHW;
        const az = cz + (cA[1] * (1 - tEdge) + cB[1] * tEdge) * baseHW;
        const ay = baseY + Math.sin(frac * Math.PI) * archH;
        archPts.push({ x: ax, y: ay, z: az });
      }
      draw.strokePath3D(archPts, {
        ...fogOpts, color: towerRed, width: 1.65, alpha: 0.88 * exitAlpha, progress: p, taper: false,
      });
    }

    // 3. Multi-Tier Horizontal Bracing Rings & 4-Face Diagonal X-Truss Lattice
    if (latticeP > 0.01) {
      for (let i = 1; i <= tiers; i++) {
        const isWhiteBand = i === 3 || i === 4 || i === 7 || i === 8 || i === 11;
        const ringColor = isWhiteBand ? towerWhite : towerRed;
        const isMajorRing = i === 5 || i === 10 || i === tiers;

        const ringPts = [legs[0][i], legs[1][i], legs[2][i], legs[3][i], legs[0][i]];
        draw.polyLine3D(ringPts, {
          ...fogOpts,
          color: isMajorRing ? goldColor : ringColor,
          width: isMajorRing ? 1.8 : 1.15,
          alpha: (isMajorRing ? 0.92 : 0.64) * exitAlpha,
          progress: latticeP,
        });

        if (i >= 2 && i <= tiers - 1) {
          const braceColor = isWhiteBand ? towerWhite : i <= 5 ? towerRed : goldColor;
          for (let f = 0; f < 4; f++) {
            const a0 = legs[f][i - 1];
            const b0 = legs[(f + 1) % 4][i - 1];
            const a1 = legs[f][i];
            const b1 = legs[(f + 1) % 4][i];
            draw.line3D(a0, b1, { ...fogOpts, color: braceColor, width: 0.92, alpha: 0.52 * exitAlpha, progress: latticeP, taper: false });
            draw.line3D(b0, a1, { ...fogOpts, color: braceColor, width: 0.92, alpha: 0.52 * exitAlpha, progress: latticeP, taper: false });
          }
        }
      }

      // 4. Two Luminous Gold 3D Square Observation Decks with Window Mullions
      const drawDeck3D = (uDeck, overhang, deckH, lineW, mullionsPerSide) => {
        const yBot = baseY + totalH * uDeck - deckH * 0.45;
        const yTop = yBot + deckH;
        const yMid = (yBot + yTop) * 0.5;
        const dhw = hwAt(uDeck) + overhang;

        const botLoop = [
          { x: cx + dhw, y: yBot, z: cz + dhw },
          { x: cx - dhw, y: yBot, z: cz + dhw },
          { x: cx - dhw, y: yBot, z: cz - dhw },
          { x: cx + dhw, y: yBot, z: cz - dhw },
          { x: cx + dhw, y: yBot, z: cz + dhw },
        ];
        const topLoop = botLoop.map((pt) => ({ x: pt.x, y: yTop, z: pt.z }));
        const midLoop = botLoop.map((pt) => ({ x: pt.x, y: yMid, z: pt.z }));

        draw.polyLine3D(botLoop, { ...fogOpts, color: colors.gold, width: lineW * 2.2, alpha: 0.22 * exitAlpha, progress: latticeP });
        draw.polyLine3D(topLoop, { ...fogOpts, color: colors.gold, width: lineW * 2.2, alpha: 0.22 * exitAlpha, progress: latticeP });
        draw.polyLine3D(botLoop, { ...fogOpts, color: colors.goldHot, width: lineW, alpha: 0.96 * exitAlpha, progress: latticeP });
        draw.polyLine3D(topLoop, { ...fogOpts, color: colors.goldHot, width: lineW, alpha: 0.96 * exitAlpha, progress: latticeP });
        draw.polyLine3D(midLoop, { ...fogOpts, color: colors.gold, width: lineW * 0.72, alpha: 0.76 * exitAlpha, progress: latticeP });

        for (let f = 0; f < 4; f++) {
          const p0 = botLoop[f];
          const p1 = botLoop[f + 1];
          draw.line3D(p0, topLoop[f], { ...fogOpts, color: colors.goldHot, width: lineW * 0.92, alpha: 0.92 * exitAlpha, progress: latticeP, taper: false });
          for (let m = 1; m <= mullionsPerSide; m++) {
            const frac = m / (mullionsPerSide + 1);
            const mx = p0.x + (p1.x - p0.x) * frac;
            const mz = p0.z + (p1.z - p0.z) * frac;
            draw.line3D(
              { x: mx, y: yBot, z: mz },
              { x: mx, y: yTop, z: mz },
              { ...fogOpts, color: colors.gold, width: 0.78, alpha: 0.60 * exitAlpha, progress: latticeP, taper: false }
            );
          }
        }
      };

      drawDeck3D(0.42, 0.85, 1.38, 1.6, 3);
      drawDeck3D(0.80, 0.54, 1.02, 1.4, 2);

      // 5. Needle Broadcast Spire + Pulsing 3D Beacon Star
      draw.line3D(
        { x: cx, y: baseY + totalH, z: cz },
        { x: cx, y: spireTopY, z: cz },
        { ...fogOpts, color: colors.gold, width: 3.4, alpha: 0.22 * exitAlpha, progress: latticeP, taper: true }
      );
      draw.line3D(
        { x: cx, y: baseY + totalH, z: cz },
        { x: cx, y: spireTopY, z: cz },
        { ...fogOpts, color: colors.goldHot, width: 1.75, alpha: 0.96 * exitAlpha, progress: latticeP, taper: true }
      );

      const beaconPulse = 0.55 + 0.45 * Math.sin(t * 3.2 * motionScale);
      const bSize = 0.52 + beaconPulse * 0.52;
      drawStarCross3D(draw, cx, spireTopY, cz, bSize * 1.45, {
        ...fogOpts, color: colors.secondary, width: 2.8, alpha: (0.20 + beaconPulse * 0.16) * exitAlpha * latticeP,
      });
      drawStarCross3D(draw, cx, spireTopY, cz, bSize, {
        ...fogOpts, color: colors.secondary, width: 1.5, alpha: (0.65 + beaconPulse * 0.35) * exitAlpha * latticeP,
      });
    }
  }

  function renderSkyline3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const buildP = draw.easeOutCubic(subProgress(enter, 0.06, 0.66, draw.clamp));
    if (buildP <= 0.01) return;

    const fogOpts = { fogStart: 56, fogEnd: 210, glow: 0 };

    for (let i = 0; i < skyscrapers.length; i++) {
      const b = skyscrapers[i];
      const hw = b.w * 0.5;
      const hd = b.d * 0.5;
      const x0 = b.x - hw;
      const x1 = b.x + hw;
      const z0 = b.z - hd;
      const z1 = b.z + hd;
      const y0 = GROUND_Y;
      const yTop = GROUND_Y + b.h;

      const isDeep = b.z < -33;
      const frontAlpha = (isDeep ? 0.52 : 0.72) * exitAlpha;
      const backAlpha = (isDeep ? 0.18 : 0.24) * exitAlpha;
      const lineW = isDeep ? 1.05 : 1.32;
      const mainColor = isDeep ? colors.inkMid : colors.ink;

      const c0 = { x: x0, y: y0, z: z1 };
      const c1 = { x: x1, y: y0, z: z1 };
      const c2 = { x: x1, y: y0, z: z0 };
      const c3 = { x: x0, y: y0, z: z0 };

      const t0 = { x: x0, y: b.roof === 'slanted' ? yTop - 1.4 : yTop, z: z1 };
      const t1 = { x: x1, y: yTop, z: z1 };
      const t2 = { x: x1, y: yTop, z: z0 };
      const t3 = { x: x0, y: b.roof === 'slanted' ? yTop - 1.4 : yTop, z: z0 };

      // Silhouette-first vertical corner edges (strong front pair, airy soft rear pair, zero floor cages)
      draw.line3D(c0, t0, { ...fogOpts, color: mainColor, width: lineW, alpha: frontAlpha, progress: buildP, taper: false });
      draw.line3D(c1, t1, { ...fogOpts, color: mainColor, width: lineW, alpha: frontAlpha, progress: buildP, taper: false });
      draw.line3D(c2, t2, { ...fogOpts, color: mainColor, width: lineW * 0.85, alpha: backAlpha, progress: buildP, taper: false });
      draw.line3D(c3, t3, { ...fogOpts, color: mainColor, width: lineW * 0.85, alpha: backAlpha, progress: buildP, taper: false });

      draw.polyLine3D([t0, t1, t2, t3, t0], {
        ...fogOpts, color: b.goldRim ? colors.gold : mainColor, width: b.goldRim ? lineW * 1.08 : lineW, alpha: (b.goldRim ? 0.80 : frontAlpha) * exitAlpha, progress: buildP,
      });

      // Single clean upper cornice accent along front & right faces only
      const yCornice = y0 + b.h * 0.78;
      draw.polyLine3D(
        [{ x: x0, y: yCornice, z: z1 }, { x: x1, y: yCornice, z: z1 }, { x: x1, y: yCornice, z: z0 }],
        { ...fogOpts, color: b.goldRim ? colors.gold : colors.inkMid, width: 0.95, alpha: (b.goldRim ? 0.56 : 0.36) * exitAlpha, progress: buildP }
      );

      // Restrained 2-3 lit warm-gold / cyan office window dashes on front face only
      const winCount = isDeep ? 2 : 3;
      for (let wIdx = 0; wIdx < winCount; wIdx++) {
        const hash = (b.seed * 19 + wIdx * 23) % 7;
        const winCol = hash % 3 === 0 ? colors.cyan : colors.gold;
        const wy = y0 + b.h * (0.28 + wIdx * 0.22);
        const segW = b.w * 0.22;
        const wx0 = x0 + b.w * (0.16 + ((hash * 0.23) % 0.45));
        draw.line3D(
          { x: wx0, y: wy, z: z1 + 0.03 },
          { x: Math.min(x1 - 0.25, wx0 + segW), y: wy, z: z1 + 0.03 },
          { ...fogOpts, color: winCol, width: 1.25, alpha: 0.56 * buildP * exitAlpha, taper: false }
        );
      }

      let antBaseY = yTop;
      if (b.roof === 'stepped') {
        const sH = 2.0;
        const inset = 0.62;
        const st0 = { x: b.x - hw * inset, y: yTop + sH, z: b.z + hd * inset };
        const st1 = { x: b.x + hw * inset, y: yTop + sH, z: b.z + hd * inset };
        const st2 = { x: b.x + hw * inset, y: yTop + sH, z: b.z - hd * inset };
        const st3 = { x: b.x - hw * inset, y: yTop + sH, z: b.z - hd * inset };

        draw.polyLine3D([st0, st1, st2, st3, st0], {
          ...fogOpts, color: b.goldRim ? colors.gold : mainColor, width: lineW * 0.9, alpha: frontAlpha, progress: buildP,
        });
        draw.line3D({ x: st0.x, y: yTop, z: st0.z }, st0, { ...fogOpts, color: mainColor, width: lineW * 0.8, alpha: frontAlpha * 0.85, progress: buildP, taper: false });
        draw.line3D({ x: st1.x, y: yTop, z: st1.z }, st1, { ...fogOpts, color: mainColor, width: lineW * 0.8, alpha: frontAlpha * 0.85, progress: buildP, taper: false });
        antBaseY = yTop + sH;
      } else if (b.roof === 'crown') {
        const apex = { x: b.x, y: yTop + 2.2, z: b.z };
        draw.polyLine3D([t0, apex, t2], { ...fogOpts, color: colors.gold, width: lineW * 0.88, alpha: frontAlpha, progress: buildP });
        draw.polyLine3D([t1, apex, t3], { ...fogOpts, color: colors.gold, width: lineW * 0.88, alpha: frontAlpha, progress: buildP });
        antBaseY = yTop + 2.2;
      } else if (b.roof === 'twin') {
        const tH = 2.6;
        const gap = hw * 0.18;
        for (const sgn of [-1, 1]) {
          const sx0 = sgn < 0 ? x0 : b.x + gap;
          const sx1 = sgn < 0 ? b.x - gap : x1;
          const topR = [
            { x: sx0, y: yTop + tH, z: z1 },
            { x: sx1, y: yTop + tH, z: z1 },
            { x: sx1, y: yTop + tH, z: z0 },
            { x: sx0, y: yTop + tH, z: z0 },
            { x: sx0, y: yTop + tH, z: z1 },
          ];
          draw.polyLine3D(topR, { ...fogOpts, color: colors.gold, width: lineW * 0.9, alpha: frontAlpha, progress: buildP });
          draw.line3D({ x: sx0, y: yTop, z: z1 }, topR[0], { ...fogOpts, color: mainColor, width: lineW * 0.8, alpha: frontAlpha * 0.85, progress: buildP, taper: false });
          draw.line3D({ x: sx1, y: yTop, z: z1 }, topR[1], { ...fogOpts, color: mainColor, width: lineW * 0.8, alpha: frontAlpha * 0.85, progress: buildP, taper: false });
        }
        antBaseY = yTop + tH;
      } else if (b.roof === 'helipad') {
        const hr = Math.min(hw, hd) * 0.56;
        draw.arc3D({ x: b.x, y: yTop + 0.04, z: b.z }, hr, 'xz', 0, Math.PI * 2, {
          ...fogOpts, color: colors.goldHot, width: 1.0, alpha: 0.58 * buildP * exitAlpha, closed: true, taper: false, segments: 12,
        });
        draw.line3D({ x: b.x - hr * 0.35, y: yTop + 0.04, z: b.z - hr * 0.38 }, { x: b.x - hr * 0.35, y: yTop + 0.04, z: b.z + hr * 0.38 }, {
          ...fogOpts, color: colors.cyan, width: 0.95, alpha: 0.52 * buildP * exitAlpha, taper: false,
        });
        draw.line3D({ x: b.x + hr * 0.35, y: yTop + 0.04, z: b.z - hr * 0.38 }, { x: b.x + hr * 0.35, y: yTop + 0.04, z: b.z + hr * 0.38 }, {
          ...fogOpts, color: colors.cyan, width: 0.95, alpha: 0.52 * buildP * exitAlpha, taper: false,
        });
        draw.line3D({ x: b.x - hr * 0.35, y: yTop + 0.04, z: b.z }, { x: b.x + hr * 0.35, y: yTop + 0.04, z: b.z }, {
          ...fogOpts, color: colors.cyan, width: 0.95, alpha: 0.52 * buildP * exitAlpha, taper: false,
        });
      }

      if (b.antenna) {
        const tipY = antBaseY + 2.8;
        draw.line3D(
          { x: b.x, y: antBaseY, z: b.z },
          { x: b.x, y: tipY, z: b.z },
          { ...fogOpts, color: colors.inkMid, width: 0.95, alpha: frontAlpha * 0.85, progress: buildP, taper: true }
        );
        if (b.beacon) {
          const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.8 * motionScale + b.seed));
          drawStarCross3D(draw, b.x, tipY, b.z, 0.28, {
            ...fogOpts, color: colors.secondary, width: 1.15, alpha: blink * 0.84 * buildP * exitAlpha,
          });
        }
      }
    }
  }

  function renderShinkansenViaduct3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter } = state;
    const p = draw.easeOutCubic(subProgress(enter, 0.16, 0.72, draw.clamp));
    if (p <= 0.01) return;

    const fogOpts = { fogStart: 48, fogEnd: 190, glow: 0 };
    const samples = 30;
    const outerRail = [];
    const innerRail = [];
    const centerDeck = [];
    const lowerGirder = [];
    const catenaryLine = [];

    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      outerRail.push(viaductPoint(u, 0.95, 0));
      innerRail.push(viaductPoint(u, -0.95, 0));
      centerDeck.push(viaductPoint(u, 0.0, 0.04));
      lowerGirder.push(viaductPoint(u, 0.0, -0.68));
      catenaryLine.push(viaductPoint(u, 0.0, 1.45));
    }

    draw.strokePath3D(outerRail, { ...fogOpts, color: colors.ink, width: 1.9, alpha: 0.78 * exitAlpha, progress: p, taper: false });
    draw.strokePath3D(innerRail, { ...fogOpts, color: colors.inkMid, width: 1.45, alpha: 0.56 * exitAlpha, progress: p, taper: false });
    draw.strokePath3D(centerDeck, { ...fogOpts, color: colors.gold, width: 0.95, alpha: 0.36 * exitAlpha, progress: p, taper: false });
    draw.strokePath3D(lowerGirder, { ...fogOpts, color: colors.inkMid, width: 1.25, alpha: 0.48 * exitAlpha, progress: p, taper: false });
    draw.strokePath3D(catenaryLine, { ...fogOpts, color: colors.inkSoft, width: 0.75, alpha: 0.30 * exitAlpha, progress: p, taper: false });

    // 8 Sleek Single-Stem Architectural T-Piers down to GROUND_Y
    const pierCount = 9;
    for (let i = 1; i < pierCount; i++) {
      const u = i / pierCount;
      const pTop = viaductPoint(u, 0, -0.45);
      const pBot = { x: pTop.x, y: GROUND_Y, z: pTop.z };
      const capL = viaductPoint(u, -1.05, -0.52);
      const capR = viaductPoint(u, 1.05, -0.52);
      const footL = { x: pBot.x - 0.55, y: GROUND_Y, z: pBot.z };
      const footR = { x: pBot.x + 0.55, y: GROUND_Y, z: pBot.z };

      draw.line3D(pTop, pBot, { ...fogOpts, color: colors.inkMid, width: 1.5, alpha: 0.48 * exitAlpha, progress: p, taper: false });
      draw.line3D(capL, capR, { ...fogOpts, color: colors.ink, width: 1.35, alpha: 0.52 * exitAlpha, progress: p, taper: false });
      draw.line3D(footL, footR, { ...fogOpts, color: colors.cyan, width: 1.0, alpha: 0.34 * exitAlpha, progress: p, taper: false });

      const mastBot = viaductPoint(u, 0, 0);
      const mastTop = viaductPoint(u, 0, 1.65);
      draw.line3D(mastBot, mastTop, { ...fogOpts, color: colors.inkSoft, width: 0.85, alpha: 0.32 * exitAlpha, progress: p, taper: false });
    }

    // Twin Glowing 3D Shinkansen Bullet Trains (preserved speeds, trails & wireframe shell!)
    for (let i = 0; i < trains.length; i++) {
      const tr = trains[i];
      const cycle = ((t * tr.speed * motionScale + tr.offset) % 1.38) - 0.16;
      const uNose = tr.dir > 0 ? cycle : 1.0 - cycle;

      const streakPts = [];
      const corePts = [];
      const streakSteps = 14;
      for (let s = 0; s <= streakSteps; s++) {
        const frac = s / streakSteps;
        const uPos = uNose - tr.dir * (tr.bodySpan + tr.trailSpan) * (1 - frac);
        if (uPos < -0.04 || uPos > 1.04) continue;
        streakPts.push(viaductPoint(uPos, tr.trackDz, 0.36));
        if (frac >= 0.28) {
          corePts.push(viaductPoint(uPos, tr.trackDz, 0.62));
        }
      }

      if (streakPts.length >= 2) {
        const streakCol = tr.isGold ? colors.gold : colors.secondary;
        draw.strokePath3D(streakPts, {
          ...fogOpts, color: streakCol, width: 5.6, alpha: 0.22 * exitAlpha * p, taper: true,
        });
        draw.strokePath3D(streakPts, {
          ...fogOpts, color: streakCol, width: 2.9, alpha: 0.94 * exitAlpha * p, taper: true,
        });
      }
      if (corePts.length >= 2) {
        draw.strokePath3D(corePts, {
          ...fogOpts, color: colors.goldHot, width: 1.5, alpha: 0.90 * exitAlpha * p, taper: true,
        });
      }

      if (uNose > -0.03 && uNose < 1.03) {
        const uTail = uNose - tr.dir * tr.bodySpan;
        const uShoulder = uNose - tr.dir * (tr.bodySpan * 0.28);
        const uSlope = uNose - tr.dir * (tr.bodySpan * 0.11);

        for (let side = -1; side <= 1; side += 2) {
          const off = tr.trackDz + side * 0.32;
          const shell = [
            viaductPoint(uTail, off, 0.08),
            viaductPoint(uTail, off, 0.88),
            viaductPoint(uShoulder, off, 0.88),
            viaductPoint(uSlope, off, 0.52),
            viaductPoint(uNose, tr.trackDz, 0.20),
            viaductPoint(uSlope, off, 0.08),
            viaductPoint(uTail, off, 0.08),
          ];
          draw.polyLine3D(shell, {
            ...fogOpts, color: colors.gold, width: 3.2, alpha: (side > 0 ? 0.24 : 0.16) * exitAlpha * p,
          });
          draw.polyLine3D(shell, {
            ...fogOpts, color: colors.goldHot, width: 1.65, alpha: (side > 0 ? 0.98 : 0.78) * exitAlpha * p,
          });
        }
        draw.line3D(viaductPoint(uTail, tr.trackDz - 0.32, 0.88), viaductPoint(uTail, tr.trackDz + 0.32, 0.88), {
          ...fogOpts, color: colors.goldHot, width: 1.2, alpha: 0.85 * exitAlpha * p, taper: false,
        });
      }
    }
  }

  function renderKintsugiVeins3D(state, colors, exitAlpha, t, motionScale) {
    const { draw, enter, pointer } = state;
    const fogOpts = { fogStart: 48, fogEnd: 185, glow: 0 };

    for (let i = 0; i < crackBranches.length; i++) {
      const br = crackBranches[i];

      const crackP = draw.easeOutCubic(subProgress(enter, br.startAt, br.startAt + 0.34, draw.clamp));
      if (crackP <= 0.01) continue;

      const goldP = draw.easeInOutCubic(subProgress(enter, br.startAt + 0.10, br.startAt + 0.58, draw.clamp));

      let excite = 0;
      if (pointer && pointer.active && draw.camera && typeof draw.camera.project === 'function') {
        const proj = draw.camera.project(br.mid.x, br.mid.y, br.mid.z);
        if (proj && proj.visible) {
          const dist = Math.hypot(pointer.x - proj.x, pointer.y - proj.y);
          const radius = Math.min(state.width || 1280, state.height || 800) * 0.28;
          if (dist < radius) {
            excite = Math.pow(1 - dist / radius, 1.5);
          }
        }
      }

      const depthScale = br.depth === 0 ? 1.0 : br.depth === 1 ? 0.68 : 0.44;

      draw.polyLine3D(br.pts, {
        ...fogOpts, color: colors.crackBase, width: 1.55 * depthScale, alpha: 0.64 * exitAlpha, progress: crackP,
      });

      if (goldP > 0.01) {
        const shimmer = 0.86 + 0.14 * Math.sin(t * 2.15 * motionScale + br.sparkPhase);

        if (br.depth === 0) {
          draw.polyLine3D(br.pts, {
            ...fogOpts, color: colors.gold, width: (5.4 + excite * 2.0) * depthScale, alpha: (0.18 + excite * 0.10) * shimmer * exitAlpha, progress: goldP,
          });
        }
        draw.polyLine3D(br.pts, {
          ...fogOpts, color: colors.gold, width: (2.9 + excite * 1.4) * depthScale, alpha: (0.86 + excite * 0.14) * shimmer * exitAlpha, progress: goldP,
        });

        if (br.depth <= 1 || excite > 0.15) {
          draw.polyLine3D(br.pts, {
            ...fogOpts, color: colors.goldHot, width: (1.3 + excite * 0.8) * depthScale, alpha: (0.82 + excite * 0.18) * shimmer * exitAlpha, progress: goldP,
          });
        }

        if (goldP > 0.58 && (br.depth <= 1 || excite > 0.2)) {
          const sp = br.pts[br.sparkIdx];
          const twinkle = Math.pow(0.5 + 0.5 * Math.sin(t * 3.3 * motionScale + br.sparkPhase), 2);
          const sparkSize = (0.36 + twinkle * 0.42 + excite * 0.50) * depthScale;
          const sparkAlpha = Math.min(1, (0.48 + twinkle * 0.50 + excite * 0.25) * exitAlpha);

          drawStarCross3D(draw, sp.x, sp.y, sp.z, sparkSize, {
            ...fogOpts, color: colors.goldHot, width: 1.2, alpha: sparkAlpha,
          });
        }
      }
    }
  }

  function render(state) {
    if (!initialized) init();

    const { time, enter, exit, palette, styleMode, reducedMotion, draw } = state;
    const exitAlpha = 1 - draw.clamp(exit || 0, 0, 1);
    if (exitAlpha <= 0.005) return;

    const colors = getThemeColors(palette, styleMode, 'kintsugi');
    const motionScale = reducedMotion ? 0.0 : 1.0;
    const t = reducedMotion ? 2.4 : time;

    // Layer 1: 18 Tranquil Deep-Sky 3D Star-Crosses (glow: 0)
    const starP = draw.easeOutCubic(subProgress(enter, 0.0, 0.42, draw.clamp));
    if (starP > 0.01) {
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = 0.45 + 0.55 * Math.sin(t * s.speed * motionScale + s.phase);
        const r = s.size * (0.72 + twinkle * 0.48);
        const alpha = (0.28 + twinkle * 0.52) * starP * exitAlpha;
        drawStarCross3D(draw, s.x, s.y, s.z, r, {
          color: s.isGold ? colors.gold : colors.ink,
          width: s.isGold ? 1.0 : 0.8,
          alpha,
          glow: 0,
          fogStart: 65,
          fogEnd: 230,
        });
      }
    }

    // Layer 2: Whisper-Soft Distant Mt. Fuji + Breathable 5-Arc Dawn Sun Halo
    renderHorizonLandmarks3D(state, colors, exitAlpha);
    renderSunMandala3D(state, colors, exitAlpha, t, motionScale);

    // Layer 3: Two-Pass Optical Vermilion-Gold Horizon Line uniting all five chapters
    const threadP = draw.easeInOutCubic(subProgress(enter, 0.28, 0.94, draw.clamp));
    if (threadP > 0.01) {
      const horizonPts = [];
      const hSteps = 26;
      for (let i = 0; i <= hSteps; i++) {
        const u = i / hSteps;
        horizonPts.push({
          x: -66 + u * 142,
          y: GROUND_Y + Math.sin(u * Math.PI * 2 + t * 0.55 * motionScale) * 0.16,
          z: -48.5 + Math.pow((u - 0.5) * 2, 2) * 8.0,
        });
      }
      draw.strokePath3D(horizonPts, {
        color: colors.secondary, width: 5.0, alpha: 0.20 * exitAlpha, progress: threadP, taper: true, glow: 0, fogStart: 85, fogEnd: 270,
      });
      draw.strokePath3D(horizonPts, {
        color: colors.secondary, width: 2.5, alpha: 0.82 * exitAlpha, progress: threadP, taper: true, glow: 0, fogStart: 85, fogEnd: 270,
      });
      draw.strokePath3D(horizonPts, {
        color: colors.goldHot, width: 1.2, alpha: 0.88 * exitAlpha, progress: threadP, taper: true, glow: 0, fogStart: 85, fogEnd: 270,
      });
    }

    // Layer 4: Clean Ground Avenues, Subtle Shuto Expressway, Eastern Rainbow Bridge, 9 Flanking Silhouettes & Tokyo Tower
    renderUrbanGroundAndTraffic3D(state, colors, exitAlpha, t, motionScale);
    renderTokyoBayAndBridge3D(state, colors, exitAlpha, t, motionScale);
    renderSkyline3D(state, colors, exitAlpha, t, motionScale);
    renderTokyoTower3D(state, colors, exitAlpha, t, motionScale);

    // Layer 5: Sleek T-Pier Shinkansen Viaduct & Twin Kinetic Speed Streaks
    renderShinkansenViaduct3D(state, colors, exitAlpha, t, motionScale);

    // Layer 6: 3 Restrained Sculptural Molten-Gold Kintsugi Sky Seams
    renderKintsugiVeins3D(state, colors, exitAlpha, t, motionScale);
  }

  return {
    id: 'kintsugi',
    init,
    getDefaultCamera,
    getCinematicCamera,
    render,
  };
}

/* ============================================================================
 * Public Factory Export
 * ========================================================================== */

export function createLateScenes() {
  return [createTsuruScene(), createKintsugiScene()];
}
