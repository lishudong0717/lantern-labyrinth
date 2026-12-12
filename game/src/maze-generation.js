// Maze carving and placement: recursive-backtracker corridors, a few walls
// knocked through to make loops (so a wrong turn is a detour, not a trap),
// then gems, mud, lantern oil, and the brass key + gate placed with intent —
// rewards in dead ends, the key off the solution path, the gate on it.

import { makeRng, rngInt, shuffled } from "./rng.js";

export const DIRS = [
  { name: "north", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "east", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "south", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "west", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function cellKey(x, y) {
  return x + "," + y;
}

function blankGrid(cols, rows) {
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
    }
  }
  return cells;
}

export function cellAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return null;
  return maze.cells[y * maze.cols + x];
}

function carvePassage(maze, from, dir) {
  const to = cellAt(maze, from.x + dir.dx, from.y + dir.dy);
  if (!to) return null;
  from.walls[dir.wall] = false;
  to.walls[dir.opposite] = false;
  return to;
}

// Classic recursive backtracker, iterative so big grids cannot blow the stack.
function carveMaze(rng, maze) {
  const start = cellAt(maze, 0, maze.rows - 1);
  start.visited = true;
  const stack = [start];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
      return next && !next.visited;
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[rngInt(rng, options.length)];
    const next = carvePassage(maze, current, dir);
    next.visited = true;
    stack.push(next);
  }
}

// Knock through a share of dead-end walls: loops give route choices and make
// the compass hint a tool, not a necessity.
function braidLoops(rng, maze, share) {
  for (const cell of maze.cells) {
    const open = DIRS.filter((dir) => !cell.walls[dir.wall]);
    if (open.length !== 1 || rng() > share) continue;
    const closed = DIRS.filter((dir) => cell.walls[dir.wall] && cellAt(maze, cell.x + dir.dx, cell.y + dir.dy));
    if (closed.length > 0) carvePassage(maze, cell, closed[rngInt(rng, closed.length)]);
  }
}

// Breadth-first shortest path; `blocked` cells (a locked gate) are walls.
export function findPath(maze, from, to, blocked = new Set()) {
  const queue = [from];
  const cameFrom = new Map([[cellKey(from.x, from.y), null]]);
  while (queue.length > 0) {
    const current = queue.shift();
    if (current.x === to.x && current.y === to.y) break;
    for (const dir of DIRS) {
      if (current.walls[dir.wall]) continue;
      const next = cellAt(maze, current.x + dir.dx, current.y + dir.dy);
      if (!next || cameFrom.has(cellKey(next.x, next.y))) continue;
      if (blocked.has(cellKey(next.x, next.y)) && !(next.x === to.x && next.y === to.y)) continue;
      cameFrom.set(cellKey(next.x, next.y), current);
      queue.push(next);
    }
  }
  if (!cameFrom.has(cellKey(to.x, to.y))) return null;
  const path = [];
  let node = to;
  while (node) {
    path.push({ x: node.x, y: node.y });
    node = cameFrom.get(cellKey(node.x, node.y));
  }
  return path.reverse();
}

function deadEnds(maze, keepOut) {
  return maze.cells.filter((cell) => {
    const open = DIRS.filter((dir) => !cell.walls[dir.wall]).length;
    return open === 1 && !keepOut.has(cellKey(cell.x, cell.y));
  });
}

function pickCells(rng, pool, count, taken) {
  const picked = [];
  for (const cell of shuffled(rng, pool)) {
    if (picked.length >= count) break;
    const key = cellKey(cell.x, cell.y);
    if (taken.has(key)) continue;
    taken.add(key);
    picked.push({ x: cell.x, y: cell.y });
  }
  return picked;
}

export function generateMaze(level) {
  const rng = makeRng(level.seed);
  const maze = { cols: level.cols, rows: level.rows, cells: blankGrid(level.cols, level.rows) };
  carveMaze(rng, maze);
  braidLoops(rng, maze, level.braid);

  const start = { x: 0, y: level.rows - 1 };
  const exit = { x: level.cols - 1, y: 0 };
  const solution = findPath(maze, cellAt(maze, start.x, start.y), cellAt(maze, exit.x, exit.y));
  const onSolution = new Set(solution.map((p) => cellKey(p.x, p.y)));
  const taken = new Set([cellKey(start.x, start.y), cellKey(exit.x, exit.y)]);

  // The gate stands on the solution path, a few steps before the exit, so the
  // key detour is forced but the way back is short.
  let gate = null;
  let key = null;
  if (level.keyAndGate && solution.length > 8) {
    // Try gate spots near the exit and key spots off the route until the
    // level is provably fair: key reachable without crossing the gate, and
    // the exit reachable once the key is held.
    const keyCandidates = shuffled(rng,
      deadEnds(maze, taken).filter((c) => !onSolution.has(cellKey(c.x, c.y)))
        .concat(maze.cells.filter((c) => !onSolution.has(cellKey(c.x, c.y)))));
    outer:
    for (let back = 4; back <= Math.min(14, solution.length - 6); back++) {
      const gateSpot = solution[solution.length - back];
      const blocked = new Set([cellKey(gateSpot.x, gateSpot.y)]);
      for (const candidate of keyCandidates) {
        if (taken.has(cellKey(candidate.x, candidate.y))) continue;
        const toKey = findPath(maze, cellAt(maze, start.x, start.y), candidate, blocked);
        if (!toKey || toKey.length < 8) continue;
        const toExit = findPath(maze, candidate, cellAt(maze, exit.x, exit.y), new Set());
        if (!toExit) continue;
        gate = { x: gateSpot.x, y: gateSpot.y };
        key = { x: candidate.x, y: candidate.y };
        break outer;
      }
    }
    if (gate && key) {
      taken.add(cellKey(gate.x, gate.y));
      taken.add(cellKey(key.x, key.y));
    } else {
      gate = null;
      key = null;
    }
  }

  // Gems reward exploring dead ends; the rest scatter off the main route.
  const gemPool = deadEnds(maze, taken).concat(
    maze.cells.filter((c) => !onSolution.has(cellKey(c.x, c.y)))
  );
  const gems = pickCells(rng, gemPool, level.gems, taken);
  const lanterns = pickCells(rng, deadEnds(maze, taken), level.lanterns, taken);
  // Mud sits near routes players actually walk, so careless shortcuts cost.
  const mudPool = maze.cells.filter((c) => {
    const nearRoute = solution.some((p) => Math.abs(p.x - c.x) + Math.abs(p.y - c.y) <= 2);
    return nearRoute && !taken.has(cellKey(c.x, c.y));
  });
  const mud = pickCells(rng, mudPool, level.mud, taken);

  return { ...maze, start, exit, solution, gate, key, gems, lanterns, mud };
}
