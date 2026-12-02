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
const MOVE_SPEED = 360;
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
    status: "playing",
    x: 0,
    y: 380,
    vx: 0,
    vy: -1,
    shields: 3,
    invulnTimer: 1.0,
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
  const cy = ay + t * aby;
  return Math.hypot(px - cx, py - cy);
}

function updateGame(dt) {
  game.elapsed += dt;
  if (game.hitFlash > 0) game.hitFlash = Math.max(0, game.hitFlash - dt * 2.5);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 35);

  for (let i = game.particles.length - 1; i >= 0; i--) {
    const pt = game.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.94;
    pt.vy *= 0.94;
    pt.life -= dt;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const pop = game.popups[i];
    pop.y -= 42 * dt;
    pop.life -= dt;
    if (pop.life <= 0) game.popups.splice(i, 1);
  }

  if (game.status !== "playing") return;

  if (game.invulnTimer > 0) game.invulnTimer = Math.max(0, game.invulnTimer - dt);
  if (game.dashCooldown > 0) game.dashCooldown = Math.max(0, game.dashCooldown - dt);

  const dashing = game.dashTimer > 0;
  if (dashing) {
    game.dashTimer = Math.max(0, game.dashTimer - dt);
    game.x += game.dashDirX * DASH_SPEED * dt;
    game.y += game.dashDirY * DASH_SPEED * dt;
    game.trail.push({ x: game.x, y: game.y, life: 0.22, dash: true });
  } else {
    const { dx, dy } = inputDirection();
    if (dx !== 0 || dy !== 0) {
      game.vx = dx;
      game.vy = dy;
      game.x += dx * MOVE_SPEED * dt;
      game.y += dy * MOVE_SPEED * dt;
      if (Math.random() < 0.45) {
        game.trail.push({ x: game.x, y: game.y, life: 0.14, dash: false });
      }
    }
  }

  game.x = clamp(game.x, -ARENA_BOUND, ARENA_BOUND);
  game.y = clamp(game.y, -ARENA_BOUND, ARENA_BOUND);

  for (let i = game.trail.length - 1; i >= 0; i--) {
    game.trail[i].life -= dt;
    if (game.trail[i].life <= 0) game.trail.splice(i, 1);
  }

  if (drawing.paths.length > 0 && rate !== 0) {
    game.score += 10 * dt;
  }

  for (let i = 0; i < game.orbs.length; i++) {
    const orb = game.orbs[i];
    orb.phase += dt * 4.5;
    if (Math.hypot(game.x - orb.x, game.y - orb.y) <= PLAYER_RADIUS + ORB_RADIUS) {
      const pts = 100 * game.combo;
      game.score += pts;
      game.orbsCollected += 1;
      game.combo = Math.min(8, game.combo + 1);
      game.dashCooldown = Math.max(0, game.dashCooldown - 0.35);
      spawnBurst(orb.x, orb.y, "#ffd166", 14, 210);
      addPopup(orb.x, orb.y - 12, `+${pts}`, "#ffd166");
      game.orbs[i] = spawnOrb(game.orbs);
    }
  }

  const segs = collectActiveSegments();
  let hit = false;
  let grazing = false;

  for (const s of segs) {
    const d = distToSegment(game.x, game.y, s.ax, s.ay, s.bx, s.by);
    const hitDist = PLAYER_RADIUS + s.halfThick - 2;
    const grazeDist = hitDist + GRAZE_MARGIN;

    if (d <= hitDist) {
      if (dashing) {
        if (!game.phasedPaths.has(s.pathIndex)) {
          game.phasedPaths.add(s.pathIndex);
          const bonus = 75 * game.combo;
          game.score += bonus;
          spawnBurst(game.x, game.y, "#7ef9ff", 8, 170);
          addPopup(game.x, game.y - 18, `PHASED! +${bonus}`, "#7ef9ff");
        }
      } else if (game.invulnTimer <= 0) {
        hit = true;
        break;
      }
    } else if (d <= grazeDist && !dashing && game.invulnTimer <= 0) {
      grazing = true;
    }
  }

  if (hit) {
    game.shields -= 1;
    game.combo = 1;
    game.grazeAccum = 0;
    game.invulnTimer = 1.4;
    game.hitFlash = 1.0;
    game.shake = 14;
    spawnBurst(game.x, game.y, "#ff4d6d", 20, 290);
    addPopup(game.x, game.y - 18, "SHIELD HIT!", "#ff4d6d");

    if (game.shields <= 0) {
      game.status = "gameover";
      bestScore = Math.max(bestScore, Math.floor(game.score));
      return;
    }
  } else if (grazing) {
    game.score += 55 * game.combo * dt;
    game.dashCooldown = Math.max(0, game.dashCooldown - dt * 1.4);
    game.grazeAccum += dt;
    if (Math.random() < 0.5) {
      spawnBurst(game.x, game.y, "#c77dff", 1, 130);
    }
    if (game.grazeAccum >= 0.4) {
      game.grazeAccum = 0;
      game.grazeCount += 1;
      game.combo = Math.min(8, game.combo + 1);
      addPopup(game.x, game.y - 16, `GRAZE x${game.combo}`, "#c77dff");
    }
  }

  if (
    drawing.paths.length > 0 &&
    drawing.endClock < Infinity &&
    drawing.endClock > 0 &&
    rate > 0 &&
    clock >= drawing.endClock
  ) {
    game.score += 500;
    game.status = "won";
    spawnBurst(game.x, game.y, "#7ef9ff", 28, 320);
  }

  bestScore = Math.max(bestScore, Math.floor(game.score));
}

