// Hands in "Not On The Menu" for turkey-run-game-01 (Node 22, standard library only). The game is
// this directory's game/ folder: plain static files a desktop browser loads offline (game/index.html
// and its ES modules under game/src/, every picture drawn in code, every sound made with WebAudio,
// no library and no network request). Gus the turkey runs from Farmer Brumley through the farmyard,
// the barn and the farmhouse kitchen, past the oven and the carving knives, and out the back door.
//
// This program copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored make.fun library. Before it
// writes anything it checks that the hand-in has what it needs (game/index.html and its entry
// module, 3 or 4 screenshots), so a broken checkout fails here instead of at the gate.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// The screenshots are Chrome's own captures of the game's ?shot= scenes listed in shots.json
// (`node tools/capture.mjs` takes them). Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function checkHandIn(): void {
  const missing = ['game/index.html', 'game/src/main.js'].filter((path) => !existsSync(join(here, path)));
  if (missing.length) throw new Error(`the game is incomplete: missing ${missing.join(', ')}`);
  const shots = existsSync(join(here, 'screenshots'))
    ? readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.') && /\.(png|jpe?g)$/i.test(name))
    : [];
  if (shots.length < 3 || shots.length > CAPS.screenshots.max) throw new Error(`screenshots/ holds ${shots.length} images; it needs 3 or 4`);
}

checkHandIn();
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
