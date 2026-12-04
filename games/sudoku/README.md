# Sudoku

A single-player 9×9 puzzle game with generated puzzles, pencil marks, hints,
and saved progress. Part of [Playweft Games](../../README.md).

## Features

- Medium, Hard, and Very Hard puzzle choices with unique-solution generation.
- Cell-first or digit-first entry, conflict highlighting, and candidate notes.
- Undo, clearing, hints, automatic notes, puzzle reset, and pause controls.
- Keyboard navigation and number entry.
- Browser-local progress, both standalone and through the Playweft storage bridge.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Sudoku](http://localhost:9139/sudoku/) and choose a difficulty. Sudoku
does not use multiplayer rooms or a Lua game server. The platform can launch
it using `http://localhost:9139/sudoku/playweft.json`; see the
[integration overview](../../docs/development.md#game-packages-and-room-play).

## Rules and controls

Fill each row, column, and 3×3 box with the digits 1–9 exactly once. Given cells
cannot be changed. Select a cell before entering a digit, or select a digit
first to fill multiple cells. Conflicting entries are highlighted.

Use arrow keys to move, 1–9 to enter a digit, Backspace/Delete/0 to clear, and
N to toggle notes. The pause menu includes note tools, reset, and new-puzzle
actions. See the [in-game rules](http://localhost:9139/sudoku/help.html) or
[help.html](help.html).

## Generation and storage

Puzzle generation uses JavaScript and `sudoku-core` strategy analysis, normally
in a Web Worker, with a local fallback. Difficulty labels describe this
generator's profiles rather than a universal rating scale.

Standalone progress is stored in IndexedDB. Embedded progress uses the
platform's storage bridge, with migration of the listed legacy localStorage
keys. Saves belong to the current browser, not a cloud account. Read and write
failures are surfaced with retry controls; see the
[storage architecture](../../docs/development.md#persistent-game-progress).

## Implementation

| File | Responsibility |
| --- | --- |
| [main.js](main.js) | Input, notes, timer, menus, and progress saving. |
| [sudoku.js](sudoku.js) | Generation, validation, candidates, and difficulty analysis. |
| [generator-worker.js](generator-worker.js) | Background puzzle generation. |
| [storage.js](storage.js) | Save format and progress validation. |
| [playweft.json](playweft.json) | Single-player package metadata. |

## Development

From the repository root:

```sh
node --test --test-name-pattern="Sudoku" tests/game-rules.test.js
node --test tests/sudoku-storage-ui.test.js
```

See [Contributing](../../CONTRIBUTING.md) and
[build and deployment](../../README.md#build-and-deploy). This directory is
part of the shared Vite application, not a separate npm package.

## License

Project code is [MIT licensed](../../LICENSE). Dependencies retain their own
distributed licenses.
