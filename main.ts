// Lantern Labyrinth hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ — open game/index.html in a
// desktop browser, or serve it with `node serve.ts`. This program copies
// game/ and screenshots/ to /output (MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the vendored make.fun library, so the
// judge reads the same summary the gate rebuilds. Both runs of the program
// must write identical bytes: copying plain files and building the dossier
// from them is deterministic.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps: 4 screenshots of at most 256 KiB, game/ within 993
// entries and 48 MiB, paths within 1000 bytes, dossier text within 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyIntoOutput(name: string): void {
  const source = join(repoRoot, name);
  if (!existsSync(source)) throw new Error(name + "/ is missing beside main.ts");
  cpSync(source, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyIntoOutput("game");
copyIntoOutput("screenshots");

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("Lantern Labyrinth: game/, screenshots/ and dossier.json written to " + outputDir);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("buildDossier refused this entry: " + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
