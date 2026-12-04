# Werewolf Dealer

A secret-role dealer and voting aid for 6–15 people, with pass-the-phone local
dealing and online rooms. Part of [Playweft Games](../../README.md).

## Features

- Player-count presets, editable role lists, and rule configuration.
- Local secret-role dealing on one shared device.
- Online private role views, changeable votes, vote resolution, and reveal logs.
- Support for a spectating host to configure and deal an online game.

This is a moderator aid, not a complete automated Werewolf game. Night actions,
speaking order, role abilities, and faction victory adjudication still need a
human moderator.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Werewolf Dealer](http://localhost:9139/werewolf-dealer/) to deal roles
locally. For an online game, follow the
[room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/werewolf-dealer/playweft.json` to the platform. Online
rooms seat 6–15 players; a spectating host does not occupy a player seat.

## Local dealing

Choose a player count and role configuration, then deal. Pass the device around;
each player opens only their numbered card, checks the role, and covers it
before handing the device to the next person. Viewed cards are locked for that
deal. Redeal to start over.

Dealt local identities stay in memory: they are neither uploaded to a room nor
written to persistent storage. Refreshing discards the deal. Configuration
preferences are separate from these secret identities.

## Online voting

The host starts the deal; each seated player receives only their own role.
Living players vote and may change their choice before resolution. When all
votes are in, the highest-voted player is revealed and removed. Ties advance
the vote round without eliminating anyone. White God (`白神`) is revealed and
removed when voted out, with the result retained in the log.

See the [in-game guide](http://localhost:9139/werewolf-dealer/help.html) or
[help.html](help.html) for the supported workflow.

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Local/room routing, role visibility, and voting UI. |
| [dealer.js](dealer.js) | Local dealing and shared configuration UI. |
| [role-config.js](role-config.js) | Role library, presets, and configuration validation. |
| [game.lua](game.lua) | Room dealing, votes, elimination, and private views. |
| [playweft.json](playweft.json) | Package identity and supported modes. |

## Development

From the repository root:

```sh
node --test tests/werewolf-dealer-config.test.js
node --test --test-name-pattern="[Ww]erewolf" tests/game-rules.test.js tests/spectating-host.test.js
```

Preserve private roles, vote visibility, and consistency between local and room
configurations. See [Contributing](../../CONTRIBUTING.md) and the shared
[build and deployment guide](../../README.md#build-and-deploy).

## License

Project code is [MIT licensed](../../LICENSE).
