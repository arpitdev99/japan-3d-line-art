/**
 * Chapters 1–3 TRUE 3D Living-Line Worlds for "SEN 線 — The Red Thread of Dawn"
 *   1. seijaku (静寂) — 3D Mount Fuji, Monumental Vermilion Ensō Sun, Ukiyo-e Wave Sea,
 *                       Windswept Pine Cliff & Solitary Kasa-Hat Traveler
 *   2. en      (縁)   — Fly-Through 3D Senbon Torii S-Curve Tunnel, 3D Swaying Bamboo Grove,
 *                       Helical Red Thread of Fate (Akai Ito) & Twilight Moon Gate
 *   3. amaoto  (雨音) — 3D Kyoto Rain Sanctuary, Five-Story Pagoda, 5 Volumetric Chōchin
 *                       Lanterns, 3D Silver Rain Curtain & Twin 3D Swimming Calligraphic Koi
 *
 * Right-handed 3D coordinate system: +X right, +Y up, -Z forward.
 * Every visual element is rendered exclusively through `state.draw`'s 3D living-line API
 * so Sumi Ink, Blueprint Wireframe, and Kintsugi Gold style modes transform the 3D world seamlessly.
 */

import { evaluateCameraTrack3D } from './lineEngine.js';

const TAU = Math.PI * 2;
const CINEMATIC_LOOP_SECONDS = 16.0;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function localLerp(a, b, t) {
  return a + (b - a) * t;
}

function localClamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function stageProgress(enter, start, end, easeFn) {
  const e = Number.isFinite(enter) ? enter : 1;
  if (e <= start) return 0;
  if (e >= end) return 1;
  const t = (e - start) / Math.max(0.0001, end - start);
  return easeFn ? easeFn(t) : t;
}

function vNorm(v) {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-6) return { x: 0, y: 1, z: 0 };
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function vCross(a, b) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function makeTiltedBasis(rotX, rotY) {
  const cx = Math.cos(rotX);
  const sx = Math.sin(rotX);
  const cy = Math.cos(rotY);
  const sy = Math.sin(rotY);

  // Rotate standard XY basis vectors (1,0,0) and (0,1,0) by rotX then rotY
  const u = vNorm({ x: cy, y: 0, z: -sy });
  const v = vNorm({ x: sy * sx, y: cx, z: cy * sx });
  return { u, v };
}

function getCamPos(draw, fallback) {
  const p = draw && draw.camera && draw.camera.pos;
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
    return p;
  }
  return fallback;
}

/* ========================================================================== *
 * CHAPTER 1 — SEIJAKU (静寂): 3D Mount Fuji, Monumental Vermilion Ensō Sun,
 *             3D Ukiyo-e Wave Sea, Windswept Pine Cliff & Solitary Traveler
 * ========================================================================== */
