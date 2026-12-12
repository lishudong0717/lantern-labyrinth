// Drawing the night garden: stone paths, teal hedge walls with leaf speckle,
// fog that lifts where the lantern has been, a glowing golden exit door, and
// the little lantern-bearer. Everything is canvas shapes — no image files.

import { cellHash } from "./rng.js";
import { cellKey } from "./maze-generation.js";

export function mazeLayout(run, canvas) {
  const pad = 14;
  const topPad = 34; // room for the EXIT flag and label above the top row
  const cell = Math.min(
    (canvas.width - pad * 2) / run.maze.cols,
    (canvas.height - topPad - pad) / run.maze.rows
  );
  return {
    cell,
    ox: (canvas.width - cell * run.maze.cols) / 2,
    oy: topPad + (canvas.height - topPad - pad - cell * run.maze.rows) / 2,
  };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFloor(ctx, run, layout) {
  const { cell, ox, oy } = layout;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const warm = (x + y) % 2 === 0;
      ctx.fillStyle = warm ? "#2b3358" : "#252c4e";
      ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.5, cell + 0.5);
      if (cellHash(x, y, 7) > 0.72) {
        ctx.fillStyle = "rgba(255, 217, 122, 0.10)";
        ctx.beginPath();
        ctx.arc(ox + (x + 0.3 + cellHash(x, y, 8) * 0.4) * cell,
                oy + (y + 0.3 + cellHash(x, y, 9) * 0.4) * cell, cell * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawHedgeSegment(ctx, x, y, w, h, seedX, seedY) {
  const r = Math.min(w, h) * 0.42;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  roundedRect(ctx, x + 1.5, y + 2.5, w, h, r);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, "#2e8f76");
  grad.addColorStop(0.55, "#1f6f5c");
  grad.addColorStop(1, "#154f42");
  ctx.fillStyle = grad;
  roundedRect(ctx, x, y, w, h, r);
  ctx.fill();
  // leaf speckle, stable per segment
  ctx.fillStyle = "rgba(140, 240, 200, 0.5)";
  const dots = Math.max(2, Math.round(Math.max(w, h) / 9));
  for (let i = 0; i < dots; i++) {
    const fx = cellHash(seedX * 3 + i, seedY, 21);
    const fy = cellHash(seedX, seedY * 3 + i, 22);
    ctx.beginPath();
    ctx.arc(x + 3 + fx * (w - 6), y + 3 + fy * (h - 6), 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx, run, layout) {
  const { cell, ox, oy } = layout;
  const t = Math.max(7, cell * 0.24);
  for (const c of run.maze.cells) {
    const px = ox + c.x * cell;
    const py = oy + c.y * cell;
    if (c.walls.n) drawHedgeSegment(ctx, px - t / 2, py - t / 2, cell + t, t, c.x, c.y * 2);
    if (c.walls.w) drawHedgeSegment(ctx, px - t / 2, py - t / 2, t, cell + t, c.x * 2, c.y);
    if (c.y === run.maze.rows - 1 && c.walls.s)
      drawHedgeSegment(ctx, px - t / 2, py + cell - t / 2, cell + t, t, c.x, c.y * 2 + 1);
    if (c.x === run.maze.cols - 1 && c.walls.e)
      drawHedgeSegment(ctx, px + cell - t / 2, py - t / 2, t, cell + t, c.x * 2 + 1, c.y);
  }
}

function drawMud(ctx, run, layout) {
  const { cell, ox, oy } = layout;
  for (const m of run.maze.mud) {
    const cx = ox + (m.x + 0.5) * cell;
    const cy = oy + (m.y + 0.5) * cell;
    ctx.fillStyle = "#5d4026";
    ctx.beginPath();
    ctx.ellipse(cx, cy, cell * 0.36, cell * 0.27, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#7a5636";
    ctx.beginPath();
    ctx.ellipse(cx - cell * 0.08, cy - cell * 0.05, cell * 0.2, cell * 0.13, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(220,190,150,0.75)";
    ctx.beginPath();
    ctx.arc(cx + cell * 0.12, cy + cell * 0.04, cell * 0.045, 0, Math.PI * 2);
    ctx.arc(cx - cell * 0.16, cy + cell * 0.1, cell * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGem(ctx, cx, cy, r, now) {
  const bob = Math.sin(now / 380 + cx) * r * 0.14;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = "rgba(83,224,232,0.9)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#53e0e8";
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.34, -r * 0.1);
  ctx.lineTo(-r * 0.34, -r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawKey(ctx, cx, cy, r, now) {
  const bob = Math.sin(now / 330) * r * 0.12;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.6);
  ctx.shadowColor = "rgba(255,210,62,0.95)";
  ctx.shadowBlur = 12;
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = r * 0.34;
  ctx.beginPath();
  ctx.arc(-r * 0.45, 0, r * 0.48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(r * 1.25, 0);
  ctx.moveTo(r * 0.85, 0);
  ctx.lineTo(r * 0.85, r * 0.5);
  ctx.moveTo(r * 1.25, 0);
  ctx.lineTo(r * 1.25, r * 0.62);
  ctx.stroke();
  ctx.restore();
}

function drawLanternOil(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = "rgba(255,140,66,0.9)";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#3a2c18";
  roundedRect(ctx, -r * 0.55, -r * 0.75, r * 1.1, r * 1.5, r * 0.25);
  ctx.fill();
  ctx.fillStyle = "#ffb347";
  roundedRect(ctx, -r * 0.36, -r * 0.45, r * 0.72, r * 0.95, r * 0.2);
  ctx.fill();
  ctx.fillStyle = "#fff3cf";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGate(ctx, run, layout) {
  if (!run.maze.gate) return;
  const { cell, ox, oy } = layout;
  const px = ox + run.maze.gate.x * cell;
  const py = oy + run.maze.gate.y * cell;
  ctx.save();
  if (run.gateOpen) ctx.globalAlpha = 0.28;
  ctx.fillStyle = "#4a3410";
  ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
  ctx.fillStyle = "#c9973f";
  const bars = 4;
  for (let i = 0; i < bars; i++) {
    const bx = px + cell * (0.16 + i * 0.22);
    ctx.fillRect(bx, py + cell * 0.08, cell * 0.09, cell * 0.84);
  }
  ctx.fillRect(px + cell * 0.06, py + cell * 0.42, cell * 0.88, cell * 0.13);
  if (!run.gateOpen) {
    ctx.fillStyle = "#ffd23e";
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell / 2, cell * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#4a3410";
    ctx.beginPath();
    ctx.arc(px + cell / 2, py + cell * 0.47, cell * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(px + cell / 2 - cell * 0.03, py + cell * 0.47, cell * 0.06, cell * 0.12);
  }
  ctx.restore();
}

function drawStart(ctx, run, layout) {
  const { cell, ox, oy } = layout;
  const cx = ox + (run.maze.start.x + 0.5) * cell;
  const cy = oy + (run.maze.start.y + 0.5) * cell;
  ctx.strokeStyle = "rgba(174,186,221,0.85)";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#cdd7f5";
  ctx.font = "bold " + Math.max(9, cell * 0.26) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("START", cx, cy + cell * 0.62);
}

// The exit shines through fog: it must be findable at a glance, always.
function drawExit(ctx, run, layout, now) {
  const { cell, ox, oy } = layout;
  const px = ox + run.maze.exit.x * cell;
  const py = oy + run.maze.exit.y * cell;
  const cx = px + cell / 2;
  const pulse = 0.75 + Math.sin(now / 420) * 0.25;
  const glow = ctx.createRadialGradient(cx, py + cell / 2, 2, cx, py + cell / 2, cell * 1.5);
  glow.addColorStop(0, "rgba(57,217,138," + 0.55 * pulse + ")");
  glow.addColorStop(1, "rgba(57,217,138,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(px - cell, py - cell, cell * 3, cell * 3);
  // arched golden door
  ctx.fillStyle = "#8a6414";
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.14, py + cell * 0.96);
  ctx.lineTo(px + cell * 0.14, py + cell * 0.42);
  ctx.arc(cx, py + cell * 0.42, cell * 0.36, Math.PI, 0);
  ctx.lineTo(px + cell * 0.86, py + cell * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#39d98a";
  ctx.beginPath();
  ctx.moveTo(px + cell * 0.24, py + cell * 0.96);
  ctx.lineTo(px + cell * 0.24, py + cell * 0.44);
  ctx.arc(cx, py + cell * 0.44, cell * 0.26, Math.PI, 0);
  ctx.lineTo(px + cell * 0.76, py + cell * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#eafff2";
  ctx.beginPath();
  ctx.arc(cx, py + cell * 0.52, cell * 0.1, 0, Math.PI * 2);
  ctx.fill();
  // flag + label
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, py + cell * 0.1);
  ctx.lineTo(cx, py - cell * 0.34);
  ctx.stroke();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(cx, py - cell * 0.34);
  ctx.lineTo(cx + cell * 0.42, py - cell * 0.22);
  ctx.lineTo(cx, py - cell * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.font = "bold " + Math.max(12, cell * 0.4) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(6,30,18,0.9)";
  ctx.strokeText("EXIT", cx, py - cell * 0.42);
  ctx.fillStyle = "#7dffb8";
  ctx.fillText("EXIT", cx, py - cell * 0.42);
}

function drawFog(ctx, run, layout) {
  const { cell, ox, oy } = layout;
  const fog = run.level.fog;
  for (let y = 0; y < run.maze.rows; y++) {
    for (let x = 0; x < run.maze.cols; x++) {
      const dist = Math.hypot(x - run.renderPos.x, y - run.renderPos.y);
      const near = Math.max(0, 1 - dist / (run.sight + 0.6));
      const seen = run.explored.has(cellKey(x, y));
      const alpha = seen ? fog * (1 - near) * 0.55 : fog * (1 - near * 0.85);
      if (alpha <= 0.02) continue;
      ctx.fillStyle = "rgba(10, 14, 38, " + alpha.toFixed(3) + ")";
      ctx.fillRect(ox + x * cell - 0.5, oy + y * cell - 0.5, cell + 1, cell + 1);
    }
  }
  // warm lantern light around the bearer
  const cx = ox + (run.renderPos.x + 0.5) * cell;
  const cy = oy + (run.renderPos.y + 0.5) * cell;
  const light = ctx.createRadialGradient(cx, cy, cell * 0.2, cx, cy, cell * (run.sight + 0.4));
  light.addColorStop(0, "rgba(255, 190, 90, 0.30)");
  light.addColorStop(1, "rgba(255, 190, 90, 0)");
  ctx.fillStyle = light;
  ctx.fillRect(cx - cell * 7, cy - cell * 7, cell * 14, cell * 14);
}

function drawHintPath(ctx, run, layout, now) {
  if (!run.hintPath || now > run.hintUntil) return;
  const { cell, ox, oy } = layout;
  const fade = Math.min(1, (run.hintUntil - now) / 600);
  ctx.save();
  ctx.globalAlpha = 0.9 * fade;
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = Math.max(3, cell * 0.13);
  ctx.lineCap = "round";
  ctx.setLineDash([cell * 0.34, cell * 0.26]);
  ctx.lineDashOffset = -now / 28;
  ctx.beginPath();
  run.hintPath.forEach((p, i) => {
    const px = ox + (p.x + 0.5) * cell;
    const py = oy + (p.y + 0.5) * cell;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.restore();
}

const FACE_OFFSET = {
  east: [0.34, 0.1], west: [-0.34, 0.1], north: [0.2, -0.3], south: [0.24, 0.32],
};

function drawPlayer(ctx, run, layout, now) {
  const { cell, ox, oy } = layout;
  let bumpX = 0;
  let bumpY = 0;
  const bumpAge = now - run.bumpAt;
  if (run.bumpDir && bumpAge < 180) {
    const push = Math.sin((bumpAge / 180) * Math.PI) * cell * 0.09;
    const off = FACE_OFFSET[run.bumpDir] || [0, 0];
    bumpX = off[0] * push * 2.4;
    bumpY = off[1] * push * 2.4;
  }
  const cx = ox + (run.renderPos.x + 0.5) * cell + bumpX;
  const cy = oy + (run.renderPos.y + 0.5) * cell + bumpY;
  const r = cell * 0.34;
  const bob = run.status === "playing" ? Math.sin(now / 130) * cell * 0.02 : 0;
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.95, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // cloak
  const cloak = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
  cloak.addColorStop(0, "#e8763a");
  cloak.addColorStop(1, "#b34a1e");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.05 + bob);
  ctx.quadraticCurveTo(cx + r * 1.05, cy - r * 0.2, cx + r * 0.82, cy + r * 0.95);
  ctx.quadraticCurveTo(cx, cy + r * 0.6, cx - r * 0.82, cy + r * 0.95);
  ctx.quadraticCurveTo(cx - r * 1.05, cy - r * 0.2, cx, cy - r * 1.05 + bob);
  ctx.fill();
  // hood + face
  ctx.fillStyle = "#8f3714";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.42 + bob, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd9b0";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.36 + bob, r * 0.44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#33241a";
  const look = FACE_OFFSET[run.facing] || [0.2, 0];
  ctx.beginPath();
  ctx.arc(cx - r * 0.16 + look[0] * r * 0.4, cy - r * 0.38 + bob + look[1] * r * 0.3, r * 0.07, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.16 + look[0] * r * 0.4, cy - r * 0.38 + bob + look[1] * r * 0.3, r * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // scarf
  ctx.fillStyle = "#ffd23e";
  roundedRect(ctx, cx - r * 0.5, cy + r * 0.02 + bob, r, r * 0.3, r * 0.14);
  ctx.fill();
  // lantern in hand, toward facing
  const lx = cx + look[0] * cell * 1.15;
  const ly = cy + look[1] * cell * 1.15 + r * 0.35 + bob;
  drawLanternOil(ctx, lx, ly, r * 0.52);
}

// --- particles: pickup sparkles and the win burst ---
export const particles = [];

export function spawnBurst(layout, cellPos, color, count = 16) {
  const cx = layout.ox + (cellPos.x + 0.5) * layout.cell;
  const cy = layout.oy + (cellPos.y + 0.5) * layout.cell;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 0.6 + Math.random() * 1.6;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.7,
      life: 1, color, size: 2 + Math.random() * 3,
    });
  }
}

function drawParticles(ctx) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.045;
    p.life -= 0.022;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMaze(ctx, run, canvas, now) {
  const layout = mazeLayout(run, canvas);
  ctx.fillStyle = "#141b3d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // fireflies in the night air
  ctx.fillStyle = "rgba(255, 230, 150, 0.5)";
  for (let i = 0; i < 26; i++) {
    const fx = cellHash(i, 3, 31) * canvas.width + Math.sin(now / 900 + i) * 6;
    const fy = cellHash(i, 5, 32) * canvas.height + Math.cos(now / 1100 + i * 2) * 5;
    ctx.beginPath();
    ctx.arc(fx, fy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFloor(ctx, run, layout);
  drawMud(ctx, run, layout);
  drawStart(ctx, run, layout);
  run.maze.gems.forEach((gem, i) => {
    if (!run.gemsTaken.has(i))
      drawGem(ctx, layout.ox + (gem.x + 0.5) * layout.cell, layout.oy + (gem.y + 0.5) * layout.cell, layout.cell * 0.26, now);
  });
  run.maze.lanterns.forEach((lamp, i) => {
    if (!run.lanternsTaken.has(i))
      drawLanternOil(ctx, layout.ox + (lamp.x + 0.5) * layout.cell, layout.oy + (lamp.y + 0.5) * layout.cell, layout.cell * 0.3);
  });
  if (run.maze.key && !run.hasKey)
    drawKey(ctx, layout.ox + (run.maze.key.x + 0.5) * layout.cell, layout.oy + (run.maze.key.y + 0.5) * layout.cell, layout.cell * 0.3, now);
  drawGate(ctx, run, layout);
  drawWalls(ctx, run, layout);
  drawFog(ctx, run, layout);
  drawHintPath(ctx, run, layout, now);
  drawExit(ctx, run, layout, now);
  if (run.maze.key && !run.hasKey) {
    // a faint golden glint so the key goal reads through fog
    const kx = layout.ox + (run.maze.key.x + 0.5) * layout.cell;
    const ky = layout.oy + (run.maze.key.y + 0.5) * layout.cell;
    ctx.strokeStyle = "rgba(255,210,62,0.75)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(kx, ky, layout.cell * (0.42 + Math.sin(now / 400) * 0.05), 0, Math.PI * 2);
    ctx.stroke();
  }
  drawPlayer(ctx, run, layout, now);
  drawParticles(ctx);
  return layout;
}
