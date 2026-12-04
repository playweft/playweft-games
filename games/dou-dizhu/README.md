# Dou Dizhu

A three-player landlord-versus-farmers card game, playable locally against two
AI opponents or with friends in a room. Part of [Playweft Games](../../README.md).

## Features

- Bidding, landlord selection, three bottom cards, and team-based results.
- Singles, pairs, triples, straights, consecutive pairs, airplanes, attached
  cards, four-with-two combinations, bombs, and the rocket.
- Legal-play hints, hand sorting, passing, and bomb/rocket multipliers.
- Local play with two computer players; three-player Playweft rooms.
- Private room hands and unrevealed bottom cards stay out of other players'
  views.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Dou Dizhu](http://localhost:9139/dou-dizhu/) for a local game. For a
three-person online game, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/dou-dizhu/playweft.json` to the platform. The manifest
requests a landscape layout.

## Rules and controls

Each player receives 17 cards. The highest bidder becomes landlord and takes
the three bottom cards; if everyone passes, the deck is redealt. The landlord
leads. Select cards to play a matching, higher combination, a bomb, or the
rocket, or pass when following another player. After two passes, the last
player to play leads again. Empty a hand to win for the landlord or farmer team.

See the [in-game rules](http://localhost:9139/dou-dizhu/help.html) or
[help.html](help.html) for supported combinations and scoring.

## Local AI and implementation

Local opponents choose bids and legal combinations in JavaScript. Farmer AI
players prefer passing when their teammate leads. They are heuristic opponents;
local games do not send their actions to a room server or download an AI model.

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Card selection, table rendering, hints, and mode handling. |
| [solo.js](solo.js) | Local state, combination classification, and AI decisions. |
| [game.lua](game.lua) | Authoritative room rules and private player views. |
| [playweft.json](playweft.json) | Three-player room and local-mode declaration. |

## Development

From the repository root:

```sh
node --test tests/dou-dizhu-solo.test.js
node --test --test-name-pattern="Dou Dizhu" tests/game-rules.test.js
```

Check card classification and private views when changing rules. See
[Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE). Dependency assets, including
the Roboto Slab font package, retain their distributed licenses.
