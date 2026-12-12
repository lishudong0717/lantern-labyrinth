// Lantern Labyrinth — wiring: the frame loop, HUD, overlays (start, level
// select, win), buttons, toasts, and the smooth step animation. The maze,
// state, rendering, sound and input each live in their own file.

import { LEVELS } from "./levels.js";
import {
  createRun, displaySeconds, exploredPercent, formatClock, tryMove, useHint,
} from "./game-state.js";
import { drawMaze, mazeLayout, spawnBurst } from "./render-maze.js";
import { drawMinimap } from "./render-minimap.js";
import { createInput } from "./input.js";
import { createDemoWalker, walkWithGemDetours } from "./demo.js";
import { isMuted, setMuted, sounds } from "./sound.js";

const mazeCanvas = document.getElementById("maze-canvas");
const mazeCtx = mazeCanvas.getContext("2d");
const minimapCanvas = document.getElementById("minimap-canvas");
const minimapCtx = minimapCanvas.getContext("2d");
const overlay = document.getElementById("overlay");
const toast = document.getElementById("toast");

let run = createRun(LEVELS[0], 0);
let demoWalker = null;
let lastFrameAt = performance.now();
let lastStepAt = 0;
let toastUntil = 0;
let overlayMode = "start"; // start | levels | win | none

const STEP_INTERVAL_MS = 150;

function showToast(text, now) {
  toast.textContent = text;
  toast.classList.remove("hidden");
  toastUntil = now + 2100;
}

function startLevel(index, now) {
  run = createRun(LEVELS[index], index);
  demoWalker = null;
  hideOverlay();
  document.getElementById("level-name").textContent =
    "Level " + (index + 1) + " · " + LEVELS[index].name;
  document.getElementById("objective").textContent = LEVELS[index].objective;
  showToast("Level " + (index + 1) + " — " + LEVELS[index].name, now);
}

function hideOverlay() {
  overlayMode = "none";
  overlay.classList.add("hidden");
}

function showOverlay({ kicker, title, text, stars = "", stats = "", levelButtons = false, actions = [] }) {
  document.getElementById("overlay-kicker").textContent = kicker;
  document.getElementById("overlay-title").textContent = title;
  document.getElementById("overlay-text").textContent = text;
  document.getElementById("overlay-stars").textContent = stars;
  document.getElementById("overlay-stats").innerHTML = stats;
  const levelsBox = document.getElementById("level-buttons");
  levelsBox.innerHTML = "";
  if (levelButtons) {
    LEVELS.forEach((level, i) => {
      const btn = document.createElement("button");
      btn.className = "level-btn";
      btn.textContent = (i + 1) + ". " + level.name;
      btn.addEventListener("click", () => startLevel(i, performance.now()));
      levelsBox.appendChild(btn);
    });
  }
  const actionsBox = document.getElementById("overlay-actions");
  actionsBox.innerHTML = "";
  for (const action of actions) {
    const btn = document.createElement("button");
    btn.className = "overlay-btn" + (action.secondary ? " secondary" : "");
    btn.textContent = action.label;
    btn.addEventListener("click", action.onClick);
    actionsBox.appendChild(btn);
  }
  overlay.classList.remove("hidden");
}

function showStartScreen() {
  overlayMode = "start";
  showOverlay({
    kicker: "A NIGHT-GARDEN MAZE",
    title: "Lantern Labyrinth",
    text: "Carry your lantern through five hedge gardens to the golden EXIT. " +
      "The minimap fills as you explore, the clock never stops, and wrong turns cost time. " +
      "Gather star gems, mind the mud, and find the brass key when the gate is barred.",
    levelButtons: true,
    actions: [{ label: "Start Level 1", onClick: () => startLevel(0, performance.now()) }],
  });
}

function showLevelSelect() {
  overlayMode = "levels";
  showOverlay({
    kicker: "CHOOSE A GARDEN",
    title: "Level select",
    text: "Five gardens, each harder for a reason: bigger hedges, lantern oil to find, " +
      "a brass key and gate, fog, and a par clock.",
    levelButtons: true,
    actions: [{ label: "Back to game", secondary: true, onClick: hideOverlay }],
  });
}

