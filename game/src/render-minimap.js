// The parchment minimap. It starts almost blank and fills in cell by cell as
// the lantern explores; the exit, key and player markers always show, so the
// map is a planning tool and a progress meter at the same time.

import { cellKey } from "./maze-generation.js";

export function drawMinimap(ctx, run, canvas, now) {
  const pad = 8;
  const cell = Math.min(
    (canvas.width - pad * 2) / run.maze.cols,
    (canvas.height - pad * 2) / run.maze.rows
  );
  const ox = (canvas.width - cell * run.maze.cols) / 2;
  const oy = (canvas.height - cell * run.maze.rows) / 2;

  ctx.fillStyle = "#0a0f28";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const c of run.maze.cells) {
    const seen = run.explored.has(cellKey(c.x, c.y));
    const px = ox + c.x * cell;
    const py = oy + c.y * cell;
    ctx.fillStyle = seen ? "#33406e" : "#131a3a";
    ctx.fillRect(px, py, cell, cell);
    if (!seen) continue;
    // explored hedges drawn as bright lines
    ctx.strokeStyle = "#3fae8d";
    ctx.lineWidth = Math.max(1.6, cell * 0.22);
    ctx.beginPath();
    if (c.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
    if (c.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    if (c.walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    if (c.walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    ctx.stroke();
  }

  const marker = (pos, color, radius) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (pos.x + 0.5) * cell, oy + (pos.y + 0.5) * cell, radius, 0, Math.PI * 2);
    ctx.fill();
  };

  // gems only once seen; key and exit always, they are the plan
  run.maze.gems.forEach((gem, i) => {
    if (!run.gemsTaken.has(i) && run.explored.has(cellKey(gem.x, gem.y)))
      marker(gem, "#53e0e8", Math.max(2, cell * 0.2));
  });
  if (run.maze.gate && !run.gateOpen) marker(run.maze.gate, "#c9973f", Math.max(2.6, cell * 0.3));
  if (run.maze.key && !run.hasKey) marker(run.maze.key, "#ffd23e", Math.max(3, cell * 0.34));
  marker(run.maze.start, "#aebadd", Math.max(2.4, cell * 0.26));

  // exit: pulsing green square with a white core
  const ex = ox + run.maze.exit.x * cell;
  const ey = oy + run.maze.exit.y * cell;
  const pulse = 0.72 + Math.sin(now / 380) * 0.28;
  ctx.fillStyle = "rgba(57,217,138," + pulse + ")";
  ctx.fillRect(ex + 1, ey + 1, cell - 2, cell - 2);
  ctx.fillStyle = "#eafff2";
  ctx.fillRect(ex + cell * 0.34, ey + cell * 0.34, cell * 0.32, cell * 0.32);

  // player: amber dot with a white ring, impossible to lose
  const px = ox + (run.renderPos.x + 0.5) * cell;
  const py = oy + (run.renderPos.y + 0.5) * cell;
  ctx.fillStyle = "#ffb347";
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3.4, cell * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.8;
  ctx.stroke();
}
