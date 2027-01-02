---
name: toymix-create
description: Create or edit an original offline Toymix toy, also called a game or mini-game, with exact versioned JavaScript APIs, local type declarations, a playable HTML preview and an editable project. Use for coding-agent authoring, touch controls, animation, audio, physics, terrain, combat or compact 3D toys without a game editor.
---

# Create a Toymix toy

Use Node.js 22.16+ or 24. The kit root contains `mini-games/build.mjs`. Set `kit` to its absolute path. Write projects outside the kit. No network connection, account, game engine, package install or server is needed for the core tools.

This page covers the offline tools for a request that asks for local files only. For every other request to make, try or change a toy or a game, follow `$kit/AGENT_GUIDE.md` instead: check the person's login first with `node "$kit/toymix.mjs" whoami --no-open`, then make the toy, publish it and return its official link. `$kit/CREATING.md` is the shared guide for every Toymix toy.

```sh
author="$kit/scripts/mini-games/sdk-next/author.mjs"
cli="$kit/scripts/mini-games/sdk-next/cli.mjs"
node "$author" guide workflow
node "$author" samples
node "$author" version --uses DualJoystick2D --uses HitFeedback2D
node "$author" api DualJoystick2D HitFeedback2D --sdk 1.4 --inherited
node "$cli" init blank lantern-run --sdk 1.4
node "$author" version lantern-run --uses HitFeedback2D
node "$cli" inspect lantern-run
node "$cli" preview lantern-run lantern-run.html
node "$cli" export lantern-run lantern-run.toymix.json
```

Read `guide requests` for concrete English and Chinese requests and command sequences. Read `guide versions` before selecting capabilities. `find Class.member` searches only the selected version; `api Symbol --inherited` retrieves exact supported signatures. Query type-only names such as `ToymixRound`, `ToymixArt` and `PackResourceHost` too. A familiar Godot name does not imply its full engine implementation.

Write `guide.json` for every toy: 2 to 10 illustrated how-to-play pages in six languages, with pictures of this toy's own board. The player supplies the menu and the question mark at the top left and opens the pages from there; never draw them yourself. `$kit/CREATING.md` has the section "The pages behind the question mark", and `$kit/mini-games/guide.md` has every drawing item. `inspect` counts the pages and names layout problems.

Identify the player's action, feedback, scoring rule and round end. Start with `init blank`, or run `samples` and clone a complete project for your exact SDK with the CLI. `guide samples` covers Twin Tides (1.3), animation/audio/light/action/campaign toys (1.4), joints/terrain/navigation toys (1.5), and model/3D physics toys (2.0). Smaller kits include all selected earlier-profile samples. Change original art and rules for a new toy. Preserve unrelated behavior when editing an existing toy. Every player-facing string needs English, Simplified Chinese, Traditional Chinese, Japanese, Korean and Spanish. Local metadata uses `en`, `zh-Hans`, `zh-Hant`, `ja`, `ko`, `es`.

The first statement in `play.js`, after optional strict mode, is one static named import: `const { Node2D, scene } = require('../../sdk/1.4/godot');`. Keep `toymix.json` SDK and runtime identical to this version. Implement `exports.create = scene(MyNode)`. Create children in `_ready`, receive input in `_unhandled_input`, simulate in `_physics_process(delta)` and draw in `_draw`. Arcade coordinates are 360 × 480, y down. Use seconds and pixels per second. `this.game.gain(1, x, y)` awards a point; `this.game.finish(true)` ends a win. Never score canceled touches.

Use the SDK path once in the entire project. The linker checks comments too. In JSDoc, infer a type from an imported binding. For example, a 2.0 project that imports `GLTFDocument` can type its model as `/** @type {ReturnType<typeof GLTFDocument.parse> | null} */`. For a 1.4 material preset, use `CanvasMaterial2D['preset']` with the existing `CanvasMaterial2D` binding.

Use one update owner for every component. Do not manually step a tree-driven component. Keep hit stop away from round, score and beat clocks. Dispose round-scoped resources on exit. Respect reduced motion and silent/unsupported audio. Use pointer identifiers for simultaneous controls; test cancellation and pause/resume. GPU availability must come from the renderer, not the selected SDK version.

`version <project>` validates metadata and named imports and reports their minimum version. It cannot infer the class of arbitrary JavaScript variables. Add every upgraded member as `--uses Class.member`, especially when the class existed in 1.2. `select <project> <new.toymix.json> --uses ...` writes a new project at the lowest supported new profile (at least 1.3). It changes only SDK metadata and the static import. Review the result before continuing. Never downlevel a project based only on its import names when newer methods are used.

Put binary resources under `assets/` and load them through `ResourceLoader`. Keep scripts and JSON separate from binary assets. Import `.glb` through the project loader, which maps it to `.bin`; reject a matching existing `.bin`. There are no remote URLs or network imports. Read `guide limits` before adding large art, music or models.

When a local TypeScript compiler is present, run `node "$author" check lantern-run --uses Class.member`. It checks the composed declarations and the project without executing the toy. It is optional; missing TypeScript is reported and never triggers an install. `types new.d.ts --sdk 1.4` emits the exact declarations for editor use. An unknown method is unsupported; do not invent a shim that claims engine parity.

For a local-only request, deliver a playable HTML file, editable `.toymix.json` and a short control hint. The HTML file is for a computer, not for a phone. State the chosen SDK/runtime, the behavior checked and remaining device limitations. Compilation and a browser preview do not establish physical multi-touch, microphone, background or GPU behavior. No author command publishes a toy or grants server, seat, account or wallet access.
