# Chess

Browser chess for two players sharing a device or playing in a Playweft room.
Part of [Playweft Games](../../README.md).

## Features

- Legal-move and capture hints, check detection, and animated piece movement.
- Castling, en passant, and promotion to a queen, rook, bishop, or knight.
- Checkmate, stalemate, common insufficient-material draws, repetition and
  move-count draw rules, draw offers, and resignation.
- Head-to-head, side-to-move, and fixed White-at-bottom views.
- Local two-player play; two-player rooms with spectators. No AI opponent.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**, not this directory:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Chess](http://localhost:9139/chess/). One browser controls both sides in
local mode. For online play, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/chess/playweft.json` to the platform.

## Rules and controls

White moves first. Select a piece, then a highlighted destination; promotion
opens a piece picker. Rematches swap colors. The
[in-game rules page](http://localhost:9139/chess/help.html) explains special
moves and draw conditions; its source is [help.html](help.html).

Draw claims apply to repetitions or move-count thresholds already reached.
The game does not implement the tournament procedure for declaring an intended
move. Automatic insufficient-material detection covers the common cases
listed in the help page, rather than every possible dead position.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Input, room state, promotion and draw dialogs. |
| [game.lua](game.lua) | Authoritative rules, legal moves, and game results. |
| [solo.js](solo.js) | Runs the same Lua rules locally through Wasmoon/Wasm. |
| [view.js](view.js) | Board orientation and piece-facing settings. |
| [move-animation.js](move-animation.js) | Piece movement animation. |
| [playweft.json](playweft.json) | Package identity and supported modes. |

## Development

Run the focused tests from the repository root:

```sh
node --test tests/chess-*.test.js
```

See [Contributing](../../CONTRIBUTING.md) for checks before submitting changes.
This game uses the shared Vite build; see
[build and deployment](../../README.md#build-and-deploy) for production hosting.

## License and credits

Project code is [MIT licensed](../../LICENSE). Chess piece SVGs are by Cburnett,
used under CC BY-SA 3.0; see the [asset attribution](assets/README.md) and
[per-file sources](assets/sources.json).
