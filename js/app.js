/**
 * SEN (線) — The Red Thread of Dawn
 * Main Application Controller: True 3D DPR Canvas Loop, Cinematic Auto-Look,
 * Free 3D Orbit & WASD/QE Flight, 3D World-Space Ink Painting,
 * Chapter Choreography, Style Modes, & Procedural Koto Audio.
 */

import { CHAPTERS, STYLE_MODES, STYLE_LABELS } from './storyData.js';
import { createEarlyScenes } from './scenesEarly.js';
import { createLateScenes } from './scenesLate.js';
import {
  Camera3D,
  createLineDraw,
  drawWashiPaper,
  draw3DAtmosphere,
  drawTransitionThread,
  UserInkLayer,
  clamp,
  lerp,
  easeInOutCubic,
} from './lineEngine.js';
import { SoundEngine } from './audio.js';

const ENTER_DURATION = 2.2;
const EXIT_DURATION = 0.85;
const THREAD_DURATION = 1.25;
const AUTOPLAY_DURATION = 16.0;
const USER_OVERRIDE_IDLE_SECONDS = 5.0;
const DRAW_DEPTH_3D = 16;

// ---------------------------------------------------------------------------
// Palette & Angle Math Helpers
// ---------------------------------------------------------------------------

function parseHex(hex) {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return null;
  let h = hex.slice(1);
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (h.length < 6) return null;
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function lerpHex(hexA, hexB, t) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  if (!a || !b) return t < 0.5 ? hexA : hexB;
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1)}`;
}

function blendBackgroundPalette(fromPal, toPal, t) {
  if (!fromPal || t >= 0.999) return toPal;
  if (t <= 0.001) return fromPal;
  const k = easeInOutCubic(t);
  return {
    ...toPal,
    bgTop: lerpHex(fromPal.bgTop, toPal.bgTop, k),
    bgBottom: lerpHex(fromPal.bgBottom, toPal.bgBottom, k),
    isDark: k < 0.5 ? fromPal.isDark : toPal.isDark,
  };
}

function shortestAngleDelta(from, to) {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function computeLookAnglesFromTo(pos, target) {
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dz = target.z - pos.z;
  const horiz = Math.hypot(dx, dz);
  return {
    yaw: horiz > 1e-6 ? Math.atan2(dx, -dz) : 0,
    pitch: clamp(Math.atan2(dy, Math.max(horiz, 1e-6)), -1.35, 1.35),
  };
}

function resolveCameraSpec(spec) {
  const pos = {
    x: spec && spec.pos && Number.isFinite(spec.pos.x) ? spec.pos.x : 0,
    y: spec && spec.pos && Number.isFinite(spec.pos.y) ? spec.pos.y : 2.5,
    z: spec && spec.pos && Number.isFinite(spec.pos.z) ? spec.pos.z : 14,
  };

  let target = null;
  if (
    spec &&
    spec.target &&
    Number.isFinite(spec.target.x) &&
    Number.isFinite(spec.target.y) &&
    Number.isFinite(spec.target.z)
  ) {
    target = { x: spec.target.x, y: spec.target.y, z: spec.target.z };
  }

  let yaw = Number.isFinite(spec && spec.yaw) ? spec.yaw : 0;
  let pitch = Number.isFinite(spec && spec.pitch) ? clamp(spec.pitch, -1.35, 1.35) : 0;
  if (target) {
    const angles = computeLookAnglesFromTo(pos, target);
    if (!Number.isFinite(spec && spec.yaw)) yaw = angles.yaw;
    if (!Number.isFinite(spec && spec.pitch)) pitch = angles.pitch;
  } else {
    const cp = Math.cos(pitch);
    target = {
      x: pos.x + Math.sin(yaw) * cp * 24,
      y: pos.y + Math.sin(pitch) * 24,
      z: pos.z - Math.cos(yaw) * cp * 24,
    };
  }

  const roll = Number.isFinite(spec && spec.roll) ? clamp(spec.roll, -0.5, 0.5) : 0;
  const fov = Number.isFinite(spec && spec.fov) ? clamp(spec.fov, 26, 105) : 58;
  const shot = typeof (spec && spec.shot) === 'string' ? spec.shot : '';
  const trackProgress = Number.isFinite(spec && spec.trackProgress) ? spec.trackProgress : 0;

  return { pos, target, yaw, pitch, roll, fov, shot, trackProgress };
}

// ---------------------------------------------------------------------------
// App Initialization
// ---------------------------------------------------------------------------

function initApp() {
  const canvas = document.getElementById('story-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  // DOM References (all optional 3D controls safely guarded)
  const dom = {
    body: document.body,
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    numeral: document.getElementById('chapter-numeral'),
    kanji: document.getElementById('chapter-kanji'),
    romaji: document.getElementById('chapter-romaji'),
    title: document.getElementById('chapter-title'),
    lines: document.getElementById('chapter-lines'),
    hanko: document.getElementById('hanko-kanji'),
    announcer: document.getElementById('chapter-announcer'),
    hint: document.getElementById('interaction-hint'),
    progressFill: document.getElementById('progress-fill'),
    chapterNav: document.getElementById('chapter-nav'),
    dots: Array.from(document.querySelectorAll('#chapter-nav .chapter-dot[data-index]')),
    btnAutoplay: document.getElementById('btn-autoplay'),
    themeSwitcher: document.getElementById('theme-switcher'),
    themeChips: Array.from(document.querySelectorAll('.theme-chip[data-style-option]')),
    btnStageStyle: document.getElementById('btn-stage-style'),
    styleLabel: document.getElementById('style-label'),
    btnClearInk: document.getElementById('btn-clear-ink'),
    btnSound: document.getElementById('btn-sound'),
    soundLabel: document.getElementById('sound-label'),
    btnZen: document.getElementById('btn-zen'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    // 3D & Fullscreen Stage Controls
    stage: document.getElementById('canvas-stage'),
    sidePanel: document.getElementById('side-panel'),
    btnFullscreen: document.getElementById('btn-fullscreen'),
    btnAutoFullscreen: document.getElementById('btn-auto-fullscreen'),
    heroPlayTitle: document.getElementById('hero-play-title'),
    heroPlaySub: document.getElementById('hero-play-sub'),
    stageFloatingBar: document.getElementById('stage-floating-bar'),
    stageCaption: document.getElementById('stage-caption'),
    btnStagePrev: document.getElementById('btn-stage-prev'),
    btnStageAuto: document.getElementById('btn-stage-auto'),
    stagePlayLabel: document.getElementById('stage-play-label'),
    btnStageNext: document.getElementById('btn-stage-next'),
    btnStageSound: document.getElementById('btn-stage-sound'),
    btnExitFullscreen: document.getElementById('btn-exit-fullscreen'),
    btnCinematic: document.getElementById('btn-cinematic'),
    btnDrawMode: document.getElementById('btn-draw-mode'),
    drawModeLabel: document.getElementById('draw-mode-label'),
    btnResetCam: document.getElementById('btn-reset-cam'),
    cameraBadge: document.getElementById('camera-badge'),
  };

  // Core Systems
  const camera = new Camera3D({ fov: 58 });
  const draw = createLineDraw(ctx, camera);
  const userInk = new UserInkLayer();
  const sound = new SoundEngine();
  const scenes = [...createEarlyScenes(), ...createLateScenes()];

  // Reduced Motion Media Query
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  // OS-level preference (Windows "Show animations" off => reduce). Kept separate from
  // the *effective* flag: explicitly pressing Auto or Cinematic opts into full 3D camera
  // flight instead of freezing on one static frame.
  let systemReducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  let userMotionOptIn = false;
  let reducedMotion = systemReducedMotion;

  // Runtime State
  let width = Math.max(1, (dom.stage && dom.stage.clientWidth) || window.innerWidth);
  let height = Math.max(1, (dom.stage && dom.stage.clientHeight) || window.innerHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let currentIndex = 0;
  let prevIndex = -1;
  let styleMode = STYLE_MODES[0] || 'sumi';
  let autoplay = false;
  let zenMode = false;
  let fullscreen = false;
  let nativeFullscreenActive = false;
  let stageIdleTimer = null;
  let cinematicEnabled = true;
  let drawMode = false;

  let elapsedTime = 0;
  let cinematicTime = 0;
  let enterProgress = reducedMotion ? 1 : 0;
  let exitProgress = 1;
  let threadProgress = 1;
  let autoplayTimer = 0;
  let lastFrameTs = 0;
  let transitionTimer = null;

  // 3D Camera Control & Physics State
  let userOverrideTimer = 0;
  let resettingCamera = false;
  let chapterFlightBlend = 0;
  let orbitFocus = { x: 2, y: 1, z: -22 };
  let orbitDist = 24;

  let dragVelYaw = 0;
  let dragVelPitch = 0;
  let dollyVel = 0;
  const moveVel = { forward: 0, right: 0, up: 0 };
  const keysDown = new Set();

  let smoothPointerNx = 0.5;
  let smoothPointerNy = 0.5;
  let lastBadgeText = '';
  let lastStageCaption = '';
  let activeShotName = '';
  let activeTrackProgress = 0;

  const pointer = {
    x: width * 0.58,
    y: height * 0.48,
    nx: 0.58,
    ny: 0.48,
    vx: 0,
    vy: 0,
    active: false,
    down: false,
  };

  let gesture = null;
  const activePointers = new Map();
  let lastPinchDist = 0;

  // -------------------------------------------------------------------------
  // Scene Camera Queries & Smooth Orbit Helpers
  // -------------------------------------------------------------------------

  function getSceneDefaultSpec(scene) {
    if (scene && typeof scene.getDefaultCamera === 'function') {
      return resolveCameraSpec(scene.getDefaultCamera());
    }
    return resolveCameraSpec(null);
  }

  function getSceneCinematicSpec(scene, t, enter, reduced) {
    if (scene && typeof scene.getCinematicCamera === 'function') {
      return resolveCameraSpec(scene.getCinematicCamera(t, enter, reduced));
    }
    return getSceneDefaultSpec(scene);
  }

  function snapCameraToSpec(spec) {
    camera.pos.x = spec.pos.x;
    camera.pos.y = spec.pos.y;
    camera.pos.z = spec.pos.z;
    camera.yaw = spec.yaw;
    camera.pitch = spec.pitch;
    camera.roll = spec.roll;
    camera.fov = spec.fov;
    camera.updateBasis(true);
    activeShotName = spec.shot || '';
    activeTrackProgress = spec.trackProgress || 0;

    orbitFocus = { x: spec.target.x, y: spec.target.y, z: spec.target.z };
    orbitDist = clamp(
      Math.hypot(
        camera.pos.x - orbitFocus.x,
        camera.pos.y - orbitFocus.y,
        camera.pos.z - orbitFocus.z
      ),
      8,
      46
    );
  }

  function syncOrbitAnchorFromCurrentGaze() {
    camera.updateBasis();
    const defSpec = getSceneDefaultSpec(scenes[currentIndex]);
    const distToDefaultTarget = Math.hypot(
      camera.pos.x - defSpec.target.x,
      camera.pos.y - defSpec.target.y,
      camera.pos.z - defSpec.target.z
    );
    orbitDist = clamp(distToDefaultTarget, 9, 40);
    orbitFocus = {
      x: camera.pos.x + camera.forward.x * orbitDist,
      y: camera.pos.y + camera.forward.y * orbitDist,
      z: camera.pos.z + camera.forward.z * orbitDist,
    };
  }

  function applyOrbitDelta(dYaw, dPitch) {
    if (Math.abs(dYaw) < 1e-6 && Math.abs(dPitch) < 1e-6) return;
    camera.yaw += dYaw;
    camera.pitch = clamp(camera.pitch + dPitch, -1.24, 1.24);
    camera.updateBasis(true);

    camera.pos.x = orbitFocus.x - camera.forward.x * orbitDist;
    camera.pos.y = orbitFocus.y - camera.forward.y * orbitDist;
    camera.pos.z = orbitFocus.z - camera.forward.z * orbitDist;
  }

  function markUserControl(seconds = USER_OVERRIDE_IDLE_SECONDS) {
    userOverrideTimer = Math.max(userOverrideTimer, seconds);
    resettingCamera = false;
    chapterFlightBlend = 0;
  }

  function hasMovementKeysHeld() {
    return (
      keysDown.has('KeyW') ||
      keysDown.has('KeyS') ||
      keysDown.has('KeyA') ||
      keysDown.has('KeyD') ||
      keysDown.has('KeyQ') ||
      keysDown.has('KeyE') ||
      keysDown.has('KeyC') ||
      keysDown.has('ArrowUp') ||
      keysDown.has('ArrowDown')
    );
  }

  // -------------------------------------------------------------------------
  // Canvas Sizing (DPR-Aware)
  // -------------------------------------------------------------------------

  function resize() {
    const stageRect = dom.stage ? dom.stage.getBoundingClientRect() : null;
    width = Math.max(
      1,
      Math.round((stageRect && stageRect.width) || (dom.stage && dom.stage.clientWidth) || window.innerWidth)
    );
    height = Math.max(
      1,
      Math.round((stageRect && stageRect.height) || (dom.stage && dom.stage.clientHeight) || window.innerHeight)
    );
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    camera.setSize(width, height);

    for (let i = 0; i < scenes.length; i++) {
      if (scenes[i] && typeof scenes[i].init === 'function') {
        scenes[i].init(width, height);
      }
    }
  }

  // -------------------------------------------------------------------------
  // UI Synchronization
  // -------------------------------------------------------------------------

  function updateThemeColorMeta() {
    if (!dom.themeMeta) return;
    if (styleMode === 'wireframe') {
      dom.themeMeta.setAttribute('content', '#081426');
    } else if (styleMode === 'kintsugi') {
      dom.themeMeta.setAttribute('content', '#07080B');
    } else {
      const ch = CHAPTERS[currentIndex];
      dom.themeMeta.setAttribute('content', (ch && ch.palette && ch.palette.bgTop) || '#F7F1E3');
    }
  }

  function syncClearInkButton() {
    if (!dom.btnClearInk) return;
    dom.btnClearInk.hidden = !userInk.hasStrokes();
  }

  function syncCinematicUI() {
    if (dom.btnCinematic) {
      dom.btnCinematic.setAttribute('aria-pressed', String(cinematicEnabled));
      dom.btnCinematic.classList.toggle('is-active', cinematicEnabled);
    }
    syncCameraBadge();
  }

  function syncDrawModeUI() {
    dom.body.classList.toggle('is-draw-mode', drawMode);
    if (dom.btnDrawMode) {
      dom.btnDrawMode.setAttribute('aria-pressed', String(drawMode));
      dom.btnDrawMode.classList.toggle('is-active', drawMode);
    }
    if (dom.drawModeLabel) {
      dom.drawModeLabel.textContent = drawMode ? 'Draw 3D' : 'Orbit 3D';
    }
    syncCameraBadge();
  }

  function syncSoundUI(enabled) {
    if (dom.btnSound) {
      dom.btnSound.setAttribute('aria-pressed', String(enabled));
      dom.btnSound.classList.toggle('is-active', enabled);
    }
    if (dom.btnStageSound) {
      dom.btnStageSound.setAttribute('aria-pressed', String(enabled));
      dom.btnStageSound.classList.toggle('is-active', enabled);
    }
    if (dom.soundLabel) {
      dom.soundLabel.textContent = enabled ? 'Sound On' : 'Muted';
    }
  }

  function syncPlayPauseUI() {
    if (dom.btnAutoplay) {
      dom.btnAutoplay.setAttribute('aria-pressed', String(autoplay));
      dom.btnAutoplay.classList.toggle('is-active', autoplay);
    }
    if (dom.btnStageAuto) {
      dom.btnStageAuto.setAttribute('aria-pressed', String(autoplay));
      dom.btnStageAuto.classList.toggle('is-active', autoplay);
    }
    if (dom.btnAutoFullscreen) {
      dom.btnAutoFullscreen.setAttribute('aria-pressed', String(autoplay));
      dom.btnAutoFullscreen.classList.toggle('is-active', autoplay);
    }
    if (dom.heroPlayTitle) {
      dom.heroPlayTitle.textContent = autoplay ? 'Pause Story' : 'Play Fullscreen Story';
    }
    if (dom.heroPlaySub) {
      dom.heroPlaySub.textContent = autoplay
        ? 'Playing Auto 3D · Click to pause'
        : sound.isEnabled()
        ? 'Auto 3D Cinema · Fullscreen · Sound On'
        : 'Auto 3D Cinema · Fullscreen · Muted';
    }
    if (dom.stagePlayLabel) {
      dom.stagePlayLabel.textContent = autoplay ? 'Pause' : 'Play';
    }
  }

  function syncStageCaption() {
    if (!dom.stageCaption) return;
    const ch = CHAPTERS[currentIndex];
    const kanji = (ch && ch.kanji) || '';
    const modeText = autoplay
      ? 'Auto 3D Cinema'
      : cinematicEnabled && userOverrideTimer <= 0
      ? 'Cinematic 3D'
      : 'Free 3D';
    const nextCaption = activeShotName ? `${kanji} · ${modeText} · ${activeShotName}` : `${kanji} · ${modeText}`;
    if (nextCaption !== lastStageCaption) {
      lastStageCaption = nextCaption;
      dom.stageCaption.textContent = nextCaption;
    }
  }

  function syncCameraBadge() {
    syncStageCaption();
    if (!dom.cameraBadge) return;
    let nextText;
    if (drawMode) {
      nextText = 'Draw 3D Ink · Drag to paint in space · Right-drag or toggle to orbit';
    } else if (!cinematicEnabled || userOverrideTimer > 0) {
      nextText = 'Free 3D Camera · Drag to orbit · WASD / QE to fly · Scroll to dolly · R reset';
    } else if (autoplay) {
      nextText = activeShotName
        ? `Auto 3D Cinema · ${activeShotName}`
        : 'Auto 3D Cinema · Full 3D Orbital Tour · Drag to explore';
    } else if (reducedMotion) {
      nextText = 'Still 3D view (system reduced-motion) · Press Auto or Cinematic for 3D flight · Drag to orbit';
    } else {
      nextText = activeShotName
        ? `Cinematic 3D · ${activeShotName} · Drag to orbit`
        : 'Cinematic 3D · Drag to orbit · WASD to fly · Scroll to dolly';
    }
    if (nextText !== lastBadgeText) {
      lastBadgeText = nextText;
      dom.cameraBadge.textContent = nextText;
    }
  }

  function syncProgressTrack() {
    if (!dom.progressFill) return;
    const total = Math.max(1, CHAPTERS.length - 1);
    let pct = (currentIndex / total) * 100;
    if (autoplay && currentIndex < total) {
      const segment = (1 / total) * 100;
      pct += clamp(autoplayTimer / AUTOPLAY_DURATION, 0, 1) * segment;
    }
    dom.progressFill.style.width = `${clamp(pct, 0, 100).toFixed(2)}%`;
  }

  function renderChapterDOM(index, animateSwap = true) {
    const ch = CHAPTERS[index];
    if (!ch) return;

    dom.body.dataset.chapter = String(index);
    dom.body.dataset.style = styleMode;
    updateThemeColorMeta();

    const applyContent = () => {
      const lastNumeral = CHAPTERS[CHAPTERS.length - 1]?.numeral || '五';
      if (dom.numeral) dom.numeral.textContent = `${ch.numeral} / ${lastNumeral}`;
      if (dom.kanji) dom.kanji.textContent = ch.kanji;
      if (dom.hanko) dom.hanko.textContent = ch.hanko;
      if (dom.romaji) dom.romaji.textContent = `${ch.romaji} · CHAPTER ${ch.roman}`;
      if (dom.title) dom.title.textContent = ch.title;
      if (dom.hint) dom.hint.textContent = ch.hint || '';

      if (dom.lines) {
        dom.lines.textContent = '';
        const verseLines = Array.isArray(ch.lines) ? ch.lines : [];
        const frag = document.createDocumentFragment();
        for (let i = 0; i < verseLines.length; i++) {
          const p = document.createElement('p');
          p.className = 'story-line';
          p.style.setProperty('--line-index', String(i));
          p.textContent = verseLines[i];
          frag.appendChild(p);
        }
        dom.lines.appendChild(frag);
      }

      if (dom.announcer) {
        dom.announcer.textContent = `Chapter ${index + 1} of ${CHAPTERS.length}: ${ch.title} (${ch.romaji})`;
      }
    };

    for (let i = 0; i < dom.dots.length; i++) {
      const dot = dom.dots[i];
      const dotIdx = Number(dot.dataset.index);
      const active = dotIdx === index;
      dot.classList.toggle('is-active', active);
      if (active) {
        dot.setAttribute('aria-current', 'step');
      } else {
        dot.removeAttribute('aria-current');
      }
    }

    syncProgressTrack();

    if (transitionTimer) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }

    if (animateSwap && !reducedMotion) {
      dom.body.classList.add('is-transitioning');
      applyContent();
      transitionTimer = setTimeout(() => {
        dom.body.classList.remove('is-transitioning');
        transitionTimer = null;
      }, 90);
    } else {
      dom.body.classList.remove('is-transitioning');
      applyContent();
    }
  }

  // -------------------------------------------------------------------------
  // Navigation, Camera & Mode Actions
  // -------------------------------------------------------------------------

  function goToChapter(targetIndex, opts = {}) {
    const count = CHAPTERS.length;
    if (count === 0) return currentIndex;
    const normalized = ((Math.floor(targetIndex) % count) + count) % count;

    if (normalized === currentIndex) {
      return currentIndex;
    }

    prevIndex = currentIndex;
    currentIndex = normalized;
    enterProgress = reducedMotion ? 1 : 0;
    exitProgress = reducedMotion ? 1 : 0;
    threadProgress = reducedMotion ? 1 : 0;
    autoplayTimer = 0;
    cinematicTime = 0;

    // Smoothly fly into the new chapter's hero 3D framing
    dragVelYaw = 0;
    dragVelPitch = 0;
    dollyVel = 0;
    moveVel.forward = 0;
    moveVel.right = 0;
    moveVel.up = 0;

    if (reducedMotion) {
      snapCameraToSpec(getSceneDefaultSpec(scenes[currentIndex]));
      userOverrideTimer = 0;
      resettingCamera = false;
    } else if (cinematicEnabled) {
      userOverrideTimer = 0;
      resettingCamera = false;
      chapterFlightBlend = 1.6;
    } else {
      resettingCamera = true;
      chapterFlightBlend = 1.4;
    }

    userInk.clearTrail();
    renderChapterDOM(currentIndex, true);
    syncCameraBadge();

    const activeEl = document.activeElement;
    if (
      activeEl instanceof HTMLElement &&
      activeEl.classList.contains('chapter-dot') &&
      Number(activeEl.dataset.index) !== currentIndex
    ) {
      if (opts && opts.fromKeyboard) {
        const nextDot = dom.dots.find((d) => Number(d.dataset.index) === currentIndex);
        if (nextDot) nextDot.focus({ preventScroll: true });
        else activeEl.blur();
      } else {
        activeEl.blur();
      }
    }

    sound.setChapter(currentIndex);
    return currentIndex;
  }

  function nextChapter(opts) {
    return goToChapter(currentIndex + 1, opts);
  }

  function prevChapter(opts) {
    return goToChapter(currentIndex - 1, opts);
  }

  const SHORT_STYLE_LABELS = {
    sumi: 'Sumi',
    wireframe: 'Blueprint',
    kintsugi: 'Gold',
  };

  function syncStyleUI() {
    if (dom.styleLabel) {
      dom.styleLabel.textContent =
        SHORT_STYLE_LABELS[styleMode] || STYLE_LABELS[styleMode] || styleMode;
    }
    for (let i = 0; i < dom.themeChips.length; i++) {
      const chip = dom.themeChips[i];
      const active = chip.dataset.styleOption === styleMode;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
  }

  function setStyleMode(mode) {
    const nextMode = STYLE_MODES.includes(mode) ? mode : STYLE_MODES[0];
    styleMode = nextMode;
    dom.body.dataset.style = styleMode;
    syncStyleUI();
    updateThemeColorMeta();
    sound.playStyleSwitch();
    return styleMode;
  }

  function cycleStyleMode() {
    const idx = STYLE_MODES.indexOf(styleMode);
    const next = STYLE_MODES[(idx + 1) % STYLE_MODES.length];
    return setStyleMode(next);
  }

  function refreshMotionPreference() {
    const wasReduced = reducedMotion;
    reducedMotion = systemReducedMotion && !autoplay && !userMotionOptIn;
    if (reducedMotion && !wasReduced) {
      // Back to the calm, static framing the OS asked for
      enterProgress = 1;
      exitProgress = 1;
      threadProgress = 1;
      prevIndex = -1;
      userOverrideTimer = 0;
      resettingCamera = false;
      snapCameraToSpec(getSceneDefaultSpec(scenes[currentIndex]));
    }
  }

  function bumpStageActivity() {
    dom.body.classList.remove('stage-ui-idle');
    if (stageIdleTimer) {
      clearTimeout(stageIdleTimer);
      stageIdleTimer = null;
    }
    if (fullscreen || zenMode) {
      stageIdleTimer = setTimeout(() => {
        if (fullscreen || zenMode) {
          dom.body.classList.add('stage-ui-idle');
        }
        stageIdleTimer = null;
      }, 2800);
    }
  }

  function syncFullscreenUI() {
    dom.body.classList.toggle('is-fullscreen', fullscreen);
    if (dom.btnFullscreen) {
      dom.btnFullscreen.setAttribute('aria-pressed', String(fullscreen));
      dom.btnFullscreen.classList.toggle('is-active', fullscreen);
    }
    syncPlayPauseUI();
    bumpStageActivity();
    syncStageCaption();
    resize();
  }

  function toggleFullscreen(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !fullscreen;
    fullscreen = next;

    try {
      if (next) {
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          Promise.resolve(document.documentElement.requestFullscreen())
            .then(() => {
              if (document.fullscreenElement) nativeFullscreenActive = true;
            })
            .catch(() => {});
        }
      } else {
        nativeFullscreenActive = false;
        if (document.exitFullscreen && document.fullscreenElement) {
          Promise.resolve(document.exitFullscreen()).catch(() => {});
        }
      }
    } catch {
      // Ignore native fullscreen permission errors; CSS full-viewport expansion stays active
    }

    syncFullscreenUI();
    return fullscreen;
  }

  function startAutoFullscreen() {
    if (sound.isEnabled()) sound.unlock();
    toggleAutoplay(true);
    toggleFullscreen(true);
    return { autoplay, fullscreen };
  }

  function togglePlayPause(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !autoplay;
    if (next && sound.isEnabled()) sound.unlock();
    return toggleAutoplay(next);
  }

  function toggleHeroPlayPause() {
    if (!autoplay) {
      return startAutoFullscreen();
    }
    toggleAutoplay(false);
    return { autoplay, fullscreen };
  }

  function toggleAutoplay(forceState) {
    autoplay = typeof forceState === 'boolean' ? forceState : !autoplay;
    autoplayTimer = 0;
    refreshMotionPreference();
    dom.body.classList.toggle('is-autoplay', autoplay);
    syncPlayPauseUI();
    // Auto Mode ALWAYS engages full-3D cinematic choreography immediately (never frozen 2D!)
    if (autoplay) {
      cinematicEnabled = true;
      userOverrideTimer = 0;
      resettingCamera = false;
      dragVelYaw = 0;
      dragVelPitch = 0;
      dollyVel = 0;
      moveVel.forward = 0;
      moveVel.right = 0;
      moveVel.up = 0;
      syncCinematicUI();
    } else {
      syncCameraBadge();
    }
    syncProgressTrack();
    return autoplay;
  }

  function toggleZen(forceState) {
    zenMode = typeof forceState === 'boolean' ? forceState : !zenMode;
    dom.body.classList.toggle('zen-mode', zenMode);
    if (dom.btnZen) {
      dom.btnZen.setAttribute('aria-pressed', String(zenMode));
      dom.btnZen.classList.toggle('is-active', zenMode);
    }
    bumpStageActivity();
    syncStageCaption();
    resize();
    return zenMode;
  }

  function toggleSound() {
    const enabled = sound.toggle();
    if (enabled) sound.unlock();
    syncSoundUI(enabled);
    syncPlayPauseUI();
    return enabled;
  }

  function toggleCinematic(forceState) {
    cinematicEnabled = typeof forceState === 'boolean' ? forceState : !cinematicEnabled;
    if (cinematicEnabled) {
      userMotionOptIn = true;
      refreshMotionPreference();
      userOverrideTimer = 0;
      resettingCamera = false;
      dragVelYaw = 0;
      dragVelPitch = 0;
      dollyVel = 0;
    }
    syncCinematicUI();
    return cinematicEnabled;
  }

  function setDrawMode(enabled) {
    drawMode = typeof enabled === 'boolean' ? enabled : !drawMode;
    syncDrawModeUI();
    return drawMode;
  }

  function resetCamera() {
    dragVelYaw = 0;
    dragVelPitch = 0;
    dollyVel = 0;
    moveVel.forward = 0;
    moveVel.right = 0;
    moveVel.up = 0;
    userOverrideTimer = 0;
    cinematicTime = 0;

    if (reducedMotion) {
      snapCameraToSpec(getSceneDefaultSpec(scenes[currentIndex]));
      resettingCamera = false;
    } else {
      resettingCamera = true;
    }
    syncCameraBadge();
    return getCamera();
  }

  function clearUserInk() {
    userInk.clear();
    syncClearInkButton();
  }

  function getCamera() {
    return {
      pos: { x: camera.pos.x, y: camera.pos.y, z: camera.pos.z },
      yaw: camera.yaw,
      pitch: camera.pitch,
      roll: camera.roll,
      fov: camera.fov,
      cinematic: cinematicEnabled,
      drawMode,
      userControlling: userOverrideTimer > 0 || !cinematicEnabled,
      shotName: activeShotName,
      cinematicTime,
      trackProgress: activeTrackProgress,
    };
  }

  function setCamera(opts = {}) {
    if (!opts || typeof opts !== 'object') return getCamera();

    if (opts.pos) {
      if (Number.isFinite(opts.pos.x)) camera.pos.x = opts.pos.x;
      if (Number.isFinite(opts.pos.y)) camera.pos.y = opts.pos.y;
      if (Number.isFinite(opts.pos.z)) camera.pos.z = opts.pos.z;
    }
    if (Number.isFinite(opts.fov)) {
      camera.fov = clamp(opts.fov, 22, 110);
    }
    if (Number.isFinite(opts.roll)) {
      camera.roll = clamp(opts.roll, -0.65, 0.65);
    }

    if (
      opts.target &&
      Number.isFinite(opts.target.x) &&
      Number.isFinite(opts.target.y) &&
      Number.isFinite(opts.target.z)
    ) {
      camera.lookAt(opts.target.x, opts.target.y, opts.target.z);
      orbitFocus = { x: opts.target.x, y: opts.target.y, z: opts.target.z };
      orbitDist = clamp(
        Math.hypot(
          camera.pos.x - orbitFocus.x,
          camera.pos.y - orbitFocus.y,
          camera.pos.z - orbitFocus.z
        ),
        6,
        60
      );
    } else {
      if (Number.isFinite(opts.yaw)) camera.yaw = opts.yaw;
      if (Number.isFinite(opts.pitch)) camera.pitch = clamp(opts.pitch, -1.35, 1.35);
      camera.updateBasis(true);
      syncOrbitAnchorFromCurrentGaze();
    }

    // Hold programmatic framing steady without fighting auto-look
    dragVelYaw = 0;
    dragVelPitch = 0;
    dollyVel = 0;
    resettingCamera = false;
    userOverrideTimer = 8.0;
    syncCameraBadge();
    return getCamera();
  }

  function getState() {
    const ch = CHAPTERS[currentIndex] || {};
    return {
      chapterIndex: currentIndex,
      chapterId: ch.id || '',
      styleMode,
      autoplay,
      fullscreen,
      zenMode,
      cinematic: cinematicEnabled,
      drawMode,
      soundEnabled: sound.isEnabled(),
      enter: enterProgress,
      exit: exitProgress,
      userStrokeCount: userInk.getStrokeCount(),
      rippleCount: userInk.getRipples().length,
      reducedMotion,
      systemReducedMotion,
      width,
      height,
      camera: getCamera(),
    };
  }

  // -------------------------------------------------------------------------
  // Event Bindings: HUD Controls
  // -------------------------------------------------------------------------

  if (dom.btnPrev) dom.btnPrev.addEventListener('click', () => prevChapter());
  if (dom.btnNext) dom.btnNext.addEventListener('click', () => nextChapter());
  if (dom.themeSwitcher) {
    dom.themeSwitcher.addEventListener('click', (event) => {
      const chip = event.target.closest('.theme-chip[data-style-option]');
      if (!chip) return;
      setStyleMode(chip.dataset.styleOption);
    });
  }
  if (dom.btnStageStyle) dom.btnStageStyle.addEventListener('click', () => cycleStyleMode());
  if (dom.btnAutoplay) dom.btnAutoplay.addEventListener('click', () => togglePlayPause());
  if (dom.btnFullscreen) dom.btnFullscreen.addEventListener('click', () => toggleFullscreen());
  if (dom.btnAutoFullscreen) dom.btnAutoFullscreen.addEventListener('click', () => toggleHeroPlayPause());
  if (dom.btnStagePrev) dom.btnStagePrev.addEventListener('click', () => prevChapter());
  if (dom.btnStageNext) dom.btnStageNext.addEventListener('click', () => nextChapter());
  if (dom.btnStageAuto) dom.btnStageAuto.addEventListener('click', () => togglePlayPause());
  if (dom.btnStageSound) dom.btnStageSound.addEventListener('click', () => toggleSound());
  if (dom.btnExitFullscreen) {
    dom.btnExitFullscreen.addEventListener('click', () => {
      if (fullscreen) toggleFullscreen(false);
      if (zenMode) toggleZen(false);
    });
  }
  if (dom.btnZen) dom.btnZen.addEventListener('click', () => toggleZen());
  if (dom.btnSound) dom.btnSound.addEventListener('click', () => toggleSound());
  if (dom.btnClearInk) dom.btnClearInk.addEventListener('click', () => clearUserInk());
  if (dom.btnCinematic) dom.btnCinematic.addEventListener('click', () => toggleCinematic());
  if (dom.btnDrawMode) dom.btnDrawMode.addEventListener('click', () => setDrawMode(!drawMode));
  if (dom.btnResetCam) dom.btnResetCam.addEventListener('click', () => resetCamera());

  // Unlock browser Web Audio cleanly on the first user gesture when Sound is active
  const unlockOnGesture = () => {
    if (sound.isEnabled()) {
      sound.unlock();
    }
  };
  window.addEventListener('pointerdown', unlockOnGesture, { capture: true });
  window.addEventListener('keydown', unlockOnGesture, { capture: true });
  window.addEventListener('click', unlockOnGesture, { capture: true });

  if (dom.chapterNav) {
    dom.chapterNav.addEventListener('click', (event) => {
      const btn = event.target.closest('.chapter-dot[data-index]');
      if (!btn) return;
      const idx = Number(btn.dataset.index);
      if (Number.isFinite(idx)) goToChapter(idx);
    });
  }

  // -------------------------------------------------------------------------
  // Event Bindings: 3D Orbit / Look, 3D Ink Drawing, Pinch Dolly, Wheel, Keys
  // -------------------------------------------------------------------------

  function isInteractiveUI(target) {
    if (!target || !(target instanceof Element)) return false;
    return Boolean(
      target.closest('button, a, input, select, textarea, .hud-top, .hud-bottom, .side-panel, .stage-floating-bar')
    );
  }

  function updatePointerCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const vx = lx - pointer.x;
    const vy = ly - pointer.y;
    pointer.x = lx;
    pointer.y = ly;
    pointer.nx = clamp(lx / Math.max(1, rect.width || width), 0, 1);
    pointer.ny = clamp(ly / Math.max(1, rect.height || height), 0, 1);
    pointer.vx = lerp(pointer.vx, vx, 0.5);
    pointer.vy = lerp(pointer.vy, vy, 0.5);
    pointer.active = true;
  }

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (isInteractiveUI(event.target)) return;
    const isMouse = event.pointerType === 'mouse' || !event.pointerType;
    if (isMouse && event.button !== 0 && event.button !== 2) return;

    updatePointerCoords(event.clientX, event.clientY);
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    // 2-finger touch pinch dolly
    if (activePointers.size === 2) {
      const pts = Array.from(activePointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (gesture && gesture.mode === 'draw') {
        userInk.endStroke(true);
        syncClearInkButton();
      }
      gesture = { mode: 'pinch' };
      dom.body.classList.remove('is-dragging');
      markUserControl();
      return;
    }

    pointer.down = true;
    const isRightButton = isMouse && event.button === 2;
    const shouldDraw = drawMode || isRightButton || Boolean(event.shiftKey);

    gesture = {
      mode: shouldDraw ? 'draw' : 'orbit',
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      movedDist: 0,
      startTime: performance.now(),
    };

    const ch = CHAPTERS[currentIndex];
    if (shouldDraw) {
      userInk.addRipple(pointer.x, pointer.y, {
        camera,
        depth: DRAW_DEPTH_3D,
        color: ch && ch.palette ? ch.palette.accent : null,
        maxRadius: Math.min(width, height) * 0.14,
        maxRadius3D: 2.2,
      });
      userInk.startStroke(pointer.x, pointer.y, camera, ch && ch.palette, styleMode, DRAW_DEPTH_3D);
      sound.playRipple(pointer.nx);
    } else {
      syncOrbitAnchorFromCurrentGaze();
      dragVelYaw = 0;
      dragVelPitch = 0;
      dom.body.classList.add('is-dragging');
    }

    if (canvas.setPointerCapture && event.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
    }
  });

  window.addEventListener('pointermove', (event) => {
    bumpStageActivity();
    updatePointerCoords(event.clientX, event.clientY);

    if (activePointers.has(event.pointerId)) {
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }

    // 2-finger pinch dolly
    if (gesture && gesture.mode === 'pinch' && activePointers.size >= 2) {
      const pts = Array.from(activePointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist > 0) {
        const delta = dist - lastPinchDist;
        dollyVel += clamp(delta * 0.16, -24, 24);
        markUserControl();
      }
      lastPinchDist = dist;
      return;
    }

    if (pointer.down && gesture) {
      const dx = event.clientX - gesture.lastX;
      const dy = event.clientY - gesture.lastY;
      gesture.lastX = event.clientX;
      gesture.lastY = event.clientY;
      gesture.movedDist += Math.hypot(dx, dy);

      if (gesture.mode === 'draw') {
        userInk.addTrailPoint(pointer.x, pointer.y, elapsedTime);
        const drew = userInk.extendStroke(pointer.x, pointer.y, camera, DRAW_DEPTH_3D);
        if (drew) {
          syncClearInkButton();
          sound.playDrawNote(pointer.nx, pointer.ny);
        }
      } else if (gesture.mode === 'orbit') {
        if (gesture.movedDist >= 2) {
          const sens = Math.min(width, height) < 600 ? 0.0068 : 0.0052;
          const dYaw = -dx * sens;
          const dPitch = dy * sens * 0.85;
          applyOrbitDelta(dYaw, dPitch);
          dragVelYaw = lerp(dragVelYaw, dYaw * 24, 0.45);
          dragVelPitch = lerp(dragVelPitch, dPitch * 24, 0.45);
          markUserControl();
          syncCameraBadge();
        }
      }
    } else if (isInteractiveUI(event.target)) {
      userInk.clearTrail();
    } else {
      userInk.addTrailPoint(pointer.x, pointer.y, elapsedTime);
    }
  });

  function finishPointerGesture(event) {
    if (event && event.pointerId !== undefined) {
      activePointers.delete(event.pointerId);
    } else {
      activePointers.clear();
    }
    if (activePointers.size < 2) {
      lastPinchDist = 0;
    }

    if (!pointer.down) return;
    if (activePointers.size > 0 && gesture && gesture.mode === 'pinch') return;

    pointer.down = false;
    dom.body.classList.remove('is-dragging');

    if (gesture && gesture.mode === 'draw') {
      userInk.endStroke(false);
      syncClearInkButton();
    } else if (gesture && gesture.mode === 'orbit') {
      const dtMs = performance.now() - gesture.startTime;
      // Short click without drag creates a 3D concentric ink ripple
      if (gesture.movedDist < 6 && dtMs < 300) {
        const ch = CHAPTERS[currentIndex];
        userInk.addRipple(pointer.x, pointer.y, {
          camera,
          depth: DRAW_DEPTH_3D,
          color: ch && ch.palette ? ch.palette.accent : null,
          maxRadius: Math.min(width, height) * 0.16,
          maxRadius3D: 2.8,
        });
        sound.playRipple(pointer.nx);
      }
    }

    gesture = null;
  }

  window.addEventListener('pointerup', finishPointerGesture);
  window.addEventListener('pointercancel', (event) => {
    if (event && event.pointerId !== undefined) activePointers.delete(event.pointerId);
    else activePointers.clear();
    pointer.down = false;
    dom.body.classList.remove('is-dragging');
    if (gesture && gesture.mode === 'draw') {
      userInk.endStroke(true);
      syncClearInkButton();
    }
    gesture = null;
  });

  window.addEventListener('pointerleave', () => {
    if (!pointer.down) {
      pointer.active = false;
    }
  });

  // Smooth Mouse Wheel 3D Dolly along view direction
  window.addEventListener(
    'wheel',
    (event) => {
      if (isInteractiveUI(event.target)) return;
      event.preventDefault();
      const delta = clamp(event.deltaY, -220, 220);
      if (Math.abs(delta) < 1) return;
      // Scroll up (negative deltaY) dollies forward (+), scroll down dollies back (-)
      dollyVel += -delta * 0.085;
      markUserControl();
      syncCameraBadge();
    },
    { passive: false }
  );

  // Keyboard Flight (WASD / ArrowUp / ArrowDown / Q / E / R) + Chapter Navigation
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = event.code;

    // 3D Flight Controls
    if (
      code === 'KeyW' ||
      code === 'KeyS' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyQ' ||
      code === 'KeyE' ||
      code === 'KeyC' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown'
    ) {
      event.preventDefault();
      keysDown.add(code);
      markUserControl();
      syncCameraBadge();
      return;
    }

    if (code === 'Space' && tag !== 'BUTTON') {
      event.preventDefault();
      togglePlayPause();
      return;
    }

    switch (event.key) {
      case 'p':
      case 'P':
        event.preventDefault();
        togglePlayPause();
        break;
      case 'ArrowRight':
      case 'PageDown':
        event.preventDefault();
        nextChapter({ fromKeyboard: true });
        break;
      case 'ArrowLeft':
      case 'PageUp':
        event.preventDefault();
        prevChapter({ fromKeyboard: true });
        break;
      case 'Home':
        event.preventDefault();
        goToChapter(0, { fromKeyboard: true });
        break;
      case 'End':
        event.preventDefault();
        goToChapter(CHAPTERS.length - 1, { fromKeyboard: true });
        break;
      case '1':
      case '2':
      case '3':
      case '4':
      case '5': {
        const idx = Number(event.key) - 1;
        if (idx >= 0 && idx < CHAPTERS.length) {
          event.preventDefault();
          goToChapter(idx, { fromKeyboard: true });
        }
        break;
      }
      case 'r':
      case 'R':
        event.preventDefault();
        resetCamera();
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        toggleFullscreen();
        break;
      case 't':
      case 'T':
        event.preventDefault();
        cycleStyleMode();
        break;
      case 'z':
      case 'Z':
        event.preventDefault();
        toggleZen();
        break;
      case 'Escape':
        if (fullscreen) {
          event.preventDefault();
          toggleFullscreen(false);
        } else if (zenMode) {
          event.preventDefault();
          toggleZen(false);
        } else if (drawMode) {
          event.preventDefault();
          setDrawMode(false);
        }
        break;
      default:
        break;
    }
  });

  window.addEventListener('keyup', (event) => {
    keysDown.delete(event.code);
  });

  window.addEventListener('blur', () => {
    keysDown.clear();
    activePointers.clear();
    pointer.down = false;
    dom.body.classList.remove('is-dragging');
  });

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      nativeFullscreenActive = true;
      if (!fullscreen) {
        fullscreen = true;
        syncFullscreenUI();
      }
    } else if (nativeFullscreenActive) {
      nativeFullscreenActive = false;
      if (fullscreen) {
        fullscreen = false;
        syncFullscreenUI();
      }
    }
  });

  // Reduced Motion Listener
  if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', (e) => {
      systemReducedMotion = e.matches;
      refreshMotionPreference();
      syncCameraBadge();
    });
  }

  window.addEventListener('resize', resize);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => resize());
    if (dom.stage) ro.observe(dom.stage);
    ro.observe(document.documentElement);
  }

  // -------------------------------------------------------------------------
  // Per-Frame 3D Camera Update (Flight + Inertia + Cinematic Auto-Look)
  // -------------------------------------------------------------------------

  function updateCamera(dt) {
    const activeScene = scenes[currentIndex];

    // Smooth pointer parallax input
    const pRate = 1 - Math.exp(-5.0 * dt);
    smoothPointerNx = lerp(smoothPointerNx, pointer.active ? pointer.nx : 0.5, pRate);
    smoothPointerNy = lerp(smoothPointerNy, pointer.active ? pointer.ny : 0.5, pRate);

    // 1. Keyboard WASD / ArrowUp/Down / Q / E 3D Free Flight
    const fInput =
      (keysDown.has('KeyW') || keysDown.has('ArrowUp') ? 1 : 0) -
      (keysDown.has('KeyS') || keysDown.has('ArrowDown') ? 1 : 0);
    const rInput =
      (keysDown.has('KeyD') ? 1 : 0) - (keysDown.has('KeyA') ? 1 : 0);
    const uInput =
      (keysDown.has('KeyE') ? 1 : 0) -
      (keysDown.has('KeyQ') || keysDown.has('KeyC') ? 1 : 0);

    const flySpeed = 14.5;
    const accel = 1 - Math.exp(-9.5 * dt);
    moveVel.forward = lerp(moveVel.forward, fInput * flySpeed, accel);
    moveVel.right = lerp(moveVel.right, rInput * flySpeed, accel);
    moveVel.up = lerp(moveVel.up, uInput * flySpeed * 0.8, accel);

    if (
      Math.abs(moveVel.forward) > 0.005 ||
      Math.abs(moveVel.right) > 0.005 ||
      Math.abs(moveVel.up) > 0.005
    ) {
      const oldX = camera.pos.x;
      const oldY = camera.pos.y;
      const oldZ = camera.pos.z;
      camera.moveLocal(moveVel.forward * dt, moveVel.right * dt, moveVel.up * dt);
      orbitFocus.x += camera.pos.x - oldX;
      orbitFocus.y += camera.pos.y - oldY;
      orbitFocus.z += camera.pos.z - oldZ;
      if (hasMovementKeysHeld()) {
        userOverrideTimer = Math.max(userOverrideTimer, USER_OVERRIDE_IDLE_SECONDS);
      }
    }

    // 2. Smooth Wheel / Pinch Dolly along view direction
    if (Math.abs(dollyVel) > 0.01) {
      const step = dollyVel * dt;
      camera.moveLocal(step, 0, 0);
      orbitDist = clamp(orbitDist - step, 5, 65);
      // Keep orbitFocus ahead of camera if dollied right past it
      const f = camera.forward;
      orbitFocus.x = camera.pos.x + f.x * orbitDist;
      orbitFocus.y = camera.pos.y + f.y * orbitDist;
      orbitFocus.z = camera.pos.z + f.z * orbitDist;
      dollyVel *= Math.exp(-7.5 * dt);
    } else {
      dollyVel = 0;
    }

    // 3. Orbit / Look Inertial Momentum (after releasing drag)
    if (!pointer.down && (Math.abs(dragVelYaw) > 0.0005 || Math.abs(dragVelPitch) > 0.0005)) {
      applyOrbitDelta(dragVelYaw * dt, dragVelPitch * dt);
      const dragDecay = Math.exp(-6.5 * dt);
      dragVelYaw *= dragDecay;
      dragVelPitch *= dragDecay;
    }

    // 4. Countdown user override timer when idle
    if (userOverrideTimer > 0 && !pointer.down && !hasMovementKeysHeld()) {
      userOverrideTimer = Math.max(0, userOverrideTimer - dt);
    }

    if (chapterFlightBlend > 0) {
      chapterFlightBlend = Math.max(0, chapterFlightBlend - dt);
    }

    // 5. Camera Reset or Cinematic Auto-Look
    if (resettingCamera) {
      const def = getSceneDefaultSpec(activeScene);
      const damp = 1 - Math.exp(-5.8 * dt);
      camera.pos.x = lerp(camera.pos.x, def.pos.x, damp);
      camera.pos.y = lerp(camera.pos.y, def.pos.y, damp);
      camera.pos.z = lerp(camera.pos.z, def.pos.z, damp);
      camera.yaw += shortestAngleDelta(camera.yaw, def.yaw) * damp;
      camera.pitch = lerp(camera.pitch, def.pitch, damp);
      camera.roll = lerp(camera.roll, def.roll, damp);
      camera.fov = lerp(camera.fov, def.fov, damp);

      orbitFocus.x = lerp(orbitFocus.x, def.target.x, damp);
      orbitFocus.y = lerp(orbitFocus.y, def.target.y, damp);
      orbitFocus.z = lerp(orbitFocus.z, def.target.z, damp);

      const posErr = Math.hypot(
        camera.pos.x - def.pos.x,
        camera.pos.y - def.pos.y,
        camera.pos.z - def.pos.z
      );
      const angErr =
        Math.abs(shortestAngleDelta(camera.yaw, def.yaw)) + Math.abs(camera.pitch - def.pitch);
      if (posErr < 0.08 && angErr < 0.01) {
        resettingCamera = false;
      }
    } else if (cinematicEnabled && userOverrideTimer <= 0) {
      cinematicTime += reducedMotion ? 0 : dt;
      const cin = getSceneCinematicSpec(activeScene, cinematicTime, enterProgress, reducedMotion);
      activeShotName = cin.shot || '';
      activeTrackProgress = cin.trackProgress || 0;

      // Subtle pointer parallax look offset layered gently atop the full 3D director spline
      const parallaxYaw = reducedMotion ? 0 : (smoothPointerNx - 0.5) * 0.11;
      const parallaxPitch = reducedMotion ? 0 : (0.5 - smoothPointerNy) * 0.07;
      const targetYaw = cin.yaw + parallaxYaw;
      const targetPitch = clamp(cin.pitch + parallaxPitch, -1.3, 1.3);

      const rate = chapterFlightBlend > 0 ? 4.8 : 4.2;
      const damp = reducedMotion ? 1 : 1 - Math.exp(-rate * dt);

      camera.pos.x = lerp(camera.pos.x, cin.pos.x, damp);
      camera.pos.y = lerp(camera.pos.y, cin.pos.y, damp);
      camera.pos.z = lerp(camera.pos.z, cin.pos.z, damp);
      camera.yaw += shortestAngleDelta(camera.yaw, targetYaw) * damp;
      camera.pitch = lerp(camera.pitch, targetPitch, damp);
      camera.roll = lerp(camera.roll, cin.roll, damp);
      camera.fov = lerp(camera.fov, cin.fov, damp);

      orbitFocus.x = lerp(orbitFocus.x, cin.target.x, damp);
      orbitFocus.y = lerp(orbitFocus.y, cin.target.y, damp);
      orbitFocus.z = lerp(orbitFocus.z, cin.target.z, damp);
    } else {
      // Manual 3D control: gently level cinematic roll back to 0
      camera.roll = lerp(camera.roll, 0, 1 - Math.exp(-4.0 * dt));
    }

    camera.updateBasis();
    syncCameraBadge();
  }

  // -------------------------------------------------------------------------
  // Main Animation Loop
  // -------------------------------------------------------------------------

  function renderFrame(ts) {
    requestAnimationFrame(renderFrame);

    if (!lastFrameTs) lastFrameTs = ts;
    const rawDt = (ts - lastFrameTs) * 0.001;
    lastFrameTs = ts;
    const dt = clamp(rawDt, 0.001, 0.05);

    elapsedTime += reducedMotion ? dt * 0.25 : dt;

    pointer.vx *= Math.pow(0.08, dt);
    pointer.vy *= Math.pow(0.08, dt);

    if (reducedMotion) {
      enterProgress = 1;
      exitProgress = 1;
      threadProgress = 1;
      prevIndex = -1;
    } else {
      if (enterProgress < 1) {
        enterProgress = clamp(enterProgress + dt / ENTER_DURATION, 0, 1);
      }
      if (prevIndex >= 0) {
        exitProgress = clamp(exitProgress + dt / EXIT_DURATION, 0, 1);
        if (exitProgress >= 1) {
          prevIndex = -1;
        }
      }
      if (threadProgress < 1) {
        threadProgress = clamp(threadProgress + dt / THREAD_DURATION, 0, 1);
      }
    }

    if (autoplay && userOverrideTimer <= 0 && !pointer.down && !hasMovementKeysHeld()) {
      autoplayTimer += dt;
      syncProgressTrack();
      if (autoplayTimer >= AUTOPLAY_DURATION) {
        autoplayTimer = 0;
        nextChapter();
      }
    }

    // Update 3D Camera & User Ink
    updateCamera(dt);
    userInk.update(dt, elapsedTime);

    const activeChapter = CHAPTERS[currentIndex];
    const prevChapterData = prevIndex >= 0 ? CHAPTERS[prevIndex] : null;
    const activePalette = activeChapter.palette;
    const bgPalette =
      prevChapterData && exitProgress < 1
        ? blendBackgroundPalette(prevChapterData.palette, activePalette, exitProgress)
        : activePalette;

    // 1. Background Washi Paper / Blueprint Grid / Kintsugi Obsidian
    drawWashiPaper(ctx, width, height, bgPalette, styleMode, elapsedTime);

    const sharedRipples = userInk.getRipples();

    // 2. Outgoing 3D Scene (graceful exit crossfade)
    if (prevIndex >= 0 && exitProgress < 1 && scenes[prevIndex]) {
      const outScene = scenes[prevIndex];
      const outPalette = prevChapterData.palette;
      draw.setContextState({ styleMode, palette: outPalette, time: elapsedTime });
      ctx.save();
      ctx.globalAlpha = clamp(1 - easeInOutCubic(exitProgress), 0, 1);
      draw.begin3D();
      outScene.render({
        ctx,
        width,
        height,
        time: elapsedTime,
        dt,
        enter: 1,
        exit: exitProgress,
        pointer,
        ripples: sharedRipples,
        palette: outPalette,
        styleMode,
        reducedMotion,
        draw,
      });
      draw.flush3D();
      ctx.restore();
    }

    // 3. Active 3D Scene + Subtle Spatial Depth Atmosphere
    const currentScene = scenes[currentIndex];
    if (currentScene && typeof currentScene.render === 'function') {
      draw.setContextState({ styleMode, palette: activePalette, time: elapsedTime });
      ctx.save();
      draw.begin3D();
      draw3DAtmosphere(draw, activePalette, styleMode, elapsedTime, reducedMotion);
      currentScene.render({
        ctx,
        width,
        height,
        time: elapsedTime,
        dt,
        enter: enterProgress,
        exit: 0,
        pointer,
        ripples: sharedRipples,
        palette: activePalette,
        styleMode,
        reducedMotion,
        draw,
      });
      draw.flush3D();
      ctx.restore();
    }

    // 4. Sweeping Red-Thread Horizon Transition Bridge
    if (threadProgress < 1) {
      draw.setContextState({ styleMode, palette: activePalette, time: elapsedTime });
      drawTransitionThread(ctx, width, height, threadProgress, activePalette, styleMode, draw);
    }

    // 5. User Interactive Layer (True 3D World-Space Ink Strokes, 3D Ripples, Akai Ito Trail)
    draw.setContextState({ styleMode, palette: activePalette, time: elapsedTime });
    userInk.render(draw, width, height, activePalette, styleMode, elapsedTime, reducedMotion);
  }

  // -------------------------------------------------------------------------
  // Expose Public API for Verification & External Controls
  // -------------------------------------------------------------------------

  function seekCinematicTime(seconds) {
    if (!Number.isFinite(seconds)) return getCamera();
    cinematicTime = Math.max(0, seconds);
    userOverrideTimer = 0;
    resettingCamera = false;
    chapterFlightBlend = 0;
    const cin = getSceneCinematicSpec(scenes[currentIndex], cinematicTime, 1, reducedMotion);
    snapCameraToSpec(cin);
    syncCameraBadge();
    return getCamera();
  }

  window.__SEN_STORY__ = {
    goToChapter,
    nextChapter,
    prevChapter,
    setStyleMode,
    toggleAutoplay,
    togglePlayPause,
    toggleFullscreen,
    startAutoFullscreen,
    toggleZen,
    toggleCinematic,
    setDrawMode,
    resetCamera,
    clearUserInk,
    getCamera,
    setCamera,
    seekCinematicTime,
    getState,
  };

  // Boot Sequence
  resize();
  snapCameraToSpec(getSceneCinematicSpec(scenes[currentIndex], 0, enterProgress, reducedMotion));
  sound.setEnabled(true, { deferContext: true });
  renderChapterDOM(currentIndex, false);
  syncStyleUI();
  syncClearInkButton();
  syncCinematicUI();
  syncDrawModeUI();
  syncSoundUI(sound.isEnabled());
  syncPlayPauseUI();
  syncStageCaption();
  requestAnimationFrame(renderFrame);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
