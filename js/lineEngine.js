/**
 * SEN (線) — Core True-3D Living-Line Canvas Engine
 * Authentic Sumi-e calligraphy, architectural Blueprint wireframe,
 * and obsidian-and-gold Kintsugi rendering in full 3D perspective space
 * with zero external dependencies.
 */

// ---------------------------------------------------------------------------
// Deterministic 2D Smooth Value Noise & Math Utilities
// ---------------------------------------------------------------------------

const PERM = new Uint8Array(512);
const VALS = new Float32Array(256);

(function initNoiseTables() {
  let seed = 133791;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
    VALS[i] = rand() * 2 - 1;
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) {
    PERM[i] = p[i & 255];
  }
})();

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function easeOutCubic(t) {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t) {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function catmullRom1D(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Evaluates a smooth C1-continuous Catmull-Rom 3D cinematic camera director track.
 * Each keyframe provides `{ pos: {x,y,z}, target: {x,y,z}, roll?, fov?, shot? }`.
 * `u` in [0, 1) (wrapped when `loop` is true) drives the full multi-act 3D journey.
 */
export function evaluateCameraTrack3D(keyframes, u, opts = {}) {
  if (!Array.isArray(keyframes) || keyframes.length === 0) {
    return {
      pos: { x: 0, y: 2.5, z: 14 },
      target: { x: 0, y: 2, z: -20 },
      roll: 0,
      fov: 56,
      shot: 'Cinematic 3D',
      trackProgress: 0,
    };
  }
  const n = keyframes.length;
  if (n === 1) {
    const k = keyframes[0];
    return {
      pos: { x: k.pos.x, y: k.pos.y, z: k.pos.z },
      target: { x: k.target.x, y: k.target.y, z: k.target.z },
      roll: Number.isFinite(k.roll) ? k.roll : 0,
      fov: Number.isFinite(k.fov) ? k.fov : 56,
      shot: k.shot || 'Cinematic 3D',
      trackProgress: 0,
    };
  }

  const loop = opts.loop !== undefined ? Boolean(opts.loop) : true;
  const rawU = Number.isFinite(u) ? u : 0;
  const normU = loop ? ((rawU % 1) + 1) % 1 : clamp(rawU, 0, 0.999999);
  const segCount = loop ? n : n - 1;
  const scaled = normU * segCount;
  const idx = Math.floor(scaled);
  const localT = scaled - idx;

  const at = (i) => {
    if (loop) return keyframes[((i % n) + n) % n];
    return keyframes[clamp(i, 0, n - 1)];
  };

  const k0 = at(idx - 1);
  const k1 = at(idx);
  const k2 = at(idx + 1);
  const k3 = at(idx + 2);

  const pos = {
    x: catmullRom1D(k0.pos.x, k1.pos.x, k2.pos.x, k3.pos.x, localT),
    y: catmullRom1D(k0.pos.y, k1.pos.y, k2.pos.y, k3.pos.y, localT),
    z: catmullRom1D(k0.pos.z, k1.pos.z, k2.pos.z, k3.pos.z, localT),
  };

  const target = {
    x: catmullRom1D(k0.target.x, k1.target.x, k2.target.x, k3.target.x, localT),
    y: catmullRom1D(k0.target.y, k1.target.y, k2.target.y, k3.target.y, localT),
    z: catmullRom1D(k0.target.z, k1.target.z, k2.target.z, k3.target.z, localT),
  };

  const r0 = Number.isFinite(k0.roll) ? k0.roll : 0;
  const r1 = Number.isFinite(k1.roll) ? k1.roll : 0;
  const r2 = Number.isFinite(k2.roll) ? k2.roll : 0;
  const r3 = Number.isFinite(k3.roll) ? k3.roll : 0;
  const roll = clamp(catmullRom1D(r0, r1, r2, r3, localT), -0.45, 0.45);

  const f0 = Number.isFinite(k0.fov) ? k0.fov : 56;
  const f1 = Number.isFinite(k1.fov) ? k1.fov : 56;
  const f2 = Number.isFinite(k2.fov) ? k2.fov : 56;
  const f3 = Number.isFinite(k3.fov) ? k3.fov : 56;
  const fov = clamp(catmullRom1D(f0, f1, f2, f3, localT), 36, 82);

  const shot = (localT < 0.72 ? k1.shot : k2.shot) || k1.shot || 'Cinematic 3D';

  return {
    pos,
    target,
    roll,
    fov,
    shot,
    trackProgress: normU,
  };
}

export function noise2D(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const X = xi & 255;
  const Y = yi & 255;

  const u = fade(xf);
  const v = fade(yf);

  const aa = VALS[PERM[PERM[X] + Y]];
  const ba = VALS[PERM[PERM[X + 1] + Y]];
  const ab = VALS[PERM[PERM[X] + Y + 1]];
  const bb = VALS[PERM[PERM[X + 1] + Y + 1]];

  const x1 = aa + (ba - aa) * u;
  const x2 = ab + (bb - ab) * u;
  return x1 + (x2 - x1) * v;
}

export function fbm2D(x, y, octaves = 3) {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  const count = clamp(Math.floor(octaves) || 1, 1, 6);
  for (let i = 0; i < count; i++) {
    value += amplitude * noise2D(x * frequency, y * frequency);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.03;
  }
  return norm > 0 ? value / norm : 0;
}

// ---------------------------------------------------------------------------
// True 3D Right-Handed Perspective Camera (+X right, +Y up, -Z forward)
// ---------------------------------------------------------------------------

export class Camera3D {
  constructor(opts = {}) {
    this.pos = {
      x: opts.pos && Number.isFinite(opts.pos.x) ? opts.pos.x : 0,
      y: opts.pos && Number.isFinite(opts.pos.y) ? opts.pos.y : 2,
      z: opts.pos && Number.isFinite(opts.pos.z) ? opts.pos.z : 14,
    };
    this.yaw = Number.isFinite(opts.yaw) ? opts.yaw : 0;
    this.pitch = clamp(Number.isFinite(opts.pitch) ? opts.pitch : 0, -1.35, 1.35);
    this.roll = clamp(Number.isFinite(opts.roll) ? opts.roll : 0, -0.65, 0.65);
    this.fov = clamp(Number.isFinite(opts.fov) ? opts.fov : 58, 22, 110);
    this.near = opts.near !== undefined ? Math.max(0.05, opts.near) : 0.25;
    this.far = opts.far !== undefined ? Math.max(this.near + 1, opts.far) : 260;

    this.width = Math.max(1, opts.width || 1280);
    this.height = Math.max(1, opts.height || 800);
    this.focal = 720;

    this.forward = { x: 0, y: 0, z: -1 };
    this.right = { x: 1, y: 0, z: 0 };
    this.up = { x: 0, y: 1, z: 0 };

    this._lastYaw = NaN;
    this._lastPitch = NaN;
    this._lastRoll = NaN;
    this._lastFov = NaN;

    this.setSize(this.width, this.height);
    this.updateBasis(true);
  }

  setSize(width, height) {
    this.width = Math.max(1, Number.isFinite(width) ? width : 1280);
    this.height = Math.max(1, Number.isFinite(height) ? height : 800);
    this._updateFocal();
  }

  _updateFocal() {
    const safeFov = clamp(Number.isFinite(this.fov) ? this.fov : 58, 22, 110);
    // Keep desktop vertical FOV true while preventing brutal horizontal crop on portrait screens
    const refHeight = Math.min(this.height, this.width * 1.15);
    const halfRad = (safeFov * Math.PI) / 360;
    this.focal = (refHeight * 0.5) / Math.tan(halfRad);
    this._lastFov = this.fov;
  }

  updateBasis(force = false) {
    this.pitch = clamp(Number.isFinite(this.pitch) ? this.pitch : 0, -1.35, 1.35);
    this.roll = clamp(Number.isFinite(this.roll) ? this.roll : 0, -0.65, 0.65);
    if (!Number.isFinite(this.yaw)) this.yaw = 0;

    if (force || this.fov !== this._lastFov) {
      this._updateFocal();
    }

    if (
      !force &&
      this.yaw === this._lastYaw &&
      this.pitch === this._lastPitch &&
      this.roll === this._lastRoll
    ) {
      return;
    }

    const cy = Math.cos(this.yaw);
    const sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch);
    const sp = Math.sin(this.pitch);

    // forward = { x: sin(yaw)*cos(pitch), y: sin(pitch), z: -cos(yaw)*cos(pitch) }
    const fx = sy * cp;
    const fy = sp;
    const fz = -cy * cp;

    // right0 = normalize(cross(forward, worldUp(0,1,0))) = normalize(-fz, 0, fx)
    let rx0 = -fz;
    let rz0 = fx;
    const rLen = Math.hypot(rx0, rz0);
    if (rLen > 1e-6) {
      rx0 /= rLen;
      rz0 /= rLen;
    } else {
      rx0 = cy;
      rz0 = sy;
    }
    const ry0 = 0;

    // up0 = cross(right0, forward)
    const ux0 = ry0 * fz - rz0 * fy;
    const uy0 = rz0 * fx - rx0 * fz;
    const uz0 = rx0 * fy - ry0 * fx;

    if (Math.abs(this.roll) > 1e-5) {
      const cr = Math.cos(this.roll);
      const sr = Math.sin(this.roll);
      this.right.x = rx0 * cr + ux0 * sr;
      this.right.y = ry0 * cr + uy0 * sr;
      this.right.z = rz0 * cr + uz0 * sr;

      this.up.x = ux0 * cr - rx0 * sr;
      this.up.y = uy0 * cr - ry0 * sr;
      this.up.z = uz0 * cr - rz0 * sr;
    } else {
      this.right.x = rx0;
      this.right.y = ry0;
      this.right.z = rz0;

      this.up.x = ux0;
      this.up.y = uy0;
      this.up.z = uz0;
    }

    this.forward.x = fx;
    this.forward.y = fy;
    this.forward.z = fz;

    this._lastYaw = this.yaw;
    this._lastPitch = this.pitch;
    this._lastRoll = this.roll;
  }

  lookAt(tx, ty, tz) {
    if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)) return;
    const dx = tx - this.pos.x;
    const dy = ty - this.pos.y;
    const dz = tz - this.pos.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz < 1e-6 && Math.abs(dy) < 1e-6) return;

    this.yaw = Math.atan2(dx, -dz);
    this.pitch = clamp(Math.atan2(dy, horiz), -1.35, 1.35);
    this.updateBasis(true);
  }

  toCameraSpace(p) {
    this.updateBasis();
    const dx = p.x - this.pos.x;
    const dy = p.y - this.pos.y;
    const dz = p.z - this.pos.z;

    const r = this.right;
    const u = this.up;
    const f = this.forward;

    return {
      cx: dx * r.x + dy * r.y + dz * r.z,
      cy: dx * u.x + dy * u.y + dz * u.z,
      cz: dx * f.x + dy * f.y + dz * f.z,
    };
  }

  projectCameraPoint(cp) {
    const cz = cp.cz;
    const visible = cz > this.near;
    const safeZ = visible ? cz : this.near;
    const scale = this.focal / safeZ;
    return {
      x: this.width * 0.5 + cp.cx * scale,
      y: this.height * 0.5 - cp.cy * scale,
      depth: cz,
      scale,
      visible,
    };
  }

  project(x, y, z) {
    this.updateBasis();
    let px = x;
    let py = y;
    let pz = z;
    if (x && typeof x === 'object') {
      px = x.x;
      py = x.y;
      pz = x.z;
    }
    const dx = px - this.pos.x;
    const dy = py - this.pos.y;
    const dz = pz - this.pos.z;

    const r = this.right;
    const u = this.up;
    const f = this.forward;

    const cx = dx * r.x + dy * r.y + dz * r.z;
    const cy = dx * u.x + dy * u.y + dz * u.z;
    const cz = dx * f.x + dy * f.y + dz * f.z;

    const visible = cz > this.near;
    const safeZ = visible ? cz : this.near;
    const scale = this.focal / safeZ;

    return {
      x: this.width * 0.5 + cx * scale,
      y: this.height * 0.5 - cy * scale,
      depth: cz,
      scale,
      visible,
    };
  }

  /**
   * Splits and clips a 3D world-space polyline cleanly against cz = near.
   * Returns an array of 0, 1, or more visible camera-space sub-polylines ([{cx,cy,cz}, ...]).
   */
  clipPolyline(points3D, closed = false) {
    this.updateBasis();
    if (!Array.isArray(points3D) || points3D.length < 2) return [];

    const near = this.near;
    const camPts = [];
    const px0 = this.pos.x;
    const py0 = this.pos.y;
    const pz0 = this.pos.z;
    const r = this.right;
    const u = this.up;
    const f = this.forward;

    let allInFront = true;
    for (let i = 0; i < points3D.length; i++) {
      const p = points3D[i];
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
        continue;
      }
      const dx = p.x - px0;
      const dy = p.y - py0;
      const dz = p.z - pz0;
      const cz = dx * f.x + dy * f.y + dz * f.z;
      if (cz < near) allInFront = false;
      camPts.push({
        cx: dx * r.x + dy * r.y + dz * r.z,
        cy: dx * u.x + dy * u.y + dz * u.z,
        cz,
      });
    }

    if (camPts.length < 2) return [];

    // Fast path: entire polyline sits safely in front of the near plane
    if (allInFront) {
      return [camPts];
    }

    // If closed and crossing near plane, include the closing edge
    if (closed) {
      camPts.push(camPts[0]);
    }

    const segments = [];
    let current = null;

    for (let i = 0; i < camPts.length - 1; i++) {
      const a = camPts[i];
      const b = camPts[i + 1];
      const aIn = a.cz >= near;
      const bIn = b.cz >= near;

      if (aIn && bIn) {
        if (!current) current = [a];
        current.push(b);
      } else if (aIn && !bIn) {
        if (!current) current = [a];
        const denom = b.cz - a.cz;
        const t = Math.abs(denom) > 1e-7 ? clamp((near - a.cz) / denom, 0, 1) : 0;
        current.push({
          cx: a.cx + (b.cx - a.cx) * t,
          cy: a.cy + (b.cy - a.cy) * t,
          cz: near,
        });
        if (current.length >= 2) segments.push(current);
        current = null;
      } else if (!aIn && bIn) {
        const denom = b.cz - a.cz;
        const t = Math.abs(denom) > 1e-7 ? clamp((near - a.cz) / denom, 0, 1) : 1;
        const clipPt = {
          cx: a.cx + (b.cx - a.cx) * t,
          cy: a.cy + (b.cy - a.cy) * t,
          cz: near,
        };
        current = [clipPt, b];
      } else {
        if (current && current.length >= 2) segments.push(current);
        current = null;
      }
    }

    if (current && current.length >= 2) {
      segments.push(current);
    }

    return segments;
  }

  unprojectAtDepth(sx, sy, depth = 16) {
    this.updateBasis();
    const d = Math.max(this.near + 0.05, Number.isFinite(depth) ? depth : 16);
    const invFocal = d / Math.max(1, this.focal);
    const cx = (sx - this.width * 0.5) * invFocal;
    const cy = (this.height * 0.5 - sy) * invFocal;

    const r = this.right;
    const u = this.up;
    const f = this.forward;

    return {
      x: this.pos.x + r.x * cx + u.x * cy + f.x * d,
      y: this.pos.y + r.y * cx + u.y * cy + f.y * d,
      z: this.pos.z + r.z * cx + u.z * cy + f.z * d,
    };
  }

  moveLocal(forwardAmt = 0, rightAmt = 0, upAmt = 0) {
    this.updateBasis();
    const f = this.forward;
    const r = this.right;

    this.pos.x += f.x * forwardAmt + r.x * rightAmt;
    this.pos.y += f.y * forwardAmt + r.y * rightAmt + upAmt;
    this.pos.z += f.z * forwardAmt + r.z * rightAmt;
  }
}

