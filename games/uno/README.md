# UNO

A room-based color-matching card game for 2–4 players, with action cards and
private hands. Part of [Playweft Games](../../README.md).

## Features

- Seven-card starting hands, matching by color or number/symbol, and wild colors.
- Skip, Reverse, Draw Two, and Wild Draw Four actions.
- Turn direction changes, draw penalties, and rotating rematch starters.
- Authoritative Lua rules and player views that hide other players' cards.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

The [local page](http://localhost:9139/uno/) can be opened for UI inspection,
but interactive play requires a **2–4 player Playweft room**. There is no local
or AI mode. Follow the [room setup guide](../../README.md#multiplayer-with-playweft)
and add `http://localhost:9139/uno/playweft.json` to the platform.

## Rules and controls

Play a card matching the current color, number, or symbol, or use a wild and
choose a color. Drawing one card immediately ends the turn in this implementation.
The first player to empty their hand wins.

Draw Two and Wild Draw Four make the next player draw and lose their turn.
Wild Draw Four is legal only when the player has no other card of the current
color. Reverse changes direction with three or four players and acts as Skip
with two players. See the [in-game rules](http://localhost:9139/uno/help.html)
or [help.html](help.html) for this implementation's rules.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Hand selection, color picker, table, and room flow. |
| [game.lua](game.lua) | Deck, turn order, card effects, results, and private views. |
| [playweft.json](playweft.json) | Room player limits and Lua server entry. |
| [help.html](help.html) | Distributed rules page. |

## Development

Run the focused tests from the repository root:

```sh
node --test --test-name-pattern="UNO" tests/game-rules.test.js
```

Tests cover dealing, skips, direction, draw penalties, wild legality, rematches,
and hidden hands. See [Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
