// The demo walk: the lantern-bearer strolls the true route by itself (via
// the brass key when the gate is shut). It is a real feature — a "watch me"
// button for new players — and it also lets the maker photograph honest
// mid-game states of the game's own code.

import { DIRS, cellAt, cellKey, findPath } from "./maze-generation.js";
import { tryMove } from "./game-state.js";

export function routeToExit(run) {
  const blocked = new Set();
  if (run.maze.gate && !run.gateOpen) blocked.add(cellKey(run.maze.gate.x, run.maze.gate.y));
  const legs = [];
  let from = { ...run.player };
  if (run.maze.gate && !run.gateOpen && !run.hasKey && run.maze.key) {
    const toKey = findPath(run.maze, cellAt(run.maze, from.x, from.y), cellAt(run.maze, run.maze.key.x, run.maze.key.y), blocked);
    if (toKey) {
      legs.push(...toKey.slice(1));
      from = { ...run.maze.key };
    }
  }
  const toExit = findPath(run.maze, cellAt(run.maze, from.x, from.y), cellAt(run.maze, run.maze.exit.x, run.maze.exit.y), new Set());
  if (toExit) legs.push(...toExit.slice(1));
  return legs;
}

function directionBetween(from, to) {
  const dir = DIRS.find((d) => from.x + d.dx === to.x && from.y + d.dy === to.y);
  return dir ? dir.name : null;
}

// Walk `count` steps of the route right now (used to set up a mid-game state).
export function walkRouteSteps(run, count, now) {
  let walked = 0;
  while (walked < count && run.status !== "won") {
    const route = routeToExit(run);
    if (route.length === 0) break;
    const dir = directionBetween(run.player, route[0]);
    if (!dir || !tryMove(run, dir, now)) break;
    walked += 1;
  }
  run.renderPos = { ...run.player };
  return walked;
}

// Walk like a keen player: detour to the nearest gems first, then follow the
// route, until `totalSteps` steps are spent. Used for mid-game setups.
export function walkWithGemDetours(run, totalSteps, now, gemCount = 2) {
  let walked = 0;
  const stepToward = (target, blocked) => {
    const path = findPath(run.maze, cellAt(run.maze, run.player.x, run.player.y),
      cellAt(run.maze, target.x, target.y), blocked);
    if (!path || path.length < 2) return false;
    const dir = directionBetween(run.player, path[1]);
    return dir ? tryMove(run, dir, now) : false;
  };
  while (walked < totalSteps && run.gemsTaken.size < gemCount && run.status !== "won") {
    const blocked = new Set();
    if (run.maze.gate && !run.gateOpen) blocked.add(cellKey(run.maze.gate.x, run.maze.gate.y));
    let nearest = null;
    let nearestLen = Infinity;
    run.maze.gems.forEach((gem, i) => {
      if (run.gemsTaken.has(i)) return;
      const path = findPath(run.maze, cellAt(run.maze, run.player.x, run.player.y),
        cellAt(run.maze, gem.x, gem.y), blocked);
      if (path && path.length < nearestLen) {
        nearest = gem;
        nearestLen = path.length;
      }
    });
    if (!nearest || nearestLen > 60) break;
    while (walked < totalSteps && run.status !== "won" &&
           !(run.player.x === nearest.x && run.player.y === nearest.y)) {
      if (!stepToward(nearest, blocked)) break;
      walked += 1;
    }
  }
  if (walked < totalSteps) walked += walkRouteSteps(run, totalSteps - walked, now);
  run.renderPos = { ...run.player };
  return walked;
}

// A gentle auto-player for the demo button: one step every interval.
export function createDemoWalker(run, intervalMs = 240) {
  let lastStepAt = 0;
  return {
    active: true,
    update(now) {
      if (!this.active || run.status === "won") return;
      if (now - lastStepAt < intervalMs) return;
      lastStepAt = now;
      const route = routeToExit(run);
      if (route.length === 0) {
        this.active = false;
        return;
      }
      const dir = directionBetween(run.player, route[0]);
      if (dir) tryMove(run, dir, now);
    },
  };
}