// ---------------------------------------------------------------------------
// Style Mode Color Adaptation
// ---------------------------------------------------------------------------

const COLOR_CACHE = new Map();

function parseHexOrRgb(color) {
  if (!color || typeof color !== 'string') return null;
  const key = color.trim();
  if (COLOR_CACHE.has(key)) return COLOR_CACHE.get(key);

  let result = null;
  if (key.startsWith('#')) {
    let hex = key.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length >= 6) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
        result = { r, g, b, a };
      }
    }
  } else if (key.startsWith('rgb')) {
    const m = key.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      result = {
        r: Number(m[1]),
        g: Number(m[2]),
        b: Number(m[3]),
        a: m[4] !== undefined ? Number(m[4]) : 1,
      };
    }
  }

  if (COLOR_CACHE.size > 256) COLOR_CACHE.clear();
  COLOR_CACHE.set(key, result);
  return result;
}

function classifyStrokeColor(color, palette) {
  if (!color) return 'ink';
  if (palette) {
    if (color === palette.accent) return 'accent';
    if (color === palette.secondary) return 'secondary';
    if (color === palette.inkSoft) return 'soft';
    if (color === palette.ink) return 'ink';
  }
  const rgba = parseHexOrRgb(color);
  if (!rgba) return 'ink';
  const { r, g, b, a } = rgba;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const sat = max > 0 ? (max - min) / max : 0;

  if (sat > 0.34 && r > b + 28) return 'accent';
  if (a < 0.45) return 'soft';
  if (sat > 0.18 && b >= r) return 'secondary';
  return 'ink';
}

function adaptStyleStroke(color, width, alpha, glow, styleMode, palette, time) {
  const baseColor = color || (palette && palette.ink) || '#1C1B19';
  if (styleMode === 'sumi' || !styleMode) {
    return { color: baseColor, width, alpha, glow };
  }

  const role = classifyStrokeColor(baseColor, palette);
  const rgba = parseHexOrRgb(baseColor);
  const srcAlpha = rgba ? rgba.a : 1;

  if (styleMode === 'wireframe') {
    let outColor = '#D2F0FF';
    let outGlow = Math.max(glow, 3.5);
    const outAlpha = alpha;
    if (role === 'accent') {
      outColor = '#FF725C';
      outGlow = Math.max(glow, 8);
    } else if (role === 'secondary') {
      outColor = '#66C7F4';
      outGlow = Math.max(glow, 4);
    } else if (role === 'soft') {
      outColor = `rgba(116, 206, 248, ${clamp(srcAlpha * 1.15, 0.16, 0.55).toFixed(3)})`;
      outGlow = Math.max(glow, 1.5);
    } else {
      outColor = srcAlpha < 0.99
        ? `rgba(210, 240, 255, ${clamp(srcAlpha, 0.15, 1).toFixed(3)})`
        : '#D2F0FF';
    }
    return {
      color: outColor,
      width: Math.max(0.65, width * 0.78),
      alpha: clamp(outAlpha, 0, 1),
      glow: outGlow,
    };
  }

  if (styleMode === 'kintsugi') {
    const shimmer = 0.92 + 0.08 * Math.sin((time || 0) * 2.2);
    let outColor = '#E7C56E';
    let outGlow = Math.max(glow, 5);
    let outAlpha = alpha * shimmer;
    if (role === 'accent') {
      outColor = '#FFE07D';
      outGlow = Math.max(glow, 11);
      outAlpha = clamp(alpha * 1.05, 0, 1);
    } else if (role === 'secondary') {
      outColor = '#C89B54';
      outGlow = Math.max(glow, 4);
    } else if (role === 'soft') {
      outColor = `rgba(214, 178, 102, ${clamp(srcAlpha * 1.1, 0.14, 0.5).toFixed(3)})`;
      outGlow = Math.max(glow, 2);
    } else {
      outColor = srcAlpha < 0.99
        ? `rgba(235, 204, 126, ${clamp(srcAlpha, 0.16, 1).toFixed(3)})`
        : '#E8C97A';
    }
    return {
      color: outColor,
      width: Math.max(0.75, width * 0.95),
      alpha: clamp(outAlpha, 0, 1),
      glow: outGlow,
    };
  }

  return { color: baseColor, width, alpha, glow };
}

