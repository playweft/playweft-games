# Go

Browser Go with local AI, same-device play, online rooms, and saved-game review
on a Three.js board. Part of [Playweft Games](../../README.md).

## Features

- 9×9, 13×13, and 19×19 boards; area or territory scoring, komi, handicap,
  and configurable tied-score results.
- Human-versus-AI and local two-player modes, plus two-player Playweft rooms.
- A perspective board with stone bowls, touch stone pickup, and two-finger
  camera tilt, with a DOM fallback if the scene cannot load.
- Local-game resume, saved records, SGF export, and replay controls.
- Temporary trial variations during review, with a return-to-original action.
- Optional win-rate analysis and recommended moves when an external model is
  configured. Analysis starts only on request.

## Run locally

Follow the [repository setup](../../README.md#quick-start), then run these
commands from the **repository root**:

```sh
npm ci
npm run dev -- --strictPort
```

Open [Go](http://localhost:9139/go/). The launch screen offers AI, local
two-player, and platform room creation where supported. For online play, follow
the [room setup guide](../../README.md#multiplayer-with-playweft) and add
`http://localhost:9139/go/playweft.json` to the platform.

## Rules and scoring

The default is a 19×19 board with Chinese-style area scoring and 7 points of
komi for White. Ties can be draws, White wins, or wins for the player who first
passed; the last option is the default and only applies to an equal final score.
Japanese-style territory-plus-captures scoring defaults to 6.5 komi.

The rules enforce captures, suicide restrictions, and immediate ko recapture
restrictions. Two consecutive passes enter scoring. Scoring counts the position
on the board; it does not automatically adjudicate dead groups, so resolve them
through play before passing. See the
[in-game rules](http://localhost:9139/go/help.html) or [help.html](help.html).

## AI configuration

Ordinary difficulty (`普通`) uses the bundled b6 network. Difficult difficulty
(`困难`) and saved-record win-rate analysis are available only when
`VITE_GO_AI_MODEL_URL` is set in the root `.env.local` or build environment.
See [.env.example](../../.env.example). There is no default external model URL.
The model host must allow CORS GET; restart Vite or rebuild after changing the
setting. The URL is public build configuration, not a secret.

The engine runs in a Web Worker using TensorFlow.js, trying WebGPU, Wasm, then
CPU. Difficult play has a 2-second search budget and a 128-visit limit; neither
is a strict bound on total move latency because a network evaluation must finish.
Difficulty names are not calibrated kyu/dan ranks. Mobile speed and memory use
depend on the device and model. See the
[engine notes](vendor/web-katrain/README.md) for supported models, tested
networks, search settings, and browser limitations.

## Records and storage

Embedded games use the platform storage bridge; standalone games use
localStorage. Records include moves, cumulative effective play time, and saved
analysis. These are browser-local records, not account/cloud synchronization.
Opening a chart does not automatically download a model or start analysis.

During saved-game review, placing a stone creates a disposable variation.
Clocks stay frozen, players can try both colors, and returning to the original
restores the branch point. Trial moves and trial analysis do not overwrite the
original record or become a resumable game.

## Implementation

The entry loads only the launch UI, platform bridge and archive summary. Match
controls, rules, replay UI and their styles live in `runtime.js`. A shared import
starts in a new task after `window.load`, so warming does not extend the iframe's
load event. Early user actions wait for that same import; failed warming can be
retried. Downloading the module does not start timers, create a scene or start
an AI worker. The runtime is initialized once on the first action or room update.
Entering or resuming a match immediately fades to one loading page. Module,
AI and first-frame preparation share it, with progress text below the spinner;
errors return to the previous screen and use the existing toast.

The scene uses Three.js's common renderer with node materials and TSL. WebGPU
and WebGL 2 backends load separately: browsers without WebGPU load only WebGL 2;
WebGPU initialization or device failure loads the fallback when needed.
Rendering is on demand; shadow
maps update when their casters change. Device loss rebuilds the scene, with a
DOM board retained as a final fallback. This renderer is separate from the AI
worker's backend selection.

Physical materials share one small HDR environment and one shadow-casting key
light at a fixed exposure. The environment supplies both reflections and
diffuse fill; a hemisphere light replaces it if loading fails or the backend
lacks the required render targets. The first scene waits for lighting assets.
Stones use opaque, non-metallic slate/shell-inspired finishes, including the
same base finish in the bowls. These are real-time approximations, not measured
material calibration or full global illumination.

Captured stones remain visible for 70 ms, lift along the board normal, and
fade during the second half of a 300 ms animation. Their size and orientation
remain fixed. Two reusable instance batches hold these visual remnants;
the rules free captured points immediately. Undo, record navigation, visibility
changes and reduced motion clear the remnants. Only the brief fade reads
caster opacity from the existing shadow map; idle shadows retain the depth-only
filter and rendering returns to demand-driven updates.

Vite resolves Three.js to source modules so the backends can be split without
duplicating the shared core. The Three.js version is pinned because the backend
module paths and node library are version-specific; verify both backends and the
production chunk graph when upgrading.

| File | Responsibility |
| --- | --- |
| [main.js](main.js), [start-screen.js](start-screen.js) | Launch UI, platform connection and runtime handoff. |
| [runtime-loader.js](runtime-loader.js), [runtime.js](runtime.js) | Post-load warming and match controls. |
| [solo.js](solo.js), [game.lua](game.lua), [rules.js](rules.js) | Local rules, room rules, and shared settings. |
| [board-scene.js](board-scene.js), [scene-view.js](scene-view.js) | Three.js scene and loading/fallback lifecycle. |
| [scene-materials.js](scene-materials.js) | Shared stone materials, bowl contact shading, and sunlight shadow filtering. |
| [scene-lighting.js](scene-lighting.js) | Shared HDR environment, key light, and diffuse fallback. |
| [capture-stones.js](capture-stones.js) | Capture transition detection, temporary instances and lift/fade timing. |
| [renderer.js](renderer.js) | Lazy backend selection, initialization, and fallback. |
| [ai-controller.js](ai-controller.js), [ai-worker.js](ai-worker.js), [ai-runtime.js](ai-runtime.js) | AI lifecycle, model evaluation, and search. |
| [history-store.js](history-store.js), [history.js](history.js), [storage.js](storage.js) | Archive summaries, records, SGF export and persistence. |
| [record-review.js](record-review.js), [record-variation.js](record-variation.js), [record-analysis.js](record-analysis.js) | Replay, temporary variations, and analysis. |
| [playweft.json](playweft.json) | Package identity and room configuration. |

## Development

From the repository root:

```sh
node --test tests/go-*.test.js
```

Keep local JavaScript and room Lua rules consistent. See
[Contributing](../../CONTRIBUTING.md) and
[build and deployment](../../README.md#build-and-deploy). Deploy the complete
shared build, including the AI runtime assets and bundled model.

## License and credits

Project code is [MIT licensed](../../LICENSE). The vendored Web KaTrain engine
has its own [MIT license](vendor/web-katrain/LICENSE). The bundled b6 network
is CC0; external networks retain their model licenses. See
[AI notices](../../public/go/ai-NOTICES.txt). The lighting environment is CC0;
see [scene asset credits](assets/README.md). Launch lettering uses Ma Shan
Zheng under SIL OFL 1.1; see [font attribution](assets/fonts/README.md).
