# Versioned projects and pack resources

This is a local authoring implementation. It does not publish a toy, upgrade a feed or grant a client new privileges. SDK profiles are exact: 1.3/runtime 4, 1.4/runtime 5, 1.5/runtime 6 and 2.0/runtime 7. A newer profile includes the earlier APIs. SDK values must be exact strings; arrays, objects and boxed strings never select a profile. Unchanged sources and notices come from pinned SDK 1.2 modules. Registry fragments select compatible overrides and add exports without duplicating unchanged modules.

Use a static named import at the beginning of play.js:

```js
const { ResourceLoader, Sprite2D, Node2D, scene } = require('../../sdk/1.3/godot');
```

SDK-next buildSDKPreview opts into assemble's private currentHost option, so arcade/table packages without player.json still use current kit/game.js or table/game.js before adaptation. The option defaults off; SDK 1.2 previews, existing catalog entries and ordinary user drafts preserve their original host selection. A project with guide.json and no player.json gets generic local player metadata, so that it has the shared menu and question mark. Otherwise no player metadata is made. No seats are added.

SDK-next previews contain only the project's music profile in scores.json. The linked composer selects an own packaged score for a string selector, or falls back to the project's score. It never loads the old score catalog or an inherited property. Every packaged profile must retain the five-field music limits: integer tempo 60–200, integer key 36–60, one supported style and integer harmony/phrase indices 0–3. Non-string selectors use the project ID without coercion. Known rhythm charts and themes still use their own string keys; charts retain their finite duration, while ordinary arrangements loop. This selection does not change game.rhythm, countdowns or the game clock. Table music still uses the launch selector, and missing or unknown launch selectors use the local project profile. Strict exports.customMusic = true skips synthesized accompaniment while retaining the song, clock, audio unlock, effects and saved music/effects settings. SDK 1.2 source remains unchanged. The linker checks unique known host, soundtrack and composer anchors before writing adapted files.

Only play.js imports the SDK. The compiler writes godot.js and toyNext modules, sorted sdkModules, an exact SDK launch guard and PCG attribution when required. Game code remains local CommonJS. The Node test entry next/godot.js resolves the same full 2.0 overlay. It is a Node-only source entry, not a file copied into a pack. Legacy packer imports load no SDK-next source at startup. The next linker and resource validation are loaded synchronously only for exact new profiles; their Node modules require Node 22.16+ and have no top-level await. Resource validators live inside mini-games so Server Docker needs no scripts/ copy. Legacy SDK 1.2 portable kits keep working without a next/ tree. profiles.js holds pure registry validation shared with tooling; loader.cjs supplies Node file resolution. Unknown versions, exports and dependencies fail closed. A browser authoring tool can call the registry helper with the same base map and registry fragments; no generated list can drift from it.

## Authoring commands

```sh
node scripts/mini-games/sdk-next/cli.mjs init blank /tmp/first-light --sdk 1.3
node scripts/mini-games/sdk-next/cli.mjs inspect /tmp/first-light
node scripts/mini-games/sdk-next/cli.mjs pack /tmp/first-light /tmp/first-light.pack
node scripts/mini-games/sdk-next/cli.mjs export /tmp/first-light /tmp/first-light.toymix.json
node scripts/mini-games/sdk-next/cli.mjs init /tmp/first-light.toymix.json /tmp/first-light-copy
node scripts/mini-games/sdk-next/cli.mjs preview /tmp/first-light /tmp/first-light.html --language es
node scripts/mini-games/sdk-next/cli.mjs api --sdk 1.3 --types
```

Outputs refuse to overwrite existing files. compile(input) does not execute authored code. It returns game (data/digest), unpacked files, manifest and summary. Folder projects have a small toymix.json metadata object, adjacent UTF-8 JS/JSON source files and assets/. Exported projects put text in files and canonical base64 resources in a separate assets map. The encoded import limit is 200 MiB. It covers 128 MiB of resources as base64 and worst-case JSON escaping of source. Export checks the encoded length before writing, and directory writes check metadata size before creating a target. Do not store binary encodings in JavaScript. A .glb file imported from assets/ is normalized to .bin; use that .bin path in code. Collisions fail instead of overwriting data.