// ---------------------------------------------------------------------------
// Path Sampling & Arc-Length Slicing Helpers (2D & 3D)
// ---------------------------------------------------------------------------

function sanitizePoints(points) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const clean = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
      clean.push({ x: p.x, y: p.y });
    }
  }
  return clean.length >= 2 ? clean : null;
}

function slicePolyline3D(points3D, progress, closed) {
  const p = clamp(progress, 0, 1);
  if (p >= 0.9995) return points3D;

  const src = closed ? [...points3D, points3D[0]] : points3D;
  const n = src.length;
  if (n < 2) return null;

  const cum = new Float64Array(n);
  let total = 0;
  for (let i = 1; i < n; i++) {
    const a = src[i - 1];
    const b = src[i];
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    cum[i] = total;
  }
  if (total < 1e-5) return null;

  const target = total * p;
  const sliced = [src[0]];
  for (let i = 1; i < n; i++) {
    if (cum[i] < target) {
      sliced.push(src[i]);
    } else {
      const segLen = cum[i] - cum[i - 1];
      const frac = segLen > 1e-6 ? (target - cum[i - 1]) / segLen : 0;
      const a = src[i - 1];
      const b = src[i];
      sliced.push({
        x: a.x + (b.x - a.x) * frac,
        y: a.y + (b.y - a.y) * frac,
        z: a.z + (b.z - a.z) * frac,
      });
      break;
    }
  }
  return sliced.length >= 2 ? sliced : null;
}

function sampleSmoothCurve(pts, closed) {
  const n = pts.length;
  if (n === 2) {
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    const dist = Math.hypot(dx, dy);
    const steps = clamp(Math.ceil(dist / 18), 4, 24);
    const out = new Array(steps + 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      out[i] = { x: pts[0].x + dx * t, y: pts[0].y + dy * t };
    }
    return out;
  }

  const subPerSeg = n > 28 ? 2 : n > 12 ? 3 : 5;
  const out = [];

  if (closed) {
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % n];
      const m0x = (p0.x + p1.x) * 0.5;
      const m0y = (p0.y + p1.y) * 0.5;
      const m1x = (p1.x + p2.x) * 0.5;
      const m1y = (p1.y + p2.y) * 0.5;
      for (let s = 0; s < subPerSeg; s++) {
        const t = s / subPerSeg;
        const mt = 1 - t;
        out.push({
          x: mt * mt * m0x + 2 * mt * t * p1.x + t * t * m1x,
          y: mt * mt * m0y + 2 * mt * t * p1.y + t * t * m1y,
        });
      }
    }
    if (out.length > 0) out.push({ x: out[0].x, y: out[0].y });
    return out;
  }

  out.push({ x: pts[0].x, y: pts[0].y });
  const firstMidX = (pts[0].x + pts[1].x) * 0.5;
  const firstMidY = (pts[0].y + pts[1].y) * 0.5;
  out.push({ x: firstMidX, y: firstMidY });

  for (let i = 1; i < n - 1; i++) {
    const pPrev = pts[i - 1];
    const pCurr = pts[i];
    const pNext = pts[i + 1];
    const m0x = (pPrev.x + pCurr.x) * 0.5;
    const m0y = (pPrev.y + pCurr.y) * 0.5;
    const m1x = (pCurr.x + pNext.x) * 0.5;
    const m1y = (pCurr.y + pNext.y) * 0.5;

    for (let s = 1; s <= subPerSeg; s++) {
      const t = s / subPerSeg;
      const mt = 1 - t;
      out.push({
        x: mt * mt * m0x + 2 * mt * t * pCurr.x + t * t * m1x,
        y: mt * mt * m0y + 2 * mt * t * pCurr.y + t * t * m1y,
      });
    }
  }

  out.push({ x: pts[n - 1].x, y: pts[n - 1].y });
  return out;
}

function sliceByProgress(pts, progress) {
  const n = pts.length;
  const cum = new Float64Array(n);
  let total = 0;
  for (let i = 1; i < n; i++) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    cum[i] = total;
  }
  if (total < 0.0001) return { points: pts, cum, activeLen: 0 };

  const p = clamp(progress, 0, 1);
  if (p >= 0.9995) {
    return { points: pts, cum, activeLen: total };
  }

  const target = total * p;
  const sliced = [pts[0]];
  const slicedCum = [0];

  for (let i = 1; i < n; i++) {
    if (cum[i] < target) {
      sliced.push(pts[i]);
      slicedCum.push(cum[i]);
    } else {
      const segLen = cum[i] - cum[i - 1];
      const frac = segLen > 0.00001 ? (target - cum[i - 1]) / segLen : 0;
      sliced.push({
        x: lerp(pts[i - 1].x, pts[i].x, frac),
        y: lerp(pts[i - 1].y, pts[i].y, frac),
      });
      slicedCum.push(target);
      break;
    }
  }

  return { points: sliced, cum: slicedCum, activeLen: target };
}

function computeNormals(pts) {
  const n = pts.length;
  const normals = new Array(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[i > 0 ? i - 1 : i];
    const next = pts[i < n - 1 ? i + 1 : i];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.0001) {
      dx /= len;
      dy /= len;
    } else {
      dx = 1;
      dy = 0;
    }
    normals[i] = { x: -dy, y: dx };
  }
  return normals;
}

function taperProfile(rawU, closed) {
  const u = clamp(rawU, 0, 1);
  if (closed) {
    const entry = Math.pow(clamp(u / 0.09, 0, 1), 0.55);
    const tail = 0.25 + 0.75 * Math.pow(clamp((1 - u) / 0.22, 0, 1), 0.7);
    const wave = 0.85 + 0.2 * Math.sin(u * Math.PI * 2 + 0.8);
    return clamp(entry * tail * wave, 0.14, 1.18);
  }
  const entry = 0.16 + 0.84 * Math.pow(clamp(u / 0.14, 0, 1), 0.68);
  const exit = 0.07 + 0.93 * Math.pow(clamp((1 - u) / 0.24, 0, 1), 0.82);
  const belly = 0.88 + 0.2 * Math.sin(u * Math.PI);
  const micro = 1 + 0.06 * Math.sin(u * Math.PI * 3.2);
  return clamp(entry * exit * belly * micro, 0.06, 1.18);
}

function computeFogFactor(depth, fogStart, fogEnd) {
  if (depth <= fogStart) return 1;
  if (fogEnd <= fogStart) return 0;
  const t = clamp((depth - fogStart) / (fogEnd - fogStart), 0, 1);
  // Smooth cubic atmospheric mist falloff
  return 1 - t * t * (3 - 2 * t);
}

function computeNearFade(depth, nearPlane, fadeDist) {
  if (fadeDist <= nearPlane + 0.05) return 1;
  if (depth >= fadeDist) return 1;
  const t = clamp((depth - nearPlane) / (fadeDist - nearPlane), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Liang-Barsky 2D polyline clip against a generous expanded viewport box so
 * ultra-close 3D strokes skimming near `cz = near` never generate extreme pixel coordinates.
 */
function clipPolyline2DToBounds(pts, minX, minY, maxX, maxY) {
  const n = pts.length;
  if (n < 2) return [];

  let anyOut = false;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) {
      anyOut = true;
      break;
    }
  }
  if (!anyOut) return [pts];

  const outSegs = [];
  let current = null;

  for (let i = 0; i < n - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;

    let t0 = 0;
    let t1 = 1;
    const p = [-dx, dx, -dy, dy];
    const q = [a.x - minX, maxX - a.x, a.y - minY, maxY - a.y];
    let accept = true;

    for (let k = 0; k < 4; k++) {
      if (Math.abs(p[k]) < 1e-8) {
        if (q[k] < 0) {
          accept = false;
          break;
        }
      } else {
        const r = q[k] / p[k];
        if (p[k] < 0) {
          if (r > t1) {
            accept = false;
            break;
          }
          if (r > t0) t0 = r;
        } else {
          if (r < t0) {
            accept = false;
            break;
          }
          if (r < t1) t1 = r;
        }
      }
    }

    if (accept && t1 >= t0) {
      const pStart = t0 > 0 ? { x: a.x + dx * t0, y: a.y + dy * t0 } : a;
      const pEnd = t1 < 1 ? { x: a.x + dx * t1, y: a.y + dy * t1 } : b;

      if (!current) {
        current = [pStart, pEnd];
      } else {
        const prev = current[current.length - 1];
        if (Math.hypot(pStart.x - prev.x, pStart.y - prev.y) > 1.0) {
          if (current.length >= 2) outSegs.push(current);
          current = [pStart, pEnd];
        } else {
          current.push(pEnd);
        }
      }

      if (t1 < 1) {
        if (current.length >= 2) outSegs.push(current);
        current = null;
      }
    } else if (current) {
      if (current.length >= 2) outSegs.push(current);
      current = null;
    }
  }

  if (current && current.length >= 2) {
    outSegs.push(current);
  }
  return outSegs;
}

function resolvePlaneBasis(planeOrBasis) {
  if (planeOrBasis && typeof planeOrBasis === 'object' && planeOrBasis.u && planeOrBasis.v) {
    return { u: planeOrBasis.u, v: planeOrBasis.v };
  }
  if (planeOrBasis === 'xz') {
    return { u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 0, z: 1 } };
  }
  if (planeOrBasis === 'yz') {
    return { u: { x: 0, y: 1, z: 0 }, v: { x: 0, y: 0, z: 1 } };
  }
  // Default 'xy'
  return { u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 } };
}

