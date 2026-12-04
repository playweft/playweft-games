# Texas Hold'em

A room-based Hold'em game for 2–6 players, with private hole cards, betting
rounds, showdown evaluation, and side pots. Part of [Playweft Games](../../README.md).

## Features

- Two hole cards per player and five community cards across four betting rounds.
- Check, call, fixed-size raise, all-in, and fold actions.
- Main/side-pot settlement, tied-hand payouts, elimination, and rotating dealers.
- Private player views that hide other hands and unrevealed community cards.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

The [local page](http://localhost:9139/texas-holdem/) can be opened for UI
inspection, but interactive play requires a **2–6 player Playweft room**.
There is no local or AI opponent mode. Follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/texas-holdem/playweft.json` to the platform.

## Rules and scope

Each player starts with 100 in-game chips. Blinds stay at 1/2. The normal Raise
action increases the bet by 2 and is unavailable once the round's raise count
reaches three. All-in is a separate action and can still increase the bet beyond
that limit. Arbitrary raise amounts are not supported.

After preflop betting, the flop, turn, and river reveal 3, 1, and 1 community
cards. At showdown, the best five-card hand wins from the seven available cards.
Different all-in contributions are settled through side pots. Players without
chips are eliminated; the last player with chips wins the match.

See the [in-game rules](http://localhost:9139/texas-holdem/help.html) or
[help.html](help.html) for actions and hand rankings.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Betting controls, table rendering, and room state. |
| [game.lua](game.lua) | Deck, betting, hand evaluation, payouts, and private views. |
| [playweft.json](playweft.json) | Room player limits and Lua server entry. |
| [help.html](help.html) | Distributed rules page. |

## Development

Run the focused tests from the repository root:

```sh
node --test --test-name-pattern="Texas Hold'em" tests/game-rules.test.js
```

Tests cover dealing, multi-player betting rounds, all-in side pots, and hidden
cards. See [Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
