# Not On The Menu (make.fun turkey-run-game-01 entry)

Use Node 22: `source ~/.nvm/nvm.sh && nvm use 22`.

- Play locally: `node serve.ts` then open http://localhost:8080 (`?seed=N` fixes the course for every run; test-only `?probe&rotate&seed=N` steps each new run to N+1, N+2, ...).
- Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (run twice into two dirs and `diff -r`: both runs must match).
- Screenshots: with the server running, `node tools/capture.mjs --base http://localhost:8080/ --shots shots.json --out screenshots` (Chrome's own JPEG captures of the `?shot=` scenes; each must stay under 256 KiB, 3 or 4 files).
- Balance: `node tools/balance.mjs 100` (headless autopilot runs; the two "player" profiles model human reaction time and timing jitter, and should keep escaping most runs).
- Jump feel: a plain tap of Space must clear every floor hazard with room to spare (about 145 ms or more at cruise); re-check after changing jump physics or hazard heights.
- Browser playtest: `node tools/playtest.mjs` (about 4 minutes; plays the normal game at `?probe` with real key/mouse events: menus, sound, pause, every hazard, hiding/sneaking, the dive, knives, both endings, restart; reports page errors and any request outside the game; exits 1 on a failed check).
- Tuning changes shift the simulation, so re-check that each `?shot=` seed in shots.json still reaches its scene.

Rules: keep `vendor/makefun-game.ts` byte-identical to the kit; game/ is static files only, no build step, no network, no external assets.