// ---------------------------------------------------------------------------
// LineDraw Class & Factory (2D + True 3D Depth-Sorted Calligraphic Engine)
// ---------------------------------------------------------------------------

export class LineDraw {
  constructor(ctx, camera = null) {
    this.ctx = ctx;
    this.camera = camera || new Camera3D();
    this.styleMode = 'sumi';
    this.palette = null;
    this.time = 0;

    this._queue3D = [];
    this._inBatch3D = false;
    this._seq3D = 0;

    // Bind math helpers directly onto the instance for destructuring safety
    this.noise = noise2D;
    this.fbm = fbm2D;
    this.lerp = lerp;
    this.clamp = clamp;
    this.easeOutCubic = easeOutCubic;
    this.easeInOutCubic = easeInOutCubic;
  }

  setContextState({ styleMode = 'sumi', palette = null, time = 0 } = {}) {
    this.styleMode = styleMode;
    this.palette = palette;
    this.time = time;
  }

  setCamera(camera) {
    if (camera) this.camera = camera;
  }

  // -------------------------------------------------------------------------
  // 3D Depth-Sorted Render Queue
  // -------------------------------------------------------------------------

  begin3D() {
    this._queue3D.length = 0;
    this._seq3D = 0;
    this._inBatch3D = true;
  }

  flush3D() {
    const q = this._queue3D;
    const count = q.length;
    if (count > 1) {
      q.sort((a, b) => {
        const diff = b.sortDepth - a.sortDepth;
        return diff !== 0 ? diff : a.seq - b.seq;
      });
    }

    const prevMode = this.styleMode;
    const prevPalette = this.palette;
    const prevTime = this.time;

    for (let i = 0; i < count; i++) {
      const item = q[i];
      this.styleMode = item.styleMode;
      this.palette = item.palette;
      this.time = item.time;
      if (item.kind === 'poly') {
        this.polyLine(item.pts2D, item.opts);
      } else {
        this.strokePath(item.pts2D, item.opts);
      }
    }

    this.styleMode = prevMode;
    this.palette = prevPalette;
    this.time = prevTime;

    q.length = 0;
    this._inBatch3D = false;
  }

  _submit3D(kind, points3D, opts = {}) {
    if (!Array.isArray(points3D) || points3D.length < 2) return;
    const progress = opts.progress !== undefined ? opts.progress : 1;
    const baseAlpha = opts.alpha !== undefined ? opts.alpha : 1;
    if (progress <= 0.0005 || baseAlpha <= 0.002) return;

    const cam = this.camera;
    if (!cam) return;

    const closed = Boolean(opts.closed);
    const sliced3D = progress < 0.9995 ? slicePolyline3D(points3D, progress, closed) : points3D;
    if (!sliced3D || sliced3D.length < 2) return;

    const stillClosed = closed && progress >= 0.995;
    const clippedSegs = cam.clipPolyline(sliced3D, stillClosed);
    if (clippedSegs.length === 0) return;

    const fogStart = opts.fogStart !== undefined ? opts.fogStart : 28;
    const fogEnd = opts.fogEnd !== undefined ? opts.fogEnd : 155;
    const depthBias = opts.depthBias || 0;
    const baseWidth = opts.width !== undefined ? opts.width : kind === 'poly' ? 1.5 : 2;
    const focalScale =
      opts.focalScale !== undefined
        ? opts.focalScale
        : 20 * clamp(cam.focal / 720, 0.72, 1.25);

    const viewW = cam.width;
    const viewH = cam.height;
    const wasSplit = clippedSegs.length > 1 || clippedSegs[0].length !== sliced3D.length;

    for (let s = 0; s < clippedSegs.length; s++) {
      const seg = clippedSegs[s];
      const m = seg.length;
      if (m < 2) continue;

      let depthSum = 0;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      const pts2D = new Array(m);

      for (let i = 0; i < m; i++) {
        const cp = seg[i];
        depthSum += cp.cz;
        const proj = cam.projectCameraPoint(cp);
        const sx = proj.x;
        const sy = proj.y;
        pts2D[i] = { x: sx, y: sy };
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
      }

      const meanDepth = Math.max(cam.near, depthSum / m);
      const fogMult = computeFogFactor(meanDepth, fogStart, fogEnd);
      const nearFadeDist = opts.nearFade !== undefined ? opts.nearFade : 2.15;
      const nearMult = computeNearFade(meanDepth, cam.near, nearFadeDist);
      const effectiveAlpha = baseAlpha * fogMult * nearMult;
      if (effectiveAlpha <= 0.004) continue;

      const widthScale = opts.screenWidth
        ? 1
        : clamp(focalScale / Math.max(meanDepth, 1), 0.25, 3.2);
      const scaledWidth = Math.max(0.45, baseWidth * widthScale);

      const glow = opts.glow || 0;
      const margin = Math.max(120, scaledWidth * 4 + glow * 2);
      if (maxX < -margin || minX > viewW + margin || maxY < -margin || minY > viewH + margin) {
        continue;
      }

      // Guard Canvas 2D against extreme off-screen vertices when lines graze right beside the lens
      const pad2D = Math.max(viewW, viewH) * 0.75;
      const safeSegs2D = clipPolyline2DToBounds(
        pts2D,
        -pad2D,
        -pad2D,
        viewW + pad2D,
        viewH + pad2D
      );
      if (safeSegs2D.length === 0) continue;

      const scaledJitter = opts.jitter ? opts.jitter * clamp(widthScale, 0.3, 2.2) : 0;
      const wasClipped2D = safeSegs2D.length > 1 || safeSegs2D[0] !== pts2D;

      for (let k = 0; k < safeSegs2D.length; k++) {
        const subPts = safeSegs2D[k];
        if (subPts.length < 2) continue;
        const drawOpts = {
          ...opts,
          width: scaledWidth,
          alpha: effectiveAlpha,
          jitter: scaledJitter,
          progress: 1, // Already sliced accurately in 3D world space
          closed: stillClosed && !wasSplit && !wasClipped2D,
        };

        if (this._inBatch3D) {
          this._queue3D.push({
            kind,
            pts2D: subPts,
            opts: drawOpts,
            sortDepth: meanDepth + depthBias,
            seq: this._seq3D++,
            styleMode: this.styleMode,
            palette: this.palette,
            time: this.time,
          });
        } else if (kind === 'poly') {
          this.polyLine(subPts, drawOpts);
        } else {
          this.strokePath(subPts, drawOpts);
        }
      }
    }
  }

  strokePath3D(points3D, opts = {}) {
    this._submit3D('stroke', points3D, opts);
  }

  polyLine3D(points3D, opts = {}) {
    this._submit3D('poly', points3D, opts);
  }

  line3D(p1, p2, opts = {}) {
    if (!p1 || !p2) return;
    if (opts.wireframe) {
      this.polyLine3D([p1, p2], opts);
    } else {
      this.strokePath3D([p1, p2], opts);
    }
  }

  arc3D(center, radius, planeOrBasis = 'xy', startAngle = 0, endAngle = Math.PI * 2, opts = {}) {
    if (
      !center ||
      !Number.isFinite(center.x) ||
      !Number.isFinite(center.y) ||
      !Number.isFinite(center.z) ||
      !Number.isFinite(radius) ||
      radius <= 0.001 ||
      !Number.isFinite(startAngle) ||
      !Number.isFinite(endAngle)
    ) {
      return;
    }

    const sweep = endAngle - startAngle;
    if (Math.abs(sweep) < 0.0005) return;

    const { u, v } = resolvePlaneBasis(planeOrBasis);
    const rx = radius;
    const ry = opts.radiusY !== undefined ? opts.radiusY : radius;
    const segments = clamp(Math.floor(opts.segments || 48), 8, 160);
    const wobble = opts.wobble || 0;
    const effectiveWobble = this.styleMode === 'wireframe' ? wobble * 0.15 : wobble;

    const pts3D = new Array(segments + 1);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = startAngle + sweep * t;
      let rMod = 1;
      if (effectiveWobble > 0.001) {
        rMod +=
          noise2D(
            Math.cos(angle) * 2.2 + center.x * 0.15,
            Math.sin(angle) * 2.2 + center.z * 0.15
          ) * effectiveWobble;
      }
      const cu = Math.cos(angle) * rx * rMod;
      const sv = Math.sin(angle) * ry * rMod;
      pts3D[i] = {
        x: center.x + u.x * cu + v.x * sv,
        y: center.y + u.y * cu + v.y * sv,
        z: center.z + u.z * cu + v.z * sv,
      };
    }

    const isFullCircle = Math.abs(sweep) >= Math.PI * 1.98;
    const shouldClose = opts.closed !== undefined ? Boolean(opts.closed) : false;
    if (shouldClose && isFullCircle && pts3D.length > 2) {
      pts3D.pop();
    }

