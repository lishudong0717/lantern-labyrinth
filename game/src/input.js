// Keyboard and mouse. Held keys keep the bearer walking (the main loop polls
// `heldDirection`), a click on a neighbouring cell steps that way, and the
// shortcut keys mirror the side-panel buttons.

const KEY_DIRECTIONS = {
  ArrowUp: "north", KeyW: "north",
  ArrowDown: "south", KeyS: "south",
  ArrowLeft: "west", KeyA: "west",
  ArrowRight: "east", KeyD: "east",
};

export function createInput({ onStep, onHint, onRestart, onAnyKey }) {
  const held = [];
  window.addEventListener("keydown", (event) => {
    const dir = KEY_DIRECTIONS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      onAnyKey();
      return;
    }
    if (event.code === "KeyH") onHint();
    if (event.code === "KeyR") onRestart();
  });
  window.addEventListener("keyup", (event) => {
    const dir = KEY_DIRECTIONS[event.code];
    if (!dir) return;
    const index = held.indexOf(dir);
    if (index >= 0) held.splice(index, 1);
  });
  window.addEventListener("blur", () => held.length = 0);

  return {
    heldDirection() {
      return held.length ? held[held.length - 1] : null;
    },
    // Clicking a cell next to the player steps toward it; clicking further
    // away steps in that general direction, which feels forgiving.
    clickCell(run, cellX, cellY) {
      const dx = cellX - run.player.x;
      const dy = cellY - run.player.y;
      if (dx === 0 && dy === 0) return;
      const dir = Math.abs(dx) >= Math.abs(dy)
        ? (dx > 0 ? "east" : "west")
        : (dy > 0 ? "south" : "north");
      onStep(dir);
    },
  };
}
