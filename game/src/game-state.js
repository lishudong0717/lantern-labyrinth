// One run of one level: where the lantern-bearer stands, what the clock and
// the step counter say, what has been explored (the minimap fills from this),
// and what a wrong turn costs. Rendering and input live elsewhere.

import { DIRS, cellAt, cellKey, findPath, generateMaze } from "./maze-generation.js";

export const GEM_POINTS = 50;
export const HINT_COST = 25;
export const MUD_PENALTY_SECONDS = 3;

export function createRun(level, levelIndex) {
  const maze = generateMaze(level);
  const run = {
    level,
    levelIndex,
    maze,
    player: { ...maze.start },
    renderPos: { x: maze.start.x, y: maze.start.y },
    facing: "east",
    steps: 0,
    elapsed: 0,
    penaltySeconds: 0,
    score: 0,
    gemsTaken: new Set(),
    lanternsTaken: new Set(),
    mudStepped: new Set(),
    hasKey: false,
    gateOpen: !maze.gate,
    hintsLeft: level.hints,
    hintPath: null,
    hintUntil: 0,
    sight: level.sight,
    explored: new Set(),
    status: "ready", // ready -> playing -> won
    bumpAt: 0,
    bumpDir: null,
    slowUntil: 0,
    events: [],
  };
  markExplored(run);
  return run;
}

// The lantern lights a disc around the player; lit cells stay on the minimap.
export function markExplored(run) {
  const radius = Math.ceil(run.sight);
  for (let y = run.player.y - radius; y <= run.player.y + radius; y++) {
    for (let x = run.player.x - radius; x <= run.player.x + radius; x++) {
      if (!cellAt(run.maze, x, y)) continue;
      const dist = Math.hypot(x - run.player.x, y - run.player.y);
      if (dist <= run.sight) run.explored.add(cellKey(x, y));
    }
  }
}

export function exploredPercent(run) {
  return Math.round((run.explored.size / (run.maze.cols * run.maze.rows)) * 100);
}

export function displaySeconds(run) {
  return run.elapsed + run.penaltySeconds;
}

export function formatClock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds - minutes * 60;
  const whole = Math.floor(seconds);
  const tenth = Math.floor((seconds - whole) * 10);
  return String(minutes).padStart(2, "0") + ":" + String(whole).padStart(2, "0") + "." + tenth;
}

function emit(run, type, detail = {}) {
  run.events.push({ type, ...detail });
}

// Try to step one cell. Returns true when the player actually moved.
export function tryMove(run, dirName, now) {
  if (run.status === "won") return false;
  const dir = DIRS.find((d) => d.name === dirName);
  const here = cellAt(run.maze, run.player.x, run.player.y);
  run.facing = dirName;
  if (here.walls[dir.wall]) {
    run.bumpAt = now;
    run.bumpDir = dirName;
    emit(run, "bump");
    return false;
  }
  const next = { x: run.player.x + dir.dx, y: run.player.y + dir.dy };
  if (run.maze.gate && !run.gateOpen && next.x === run.maze.gate.x && next.y === run.maze.gate.y) {
    if (run.hasKey) {
      run.gateOpen = true;
      emit(run, "gate", { x: next.x, y: next.y });
    } else {
      run.bumpAt = now;
      run.bumpDir = dirName;
      emit(run, "locked", { x: next.x, y: next.y });
      return false;
    }
  }
  run.player = next;
  run.steps += 1;
  if (run.status === "ready") run.status = "playing";
  markExplored(run);
  collectAt(run, next, now);
  emit(run, "step");
  if (next.x === run.maze.exit.x && next.y === run.maze.exit.y) finishRun(run);
  return true;
}

function collectAt(run, pos, now) {
  const key = cellKey(pos.x, pos.y);
  const { maze } = run;
  if (maze.key && !run.hasKey && pos.x === maze.key.x && pos.y === maze.key.y) {
    run.hasKey = true;
    emit(run, "key", pos);
  }
  maze.gems.forEach((gem, i) => {
    if (gem.x === pos.x && gem.y === pos.y && !run.gemsTaken.has(i)) {
      run.gemsTaken.add(i);
      run.score += GEM_POINTS;
      emit(run, "gem", pos);
    }
  });
  maze.lanterns.forEach((lamp, i) => {
    if (lamp.x === pos.x && lamp.y === pos.y && !run.lanternsTaken.has(i)) {
      run.lanternsTaken.add(i);
      run.sight = Math.min(run.sight + 0.9, 6);
      markExplored(run);
      emit(run, "lantern", pos);
    }
  });
  const inMud = maze.mud.some((m) => m.x === pos.x && m.y === pos.y);
  if (inMud && !run.mudStepped.has(key)) {
    run.mudStepped.add(key);
    run.penaltySeconds += MUD_PENALTY_SECONDS;
    run.slowUntil = now + 900;
    emit(run, "mud", pos);
  }
}

// The compass: briefly draws the true route (via the key when the gate is
// still shut). It costs score, so route memory beats button mashing.
export function useHint(run, now) {
  if (run.hintsLeft <= 0 || run.status === "won") return false;
  const blocked = new Set();
  if (run.maze.gate && !run.gateOpen) blocked.add(cellKey(run.maze.gate.x, run.maze.gate.y));
  let target = run.maze.exit;
  if (run.maze.gate && !run.gateOpen && !run.hasKey && run.maze.key) target = run.maze.key;
  const path = findPath(
    run.maze,
    cellAt(run.maze, run.player.x, run.player.y),
    cellAt(run.maze, target.x, target.y),
    blocked
  );
  if (!path) return false;
  run.hintsLeft -= 1;
  run.score = Math.max(0, run.score - HINT_COST);
  run.hintPath = path;
  run.hintUntil = now + 2600;
  emit(run, "hint");
  return true;
}

function finishRun(run) {
  run.status = "won";
  const seconds = displaySeconds(run);
  const timeBonus = Math.max(0, Math.round((run.level.parSeconds - seconds) * 4));
  const gemBonus = run.gemsTaken.size === run.maze.gems.length ? 100 : 0;
  run.timeBonus = timeBonus;
  run.gemBonus = gemBonus;
  run.score += 200 + timeBonus + gemBonus;
  const gemShare = run.maze.gems.length ? run.gemsTaken.size / run.maze.gems.length : 1;
  run.stars = 1 + (seconds <= run.level.parSeconds ? 1 : 0) + (gemShare >= 0.6 ? 1 : 0);
  emit(run, "win");
}
