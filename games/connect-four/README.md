# Connect Four

A gravity-based four-in-a-row game with a lightweight browser AI and online
two-player rooms. Part of [Playweft Games](../../README.md).

## Features

- A 7-column, 6-row board with horizontal, vertical, and diagonal win detection.
- Local play against the computer: the human uses Red and the AI uses Yellow.
- Two-player Playweft rooms with spectators.
- Winning-line highlights, full-board draws, and alternating rematch starters.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Connect Four](http://localhost:9139/connect-four/) to play against the AI.
For two human players, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/connect-four/playweft.json` to the platform.

## Rules and controls

Choose a column to drop a disc into its lowest empty cell. Full columns cannot
accept another disc. Red starts the first game; rematches alternate the starter.
The first player to connect four wins. A full board without a winning line is
a draw. See the [in-game rules](http://localhost:9139/connect-four/help.html)
or [help.html](help.html) for details.

## AI

The JavaScript AI checks wins, forced blocks, unsafe replies, and double threats
before a bounded negamax search with alpha-beta pruning and iterative deepening.
It runs in a Web Worker, with no neural-network download or GPU requirement.
This is a shallow heuristic opponent, not a perfect Connect Four solver.
Search limits and cancellation behavior are documented in the
[development notes](../../docs/development.md#connect-four-ai).

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Board UI and local/room mode selection. |
| [rules.js](rules.js), [solo.js](solo.js) | Board geometry, gravity, and local game state. |
| [ai.js](ai.js) | Tactical checks and bounded search. |
| [ai-controller.js](ai-controller.js), [ai-worker.js](ai-worker.js) | AI requests and worker lifecycle. |
| [game.lua](game.lua) | Authoritative room rules. |
| [playweft.json](playweft.json) | Package identity and supported modes. |

## Development

From the repository root:

```sh
node --test tests/connect-four-*.test.js
node --test --test-name-pattern="Connect Four" tests/game-rules.test.js
```

Keep the JavaScript local rules and Lua room rules consistent. See
[Contributing](../../CONTRIBUTING.md) and
[build and deployment](../../README.md#build-and-deploy). Build and deploy the
shared application rather than treating this directory as an npm package.

## License

Project code is [MIT licensed](../../LICENSE).
