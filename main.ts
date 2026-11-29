import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const gameDir = join(repoRoot, "game");
const screenshotsDir = join(repoRoot, "screenshots");

if (!existsSync(gameDir)) {
  throw new Error("game/ is missing from the repository");
}
if (!existsSync(screenshotsDir)) {
  throw new Error("screenshots/ is missing from the repository");
}

// Never delete the output directory itself: on the grader its parent is a
// read-only filesystem, so removing it fails with EACCES (exit 1 before any
// file is copied). Create it if needed, then clear only its contents so a
// re-run stays deterministic.
mkdirSync(outDir, { recursive: true });
for (const child of readdirSync(outDir)) {
  rmSync(join(outDir, child), { recursive: true, force: true });
}

cpSync(gameDir, join(outDir, "game"), { recursive: true });
cpSync(screenshotsDir, join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

if (dossier.length > 1572864) {
  throw new Error(`dossier.json exceeds the 1.5 MiB cap: ${dossier.length} bytes`);
}

writeFileSync(join(outDir, "dossier.json"), dossier);

console.log(
  `TUMBLEWORKS handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outDir}`,
);
