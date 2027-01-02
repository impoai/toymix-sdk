# Offline agent authoring

Use `scripts/mini-games/sdk-next/author.mjs` for `api`, `find`, `samples`, `guide`, `types`, `version`, `select`, optional `check` and `kit`. Use the shared `cli.mjs` beside it for `init`, `inspect`, `pack`, `preview` and editable project `export`. All core commands use Node built-ins and local source only. Read the [creator skill](../../../scripts/mini-games/sdk-next/toymix-create/SKILL.md), [executable request examples](../../../scripts/mini-games/sdk-next/toymix-create/requests.md) and [complete sample map](../../../scripts/mini-games/sdk-next/toymix-create/samples.md).

## Exact API discovery

```sh
node scripts/mini-games/sdk-next/author.mjs find AnimationPlayer.set_blend_time --sdk 1.3
node scripts/mini-games/sdk-next/author.mjs api AnimationPlayer --sdk 1.3 --inherited
node scripts/mini-games/sdk-next/author.mjs types author-1.3.d.ts --sdk 1.3
node scripts/mini-games/sdk-next/author.mjs version --uses ResourceLoader --uses HitFeedback2D
```

`api.mjs` reads `1.2/godot.d.ts`, `1.2/modules.json`, sorted `next/registry/*.json` and the selected `next/types/<module>.d.ts`. No runtime module or toy is imported. Value declarations must match registered exports. Helper types can be exported without becoming runtime symbols. The emitted declarations preserve baseline classes and merge same-name interface additions. Existing helper interfaces can also merge. Exact member repeats deduplicate; distinct method overloads remain; conflicting properties or identical-input return types fail. Duplicate classes/value/type aliases fail.

Top-level method parameter labels do not define distinct signatures. Renaming `x: number` to `value: number` deduplicates an otherwise identical declaration; changing its return type requires an explicit replacement. Object field names remain part of the input type. Optional methods retain optionality, so an optional/required mismatch is not silently merged. Type substitutions and fragment overrides can begin only at SDK 1.3; rules cannot rewrite the 1.2 profile.

Registry rows with `exports: []` can omit their declaration file, including unchanged/private `motion`, `physics2d` and `collision3d` helpers. If such a file exists, it is still read and merged. Public-export fragments may not be missing or empty. This rule applies equally to catalog discovery and kit source collection.

Static and constructor signature replacements and intentional member replacements require an exact rule in `scripts/mini-games/sdk-next/types-overrides.json`: `{ "module": "motion", "since": "1.3", "symbol": "AudioStreamPlayer", "member": "constructor" }`. Use `static:name` for a static member, otherwise its ordinary name. The fragment expresses the new signature as an interface member; the composer places a replacement in the existing class. Every selected rule must match an existing target and be consumed. This prevents silent type drift. Review all affected modules before changing a shared signature. Fragments contain no imports; they use unqualified shared type names.

Reviewed changes to pinned baseline signatures live in `types-substitutions.json`, separate from fragment overrides. Each rule gives `module`, `since`, `symbol`, optional `member`, and exact `before`/`after` signatures. Selected rules verify the module and original target, then replace that target in memory before fragment merging. SDK 1.3+ widens touch/drag `index` to `number | string` and AudioStreamPlayer's constructor/stream for the sampled-audio API. SDK 2.0 adds ArrayMesh to PrimitiveMesh. SDK 1.2 and the pinned source file retain their original declarations. Stale or duplicate targets fail instead of silently replacing the wrong signature.

`version project` validates its declared SDK/runtime and static import and reports the minimum implied by imported APIs. Explicit `--uses Class.member` requirements cover newer methods on existing classes. Full JavaScript type inference is not claimed. `select` writes a separate project at the lowest new profile satisfying those requirements and assets, with a 1.3 floor. Existing files are never rewritten in place.

`check.mjs` first invokes the shared project compiler for structural validation, then runs optional local TypeScript over virtual source, composed declarations and standard libraries. It does not execute project JavaScript, resolve arbitrary local dependencies, emit files or fetch packages. Missing TypeScript is an explicit optional-dependency error. The declared types themselves are checked with library checking enabled; errors are not hidden with `skipLibCheck`.

## Portable author kit

See [packing](../../../scripts/mini-games/sdk-next/toymix-create/PACKING.md) for archive contents, source checks and optional TypeScript support. The 1.3 kit includes Twin Tides, Threadwake and the blank starter. The full 2.0 kit includes all eleven reviewed projects and their local resources. Each toy keeps its declared SDK and minimum runtime.

`guide-check.mjs` measures the how-to-play pages of a project for `inspect`. It uses the painter of the player, so a new drawing item is added in `mini-games/kit/player-guide-art.js` and described in `mini-games/guide.md` together. Every pack carries the painter it was built with, so a new item cannot break a toy that is already published. A project that uses it needs this kit or a later one.

`kit-dependencies.mjs` follows literal imports, skipping comments, regular expressions and generated factory strings. The shared host templates can use their existing dynamic project rules. Only committed, unchanged, selected files are copied. Git metadata, test fixtures and gallery build tools remain in the repository.

For an editable copy, run `cli.mjs init` with a different destination directory. Use `inspect` to compare authored text with the final package and asset inventory. Browser previews and editable JSON exports have their own file sizes.
