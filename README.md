[![make.fun](https://make.fun/badge.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![survival](https://make.fun/badge-survival.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![program-v1](https://make.fun/badge-program-v1.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

# Emberfall Vale — a survival game

**Bounty:** [Make the best survival game — $100](https://make.fun/bounty/best-survival-game-20261130-2200)

Ash the wanderer is stranded in Emberfall Vale. Gather wood, stone, berries
and fiber by day; build a campfire, palisade walls and a workbench before
dark; and hold off the Duskfangs — the vale's night wolves — until dawn.
Survive 3 days to walk out of the vale.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step.

| Input | Action |
|---|---|
| WASD / arrow keys | Move Ash |
| Mouse click | Chop, mine, pick — or swing the hatchet at a wolf |
| Q | Eat an emberberry (+hunger, +a little health) |
| 1 | Campfire (5 wood + 3 stone) — light that holds wolves back |
| 2 | Palisade wall (4 wood) — blocks wolves |
| 3 | Workbench (6 wood + 2 stone) — unlocks torches |
| 4 | Torch (2 wood + 1 fiber) — carried light, needs a workbench |
| P | Pause · R | Restart after the end |

## The loop

- **Day:** pines give wood, grey rocks give stone, emberberry bushes give
  berries (they regrow in daylight), vale grass gives fiber. Hunger drains
  all the time; an empty stomach eats health.
- **Dusk:** the light thins, the dial turns, and the wolves come. A lit
  campfire makes Duskfangs circle instead of charge; walls stop them cold.
- **Night:** wolves hunt in packs that grow each night. The hatchet answers.
- **Dawn:** berries regrow, the count of days rises. Survive Day 3.

## Files

- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/style.css` — the page and its frame.
- `game/src/main.js` — boot, game loop, screens, click/build routing.
- `game/src/world.js` — terrain, nodes, day/night clock.
- `game/src/player.js` — movement, health, hunger, gathering, eating.
- `game/src/enemies.js` — Duskfang wolves: spawning, circling, lunging.
- `game/src/structures.js` — campfire / wall / workbench / torch recipes.
- `game/src/render.js` — camera, world, creatures, HUD.
- `game/src/input.js` — keyboard + mouse.
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files).
- `game/src/scenes.js` — deterministic `?scene=` presets for screenshots.
- `game/src/util.js` — seeded random + math helpers.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

Everything is original: the vale, Ash, the Duskfangs, the art and the sounds
are drawn and written for this game. No assets are copied from any
commercial game.

## Screenshots

`?scene=day` — morning gathering · `?scene=cover` — dusk at the campfire
with wolves closing in · `?scene=night` — night in the firelight ·
`?scene=craft` — workbench and torch crafting.

## License

MIT — see [LICENSE](LICENSE).
