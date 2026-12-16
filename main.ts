// Entry point for handing in THE FORGER'S TURN.
// The playable build and its four stills already sit beside this file,
// so the job here is only packaging: mirror those two folders into the
// output location the grader expects, then ask the vendored kit helper
// to assemble dossier.json from whatever landed there.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

// Resolve everything relative to this file, not the caller's cwd, so
// the script behaves the same however the runner invokes it.
const repoDir = import.meta.dirname;
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Clear only the two subfolders we own. The output root itself may be
// a mount point, so it must never be removed.
for (const folder of ['game', 'screenshots']) {
  rmSync(join(outputDir, folder), { recursive: true, force: true });
}
mkdirSync(outputDir, { recursive: true });

cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), {
  recursive: true,
});

// Limits mirror the bounty spec: generous room for the game payload,
// four screenshots capped individually, and a text budget for the
// dossier summary the judges read.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`THE FORGER'S TURN dossier ready: ${dossier.length} bytes`);
