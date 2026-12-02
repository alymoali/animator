// The canvas animation loop + Phase Dash arcade game mode.
// In normal mode (gameMode === false), behavior is identical to the base renderer.

let canvas = null;
let ctx = null;
let drawing = { paths: [], endClock: Infinity };
let rate = 1;
let clock = 0;
let lastTs = 0;
let running = false;
let framesWithoutCanvas = 0;

const TENTHS_PER_SECOND = 10;
const MAX_FRAMES_WITHOUT_CANVAS = 600;

// ── Phase Dash Game State ────────────────────────────────────────────────────

let gameMode = false;
let inputBound = false;
const keys = new Set();

const ARENA_BOUND = 465;
const PLAYER_RADIUS = 13;
const MOVE_SPEED = 360; // world units / sec
const DASH_SPEED = 980;
const DASH_DURATION = 0.22;
const DASH_COOLDOWN = 1.6;
const GRAZE_MARGIN = 30;
const ORB_RADIUS = 14;
const ORB_COUNT = 3;

let bestScore = 0;
let game = makeInitialGameState();

function makeInitialGameState() {
  return {
    status: "playing", // "playing" | "won" | "gameover"
    x: 0,
    y: 380,
    vx: 0,
    vy: -1,
    shields: 3,
    invulnTimer: 1.0, // brief spawn protection
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    phasedPaths: new Set(),
    score: 0,
    combo: 1,
    grazeAccum: 0,
    grazeCount: 0,
    orbsCollected: 0,
    hitFlash: 0,
    shake: 0,
    elapsed: 0,
    trail: [],
    particles: [],
    popups: [],
    orbs: [],
  };
}

function isTypingTarget(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  if (el.closest && el.closest(".cm-editor")) return true;
  return false;
}

function ensureInputListeners() {
  if (inputBound || typeof window === "undefined") return;
  inputBound = true;

  window.addEventListener("keydown", (e) => {
    if (!gameMode || isTypingTarget(e.target)) return;

    const code = e.code;
    if (
      code === "ArrowUp" ||
      code === "ArrowDown" ||
      code === "ArrowLeft" ||
      code === "ArrowRight" ||
      code === "Space"
    ) {
      e.preventDefault();
    }

    keys.add(code);

    if (code === "KeyR") {
      restartGame();
      return;
    }

    if (
      (code === "Space" || code === "ShiftLeft" || code === "ShiftRight") &&
      game.status === "playing"
    ) {
      tryTriggerDash();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });
}

function tryTriggerDash() {
  if (game.dashCooldown > 0 || game.dashTimer > 0) return;

  const { dx, dy } = inputDirection();
  let dirX = dx;
  let dirY = dy;
  if (dirX === 0 && dirY === 0) {
    dirX = game.vx;
    dirY = game.vy;
  }
  const len = Math.hypot(dirX, dirY) || 1;
  game.dashDirX = dirX / len;
  game.dashDirY = dirY / len;
  game.dashTimer = DASH_DURATION;
  game.dashCooldown = DASH_COOLDOWN;
  game.phasedPaths.clear();

  spawnBurst(game.x, game.y, "#7ef9ff", 14, 240);
}

function inputDirection() {
  let dx = 0;
  let dy = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len;
    dy /= len;
  }
  return { dx, dy };
}

function spawnOrb(existing) {
  let best = { x: 0, y: 0, phase: Math.random() * Math.PI * 2 };
  let bestDist = -1;
  for (let attempt = 0; attempt < 20; attempt++) {
    const x = (Math.random() * 2 - 1) * (ARENA_BOUND - 45);
    const y = (Math.random() * 2 - 1) * (ARENA_BOUND - 45);
    let minD = Math.hypot(x - game.x, y - game.y);
    for (const o of existing) {
      minD = Math.min(minD, Math.hypot(x - o.x, y - o.y));
    }
    if (minD > bestDist) {
      bestDist = minD;
      best = { x, y, phase: Math.random() * Math.PI * 2 };
    }
  }
  return best;
}