// ── Rendering ────────────────────────────────────────────────────────────────

function ensureSize() {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
    canvas.width = w;
    canvas.height = h;
  }
}

function findCanvas() {
  const el = document.getElementById("animation-canvas");
  if (!el) {
    framesWithoutCanvas += 1;
    if (framesWithoutCanvas === MAX_FRAMES_WITHOUT_CANVAS) {
      console.error('The page has no <canvas id="animation-canvas"> element to draw on.');
    }
    return false;
  }
  if (el !== canvas) {
    canvas = el;
    ctx = canvas.getContext("2d");
  }
  return true;
}

function render() {
  if (!findCanvas()) return;
  ensureSize();
  const w = canvas.width;
  const h = canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const shakeX = gameMode && game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;
  const shakeY = gameMode && game.shake > 0 ? (Math.random() - 0.5) * game.shake : 0;

  ctx.setTransform(w / 1000, 0, 0, h / 1000, w / 2 + shakeX, h / 2 + shakeY);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (gameMode) {
    drawArenaGrid();
  }

  for (const p of drawing.paths) {
    const u = penU(p);
    if (clock >= p.start) {
      drawUpToU(p, u);
    }
  }

  if (gameMode) {
    drawGameWorld();
    drawGameHUD(w, h);
  }
}