Provide copy in all six player languages. The blank project starts with a short arcade round. The host already supplies the timer, score, results and restart. To make a campaign, add your own progression rules and try each stage in order.

## Plan the size of a toy

Run `node scripts/mini-games/sdk-next/cli.mjs inspect <project>` after importing assets or changing SDK modules. Check `source.largest` and `assets.largest` first. Each lists up to three files. The corresponding `remainingFiles` and `remainingBytes` fields show the remaining budget for that category.

| Measure | Limit | What uses the space |
| --- | --- | --- |
| Author input | 96 files, 1 MiB each, 4 MiB total | UTF-8 JavaScript and JSON |
| Resources | 96 files that fit in the package together with the code | Original binary files in `assets/` |
| Linked code | 1 MiB per file, 8 MiB total | Rewritten toy files, SDK, player, configuration and license data |
| File table | 256 entries, 64 KiB header | All paths, including generated and shared files |
| Package | 128 MiB (134,217,728 bytes) for runtime 4 and later | The complete raw package, including its table |

All limits apply together. Resources, linked code and the header share the 128 MiB. A toy with one resource over 16 MiB, or with more than 48 MiB of resources, needs an app with host 2.7. The tools show `largePack: true` for it, and older apps do not list it. Keep room for both the player and the SDK in the code budget. Count each linked file once. A spare slot in the resource budget cannot replace a missing slot in the file table. Runtime 1–3 keeps its 8 MiB package limit. SDK 1.2 authoring tools accept the larger text budget and their own escaped JSON exports.

A minute of uncompressed sound at 48 kHz with two 16-bit channels uses 11,520,000 bytes before container headers. Divide long tracks into independently decodable chunks to control how much audio is resident during play. Splitting a track does not reduce its total storage cost. A 2048 × 2048 texture stored as RGBA8 needs 16 MiB of decoded pixel data even if its WebP file is small. Check peak memory on a target device. Inspect reports the bytes on disk.

## Reusable tooling signatures

Import from project.mjs or preview.mjs in scripts/mini-games/sdk-next, not the CLI dispatcher. All functions here are synchronous and do not evaluate gameplay.

| Export | Result |
| --- | --- |
| openProject(path) | Project object from folder or JSON export |
| compile(input) | {game, files, manifest, summary} |
| exportProject(input) | Editable project JSON string |
| writeProject(input,target) | Summary; creates a new directory |
| createProject(selector,target,sdk='1.3') | Summary; selector is blank or project path |
| starter(id,sdk='1.3') | Six-language editable Project |
| renderPreview(built,copy,language='en') | Standalone sandboxed HTML string |
| previewModules(files) | {modules,assets,json,factories} |

Project contains id/sdk/minRuntime/layout/copy/files plus optional music/assets. game contains id/layout/sdk/minRuntime/data (Buffer)/sha256/files (BuiltFile array). The top-level files is the complete linked Record<string,Buffer>; manifest is parsed game.json. Summary separates author source, linkedSource and binary assets. previewModules.factories is a static function-array source literal; modules maps './path' to its index, assets contains base64 records, and json contains source text. renderPreview declares factories under its nonce without eval. Its third parameter is a locale string, not an options object. Produce tuning variants by updating the authored literal assignment before compiling. The CLI prints a JSON summary and refuses to overwrite outputs. summary.inventory is {headerBytes,entries:[{path,bytes,kind}]}, taken only from the verified final file table. kind is source (linked author path), asset (declared raw binary), sdk (godot.js, toyNext/ or generated licenses/), or host. Entry bytes plus headerBytes equal summary.bytes exactly. No base64, JSON envelope or unlinked source bytes are added again. source.largest and assets.largest list up to three real input/resource sizes; input totals remain separate from linkedSource. CLI file outputs additionally report outputBytes: actual UTF-8/Buffer bytes written to .pack, .toymix.json or .html, separate from summary.bytes, which always means the raw package.

