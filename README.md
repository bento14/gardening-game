# Sprout Keeper

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/bento14/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/bento14/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game for the make.fun competition "Make the best gardening game".

Tend your garden beds across the days of a season: plant seeds, water crops, and harvest them ripe. Three crops with different schedules and payoffs — fast radishes (+15), steady sunflowers (+25), slow pumpkins (+50). Squash pests before they wither your plants, and mind your 3 hearts: when the garden withers, the game ends and shows your final score.

`main.ts` is the entry program (Node 22, standard library only): it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. The game itself is plain static files under `game/` — open `game/index.html` in a desktop browser and play offline with keyboard and mouse. Serve it locally with `node serve.ts`, then open http://localhost:8080.
