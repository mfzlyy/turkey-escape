# Not On The Menu (make.fun turkey-run-game-01 entry)

Use Node 22: `source ~/.nvm/nvm.sh && nvm use 22`.

- Play locally: `node serve.ts` then open http://localhost:8080 (`?seed=N` fixes the course for every run; test-only `?probe&rotate&seed=N` steps each new run to N+1, N+2, ...).
- Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (run twice into two dirs and `diff -r`: both runs must match).
- Screenshots: with the server running, `node tools/capture.mjs --base http://localhost:8080/ --shots shots.json --out screenshots` (Chrome's own JPEG captures of the `?shot=` scenes; each must stay under 256 KiB, 3 or 4 files).
- Balance: `node tools/balance.mjs 100` (headless autopilot runs; the two "player" profiles model human reaction time and timing jitter, and should keep escaping most runs).
- Jump feel: a plain tap of Space must clear every floor hazard with room to spare (about 145 ms or more at cruise); re-check after changing jump physics or hazard heights.
- Browser playtest: `node tools/playtest.mjs` (about 4 minutes; plays the normal game at `?probe` with real key/mouse events: menus, sound, pause, every hazard, hiding/sneaking, the dive, knives, both endings, restart; reports page errors and any request outside the game; exits 1 on a failed check).
- Tuning changes shift the simulation, so re-check that each `?shot=` seed in shots.json still reaches its scene.
- Pumpkin disguise: `patch` entities (hazards.js) are hide spots that work in plain sight; the farmer always comes to search, and leaving while he faces Gus unmasks him (windup). The farmyard opening places one within the first ~5 s. The default autopilot never disguises (balance stays comparable); `disguise: true` makes it play pumpkin, used by the `?shot=pumpkin` scene.
- The farmer's lantern light (farmerArt.js `drawLanternLight`) shows his gaze and sight reach only; it must never hint at a hitbox.
- Art direction: midnight harvest caper. `render/woodcut.js` holds the print signature (carved frame, misregistered lettering) used by the title and end cards. Squash/stretch for the disguise, hide exit and duck lives in the renderer only (`trackMoves`), never in the simulation.
- `?probe` also exposes `sounds()`: the last sounds asked for and whether each was audible (muted or not), so the playtest can check the escape door cue.

Rules: keep `vendor/makefun-game.ts` byte-identical to the kit; game/ is static files only, no build step, no network, no external assets.
