# Client hosts and local resources

The Impo iOS, Android and shared Web/Desktop hosts can explicitly select SDK 1.3/runtime 4, 1.4/runtime 5, 1.5/runtime 6 and 2.0/runtime 7. Android also understands 1.1/runtime 2 and 1.2/runtime 3. Calls that omit the runtime default to runtime 1. Select a maximum explicitly to accept newer packs; each game retains its declared SDK and runtime.

The Toymix apps select revision 7 on the feed, saved games, drafts, tables and example players. Versioned API responses use `minRuntime` for the minimum installed player and `packRuntime` for the exact SDK. Existing local example catalogs retain only the latter in their original `minRuntime` field. The 2.0 reader normalizes those entries on load. For instance a 1.3 example uses SDK 1.3 inside the 2.0 player. Never change its SDK string to make a player accept it.

## Integration

- Swift: set `GameSource.runtime` to the selected maximum. Construct `GameWebEngine(game:runtime:options:storage:version:...)` with the `PlayableGame` returned by `GameStore`. The existing raw `files:` initializer preserves its earlier behavior and never grants binary reads. Impo's app stage uses the verified constructor. The game keeps its own runtime even when the source supports a newer maximum. The same isolated WebKit host runs every pack.
- Kotlin: use `MiniGameRuntime` and `MiniGameSource.runtime`, or pass the selected runtime to `MiniGameVerifier.index`, `ticket` and `messagePack`. `ImpoClient.miniGameSource(runtime = ...)` selects local verification only. It does not send a new negotiation header. `MiniGameStore` separates listing caches by runtime and checks a ticket's version, runtime, hash and length against the selected listing before downloading. The app launch derives the SDK and resource table from the verified result.
- Web/Desktop: `readGamePackage(payload, expected, locale, runtime)` and `gamePreview(payload, id, locale, runtime)` take an optional maximum runtime. Existing calls remain version 1. `miniGameDocument` supplies the exact game's SDK in `wx.getExtConfigSync()`. Pass the verified package runtime into `GameFrame` so the host also rejects agent and room services for SDK games. The same opaque iframe and permissions restrictions apply in the browser and Electron; there is no Desktop filesystem bridge for assets.

All SDK runtimes reject the legacy `plugin:agentSession` and network room service on each host; the standard finish action still accepts zero.

The shared runtime source is `minigames/runtime.js` in `impoai/game-runtime`. Impo's copy is `android/app/src/main/assets/minigames/runtime.js`; never edit it here. `ios/App/project.yml` copies that directory into the app. Web imports that exact file with `?raw`. The MiniGameCatalog Swift package discovers its source files automatically.

## Assets

New packs must declare sorted `game.json.assets` entries `{path,bytes,type}` and sorted unique `sdkModules` that exactly match `toyNext/<name>.js`. PNG, JPEG, WebP, WAV and MP3 framing and image dimensions are checked before decode. GLB headers and JSON chunk framing are checked when `.bin` starts with `glTF`; other `.bin` data stays opaque. This is structural validation, not a complete image, audio or model decoder. PCG requires its bundled notice. Older runtime budgets stay 8 MiB, including when selected from a newer host. New-runtime wire budgets are 8 MiB for all linked JS/JSON combined, 1 MiB per JS/JSON file, 48 MiB binary / 16 MiB per asset / 96 assets, 256 total file-table entries, and 64 MiB per complete pack. The authoring tools enforce 4 MiB / 96 author files before linking; hosts do not apply those author limits to SDK modules, licenses, tables or generated host code.

```js
const { ResourceLoader } = require('../../sdk/1.3/godot');
const resources = new ResourceLoader(wx);
const modelBytes = await resources.load_bytes('assets/model.bin');
const image = await resources.load_image('assets/portrait.png');
const settings = await resources.load_json('data/settings.json');
```

`wx.readPackAsset(path)` exists only for a verified runtime 4–7 presentation. It returns a fresh `ArrayBuffer` for an exact declared path. Aliases, query strings, traversal and URLs fail. At most two reads are active at once. Reads have a 15-second deadline and stop when the page closes. Native reads use only the current random presentation origin's `/pack/` route, with no cookies or redirects. Only that origin is added to the existing connect policy. Web reads decode the verified embedded data URL without a network request. New-pack images also resolve only declared local image paths. Existing legacy network and CSP behavior stays in place.

`wx.readPackJSON(path) -> Promise` is available in the same verified runtime 4–7 documents. It reads only JSON source text already declared by `__igDefineJson`, using the complete case-sensitive project-relative path, for example `data/settings.json`. The runtime snapshots these declarations immediately before executing `game.js`; registration calls made by game code cannot expand this resource set. No `./` prefix, extension lookup, parent-relative resolution, traversal, URL, query, fragment or encoded alias is accepted. A JavaScript module named like JSON is also refused. Every call parses the original text again, so changes to a returned object or cached `require()` export cannot change the next result. JSON primitives and arrays are supported; malformed JSON rejects. Reads reject before boot, after close or failed boot, and when the path is absent. Parsing uses no network, module execution or native bridge. JSON stays within the existing linked JS/JSON wire budget; the two concurrent raw binary read limit remains unchanged.

The host forwards each contact with stable identifiers and the full current contacts array. Blur, capture loss, page hiding and pause cancel active contacts. An unavailable GPU context returns `null`; games must use their SDK fallback or supported unavailable state. No GPU or audio capability is simulated by the host.

## Regression and device checks

Focused cases are in `RuntimeNextTests.swift`, `MiniGameRuntimeTest.kt`,
`MiniGamePageTest.kt`, `GamePageTests.swift`,
`web/test/mini-game-runtime.test.ts` and:

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/host.test.mjs
```

The fixtures exercise opt-in version selection, exact SDK matching, a 9 MiB
asset, old-runtime budgets, declaration mismatches, mixed modules, ticket URLs,
linked-source limits, more than 96 linked files, the 256-entry table boundary,
malformed assets, presentation-origin routes, fresh buffers, exact JSON paths,
fresh parses, failed/closed-document refusal, two-read concurrency, contact
cancellation and unavailable GPU contexts.

When embedding a game in another client, use the verified-package initializer
and carry its selected runtime into the host; a raw files initializer does not
grant local asset reads. Check the actual native and Web/Desktop presentation:

- Reject an unsupported SDK/runtime or mismatched manifest before game execution.
  Keep legacy packs within their original budget.
- Load declared image/audio/model bytes. Refuse traversal, aliases, undeclared
  paths and reads after close. JSON results must be independent fresh values.
- Use simultaneous touch, then blur, hide, pause and lose capture. No active
  contact may survive cancellation.
- Check audio decode/output, GPU context availability and fallback on physical
  iOS/Android devices and in the browser/Electron host.
- End at zero and with points, then replay. Check one result and full resource
  release. A simulator or JavaScript fixture does not establish physical input,
  audio output or GPU behavior.
