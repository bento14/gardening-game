// Sprout Keeper's hand-in program: it gathers the playable game and its
// screenshots, then writes the dossier the make.fun scorer reads. Plain
// Node 22 with nothing but the standard library; the scoring helper is
// vendored under vendor/ and pulled in below. Outside the grader's
// container, MAKEFUN_OUTPUT_DIR stands in for /output, so a local run
// looks like this:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
import { fileURLToPath as toPath } from 'node:url';
import { buildDossier as makeDossier } from './vendor/makefun-game.ts';

const KIB = 1024;

const rootDir = toPath(new URL('.', import.meta.url));
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy one tree when it is there, and skip it quietly when it is not: the
// screenshots folder is optional in a local run, the game folder is not.
function copyIfPresent(fromDir, toDir) {
  if (!existsSync(fromDir)) return;
  mkdirSync(toDir, { recursive: true });
  cpSync(fromDir, toDir, { recursive: true });
}

mkdirSync(targetDir, { recursive: true });
copyIfPresent(joinPath(rootDir, 'game'), joinPath(targetDir, 'game'));
copyIfPresent(joinPath(rootDir, 'screenshots'), joinPath(targetDir, 'screenshots'));

// The scorer's own caps, in the shape buildDossier expects: only the text
// cap shapes the bytes, the rest refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; more than 993 files in
// game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes long).
const dossierLimits = {
  text_max_bytes: 160 * KIB,
  screenshots: { max: 4, max_bytes: 256 * KIB },
  game_max_files: 993, game_path_max_bytes: 1000,
  game_max_bytes: 48 * KIB * KIB,
};

const dossierPath = joinPath(targetDir, 'dossier.json');
writeFileSync(dossierPath, makeDossier(targetDir, dossierLimits));
console.log('dossier written: ' + dossierPath);
