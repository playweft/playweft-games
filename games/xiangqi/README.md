# Xiangqi

Chinese chess for two players sharing a device or playing in a Playweft room.
Part of [Playweft Games](../../README.md).

## Features

- A 9×10 board with legal-destination and capture hints.
- Palace and river restrictions, horse-leg and elephant-eye blocking,
  cannon screens, and the facing-generals rule.
- Check, checkmate, stalemate losses, and a no-capture draw limit.
- Local two-player play and two-player online rooms with spectators.
- Rematches swap Red and Black. No AI opponent is included.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Xiangqi](http://localhost:9139/xiangqi/) to control both sides on one
device. For online play, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/xiangqi/playweft.json` to the platform.

## Rules and controls

Red starts. Select a piece, then one of its highlighted destinations. A move
cannot leave the moving side's general in check. Checkmate, having no legal
move, or losing the general ends the game in the opponent's favor.

After 120 consecutive individual moves without a capture, the game is drawn.
This implementation does not add tournament-specific repetition or perpetual
chase adjudication. See the [in-game rules](http://localhost:9139/xiangqi/help.html)
or [help.html](help.html) for piece movement and supported results.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Piece selection, hints, and local/room state handling. |
| [solo.js](solo.js) | JavaScript local rules and game state. |
| [game.lua](game.lua) | Authoritative room rules and legal-move generation. |
| [playweft.json](playweft.json) | Package identity and supported modes. |
| [help.html](help.html) | Distributed rules page. |

## Development

Run the focused tests from the repository root:

```sh
node --test tests/xiangqi-*.test.js
```

Keep the JavaScript and Lua implementations consistent when changing piece
movement, check, or end conditions. See [Contributing](../../CONTRIBUTING.md)
and the shared [build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
