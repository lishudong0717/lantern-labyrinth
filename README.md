# lantern-labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/lishudong0717/lantern-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/lishudong0717/lantern-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lantern Labyrinth** is a night-garden maze game for the desktop browser. Carry a lantern through five hedge gardens to the glowing golden EXIT: the minimap fills in as you explore, the clock and step counter never stop, and wrong turns cost time. Gather star gems from dead ends, pick up lantern oil to widen your light, mind the mud puddles (+3 seconds), spend a limited compass hint when lost, and find the brass key when the gate bars the way out. Each level is harder for a reason — bigger hedges, then oil to find, then a key and gate, then fog, then everything at once against a par clock for stars and a time bonus.

Played with keyboard (WASD / arrow keys, hold to keep walking; H for a compass hint, R to restart) and mouse (click a neighbouring cell, or the side-panel buttons). All art and sound are generated in code — canvas shapes and WebAudio tones, no asset files, no network requests. The source is split into single-job modules under `game/src/` (maze generation, game state, maze rendering, minimap rendering, input, sound, demo walk).

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` through any static file server. To produce the competition hand-in (`game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
