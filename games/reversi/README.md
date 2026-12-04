# Reversi

An 8×8 disc-flipping game with local AI, same-device play, and online rooms.
Part of [Playweft Games](../../README.md).

## Features

- Legal-move hints, automatic forced passes, and final disc-count scoring.
- Human-versus-AI or two players sharing a device, with Black/White selection.
- Two-player Playweft rooms with spectators and color-swapping rematches.
- Perspective Canvas rendering with two-sided disc flip animations.
- Keyboard board navigation using arrow keys, Enter, or Space.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Reversi](http://localhost:9139/reversi/) and choose AI or local two-player
play in settings. For online play, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/reversi/playweft.json` to the platform.

## Rules and controls

The center starts with two discs of each color; Black moves first. A legal move
must bracket at least one uninterrupted line of opposing discs, which are then
flipped. A player with no legal move passes automatically. The game ends when
neither player can move, even if empty cells remain; the higher disc count wins.

Click a hinted cell, or navigate the board with the keyboard. The last move has
a contrasting dot. See the [in-game rules](http://localhost:9139/reversi/help.html)
or [help.html](help.html) for details.

## AI and rendering

The AI uses fixed two-placement alpha-beta search with phase-dependent scoring
for mobility, corners, frontier discs, position, and material. Near-equal moves
are sampled with weighted randomness. It is a small JavaScript search with no
model download, Wasm, or GPU dependency.

The board renderer uses Canvas 2D, cached disc sprites, and separate static and
animation layers. DOM cells retain the input and accessibility behavior.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Settings, input, accessibility, and mode handling. |
| [rules.js](rules.js) | Local legal moves, flips, passes, and results. |
| [ai.js](ai.js), [ai-controller.js](ai-controller.js) | Search, move selection, and delayed replies. |
| [board-canvas.js](board-canvas.js), [board-geometry.js](board-geometry.js) | Rendering, projection, and flip geometry. |
| [game.lua](game.lua) | Authoritative room rules. |
| [playweft.json](playweft.json) | Package identity and supported modes. |

## Development

From the repository root:

```sh
node --test tests/reversi-*.test.js
```

Keep JavaScript and Lua rules consistent, including automatic passes. See
[Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