    if (opts.wireframe) {
      this.polyLine3D(pts3D, { ...opts, closed: shouldClose });
    } else {
      this.strokePath3D(pts3D, { taper: true, ...opts, closed: shouldClose });
    }
  }

  // -------------------------------------------------------------------------
  // 2D Calligraphic & Architectural Drawing Primitives
  // -------------------------------------------------------------------------

  strokePath(points, opts = {}) {
    const clean = sanitizePoints(points);
    if (!clean) return;

    const progress = opts.progress !== undefined ? opts.progress : 1;
    const alphaOpt = opts.alpha !== undefined ? opts.alpha : 1;
    if (progress <= 0.0005 || alphaOpt <= 0.001) return;

    const closed = Boolean(opts.closed);
    const taper = opts.taper !== undefined ? opts.taper : true;
    const jitter = opts.jitter || 0;
    const dryBrush = Boolean(opts.dryBrush);
    const dash = opts.dash || null;
    const baseWidth = opts.width !== undefined ? opts.width : 2;
    const baseGlow = opts.glow || 0;

    const styled = adaptStyleStroke(
      opts.color,
      baseWidth,
      alphaOpt,
      baseGlow,
      this.styleMode,
      this.palette,
      this.time
    );

    const sampled = sampleSmoothCurve(clean, closed);
    const sliced = sliceByProgress(sampled, progress);
    const pts = sliced.points;
    const cum = sliced.cum;
    const activeLen = sliced.activeLen;
    if (pts.length < 2 || activeLen < 0.05) return;

    const normals = computeNormals(pts);

    const effectiveJitter = this.styleMode === 'wireframe' ? jitter * 0.2 : jitter;
    if (effectiveJitter > 0.001) {
      for (let i = 0; i < pts.length; i++) {
        const u = activeLen > 0 ? cum[i] / activeLen : 0;
        const envelope = Math.sin(u * Math.PI);
        const nVal = noise2D(pts[i].x * 0.035 + i * 0.13, pts[i].y * 0.035);
        const offset = nVal * effectiveJitter * (0.35 + 0.65 * envelope);
        pts[i] = {
          x: pts[i].x + normals[i].x * offset,
          y: pts[i].y + normals[i].y * offset,
        };
      }
    }

    const ctx = this.ctx;
    ctx.save();
    const parentAlpha = ctx.globalAlpha;
    const effectiveAlpha = clamp(parentAlpha * styled.alpha, 0, 1);
    ctx.globalAlpha = effectiveAlpha;

    if (styled.glow > 0.1) {
      ctx.shadowColor = styled.color;
      ctx.shadowBlur = styled.glow;
    }

    const useRibbon =
      taper &&
      !dash &&
      this.styleMode !== 'wireframe' &&
      styled.width >= 1.05 &&
      pts.length >= 3;

    if (useRibbon) {
      const n = pts.length;
      ctx.fillStyle = styled.color;
      ctx.beginPath();

      for (let i = 0; i < n; i++) {
        const u = activeLen > 0 ? cum[i] / activeLen : i / (n - 1);
        const hw = styled.width * 0.5 * taperProfile(u, closed && progress >= 0.995);
        const lx = pts[i].x + normals[i].x * hw;
        const ly = pts[i].y + normals[i].y * hw;
        if (i === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }

      for (let i = n - 1; i >= 0; i--) {
        const u = activeLen > 0 ? cum[i] / activeLen : i / (n - 1);
        const hw = styled.width * 0.5 * taperProfile(u, closed && progress >= 0.995);
        const rx = pts[i].x - normals[i].x * hw;
        const ry = pts[i].y - normals[i].y * hw;
        ctx.lineTo(rx, ry);
      }

      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = styled.color;
      ctx.lineWidth = styled.width;
      ctx.lineCap = opts.lineCap || 'round';
      ctx.lineJoin = opts.lineJoin || 'round';
      if (dash && Array.isArray(dash)) {
        ctx.setLineDash(dash);
      }
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      if (closed && progress >= 0.995) ctx.closePath();
      ctx.stroke();
    }

    if (dryBrush && this.styleMode !== 'wireframe' && activeLen > 8) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = styled.color;
      ctx.lineCap = 'round';
      const bristleOffsets = [-0.62, 0.58, 0.96];
      for (let b = 0; b < bristleOffsets.length; b++) {
        const mult = bristleOffsets[b];
        const offsetDist = styled.width * (0.45 + Math.abs(mult) * 0.35) * Math.sign(mult);
        ctx.lineWidth = Math.max(0.45, styled.width * (b === 2 ? 0.16 : 0.24));
        ctx.globalAlpha = clamp(effectiveAlpha * (b === 2 ? 0.24 : 0.36), 0, 1);
        ctx.beginPath();
        let penDown = false;
        for (let i = 0; i < pts.length; i++) {
          const u = activeLen > 0 ? cum[i] / activeLen : i / (pts.length - 1);
          const gapNoise = noise2D(u * 9.5 + b * 4.7, pts[i].x * 0.02);
          const skip = u > 0.25 && gapNoise < -0.35 + u * 0.32;
          const bx = pts[i].x + normals[i].x * offsetDist * (0.7 + 0.4 * Math.sin(u * Math.PI));
          const by = pts[i].y + normals[i].y * offsetDist * (0.7 + 0.4 * Math.sin(u * Math.PI));
          if (skip) {
            penDown = false;
          } else if (!penDown) {
            ctx.moveTo(bx, by);
            penDown = true;
          } else {
            ctx.lineTo(bx, by);
          }
        }
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  calligraphicLine(x1, y1, x2, y2, opts = {}) {
    if (
      !Number.isFinite(x1) ||
      !Number.isFinite(y1) ||
      !Number.isFinite(x2) ||
      !Number.isFinite(y2)
    ) {
      return;
    }

    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.05) return;

    const nx = -dy / len;
    const ny = dx / len;
    const curve = opts.curve !== undefined ? opts.curve : opts.bend || 0;

    let pts;
    if (opts.cx !== undefined && opts.cy !== undefined) {
      pts = [
        { x: x1, y: y1 },
        { x: opts.cx, y: opts.cy },
        { x: x2, y: y2 },
      ];
    } else if (Math.abs(curve) > 0.01) {
      pts = [
        { x: x1, y: y1 },
        { x: (x1 + x2) * 0.5 + nx * curve, y: (y1 + y2) * 0.5 + ny * curve },
        { x: x2, y: y2 },
      ];
    } else {
      const microBend = opts.organic ? Math.sin(x1 * 0.03 + y1 * 0.03) * Math.min(4, len * 0.025) : 0;
      pts =
        Math.abs(microBend) > 0.05
          ? [
              { x: x1, y: y1 },
              { x: (x1 + x2) * 0.5 + nx * microBend, y: (y1 + y2) * 0.5 + ny * microBend },
              { x: x2, y: y2 },
            ]
          : [
              { x: x1, y: y1 },
              { x: x2, y: y2 },
            ];
    }

    this.strokePath(pts, { taper: true, ...opts });
  }

  arcStroke(cx, cy, r, startAngle, endAngle, opts = {}) {
    if (
      !Number.isFinite(cx) ||
      !Number.isFinite(cy) ||
      !Number.isFinite(r) ||
      r <= 0.1 ||
      !Number.isFinite(startAngle) ||
      !Number.isFinite(endAngle)
    ) {
      return;
    }

    const sweep = endAngle - startAngle;
    if (Math.abs(sweep) < 0.0005) return;

    const rx = r;
    const ry = opts.radiusY !== undefined ? opts.radiusY : r;
    const arcLen = Math.abs(sweep) * Math.max(rx, ry);
    const segments = clamp(Math.ceil(arcLen / 9), 14, 84);
    const wobble = opts.wobble || 0;
    const effectiveWobble = this.styleMode === 'wireframe' ? wobble * 0.15 : wobble;

    const pts = new Array(segments + 1);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const angle = startAngle + sweep * t;
      let rMod = 1;
      if (effectiveWobble > 0.001) {
        rMod += noise2D(Math.cos(angle) * 2.2 + cx * 0.01, Math.sin(angle) * 2.2 + cy * 0.01) * effectiveWobble;
      }
      pts[i] = {
        x: cx + Math.cos(angle) * rx * rMod,
        y: cy + Math.sin(angle) * ry * rMod,
      };
    }

    const isFullCircle = Math.abs(sweep) >= Math.PI * 1.98;
    const shouldClose = opts.closed !== undefined ? Boolean(opts.closed) : false;
    if (shouldClose && isFullCircle && pts.length > 2) {
      pts.pop();
    }
    this.strokePath(pts, {
      taper: true,
      ...opts,
      closed: shouldClose,
    });
  }

  polyLine(points, opts = {}) {
    const clean = sanitizePoints(points);
    if (!clean) return;

    const progress = opts.progress !== undefined ? opts.progress : 1;
    const alphaOpt = opts.alpha !== undefined ? opts.alpha : 1;
    if (progress <= 0.0005 || alphaOpt <= 0.001) return;

    const closed = Boolean(opts.closed);
    const src = closed ? [...clean, clean[0]] : clean;
    const sliced = sliceByProgress(src, progress);
    const pts = sliced.points;
    if (pts.length < 2) return;

    const styled = adaptStyleStroke(
      opts.color,
      opts.width !== undefined ? opts.width : 1.5,
      alphaOpt,
      opts.glow || 0,
      this.styleMode,
      this.palette,
      this.time
    );

    const ctx = this.ctx;
    ctx.save();
    const parentAlpha = ctx.globalAlpha;
    const effectiveAlpha = clamp(parentAlpha * styled.alpha, 0, 1);
    ctx.globalAlpha = effectiveAlpha;
    ctx.strokeStyle = styled.color;
    ctx.lineWidth = styled.width;
    ctx.lineCap = opts.lineCap || 'round';
    ctx.lineJoin = opts.lineJoin || 'miter';
    ctx.miterLimit = 4;

    if (styled.glow > 0.1) {
      ctx.shadowColor = styled.color;
      ctx.shadowBlur = styled.glow;
    }
    if (opts.dash && Array.isArray(opts.dash)) {
      ctx.setLineDash(opts.dash);
    }

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    if (closed && progress >= 0.995) {
      ctx.closePath();
    }
    ctx.stroke();
    ctx.restore();
  }
}

export function createLineDraw(ctx, camera = null) {
  return new LineDraw(ctx, camera);
}

// ---------------------------------------------------------------------------
// Washi Paper / Blueprint Grid / Kintsugi Obsidian Backdrop + 3D Depth Guides
// ---------------------------------------------------------------------------