function showWinScreen() {
  overlayMode = "win";
  const next = run.levelIndex + 1;
  const stats =
    "Time <b>" + formatClock(displaySeconds(run)) + "</b> · Steps <b>" + run.steps + "</b><br>" +
    "Gems <b>" + run.gemsTaken.size + "/" + run.maze.gems.length + "</b> · Explored <b>" +
    exploredPercent(run) + "%</b><br>" +
    "Time bonus <b>+" + run.timeBonus + "</b>" +
    (run.gemBonus ? " · All gems <b>+" + run.gemBonus + "</b>" : "") +
    " · Score <b>" + run.score + "</b>";
  const actions = [];
  if (next < LEVELS.length)
    actions.push({ label: "Next: " + LEVELS[next].name, onClick: () => startLevel(next, performance.now()) });
  actions.push({ label: "Play again", secondary: next < LEVELS.length, onClick: () => startLevel(run.levelIndex, performance.now()) });
  actions.push({ label: "Level select", secondary: true, onClick: showLevelSelect });
  showOverlay({
    kicker: "LEVEL " + (run.levelIndex + 1) + " COMPLETE",
    title: next < LEVELS.length ? "You found the way out!" : "The whole garden, lit!",
    text: "The lantern-bearer steps through the golden door.",
    stars: "★".repeat(run.stars) + "☆".repeat(3 - run.stars),
    stats,
    actions,
  });
}

function handleEvents(now) {
  const layout = mazeLayout(run, mazeCanvas);
  for (const event of run.events.splice(0)) {
    if (sounds[event.type]) sounds[event.type]();
    if (event.type === "gem") { spawnBurst(layout, event, "#53e0e8"); showToast("Star gem +50", now); }
    if (event.type === "key") { spawnBurst(layout, event, "#ffd23e", 22); showToast("Brass key! Now open the gate.", now); }
    if (event.type === "gate") { spawnBurst(layout, event, "#c9973f", 22); showToast("The brass gate swings open!", now); }
    if (event.type === "locked") showToast("Locked — find the brass key first.", now);
    if (event.type === "lantern") { spawnBurst(layout, event, "#ffb347"); showToast("Lantern oil — your light widens.", now); }
    if (event.type === "mud") showToast("Mud! +3 seconds and slow feet.", now);
    if (event.type === "hint") showToast("The compass glows… (−25 score)", now);
    if (event.type === "win") {
      spawnBurst(layout, run.maze.exit, "#39d98a", 42);
      spawnBurst(layout, run.maze.exit, "#ffd23e", 30);
      setTimeout(showWinScreen, 650);
    }
  }
}

function updateHud() {
  document.getElementById("hud-time").textContent = formatClock(displaySeconds(run));
  document.getElementById("hud-steps").textContent = run.steps;
  document.getElementById("hud-gems").textContent = run.gemsTaken.size + "/" + run.maze.gems.length;
  document.getElementById("hud-key").textContent =
    !run.maze.gate ? "—" : run.gateOpen ? "open" : run.hasKey ? "held" : "find it";
  document.getElementById("hud-hints").textContent = run.hintsLeft;
  document.getElementById("hud-score").textContent = run.score;
  document.getElementById("explored-line").textContent =
    "Explored " + exploredPercent(run) + "% · par " + formatClock(run.level.parSeconds);
  document.getElementById("btn-hint").disabled = run.hintsLeft <= 0 || run.status === "won";
}

const input = createInput({
  onStep: (dir) => { demoWalker = null; tryMove(run, dir, performance.now()); },
  onHint: () => useHint(run, performance.now()),
  onRestart: () => startLevel(run.levelIndex, performance.now()),
  onAnyKey: () => { demoWalker = null; },
});

mazeCanvas.addEventListener("click", (event) => {
  if (overlayMode !== "none") return;
  const rect = mazeCanvas.getBoundingClientRect();
  const layout = mazeLayout(run, mazeCanvas);
  const scaleX = mazeCanvas.width / rect.width;
  const scaleY = mazeCanvas.height / rect.height;
  const cellX = Math.floor(((event.clientX - rect.left) * scaleX - layout.ox) / layout.cell);
  const cellY = Math.floor(((event.clientY - rect.top) * scaleY - layout.oy) / layout.cell);
  input.clickCell(run, cellX, cellY);
});

