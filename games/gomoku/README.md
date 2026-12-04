# Gomoku

A 15×15 five-in-a-row game with local AI, same-device play, and online rooms.
Part of [Playweft Games](../../README.md).

## Features

- Human-versus-AI or two players sharing one device.
- Two-player Playweft rooms with spectators.
- Configurable Black assignment and optional Black forbidden moves.
- Winning-line detection, last-move markers, and color-swapping rematches.
- A lightweight JavaScript AI without a model download or GPU requirement.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Gomoku](http://localhost:9139/gomoku/) and choose AI or local two-player
play in the match settings. For online play, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/gomoku/playweft.json` to the platform.

## Rules and controls

Black starts. Place one stone on an empty intersection each turn; a horizontal,
vertical, or diagonal line of five wins. A full board without a winner is a draw.
The board is fixed at 15×15.

Without forbidden moves, longer lines also win. With the Black-forbidden option,
Black cannot create an overline, double four, or forbidden double three; White
is unrestricted. Rematches swap colors. See the
[in-game rules](http://localhost:9139/gomoku/help.html) or [help.html](help.html).

## AI and implementation

The AI checks immediate wins and mandatory blocks before a bounded two-ply
candidate search. A Web Worker keeps search off the UI thread, and simulated
Black moves use the local forbidden-move checks. It does not ponder between
turns. See the [AI development notes](../../docs/development.md#gomoku-ai) for
budgets, fallback behavior, and cancellation.

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Board input, settings, and local/room flow. |
| [solo.js](solo.js) | Local rules and forbidden-move detection. |
| [ai.js](ai.js) | Tactical checks, candidate scoring, and search. |
| [ai-controller.js](ai-controller.js), [ai-worker.js](ai-worker.js) | Background AI requests and cancellation. |
| [game.lua](game.lua) | Authoritative room rules. |
| [playweft.json](playweft.json) | Package identity and supported modes. |

## Development

From the repository root:

```sh
node --test tests/gomoku-*.test.js
```

Rule changes should cover both the local JavaScript and room Lua implementations,
especially forbidden-move edge cases. See [Contributing](../../CONTRIBUTING.md)
and the shared [build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