function createSeijakuScene() {
  const rand = mulberry32(1087);

  // Spatial anchors
  const FUJI_CENTER = { x: 4, y: -2, z: -32 };
  const FUJI_HEIGHT = 17.5;
  const FUJI_BASE_R = 28;
  const FUJI_CRATER_FRAC = 0.095;

  const SUN_CENTER = { x: 6.2, y: 18.9, z: -45 };
  const SUN_RADIUS = 8.4;

  const CLIFF_ANCHOR = { x: 6.4, y: -3.2, z: -9.5 };

  // Orbiting calligraphic dawn motes around the 3D sun
  const sunMotes = Array.from({ length: 14 }, () => ({
    angle: rand() * TAU,
    radius: SUN_RADIUS * (0.85 + rand() * 0.65),
    zOff: (rand() - 0.5) * 4.5,
    len: 0.65 + rand() * 1.15,
    speed: 0.08 + rand() * 0.12,
    phase: rand() * TAU,
  }));

  // Pre-dawn 3D constellation starfield across the midnight sky dome
  const dawnStars = Array.from({ length: 30 }, (_, i) => ({
    x: -36 + rand() * 80,
    y: 12 + rand() * 22,
    z: -56 + rand() * 30,
    size: 0.22 + rand() * 0.24,
    phase: rand() * TAU,
    speed: 0.8 + rand() * 0.8,
    tintIndex: i % 3,
  }));

  // 3D gliding dawn birds soaring between Fuji and the Ensō sun
  const birds = [
    { x: 9.2, y: 12.2, z: -26.5, scale: 1.05, speed: 0.28, phase: 0.2 },
    { x: 12.6, y: 14.0, z: -30.5, scale: 0.85, speed: 0.34, phase: 1.5 },
    { x: 6.8, y: 15.2, z: -34.0, scale: 0.72, speed: 0.24, phase: 2.9 },
    { x: 14.8, y: 11.4, z: -32.0, scale: 0.78, speed: 0.31, phase: 4.1 },
    { x: 1.2, y: 13.6, z: -28.0, scale: 0.68, speed: 0.26, phase: 5.2 },
  ];

  // Pre-seeded 3D Hokusai breaking wave crest anchors
  const waveCrests = [
    { x: -4.2, z: -13.5, scale: 1.18, dir: -1, yaw: 0.14, phase: 0.4 },
    { x: 2.4, z: -17.5, scale: 1.05, dir: -1, yaw: -0.08, phase: 2.1 },
    { x: -11.5, z: -19.5, scale: 0.96, dir: -1, yaw: 0.22, phase: 3.7 },
    { x: 11.8, z: -16.2, scale: 0.92, dir: -1, yaw: -0.18, phase: 5.0 },
  ];

  // True 3D sculpted Mount Fuji surface evaluation (works seamlessly for all 360° angles)
  function fujiPoint3D(rNorm, theta, draw) {
    const r = rNorm * FUJI_BASE_R;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Subtle volcanic radial gullies and natural asymmetry
    const nVal = draw
      ? draw.fbm(cosT * 2.1 + 3.4, sinT * 2.1 + 1.7, 2)
      : Math.sin(theta * 5) * 0.3;
    const ridgeNoise =
      (Math.sin(theta * 9 + 0.4) * 0.24 +
        Math.sin(theta * 17 - 0.8) * 0.11 +
        nVal * 0.38);

    let yLocal;
    if (rNorm <= FUJI_CRATER_FRAC) {
      // Sculpted volcanic crater bowl with Kengamine rim peak on western edge
      const c = rNorm / FUJI_CRATER_FRAC;
      const bowlDip = (1 - c * c) * 1.15;
      const rimPeak = Math.max(0, -cosT) * 0.42 * c;
      yLocal = FUJI_HEIGHT - bowlDip + rimPeak;
    } else {
      const flank = localClamp((rNorm - FUJI_CRATER_FRAC) / (1 - FUJI_CRATER_FRAC), 0, 1);
      // Iconic concave hyperbolic sweep: steep near summit, spreading gracefully to foothills
      const slope = Math.pow(1 - flank, 2.28);
      const gullyAmp = Math.sin(flank * Math.PI) * 0.95;
      const rimPeak = Math.max(0, -cosT) * 0.42 * Math.pow(1 - flank, 2.5);
      yLocal = FUJI_HEIGHT * slope + rimPeak + ridgeNoise * gullyAmp;
    }

    // Gentle organic radial skirt flare near base
    const rMod = r * (1 + ridgeNoise * 0.032 * Math.min(1, rNorm * 1.4));
    return {
      x: FUJI_CENTER.x + cosT * rMod,
      y: FUJI_CENTER.y + yLocal,
      z: FUJI_CENTER.z + sinT * rMod,
    };
  }

  // Analytical 3D Mount Fuji silhouette elevation at any radial distance `r`
  function fujiSurfaceY(r) {
    const rNorm = r / FUJI_BASE_R;
    if (rNorm >= 1.0) return FUJI_CENTER.y - 4.0;
    if (rNorm <= FUJI_CRATER_FRAC) return FUJI_CENTER.y + FUJI_HEIGHT - 0.55;
    const flank = localClamp((rNorm - FUJI_CRATER_FRAC) / (1 - FUJI_CRATER_FRAC), 0, 1);
    return FUJI_CENTER.y + FUJI_HEIGHT * Math.pow(1 - flank, 2.28);
  }

  /**
   * True 3D ray-vs-Fuji-cone occlusion test: determines whether a 3D point behind
   * Mount Fuji (like the Crimson Ensō Sun) is occluded by Mount Fuji's solid volcanic
   * cone from the current camera viewpoint. Pure line art, solid 3D spatial presence!
   */
  function isPointBehindFuji(pt, camPos) {
    const dx = pt.x - camPos.x;
    const dy = pt.y - camPos.y;
    const dz = pt.z - camPos.z;
    const segLen = Math.hypot(dx, dy, dz);
    if (segLen < 1e-4) return false;

    // Find closest approach along ray segment [0.05..0.98] to Fuji vertical axis
    const fx = FUJI_CENTER.x - camPos.x;
    const fz = FUJI_CENTER.z - camPos.z;
    const horizLenSq = dx * dx + dz * dz;
    const tClosest = horizLenSq > 1e-6 ? localClamp((fx * dx + fz * dz) / horizLenSq, 0.05, 0.98) : 0.5;

    // Sample 13 tightly bracketed points around closest approach to Mount Fuji's axis
    // for a razor-crisp occlusion seam along Fuji's summit & flanking limbs
    for (let k = -6; k <= 6; k++) {
      const s = localClamp(tClosest + k * 0.032, 0.03, 0.99);
      const rx = camPos.x + dx * s;
      const ry = camPos.y + dy * s;
      const rz = camPos.z + dz * s;
      const distR = Math.hypot(rx - FUJI_CENTER.x, rz - FUJI_CENTER.z);
      if (distR < FUJI_BASE_R * 0.98 && ry < fujiSurfaceY(distR) - 0.04) {
        return true;
      }
    }
    return false;
  }

  /**
   * Draws a 3D Ensō arc split cleanly around Mount Fuji's 3D cone silhouette:
   * visible arcs render at full calligraphic glory; occluded arcs behind the mountain
   * dissolve in sumi/kintsugi (or ghost faintly in architectural Blueprint mode).
   */
  function drawFujiOccludedArc3D(draw, center, radius, planeOrBasis, a0, a1, camPos, styleMode, opts) {
    const segs = opts.segments || 64;
    const sweep = a1 - a0;
    const progress = opts.progress !== undefined ? opts.progress : 1;
    if (progress <= 0.002) return;

    let uVec = { x: 1, y: 0, z: 0 };
    let vVec = { x: 0, y: 1, z: 0 };
    if (planeOrBasis && typeof planeOrBasis === 'object' && planeOrBasis.u && planeOrBasis.v) {
      uVec = planeOrBasis.u;
      vVec = planeOrBasis.v;
    } else if (planeOrBasis === 'xz') {
      uVec = { x: 1, y: 0, z: 0 };
      vVec = { x: 0, y: 0, z: 1 };
    }

    const activeSegs = Math.max(2, Math.round(segs * progress));
    const visRuns = [];
    const occRuns = [];
    let curVis = null;
    let curOcc = null;

    for (let i = 0; i <= activeSegs; i++) {
      const ang = a0 + sweep * (i / segs);
      const ca = Math.cos(ang) * radius;
      const sa = Math.sin(ang) * radius;
      const pt = {
        x: center.x + uVec.x * ca + vVec.x * sa,
        y: center.y + uVec.y * ca + vVec.y * sa,
        z: center.z + uVec.z * ca + vVec.z * sa,
      };
      const occluded = isPointBehindFuji(pt, camPos);
      if (occluded) {
        if (curVis && curVis.length >= 2) visRuns.push(curVis);
        curVis = null;
        if (!curOcc) curOcc = [pt];
        else curOcc.push(pt);
      } else {
        if (curOcc && curOcc.length >= 2) occRuns.push(curOcc);
        curOcc = null;
        if (!curVis) curVis = [pt];
        else curVis.push(pt);
      }
    }
    if (curVis && curVis.length >= 2) visRuns.push(curVis);
    if (curOcc && curOcc.length >= 2) occRuns.push(curOcc);

    for (let r = 0; r < visRuns.length; r++) {
      draw.strokePath3D(visRuns[r], { ...opts, progress: 1, closed: false });
    }
    // Blueprint mode shows subtle architectural X-ray behind Fuji; sumi/kintsugi keeps Fuji monumental & solid!
    if (styleMode === 'wireframe') {
      for (let r = 0; r < occRuns.length; r++) {
        draw.strokePath3D(occRuns[r], {
          ...opts,
          width: Math.max(0.8, (opts.width || 2) * 0.38),
          alpha: (opts.alpha || 0.8) * 0.22,
          glow: 2,
          progress: 1,
          closed: false,
        });
      }
    }
  }

  // 8-Keyframe Full-3D Multi-Act Director Spline for Chapter 1 (16s cycle, cleanly frames Sun + Fuji + all shore details)
  const SEIJAKU_TRACK = [
    {
      // Opening heroic emerald dawn establishing shot keeping Sun, Fuji, waves, torii & cliff pine inside safe margins
      pos: { x: -4.5, y: 4.1, z: 11.2 },
      target: { x: 2.6, y: 6.4, z: -29.0 },
      roll: -0.012,
      fov: 58,
      shot: 'Mount Fuji & Emerald Dawn',
    },
    {
      // Intimate foreground sweep past the cliff pine, stone lantern & Kasa traveler without cropping the rising sun
      pos: { x: 15.4, y: 2.2, z: 1.8 },
      target: { x: 4.8, y: 6.4, z: -28.0 },
      roll: -0.024,
      fov: 60,
      shot: 'Cliff Pine, Traveler & Lantern',
    },
    {
      // Low water-skimming angle over the Hokusai wave crests & inverted Sakasa-Fuji mirror reflection
      pos: { x: 22.0, y: 2.9, z: -3.5 },
      target: { x: 3.4, y: 6.2, z: -29.5 },
      roll: -0.024,
      fov: 60,
      shot: 'Hokusai Waves & Sakasa-Fuji',
    },
    {
      // Soaring eastern flank glide beside the Tanchō cranes and silk mountain cloud ribbons
      pos: { x: 22.5, y: 12.8, z: -10.5 },
      target: { x: 4.8, y: 12.6, z: -34.0 },
      roll: -0.02,
      fov: 60,
      shot: 'Tanchō Cranes & Cloud Ribbons',
    },
    {
      // High summit caldera pass peering across the crater & concentric rising sun halos
      pos: { x: 5.2, y: 22.6, z: -5.5 },
      target: { x: 4.8, y: 12.8, z: -34.5 },
      roll: 0.01,
      fov: 59,
      shot: 'Summit Caldera & Rising Sun',
    },
    {
      // Dramatic western high-altitude orbital swing revealing the full conical silhouette & pagoda ridge
      pos: { x: -21.5, y: 15.2, z: -7.5 },
      target: { x: 4.4, y: 8.6, z: -32.5 },
      roll: 0.032,
      fov: 59,
      shot: 'Orbiting the Western Flank',
    },
    {
      // Low western descent framing both the lakeside vermilion torii & drifting Wasen wooden boat before Fuji & Sun
      pos: { x: -19.2, y: 2.8, z: -1.6 },
      target: { x: -0.6, y: 5.2, z: -25.5 },
      roll: 0.018,
      fov: 60,
      shot: 'Lakeside Torii & Wasen Boat',
    },
    {
      // Graceful low panoramic return across the emerald dawn lake horizon
      pos: { x: -13.5, y: 3.7, z: 10.6 },
      target: { x: 3.0, y: 6.2, z: -29.0 },
      roll: 0.008,
      fov: 58,
      shot: 'Dawn Horizon Return',
    },
  ];

  function getDefaultCamera() {
    return {
      pos: { x: -4.2, y: 4.0, z: 10.8 },
      target: { x: 2.4, y: 6.2, z: -29.0 },
      roll: 0,
      fov: 58,
      shot: 'Mount Fuji at Dawn',
    };
  }

  function getCinematicCamera(t, enter, reducedMotion) {
    if (reducedMotion) return getDefaultCamera();
    const time = Number.isFinite(t) ? t : 0;
    const u = (time / CINEMATIC_LOOP_SECONDS) % 1;
    const frame = evaluateCameraTrack3D(SEIJAKU_TRACK, u, { loop: true });
    // Subtle living drone breath layered gently onto the 3D spline
    frame.pos.y += Math.sin(time * 0.7) * 0.25;
    return frame;
  }

  return {
    id: 'seijaku',
    getDefaultCamera,
    getCinematicCamera,

    init() {
      // Purely stateless deterministic 3D geometry
    },

    render(state) {
      const { time, enter, exit, palette, styleMode, draw, reducedMotion } = state;
      if (!draw || !palette) return;

      const fade = draw.clamp(1 - (exit || 0), 0, 1);
      if (fade <= 0.002) return;

      const t = reducedMotion ? 0 : time || 0;
      const camPos = getCamPos(draw, getDefaultCamera().pos);

      // Luminous Emerald-Jade & Amber Sunrise Palette (zero shadowBlur for crisp speed)
      const C = {
        ivory: '#F0FAF6',
        snowBright: '#FFFFFF',
        jadeBright: '#47F0CE',
        tealMist: '#2E8F8C',
        amberSun: '#FF8A4C',
        gold: '#FFD166',
        goldHot: '#FFF2B8',
        peachCoral: '#FFB085',
        emeraldPine: '#68F29A',
        aquaStar: '#8AF5E8',
      };

      // ------------------------------------------------------------------
      // 0.5. Pre-Dawn 3D Starfield Constellations Across Emerald Night Sky
      // ------------------------------------------------------------------
      const pStars = stageProgress(enter, 0.0, 0.38, draw.easeOutCubic);
      if (pStars > 0.005) {
        const starColors = [C.goldHot, C.aquaStar, C.ivory];
        for (let i = 0; i < dawnStars.length; i++) {
          const st = dawnStars[i];
          const pt = { x: st.x, y: st.y, z: st.z };
          if (styleMode !== 'wireframe' && isPointBehindFuji(pt, camPos)) continue;
          const twinkle = 0.32 + 0.52 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
          const s = st.size * (0.85 + 0.3 * Math.sin(t * st.speed * 1.3 + st.phase));
          const col = starColors[st.tintIndex];
          const alpha = twinkle * pStars * fade;
          draw.line3D(
            { x: pt.x - s, y: pt.y, z: pt.z },
            { x: pt.x + s, y: pt.y, z: pt.z },
            { color: col, width: 1.0, alpha, taper: true, glow: 0, fogStart: 75, fogEnd: 240 }
          );
          draw.line3D(
            { x: pt.x, y: pt.y - s, z: pt.z },
            { x: pt.x, y: pt.y + s, z: pt.z },
            { color: col, width: 1.0, alpha, taper: true, glow: 0, fogStart: 75, fogEnd: 240 }
          );
          draw.line3D(
            { x: pt.x, y: pt.y, z: pt.z - s },
            { x: pt.x, y: pt.y, z: pt.z + s },
            { color: col, width: 0.9, alpha: alpha * 0.78, taper: true, glow: 0, fogStart: 75, fogEnd: 240 }
          );
        }
      }

      // ------------------------------------------------------------------
      // 1. Distant 3D Horizon Mountain Archipelago Behind Fuji
      // ------------------------------------------------------------------
      const pBg = stageProgress(enter, 0.02, 0.42, draw.easeOutCubic);
      if (pBg > 0.002) {
        for (let band = 0; band < 2; band++) {
          const pts = [];
          const steps = 36;
          const zBase = band === 0 ? -56 : -48;
          for (let i = 0; i <= steps; i++) {
            const u = i / steps;
            const ang = localLerp(-Math.PI * 0.88, Math.PI * 0.15, u);
            const dist = band === 0 ? 58 : 49;
            const x = FUJI_CENTER.x + Math.cos(ang) * dist;
            const z = FUJI_CENTER.z + Math.sin(ang) * dist * 0.55 + (band === 0 ? -8 : -2);
            const n = draw.fbm(u * 4.4 + band * 2.7, 0.8 + band, 3);
            const y = FUJI_CENTER.y + 0.6 + (n * 0.5 + 0.5) * (band === 0 ? 5.6 : 3.4);
            pts.push({ x, y, z: Math.min(zBase + 16, z) });
          }
          draw.strokePath3D(pts, {
            color: band === 0 ? C.tealMist : C.jadeBright,
            width: band === 0 ? 1.55 : 1.3,
            alpha: (band === 0 ? 0.48 : 0.34) * fade,
            progress: pBg,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 60,
            fogEnd: 210,
          });
        }
      }

      // ------------------------------------------------------------------
      // 2. Monumental 3D Amber & Molten-Gold Ensō Sun & Jade/Gold Solar Halos
      //    (True 3D Mount Fuji cone occlusion, zero shadowBlur!)
      // ------------------------------------------------------------------
      const pSun = stageProgress(enter, 0.02, 0.48, draw.easeInOutCubic);
      if (pSun > 0.002) {
        const sunPulse = 1 + Math.sin(t * 0.72) * 0.012;
        const rMain = SUN_RADIUS * sunPulse;

        // Lightweight optical soft outer halo pass (zero shadowBlur!)
        drawFujiOccludedArc3D(draw, SUN_CENTER, rMain, 'xy', -Math.PI * 0.74, Math.PI * 1.16, camPos, styleMode, {
          color: C.amberSun,
          width: 15.0,
          alpha: 0.16 * fade,
          progress: pSun,
          taper: true,
          glow: 0,
          segments: 56,
          fogStart: 85,
          fogEnd: 260,
        });

        // Primary monumental sumi-e Ensō ring crowning Mount Fuji (lush sunrise amber-coral)
        drawFujiOccludedArc3D(draw, SUN_CENTER, rMain, 'xy', -Math.PI * 0.74, Math.PI * 1.16, camPos, styleMode, {
          color: C.amberSun,
          width: 10.2,
          alpha: 0.96 * fade,
          progress: pSun,
          taper: true,
          dryBrush: true,
          glow: 0,
          segments: 68,
          fogStart: 85,
          fogEnd: 260,
        });

        // Bold second overlapping molten-gold brush body for sunrise luminance
        drawFujiOccludedArc3D(
          draw,
          { x: SUN_CENTER.x + 0.12, y: SUN_CENTER.y - 0.10, z: SUN_CENTER.z + 0.35 },
          rMain * 0.965,
          'xy',
          -Math.PI * 0.66,
          Math.PI * 1.06,
          camPos,
          styleMode,
          {
            color: C.gold,
            width: 6.0,
            alpha: 0.88 * fade,
            progress: stageProgress(enter, 0.06, 0.50, draw.easeOutCubic),
            taper: true,
            dryBrush: true,
            glow: 0,
            segments: 60,
            fogStart: 85,
            fogEnd: 260,
          }
        );

        // Lush overlapping peach-coral outer bristle sweep echoing the Ensō motion
        drawFujiOccludedArc3D(
          draw,
          { x: SUN_CENTER.x - 0.16, y: SUN_CENTER.y + 0.18, z: SUN_CENTER.z - 0.25 },
          rMain * 1.038,
          'xy',
          -Math.PI * 0.70,
          Math.PI * 1.12,
          camPos,
          styleMode,
          {
            color: C.peachCoral,
            width: 3.6,
            alpha: 0.64 * fade,
            progress: stageProgress(enter, 0.08, 0.52, draw.easeOutCubic),
            taper: true,
            dryBrush: true,
            glow: 0,
            segments: 56,
            fogStart: 85,
            fogEnd: 260,
          }
        );

        // Inner radiant pale gold whisper arc slightly forward in Z for parallax
        drawFujiOccludedArc3D(
          draw,
          { x: SUN_CENTER.x + 0.24, y: SUN_CENTER.y - 0.14, z: SUN_CENTER.z + 0.85 },
          rMain * 0.915,
          'xy',
          -Math.PI * 0.58,
          Math.PI * 0.98,
          camPos,
          styleMode,
          {
            color: C.goldHot,
            width: 2.6,
            alpha: 0.78 * fade,
            progress: stageProgress(enter, 0.12, 0.56, draw.easeOutCubic),
            taper: true,
            dryBrush: true,
            glow: 0,
            segments: 52,
            fogStart: 85,
            fogEnd: 260,
          }
        );

        // Two angled 3D celestial halo rings so full 3D orbital sweeps reveal genuine spherical depth
        const pHalo = stageProgress(enter, 0.20, 0.66, draw.easeOutCubic);
        if (pHalo > 0.01) {
          const haloBasisA = makeTiltedBasis(0.28, 0.48 + Math.sin(t * 0.24) * 0.18);
          drawFujiOccludedArc3D(draw, SUN_CENTER, rMain * 1.12, haloBasisA, -Math.PI * 0.65, Math.PI * 0.62, camPos, styleMode, {
            color: C.gold,
            width: 1.55,
            alpha: 0.48 * fade,
            progress: pHalo,
            taper: true,
            glow: 0,
            segments: 44,
            fogStart: 75,
            fogEnd: 240,
          });

          const haloBasisB = makeTiltedBasis(-0.34, -0.40 + Math.cos(t * 0.20) * 0.16);
          drawFujiOccludedArc3D(draw, SUN_CENTER, rMain * 1.22, haloBasisB, Math.PI * 0.12, Math.PI * 1.32, camPos, styleMode, {
            color: C.jadeBright,
            width: 1.2,
            alpha: 0.42 * fade,
            progress: pHalo,
            taper: true,
            glow: 0,
            segments: 40,
            fogStart: 75,
            fogEnd: 240,
          });
        }

        // Radiating solar hairline rays in 3D space (alternating gold & amberSun)
        const rayCount = 9;
        for (let i = 0; i < rayCount; i++) {
          const ang = -Math.PI * 0.12 + (i / (rayCount - 1)) * Math.PI * 1.18;
          const r1 = rMain * 1.14;
          const r2 = rMain * (1.68 + 0.26 * Math.sin(i * 1.7 + t * 0.35));
          const zTilt = Math.sin(ang * 2) * 1.4;
          const pA = {
            x: SUN_CENTER.x + Math.cos(ang) * r1,
            y: SUN_CENTER.y + Math.sin(ang) * r1,
            z: SUN_CENTER.z + zTilt * 0.4,
          };
          const pB = {
            x: SUN_CENTER.x + Math.cos(ang) * r2,
            y: SUN_CENTER.y + Math.sin(ang) * r2,
            z: SUN_CENTER.z + zTilt,
          };
          if (styleMode !== 'wireframe' && isPointBehindFuji(pA, camPos)) continue;
          draw.line3D(pA, pB, {
            color: i % 2 === 0 ? C.gold : C.amberSun,
            width: 1.15,
            alpha: 0.32 * pBg * fade,
            progress: pSun,
            taper: true,
            glow: 0,
            fogStart: 75,
            fogEnd: 240,
          });
        }

        // Orbiting 3D calligraphic dawn dust motes
        const pMotes = stageProgress(enter, 0.34, 0.82, draw.easeOutCubic);
        if (pMotes > 0.01) {
          const moteColors = [C.goldHot, C.peachCoral, C.jadeBright];
          for (let i = 0; i < sunMotes.length; i++) {
            const m = sunMotes[i];
            const ang = m.angle + t * m.speed;
            const rr = m.radius + Math.sin(t * 0.8 + m.phase) * 0.45;
            const mx = SUN_CENTER.x + Math.cos(ang) * rr;
            const my = SUN_CENTER.y + Math.sin(ang) * rr;
            const mz = SUN_CENTER.z + m.zOff + Math.cos(ang + t * 0.2) * 1.2;
            if (my > FUJI_CENTER.y + 1.5 && (styleMode === 'wireframe' || !isPointBehindFuji({ x: mx, y: my, z: mz }, camPos))) {
              const tang = ang + Math.PI * 0.5;
              const half = m.len * 0.5;
              const twinkle = 0.38 + 0.34 * (0.5 + 0.5 * Math.sin(t * 1.5 + m.phase));
              draw.line3D(
                { x: mx - Math.cos(tang) * half, y: my - Math.sin(tang) * half, z: mz },
                { x: mx + Math.cos(tang) * half, y: my + Math.sin(tang) * half, z: mz },
                {
                  color: moteColors[i % 3],
                  width: 1.35,
                  alpha: twinkle * pMotes * fade,
                  taper: true,
                  glow: 0,
                  fogStart: 75,
                  fogEnd: 240,
                }
              );
            }
          }
        }
      }

      // ------------------------------------------------------------------
      // 3. True 3D Mount Fuji — Emerald-Jade Volcanic Ridges & Snowcap
      // ------------------------------------------------------------------
      const pFuji = stageProgress(enter, 0.10, 0.62, draw.easeOutCubic);
      if (pFuji > 0.002) {
        const camAzimuth = Math.atan2(camPos.z - FUJI_CENTER.z, camPos.x - FUJI_CENTER.x);
        const camElev = Math.atan2(
          camPos.y - (FUJI_CENTER.y + FUJI_HEIGHT * 0.5),
          Math.hypot(camPos.x - FUJI_CENTER.x, camPos.z - FUJI_CENTER.z)
        );
        const isWire = styleMode === 'wireframe';

        // 3a. Dynamic Camera-Facing Silhouette Accent Ridges (warm peach rim east + moonlit ivory west!)
        for (let side = -1; side <= 1; side += 2) {
          const limbTheta = camAzimuth + side * (Math.PI * 0.5);
          const limbPts = [];
          const steps = 22;
          for (let s = 0; s <= steps; s++) {
            const frac = s / steps;
            const rNorm = localLerp(FUJI_CRATER_FRAC, 1.0, Math.pow(frac, 1.06));
            limbPts.push(fujiPoint3D(rNorm, limbTheta, draw));
          }
          draw.strokePath3D(limbPts, {
            color: side === 1 ? C.peachCoral : C.ivory,
            width: 4.8,
            alpha: 0.96 * fade,
            progress: pFuji,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 65,
            fogEnd: 215,
            depthBias: -1.5,
          });
        }

        // Connecting summit crater silhouette saddle between left and right limbs
        const summitArcPts = [];
        for (let s = 0; s <= 14; s++) {
          const frac = s / 14;
          const th = camAzimuth - Math.PI * 0.5 + frac * Math.PI;
          summitArcPts.push(fujiPoint3D(FUJI_CRATER_FRAC, th, draw));
        }
        draw.strokePath3D(summitArcPts, {
          color: C.snowBright,
          width: 3.8,
          alpha: 0.96 * fade,
          progress: pFuji,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 65,
          fogEnd: 215,
          depthBias: -1.6,
        });

        // 3b. Full 360° Volcanic Crater Rim & Inner Caldera Rings
        const craterRimPts = [];
        const calderaPts = [];
        const calderaCorePts = [];
        const craterSegs = 28;
        for (let i = 0; i < craterSegs; i++) {
          const th = (i / craterSegs) * TAU;
          craterRimPts.push(fujiPoint3D(FUJI_CRATER_FRAC, th, draw));
          calderaPts.push(fujiPoint3D(FUJI_CRATER_FRAC * 0.56, th, draw));
          calderaCorePts.push(fujiPoint3D(FUJI_CRATER_FRAC * 0.24, th, draw));
        }
        draw.strokePath3D(craterRimPts, {
          color: C.snowBright,
          width: 2.5,
          alpha: 0.92 * fade,
          progress: pFuji,
          closed: true,
          taper: false,
          glow: 0,
          fogStart: 65,
          fogEnd: 215,
        });
        const calderaVis = localClamp(0.45 + camElev * 0.95, 0.35, 0.92);
        draw.strokePath3D(calderaPts, {
          color: C.jadeBright,
          width: 1.35,
          alpha: calderaVis * 0.72 * fade,
          progress: pFuji,
          closed: true,
          taper: false,
          glow: 0,
          fogStart: 65,
          fogEnd: 215,
        });
        if (camElev > 0.12 || isWire) {
          draw.strokePath3D(calderaCorePts, {
            color: C.gold,
            width: 1.25,
            alpha: calderaVis * 0.70 * fade,
            progress: pFuji,
            closed: true,
            taper: false,
            glow: 0,
            fogStart: 65,
            fogEnd: 215,
          });
        }

        // 3c. 22 Sweeping Curved 3D Radial Volcanic Ridges (luminous jade hero ridges + teal mist!)
        const ridgeCount = 22;
        const pRidges = stageProgress(enter, 0.16, 0.72, draw.easeOutCubic);
        if (pRidges > 0.002) {
          for (let r = 0; r < ridgeCount; r++) {
            const baseTheta = (r / ridgeCount) * TAU;
            const facing = Math.cos(baseTheta - camAzimuth); // +1 facing camera, -1 away
            // High aerial angle reveals rear flanks gently too
            const effectiveFacing = facing + Math.max(0, camElev) * 0.65;
            if (!isWire && effectiveFacing < -0.35) continue;

            const ridgePts = [];
            const segs = 16;
            const swirlDir = (r % 2 === 0 ? 1 : -1) * (0.075 + (r % 3) * 0.025);
            for (let s = 0; s <= segs; s++) {
              const frac = s / segs;
              const rNorm = localLerp(FUJI_CRATER_FRAC, 0.99, Math.pow(frac, 1.08));
              const th = baseTheta + Math.sin(frac * Math.PI * 0.85) * swirlDir;
              ridgePts.push(fujiPoint3D(rNorm, th, draw));
            }
            const isHeroRidge = r % 3 === 0;
            const frontWeight = localClamp((effectiveFacing + 0.35) / 1.15, 0, 1);
            const isHeroLit = frontWeight > 0.45 && isHeroRidge;
            const alphaBase = isWire
              ? 0.25 + frontWeight * 0.55
              : (isHeroRidge ? 0.26 + frontWeight * 0.66 : 0.18 + frontWeight * 0.46);

            draw.strokePath3D(ridgePts, {
              color: isHeroLit ? C.jadeBright : C.tealMist,
              width: (isHeroRidge ? 2.55 : 1.45) * (0.65 + frontWeight * 0.45),
              alpha: alphaBase * fade,
              progress: pRidges,
              taper: true,
              dryBrush: frontWeight > 0.45,
              glow: 0,
              fogStart: 65,
              fogEnd: 215,
            });
          }
        }

        // 3d. Front-Facing Horizontal Topographic Elevation Contour Arcs
        const pRings = stageProgress(enter, 0.22, 0.78, draw.easeOutCubic);
        if (pRings > 0.002) {
          const ringFracs = [
            0.16, 0.22, 0.29, 0.36, 0.43, 0.50, 0.58, 0.66, 0.75, 0.84, 0.93,
          ];
          const arcSpan = isWire || camElev > 0.28 ? TAU : Math.PI * 1.18;
          const arcSegs = isWire || camElev > 0.28 ? 36 : 22;
          for (let k = 0; k < ringFracs.length; k++) {
            const rNorm = ringFracs[k];
            const pts = [];
            const fullLoop = arcSpan >= TAU - 0.01;
            const startTh = fullLoop ? 0 : camAzimuth - arcSpan * 0.5;
            for (let s = 0; s <= (fullLoop ? arcSegs - 1 : arcSegs); s++) {
              const th = startTh + (s / arcSegs) * arcSpan;
              pts.push(fujiPoint3D(rNorm, th, draw));
            }
            const isMajor = k === 2 || k === 5 || k === 8;
            draw.strokePath3D(pts, {
              color: k === 2 ? C.snowBright : isMajor ? C.jadeBright : C.tealMist,
              width: isMajor ? 1.65 : 1.0,
              alpha: (isMajor ? 0.60 : 0.38) * fade,
              progress: pRings,
              closed: fullLoop,
              taper: !fullLoop,
              dryBrush: isMajor,
              glow: 0,
              fogStart: 65,
              fogEnd: 215,
            });
          }
        }

        // 3e. Organic Calligraphic Yukigesho Snowcap Drapery & Lava-Chute Snow Streaks
        const pSnow = stageProgress(enter, 0.26, 0.80, draw.easeOutCubic);
        if (pSnow > 0.002) {
          const snowSegs = 40;
          const frontSnowPts = [];
          const snowSpan = isWire || camElev > 0.25 ? TAU : Math.PI * 1.14;
          const fullSnow = snowSpan >= TAU - 0.01;
          const snowStart = fullSnow ? 0 : camAzimuth - snowSpan * 0.5;
          const count = fullSnow ? snowSegs : 26;
          for (let i = 0; i <= (fullSnow ? count - 1 : count); i++) {
            const th = snowStart + (i / count) * snowSpan;
            const chute =
              0.275 +
              0.058 * Math.sin(th * 7 + 0.5) +
              0.032 * Math.cos(th * 13 - 0.9) +
              0.018 * Math.sin(th * 3 + 1.2);
            frontSnowPts.push(fujiPoint3D(localClamp(chute, 0.18, 0.39), th, draw));
          }
          draw.strokePath3D(frontSnowPts, {
            color: C.snowBright,
            width: 2.5,
            alpha: 0.96 * fade,
            progress: pSnow,
            closed: fullSnow,
            taper: !fullSnow,
            dryBrush: true,
            glow: 0,
            fogStart: 65,
            fogEnd: 215,
            depthBias: -0.9,
          });

          for (let g = 0; g < 18; g++) {
            const th = (g / 18) * TAU + 0.1;
            const facing = Math.cos(th - camAzimuth) + Math.max(0, camElev) * 0.55;
            if (!isWire && facing < -0.25) continue;
            const fw = localClamp((facing + 0.25) / 1.1, 0, 1);
            const chuteLen = 0.26 + 0.11 * (0.5 + 0.5 * Math.sin(th * 7 + 0.5));
            const drift = (g % 2 === 0 ? 1 : -1) * 0.04;
            const gullyPts = [
              fujiPoint3D(FUJI_CRATER_FRAC + 0.006, th, draw),
              fujiPoint3D(localLerp(FUJI_CRATER_FRAC, chuteLen, 0.45), th + drift * 0.5, draw),
              fujiPoint3D(chuteLen, th + drift, draw),
            ];
            draw.strokePath3D(gullyPts, {
              color: C.snowBright,
              width: (g % 2 === 0 ? 1.75 : 1.15) * (0.65 + fw * 0.45),
              alpha: (0.34 + fw * 0.62) * fade,
              progress: pSnow,
              taper: true,
              dryBrush: g % 2 === 0,
              glow: 0,
              fogStart: 65,
              fogEnd: 215,
            });
          }
        }

        // 3f. Wrapping 3D Iridescent Cloud-Ribbon Belts Encircling Mount Fuji
        const pWrapClouds = stageProgress(enter, 0.34, 0.86, draw.easeOutCubic);
        if (pWrapClouds > 0.005) {
          const cloudBelts = [
            { rBase: FUJI_BASE_R * 0.54, yBase: FUJI_CENTER.y + 7.2, speed: 0.045, amp: 0.55 },
            { rBase: FUJI_BASE_R * 0.74, yBase: FUJI_CENTER.y + 3.5, speed: -0.032, amp: 0.68 },
          ];
          const upperBeltColors = [C.gold, C.peachCoral, C.jadeBright];
          const lowerBeltColors = [C.tealMist, C.jadeBright, C.gold];
          for (let bIdx = 0; bIdx < cloudBelts.length; bIdx++) {
            const belt = cloudBelts[bIdx];
            for (let st = 0; st < 3; st++) {
              const rBelt = belt.rBase + (st - 1) * 0.95;
              const yOff = (st - 1) * 0.28;
              const segs = 48;
              const thStart = camAzimuth + Math.PI;
              let curVis = null;
              let curOcc = null;
              const visRuns = [];
              const occRuns = [];

              for (let s = 0; s <= segs; s++) {
                const frac = s / segs;
                const th = thStart + frac * TAU;
                const driftTh = th + t * belt.speed;
                const wMod =
                  draw.noise(Math.cos(driftTh) * 1.9 + bIdx * 3.1, Math.sin(driftTh) * 1.9 + st * 1.4) *
                    belt.amp +
                  Math.sin(th * 3 + t * 0.4 + st) * 0.32;
                const pt = {
                  x: FUJI_CENTER.x + Math.cos(th) * rBelt,
                  y: belt.yBase + yOff + wMod,
                  z: FUJI_CENTER.z + Math.sin(th) * rBelt,
                };
                if (isPointBehindFuji(pt, camPos)) {
                  if (curVis && curVis.length >= 2) visRuns.push(curVis);
                  curVis = null;
                  if (!curOcc) curOcc = [pt];
                  else curOcc.push(pt);
                } else {
                  if (curOcc && curOcc.length >= 2) occRuns.push(curOcc);
                  curOcc = null;
                  if (!curVis) curVis = [pt];
                  else curVis.push(pt);
                }
              }
              if (curVis && curVis.length >= 2) visRuns.push(curVis);
              if (curOcc && curOcc.length >= 2) occRuns.push(curOcc);

              const isLead = st === 1;
              const strandColor = bIdx === 0 ? upperBeltColors[st] : lowerBeltColors[st];
              const strandAlpha =
                bIdx === 0 ? (isLead ? 0.78 : 0.54) : (isLead ? 0.72 : 0.48);

              for (let r = 0; r < visRuns.length; r++) {
                draw.strokePath3D(visRuns[r], {
                  color: strandColor,
                  width: isLead ? 1.95 : 1.2,
                  alpha: strandAlpha * pWrapClouds * fade,
                  progress: pWrapClouds,
                  taper: true,
                  dryBrush: isLead,
                  glow: 0,
                  fogStart: 58,
                  fogEnd: 200,
                  depthBias: -0.4,
                });
              }
              if (isWire) {
                for (let r = 0; r < occRuns.length; r++) {
                  draw.strokePath3D(occRuns[r], {
                    color: C.jadeBright,
                    width: 0.9,
                    alpha: 0.16 * pWrapClouds * fade,
                    progress: pWrapClouds,
                    taper: true,
                    glow: 0,
                    fogStart: 58,
                    fogEnd: 200,
                  });
                }
              }
            }
          }
        }
      }

      // ------------------------------------------------------------------
      // 4. Upgraded 3D Calligraphic Tanchō Red-Crowned Dawn Cranes
      // ------------------------------------------------------------------
      const pBirds = stageProgress(enter, 0.52, 0.94, draw.easeOutCubic);
      if (pBirds > 0.01) {
        for (let b = 0; b < birds.length; b++) {
          const bird = birds[b];
          const u = t * bird.speed + bird.phase;
          const glide = Math.sin(u);
          const bx = bird.x - glide * 2.6;
          const by = bird.y + Math.sin(t * 0.65 + bird.phase) * 0.48;
          const bz = bird.z + Math.cos(u * 0.82) * 1.5;

          const vx = -Math.cos(u) * bird.speed * 2.6;
          const vz = -Math.sin(u * 0.82) * bird.speed * 0.82 * 1.5;
          const vLen = Math.hypot(vx, vz) || 1;
          const fx = vx / vLen;
          const fz = vz / vLen;
          const rx = -fz;
          const rz = fx;

          const s = bird.scale;
          const flap = Math.sin(t * 3.1 + bird.phase) * 0.42 * s;
          const span = 1.25 * s;

          // Sweeping 3D primary wing silhouette arch
          draw.strokePath3D(
            [
              { x: bx - rx * span - fx * 0.34 * s, y: by + 0.14 * s + flap, z: bz - rz * span - fz * 0.34 * s },
              { x: bx - rx * span * 0.44 + fx * 0.10 * s, y: by + 0.36 * s + flap * 0.38, z: bz - rz * span * 0.44 + fz * 0.10 * s },
              { x: bx, y: by - 0.06 * s, z: bz },
              { x: bx + rx * span * 0.44 + fx * 0.10 * s, y: by + 0.36 * s + flap * 0.38, z: bz + rz * span * 0.44 + fz * 0.10 * s },
              { x: bx + rx * span - fx * 0.34 * s, y: by + 0.16 * s + flap, z: bz + rz * span - fz * 0.34 * s },
            ],
            {
              color: C.snowBright,
              width: 1.95 * s,
              alpha: 0.94 * pBirds * fade,
              taper: true,
              glow: 0,
              fogStart: 65,
              fogEnd: 205,
            }
          );

          // Delicate trailing secondary wing feather echo
          draw.strokePath3D(
            [
              { x: bx - rx * span * 0.72 - fx * 0.42 * s, y: by + 0.06 * s + flap * 0.72, z: bz - rz * span * 0.72 - fz * 0.42 * s },
              { x: bx - fx * 0.16 * s, y: by - 0.08 * s, z: bz - fz * 0.16 * s },
              { x: bx + rx * span * 0.72 - fx * 0.42 * s, y: by + 0.06 * s + flap * 0.72, z: bz + rz * span * 0.72 - fz * 0.42 * s },
            ],
            {
              color: C.aquaStar,
              width: 1.15 * s,
              alpha: 0.62 * pBirds * fade,
              taper: true,
              glow: 0,
              fogStart: 65,
              fogEnd: 205,
            }
          );

          // Slender extended crane neck + head + trailing legs
          const headPt = { x: bx + fx * 0.68 * s, y: by + 0.10 * s, z: bz + fz * 0.68 * s };
          const beakPt = { x: bx + fx * 0.94 * s, y: by + 0.06 * s, z: bz + fz * 0.94 * s };
          draw.strokePath3D(
            [
              { x: bx - fx * 0.88 * s, y: by - 0.16 * s, z: bz - fz * 0.88 * s },
              { x: bx, y: by - 0.05 * s, z: bz },
              headPt,
              beakPt,
            ],
            {
              color: C.snowBright,
              width: 1.4 * s,
              alpha: 0.90 * pBirds * fade,
              taper: true,
              glow: 0,
              fogStart: 65,
              fogEnd: 205,
            }
          );

          // Sunrise amber Tanchō jewel accent on cranes
          if (b < 3) {
            draw.line3D(
              { x: headPt.x - fx * 0.08 * s, y: headPt.y + 0.08 * s, z: headPt.z - fz * 0.08 * s },
              { x: headPt.x + fx * 0.08 * s, y: headPt.y + 0.08 * s, z: headPt.z + fz * 0.08 * s },
              {
                color: C.amberSun,
                width: 2.3 * s,
                alpha: 0.96 * pBirds * fade,
                taper: true,
                glow: 0,
                fogStart: 65,
                fogEnd: 205,
              }
            );
          }
        }
      }

      // ------------------------------------------------------------------
      // 5. 3D Living Dual-Strand Horizon Thread (Sen 線: Amber + Gold, glow: 0)
      // ------------------------------------------------------------------
      const pThread = stageProgress(enter, 0.0, 0.46, draw.easeInOutCubic);
      if (pThread > 0.002) {
        const threadPts = [];
        const echoPts = [];
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = localLerp(-24, 34, u);
          const z =
            localLerp(-4.5, -24.5, Math.min(1, u * 1.45)) +
            Math.sin(u * Math.PI * 2.2) * 3.8 -
            Math.max(0, u - 0.65) * 18;
          const y =
            -1.35 +
            Math.sin(u * Math.PI * 4.5 + t * 0.85) * 0.32 +
            draw.noise(u * 4.2, t * 0.28) * 0.25 +
            Math.max(0, u - 0.72) * 0.8;
          threadPts.push({ x, y, z });
          echoPts.push({
            x,
            y: y - 0.22 + Math.cos(u * 8 - t * 0.6) * 0.14,
            z: z + 0.45,
          });
        }
        draw.strokePath3D(threadPts, {
          color: C.amberSun,
          width: 5.8,
          alpha: 0.18 * fade,
          progress: pThread,
          taper: true,
          glow: 0,
          fogStart: 50,
          fogEnd: 175,
        });
        draw.strokePath3D(threadPts, {
          color: C.amberSun,
          width: 2.7,
          alpha: 0.96 * fade,
          progress: pThread,
          taper: true,
          glow: 0,
          fogStart: 50,
          fogEnd: 175,
        });
        draw.strokePath3D(echoPts, {
          color: C.gold,
          width: 1.35,
          alpha: 0.66 * fade,
          progress: stageProgress(enter, 0.12, 0.56, draw.easeOutCubic),
          taper: true,
          glow: 0,
          fogStart: 50,
          fogEnd: 175,
        });
      }

      // ------------------------------------------------------------------
      // 6. 3D Volumetric Emerald-Jade Ukiyo-e Wave-Ribbon Banks
      //    + 4 Sculpted 3D Breaking Wave Crests & Multi-Color Sakasa-Fuji
      // ------------------------------------------------------------------
      const pWaves = stageProgress(enter, 0.26, 0.84, draw.easeOutCubic);
      if (pWaves > 0.002) {
        const banks = [
          { zBase: -22.5, yBase: -2.15, amp: 0.85, freq: 0.19, speed: 0.42, strands: 4, phase: 0.3 },
          { zBase: -16.8, yBase: -2.25, amp: 1.08, freq: 0.21, speed: -0.38, strands: 4, phase: 1.7 },
          { zBase: -11.2, yBase: -2.35, amp: 1.24, freq: 0.22, speed: 0.48, strands: 5, phase: 3.1 },
          { zBase: -5.4, yBase: -2.48, amp: 1.38, freq: 0.23, speed: -0.44, strands: 5, phase: 4.4 },
          { zBase: 1.2, yBase: -2.62, amp: 1.48, freq: 0.24, speed: 0.52, strands: 4, phase: 5.5 },
        ];

        for (let b = 0; b < banks.length; b++) {
          const bank = banks[b];
          const frac = b / (banks.length - 1);
          const bankProg = stageProgress(enter, 0.22 + frac * 0.20, 0.64 + frac * 0.20, draw.easeOutCubic);
          if (bankProg <= 0.002) continue;

          for (let st = 0; st < bank.strands; st++) {
            const pts = [];
            const steps = 34;
            const isCrestLine = st === 0;
            const isMidAccent = st === 2;
            const zStrand = bank.zBase + st * 0.78;
            const yOffset = -st * 0.26;
            const strandAmp = bank.amp * (1 - st * 0.08);
            for (let s = 0; s <= steps; s++) {
              const u = s / steps;
              const x = localLerp(-30, 36, u);
              const z = zStrand + Math.sin(u * Math.PI * 2.2 + bank.phase) * 0.95;
              const primarySwell = Math.sin(x * bank.freq + t * bank.speed + bank.phase + st * 0.14);
              const shaped = primarySwell + 0.22 * Math.sin(primarySwell * Math.PI);
              const fbmMod = draw.fbm(x * 0.08 + b * 0.7, z * 0.08 + t * 0.15, 2) * 0.45;
              const y = bank.yBase + yOffset + (shaped * 0.72 + fbmMod) * strandAmp;
              pts.push({ x, y, z });
            }

            const waveCol = isCrestLine
              ? C.jadeBright
              : isMidAccent
                ? (b <= 1 ? C.peachCoral : C.ivory)
                : C.tealMist;
            const waveAlpha = isCrestLine
              ? 0.84
              : isMidAccent
                ? 0.46
                : 0.52 - st * 0.05;

            draw.strokePath3D(pts, {
              color: waveCol,
              width: (isCrestLine ? 2.35 : 1.35) * (0.88 + frac * 0.28),
              alpha: waveAlpha * fade,
              progress: bankProg,
              taper: true,
              dryBrush: isCrestLine,
              glow: 0,
              fogStart: 38,
              fogEnd: 150,
            });
          }
        }

        // 4 Sculpted 3D Hokusai Curled Breaking Wave Crests with thickness ribs & luminous foam claws
        const pCrests = stageProgress(enter, 0.46, 0.90, draw.easeOutCubic);
        if (pCrests > 0.005) {
          for (let c = 0; c < waveCrests.length; c++) {
            const wc = waveCrests[c];
            const s = wc.scale;
            const d = wc.dir;
            const bob = Math.sin(t * 1.05 + wc.phase) * 0.28;
            const cy = Math.cos(wc.yaw);
            const sy = Math.sin(wc.yaw);

            const wPt = (lx, ly, lz) => ({
              x: wc.x + lx * cy - lz * sy,
              y: -2.2 + bob + ly,
              z: wc.z + lx * sy + lz * cy,
            });

            for (let layer = 0; layer < 2; layer++) {
              const zOff = layer === 0 ? 0 : -0.75 * s;
              const arch = [
                wPt(-d * 3.6 * s, -0.35 * s, zOff),
                wPt(-d * 1.9 * s, 0.22 * s, zOff),
                wPt(-d * 0.3 * s, 1.18 * s, zOff),
                wPt(d * 0.95 * s, 1.95 * s, zOff),
                wPt(d * 1.72 * s, 1.68 * s, zOff),
                wPt(d * 1.48 * s, 1.02 * s, zOff),
              ];
              draw.strokePath3D(arch, {
                color: layer === 0 ? C.snowBright : C.jadeBright,
                width: (layer === 0 ? 2.6 : 1.55) * s,
                alpha: (layer === 0 ? 0.90 : 0.64) * fade,
                progress: pCrests,
                taper: true,
                dryBrush: layer === 0,
                glow: 0,
                fogStart: 36,
                fogEnd: 145,
              });
            }

            const belly = [
              wPt(-d * 2.5 * s, -0.3 * s, 0.15 * s),
              wPt(-d * 0.9 * s, 0.35 * s, 0.1 * s),
              wPt(d * 0.35 * s, 1.18 * s, 0.05 * s),
              wPt(d * 0.98 * s, 1.32 * s, 0),
            ];
            draw.strokePath3D(belly, {
              color: C.tealMist,
              width: 1.5 * s,
              alpha: 0.60 * fade,
              progress: pCrests,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 145,
            });

            const claws = [
              { ox: 1.6, oy: 1.75, oz: 0.0, tx: 2.55, ty: 2.25, tz: 0.25 },
              { ox: 1.82, oy: 1.45, oz: -0.22, tx: 2.75, ty: 1.62, tz: -0.45 },
              { ox: 1.32, oy: 2.02, oz: -0.45, tx: 2.08, ty: 2.65, tz: -0.68 },
            ];
            for (let f = 0; f < claws.length; f++) {
              const cl = claws[f];
              const spray = Math.sin(t * 1.8 + f * 1.3 + c) * 0.14;
              draw.line3D(
                wPt(d * cl.ox * s, cl.oy * s, cl.oz * s),
                wPt(d * cl.tx * s, (cl.ty + spray) * s, cl.tz * s),
                {
                  color: f === 0 ? C.snowBright : C.aquaStar,
                  width: 1.35 * s,
                  alpha: 0.76 * pCrests * fade,
                  taper: true,
                  glow: 0,
                  fogStart: 36,
                  fogEnd: 145,
                }
              );
            }
          }
        }

        // 6b. Inverted Multi-Color Sakasa-Fuji Water Reflection Shimmer & Amber-Gold Sun Ripples
        const pSakasa = stageProgress(enter, 0.42, 0.90, draw.easeOutCubic);
        if (pSakasa > 0.005) {
          const reflRows = 9;
          const mirrorY = -2.42;
          for (let row = 0; row < reflRows; row++) {
            const u = row / (reflRows - 1);
            const zRow = localLerp(-8.5, -18.5, u);
            const halfW = 1.45 + Math.pow(u, 1.35) * 10.2;
            const osc = Math.sin(t * 1.4 + row * 0.9) * 0.38;
            const segShift = (row % 2 === 0 ? 1 : -1) * 0.45;
            const xL = FUJI_CENTER.x - halfW + osc;
            const xR = FUJI_CENTER.x + halfW + osc;
            const rowColor = row < 3 ? C.snowBright : (row % 2 === 0 ? C.jadeBright : C.tealMist);
            const rowAlpha = (row < 3 ? 0.48 : (0.40 - u * 0.12)) * pSakasa * fade;

            draw.line3D(
              { x: xL, y: mirrorY, z: zRow },
              { x: localLerp(xL, FUJI_CENTER.x, 0.56) + segShift, y: mirrorY, z: zRow },
              {
                color: rowColor,
                width: row < 3 ? 1.6 : 1.2,
                alpha: rowAlpha,
                taper: true,
                dryBrush: true,
                glow: 0,
                fogStart: 36,
                fogEnd: 135,
              }
            );
            draw.line3D(
              { x: localLerp(xR, FUJI_CENTER.x, 0.54) - segShift, y: mirrorY, z: zRow },
              { x: xR, y: mirrorY, z: zRow },
              {
                color: rowColor,
                width: row < 3 ? 1.6 : 1.2,
                alpha: rowAlpha,
                taper: true,
                dryBrush: true,
                glow: 0,
                fogStart: 36,
                fogEnd: 135,
              }
            );
          }

          for (let sr = 0; sr < 4; sr++) {
            const zS = -12.2 + sr * 1.05;
            const shimmerX = SUN_CENTER.x + Math.sin(t * 1.65 + sr * 1.4) * 0.45;
            const spanS = 2.8 - sr * 0.42;
            draw.line3D(
              { x: shimmerX - spanS, y: mirrorY + 0.02, z: zS },
              { x: shimmerX + spanS, y: mirrorY + 0.02, z: zS },
              {
                color: sr % 2 === 0 ? C.amberSun : C.gold,
                width: 2.15 - sr * 0.3,
                alpha: (0.46 - sr * 0.06) * pSakasa * fade,
                taper: true,
                glow: 0,
                fogStart: 36,
                fogEnd: 135,
              }
            );
          }
        }
      }

      // ------------------------------------------------------------------
      // 7. 3D Foreground Rocky Promontory, Windswept Pine (Matsu)
      //    & Solitary 3D Kasa-Hat Traveler with Fluttering Vermilion Scarf
      // ------------------------------------------------------------------
      const pFg = stageProgress(enter, 0.48, 0.96, draw.easeOutCubic);
      if (pFg > 0.002) {
        const cx = CLIFF_ANCHOR.x;
        const cy = CLIFF_ANCHOR.y;
        const cz = CLIFF_ANCHOR.z;

        // 7a. Organic Sumi-e Sculpted Rocky Cliff Promontory (stepped natural crag ledges, zero cage polygons!)
        const plateauRim = [
          { x: cx - 2.6, y: cy + 1.36, z: cz + 0.5 },
          { x: cx - 1.5, y: cy + 1.44, z: cz - 1.5 },
          { x: cx + 1.4, y: cy + 1.54, z: cz - 2.1 },
          { x: cx + 4.8, y: cy + 1.72, z: cz - 1.0 },
          { x: cx + 5.6, y: cy + 1.54, z: cz + 1.7 },
          { x: cx + 2.5, y: cy + 1.38, z: cz + 2.6 },
          { x: cx - 0.9, y: cy + 1.28, z: cz + 2.0 },
        ];
        // Rugged overhanging cliff brow drawn in two broken organic calligraphic contours
        draw.strokePath3D(plateauRim.slice(0, 5), {
          color: C.ivory,
          width: 2.3,
          alpha: 0.92 * fade,
          progress: pFg,
          closed: false,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 36,
          fogEnd: 135,
        });
        draw.strokePath3D([plateauRim[4], plateauRim[5], plateauRim[6], plateauRim[0]], {
          color: C.ivory,
          width: 1.45,
          alpha: 0.64 * fade,
          progress: pFg,
          closed: false,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 36,
          fogEnd: 135,
        });

        // Layered organic rock-strata terraces descending into the mist
        const terraceLedges = [
          [
            { x: cx - 2.1, y: cy + 0.92, z: cz + 1.1 },
            { x: cx - 0.4, y: cy + 0.78, z: cz + 2.15 },
            { x: cx + 2.3, y: cy + 0.85, z: cz + 2.55 },
            { x: cx + 5.1, y: cy + 0.98, z: cz + 1.55 },
          ],
          [
            { x: cx - 3.1, y: cy + 0.15, z: cz + 0.7 },
            { x: cx - 0.8, y: cy - 0.05, z: cz + 2.4 },
            { x: cx + 2.6, y: cy + 0.08, z: cz + 2.95 },
            { x: cx + 5.8, y: cy + 0.18, z: cz + 1.8 },
          ],
          [
            { x: cx - 1.6, y: cy + 0.85, z: cz - 1.75 },
            { x: cx + 1.7, y: cy + 0.92, z: cz - 2.35 },
            { x: cx + 5.0, y: cy + 1.05, z: cz - 1.25 },
          ],
        ];
        for (let tl = 0; tl < terraceLedges.length; tl++) {
          draw.strokePath3D(terraceLedges[tl], {
            color: tl % 2 === 0 ? C.jadeBright : C.tealMist,
            width: tl === 0 ? 2.1 : 1.55,
            alpha: (tl === 0 ? 0.76 : 0.52) * fade,
            progress: pFg,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          });
        }

        // Expressive vertical sumi-e crag fissures & shadowed cliff-face brushstrokes
        for (let r = 0; r < plateauRim.length; r++) {
          const top = plateauRim[r];
          const outDirX = top.x - (cx + 1.4);
          const outDirZ = top.z - cz;
          const mid = {
            x: top.x + outDirX * 0.16 + (r % 2 === 0 ? -0.22 : 0.18),
            y: top.y - 1.15,
            z: top.z + outDirZ * 0.16,
          };
          const bot = {
            x: top.x + outDirX * 0.34,
            y: cy - 1.15,
            z: top.z + outDirZ * 0.34,
          };
          draw.strokePath3D([top, mid, bot], {
            color: r % 2 === 0 ? C.tealMist : C.jadeBright,
            width: r === 0 || r === 6 || r === 5 ? 2.4 : 1.45,
            alpha: (r === 0 || r === 6 || r === 5 ? 0.78 : 0.48) * fade,
            progress: pFg,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          });
        }

        // 7b. Masterpiece 3D Windswept Japanese Black Pine (Matsu) with Golden Bark Grain
        //     & Dense Luminous Emerald Pine Needle Cloud Pads
        const windX = Math.sin(t * 1.18) * 0.26;
        const windZ = Math.cos(t * 0.92) * 0.18;
        const pPine = stageProgress(enter, 0.54, 0.94, draw.easeOutCubic);

        const trunkRoot = { x: cx + 3.4, y: cy + 1.52, z: cz - 0.45 };
        const trunkKnee = { x: cx + 2.95, y: cy + 2.95, z: cz - 0.12 };
        const trunkMid = { x: cx + 2.15 + windX * 0.35, y: cy + 4.35, z: cz + 0.16 + windZ * 0.35 };
        const trunkCrown = { x: cx + 0.55 + windX * 0.78, y: cy + 5.38, z: cz + 0.48 + windZ * 0.72 };
        const mainBoughTip = { x: cx - 2.35 + windX * 1.30, y: cy + 5.02, z: cz + 0.95 + windZ * 1.15 };

        const mainTrunkPts = [trunkRoot, trunkKnee, trunkMid, trunkCrown, mainBoughTip];
        draw.strokePath3D(mainTrunkPts, {
          color: C.ivory,
          width: 4.5,
          alpha: 0.96 * fade,
          progress: pPine,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 36,
          fogEnd: 135,
        });
        const barkGrainPts = mainTrunkPts.map((pt, idx) => ({
          x: pt.x + (0.28 - idx * 0.05),
          y: pt.y - (0.14 - idx * 0.025),
          z: pt.z + (0.22 - idx * 0.04),
        }));
        draw.strokePath3D(barkGrainPts, {
          color: C.gold,
          width: 1.95,
          alpha: 0.64 * fade,
          progress: pPine,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 36,
          fogEnd: 135,
        });
        draw.strokePath3D(
          [
            { x: trunkRoot.x - 0.12, y: trunkRoot.y + 0.45, z: trunkRoot.z },
            { x: trunkRoot.x - 0.95, y: trunkRoot.y + 0.08, z: trunkRoot.z + 0.75 },
            { x: trunkRoot.x - 1.55, y: trunkRoot.y - 0.32, z: trunkRoot.z + 1.25 },
          ],
          { color: C.ivory, width: 2.3, alpha: 0.88 * fade, progress: pPine, taper: true, dryBrush: true, glow: 0, fogStart: 36, fogEnd: 135 }
        );
        draw.strokePath3D(
          [
            { x: trunkRoot.x + 0.15, y: trunkRoot.y + 0.35, z: trunkRoot.z - 0.1 },
            { x: trunkRoot.x + 1.1, y: trunkRoot.y + 0.12, z: trunkRoot.z - 0.65 },
          ],
          { color: C.ivory, width: 1.9, alpha: 0.82 * fade, progress: pPine, taper: true, glow: 0, fogStart: 36, fogEnd: 135 }
        );

        const upperTip = { x: cx - 0.35 + windX * 1.05, y: cy + 6.75, z: cz - 1.05 + windZ * 0.92 };
        draw.strokePath3D(
          [
            trunkMid,
            { x: cx + 1.15 + windX * 0.6, y: cy + 5.95, z: cz - 0.52 + windZ * 0.5 },
            upperTip,
          ],
          {
            color: C.ivory,
            width: 2.9,
            alpha: 0.92 * fade,
            progress: pPine,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          }
        );

        const lowerTip = { x: cx - 0.15 + windX * 0.85, y: cy + 3.85, z: cz + 1.72 + windZ * 0.78 };
        draw.strokePath3D(
          [
            trunkKnee,
            { x: cx + 1.42 + windX * 0.45, y: cy + 3.55, z: cz + 0.92 + windZ * 0.4 },
            lowerTip,
          ],
          {
            color: C.ivory,
            width: 2.35,
            alpha: 0.86 * fade,
            progress: pPine,
            taper: true,
            dryBrush: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          }
        );

        const backTip = { x: cx + 4.05 + windX * 0.75, y: cy + 5.72, z: cz - 1.78 + windZ * 0.7 };
        draw.strokePath3D([trunkMid, backTip], {
          color: C.ivory,
          width: 2.2,
          alpha: 0.84 * fade,
          progress: pPine,
          taper: true,
          glow: 0,
          fogStart: 36,
          fogEnd: 135,
        });

        const pNeedles = stageProgress(enter, 0.64, 1.0, draw.easeOutCubic);
        if (pNeedles > 0.01) {
          const needlePads = [
            { pos: mainBoughTip, r: 1.38, count: 14 },
            { pos: trunkCrown, r: 1.52, count: 16 },
            { pos: upperTip, r: 1.44, count: 15 },
            { pos: lowerTip, r: 1.16, count: 12 },
            { pos: backTip, r: 1.24, count: 12 },
            {
              pos: {
                x: localLerp(trunkCrown.x, mainBoughTip.x, 0.48),
                y: trunkCrown.y + 0.24,
                z: localLerp(trunkCrown.z, mainBoughTip.z, 0.48) - 0.45,
              },
              r: 1.18,
              count: 12,
            },
            {
              pos: {
                x: localLerp(trunkMid.x, upperTip.x, 0.52) + 0.55,
                y: upperTip.y - 0.35,
                z: localLerp(trunkMid.z, upperTip.z, 0.52) + 0.45,
              },
              r: 1.12,
              count: 11,
            },
          ];

          for (let c = 0; c < needlePads.length; c++) {
            const cl = needlePads[c];
            const tilt = Math.sin(t * 1.45 + c * 1.1) * 0.08;
            draw.arc3D(
              { x: cl.pos.x, y: cl.pos.y + 0.14, z: cl.pos.z },
              cl.r * 0.72,
              'xz',
              0,
              TAU,
              {
                color: C.jadeBright,
                width: 1.15,
                alpha: 0.52 * pNeedles * fade,
                closed: true,
                taper: false,
                glow: 0,
                segments: 16,
                fogStart: 36,
                fogEnd: 135,
              }
            );
            for (let n = 0; n < cl.count; n++) {
              const az = (n / cl.count) * TAU + c * 0.45;
              const elev = 0.22 + 0.48 * Math.pow(Math.sin((n / cl.count) * Math.PI), 0.75) + tilt;
              const len = cl.r * (0.76 + 0.28 * Math.cos(n * 1.9 + c));
              const tip = {
                x: cl.pos.x + Math.cos(az) * Math.cos(elev) * len,
                y: cl.pos.y + Math.sin(elev) * len * 0.68,
                z: cl.pos.z + Math.sin(az) * Math.cos(elev) * len,
              };
              const isTipHighlight = n % 3 === 0;
              draw.line3D(cl.pos, tip, {
                color: isTipHighlight ? C.ivory : C.emeraldPine,
                width: isTipHighlight ? 1.55 : 1.25,
                alpha: (isTipHighlight ? 0.90 : 0.78) * pNeedles * fade,
                taper: true,
                glow: 0,
                fogStart: 36,
                fogEnd: 135,
              });
            }
          }
        }

        // 7c. Solitary 3D Kasa-Hat Traveler gazing out toward Mount Fuji
        const pTrav = stageProgress(enter, 0.58, 0.98, draw.easeOutCubic);
        if (pTrav > 0.01) {
          const tx = cx - 0.45;
          const footY = cy + 1.38;
          const tz = cz + 0.15;
          const cloakSwayX = Math.sin(t * 1.85) * 0.18;
          const cloakSwayZ = Math.cos(t * 1.5) * 0.10;

          const hatBrimCenter = { x: tx, y: footY + 1.88, z: tz };
          const hatPeak = { x: tx + 0.03, y: footY + 2.34, z: tz - 0.04 };
          const hatR = 0.78;
          draw.arc3D(hatBrimCenter, hatR, 'xz', 0, TAU, {
            color: C.ivory,
            width: 2.3,
            alpha: 0.94 * fade,
            progress: pTrav,
            closed: true,
            taper: false,
            glow: 0,
            segments: 24,
            fogStart: 36,
            fogEnd: 135,
          });
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * TAU;
            const rimPt = {
              x: hatBrimCenter.x + Math.cos(a) * hatR,
              y: hatBrimCenter.y,
              z: hatBrimCenter.z + Math.sin(a) * hatR,
            };
            const midPt = {
              x: localLerp(hatPeak.x, rimPt.x, 0.52),
              y: localLerp(hatPeak.y, rimPt.y, 0.44),
              z: localLerp(hatPeak.z, rimPt.z, 0.52),
            };
            draw.strokePath3D([hatPeak, midPt, rimPt], {
              color: k % 2 === 0 ? C.ivory : C.aquaStar,
              width: k % 2 === 0 ? 1.85 : 1.15,
              alpha: (k % 2 === 0 ? 0.90 : 0.66) * fade,
              progress: pTrav,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            });
          }

          const neckY = footY + 1.76;
          const hemCenter = { x: tx + cloakSwayX * 0.55, y: footY + 0.06, z: tz + cloakSwayZ * 0.45 };

          draw.strokePath3D(
            [
              { x: hemCenter.x - 0.48 + cloakSwayX * 0.35, y: footY + 0.08, z: hemCenter.z + 0.12 },
              { x: hemCenter.x - 0.16, y: footY + 0.02, z: hemCenter.z + 0.34 },
              { x: hemCenter.x + 0.24, y: footY + 0.05, z: hemCenter.z + 0.28 },
              { x: hemCenter.x + 0.44, y: footY + 0.09, z: hemCenter.z - 0.08 },
            ],
            {
              color: C.ivory,
              width: 1.55,
              alpha: 0.84 * fade,
              progress: pTrav,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );

          draw.strokePath3D(
            [
              { x: tx - 1.15, y: footY - 0.05, z: tz + 0.42 },
              { x: tx - 0.28, y: footY - 0.02, z: tz + 0.18 },
              { x: tx + 0.65, y: footY + 0.04, z: tz - 0.25 },
              { x: tx + 1.45, y: footY + 0.02, z: tz + 0.22 },
            ],
            {
              color: C.ivory,
              width: 1.7,
              alpha: 0.64 * fade,
              progress: pTrav,
              taper: true,
              dryBrush: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );

          for (let f = 0; f < 6; f++) {
            const a = (f / 6) * TAU;
            const ca = Math.cos(a);
            const sa = Math.sin(a);
            const foldPts = [
              { x: tx + ca * 0.24, y: neckY, z: tz + sa * 0.22 },
              {
                x: tx + ca * 0.38 + cloakSwayX * 0.45,
                y: footY + 0.96,
                z: tz + sa * 0.34 + cloakSwayZ * 0.35,
              },
              {
                x: hemCenter.x + ca * 0.48 + cloakSwayX * 0.35,
                y: footY + 0.06,
                z: hemCenter.z + sa * 0.45 + cloakSwayZ * 0.25,
              },
            ];
            draw.strokePath3D(foldPts, {
              color: f % 2 === 0 ? C.ivory : C.aquaStar,
              width: f === 0 || f === 3 ? 2.4 : 1.55,
              alpha: (f === 0 || f === 3 ? 0.92 : 0.68) * fade,
              progress: pTrav,
              taper: true,
              dryBrush: f === 0 || f === 3,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            });
          }

          draw.line3D(
            { x: tx - 0.42, y: footY + 2.15, z: tz - 0.12 },
            { x: tx - 0.74, y: footY - 0.08, z: tz - 0.28 },
            {
              color: C.gold,
              width: 1.85,
              alpha: 0.92 * fade,
              progress: pTrav,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );

          const scarfPts = [];
          for (let s = 0; s <= 7; s++) {
            const frac = s / 7;
            scarfPts.push({
              x: tx - 0.18 - frac * 1.65 + cloakSwayX * frac * 1.4,
              y: neckY - 0.04 + Math.sin(t * 2.8 - frac * 3.8) * 0.16 * frac + frac * 0.14,
              z: tz + 0.06 + frac * 0.72 + Math.cos(t * 2.3 - frac * 3.2) * 0.18 * frac,
            });
          }
          draw.strokePath3D(scarfPts, {
            color: C.amberSun,
            width: 2.35,
            alpha: 0.96 * fade,
            progress: pTrav,
            taper: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          });
        }

        // 7d. Weathered 3D Stone Ishi-dōrō Lantern beside the Pine Roots
        const pLantern = stageProgress(enter, 0.56, 0.96, draw.easeOutCubic);
        if (pLantern > 0.01) {
          const lx = cx + 3.65;
          const ly = cy + 1.52;
          const lz = cz + 0.85;

          draw.arc3D({ x: lx, y: ly + 0.08, z: lz }, 0.52, 'xz', 0, TAU, {
            color: C.ivory,
            width: 1.75,
            alpha: 0.88 * fade,
            progress: pLantern,
            closed: true,
            taper: false,
            glow: 0,
            segments: 6,
            fogStart: 36,
            fogEnd: 135,
          });
          draw.line3D(
            { x: lx, y: ly + 0.08, z: lz },
            { x: lx, y: ly + 1.24, z: lz },
            {
              color: C.ivory,
              width: 2.4,
              alpha: 0.92 * fade,
              progress: pLantern,
              taper: true,
              dryBrush: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );
          draw.arc3D({ x: lx, y: ly + 1.28, z: lz }, 0.56, 'xz', 0, TAU, {
            color: C.gold,
            width: 1.75,
            alpha: 0.88 * fade,
            progress: pLantern,
            closed: true,
            taper: false,
            glow: 0,
            segments: 6,
            fogStart: 36,
            fogEnd: 135,
          });
          for (let p = 0; p < 4; p++) {
            const ang = (p / 4) * TAU + Math.PI * 0.25;
            const px = lx + Math.cos(ang) * 0.26;
            const pz = lz + Math.sin(ang) * 0.26;
            draw.line3D(
              { x: px, y: ly + 1.28, z: pz },
              { x: px, y: ly + 1.84, z: pz },
              {
                color: C.tealMist,
                width: 1.25,
                alpha: 0.86 * fade,
                progress: pLantern,
                taper: false,
                glow: 0,
                fogStart: 36,
                fogEnd: 135,
              }
            );
          }
          // Double-stroke zero-blur amber + pale gold flame inside firebox
          const flamePulse = 0.72 + 0.28 * Math.sin(t * 3.4);
          const flameTop = {
            x: lx + Math.sin(t * 4.2) * 0.03,
            y: ly + 1.72 + flamePulse * 0.09,
            z: lz,
          };
          draw.line3D(
            { x: lx, y: ly + 1.38, z: lz },
            flameTop,
            {
              color: C.amberSun,
              width: 3.6,
              alpha: (0.86 + flamePulse * 0.14) * pLantern * fade,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );
          draw.line3D(
            { x: lx, y: ly + 1.43, z: lz },
            { x: flameTop.x, y: flameTop.y - 0.05, z: flameTop.z },
            {
              color: C.goldHot,
              width: 1.6,
              alpha: 0.96 * pLantern * fade,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            }
          );
          draw.arc3D({ x: lx, y: ly + 1.86, z: lz }, 0.86, 'xz', 0, TAU, {
            color: C.ivory,
            width: 2.0,
            alpha: 0.92 * fade,
            progress: pLantern,
            closed: true,
            taper: false,
            glow: 0,
            segments: 6,
            fogStart: 36,
            fogEnd: 135,
          });
          const finialBase = { x: lx, y: ly + 2.26, z: lz };
          for (let r = 0; r < 6; r++) {
            const ang = (r / 6) * TAU;
            const eave = { x: lx + Math.cos(ang) * 0.92, y: ly + 1.92, z: lz + Math.sin(ang) * 0.92 };
            const mid = { x: lx + Math.cos(ang) * 0.48, y: ly + 2.04, z: lz + Math.sin(ang) * 0.48 };
            draw.strokePath3D([finialBase, mid, eave], {
              color: r % 2 === 0 ? C.ivory : C.tealMist,
              width: 1.35,
              alpha: 0.86 * fade,
              progress: pLantern,
              taper: true,
              glow: 0,
              fogStart: 36,
              fogEnd: 135,
            });
          }
          draw.line3D(finialBase, { x: lx, y: ly + 2.52, z: lz }, {
            color: C.gold,
            width: 1.85,
            alpha: 0.92 * fade,
            progress: pLantern,
            taper: true,
            glow: 0,
            fogStart: 36,
            fogEnd: 135,
          });
        }
      }

      // ------------------------------------------------------------------
      // 8. Sacred Floating 3D Lakeside Amber & Gold Torii Gate (Left Mirror Water)
      // ------------------------------------------------------------------
      const pLakeTorii = stageProgress(enter, 0.36, 0.88, draw.easeOutCubic);
      if (pLakeTorii > 0.005) {
        const tx = -9.6;
        const ty = -2.45;
        const tz = -13.2;
        const tYaw = 0.28;
        const tCos = Math.cos(tYaw);
        const tSin = Math.sin(tYaw);
        const toTorii = (lx, ly, lz = 0) => ({
          x: tx + lx * tCos + lz * tSin,
          y: ty + ly,
          z: tz - lx * tSin + lz * tCos,
        });

        for (let side = -1; side <= 1; side += 2) {
          const pBase = toTorii(side * 1.85, -0.05, 0);
          const pTop = toTorii(side * 1.68, 5.25, 0);
          draw.line3D(pBase, pTop, {
            color: C.amberSun,
            width: 2.9,
            alpha: 0.96 * fade,
            progress: pLakeTorii,
            taper: false,
            glow: 0,
            fogStart: 42,
            fogEnd: 160,
          });
          draw.line3D(pBase, toTorii(side * 1.92, -1.65, 0), {
            color: C.amberSun,
            width: 1.5,
            alpha: 0.34 * pLakeTorii * fade,
            taper: true,
            glow: 0,
            fogStart: 42,
            fogEnd: 160,
          });
          for (let rp = 0; rp < 2; rp++) {
            const rpPhase = ((t * 0.26 + rp * 0.5 + (side > 0 ? 0.25 : 0)) % 1);
            const rpR = 0.35 + rpPhase * 1.35;
            draw.arc3D(
              { x: pBase.x, y: ty + 0.04, z: pBase.z },
              rpR,
              'xz',
              0,
              TAU,
              {
                color: rp === 0 ? C.amberSun : C.jadeBright,
                width: 1.05,
                alpha: (1 - rpPhase) * 0.46 * pLakeTorii * fade,
                closed: true,
                taper: false,
                glow: 0,
                segments: 20,
                fogStart: 42,
                fogEnd: 160,
              }
            );
          }
        }

        draw.line3D(toTorii(-2.45, 3.85, 0), toTorii(2.45, 3.85, 0), {
          color: C.amberSun,
          width: 2.2,
          alpha: 0.94 * fade,
          progress: pLakeTorii,
          taper: false,
          glow: 0,
          fogStart: 42,
          fogEnd: 160,
        });

        const lintelPts = [];
        const shimakiPts = [];
        const lintelGoldPts = [];
        for (let k = 0; k <= 12; k++) {
          const u = k / 12;
          const lx = localLerp(-3.1, 3.1, u);
          const edge = Math.abs(u - 0.5) * 2;
          const curveY = Math.pow(edge, 2.2) * 0.54;
          lintelPts.push(toTorii(lx, 5.28 + curveY, 0));
          lintelGoldPts.push(toTorii(lx, 5.42 + curveY, 0.04));
          if (k >= 1 && k <= 11) {
            shimakiPts.push(toTorii(lx * 0.92, 4.92 + curveY * 0.72, 0));
          }
        }
        draw.strokePath3D(lintelPts, {
          color: C.amberSun,
          width: 3.1,
          alpha: 0.96 * fade,
          progress: pLakeTorii,
          taper: true,
          glow: 0,
          fogStart: 42,
          fogEnd: 160,
        });
        draw.strokePath3D(lintelGoldPts, {
          color: C.gold,
          width: 1.15,
          alpha: 0.72 * fade,
          progress: pLakeTorii,
          taper: true,
          glow: 0,
          fogStart: 42,
          fogEnd: 160,
        });
        draw.strokePath3D(shimakiPts, {
          color: C.amberSun,
          width: 1.9,
          alpha: 0.88 * fade,
          progress: pLakeTorii,
          taper: false,
          glow: 0,
          fogStart: 42,
          fogEnd: 160,
        });

        draw.polyLine3D(
          [
            toTorii(-0.26, 3.92, 0),
            toTorii(0.26, 3.92, 0),
            toTorii(0.26, 4.86, 0),
            toTorii(-0.26, 4.86, 0),
          ],
          {
            color: C.gold,
            width: 1.45,
            alpha: 0.90 * fade,
            progress: pLakeTorii,
            closed: true,
            glow: 0,
            fogStart: 42,
            fogEnd: 160,
          }
        );
      }

      // ------------------------------------------------------------------
      // 9. Slender 3D Wooden Wasen Boat, Lone Boatman & Golden Bow Lantern
      // ------------------------------------------------------------------
      const pBoat = stageProgress(enter, 0.44, 0.94, draw.easeOutCubic);
      if (pBoat > 0.005) {
        const bx = -1.8 + Math.sin(t * 0.16) * 2.2;
        const bz = -15.2 + Math.cos(t * 0.12) * 1.4;
        const by = -2.28 + Math.sin(t * 1.15) * 0.12;
        const vx = Math.cos(t * 0.16) * 0.16 * 2.2;
        const vz = -Math.sin(t * 0.12) * 0.12 * 1.4;
        const bYaw = Math.atan2(vz, vx);
        const bRoll = Math.sin(t * 1.35) * 0.045;
        const bPitch = Math.cos(t * 1.15) * 0.03;
        const bc = Math.cos(bYaw);
        const bs = Math.sin(bYaw);

        const toBoat = (lx, ly, lz) => {
          const lyR = ly * Math.cos(bRoll) - lz * Math.sin(bRoll);
          const lzR = ly * Math.sin(bRoll) + lz * Math.cos(bRoll);
          const lxP = lx * Math.cos(bPitch) - lyR * Math.sin(bPitch);
          const lyP = lx * Math.sin(bPitch) + lyR * Math.cos(bPitch);
          return {
            x: bx + lxP * bc - lzR * bs,
            y: by + lyP,
            z: bz + lxP * bs + lzR * bc,
          };
        };

        const hullU = [0, 0.18, 0.4, 0.65, 0.86, 1.0];
        const portPts = [];
        const stbdPts = [];
        const keelPts = [];
        for (let i = 0; i < hullU.length; i++) {
          const u = hullU[i];
          const lx = localLerp(-2.5, 2.7, u);
          const beam = Math.sin(Math.pow(u, 0.78) * Math.PI) * 0.58;
          const sheerY = Math.pow(Math.max(0, u - 0.55) / 0.45, 1.8) * 0.62 + (u < 0.2 ? (0.2 - u) * 0.85 : 0);
          portPts.push(toBoat(lx, 0.18 + sheerY, -beam));
          stbdPts.push(toBoat(lx, 0.18 + sheerY, beam));
          keelPts.push(toBoat(lx, -0.08 + sheerY * 0.72, 0));
        }

        draw.strokePath3D(portPts, {
          color: C.ivory,
          width: 2.0,
          alpha: 0.92 * fade,
          progress: pBoat,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.strokePath3D(stbdPts, {
          color: C.ivory,
          width: 2.25,
          alpha: 0.96 * fade,
          progress: pBoat,
          taper: true,
          dryBrush: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.strokePath3D(keelPts, {
          color: C.gold,
          width: 1.35,
          alpha: 0.76 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });

        const ribU = [0.22, 0.42, 0.62, 0.8];
        for (let r = 0; r < ribU.length; r++) {
          const idx = r + 1;
          draw.line3D(portPts[idx], stbdPts[idx], {
            color: C.ivory,
            width: 1.15,
            alpha: 0.74 * fade,
            progress: pBoat,
            glow: 0,
            fogStart: 38,
            fogEnd: 145,
          });
        }

        const bmBase = toBoat(-0.85, 0.12, 0.02);
        const bmNeck = toBoat(-0.82, 1.12, 0.02);
        const bmHat = toBoat(-0.80, 1.24, 0.02);
        draw.strokePath3D([bmBase, bmNeck], {
          color: C.ivory,
          width: 2.3,
          alpha: 0.94 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.arc3D(bmHat, 0.44, 'xz', 0, TAU, {
          color: C.ivory,
          width: 1.7,
          alpha: 0.92 * fade,
          progress: pBoat,
          closed: true,
          glow: 0,
          segments: 14,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.line3D(toBoat(-0.35, 1.35, 0.35), toBoat(-2.25, -0.35, 0.62), {
          color: C.gold,
          width: 1.35,
          alpha: 0.88 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });

        const poleBase = toBoat(2.22, 0.56, 0);
        const poleTip = toBoat(2.68, 1.25, 0);
        const lanternDrop = toBoat(2.68, 0.88, 0);
        draw.line3D(poleBase, poleTip, {
          color: C.ivory,
          width: 1.25,
          alpha: 0.88 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.line3D(poleTip, lanternDrop, {
          color: C.gold,
          width: 3.3,
          alpha: 0.96 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.line3D(toBoat(2.68, 1.18, 0), toBoat(2.68, 0.95, 0), {
          color: C.goldHot,
          width: 1.5,
          alpha: 0.98 * fade,
          progress: pBoat,
          taper: true,
          glow: 0,
          fogStart: 38,
          fogEnd: 145,
        });
        draw.line3D(
          toBoat(2.45, -0.14, -0.15),
          toBoat(2.92, -0.14, 0.15),
          {
            color: C.gold,
            width: 1.75,
            alpha: 0.60 * pBoat * fade,
            taper: true,
            glow: 0,
            fogStart: 38,
            fogEnd: 145,
          }
        );
        draw.line3D(
          toBoat(2.60, -0.15, -0.10),
          toBoat(3.05, -0.15, 0.10),
          {
            color: C.amberSun,
            width: 1.35,
            alpha: 0.48 * pBoat * fade,
            taper: true,
            glow: 0,
            fogStart: 38,
            fogEnd: 145,
          }
        );

        for (let side = -1; side <= 1; side += 2) {
          draw.strokePath3D(
            [
              toBoat(-2.3, -0.06, side * 0.25),
              toBoat(-4.2, -0.06, side * 0.95),
              toBoat(-6.4, -0.06, side * 1.75),
            ],
            {
              color: C.jadeBright,
              width: 1.25,
              alpha: 0.60 * pBoat * fade,
              taper: true,
              glow: 0,
              fogStart: 38,
              fogEnd: 145,
            }
          );
        }
      }
    },
  };
}

/* ========================================================================== *
 * CHAPTER 2 — EN (縁): Fly-Through 3D Senbon Torii S-Curve Tunnel,
 *             3D Swaying Bamboo Grove, Helical Akai Ito & Moon Gate
 * ========================================================================== */
function createEnScene() {
  const rand = mulberry32(2049);

  // Graceful S-curving 3D mountain path running from z = +8 deep to z = -68
  function pathX(z) {
    return 1.5 + Math.sin((z - 4) * 0.095) * 4.2 + Math.sin((z - 4) * 0.042) * 1.6;
  }

  function pathDXDZ(z) {
    return (
      Math.cos((z - 4) * 0.095) * 4.2 * 0.095 +
      Math.cos((z - 4) * 0.042) * 1.6 * 0.042
    );
  }

  function pathY(z) {
    // Gentle sacred climb up Mount Inari as z recedes deeper (-Z)
    return -2.4 + Math.max(0, 6 - z) * 0.056 + Math.sin(z * 0.085) * 0.24;
  }

  // Local orthonormal 3D frame tangent to the S-curve path at depth z
  function pathFrame(z) {
    // Forward vector points along decreasing z (-Z direction)
    const dxdz = pathDXDZ(z);
    const forward = vNorm({ x: -dxdz, y: 0, z: -1 });
    const up = { x: 0, y: 1, z: 0 };
    const right = vNorm(vCross(forward, up));
    return {
      cx: pathX(z),
      cy: pathY(z),
      cz: z,
      right,
      up,
      forward,
    };
  }

  // 22 Full 3D Torii gates evenly distributed along z = +4 back to z = -62
  const TORII_COUNT = 22;
  const toriiZs = Array.from({ length: TORII_COUNT }, (_, i) =>
    localLerp(4.0, -62.0, i / (TORII_COUNT - 1))
  );

  // 36 Tall 3D Bamboo Stalks flanking both sides well outside the torii tunnel (±5.6m clear corridor)
  const bambooStalks = Array.from({ length: 36 }, (_, i) => {
    const side = i % 2 === 0 ? -1 : 1;
    const z = localLerp(6.0, -58.0, i / 35) + (rand() - 0.5) * 2.2;
    const distFromPath = 5.6 + rand() * 8.8;
    const height = 10.5 + rand() * 5.8;
    const segs = 7 + Math.floor(rand() * 3);
    const leanX = (rand() - 0.5) * 1.4 - side * 0.35;
    const leanZ = (rand() - 0.5) * 1.4;
    const phase = rand() * TAU;
    const leaves = [];
    for (let s = 2; s < segs; s++) {
      if (rand() < 0.72) {
        const az = rand() * TAU;
        const count = 2 + (rand() < 0.55 ? 1 : 0);
        const cluster = [];
        for (let k = 0; k < count; k++) {
          cluster.push({
            az: az + (k - 1) * 0.46 + (rand() - 0.5) * 0.2,
            len: 1.15 + rand() * 1.15,
            droop: 0.25 + rand() * 0.45,
          });
        }
        leaves.push({ node: s, cluster });
      }
    }
    return {
      side,
      x: pathX(z) + side * distFromPath,
      baseY: pathY(z) - 0.8 - rand() * 1.0,
      z,
      height,
      segs,
      leanX,
      leanZ,
      phase,
      thickness: 1.5 + rand() * 1.25,
      leaves,
    };
  });

  // 24 Drifting 3D shrine spirit firefly trails
  const fireflies = Array.from({ length: 24 }, () => ({
    zBase: localLerp(3.5, -58.0, rand()),
    xOff: (rand() - 0.5) * 4.2,
    yOff: 1.0 + rand() * 3.6,
    speed: 0.42 + rand() * 0.55,
    phase: rand() * TAU,
    isAccent: rand() < 0.55,
  }));

  // 3D Twilight Starfield dome high above the bamboo canopy
  const stars = Array.from({ length: 26 }, () => ({
    x: -36 + rand() * 76,
    y: 13.5 + rand() * 22,
    z: -18 - rand() * 72,
    size: 0.42 + rand() * 0.58,
    phase: rand() * TAU,
  }));

  // 10 Sculpted 3D Stone Shrine Lanterns (Ishi-dōrō) flanking the winding torii path
  const stoneLanterns = Array.from({ length: 10 }, (_, i) => {
    const z = localLerp(2.2, -55.0, i / 9);
    const side = i % 2 === 0 ? 1 : -1;
    const f = pathFrame(z);
    const offset = 3.55;
    return {
      x: f.cx + f.right.x * side * offset,
      y: f.cy,
      z: f.cz + f.right.z * side * offset,
      phase: rand() * TAU,
      side,
    };
  });

  // 8-Keyframe Full-3D Multi-Act Director Spline for Chapter 2 (16s cycle):
  // Clean central tunnel flythrough -> straight-on Moon Gate reveal -> high aerial above all bamboo tips -> clear descent!
  const EN_TRACK = [
    {
      pos: { x: pathX(12.8) - 0.8, y: pathY(12.8) + 2.1, z: 12.8 },
      target: { x: pathX(-12.0), y: pathY(-12.0) + 2.6, z: -12.0 },
      roll: 0.014,
      fov: 58,
      shot: 'Entering Senbon Torii',
    },
    {
      pos: { x: pathX(-4.0) + 1.15, y: pathY(-4.0) + 1.9, z: -4.0 },
      target: { x: pathX(-24.0), y: pathY(-24.0) + 2.35, z: -24.0 },
      roll: -0.045,
      fov: 60,
      shot: 'Stone Lanterns & Akai Ito',
    },
    {
      pos: { x: pathX(-22.0) - 0.35, y: pathY(-22.0) + 2.15, z: -22.0 },
      target: { x: pathX(-44.0), y: pathY(-44.0) + 2.6, z: -44.0 },
      roll: 0.062,
      fov: 62,
      shot: 'Banking the S-Curve Tunnel',
    },
    {
      pos: { x: pathX(-40.0) + 0.3, y: pathY(-40.0) + 2.2, z: -40.0 },
      target: { x: pathX(-66.0), y: pathY(-66.0) + 3.6, z: -66.0 },
      roll: -0.028,
      fov: 59,
      shot: 'Deep Shrine Fireflies',
    },
    {
      // Symmetrical unobstructed hero framing of the glowing Moon Gate ring at the sanctuary summit
      pos: { x: pathX(-56.5), y: pathY(-56.5) + 2.9, z: -56.5 },
      target: { x: pathX(-68.0), y: pathY(-68.0) + 4.2, z: -68.0 },
      roll: 0.0,
      fov: 58,
      shot: 'The Glowing Moon Gate',
    },
    {
      // Soars strictly above all bamboo stalk tops cleanly inside the central canyon
      pos: { x: pathX(-54.0) + 4.5, y: pathY(-54.0) + 19.5, z: -54.0 },
      target: { x: pathX(-28.0), y: pathY(-28.0) + 2.6, z: -28.0 },
      roll: -0.018,
      fov: 58,
      shot: 'Rising Above the Shrine',
    },
    {
      // High bird's-eye overview well above max bamboo height (pathY+15.5) showing the S-curve vermilion spine clearly
      pos: { x: pathX(-26.0) + 8.5, y: pathY(-26.0) + 21.8, z: -26.0 },
      target: { x: pathX(-32.0), y: pathY(-32.0) + 2.5, z: -32.0 },
      roll: -0.02,
      fov: 58,
      shot: 'Vermilion Dragon Spine Aerial',
    },
    {
      // Graceful descent inside the widened ±5.6m clear central corridor back into the torii entrance
      pos: { x: pathX(5.5) + 1.4, y: pathY(5.5) + 8.2, z: 5.5 },
      target: { x: pathX(-18.0), y: pathY(-18.0) + 2.6, z: -18.0 },
      roll: 0.016,
      fov: 58,
      shot: 'Bamboo Grove Descent',
    },
  ];

  function getDefaultCamera() {
    const z0 = 13.8;
    const lookZ = -18.0;
    return {
      pos: { x: pathX(z0) - 0.65, y: pathY(z0) + 1.95, z: z0 },
      target: { x: pathX(lookZ) - 0.78, y: pathY(lookZ) + 2.85, z: lookZ },
      roll: 0,
      fov: 58,
      shot: 'Senbon Torii Entrance',
    };
  }

  function getCinematicCamera(t, enter, reducedMotion) {
    if (reducedMotion) return getDefaultCamera();
    const time = Number.isFinite(t) ? t : 0;
    const u = (time / CINEMATIC_LOOP_SECONDS) % 1;
    const frame = evaluateCameraTrack3D(EN_TRACK, u, { loop: true });
    frame.pos.y += Math.sin(time * 0.9) * 0.14;
    return frame;
  }

  return {
    id: 'en',
    getDefaultCamera,
    getCinematicCamera,

    init() {
      // Stateless deterministic 3D world
    },

    render(state) {
      const { time, enter, exit, palette, styleMode, draw, reducedMotion } = state;
      if (!draw || !palette) return;

      const fade = draw.clamp(1 - (exit || 0), 0, 1);
      if (fade <= 0.002) return;

      const t = reducedMotion ? 0 : time || 0;
      const camPos = getCamPos(draw, getDefaultCamera().pos);

      // ------------------------------------------------------------------
      // 1. 3D Twilight Starfield & Luminous 3D Moon Gate at z = -68
      // ------------------------------------------------------------------
      const pSky = stageProgress(enter, 0.0, 0.44, draw.easeOutCubic);
      if (pSky > 0.002) {
        // High 3D cross-stars above the mountain canopy
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          const twinkle = 0.24 + 0.40 * (0.5 + 0.5 * Math.sin(t * 1.45 + st.phase));
          const sz = st.size;
          draw.line3D(
            { x: st.x - sz, y: st.y, z: st.z },
            { x: st.x + sz, y: st.y, z: st.z },
            {
              color: palette.ink,
              width: 1.0,
              alpha: twinkle * pSky * fade,
              taper: false,
              fogStart: 85,
              fogEnd: 260,
            }
          );
          draw.line3D(
            { x: st.x, y: st.y - sz, z: st.z },
            { x: st.x, y: st.y + sz, z: st.z },
            {
              color: palette.ink,
              width: 1.0,
              alpha: twinkle * pSky * fade,
              taper: false,
              fogStart: 85,
              fogEnd: 260,
            }
          );
        }

        // Luminous 3D Moon Gate & Crescent Moon hovering above the end of the winding shrine path
        const moonZ = -68;
        const moonCenter = { x: pathX(moonZ), y: pathY(moonZ) + 4.3, z: moonZ };
        const moonR = 5.2;

        // Glowing Moon Gate ring anchoring the end of the S-curve corridor
        draw.arc3D(moonCenter, moonR, 'xy', -Math.PI * 0.82, Math.PI * 1.14, {
          color: palette.ink,
          width: 3.4,
          alpha: 0.84 * fade,
          progress: pSky,
          taper: true,
          glow: 13,
          segments: 56,
          fogStart: 95,
          fogEnd: 280,
        });
        draw.arc3D(moonCenter, moonR * 1.24, makeTiltedBasis(0.22, -0.34 + Math.sin(t * 0.2) * 0.12), -Math.PI * 0.45, Math.PI * 0.65, {
          color: palette.secondary,
          width: 1.5,
          alpha: 0.42 * fade,
          progress: pSky,
          taper: true,
          segments: 40,
          fogStart: 95,
          fogEnd: 280,
        });

        // Sculptural Luminous 3D Crescent Moon soaring cleanly in open twilight sky above the gates
        const cresC = { x: pathX(-44) + 1.1, y: 23.2, z: -46 };
        const cresR = 3.0;
        draw.arc3D(cresC, cresR, 'xy', -Math.PI * 0.78, Math.PI * 0.38, {
          color: palette.ink,
          width: 3.2,
          alpha: 0.96 * fade,
          progress: pSky,
          taper: true,
          glow: 16,
          segments: 38,
          fogStart: 105,
          fogEnd: 300,
        });
        draw.arc3D(
          { x: cresC.x - 0.85, y: cresC.y + 0.55, z: cresC.z + 0.06 },
          cresR * 0.82,
          'xy',
          -Math.PI * 0.68,
          Math.PI * 0.26,
          {
            color: palette.ink,
            width: 1.75,
            alpha: 0.84 * fade,
            progress: pSky,
            taper: true,
            glow: 10,
            segments: 32,
            fogStart: 105,
            fogEnd: 300,
          }
        );

        // Wispy 3D twilight cloud ribbon drifting gently in front of the Moon Gate
        const cloudPts = [];
        for (let c = 0; c <= 14; c++) {
          const frac = c / 14;
          cloudPts.push({
            x: moonCenter.x + (frac - 0.5) * 22,
            y: moonCenter.y - 1.2 + Math.sin(frac * Math.PI * 2 + t * 0.35) * 0.75,
            z: moonZ + 2.8 + Math.cos(frac * Math.PI * 1.5) * 1.2,
          });
        }
        draw.strokePath3D(cloudPts, {
          color: palette.secondary,
          width: 1.8,
          alpha: 0.38 * fade,
          progress: pSky,
          taper: true,
          dryBrush: true,
          fogStart: 90,
          fogEnd: 260,
        });
      }

      // ------------------------------------------------------------------
      // 2. Winding 3D Stone Path Rails & 40 Stone Step Treads
      // ------------------------------------------------------------------
      const pPath = stageProgress(enter, 0.06, 0.52, draw.easeOutCubic);
      if (pPath > 0.002) {
        const leftRail = [];
        const rightRail = [];
        const railSegs = 40;
        for (let i = 0; i <= railSegs; i++) {
          const z = localLerp(6.5, -65.0, i / railSegs);
          const f = pathFrame(z);
          const halfW = 2.95;
          leftRail.push({
            x: f.cx - f.right.x * halfW,
            y: f.cy,
            z: f.cz - f.right.z * halfW,
          });
          rightRail.push({
            x: f.cx + f.right.x * halfW,
            y: f.cy,
            z: f.cz + f.right.z * halfW,
          });
        }
        draw.strokePath3D(leftRail, {
          color: palette.secondary,
          width: 1.8,
          alpha: 0.42 * fade,
          progress: pPath,
          taper: false,
          fogStart: 42,
          fogEnd: 155,
        });
        draw.strokePath3D(rightRail, {
          color: palette.secondary,
          width: 1.8,
          alpha: 0.42 * fade,
          progress: pPath,
          taper: false,
          fogStart: 42,
          fogEnd: 155,
        });

        // 38 Horizontal 3D stone step treads perpendicular to the curving path
        const stepCount = 38;
        for (let st = 0; st < stepCount; st++) {
          const z = localLerp(5.5, -63.5, st / (stepCount - 1));
          const f = pathFrame(z);
          const halfStep = 2.55;
          draw.line3D(
            { x: f.cx - f.right.x * halfStep, y: f.cy, z: f.cz - f.right.z * halfStep },
            { x: f.cx + f.right.x * halfStep, y: f.cy, z: f.cz + f.right.z * halfStep },
            {
              color: palette.secondary,
              width: 1.25,
              alpha: 0.30 * pPath * fade,
              taper: true,
              fogStart: 36,
              fogEnd: 140,
            }
          );
        }
      }

      // ------------------------------------------------------------------
      // 3. 22 Full True 3D Senbon Torii Gates Oriented Tangent to S-Curve
      // ------------------------------------------------------------------
      const halfSpan = 2.65;
      const pillarH = 5.45;
      const batter = 0.22; // classic subtle inward lean toward top
      const nukiY = 4.32;
      const shimakiY = 5.18;
      const kasagiY = 5.48;
      const lintelHalf = 3.85;

      for (let i = 0; i < TORII_COUNT; i++) {
        const z = toriiZs[i];
        const frac = i / (TORII_COUNT - 1); // 0 = near entrance, 1 = deep near moon
        const gateStart = 0.04 + frac * 0.38;
        const gateProg = stageProgress(enter, gateStart, gateStart + 0.34, draw.easeOutCubic);
        if (gateProg <= 0.005) continue;

        const f = pathFrame(z);
        const distToCam = Math.hypot(f.cx - camPos.x, f.cy + 2.5 - camPos.y, f.cz - camPos.z);
        const isClose = distToCam < 38;

        const pt = (lx, ly, lz = 0) => ({
          x: f.cx + f.right.x * lx + f.forward.x * lz,
          y: f.cy + ly,
          z: f.cz + f.right.z * lx + f.forward.z * lz,
        });

        const glowAmt = isClose ? 9.0 : 4.5;
        const gateAlpha = (0.58 + (1 - frac) * 0.38) * fade;
        const isHeroGate = distToCam < 28;

        // 3a. Volumetric Twin Vertical 3D Pillars (Hashira) with cylindrical wireframe depth
        const pLB = pt(-halfSpan - batter, 0, 0);
        const pLT = pt(-halfSpan + batter, shimakiY, 0);
        const pRB = pt(halfSpan + batter, 0, 0);
        const pRT = pt(halfSpan - batter, shimakiY, 0);

        if (isHeroGate) {
          // Volumetric 3D tubular pillar wireframe (3 vertical contour ribs + plinth rings)
          const pR = 0.24;
          const ribOffs = [
            [-pR, 0.12],
            [pR, 0.12],
            [0, -pR],
          ];
          for (let side = -1; side <= 1; side += 2) {
            const xBot = side * (halfSpan + batter);
            const xTop = side * (halfSpan - batter);
            for (let rb = 0; rb < ribOffs.length; rb++) {
              const [ox, oz] = ribOffs[rb];
              draw.line3D(pt(xBot + ox, 0, oz), pt(xTop + ox * 0.9, shimakiY, oz), {
                color: palette.accent,
                width: rb < 2 ? 2.15 : 1.35,
                alpha: gateAlpha * (rb < 2 ? 0.94 : 0.62),
                progress: gateProg,
                taper: false,
                glow: rb < 2 ? glowAmt * 0.75 : 0,
                fogStart: 50,
                fogEnd: 185,
              });
            }
          }
        } else {
          draw.line3D(pLB, pLT, {
            color: palette.accent,
            width: 3.4,
            alpha: gateAlpha,
            progress: gateProg,
            taper: false,
            glow: glowAmt,
            fogStart: 50,
            fogEnd: 185,
          });
          draw.line3D(pRB, pRT, {
            color: palette.accent,
            width: 3.4,
            alpha: gateAlpha,
            progress: gateProg,
            taper: false,
            glow: glowAmt,
            fogStart: 50,
            fogEnd: 185,
          });
        }

        // 3b. Base Plinth Pedestals (Daiwa / Nemaki) in 3D 'xz' plane
        if (isClose) {
          draw.arc3D(pLB, 0.36, 'xz', 0, TAU, {
            color: palette.accent,
            width: 1.55,
            alpha: gateAlpha * 0.80,
            progress: gateProg,
            closed: true,
            taper: false,
            segments: 14,
            fogStart: 42,
            fogEnd: 155,
          });
          draw.arc3D(pRB, 0.36, 'xz', 0, TAU, {
            color: palette.accent,
            width: 1.55,
            alpha: gateAlpha * 0.80,
            progress: gateProg,
            closed: true,
            taper: false,
            segments: 14,
            fogStart: 42,
            fogEnd: 155,
          });
          // Upper plinth collar ring
          draw.arc3D(pt(-halfSpan - batter * 0.76, 0.85, 0), 0.30, 'xz', 0, TAU, {
            color: palette.ink,
            width: 1.25,
            alpha: gateAlpha * 0.62,
            progress: gateProg,
            closed: true,
            taper: false,
            segments: 12,
            fogStart: 42,
            fogEnd: 155,
          });
          draw.arc3D(pt(halfSpan + batter * 0.76, 0.85, 0), 0.30, 'xz', 0, TAU, {
            color: palette.ink,
            width: 1.25,
            alpha: gateAlpha * 0.62,
            progress: gateProg,
            closed: true,
            taper: false,
            segments: 12,
            fogStart: 42,
            fogEnd: 155,
          });
        }

        // 3c. Lower Horizontal Nuki Tie Beam (double-edged architectural beam on hero gates)
        if (isHeroGate) {
          draw.polyLine3D(
            [
              pt(-halfSpan - 0.88, nukiY + 0.14, 0.14),
              pt(halfSpan + 0.88, nukiY + 0.14, 0.14),
              pt(halfSpan + 0.88, nukiY - 0.14, 0.14),
              pt(-halfSpan - 0.88, nukiY - 0.14, 0.14),
            ],
            {
              color: palette.accent,
              width: 1.85,
              alpha: gateAlpha * 0.92,
              progress: gateProg,
              closed: true,
              glow: glowAmt * 0.55,
              fogStart: 50,
              fogEnd: 185,
            }
          );
        } else {
          draw.line3D(pt(-halfSpan - 0.85, nukiY, 0), pt(halfSpan + 0.85, nukiY, 0), {
            color: palette.accent,
            width: 2.65,
            alpha: gateAlpha * 0.94,
            progress: gateProg,
            taper: false,
            glow: glowAmt * 0.6,
            fogStart: 50,
            fogEnd: 185,
          });
        }

        // 3d. Double Upward-Curved Kasagi & Shimaki Top Lintel Eaves (authentic upturned sori!)
        const kasagiFront = [];
        const kasagiBack = [];
        const shimakiPts = [];
        const eaveSteps = 10;
        for (let k = 0; k <= eaveSteps; k++) {
          const u = -1 + (k / eaveSteps) * 2;
          const sori = Math.pow(Math.abs(u), 2.55) * 0.62;
          kasagiFront.push(pt(u * lintelHalf, kasagiY + sori, 0.24));
          if (isClose) {
            kasagiBack.push(pt(u * lintelHalf, kasagiY + sori, -0.24));
          }
          shimakiPts.push(pt(u * (lintelHalf * 0.91), shimakiY + sori * 0.56, 0));
        }

        draw.strokePath3D(kasagiFront, {
          color: palette.accent,
          width: 4.1,
          alpha: gateAlpha,
          progress: gateProg,
          taper: true,
          glow: glowAmt,
          fogStart: 50,
          fogEnd: 185,
        });
        draw.strokePath3D(shimakiPts, {
          color: palette.accent,
          width: 2.25,
          alpha: gateAlpha * 0.84,
          progress: gateProg,
          taper: true,
          fogStart: 50,
          fogEnd: 185,
        });

        // 3D Roof depth ridge + eave end-caps on closer gates so side-orbits reveal real timber depth!
        if (isClose) {
          draw.strokePath3D(kasagiBack, {
            color: palette.accent,
            width: 2.5,
            alpha: gateAlpha * 0.72,
            progress: gateProg,
            taper: true,
            fogStart: 50,
            fogEnd: 185,
          });
          // Left & right upturned eave tip connectors
          draw.line3D(kasagiFront[0], kasagiBack[0], {
            color: palette.ink,
            width: 1.4,
            alpha: gateAlpha * 0.55,
            progress: gateProg,
            fogStart: 50,
            fogEnd: 185,
          });
          draw.line3D(kasagiFront[eaveSteps], kasagiBack[eaveSteps], {
            color: palette.ink,
            width: 1.4,
            alpha: gateAlpha * 0.55,
            progress: gateProg,
            fogStart: 50,
            fogEnd: 185,
          });
          // Delicate ivory moonlight highlight along upper kasagi eave
          draw.strokePath3D(kasagiFront, {
            color: palette.ink,
            width: 0.95,
            alpha: gateAlpha * 0.36,
            progress: gateProg,
            taper: true,
            fogStart: 42,
            fogEnd: 155,
          });
        }

        // 3e. Central 3D Shrine Nameplate Tablet (Gakuzuka & Gaku)
        draw.line3D(pt(0, shimakiY, 0), pt(0, nukiY, 0), {
          color: palette.accent,
          width: 2.1,
          alpha: gateAlpha * 0.90,
          progress: gateProg,
          taper: false,
          fogStart: 50,
          fogEnd: 185,
        });

        if (isClose) {
          const tw = 0.26;
          draw.polyLine3D(
            [
              pt(-tw, shimakiY - 0.08, 0.06),
              pt(tw, shimakiY - 0.08, 0.06),
              pt(tw, nukiY + 0.08, 0.06),
              pt(-tw, nukiY + 0.08, 0.06),
            ],
            {
              color: palette.accent,
              width: 1.5,
              alpha: gateAlpha * 0.88,
              progress: gateProg,
              closed: true,
              fogStart: 46,
              fogEnd: 165,
            }
          );
          // Calligraphic shrine inscription stroke inside nameplate
          draw.line3D(pt(0, shimakiY - 0.22, 0.08), pt(0, nukiY + 0.22, 0.08), {
            color: palette.ink,
            width: 1.15,
            alpha: gateAlpha * 0.72,
            progress: gateProg,
            taper: true,
            fogStart: 46,
            fogEnd: 165,
          });
        }
      }

      // ------------------------------------------------------------------
      // 3.5. 10 Sculpted 3D Stone Shrine Lanterns (Ishi-dōrō) Lining the Steps
      // ------------------------------------------------------------------
      const pToro = stageProgress(enter, 0.14, 0.72, draw.easeOutCubic);
      if (pToro > 0.005) {
        for (let i = 0; i < stoneLanterns.length; i++) {
          const sl = stoneLanterns[i];
          const dist = Math.hypot(sl.x - camPos.x, sl.y + 1.4 - camPos.y, sl.z - camPos.z);
          if (dist > 64) continue;
          const flick = 0.78 + 0.22 * Math.sin(t * 3.6 + sl.phase);
          const baseY = sl.y;
          const postTopY = baseY + 1.55;
          const boxTopY = postTopY + 0.68;
          const capPeakY = boxTopY + 0.52;

          // Pedestal base ring & vertical stone shaft
          draw.arc3D({ x: sl.x, y: baseY + 0.08, z: sl.z }, 0.42, 'xz', 0, TAU, {
            color: palette.secondary,
            width: 1.25,
            alpha: 0.56 * pToro * fade,
            closed: true,
            taper: false,
            segments: 8,
            fogStart: 36,
            fogEnd: 140,
          });
          draw.line3D(
            { x: sl.x, y: baseY + 0.08, z: sl.z },
            { x: sl.x, y: postTopY, z: sl.z },
            {
              color: palette.secondary,
              width: 1.9,
              alpha: 0.64 * pToro * fade,
              taper: false,
              fogStart: 36,
              fogEnd: 140,
            }
          );

          // Hexagonal/Square Glowing Firebox (Hibukuro) with warm inner flame line
          const fr = 0.34;
          const boxCorners = [
            [-fr, -fr],
            [fr, -fr],
            [fr, fr],
            [-fr, fr],
          ];
          draw.polyLine3D(
            boxCorners.map(([ox, oz]) => ({ x: sl.x + ox, y: postTopY, z: sl.z + oz })),
            { color: palette.ink, width: 1.25, alpha: 0.72 * pToro * fade, closed: true, fogStart: 36, fogEnd: 140 }
          );
          draw.polyLine3D(
            boxCorners.map(([ox, oz]) => ({ x: sl.x + ox, y: boxTopY, z: sl.z + oz })),
            { color: palette.ink, width: 1.25, alpha: 0.72 * pToro * fade, closed: true, fogStart: 36, fogEnd: 140 }
          );
          for (let c = 0; c < 4; c++) {
            const [ox, oz] = boxCorners[c];
            draw.line3D(
              { x: sl.x + ox, y: postTopY, z: sl.z + oz },
              { x: sl.x + ox, y: boxTopY, z: sl.z + oz },
              { color: palette.ink, width: 1.0, alpha: 0.58 * pToro * fade, fogStart: 36, fogEnd: 140 }
            );
          }
          // Glowing warm lantern ember core inside stone firebox!
          draw.line3D(
            { x: sl.x, y: postTopY + 0.14, z: sl.z },
            { x: sl.x, y: boxTopY - 0.12, z: sl.z },
            {
              color: palette.accent,
              width: 3.1,
              alpha: 0.88 * flick * pToro * fade,
              taper: true,
              glow: 12,
              fogStart: 42,
              fogEnd: 160,
            }
          );

          // Upturned 3D Pyramid Stone Roof Cap (Kasa)
          const cr = 0.62;
          const capPeak = { x: sl.x, y: capPeakY, z: sl.z };
          const capRim = boxCorners.map(([ox, oz]) => ({
            x: sl.x + (ox / fr) * cr,
            y: boxTopY + 0.08,
            z: sl.z + (oz / fr) * cr,
          }));
          draw.polyLine3D(capRim, {
            color: palette.ink,
            width: 1.5,
            alpha: 0.78 * pToro * fade,
            closed: true,
            fogStart: 36,
            fogEnd: 140,
          });
          for (let c = 0; c < 4; c++) {
            draw.line3D(capPeak, capRim[c], {
              color: palette.ink,
              width: 1.15,
              alpha: 0.64 * pToro * fade,
              fogStart: 36,
              fogEnd: 140,
            });
          }
        }
      }

      // ------------------------------------------------------------------
      // 4. 3D Living Vermilion Thread (Akai Ito 赤い糸) — Vivid Glowing
      //    Floating 3D Helical Silk Ribbon Winding Through the Torii Corridor!
      // ------------------------------------------------------------------
      const pThread = stageProgress(enter, 0.16, 0.84, draw.easeInOutCubic);
      if (pThread > 0.002) {
        const mainPts = [];
        const braidPts = [];
        const segs = 82;
        for (let i = 0; i <= segs; i++) {
          const frac = i / segs;
          const z = localLerp(13.2, -67.2, frac);
          const f = pathFrame(z);

          // True 3D hovering helical ribbon rising gently through the torii arches toward the Moon Gate!
          const helixAng = frac * Math.PI * 7.2 - t * 1.15;
          const latAmp = localLerp(1.55, 0.95, frac);
          const lateral = Math.sin(helixAng) * latAmp;
          const hoverY =
            0.55 +
            Math.pow(frac, 1.35) * 3.1 +
            Math.cos(helixAng) * (0.45 + frac * 0.35);

          const x = f.cx + f.right.x * lateral;
          const y = f.cy + hoverY;
          const pz = f.cz + f.right.z * lateral;
          mainPts.push({ x, y, z: pz });

          // Delicate glowing silk companion filament counter-spiraling around the main Akai Ito ribbon
          const braidPhase = frac * Math.PI * 16 - t * 2.1;
          braidPts.push({
            x: x + f.right.x * Math.cos(braidPhase) * 0.24,
            y: y + Math.sin(braidPhase) * 0.22,
            z: pz + f.right.z * Math.cos(braidPhase) * 0.24,
          });
        }

        // Lush wide crimson floor-glow aura
        draw.strokePath3D(mainPts, {
          color: palette.accent,
          width: 6.4,
          alpha: 0.34 * fade,
          progress: pThread,
          taper: true,
          glow: 18,
          fogStart: 68,
          fogEnd: 230,
        });
        // Vivid scarlet-vermilion primary S-curve thread
        draw.strokePath3D(mainPts, {
          color: palette.accent,
          width: 2.9,
          alpha: 0.98 * fade,
          progress: pThread,
          taper: true,
          glow: 12,
          fogStart: 68,
          fogEnd: 230,
        });
        // Luminous warm-ivory hot core highlight & companion silk filament
        draw.strokePath3D(braidPts, {
          color: palette.ink,
          width: 1.05,
          alpha: 0.62 * fade,
          progress: stageProgress(enter, 0.26, 0.90, draw.easeOutCubic),
          taper: true,
          glow: 6,
          fogStart: 62,
          fogEnd: 210,
        });
      }

      // ------------------------------------------------------------------
      // 5. Drifting 3D Shrine Spirit Firefly Line-Sparks
      // ------------------------------------------------------------------
      const pFlies = stageProgress(enter, 0.42, 0.94, draw.easeOutCubic);
      if (pFlies > 0.01) {
        for (let i = 0; i < fireflies.length; i++) {
          const fl = fireflies[i];
          const trail = [];
          for (let k = 0; k < 4; k++) {
            const tk = t - k * 0.075;
            const z = fl.zBase + Math.sin(tk * fl.speed * 0.6 + fl.phase) * 2.4;
            const x = pathX(z) + fl.xOff + Math.sin(tk * fl.speed * 1.3 + fl.phase) * 0.95;
            const y = pathY(z) + fl.yOff + Math.cos(tk * fl.speed + fl.phase * 1.4) * 0.65;
            trail.push({ x, y, z });
          }
          const flicker = 0.30 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.9 + fl.phase));
          draw.strokePath3D(trail, {
            color: fl.isAccent ? palette.accent : palette.ink,
            width: fl.isAccent ? 1.8 : 1.35,
            alpha: flicker * pFlies * fade,
            taper: true,
            glow: 9,
            fogStart: 45,
            fogEnd: 165,
          });
        }
      }

      // ------------------------------------------------------------------
      // 6. 36 True 3D Swaying Segmented Bamboo Stalks + Nodal Rings + Leaf Sprigs
      // ------------------------------------------------------------------
      const pBamboo = stageProgress(enter, 0.16, 0.84, draw.easeOutCubic);
      if (pBamboo > 0.002) {
        const pLeaves = stageProgress(enter, 0.36, 0.96, draw.easeOutCubic);
        for (let i = 0; i < bambooStalks.length; i++) {
          const st = bambooStalks[i];
          const distToCam = Math.hypot(st.x - camPos.x, st.baseY + 5 - camPos.y, st.z - camPos.z);
          const swayX = Math.sin(t * 0.95 + st.phase) * 0.72 + Math.sin(t * 0.42 + st.z * 0.12) * 0.35;
          const swayZ = Math.cos(t * 0.82 + st.phase * 1.3) * 0.48;

          const nodes = [];
          for (let s = 0; s <= st.segs; s++) {
            const frac = s / st.segs;
            const bendW = frac * frac;
            nodes.push({
              x: st.x + st.leanX * frac + swayX * bendW,
              y: st.baseY + st.height * frac,
              z: st.z + st.leanZ * frac + swayZ * bendW,
            });
          }

          const isClose = distToCam < 36;
          const stalkColor = isClose ? palette.ink : palette.secondary;
          const stalkAlpha = (isClose ? 0.66 : 0.42) * fade;

          // Segmented 3D Bamboo Culm
          draw.strokePath3D(nodes, {
            color: stalkColor,
            width: st.thickness,
            alpha: stalkAlpha,
            progress: pBamboo,
            taper: false,
            dryBrush: isClose,
            fogStart: 38,
            fogEnd: 155,
          });

          // Crisp 3D Nodal Ring Ticks at joints (full detail on close stalks, lean on far stalks)
          const visibleNodes = Math.floor(pBamboo * st.segs);
          const tickStride = isClose ? 2 : 3;
          for (let n = 1; n < visibleNodes; n += tickStride) {
            const nd = nodes[n];
            const halfTick = 0.25;
            draw.line3D(
              { x: nd.x - halfTick, y: nd.y, z: nd.z - halfTick * 0.4 },
              { x: nd.x + halfTick, y: nd.y, z: nd.z + halfTick * 0.4 },
              {
                color: palette.ink,
                width: 1.15,
                alpha: stalkAlpha * 0.9,
                taper: true,
                fogStart: 38,
                fogEnd: 155,
              }
            );
          }

          // Radiating 3D Calligraphic Bamboo Leaf Sprigs
          if (pLeaves > 0.01 && st.leaves.length > 0) {
            const maxGroups = isClose ? 2 : 1;
            for (let l = 0; l < Math.min(maxGroups, st.leaves.length); l++) {
              const grp = st.leaves[l];
              if (grp.node >= nodes.length) continue;
              const origin = nodes[grp.node];
              const flutter = Math.sin(t * 2.15 + st.phase + l) * 0.14;

              for (let k = 0; k < Math.min(2, grp.cluster.length); k++) {
                const lf = grp.cluster[k];
                const az = lf.az + flutter;
                const tip = {
                  x: origin.x + Math.cos(az) * lf.len,
                  y: origin.y - lf.droop + Math.sin(t * 1.9 + l + k) * 0.08,
                  z: origin.z + Math.sin(az) * lf.len,
                };
                const mid = {
                  x: localLerp(origin.x, tip.x, 0.52),
                  y: localLerp(origin.y, tip.y, 0.34) + 0.16,
                  z: localLerp(origin.z, tip.z, 0.52),
                };
                draw.strokePath3D([origin, mid, tip], {
                  color: stalkColor,
                  width: 1.25,
                  alpha: stalkAlpha * 0.86 * pLeaves,
                  progress: pLeaves,
                  taper: true,
                  fogStart: 38,
                  fogEnd: 155,
                });
              }
            }
          }
        }
      }
    },
  };
}

/* ========================================================================== *
 * CHAPTER 3 — AMAOTO (雨音): 3D Kyoto Rain Sanctuary, Five-Story Pagoda,
 *             5 Volumetric Chōchin Lanterns, 3D Rain Curtain & Twin 3D Koi
 * ========================================================================== */
function createAmaotoScene() {
  const rand = mulberry32(3097);

  const POND_Y = -3.5;

  // 6 True 3D Volumetric Chōchin Paper Lanterns: 3 lined gracefully along the receding left
  // cedar engawa veranda eaves + 3 suspended over the sanctuary pond framing the pagoda!
  const lanterns = [
    { x: -7.4, y: 2.35, z: -4.2, rx: 1.24, ry: 1.62, cordTopY: 6.4, phase: 0.2 },
    { x: -7.4, y: 2.75, z: -11.4, rx: 1.18, ry: 1.54, cordTopY: 6.4, phase: 1.5 },
    { x: -7.4, y: 3.10, z: -18.8, rx: 1.10, ry: 1.46, cordTopY: 6.4, phase: 2.8 },
    { x: -1.4, y: 3.25, z: -10.8, rx: 1.22, ry: 1.62, cordTopY: 12.6, phase: 0.9 },
    { x: 2.2, y: 4.35, z: -15.6, rx: 1.12, ry: 1.50, cordTopY: 13.0, phase: 3.6 },
    { x: 17.8, y: 3.45, z: -13.4, rx: 1.06, ry: 1.46, cordTopY: 12.4, phase: 4.7 },
  ];

  // Sculpted 3D Weeping Willow (Yanagi) cascading vine-fronds framing foreground-left & right bank
  const willowFronds = [
    // Left upper eave weeping willow boughs
    ...Array.from({ length: 11 }, (_, i) => ({
      x: -10.5 + i * 0.95 + (rand() - 0.5) * 0.55,
      yTop: 8.8 + Math.sin(i * 0.7) * 1.4,
      z: -1.2 - i * 1.35 + (rand() - 0.5) * 1.2,
      len: 4.4 + rand() * 3.6,
      phase: rand() * TAU,
      warmLit: i % 3 === 0,
    })),
    // Right shoreline weeping willow draping gracefully toward the pond
    ...Array.from({ length: 11 }, (_, i) => ({
      x: 16.5 + (rand() - 0.5) * 5.2,
      yTop: 6.8 + rand() * 3.2,
      z: -8.5 - i * 1.25 + (rand() - 0.5) * 1.4,
      len: 4.2 + rand() * 3.8,
      phase: rand() * TAU,
      warmLit: i % 2 === 0,
    })),
  ];

  // 125 True 3D Volumetric Falling Rain Streaks filling full 3D orbital volume x: -30..36, z: -40..+10
  const raindrops = Array.from({ length: 125 }, () => ({
    x: -30 + rand() * 66,
    z: -40 + rand() * 50,
    yPhase: rand(),
    speed: 0.48 + rand() * 0.42,
    len: 1.95 + rand() * 1.95,
    warmLit: rand() < 0.28,
  }));

  // 16 Ambient 3D Expanding Concentric Raindrop Ripples on y = -3.5
  const ambientRipples = Array.from({ length: 16 }, (_, i) => ({
    x: -14 + rand() * 32,
    z: -26 + rand() * 26,
    phase: i / 16 + rand() * 0.06,
    speed: 0.26 + rand() * 0.16,
    maxR: 1.55 + rand() * 2.05,
    gold: rand() < 0.42,
  }));

  // Subtle horizontal 3D pond water-shimmer lines
  const waterShimmers = Array.from({ length: 14 }, () => ({
    x: -18 + rand() * 40,
    z: -28 + rand() * 28,
    halfLen: 1.6 + rand() * 3.4,
    phase: rand() * TAU,
    gold: rand() < 0.35,
  }));

  // Twin 3D Calligraphic Koi descriptors (bolder luminous silhouettes inside concentric ripples)
  const koiSpecs = [
    {
      isVermilion: true,
      cx: 4.0,
      cz: -12.6,
      rx: 5.6,
      rz: 4.6,
      yBase: POND_Y - 0.22,
      speed: 0.34,
      phase: 0.35,
      size: 1.32,
    },
    {
      isVermilion: false,
      cx: 2.6,
      cz: -14.8,
      rx: 6.2,
      rz: 4.9,
      yBase: POND_Y - 0.28,
      speed: 0.30,
      phase: Math.PI + 0.55,
      size: 1.20,
    },
  ];

  // Smooth analytic 3D figure-eight (Lissajous) swim path for each koi
  function evalKoiPath3D(koi, timeVal) {
    const u = timeVal * koi.speed + koi.phase;
    return {
      x: koi.cx + Math.sin(u) * koi.rx,
      y: koi.yBase + Math.sin(u * 2.0) * 0.11,
      z: koi.cz + Math.sin(u * 2.0) * koi.rz * 0.58 + Math.cos(u * 0.7) * koi.rz * 0.26,
    };
  }

  function drawKoi3D(koi, t, pKoi, fade, palette, draw) {
    const spineCount = 15;
    const dtStep = 0.145 * koi.size;
    const rawPts = new Array(spineCount);
    for (let i = 0; i < spineCount; i++) {
      rawPts[i] = evalKoiPath3D(koi, t - i * dtStep);
    }

    // Add lateral S-swim propulsion wave along XZ perpendicular so the koi glides organically
    const spine = new Array(spineCount);
    const frames = new Array(spineCount);
    for (let i = 0; i < spineCount; i++) {
      const p = rawPts[i];
      const pPrev = rawPts[Math.max(0, i - 1)];
      const pNext = rawPts[Math.min(spineCount - 1, i + 1)];
      const fx = pPrev.x - pNext.x;
      const fz = pPrev.z - pNext.z;
      const fLen = Math.hypot(fx, fz) || 1;
      const dirX = fx / fLen;
      const dirZ = fz / fLen;
      const nx = -dirZ;
      const nz = dirX;

      const frac = i / (spineCount - 1);
      const waveAmp = Math.pow(frac, 1.55) * 0.36 * koi.size;
      const wave = Math.sin(t * 5.6 - i * 0.54 + koi.phase) * waveAmp;
      const archY = Math.sin(frac * Math.PI) * 0.14 * koi.size;

      spine[i] = {
        x: p.x + nx * wave,
        y: p.y + archY,
        z: p.z + nz * wave,
      };
      frames[i] = { fx: dirX, fz: dirZ, nx, nz };
    }

    const bodyWidthProfile = (frac) => {
      if (frac < 0.24) return Math.sin((frac / 0.24) * Math.PI * 0.5);
      return Math.pow(1 - (frac - 0.24) / 0.76, 1.38);
    };

    const maxHalfW = 0.56 * koi.size;
    const leftSide = [];
    const rightSide = [];
    const dorsalCrest = [];
    for (let i = 0; i < spineCount; i++) {
      const p = spine[i];
      const fr = frames[i];
      const frac = i / (spineCount - 1);
      const hw = bodyWidthProfile(frac) * maxHalfW;
      leftSide.push({ x: p.x + fr.nx * hw, y: p.y - 0.04, z: p.z + fr.nz * hw });
      rightSide.push({ x: p.x - fr.nx * hw, y: p.y - 0.04, z: p.z - fr.nz * hw });
      if (i >= 3 && i <= 10) {
        const crestH = Math.sin(((i - 3) / 7) * Math.PI) * 0.32 * koi.size;
        const finSway = Math.sin(t * 5.6 - i * 0.6 + koi.phase) * 0.09;
        dorsalCrest.push({
          x: p.x + fr.nx * finSway,
          y: p.y + crestH,
          z: p.z + fr.nz * finSway,
        });
      }
    }

    const primaryColor = koi.isVermilion ? palette.secondary : palette.ink;
    const accentColor = palette.accent;
    const koiAlpha = pKoi * fade;

    // 3D V-wake ripples trailing on the water plane y = POND_Y right above the koi
    const wNode = spine[3];
    const wF = frames[3];
    for (let side = -1; side <= 1; side += 2) {
      const wakePts = [];
      for (let k = 0; k <= 5; k++) {
        const back = k * 0.72 * koi.size;
        const spread = maxHalfW * 1.25 + k * 0.42 * koi.size;
        wakePts.push({
          x: wNode.x - wF.fx * back + wF.nx * spread * side,
          y: POND_Y + 0.02,
          z: wNode.z - wF.fz * back + wF.nz * spread * side,
        });
      }
      draw.strokePath3D(wakePts, {
        color: palette.ink,
        width: 1.0,
        alpha: 0.22 * koiAlpha,
        taper: true,
        fogStart: 36,
        fogEnd: 135,
      });
    }

    // Sweeping 3D Pectoral Fin Fan Rays (3 calligraphic lines each side dipping gently downward)
    const sh = spine[3];
    const shF = frames[3];
    const finFlutter = Math.sin(t * 4.4 + koi.phase) * 0.18;
    for (let side = -1; side <= 1; side += 2) {
      for (let ray = 0; ray < 3; ray++) {
        const base = {
          x: sh.x + shF.nx * maxHalfW * 0.76 * side,
          y: sh.y - 0.05,
          z: sh.z + shF.nz * maxHalfW * 0.76 * side,
        };
        const finLen = maxHalfW * (2.25 - ray * 0.36);
        const sweepBack = 0.62 + ray * 0.24 + finFlutter * side;
        const mid = {
          x: base.x + (shF.nx * side * 0.94 - shF.fx * 0.38) * finLen * 0.55,
          y: base.y - 0.10 * koi.size,
          z: base.z + (shF.nz * side * 0.94 - shF.fz * 0.38) * finLen * 0.55,
        };
        const tip = {
          x: base.x + (shF.nx * side * 0.64 - shF.fx * sweepBack) * finLen,
          y: base.y - 0.18 * koi.size,
          z: base.z + (shF.nz * side * 0.64 - shF.fz * sweepBack) * finLen,
        };
        draw.strokePath3D([base, mid, tip], {
          color: ray === 0 ? primaryColor : accentColor,
          width: ray === 0 ? 1.85 : 1.15,
          alpha: (0.76 - ray * 0.16) * koiAlpha,
          taper: true,
          glow: ray === 0 ? 6 : 0,
          fogStart: 38,
          fogEnd: 135,
        });
      }
    }

    // Outer Sculpted 3D Koi Body Contours (Left & Right — bold luminous silhouette!)
    draw.strokePath3D(leftSide, {
      color: primaryColor,
      width: 3.3,
      alpha: 0.98 * koiAlpha,
      progress: pKoi,
      taper: true,
      glow: 14,
      fogStart: 42,
      fogEnd: 150,
    });
    draw.strokePath3D(rightSide, {
      color: primaryColor,
      width: 3.3,
      alpha: 0.98 * koiAlpha,
      progress: pKoi,
      taper: true,
      glow: 14,
      fogStart: 42,
      fogEnd: 150,
    });

    // Luminous Central Dorsal Spine + Raised 3D Dorsal Fin Crest
    draw.strokePath3D(spine, {
      color: accentColor,
      width: 2.15,
      alpha: 0.94 * koiAlpha,
      progress: pKoi,
      taper: true,
      glow: 11,
      fogStart: 42,
      fogEnd: 150,
    });
    draw.strokePath3D(dorsalCrest, {
      color: palette.ink,
      width: 1.55,
      alpha: 0.80 * koiAlpha,
      progress: pKoi,
      taper: true,
      glow: 7,
      fogStart: 42,
      fogEnd: 150,
    });

    // Flowing Twin/Multi-Ribbon 3D Veil Tail (Obire)
    const tailBase = spine[spineCount - 1];
    const tailF = frames[spineCount - 1];
    const tailStreams = [-0.74, -0.34, 0, 0.34, 0.74];
    for (let s = 0; s < tailStreams.length; s++) {
      const spread = tailStreams[s];
      const streamLen = maxHalfW * (s === 0 || s === 4 ? 2.95 : s === 2 ? 2.05 : 2.55);
      const pts = [tailBase];
      for (let k = 1; k <= 5; k++) {
        const frac = k / 5;
        const lagWave =
          Math.sin(t * 5.6 - (spineCount + k * 1.4) * 0.54 + koi.phase) * maxHalfW * 0.45 * frac;
        const back = frac * streamLen;
        const lat = spread * maxHalfW * 1.52 * Math.pow(frac, 0.9) + lagWave;
        const lift = Math.abs(spread) * 0.22 * frac - (s === 2 ? 0.12 * frac : 0);
        pts.push({
          x: tailBase.x - tailF.fx * back + tailF.nx * lat,
          y: tailBase.y + lift,
          z: tailBase.z - tailF.fz * back + tailF.nz * lat,
        });
      }
      draw.strokePath3D(pts, {
        color: Math.abs(spread) > 0.5 ? primaryColor : accentColor,
        width: Math.abs(spread) > 0.5 ? 2.15 : 1.45,
        alpha: (0.92 - Math.abs(spread) * 0.15) * koiAlpha,
        taper: true,
        glow: 10,
        fogStart: 42,
        fogEnd: 150,
      });
    }

    // Delicate 3D Snout Barbels (Koi Whiskers)
    const head = spine[0];
    const headF = frames[0];
    for (let side = -1; side <= 1; side += 2) {
      draw.line3D(
        { x: head.x + headF.nx * 0.12 * side, y: head.y, z: head.z + headF.nz * 0.12 * side },
        {
          x: head.x + (headF.fx * 0.34 + headF.nx * 0.38 * side) * koi.size,
          y: head.y - 0.04,
          z: head.z + (headF.fz * 0.34 + headF.nz * 0.38 * side) * koi.size,
        },
        {
          color: accentColor,
          width: 1.05,
          alpha: 0.72 * koiAlpha,
          taper: true,
          fogStart: 38,
          fogEnd: 135,
        }
      );
    }
  }

  // 8-Keyframe Full-3D Multi-Act Director Spline for Chapter 3 (16s cycle):
  // Lantern gallery glide -> weaving past hanging chōchin -> low pond koi swoop -> wide upward pagoda orbit -> rain sanctuary crane!
  const AMAOTO_TRACK = [
    {
      pos: { x: -4.2, y: 2.8, z: 4.8 },
      target: { x: 4.2, y: 0.4, z: -21.5 },
      roll: -0.015,
      fov: 56,
      shot: 'Lantern Gallery & Willow Glide',
    },
    {
      // Intimate foreground weave right past the glowing chōchin lanterns hanging over the pond!
      pos: { x: -2.6, y: 2.1, z: -4.8 },
      target: { x: 6.4, y: -0.6, z: -22.5 },
      roll: -0.042,
      fov: 60,
      shot: 'Weaving Past Chōchin Lanterns',
    },
    {
      // Dramatic low mirror-pond swoop gliding right above the twin swimming 3D calligraphic koi!
      pos: { x: 8.6, y: -0.35, z: -4.2 },
      target: { x: 3.6, y: -2.4, z: -15.5 },
      roll: -0.028,
      fov: 58,
      shot: 'Mirror-Pond Koi Swoop',
    },
    {
      // Swooping wide east across the rippling pond looking UP at the 5-story pagoda!
      pos: { x: 22.8, y: 1.6, z: -14.8 },
      target: { x: 10.6, y: 2.6, z: -30.0 },
      roll: -0.045,
      fov: 56,
      shot: 'Orbiting the Five-Story Pagoda',
    },
    {
      // Bold ascending 3D pagoda orbit framing all 5 curved roof tiers & golden sōrin spire cleanly!
      pos: { x: 28.5, y: 7.4, z: -18.5 },
      target: { x: 11.8, y: 3.4, z: -31.5 },
      roll: -0.024,
      fov: 56,
      shot: 'Pagoda Eaves in Silver Rain',
    },
    {
      // High eastern aerial return revealing the entire Kyoto rain sanctuary, tea pavilion, koi & lantern row!
      pos: { x: 15.2, y: 11.4, z: -2.2 },
      target: { x: 3.4, y: 0.5, z: -21.5 },
      roll: 0.032,
      fov: 56,
      shot: 'Kyoto Rain Sanctuary Aerial',
    },
    {
      // Sweeping across the glowing upper willow canopy & receding cedar veranda
      pos: { x: -1.8, y: 7.4, z: 2.4 },
      target: { x: 3.8, y: -0.2, z: -20.5 },
      roll: 0.025,
      fov: 56,
      shot: 'Descending Through Rain',
    },
    {
      // Smooth low descent framing the glowing veranda lantern corridor cleanly into Act 1
      pos: { x: -7.6, y: 3.4, z: 5.2 },
      target: { x: 4.0, y: 0.2, z: -21.0 },
      roll: 0.012,
      fov: 56,
      shot: 'Lantern Gallery & Willow Glide',
    },
  ];

  function getDefaultCamera() {
    return {
      pos: { x: -3.2, y: 2.2, z: 3.8 },
      target: { x: 3.6, y: -0.25, z: -20.5 },
      roll: 0,
      fov: 56,
      shot: 'Kyoto Rain Sanctuary',
    };
  }

  function getCinematicCamera(t, enter, reducedMotion) {
    if (reducedMotion) return getDefaultCamera();
    const time = Number.isFinite(t) ? t : 0;
    const u = (time / CINEMATIC_LOOP_SECONDS) % 1;
    const frame = evaluateCameraTrack3D(AMAOTO_TRACK, u, { loop: true });
    frame.pos.y += Math.sin(time * 0.75) * 0.16;
    return frame;
  }

  return {
    id: 'amaoto',
    getDefaultCamera,
    getCinematicCamera,

    init() {
      // Deterministic 3D world — no viewport-dependent reset needed
    },

    render(state) {
      const { width: w, height: h, time, enter, exit, ripples, palette, draw, reducedMotion } = state;
      if (!draw || !palette) return;

      const fade = draw.clamp(1 - (exit || 0), 0, 1);
      if (fade <= 0.002) return;

      const t = reducedMotion ? 0 : time || 0;
      const camPos = getCamPos(draw, getDefaultCamera().pos);

      // ------------------------------------------------------------------
      // 1. Distant 3D Higashiyama Hills, True 3D Five-Story Kyoto Pagoda
      //    & Flanking Main Hall (Hondō) + Lakeside Tea Pavilion (Azumaya)
      // ------------------------------------------------------------------
      const pArch = stageProgress(enter, 0.04, 0.58, draw.easeOutCubic);
      if (pArch > 0.002) {
        // Distant 3D Higashiyama mountain silhouettes behind the sanctuary
        for (let hIdx = 0; hIdx < 2; hIdx++) {
          const hillPts = [];
          const zHill = hIdx === 0 ? -48 : -42;
          for (let i = 0; i <= 28; i++) {
            const u = i / 28;
            const x = localLerp(-44, 48, u);
            const n = draw.fbm(u * 3.4 + 4.2 + hIdx * 1.9, 0.9, 2);
            const y = POND_Y + 0.8 + (n * 0.5 + 0.5) * (hIdx === 0 ? 7.2 : 4.2);
            hillPts.push({ x, y, z: zHill + Math.sin(u * Math.PI) * -4 });
          }
          draw.strokePath3D(hillPts, {
            color: palette.ink,
            width: 1.35,
            alpha: (hIdx === 0 ? 0.22 : 0.16) * fade,
            progress: pArch,
            taper: true,
            fogStart: 60,
            fogEnd: 210,
          });
        }

        // Crisp 3D Far Shoreline Contour along the temple bank
        const shorePts = [];
        for (let i = 0; i <= 24; i++) {
          const u = i / 24;
          const x = localLerp(-34, 38, u);
          const z = -28.8 + Math.sin(u * Math.PI * 3.2) * 1.4;
          shorePts.push({ x, y: POND_Y + 0.04, z });
        }
        draw.strokePath3D(shorePts, {
          color: palette.ink,
          width: 1.4,
          alpha: 0.34 * fade,
          progress: pArch,
          taper: true,
          fogStart: 50,
          fogEnd: 185,
        });

        // 1a. True 3D Five-Story Kyoto Pagoda (Gojū-no-tō) as a Grand Unobstructed Co-Hero at (12.4, -3.5, -32.0)
        const pgX = 12.4;
        const pgZ = -32.0;
        let curY = POND_Y + 0.15;
        const tiers = 5;

        // Stone base podium (Kidan)
        const podR = 3.25;
        draw.polyLine3D(
          [
            { x: pgX - podR, y: POND_Y + 0.1, z: pgZ - podR },
            { x: pgX + podR, y: POND_Y + 0.1, z: pgZ - podR },
            { x: pgX + podR, y: POND_Y + 0.1, z: pgZ + podR },
            { x: pgX - podR, y: POND_Y + 0.1, z: pgZ + podR },
          ],
          {
            color: palette.ink,
            width: 1.85,
            alpha: 0.68 * fade,
            progress: pArch,
            closed: true,
            fogStart: 70,
            fogEnd: 235,
          }
        );

        for (let tier = 0; tier < tiers; tier++) {
          const frac = tier / (tiers - 1);
          const bodyR = localLerp(2.30, 1.22, frac);
          const roofR = localLerp(4.25, 2.52, frac);
          const tierH = localLerp(2.02, 1.42, frac);
          const eaveLift = localLerp(0.68, 0.42, frac);
          const roofY = curY + tierH;
          const roofTopY = roofY + tierH * 0.34;

          const corners = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ];

          // 4 Vertical Corner Timber Pillars + upper body collar
          for (let c = 0; c < 4; c++) {
            const [sx, sz] = corners[c];
            draw.line3D(
              { x: pgX + sx * bodyR, y: curY, z: pgZ + sz * bodyR },
              { x: pgX + sx * bodyR * 0.96, y: roofY - 0.15, z: pgZ + sz * bodyR * 0.96 },
              {
                color: palette.ink,
                width: 1.75,
                alpha: 0.78 * fade,
                progress: pArch,
                fogStart: 70,
                fogEnd: 235,
              }
            );
          }

          // 4 True 3D Curved Upturned Roof Eave Edges + 4 Diagonal Hip Ridges + Twin Rafters
          const eaveCorners = corners.map(([sx, sz]) => ({
            x: pgX + sx * roofR,
            y: roofY + eaveLift,
            z: pgZ + sz * roofR,
          }));
          const topCorners = corners.map(([sx, sz]) => ({
            x: pgX + sx * bodyR * 0.92,
            y: roofTopY,
            z: pgZ + sz * bodyR * 0.92,
          }));

          for (let e = 0; e < 4; e++) {
            const cA = eaveCorners[e];
            const cB = eaveCorners[(e + 1) % 4];
            // Graceful sag in the middle between the two upturned corners (authentic Japanese sori!)
            const mid = {
              x: (cA.x + cB.x) * 0.5,
              y: roofY - 0.08,
              z: (cA.z + cB.z) * 0.5,
            };
            const q1 = {
              x: localLerp(cA.x, cB.x, 0.25),
              y: roofY + eaveLift * 0.22,
              z: localLerp(cA.z, cB.z, 0.25),
            };
            const q3 = {
              x: localLerp(cA.x, cB.x, 0.75),
              y: roofY + eaveLift * 0.22,
              z: localLerp(cA.z, cB.z, 0.75),
            };
            draw.strokePath3D([cA, q1, mid, q3, cB], {
              color: palette.ink,
              width: 2.45,
              alpha: 0.92 * fade,
              progress: pArch,
              taper: true,
              glow: 5,
              fogStart: 70,
              fogEnd: 235,
            });

            // Diagonal curving hip ridge from upper core down & out to upturned roof corner
            const tC = topCorners[e];
            const hipMid = {
              x: localLerp(tC.x, cA.x, 0.54),
              y: localLerp(tC.y, cA.y, 0.62) - 0.14,
              z: localLerp(tC.z, cA.z, 0.54),
            };
            draw.strokePath3D([tC, hipMid, cA], {
              color: palette.ink,
              width: 1.75,
              alpha: 0.80 * fade,
              progress: pArch,
              taper: true,
              fogStart: 70,
              fogEnd: 235,
            });

            // Twin intermediate roof-slope rafter ribs descending from upper cornice to eave
            const tNext = topCorners[(e + 1) % 4];
            for (const rf of [0.33, 0.67]) {
              draw.line3D(
                {
                  x: localLerp(tC.x, tNext.x, rf),
                  y: roofTopY,
                  z: localLerp(tC.z, tNext.z, rf),
                },
                {
                  x: localLerp(cA.x, cB.x, rf),
                  y: roofY + eaveLift * 0.16,
                  z: localLerp(cA.z, cB.z, rf),
                },
                {
                  color: palette.ink,
                  width: 1.05,
                  alpha: 0.54 * fade,
                  progress: pArch,
                  fogStart: 70,
                  fogEnd: 235,
                }
              );
            }

            // Delicate golden hanging wind-bells (Fūrin) on lower 3 tiers
            if (tier < 3) {
              draw.line3D(
                { x: cA.x, y: cA.y - 0.04, z: cA.z },
                { x: cA.x, y: cA.y - 0.56, z: cA.z },
                {
                  color: palette.accent,
                  width: 1.3,
                  alpha: 0.72 * pArch * fade,
                  glow: 5,
                  fogStart: 70,
                  fogEnd: 235,
                }
              );
            }
          }

          // Architectural timber gallery band encircling each pagoda story
          draw.polyLine3D(
            corners.map(([sx, sz]) => ({
              x: pgX + sx * bodyR * 1.08,
              y: curY + tierH * 0.68,
              z: pgZ + sz * bodyR * 1.08,
            })),
            {
              color: palette.ink,
              width: 1.25,
              alpha: 0.58 * fade,
              progress: pArch,
              closed: true,
              fogStart: 70,
              fogEnd: 235,
            }
          );

          // Warm inner sanctuary glow bars on lower 3 stories
          if (tier < 3) {
            draw.line3D(
              { x: pgX - bodyR * 0.58, y: curY + tierH * 0.44, z: pgZ + bodyR + 0.05 },
              { x: pgX + bodyR * 0.58, y: curY + tierH * 0.44, z: pgZ + bodyR + 0.05 },
              {
                color: palette.accent,
                width: 1.75,
                alpha: 0.58 * pArch * fade,
                glow: 9,
                fogStart: 70,
                fogEnd: 235,
              }
            );
          }

          curY = roofTopY;
        }

        // Crowning 3D Sōrin Finial Spire + 6 Horizontal Golden Dew-Basin Rings
        const spireTopY = curY + 3.4;
        draw.line3D(
          { x: pgX, y: curY - 0.2, z: pgZ },
          { x: pgX, y: spireTopY, z: pgZ },
          {
            color: palette.ink,
            width: 2.35,
            alpha: 0.92 * fade,
            progress: pArch,
            taper: true,
            glow: 6,
            fogStart: 70,
            fogEnd: 235,
          }
        );
        for (let r = 0; r < 6; r++) {
          const ry = curY + 0.45 + r * 0.42;
          const rr = 0.56 - r * 0.06;
          draw.arc3D({ x: pgX, y: ry, z: pgZ }, rr, 'xz', 0, TAU, {
            color: r % 2 === 0 ? palette.accent : palette.ink,
            width: 1.35,
            alpha: 0.72 * pArch * fade,
            closed: true,
            taper: false,
            segments: 14,
            fogStart: 70,
            fogEnd: 235,
          });
        }

        // 1b. Flanking 3D Kyoto Main Hall (Hondō) to the left of pagoda at (-5.2, -3.5, -34)
        const hX = -5.2;
        const hZ = -34.2;
        const hW = 5.4;
        const hD = 3.4;
        const hWallH = 2.6;
        const hRidgeY = POND_Y + 5.3;
        const hEaveY = POND_Y + hWallH + 0.55;

        // Main roof ridge beam & front/back upturned eave sweeps
        const ridgeL = { x: hX - hW * 0.55, y: hRidgeY, z: hZ };
        const ridgeR = { x: hX + hW * 0.55, y: hRidgeY, z: hZ };
        draw.line3D(ridgeL, ridgeR, {
          color: palette.ink,
          width: 2.2,
          alpha: 0.66 * fade,
          progress: pArch,
          fogStart: 62,
          fogEnd: 215,
        });

        for (let sideZ = -1; sideZ <= 1; sideZ += 2) {
          const ez = hZ + sideZ * (hD + 0.9);
          const eL = { x: hX - hW - 1.1, y: hEaveY + 0.65, z: ez };
          const eMid = { x: hX, y: hEaveY - 0.1, z: ez };
          const eR = { x: hX + hW + 1.1, y: hEaveY + 0.65, z: ez };
          draw.strokePath3D([eL, eMid, eR], {
            color: palette.ink,
            width: 2.0,
            alpha: 0.64 * fade,
            progress: pArch,
            taper: true,
            fogStart: 62,
            fogEnd: 215,
          });
          // Hip curves connecting ridge ends to eave corners
          draw.strokePath3D(
            [ridgeL, { x: localLerp(ridgeL.x, eL.x, 0.5), y: localLerp(ridgeL.y, eL.y, 0.6), z: localLerp(hZ, ez, 0.5) }, eL],
            { color: palette.ink, width: 1.5, alpha: 0.52 * fade, progress: pArch, fogStart: 62, fogEnd: 215 }
          );
          draw.strokePath3D(
            [ridgeR, { x: localLerp(ridgeR.x, eR.x, 0.5), y: localLerp(ridgeR.y, eR.y, 0.6), z: localLerp(hZ, ez, 0.5) }, eR],
            { color: palette.ink, width: 1.5, alpha: 0.52 * fade, progress: pArch, fogStart: 62, fogEnd: 215 }
          );
        }
        // Side eave connectors & front gallery columns
        draw.line3D(
          { x: hX - hW - 1.1, y: hEaveY + 0.65, z: hZ - hD - 0.9 },
          { x: hX - hW - 1.1, y: hEaveY + 0.65, z: hZ + hD + 0.9 },
          { color: palette.ink, width: 1.5, alpha: 0.50 * fade, progress: pArch, fogStart: 62, fogEnd: 215 }
        );
        draw.line3D(
          { x: hX + hW + 1.1, y: hEaveY + 0.65, z: hZ - hD - 0.9 },
          { x: hX + hW + 1.1, y: hEaveY + 0.65, z: hZ + hD + 0.9 },
          { color: palette.ink, width: 1.5, alpha: 0.50 * fade, progress: pArch, fogStart: 62, fogEnd: 215 }
        );
        for (let p = -2; p <= 2; p++) {
          const px = hX + p * 2.2;
          draw.line3D(
            { x: px, y: POND_Y + 0.1, z: hZ + hD },
            { x: px, y: hEaveY - 0.1, z: hZ + hD },
            { color: palette.ink, width: 1.25, alpha: 0.42 * pArch * fade, fogStart: 62, fogEnd: 215 }
          );
        }

        // 1c. Right-side 3D Lakeside Tea Pavilion (Azumaya) at (22.6, -3.5, -31.8)
        const aX = 22.6;
        const aZ = -31.8;
        const aBodyR = 2.1;
        const aRoofR = 3.4;
        const aEaveY = POND_Y + 2.75;
        const aPeak = { x: aX, y: POND_Y + 4.95, z: aZ };
        const aCorners = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ];
        for (let c = 0; c < 4; c++) {
          const [sx, sz] = aCorners[c];
          const [nx, nz] = aCorners[(c + 1) % 4];
          const pCorner = { x: aX + sx * aRoofR, y: aEaveY + 0.52, z: aZ + sz * aRoofR };
          const nCorner = { x: aX + nx * aRoofR, y: aEaveY + 0.52, z: aZ + nz * aRoofR };

          // Pavilion pillar
          draw.line3D(
            { x: aX + sx * aBodyR, y: POND_Y + 0.1, z: aZ + sz * aBodyR },
            { x: aX + sx * aBodyR, y: aEaveY, z: aZ + sz * aBodyR },
            { color: palette.ink, width: 1.35, alpha: 0.46 * pArch * fade, fogStart: 58, fogEnd: 205 }
          );
          // Curved eave edge
          draw.strokePath3D(
            [pCorner, { x: (pCorner.x + nCorner.x) * 0.5, y: aEaveY - 0.08, z: (pCorner.z + nCorner.z) * 0.5 }, nCorner],
            { color: palette.ink, width: 1.85, alpha: 0.60 * fade, progress: pArch, taper: true, fogStart: 58, fogEnd: 205 }
          );
          // Pyramidal curving hip ridge to apex
          draw.strokePath3D(
            [aPeak, { x: localLerp(aPeak.x, pCorner.x, 0.55), y: localLerp(aPeak.y, pCorner.y, 0.62) - 0.12, z: localLerp(aPeak.z, pCorner.z, 0.55) }, pCorner],
            { color: palette.ink, width: 1.4, alpha: 0.52 * fade, progress: pArch, fogStart: 58, fogEnd: 205 }
          );
        }
        // Warm glowing shoji window accent inside the lakeside tea pavilion
        draw.line3D(
          { x: aX - 1.15, y: POND_Y + 1.35, z: aZ + aBodyR + 0.05 },
          { x: aX + 1.15, y: POND_Y + 1.35, z: aZ + aBodyR + 0.05 },
          { color: palette.accent, width: 1.8, alpha: 0.54 * pArch * fade, glow: 8, fogStart: 58, fogEnd: 205 }
        );

        // Shimmering 3D Pagoda Water Reflection Stripes on y = POND_Y
        for (let rf = 0; rf < 7; rf++) {
          const rz = pgZ + 5.8 + rf * 2.1;
          const rw = (3.4 - rf * 0.36);
          const shim = Math.sin(t * 2.1 + rf * 1.3) * 0.36;
          draw.line3D(
            { x: pgX - rw + shim, y: POND_Y + 0.01, z: rz },
            { x: pgX + rw + shim, y: POND_Y + 0.01, z: rz },
            {
              color: palette.ink,
              width: 1.35,
              alpha: (0.26 - rf * 0.028) * pArch * fade,
              taper: true,
              fogStart: 48,
              fogEnd: 175,
            }
          );
        }

        // 1d. Receding 3D Cedar Temple Veranda Gallery (Engawa) framing the left bank
        //     from which the golden Chōchin lanterns hang in deep perspective!
        const engX = -7.4;
        const engBackX = -10.8;
        const engZ0 = 1.5;
        const engZ1 = -24.5;
        const engEaveY = 6.4;
        const engRoofTopY = 8.2;
        const engDeckY = POND_Y + 1.05;
        const engRailY = engDeckY + 1.15;

        // Sweeping perspective eaves beam, fascia, ridge, veranda deck & balustrade rails
        draw.line3D({ x: engX, y: engEaveY, z: engZ0 }, { x: engX, y: engEaveY, z: engZ1 }, {
          color: palette.ink, width: 2.2, alpha: 0.72 * fade, progress: pArch, fogStart: 46, fogEnd: 165,
        });
        draw.line3D({ x: engBackX, y: engRoofTopY, z: engZ0 }, { x: engBackX, y: engRoofTopY, z: engZ1 }, {
          color: palette.ink, width: 1.65, alpha: 0.50 * fade, progress: pArch, fogStart: 46, fogEnd: 165,
        });
        draw.line3D({ x: engX - 0.5, y: engDeckY, z: engZ0 }, { x: engX - 0.5, y: engDeckY, z: engZ1 }, {
          color: palette.ink, width: 1.85, alpha: 0.62 * fade, progress: pArch, fogStart: 46, fogEnd: 165,
        });
        draw.line3D({ x: engX - 0.5, y: engRailY, z: engZ0 }, { x: engX - 0.5, y: engRailY, z: engZ1 }, {
          color: palette.accent, width: 1.25, alpha: 0.46 * fade, progress: pArch, fogStart: 46, fogEnd: 165,
        });

        // Cedar veranda columns & cantilevered roof rafters creating unmistakable 3D corridor parallax!
        const bayCount = 5;
        for (let b = 0; b <= bayCount; b++) {
          const bz = localLerp(engZ0 - 1.2, engZ1 + 1.2, b / bayCount);
          // Supporting timber column down to water-edge stones
          draw.line3D({ x: engX - 0.6, y: POND_Y + 0.05, z: bz }, { x: engX - 0.6, y: engEaveY, z: bz }, {
            color: palette.ink, width: 1.55, alpha: 0.54 * pArch * fade, fogStart: 46, fogEnd: 165,
          });
          // Sloped roof rafter rib jutting outward over the lanterns
          draw.line3D({ x: engBackX, y: engRoofTopY, z: bz }, { x: engX + 0.45, y: engEaveY - 0.12, z: bz }, {
            color: palette.ink, width: 1.25, alpha: 0.48 * pArch * fade, fogStart: 46, fogEnd: 165,
          });
        }
      }

      // ------------------------------------------------------------------
      // 1.5. Sculpted 3D Weeping Willow (Yanagi) Swaying Fronds & Leaves
      //      (Foreground & Midground 3D Parallax Framing!)
      // ------------------------------------------------------------------
      const pWillow = stageProgress(enter, 0.18, 0.78, draw.easeOutCubic);
      if (pWillow > 0.005) {
        for (let wIdx = 0; wIdx < willowFronds.length; wIdx++) {
          const wf = willowFronds[wIdx];
          const swayX = Math.sin(t * 1.15 + wf.phase) * 0.65;
          const swayZ = Math.cos(t * 0.92 + wf.phase * 1.2) * 0.42;
          const vinePts = [];
          const segs = 5;
          for (let s = 0; s <= segs; s++) {
            const frac = s / segs;
            const bend = frac * frac;
            vinePts.push({
              x: wf.x + swayX * bend + Math.sin(frac * 3.0 + wf.phase) * 0.14,
              y: wf.yTop - wf.len * frac,
              z: wf.z + swayZ * bend,
            });
          }
          const col = wf.warmLit ? palette.accent : palette.ink;
          draw.strokePath3D(vinePts, {
            color: col,
            width: wf.warmLit ? 1.3 : 1.05,
            alpha: (wf.warmLit ? 0.54 : 0.40) * pWillow * fade,
            progress: pWillow,
            taper: true,
            fogStart: 36,
            fogEnd: 140,
          });
          // Delicate paired lanceolate willow leaves along each hanging vine
          for (let s = 1; s < segs; s++) {
            const pt = vinePts[s];
            const side = (s + wIdx) % 2 === 0 ? 1 : -1;
            draw.line3D(
              pt,
              {
                x: pt.x + side * 0.48 + swayX * 0.15,
                y: pt.y - 0.44,
                z: pt.z + side * 0.24,
              },
              {
                color: col,
                width: 0.95,
                alpha: (wf.warmLit ? 0.48 : 0.34) * pWillow * fade,
                taper: true,
                fogStart: 32,
                fogEnd: 125,
              }
            );
          }
        }
      }

      // ------------------------------------------------------------------
      // 2. 6 True 3D Volumetric Hanging Chōchin Paper Lanterns
      //    (Meridian Ribs, Horizontal Hoops, Glowing Core, Caps, Tassels)
      // ------------------------------------------------------------------
      const pLanterns = stageProgress(enter, 0.12, 0.72, draw.easeOutCubic);
      if (pLanterns > 0.002) {
        for (let i = 0; i < lanterns.length; i++) {
          const ln = lanterns[i];
          const swayX = Math.sin(t * 0.92 + ln.phase) * 0.075;
          const swayZ = Math.cos(t * 0.76 + ln.phase * 1.4) * 0.045;

          const anchor = { x: ln.x, y: ln.cordTopY, z: ln.z };
          const cordLen = ln.cordTopY - (ln.y + ln.ry);

          // Local 3D pendulum axis pointing down from ceiling anchor
          const down = vNorm({ x: swayX, y: -1, z: swayZ });
          const uAxis = vNorm(vCross({ x: 0, y: 0, z: 1 }, down));
          const vAxis = vNorm(vCross(down, uAxis));

          const topCapCenter = {
            x: anchor.x + down.x * cordLen,
            y: anchor.y + down.y * cordLen,
            z: anchor.z + down.z * cordLen,
          };
          const center = {
            x: anchor.x + down.x * (cordLen + ln.ry),
            y: anchor.y + down.y * (cordLen + ln.ry),
            z: anchor.z + down.z * (cordLen + ln.ry),
          };
          const botCapCenter = {
            x: anchor.x + down.x * (cordLen + ln.ry * 2),
            y: anchor.y + down.y * (cordLen + ln.ry * 2),
            z: anchor.z + down.z * (cordLen + ln.ry * 2),
          };

          const toLantern3D = (lx, ly, lz) => ({
            x: center.x + uAxis.x * lx + down.x * ly + vAxis.x * lz,
            y: center.y + uAxis.y * lx + down.y * ly + vAxis.y * lz,
            z: center.z + uAxis.z * lx + down.z * ly + vAxis.z * lz,
          });

          const flicker = 0.86 + 0.14 * Math.sin(t * 4.1 + ln.phase * 2.2);
          const hoopBasis = { u: uAxis, v: vAxis };

          // 2a. Long ceiling suspension cord
          draw.line3D(anchor, topCapCenter, {
            color: palette.ink,
            width: 1.35,
            alpha: 0.62 * fade,
            progress: pLanterns,
            fogStart: 42,
            fogEnd: 150,
          });

          // 2b. Warm glowing inner candle-core filament strokes
          draw.line3D(toLantern3D(0, -ln.ry * 0.64, 0), toLantern3D(0, ln.ry * 0.64, 0), {
            color: palette.accent,
            width: 4.8,
            alpha: 0.36 * flicker * fade,
            progress: pLanterns,
            taper: true,
            glow: 16,
            fogStart: 48,
            fogEnd: 165,
          });
          draw.line3D(toLantern3D(0, -ln.ry * 0.36, 0), toLantern3D(0, ln.ry * 0.36, 0), {
            color: palette.ink,
            width: 1.9,
            alpha: 0.88 * flicker * fade,
            progress: pLanterns,
            taper: true,
            glow: 12,
            fogStart: 48,
            fogEnd: 165,
          });

          // 2c. Horizontal True 3D Wire Hoops (7 on hero lanterns, 5 on far lanterns)
          const isHeroLantern = i < 3;
          const hoopCount = isHeroLantern ? 7 : 5;
          for (let hp = 1; hp <= hoopCount; hp++) {
            const v = -0.80 + (hp / (hoopCount + 1)) * 1.60;
            const hr = ln.rx * Math.sqrt(Math.max(0.08, 1 - v * v * 0.80));
            const hCenter = toLantern3D(0, v * ln.ry, 0);
            draw.arc3D(hCenter, hr, hoopBasis, 0, TAU, {
              color: palette.accent,
              width: 1.15,
              alpha: 0.58 * flicker * fade,
              progress: pLanterns,
              closed: true,
              taper: false,
              segments: 20,
              fogStart: 48,
              fogEnd: 165,
            });
          }

          // 2d. True 3D Curved Meridian Ribs (10 on hero lanterns, 8 on far lanterns)
          const meridianCount = isHeroLantern ? 10 : 8;
          for (let m = 0; m < meridianCount; m++) {
            const az = (m / meridianCount) * TAU;
            const ca = Math.cos(az);
            const sa = Math.sin(az);
            const ribPts = [];
            const ribSegs = 12;
            for (let s = 0; s <= ribSegs; s++) {
              const phi = -Math.PI * 0.47 + (s / ribSegs) * Math.PI * 0.94;
              const rSlice = ln.rx * Math.pow(Math.max(0.02, Math.cos(phi)), 0.72);
              const ly = Math.sin(phi) * ln.ry;
              ribPts.push(toLantern3D(ca * rSlice, ly, sa * rSlice));
            }
            draw.strokePath3D(ribPts, {
              color: palette.accent,
              width: m % 2 === 0 ? 1.85 : 1.2,
              alpha: (m % 2 === 0 ? 0.90 : 0.62) * flicker * fade,
              progress: pLanterns,
              taper: true,
              glow: m % 2 === 0 ? 9 : 4,
              fogStart: 48,
              fogEnd: 165,
            });
          }

          // Hanging wire bail arch above top wooden cap
          draw.arc3D(
            toLantern3D(0, -ln.ry * 0.98, 0),
            ln.rx * 0.34,
            { u: uAxis, v: { x: -down.x, y: -down.y, z: -down.z } },
            0,
            Math.PI,
            {
              color: palette.accent,
              width: 1.35,
              alpha: 0.80 * fade,
              progress: pLanterns,
              taper: false,
              segments: 12,
              fogStart: 48,
              fogEnd: 165,
            }
          );

          // 2e. Top & Bottom Lacquered Wood Rim Cap Rings
          draw.arc3D(toLantern3D(0, -ln.ry * 0.96, 0), ln.rx * 0.50, hoopBasis, 0, TAU, {
            color: palette.ink,
            width: 2.4,
            alpha: 0.88 * fade,
            progress: pLanterns,
            closed: true,
            taper: false,
            segments: 16,
            fogStart: 48,
            fogEnd: 165,
          });
          draw.arc3D(toLantern3D(0, ln.ry * 0.96, 0), ln.rx * 0.46, hoopBasis, 0, TAU, {
            color: palette.ink,
            width: 2.2,
            alpha: 0.88 * fade,
            progress: pLanterns,
            closed: true,
            taper: false,
            segments: 16,
            fogStart: 48,
            fogEnd: 165,
          });

          // 2f. Swaying 3D Vermilion & Gold Tassel Lines hanging below lantern
          const tasselLen = ln.ry * 0.86;
          const tSwayX = Math.sin(t * 1.55 + ln.phase - 0.7) * 0.32 + swayX * 2.2;
          const tSwayZ = Math.cos(t * 1.35 + ln.phase - 0.4) * 0.22 + swayZ * 2.2;
          for (let ts = -1; ts <= 1; ts++) {
            const offX = ts * 0.12;
            const offZ = (ts === 0 ? 0.08 : -0.06);
            draw.strokePath3D(
              [
                { x: botCapCenter.x + offX, y: botCapCenter.y, z: botCapCenter.z + offZ },
                {
                  x: botCapCenter.x + offX * 1.4 + tSwayX * 0.45,
                  y: botCapCenter.y - tasselLen * 0.5,
                  z: botCapCenter.z + offZ * 1.4 + tSwayZ * 0.45,
                },
                {
                  x: botCapCenter.x + offX * 1.9 + tSwayX,
                  y: botCapCenter.y - tasselLen,
                  z: botCapCenter.z + offZ * 1.9 + tSwayZ,
                },
              ],
              {
                color: ts === 0 ? palette.secondary : palette.accent,
                width: ts === 0 ? 1.65 : 1.15,
                alpha: 0.78 * pLanterns * fade,
                taper: true,
                fogStart: 48,
                fogEnd: 165,
              }
            );
          }

          // 2g. Shimmering Golden Light-Reflection Lines on Pond Directly Beneath Lantern
          for (let rf = 0; rf < 6; rf++) {
            const frac = rf / 5;
            const rz = center.z + (frac - 0.25) * 4.4;
            const halfLen = ln.rx * (1.25 - frac * 0.55) * (0.72 + 0.32 * Math.sin(t * 2.5 + rf * 1.3 + i));
            const driftX = Math.sin(t * 2.1 + rf * 1.6 + ln.phase) * 0.26;
            draw.line3D(
              { x: center.x + driftX - halfLen, y: POND_Y + 0.015, z: rz },
              { x: center.x + driftX + halfLen, y: POND_Y + 0.015, z: rz },
              {
                color: palette.accent,
                width: Math.max(0.95, 2.2 * (1 - frac * 0.5)),
                alpha: (0.48 * (1 - frac * 0.65)) * flicker * pLanterns * fade,
                taper: true,
                glow: rf < 3 ? 7 : 0,
                fogStart: 42,
                fogEnd: 155,
              }
            );
          }
        }
      }

      // ------------------------------------------------------------------
      // 3. 3D Temple Pond Plane (y = -3.5): Water Shimmer, Expanding
      //    Concentric 3D Raindrop Ripples & User-Triggered Ripples
      // ------------------------------------------------------------------
      const pPond = stageProgress(enter, 0.22, 0.78, draw.easeOutCubic);
      if (pPond > 0.002) {
        // Subtle horizontal water-shimmer lines across the 3D pond plane
        for (let i = 0; i < waterShimmers.length; i++) {
          const ws = waterShimmers[i];
          const drift = Math.sin(t * 1.1 + ws.phase) * 0.65;
          const shimmerA = (0.12 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.7 + ws.phase))) * pPond * fade;
          draw.line3D(
            { x: ws.x - ws.halfLen + drift, y: POND_Y, z: ws.z },
            { x: ws.x + ws.halfLen + drift, y: POND_Y, z: ws.z },
            {
              color: ws.gold ? palette.accent : palette.ink,
              width: 1.0,
              alpha: shimmerA,
              taper: true,
              fogStart: 36,
              fogEnd: 135,
            }
          );
        }

        // Serene Monumental Concentric Koi-Sanctuary Ripple Rings framing the twin swimming koi
        const sanctuaryCenter = { x: 3.3, y: POND_Y + 0.015, z: -13.6 };
        for (let sr = 0; sr < 5; sr++) {
          const pulse = Math.sin(t * 0.55 - sr * 0.85) * 0.35;
          const rRing = 2.8 + sr * 1.95 + pulse;
          draw.arc3D(sanctuaryCenter, rRing, 'xz', 0, TAU, {
            color: sr % 2 === 0 ? palette.ink : palette.accent,
            width: Math.max(1.05, 1.75 - sr * 0.14),
            alpha: (0.56 - sr * 0.07) * pPond * fade,
            closed: true,
            taper: false,
            glow: sr < 3 ? 6 : 0,
            segments: 44,
            fogStart: 46,
            fogEnd: 165,
          });
        }

        // 16 Ambient 3D Expanding Concentric Raindrop Ripples ('xz' plane)
        for (let i = 0; i < ambientRipples.length; i++) {
          const rp = ambientRipples[i];
          const life = (t * rp.speed + rp.phase) % 1;
          const rOuter = 0.24 + draw.easeOutCubic(life) * rp.maxR;
          const alpha = Math.sin(life * Math.PI) * 0.48 * pPond * fade;
          if (alpha > 0.012) {
            const c3 = { x: rp.x, y: POND_Y + 0.01, z: rp.z };
            draw.arc3D(c3, rOuter, 'xz', 0, TAU, {
              color: rp.gold ? palette.accent : palette.ink,
              width: Math.max(0.85, 1.55 * (1 - life * 0.45)),
              alpha,
              closed: true,
              taper: false,
              segments: 24,
              fogStart: 36,
              fogEnd: 135,
            });
            if (life > 0.22) {
              draw.arc3D(c3, rOuter * 0.56, 'xz', 0, TAU, {
                color: rp.gold ? palette.accent : palette.ink,
                width: 0.95,
                alpha: alpha * 0.65,
                closed: true,
                taper: false,
                segments: 20,
                fogStart: 36,
                fogEnd: 135,
              });
            }
          }
        }

        // Interactive user-triggered ripples mapped cleanly onto the 3D pond plane y = POND_Y
        if (Array.isArray(ripples) && ripples.length > 0) {
          for (let i = 0; i < ripples.length; i++) {
            const ur = ripples[i];
            if (!ur || !Number.isFinite(ur.x) || !Number.isFinite(ur.y)) continue;

            const prog = Number.isFinite(ur.progress)
              ? ur.progress
              : Number.isFinite(ur.age) && Number.isFinite(ur.maxAge) && ur.maxAge > 0
                ? ur.age / ur.maxAge
                : 0.35;
            const pClamped = draw.clamp(prog, 0, 1);
            const alpha = (1 - pClamped) * 0.70 * fade;
            if (alpha <= 0.015) continue;

            // Intersect screen click ray with y = POND_Y plane if camera unproject is available
            let hitX = w > 0 ? localLerp(-10, 16, ur.x / w) : 3;
            let hitZ = -14;
            if (Number.isFinite(ur.z)) {
              hitX = ur.x;
              hitZ = ur.z;
            } else if (draw.camera && typeof draw.camera.unprojectAtDepth === 'function') {
              const pFar = draw.camera.unprojectAtDepth(ur.x, ur.y, 16);
              if (pFar && Number.isFinite(pFar.x) && Number.isFinite(pFar.y) && Number.isFinite(pFar.z)) {
                const dy = pFar.y - camPos.y;
                if (dy < -0.08) {
                  const sHit = localClamp((POND_Y - camPos.y) / dy, 0.15, 2.8);
                  hitX = camPos.x + (pFar.x - camPos.x) * sHit;
                  hitZ = camPos.z + (pFar.z - camPos.z) * sHit;
                }
              }
            }

            const baseR = 0.45 + draw.easeOutCubic(pClamped) * 4.2;
            const cHit = { x: hitX, y: POND_Y + 0.02, z: hitZ };
            draw.arc3D(cHit, baseR, 'xz', 0, TAU, {
              color: palette.accent,
              width: 1.85,
              alpha,
              glow: 9,
              closed: true,
              taper: false,
              segments: 28,
              fogStart: 42,
              fogEnd: 155,
            });
            draw.arc3D(cHit, baseR * 0.62, 'xz', 0, TAU, {
              color: palette.ink,
              width: 1.15,
              alpha: alpha * 0.72,
              closed: true,
              taper: false,
              segments: 22,
              fogStart: 42,
              fogEnd: 155,
            });
          }
        }
      }

      // ------------------------------------------------------------------
      // 4. Two True 3D Swimming Calligraphic Koi Fish (just below y = -3.5)
      // ------------------------------------------------------------------
      const pKoi = stageProgress(enter, 0.30, 0.90, draw.easeOutCubic);
      if (pKoi > 0.01) {
        for (let k = 0; k < koiSpecs.length; k++) {
          drawKoi3D(koiSpecs[k], t, pKoi, fade, palette, draw);
        }
      }

      // ------------------------------------------------------------------
      // 5. True 3D Volumetric Silver Rain Curtain (110 Slanted Streaks +
      //    3D V-Splash Crowns striking y = -3.5)
      // ------------------------------------------------------------------
      const pRain = stageProgress(enter, 0.06, 0.60, draw.easeOutCubic);
      if (pRain > 0.002) {
        const topY = 15.5;
        const fallSpan = topY - POND_Y;
        const slantX = -0.18 + Math.sin(t * 0.35) * 0.05;
        const slantZ = 0.06;

        for (let i = 0; i < raindrops.length; i++) {
          const rd = raindrops[i];
          const cycle = (rd.yPhase + t * rd.speed) % 1;

          // Warm lantern glow catches raindrops falling in the central lantern volume
          const isWarm = rd.warmLit && rd.x > -8 && rd.x < 14 && rd.z > -22 && rd.z < -4;
          const dropColor = isWarm ? palette.accent : palette.ink;

          if (cycle < 0.89) {
            const fallFrac = cycle / 0.89;
            const yHead = topY - fallFrac * fallSpan;
            const xHead = rd.x + fallFrac * fallSpan * slantX;
            const zHead = rd.z + fallFrac * fallSpan * slantZ;

            const xTail = xHead - rd.len * slantX;
            const yTail = yHead + rd.len;
            const zTail = zHead - rd.len * slantZ;

            draw.line3D(
              { x: xTail, y: yTail, z: zTail },
              { x: xHead, y: yHead, z: zHead },
              {
                color: dropColor,
                width: isWarm ? 1.65 : 1.35,
                alpha: (isWarm ? 0.78 : 0.60) * pRain * fade,
                taper: false,
                glow: isWarm ? 7 : 3,
                fogStart: 36,
                fogEnd: 145,
                nearFade: 3.8,
              }
            );
          } else {
            // Crisp 3D V-Splash Crown bursting upward from y = POND_Y!
            const spFrac = (cycle - 0.89) / 0.11;
            const sSize = 0.42 * draw.easeOutCubic(spFrac);
            const sAlpha = (1 - spFrac) * 0.58 * pRain * fade;
            if (sAlpha > 0.015) {
              const lx = rd.x + fallSpan * slantX;
              const lz = rd.z + fallSpan * slantZ;
              const base = { x: lx, y: POND_Y + 0.01, z: lz };
              draw.line3D(base, { x: lx - sSize * 0.85, y: POND_Y + sSize * 0.78, z: lz + sSize * 0.25 }, {
                color: palette.ink,
                width: 1.05,
                alpha: sAlpha,
                taper: false,
                fogStart: 28,
                fogEnd: 120,
              });
              draw.line3D(base, { x: lx + sSize * 0.85, y: POND_Y + sSize * 0.78, z: lz - sSize * 0.25 }, {
                color: palette.ink,
                width: 1.05,
                alpha: sAlpha,
                taper: false,
                fogStart: 28,
                fogEnd: 120,
              });
              if (isWarm) {
                draw.line3D(base, { x: lx, y: POND_Y + sSize * 1.05, z: lz }, {
                  color: palette.accent,
                  width: 0.95,
                  alpha: sAlpha * 0.9,
                  taper: false,
                  fogStart: 28,
                  fogEnd: 120,
                });
              }
            }
          }
        }
      }
    },
  };
}

export function createEarlyScenes() {
  return [createSeijakuScene(), createEnScene(), createAmaotoScene()];
}