The report balances as follows:

```text
raw .pack bytes = headerBytes + source + sdk + host + asset inventory bytes
linkedSource.bytes = source + sdk + host inventory bytes
assets.bytes = asset inventory bytes
```

source.bytes describes author input before linking. The source inventory rows describe the actual rewritten author files in the final pack, so the two values can differ. Source/asset remaining quotas and largest-file lists use their own input budgets. Each variant has its own compiled inventory; neither another variant's size nor an HTML/JSON envelope estimates the current package. PCG license bytes count under sdk. CLI outputBytes measures the separate disk export, including UTF-8 and base64 encoding where present.

## Resources

Only lowercase relative assets/ paths with png, jpg, jpeg, webp, wav, mp3 and bin extensions are accepted. Image headers, sizes and container bounds, PCM/float WAV chunks, MP3 frame headers and GLB container chunks are checked before packing. Arbitrary .bin bytes are permitted for custom local resources. This structural validation does not replace a platform decoder; malformed compressed payloads can still fail while decoding. Native hosts must enforce exact manifest paths and sizes before exposing bytes. JSON stays with source and can be read through readPackJSON or explicitly injected into the loader's json option. Both provide parsed JSON values, including strings/null/booleans; load_json snapshots the value without trying to parse a string twice. It is never binary executable content.

```js
const resources = new ResourceLoader(wx);
const [image, sound] = await Promise.all([
  resources.load_image('assets/lantern.png'),
  resources.load_bytes('assets/chime.wav'),
]);
const atlas = await resources.load_atlas('assets/lantern.png', {
  glow: [0, 0, 64, 64],
});
const sprite = new Sprite2D(atlas.glow);
resources.release('assets/chime.wav');
resources.dispose();
```

Same-kind concurrent loads share one promise per loader. All loaders using the same host share one FIFO byte-read queue with two active reads and at most 192 waiting requests. Excess pending requests fail explicitly. Cancellation removes waiting jobs; an active cancelled read retains its host slot until the underlying read settles. preload accepts up to 192 descriptors and uses four workers above that shared byte ceiling. Rejections leave no cache entry, so the next load can retry. has_cached is true only after resolution. release/clear evict pending operations; their later completion cannot repopulate the cache. Pending byte/image loads reject as released; images also clear their timeout. Disposing one loader does not cancel another loader on the same host. Each instance is game/round scoped. Dispose on scene exit. Images time out after 30 seconds by default, configurable up to 60 seconds. Image loads require host image support; byte loads require readPackAsset returning an ArrayBuffer. This is on-demand I/O, not an archive filesystem or network loader. Byte buffers are shared within one loader cache, so callers must copy before mutation when another consumer needs the original.

For two background chunks and two hit samples, share the same host object across loaders. Start all four operations normally; two run and the remaining reads wait in FIFO order. Repeated hits for the same pending path on one loader reuse its promise. Both synchronous host exceptions and rejected host promises release their slots. Do not retry merely because another read is active, create a separate host wrapper per loader, or raise the raw host's two-request ceiling. Release only resources the round no longer needs and handle the resulting cancellation rejection.

## Offline Web preview

A standalone HTML file contains an opaque sandbox with only allow-scripts, nonced static CommonJS factories and a CSP that blocks network/eval. Assets are separate data records, read only by exact path with at most two concurrent byte reads. The preview maps each pointer to stable touch identifiers and supplies full touches/changedTouches arrays. Up/cancel affects one contact; hide/blur cancels all. Lost pointer capture is cancellation, not success. The host supports keyboard, resize, GPU canvas creation and local audio when the browser does. Browser autoplay policy still requires a gesture. Scores include zero and are accepted once. The parent owns bounded per-toy preview storage and restart; unavailable browser file storage falls back to session memory. CPU/memory confinement and hostile-code review are outside this local sandbox's guarantees.
