# Lumen Drift — an arcade game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Depp121/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Depp121/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A complete arcade game that runs in a desktop browser from static files,
with no network requests. Made for the make.fun bounty "Make the best arcade game".

## Play

Open `game/index.html` in a desktop browser, or serve the folder first:

```
node serve.ts
```

then open http://localhost:8080.

## How to play

You pilot a light-skiff through a neon storm, harvesting falling starlight orbs.
Red storm shards hunt your ship — they steer toward you, so keep moving.

- **Catch orbs**: fly into the glowing orbs. Each one raises your combo; the
  multiplier grows to x5. A missed orb (one that slips past the bottom) breaks
  the combo. Gold orbs are worth 5x and count double toward the combo.
- **Clear waves**: collect the wave's orb quota (shown under the score) to clear
  the wave for a bonus. Every wave is faster, with more shards and more orbs.
- **Dash**: press `Space` / `Shift` or click to burst forward, invulnerable for a
  moment — the way out when a shard closes in. 2 second cooldown.
- **Lives**: 3 skiffs. A shard hit costs one and breaks your combo. Game over
  shows your final score, the wave you reached and your best run.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Fly |
| Mouse | Steer the skiff toward the pointer |
| Space / Shift / click | Dash (briefly invulnerable) |
| P / Esc | Pause |
| M | Mute |
| Enter / Space | Start / restart |

## Screenshots

`shots.json` lists the four staged scenes (`?shot=start|play|wave|end&seed=1`),
each played forward from a fresh world by the same rules as the game, so every
screenshot is a real render of the game's own code.

## Development

- `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json`:
  `MAKEFUN_OUTPUT_DIR=out node main.ts`
- `game/src/` holds the game: `config.js` (tuning), `random.js` (seeded RNG),
  `input.js`, `sound.js` (WebAudio, no files), `world.js` (rules), `render.js`
  (drawing), `shots.js` (screenshot scenes), `main.js` (loop and screens).
- `vendor/makefun-game.ts` is make.fun's dossier library, copied from the kit.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=g9wafz6d&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