function populateOrbs() {
  game.orbs = [];
  for (let i = 0; i < ORB_COUNT; i++) {
    game.orbs.push(spawnOrb(game.orbs));
  }
}

function spawnBurst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const sp = speed * (0.4 + Math.random() * 0.8);
    game.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
      color,
      size: 2.5 + Math.random() * 3.5,
    });
  }
}

function addPopup(x, y, text, color) {
  game.popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
}

// ── Exported FFI API ─────────────────────────────────────────────────────────

export function setDrawing(pathList) {
  const paths = [];
  for (const p of pathList) {
    const flat = [];
    for (const q of p.points) flat.push(q.x, q.y);
    paths.push({
      pts: new Float64Array(flat),
      thickness: p.thickness,
      color: p.color,
      start: p.start,
      end: p.end,
    });
  }
  drawing = { paths, endClock: drawingEndClock(paths) };
  if (!running) {
    running = true;
    lastTs = performance.now();
    requestAnimationFrame(frame);
  }
}

function drawingEndClock(paths) {
  let end = Infinity;
  for (const p of paths) {
    const finish = Math.max(p.start, p.end);
    end = end === Infinity ? finish : Math.max(end, finish);
  }
  return end;
}

export function setSpeed(r) {
  rate = r;
}

export function resetClock() {
  clock = 0;
}

export function setGameMode(enabled) {
  gameMode = Boolean(enabled);
  keys.clear();
  if (gameMode) {
    ensureInputListeners();
    if (
      typeof document !== "undefined" &&
      document.activeElement &&
      document.activeElement.tagName === "BUTTON"
    ) {
      document.activeElement.blur();
    }
    restartGame();
  }
}

export function restartGame() {
  clock = 0;
  game = makeInitialGameState();
  populateOrbs();
  if (!running && typeof requestAnimationFrame !== "undefined") {
    running = true;
    lastTs = performance.now();
    requestAnimationFrame(frame);
  }
}

// ── Main Frame Loop ──────────────────────────────────────────────────────────

function frame(ts) {
  const dt = Math.min((ts - lastTs) / 1000, 0.1);
  lastTs = ts;

  const advanceClock = !gameMode || game.status === "playing";
  if (advanceClock) {
    clock += dt * rate * TENTHS_PER_SECOND;
    clock = clamp(clock, 0, drawing.endClock);
  }

  if (gameMode) {
    updateGame(dt);
  }

  render();
  requestAnimationFrame(frame);
}

// ── Game Simulation ──────────────────────────────────────────────────────────

function collectActiveSegments() {
  const segsOut = [];
  for (let idx = 0; idx < drawing.paths.length; idx++) {
    const p = drawing.paths[idx];
    if (clock < p.start) continue;
    const u = penU(p);
    const pts = p.pts;
    const count = pts.length / 2;
    if (count < 2) continue;
    const segCount = count - 1;
    const f = u * segCount;
    const k = Math.min(segCount, Math.floor(f));
    const halfThick = Math.max(1.5, p.thickness / 2);

    for (let i = 0; i < k; i++) {
      segsOut.push({
        pathIndex: idx,
        ax: pts[2 * i],
        ay: pts[2 * i + 1],
        bx: pts[2 * i + 2],
        by: pts[2 * i + 3],
        halfThick,
      });
    }
    const frac = f - k;
    if (k < segCount && frac > 0) {
      const ax = pts[2 * k];
      const ay = pts[2 * k + 1];
      const bx = pts[2 * k + 2];
      const by = pts[2 * k + 3];
      segsOut.push({
        pathIndex: idx,
        ax,
        ay,
        bx: ax + (bx - ax) * frac,
        by: ay + (by - ay) * frac,
        halfThick,
      });
    }
  }
  return segsOut;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  const cx = ax + t * abx;
  const cy = ay + t * aby;}