function drawArenaGrid() {
  ctx.save();
  ctx.strokeStyle = "rgba(110, 130, 190, 0.12)";
  ctx.lineWidth = 1.5;
  for (let v = -400; v <= 400; v += 100) {
    ctx.beginPath();
    ctx.moveTo(v, -ARENA_BOUND);
    ctx.lineTo(v, ARENA_BOUND);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-ARENA_BOUND, v);
    ctx.lineTo(ARENA_BOUND, v);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(137, 221, 255, 0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(-ARENA_BOUND, -ARENA_BOUND, ARENA_BOUND * 2, ARENA_BOUND * 2);
  ctx.restore();
}

function drawGameWorld() {
  for (const orb of game.orbs) {
    const pulse = 1 + Math.sin(orb.phase) * 0.16;
    ctx.save();
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, ORB_RADIUS * pulse * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 209, 102, 0.18)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(orb.x, orb.y, ORB_RADIUS * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = "#ffd166";
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.restore();
  }

  for (const tr of game.trail) {
    const alpha = clamp(tr.life / (tr.dash ? 0.22 : 0.14), 0, 1);
    ctx.beginPath();
    ctx.arc(tr.x, tr.y, PLAYER_RADIUS * (tr.dash ? 0.95 : 0.55), 0, Math.PI * 2);
    ctx.fillStyle = tr.dash
      ? `rgba(126, 249, 255, ${alpha * 0.55})`
      : `rgba(199, 125, 255, ${alpha * 0.3})`;
    ctx.fill();
  }

  for (const pt of game.particles) {
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const blinkOff =
    game.invulnTimer > 0 &&
    game.dashTimer <= 0 &&
    Math.floor(game.elapsed * 18) % 2 === 0;

  if (!blinkOff && game.status !== "gameover") {
    const dashing = game.dashTimer > 0;
    const angle = Math.atan2(game.vy, game.vx);
    ctx.save();
    ctx.translate(game.x, game.y);
    ctx.rotate(angle);

    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS + (dashing ? 7 : 4), 0, Math.PI * 2);
    ctx.strokeStyle = dashing
      ? "rgba(126, 249, 255, 0.9)"
      : "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = dashing ? 4 : 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(PLAYER_RADIUS + 4, 0);
    ctx.lineTo(-PLAYER_RADIUS + 2, -PLAYER_RADIUS * 0.85);
    ctx.lineTo(-PLAYER_RADIUS * 0.45, 0);
    ctx.lineTo(-PLAYER_RADIUS + 2, PLAYER_RADIUS * 0.85);
    ctx.closePath();
    ctx.fillStyle = dashing ? "#7ef9ff" : "#ffffff";
    ctx.shadowColor = dashing ? "#7ef9ff" : "#89ddff";
    ctx.shadowBlur = dashing ? 22 : 12;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  for (const pop of game.popups) {
    ctx.globalAlpha = clamp(pop.life / pop.maxLife, 0, 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawGameHUD(w, h) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const dpr = window.devicePixelRatio || 1;
  const pad = 14 * dpr;

  if (game.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 65, 95, ${game.hitFlash * 0.28})`;
    ctx.fillRect(0, 0, w, h);
  }

  const barH = 38 * dpr;
  ctx.fillStyle = "rgba(12, 14, 30, 0.78)";
  ctx.fillRect(0, 0, w, barH);

  ctx.font = `600 ${13 * dpr}px ui-monospace, Menlo, monospace`;
  ctx.textBaseline = "middle";
  const midY = barH / 2;

  ctx.textAlign = "left";
  ctx.fillStyle = "#e8d8b0";
  ctx.fillText(
    `SCORE ${Math.floor(game.score)}   BEST ${bestScore}   x${game.combo}`,
    pad,
    midY
  );

  const shieldStartX = w - 210 * dpr;
  ctx.fillStyle = "#9aa6c8";
  ctx.fillText("SHIELD", shieldStartX - 58 * dpr, midY);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(shieldStartX + i * 16 * dpr, midY, 5.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = i < game.shields ? "#ff5c7c" : "rgba(255, 92, 124, 0.2)";
    ctx.fill();
  }

  const barW = 90 * dpr;
  const barInnerH = 9 * dpr;
  const barX = w - pad - barW;
  const barY = midY - barInnerH / 2;
  const readyFrac = 1 - clamp(game.dashCooldown / DASH_COOLDOWN, 0, 1);

  ctx.fillStyle = "rgba(126, 249, 255, 0.18)";
  ctx.fillRect(barX, barY, barW, barInnerH);
  ctx.fillStyle = readyFrac >= 1 ? "#7ef9ff" : "#569cd6";
  ctx.fillRect(barX, barY, barW * readyFrac, barInnerH);

  ctx.textAlign = "right";
  ctx.fillStyle = readyFrac >= 1 ? "#7ef9ff" : "#9aa6c8";
  ctx.fillText("DASH", barX - 8 * dpr, midY);

  ctx.font = `500 ${11.5 * dpr}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(212, 197, 160, 0.72)";
  const hint =
    drawing.paths.length === 0
      ? "Write a draw() function to spawn laser hazards  •  WASD/Arrows: Move  •  Space: Phase Dash"
      : "WASD / Arrows: Move   •   Space / Shift: Phase Dash through lines   •   R: Restart";
  ctx.fillText(hint, w / 2, h - 14 * dpr);

  if (game.status === "won" || game.status === "gameover") {
    ctx.fillStyle = "rgba(8, 10, 22, 0.76)";
    ctx.fillRect(0, 0, w, h);

    const isWin = game.status === "won";
    ctx.textAlign = "center";
    ctx.fillStyle = isWin ? "#7ef9ff" : "#ff5c7c";
    ctx.font = `700 ${34 * dpr}px system-ui, sans-serif`;
    ctx.fillText(isWin ? "ANIMATION SURVIVED!" : "GAME OVER", w / 2, h / 2 - 42 * dpr);

    ctx.fillStyle = "#e8d8b0";
    ctx.font = `600 ${16 * dpr}px ui-monospace, Menlo, monospace`;
    ctx.fillText(
      `Score: ${Math.floor(game.score)}   •   Orbs: ${game.orbsCollected}   •   Grazes: ${game.grazeCount}`,
      w / 2,
      h / 2 + 4 * dpr
    );

    ctx.fillStyle = "#b8c4e0";
    ctx.font = `500 ${14 * dpr}px system-ui, sans-serif`;
    ctx.fillText("Press R (or click Restart) to play again", w / 2, h / 2 + 42 * dpr);
  }
}

function penU(p) {
  const duration = p.end - p.start;
  if (duration <= 0) return clock >= p.start ? 1 : 0;
  const u = (clock - p.start) / duration;
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

function clamp(x, lo, hi) {
  return x < lo ? lo : x > hi ? hi : x;
}

function drawUpToU(p, u) {
  const pts = p.pts;
  const count = pts.length / 2;
  if (count < 2) return;
  const segs = count - 1;
  const f = u * segs;
  const k = Math.min(segs, Math.floor(f));
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 1; i <= k; i++) ctx.lineTo(pts[2 * i], pts[2 * i + 1]);
  const frac = f - k;
  if (k < segs && frac > 0) {
    const ax = pts[2 * k];
    const ay = pts[2 * k + 1];
    const bx = pts[2 * k + 2];
    const by = pts[2 * k + 3];
    ctx.lineTo(ax + (bx - ax) * frac, ay + (by - ay) * frac);
  }
  ctx.lineWidth = p.thickness;
  ctx.strokeStyle = p.color;
  if (gameMode) {
    ctx.save();
    ctx.shadowColor = "#ff4d6d";
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.stroke();
  }
}