const WASHI_FIBERS = (function buildWashiFibers() {
  const fibers = [];
  let s = 42071;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 110; i++) {
    const x = rand();
    const y = rand();
    const angle = (rand() - 0.5) * Math.PI * 0.95;
    const len = 0.015 + rand() * 0.055;
    const bend = (rand() - 0.5) * 0.018;
    const alpha = 0.025 + rand() * 0.045;
    const width = 0.5 + rand() * 0.8;
    fibers.push({ x, y, angle, len, bend, alpha, width });
  }
  return fibers;
})();

const KINTSUGI_DUST = (function buildGoldDust() {
  const dust = [];
  let s = 91823;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 65; i++) {
    dust.push({
      x: rand(),
      y: rand(),
      len: 4 + rand() * 14,
      angle: rand() * Math.PI,
      phase: rand() * Math.PI * 2,
      speed: 0.4 + rand() * 0.9,
      alpha: 0.08 + rand() * 0.16,
    });
  }
  return dust;
})();

const DEPTH_MOTES_3D = (function buildDepthMotes() {
  const motes = [];
  let s = 63109;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 58; i++) {
    motes.push({
      x: rand(),
      y: rand(),
      z: rand(),
      len: 0.28 + rand() * 0.72,
      tilt: (rand() - 0.5) * 0.65,
      phase: rand() * Math.PI * 2,
      speed: 0.35 + rand() * 0.75,
      accent: i % 5 === 0,
    });
  }
  return motes;
})();

