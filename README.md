# makefun-flight-game-20261219

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/pamahorl99/makefun-flight-game-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/pamahorl99/makefun-flight-game-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Ember Coast Relay** — a golden-hour chase-view flight game. Pilot the Kestrel, a cream-and-ember taildragger, down a sunset coast of hills, a winding river, patchwork fields and a lit harbour runway. Thread eight glowing ember rings in order (centre hits score more), manage throttle, fuel and airframe, respect the stall — then bring her home with a gentle landing on Ember Field 36 to bank the bonus.

- **Fly:** `W/S` throttle · `↑/↓` climb/descend · `A/D` or `←/→` bank (banking is turning) · mouse steers · `P` pause · `M` mute · `Space` start/restart
- **Instruments:** airspeed and altimeter tapes, heading ribbon, vertical speed, throttle/fuel/airframe bars, objective card with bearing arrow, coast minimap, stall / low-fuel / pull-up warning lamps
- **World:** deterministic analytic terrain (coast, river valley, inland ridge, snow crown), pine forest, lit cottages, clouds, birds, pulsing runway edge lights
- **Sound:** fully synthesised WebAudio — engine pitch follows throttle, wind rises with speed, ring chimes, stall buzzer (starts on first interaction)
- Plain static files under `game/`, no build step, no network requests, no libraries. Source is split into clearly-named modules in `game/src/` (`world`, `physics`, `render`, `aircraft`, `hud`, `missions`, `input`, `audio`, `screens`, `shots`, `main`).

## Run it

```sh
node serve.ts  # then open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=04y4052n&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