document.getElementById("btn-hint").addEventListener("click", () => useHint(run, performance.now()));
document.getElementById("btn-restart").addEventListener("click", () => startLevel(run.levelIndex, performance.now()));
document.getElementById("btn-levels").addEventListener("click", showLevelSelect);
document.getElementById("btn-demo").addEventListener("click", (event) => {
  if (demoWalker) {
    demoWalker = null;
    event.target.textContent = "Watch demo walk";
  } else {
    demoWalker = createDemoWalker(run);
    event.target.textContent = "Stop demo";
  }
});
document.getElementById("btn-sound").addEventListener("click", (event) => {
  setMuted(!isMuted());
  event.target.textContent = isMuted() ? "Sound: off" : "Sound: on";
});

function frame(now) {
  const dt = Math.min(0.1, (now - lastFrameAt) / 1000);
  lastFrameAt = now;
  if (overlayMode === "none" && run.status === "playing") run.elapsed += dt;

  const held = overlayMode === "none" ? input.heldDirection() : null;
  const stepInterval = now < run.slowUntil ? STEP_INTERVAL_MS * 2.1 : STEP_INTERVAL_MS;
  if (held && now - lastStepAt >= stepInterval) {
    lastStepAt = now;
    tryMove(run, held, now);
  }
  if (demoWalker && overlayMode === "none") demoWalker.update(now);

  // smooth glide toward the logical cell
  const glide = Math.min(1, dt * 11);
  run.renderPos.x += (run.player.x - run.renderPos.x) * glide;
  run.renderPos.y += (run.player.y - run.renderPos.y) * glide;

  handleEvents(now);
  if (now > toastUntil) toast.classList.add("hidden");
  drawMaze(mazeCtx, run, mazeCanvas, now);
  drawMinimap(minimapCtx, run, minimapCanvas, now);
  updateHud();
  requestAnimationFrame(frame);
}

// Optional URL setup, handy for demos and honest screenshots of real states:
//   ?level=3            start on that level (1-based)
//   ?prestep=24         walk 24 route steps first (mid-game state)
//   ?hint=1             show the compass path
//   ?win=1              walk the whole route (win screen)
//   ?screen=start       show the start screen over level 1
function applyUrlSetup() {
  const params = new URLSearchParams(location.search);
  const levelIndex = Math.min(LEVELS.length - 1, Math.max(0, Number(params.get("level") || 1) - 1));
  const now = performance.now();
  startLevel(levelIndex, now);
  toast.classList.add("hidden");
  const prestep = Number(params.get("prestep") || 0);
  if (prestep > 0) {
    const walked = walkWithGemDetours(run, prestep, now);
    run.elapsed = walked * 0.62 + 2.4;
    run.events.length = 0;
  }
  if (params.get("hint")) {
    useHint(run, now);
    run.hintUntil = now + 60000;
    run.events.length = 0;
  }
  if (params.get("win")) {
    walkWithGemDetours(run, 9999, now, 3);
    run.elapsed = Math.max(run.elapsed, run.steps * 0.58);
    if (run.status === "won") {
      // recompute the bonus against the shown clock
      run.score -= 200 + (run.timeBonus || 0) + (run.gemBonus || 0);
      const seconds = displaySeconds(run);
      run.timeBonus = Math.max(0, Math.round((run.level.parSeconds - seconds) * 4));
      run.score += 200 + run.timeBonus + (run.gemBonus || 0);
      const gemShare = run.maze.gems.length ? run.gemsTaken.size / run.maze.gems.length : 1;
      run.stars = 1 + (seconds <= run.level.parSeconds ? 1 : 0) + (gemShare >= 0.6 ? 1 : 0);
    }
    run.events.length = 0;
    showWinScreen();
  }
  if (params.get("screen") === "start") showStartScreen();
}

applyUrlSetup();
requestAnimationFrame(frame);
