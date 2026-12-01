// Tidehollow Beacon — make.fun hand-in program.
//
// Copies the playable game (game/) and its screenshots (screenshots/) into
// the output directory and writes the dossier buildDossier derives from
// them. Node 22, standard library only, no network, no build step.
//
// The grader runs this twice and both runs must write identical bytes, so
// every copy is a plain byte copy and the dossier comes straight from the
// vendored library with fixed caps.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));

// Outside the grader MAKEFUN_OUTPUT_DIR stands in for /output.
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

// /output is a mount point owned by root: this program may only write
// inside it, never remove, rename or chmod the directory itself — as the
// grader's user that throws EACCES and exits 1. Create it when missing
// and clear only the entries this program itself writes.
mkdirSync(outDir, { recursive: true });
for (const child of ['game', 'screenshots', 'dossier.json']) {
  rmSync(join(outDir, child), { recursive: true, force: true });
}

// The repository may be checked out under a restrictive umask, and the
// grader reads the folders this program creates while it runs: force the
// copies to plain 0755 directories and 0644 files the moment they land,
// so no copy is ever unreadable to the grader.
function fixModes(root) {
  for (const entry of readdirSync(root)) {
    const path = join(root, entry);
    const st = statSync(path);
    if (st.isDirectory()) {
      chmodSync(path, 0o755);
      fixModes(path);
    } else {
      chmodSync(path, 0o644);
    }
  }
  chmodSync(root, 0o755);
}

// Plain recursive copies: the bytes that land in /output are exactly the
// bytes that live in the repository, so run one and run two agree.
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
fixModes(join(outDir, 'game'));
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
fixModes(join(outDir, 'screenshots'));

// The dossier is whatever buildDossier writes from those two folders, with
// the bounty's gate caps: 160 KiB of source text, at most 4 screenshots of
// at most 256 KiB each, game/ within 993 entries and 48 MiB.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
chmodSync(join(outDir, 'dossier.json'), 0o644);
console.log(`wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