export function drawWashiPaper(ctx, width, height, palette, styleMode = 'sumi', time = 0) {
  ctx.save();

  if (styleMode === 'wireframe') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#061224');
    bgGrad.addColorStop(0.55, '#0B1D36');
    bgGrad.addColorStop(1, '#0F2746');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const rad = ctx.createRadialGradient(
      width * 0.62,
      height * 0.45,
      10,
      width * 0.62,
      height * 0.45,
      Math.max(width, height) * 0.72
    );
    rad.addColorStop(0, 'rgba(66, 175, 245, 0.11)');
    rad.addColorStop(1, 'rgba(6, 18, 36, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);

    const minorStep = width < 640 ? 28 : 36;
    const majorStep = minorStep * 4;

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(110, 200, 250, 0.05)';
    ctx.lineWidth = 0.75;
    for (let x = minorStep; x < width; x += minorStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = minorStep; y < height; y += minorStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(130, 215, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let x = majorStep; x < width; x += majorStep) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
    }
    for (let y = majorStep; y < height; y += majorStep) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(165, 232, 255, 0.2)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = majorStep; x < width; x += majorStep) {
      for (let y = majorStep; y < height; y += majorStep) {
        ctx.moveTo(x - 4, y + 0.5);
        ctx.lineTo(x + 5, y + 0.5);
        ctx.moveTo(x + 0.5, y - 4);
        ctx.lineTo(x + 0.5, y + 5);
      }
    }
    ctx.stroke();

    const scanY = ((time * 18) % (height + 120)) - 60;
    const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
    scanGrad.addColorStop(0, 'rgba(104, 216, 255, 0)');
    scanGrad.addColorStop(0.5, 'rgba(104, 216, 255, 0.045)');
    scanGrad.addColorStop(1, 'rgba(104, 216, 255, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, scanY - 24, width, 48);

    ctx.restore();
    return;
  }

  if (styleMode === 'kintsugi') {
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#07080D');
    bgGrad.addColorStop(0.55, '#0E1019');
    bgGrad.addColorStop(1, '#161722');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const sheen = ctx.createRadialGradient(
      width * 0.64,
      height * 0.42,
      10,
      width * 0.64,
      height * 0.42,
      Math.max(width, height) * 0.72
    );
    sheen.addColorStop(0, 'rgba(232, 188, 82, 0.11)');
    sheen.addColorStop(0.45, 'rgba(195, 138, 48, 0.04)');
    sheen.addColorStop(1, 'rgba(7, 8, 13, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);

    ctx.lineCap = 'round';
    for (let i = 0; i < KINTSUGI_DUST.length; i++) {
      const d = KINTSUGI_DUST[i];
      const pulse = 0.55 + 0.45 * Math.sin(time * d.speed + d.phase);
      const x = d.x * width;
      const y = d.y * height;
      const dx = Math.cos(d.angle) * d.len * 0.5;
      const dy = Math.sin(d.angle) * d.len * 0.5;
      ctx.strokeStyle = `rgba(242, 206, 114, ${(d.alpha * pulse).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  const top = (palette && palette.bgTop) || '#F7F1E3';
  const bottom = (palette && palette.bgBottom) || '#E9DEC8';
  const isDark = Boolean(palette && palette.isDark);

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const atmos = ctx.createRadialGradient(
    width * 0.62,
    height * 0.42,
    12,
    width * 0.62,
    height * 0.42,
    Math.max(width, height) * 0.72
  );
  if (isDark) {
    atmos.addColorStop(0, 'rgba(255, 240, 215, 0.045)');
    atmos.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  } else {
    atmos.addColorStop(0, 'rgba(255, 252, 245, 0.42)');
    atmos.addColorStop(1, 'rgba(130, 108, 82, 0.11)');
  }
  ctx.fillStyle = atmos;
  ctx.fillRect(0, 0, width, height);

  const laidSpacing = 26;
  ctx.beginPath();
  ctx.strokeStyle = isDark ? 'rgba(255, 248, 235, 0.018)' : 'rgba(92, 74, 52, 0.024)';
  ctx.lineWidth = 0.6;
  for (let y = laidSpacing; y < height; y += laidSpacing) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
  }
  ctx.stroke();

  const minDim = Math.min(width, height);
  ctx.lineCap = 'round';
  for (let i = 0; i < WASHI_FIBERS.length; i++) {
    const f = WASHI_FIBERS[i];
    const fx = f.x * width;
    const fy = f.y * height;
    const flen = f.len * minDim;
    const ex = fx + Math.cos(f.angle) * flen;
    const ey = fy + Math.sin(f.angle) * flen;
    const cx = (fx + ex) * 0.5 - Math.sin(f.angle) * f.bend * minDim;
    const cy = (fy + ey) * 0.5 + Math.cos(f.angle) * f.bend * minDim;

    ctx.strokeStyle = isDark
      ? `rgba(235, 228, 212, ${(f.alpha * 0.55).toFixed(3)})`
      : `rgba(116, 94, 68, ${(f.alpha * 0.95).toFixed(3)})`;
    ctx.lineWidth = f.width;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
  }

  ctx.restore();
}

function wrapAroundCam(val, center, span) {
  const half = span * 0.5;
  let rel = (val - center + half) % span;
  if (rel < 0) rel += span;
  return center - half + rel;
}

/**
 * Camera-wrapped 3D volumetric depth filaments and Blueprint 3D ground perspective grid
 * so free-camera flight, diving fly-throughs, and full 3D auto-cinema orbits carry immediate
 * foreground, midground, and background parallax everywhere in 3D space.
 */
export function draw3DAtmosphere(draw, palette, styleMode = 'sumi', time = 0, reducedMotion = false) {
  if (!draw || !draw.camera) return;
  const cam = draw.camera;

  if (styleMode === 'wireframe') {
    const groundY = -5.5;
    const span = 64;
    const step = 8;
    const gridOpts = {
      color: 'rgba(110, 206, 250, 0.22)',
      width: 0.75,
      alpha: 0.34,
      fogStart: 24,
      fogEnd: 105,
      depthBias: 18,
      screenWidth: true,
    };

    const snapX = Math.round(cam.pos.x / step) * step;
    const snapZ = Math.round(cam.pos.z / step) * step;
    for (let x = snapX - span; x <= snapX + span; x += step) {
      draw.polyLine3D(
        [
          { x, y: groundY, z: snapZ + span },
          { x, y: groundY, z: snapZ - span * 1.4 },
        ],
        gridOpts
      );
    }
    for (let z = snapZ + span; z >= snapZ - span * 1.4; z -= step) {
      draw.polyLine3D(
        [
          { x: snapX - span, y: groundY, z },
          { x: snapX + span, y: groundY, z },
        ],
        gridOpts
      );
    }
  }

  const moteColor =
    styleMode === 'wireframe'
      ? '#7CE2FF'
      : styleMode === 'kintsugi'
        ? '#F6D37B'
        : palette && palette.isDark
          ? 'rgba(240, 232, 216, 0.62)'
          : 'rgba(72, 58, 42, 0.36)';

  const accentMoteColor =
    styleMode === 'wireframe'
      ? '#FF7C66'
      : styleMode === 'kintsugi'
        ? '#FFE89A'
        : (palette && palette.accent) || '#C93B2B';

  const boxW = 54;
  const boxH = 30;
  const boxD = 64;

  for (let i = 0; i < DEPTH_MOTES_3D.length; i++) {
    const m = DEPTH_MOTES_3D[i];
    const driftX = reducedMotion ? 0 : Math.sin(time * m.speed + m.phase) * 1.2 + time * 0.22;
    const driftY = reducedMotion ? 0 : Math.cos(time * m.speed * 0.72 + m.phase) * 0.65;
    const driftZ = reducedMotion ? 0 : Math.sin(time * m.speed * 0.45 + m.phase * 1.3) * 0.9;

    const px = wrapAroundCam(m.x * boxW + driftX, cam.pos.x, boxW);
    const py = wrapAroundCam(m.y * boxH + driftY, cam.pos.y, boxH);
    const pz = wrapAroundCam(m.z * boxD + driftZ, cam.pos.z - 16, boxD);

    const pulse = reducedMotion ? 0.65 : 0.42 + 0.58 * Math.sin(time * m.speed * 1.4 + m.phase);
    const dx = m.len * 0.55;
    const dy = m.len * m.tilt * 0.55;
    const dz = m.len * 0.32 * Math.cos(m.phase);

    draw.polyLine3D(
      [
        { x: px - dx, y: py - dy, z: pz - dz },
        { x: px + dx, y: py + dy, z: pz + dz },
      ],
      {
        color: m.accent ? accentMoteColor : moteColor,
        width: m.accent ? 1.35 : 1.05,
        alpha: (m.accent ? 0.32 : styleMode === 'sumi' ? 0.22 : 0.32) * pulse,
        fogStart: 16,
        fogEnd: 56,
        nearFade: 2.6,
        depthBias: 6,
      }
    );
  }
}

// ---------------------------------------------------------------------------
// Sweeping True-3D Helical Red-Thread (Akai Ito) Chapter Transition Bridge
// ---------------------------------------------------------------------------

export function drawTransitionThread(ctx, width, height, progress, palette, styleMode, draw) {
  if (progress <= 0.001 || progress >= 0.999) return;

  const p = clamp(progress, 0, 1);
  const fadeAlpha = Math.sin(p * Math.PI);
  if (fadeAlpha <= 0.01) return;

  const threadColor =
    styleMode === 'wireframe'
      ? '#6CE0FF'
      : styleMode === 'kintsugi'
        ? '#FFD96B'
        : (palette && palette.accent) || '#D93B2B';

  const goldColor =
    styleMode === 'wireframe' ? '#D6F5FF' : styleMode === 'sumi' ? '#E8BC52' : '#FFF0B8';

  const lead = easeInOutCubic(Math.min(1, p * 1.32));
  const tail = easeInOutCubic(Math.max(0, (p - 0.22) / 0.78));

  // True 3D spiral ribbon shooting from close foreground across & deep into the 3D scene
  if (draw && draw.camera) {
    const cam = draw.camera;
    cam.updateBasis();
    const r = cam.right;
    const uVec = cam.up;
    const f = cam.forward;

    const mainPts3D = [];
    const echoPts3D = [];
    const segs = 34;

    for (let i = 0; i <= segs; i++) {
      const s = lerp(tail, lead, i / segs);
      // Sweeps across X while spiraling forward in depth Z (from depth 4.5 -> 36)
      const depth = lerp(4.6, 36.0, Math.pow(s, 0.92));
      const sweepX = lerp(-6.2, 6.8, s) * (depth / 12.0);
      const helixAng = s * Math.PI * 3.8 + p * 4.5;
      const helixR = (0.48 + Math.sin(s * Math.PI) * 1.15) * (depth / 14.0);
      const localX = sweepX + Math.cos(helixAng) * helixR * 0.55;
      const localY = -0.55 + Math.sin(helixAng) * helixR + (s - 0.5) * 2.2;

      mainPts3D.push({
        x: cam.pos.x + r.x * localX + uVec.x * localY + f.x * depth,
        y: cam.pos.y + r.y * localX + uVec.y * localY + f.y * depth,
        z: cam.pos.z + r.z * localX + uVec.z * localY + f.z * depth,
      });

      const echoX = localX + Math.sin(helixAng * 1.5 + 1.2) * 0.34;
      const echoY = localY + Math.cos(helixAng * 1.5 + 1.2) * 0.34;
      echoPts3D.push({
        x: cam.pos.x + r.x * echoX + uVec.x * echoY + f.x * (depth + 0.5),
        y: cam.pos.y + r.y * echoX + uVec.y * echoY + f.y * (depth + 0.5),
        z: cam.pos.z + r.z * echoX + uVec.z * echoY + f.z * (depth + 0.5),
      });
    }

    draw.begin3D();
    draw.strokePath3D(mainPts3D, {
      color: threadColor,
      width: 3.8,
      alpha: fadeAlpha * 0.92,
      taper: true,
      dryBrush: styleMode === 'sumi',
      glow: styleMode === 'sumi' ? 12 : 18,
      fogStart: 35,
      fogEnd: 110,
      nearFade: 1.4,
    });
    draw.strokePath3D(echoPts3D, {
      color: goldColor,
      width: 1.45,
      alpha: fadeAlpha * 0.58,
      taper: true,
      glow: 8,
      fogStart: 35,
      fogEnd: 110,
      nearFade: 1.4,
    });
    draw.flush3D();
    return;
  }

  // Legacy 2D fallback if called without a 3D camera
  const baseY = height * 0.56;
  const pts = [];
  const segs = 28;

  for (let i = 0; i <= segs; i++) {
    const t = lerp(tail, lead, i / segs);
    const x = lerp(-width * 0.04, width * 1.04, t);
    const wave =
      Math.sin(t * Math.PI * 2.4 + p * 3.2) * (height * 0.045) +
      Math.sin(t * Math.PI * 5.2 - p * 2.1) * (height * 0.014);
    pts.push({ x, y: baseY + wave });
  }

  draw.strokePath(pts, {
    color: threadColor,
    width: 3.4,
    alpha: fadeAlpha * 0.88,
    taper: true,
    dryBrush: styleMode === 'sumi',
    glow: styleMode === 'sumi' ? 10 : 16,
  });

  const echoPts = pts.map((pt, idx) => ({
    x: pt.x,
    y: pt.y + Math.sin(idx * 0.45 + p * 5) * 9,
  }));
  draw.strokePath(echoPts, {
    color: goldColor,
    width: 1.2,
    alpha: fadeAlpha * 0.48,
    taper: true,
    glow: 6,
  });
}

// ---------------------------------------------------------------------------
// UserInkLayer: True 3D World-Space Ink Strokes + Akai Ito Trail + Ripples
// ---------------------------------------------------------------------------

export class UserInkLayer {
  constructor() {
    this.trail = [];
    this.strokes = [];
    this.activeStroke = null;
    this.ripples = [];
    this.maxTrailPoints = 30;
    this.trailLifetime = 0.58;
    this.maxStrokes = 48;
    this.defaultDrawDepth = 16;
  }

  addTrailPoint(x, y, time) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const last = this.trail[this.trail.length - 1];
    if (last) {
      const dist = Math.hypot(x - last.x, y - last.y);
      const dt = time - last.time;
      if (dist > 110 || dt > 0.18 || dt < 0) {
        this.trail = [{ x, y, time }];
        return;
      }
      if (dist < 3.5) {
        last.time = time;
        return;
      }
    }
    this.trail.push({ x, y, time });
    if (this.trail.length > this.maxTrailPoints) {
      this.trail.shift();
    }
  }

  clearTrail() {
    this.trail = [];
  }

  /**
   * Starts a 3D world-space user stroke via camera.unprojectAtDepth(x, y, depth).
   * Also remains backwards-compatible with legacy 2D (x, y, width, height, palette, styleMode) calls.
   */
  startStroke(x, y, cameraOrWidth, paletteOrHeight, styleModeOrPalette, depthOrStyleMode) {
    const isCamera = cameraOrWidth && typeof cameraOrWidth.unprojectAtDepth === 'function';

    if (isCamera) {
      const camera = cameraOrWidth;
      const palette = paletteOrHeight;
      const styleMode = styleModeOrPalette || 'sumi';
      const depth = Number.isFinite(depthOrStyleMode) ? depthOrStyleMode : this.defaultDrawDepth;
      const color = this._pickStrokeColor(palette, styleMode);
      const p3 = camera.unprojectAtDepth(x, y, depth);
      this.activeStroke = {
        is3D: true,
        points3D: [p3],
        color,
        width: 3.8,
        styleMode,
        depth,
        createdAt: (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001,
        totalDist: 0,
        lastX: x,
        lastY: y,
        seed: Math.random() * 100,
      };
      return;
    }

    // Legacy 2D fallback
    const w = Math.max(1, cameraOrWidth || 1);
    const h = Math.max(1, paletteOrHeight || 1);
    const palette = styleModeOrPalette;
    const styleMode = depthOrStyleMode || 'sumi';
    const color = this._pickStrokeColor(palette, styleMode);
    this.activeStroke = {
      is3D: false,
      points: [{ nx: x / w, ny: y / h, t: 0 }],
      color,
      width: 3.6,
      styleMode,
      createdAt: (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001,
      totalDist: 0,
      lastX: x,
      lastY: y,
      seed: Math.random() * 100,
    };
  }

  extendStroke(x, y, cameraOrWidth, depthOrHeight) {
    if (!this.activeStroke) return false;
    const dx = x - this.activeStroke.lastX;
    const dy = y - this.activeStroke.lastY;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return false;

    this.activeStroke.totalDist += dist;
    this.activeStroke.lastX = x;
    this.activeStroke.lastY = y;

    if (this.activeStroke.is3D && cameraOrWidth && typeof cameraOrWidth.unprojectAtDepth === 'function') {
      const depth = Number.isFinite(depthOrHeight)
        ? depthOrHeight
        : this.activeStroke.depth || this.defaultDrawDepth;
      const p3 = cameraOrWidth.unprojectAtDepth(x, y, depth);
      this.activeStroke.points3D.push(p3);

      if (this.activeStroke.points3D.length > 260) {
        this.strokes.push(this.activeStroke);
        if (this.strokes.length > this.maxStrokes) this.strokes.shift();
        const tail = this.activeStroke.points3D[this.activeStroke.points3D.length - 1];
        this.activeStroke = {
          ...this.activeStroke,
          points3D: [tail],
          seed: Math.random() * 100,
        };
      }
      return this.activeStroke.totalDist >= 8;
    }

    // Legacy 2D fallback
    const w = Math.max(1, cameraOrWidth || 1);
    const h = Math.max(1, depthOrHeight || 1);
    this.activeStroke.points.push({
      nx: x / w,
      ny: y / h,
      t: this.activeStroke.points.length,
    });
    if (this.activeStroke.points.length > 260) {
      this.strokes.push(this.activeStroke);
      if (this.strokes.length > this.maxStrokes) this.strokes.shift();
      const tail = this.activeStroke.points[this.activeStroke.points.length - 1];
      this.activeStroke = {
        ...this.activeStroke,
        points: [tail],
        seed: Math.random() * 100,
      };
    }
    return this.activeStroke.totalDist >= 8;
  }

  endStroke(discard = false) {
    if (!this.activeStroke) return false;
    const ptCount = this.activeStroke.is3D
      ? this.activeStroke.points3D.length
      : this.activeStroke.points.length;
    const kept = !discard && ptCount >= 2 && this.activeStroke.totalDist >= 8;
    if (kept) {
      this.strokes.push(this.activeStroke);
      if (this.strokes.length > this.maxStrokes) {
        this.strokes.shift();
      }
    }
    this.activeStroke = null;
    return kept;
  }

  addRipple(x, y, opts = {}) {
    let pos3D = opts.pos3D || null;
    let basis = opts.basis || null;
    if (!pos3D && opts.camera && typeof opts.camera.unprojectAtDepth === 'function') {
      const cam = opts.camera;
      cam.updateBasis();
      pos3D = cam.unprojectAtDepth(x, y, opts.depth || this.defaultDrawDepth);
      basis = {
        u: { x: cam.right.x, y: cam.right.y, z: cam.right.z },
        v: { x: cam.up.x, y: cam.up.y, z: cam.up.z },
      };
    }

    this.ripples.push({
      x,
      y,
      pos3D,
      basis,
      age: 0,
      maxAge: opts.maxAge || 2.1,
      maxRadius: opts.maxRadius || 115,
      maxRadius3D: opts.maxRadius3D || 2.6,
      color: opts.color || null,
      rings: opts.rings || 3,
    });
    if (this.ripples.length > 18) {
      this.ripples.shift();
    }
  }

  clear() {
    this.strokes = [];
    this.activeStroke = null;
  }

  hasStrokes() {
    return (
      this.strokes.length > 0 ||
      Boolean(this.activeStroke && this.activeStroke.totalDist >= 8)
    );
  }

  getStrokeCount() {
    return (
      this.strokes.length +
      (this.activeStroke && this.activeStroke.totalDist >= 8 ? 1 : 0)
    );
  }

  getRipples() {
    return this.ripples;
  }

  update(dt, time) {
    const cutoff = time - this.trailLifetime;
    while (this.trail.length > 0 && this.trail[0].time < cutoff) {
      this.trail.shift();
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age >= r.maxAge) {
        this.ripples.splice(i, 1);
      }
    }
  }

  _pickStrokeColor(palette, styleMode) {
    if (styleMode === 'wireframe') return '#6CE0FF';
    if (styleMode === 'kintsugi') return '#FFD96B';
    if (palette && palette.isDark) return palette.accent || '#E8BC52';
    return (palette && palette.accent) || '#C93B2B';
  }

  render(draw, width, height, palette, styleMode, time, reducedMotion) {
    const allStrokes = this.activeStroke
      ? [...this.strokes, this.activeStroke]
      : this.strokes;

    // 1. 3D World-Space User Strokes & 3D Ripples (depth-sorted in 3D space!)
    const has3D =
      Boolean(draw.camera) &&
      (allStrokes.some((st) => st.is3D) || this.ripples.some((rp) => Boolean(rp.pos3D)));

    if (has3D) {
      draw.begin3D();

      for (let i = 0; i < this.ripples.length; i++) {
        const rp = this.ripples[i];
        if (!rp.pos3D) continue;
        const p = clamp(rp.age / rp.maxAge, 0, 1);
        const baseColor =
          rp.color ||
          (styleMode === 'wireframe'
            ? '#6CE0FF'
            : styleMode === 'kintsugi'
              ? '#FFD96B'
              : (palette && palette.accent) || '#C93B2B');

        for (let ring = 0; ring < rp.rings; ring++) {
          const ringDelay = ring * 0.14;
          const rpLocal = clamp((p - ringDelay) / (1 - ringDelay), 0, 1);
          if (rpLocal <= 0 || rpLocal >= 1) continue;
          const radius3D = 0.18 + easeOutCubic(rpLocal) * rp.maxRadius3D * (1 - ring * 0.18);
          const alpha = (1 - rpLocal) * (1 - rpLocal) * (ring === 0 ? 0.68 : 0.38);
          draw.arc3D(rp.pos3D, radius3D, rp.basis || 'xy', -Math.PI * 0.15, Math.PI * 1.92, {
            color: baseColor,
            width: lerp(2.3, 0.7, rpLocal),
            alpha,
            taper: true,
            wobble: 0.025,
            segments: 36,
            glow: styleMode === 'sumi' ? 5 : 10,
            fogStart: 40,
            fogEnd: 180,
          });
        }
      }

      const breatheAmp = reducedMotion ? 0 : 0.055;
      for (let s = 0; s < allStrokes.length; s++) {
        const st = allStrokes[s];
        if (!st.is3D || !st.points3D || st.points3D.length < 2) continue;

        const pts3D = new Array(st.points3D.length);
        for (let i = 0; i < st.points3D.length; i++) {
          const pt = st.points3D[i];
          if (breatheAmp > 0) {
            const wave = Math.sin(time * 1.5 + st.seed + i * 0.2) * breatheAmp;
            const drift = Math.cos(time * 1.1 + st.seed + i * 0.14) * breatheAmp * 0.6;
            pts3D[i] = {
              x: pt.x + drift,
              y: pt.y + wave,
              z: pt.z + drift * 0.5,
            };
          } else {
            pts3D[i] = pt;
          }
        }

        const strokeColor =
          styleMode === 'wireframe'
            ? '#6CE0FF'
            : styleMode === 'kintsugi'
              ? '#FFE07D'
              : st.color;

        draw.strokePath3D(pts3D, {
          color: strokeColor,
          width: st.width || 3.8,
          alpha: 0.9,
          taper: true,
          dryBrush: styleMode === 'sumi',
          glow: styleMode === 'sumi' ? 8 : 14,
          fogStart: 45,
          fogEnd: 190,
        });

        draw.strokePath3D(pts3D, {
          color: styleMode === 'wireframe' ? '#FFFFFF' : '#FFF1C2',
          width: 1.05,
          alpha: 0.48,
          taper: true,
          glow: 4,
          fogStart: 45,
          fogEnd: 190,
          depthBias: -0.05,
        });
      }

      draw.flush3D();
    }

    // 2. Fallback 2D Ripples & Legacy 2D Strokes (if any without 3D world positions)
    for (let i = 0; i < this.ripples.length; i++) {
      const rp = this.ripples[i];
      if (rp.pos3D && draw.camera) continue;
      const p = clamp(rp.age / rp.maxAge, 0, 1);
      const baseColor =
        rp.color ||
        (styleMode === 'wireframe'
          ? '#6CE0FF'
          : styleMode === 'kintsugi'
            ? '#FFD96B'
            : (palette && palette.accent) || '#C93B2B');

      for (let ring = 0; ring < rp.rings; ring++) {
        const ringDelay = ring * 0.14;
        const rpLocal = clamp((p - ringDelay) / (1 - ringDelay), 0, 1);
        if (rpLocal <= 0 || rpLocal >= 1) continue;
        const radius = 6 + easeOutCubic(rpLocal) * rp.maxRadius * (1 - ring * 0.18);
        const alpha = (1 - rpLocal) * (1 - rpLocal) * (ring === 0 ? 0.65 : 0.38);
        draw.arcStroke(rp.x, rp.y, radius, -Math.PI * 0.15, Math.PI * 1.92, {
          color: baseColor,
          width: lerp(2.2, 0.7, rpLocal),
          alpha,
          taper: true,
          wobble: 0.025,
          glow: styleMode === 'sumi' ? 4 : 10,
        });
      }
    }

    for (let s = 0; s < allStrokes.length; s++) {
      const st = allStrokes[s];
      if (st.is3D || !st.points || st.points.length < 2) continue;

      const pts = new Array(st.points.length);
      const breatheAmp = reducedMotion ? 0 : 1.4;
      for (let i = 0; i < st.points.length; i++) {
        const pt = st.points[i];
        const wave =
          breatheAmp > 0 ? Math.sin(time * 1.4 + st.seed + i * 0.18) * breatheAmp : 0;
        pts[i] = {
          x: pt.nx * width + wave * 0.45,
          y: pt.ny * height + wave,
        };
      }

      const strokeColor =
        styleMode === 'wireframe'
          ? '#6CE0FF'
          : styleMode === 'kintsugi'
            ? '#FFE07D'
            : st.color;

      draw.strokePath(pts, {
        color: strokeColor,
        width: 3.6,
        alpha: 0.88,
        taper: true,
        dryBrush: styleMode === 'sumi',
        glow: styleMode === 'sumi' ? 8 : 14,
      });

      draw.strokePath(pts, {
        color: styleMode === 'wireframe' ? '#FFFFFF' : '#FFF1C2',
        width: 1.0,
        alpha: 0.45,
        taper: true,
        glow: 4,
      });
    }

    // 3. Cursor Red Thread (Akai Ito) ephemeral ribbon trail
    if (this.trail.length >= 2 && !reducedMotion) {
      const trailColor =
        styleMode === 'wireframe'
          ? '#72E4FF'
          : styleMode === 'kintsugi'
            ? '#FFD96B'
            : (palette && palette.accent) || '#D93B2B';

      const newestAge = time - this.trail[this.trail.length - 1].time;
      const trailAlpha = clamp(1 - newestAge / this.trailLifetime, 0, 1) * 0.68;

      if (trailAlpha > 0.02) {
        draw.strokePath(this.trail, {
          color: trailColor,
          width: 2.2,
          alpha: trailAlpha,
          taper: true,
          glow: styleMode === 'sumi' ? 7 : 12,
        });
      }
    }
  }
}
