# Pig Dice

A two-player push-your-luck dice game: keep rolling for more points, or bank
the turn before a one wipes it out. Part of [Playweft Games](../../README.md).

## Features

- Roll-or-bank turns with separate temporary and banked scores.
- First-to-50 scoring and alternating starters on rematches.
- Server-side dice rolls and authoritative two-player room state.
- Public score views without exposing the seed used for future rolls.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

The [local page](http://localhost:9139/pig-dice/) can be opened for UI inspection,
but interactive play requires a **two-player Playweft room**. There is no local
two-player or AI mode. Follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/pig-dice/playweft.json` to the platform.

## Rules and controls

On your turn, roll to add a value of 2–6 to the turn total, or bank to move that
total into your score and pass the turn. Rolling a one discards the unbanked
turn total and immediately passes the turn. The first player to bank at least
50 points wins.

See the [in-game rules](http://localhost:9139/pig-dice/help.html) or
[help.html](help.html). Room state and dice results come from the platform;
the browser submits actions rather than deciding the result of a roll.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Roll/bank controls, scores, and room-state rendering. |
| [game.lua](game.lua) | Dice generation, turns, scoring, and player views. |
| [playweft.json](playweft.json) | Two-player room package declaration. |
| [help.html](help.html) | Distributed rules page. |

## Development

Run the focused room-rule tests from the repository root:

```sh
node --test --test-name-pattern="Pig Dice" tests/game-rules.test.js
```

Tests cover deterministic rolls, losing a turn total, banking a winning score,
turn validation, rematches, and keeping the random seed private. See
[Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
