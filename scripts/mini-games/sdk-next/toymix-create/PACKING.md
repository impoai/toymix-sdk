# Portable Toymix author kit

The extracted `toymix-create/` directory is self-contained. Keep Node.js 22.16+ or 24 available. Set `kit` to this directory and follow `SKILL.md`. The core tools run offline without npm, an engine, a repository checkout, credentials or a service. A browser can open exported HTML directly. No project is executed by the author commands.

For toy creation, open the [SDK guide](../../../../mini-games/sdk/next/README.md). In an extracted kit, the [root README](../../../../README.md) links to the guide, this packing reference and the included licenses.

## Export from committed source

```sh
node scripts/mini-games/sdk-next/author.mjs kit Toymix-author-2.0.tar --sdk 2.0
tar -xf Toymix-author-2.0.tar
kit="$PWD/toymix-create"
node "$kit/scripts/mini-games/sdk-next/author.mjs" api ResourceLoader --sdk 1.3
node "$kit/scripts/mini-games/sdk-next/cli.mjs" init blank first-light --sdk 1.3
```

Choose 1.3, 1.4, 1.5 or 2.0. The archive includes baseline 1.2 sources, selected overlays/types/registries, required shared hosts and pack/preview tools, the skill guides and licenses. Every profile has a complete sample from explicit file lists, including metadata, player configuration, how-to-play pages, local helper files, six languages and required binary assets. `samples` and `guide samples` list the selection. The default kit excludes the larger showcase/gallery, numerical comparison fixtures, test suites, unrelated toys and product source. Generate the separate showcase with its own tool when needed.

| Kit ceiling | Complete samples included |
| --- | --- |
| 1.3 | twin-tides, threadwake |
| 1.4 | All above, kinetic-bloom, pulse-orchard, glow-garden, lantern-guard, foxfire-grove |
| 1.5 | All above, rope-ferry, river-path |
| 2.0 | All above, signal-grove, tilt-harbor |

The blank starter remains available in every kit. The renamed Glow Garden art source is `gardenart.js`; the reserved shared host `art.js` is never replaced by that example. Root example README files are omitted. Empty-export registry modules may omit their `.d.ts`; any existing fragment is still included and merged. Nonempty exports always require declarations. The shared binary validators live in `mini-games/sdk/next/resources.mjs`; `scripts/mini-games/sdk-next/resources.mjs` re-exports them. Both paths, the lazy core packer imports and all shared CLI/preview/loader dependencies are included. Dependency scanning ignores generated factory strings and inspects real static imports/requires.

Only committed, unchanged, allowlisted files can be exported. A symlink, untracked source, modified selected source, missing dependency or missing declaration fails export. Re-export from an extracted kit verifies selected source hashes against its `KIT-MANIFEST.json`. Hidden files, credentials, signing material, release logs, private instructions, root repository metadata and arbitrary folder trees are never copied.

The uncompressed USTAR archive uses sorted paths, fixed file modes, zero timestamps, zero owner/group IDs and no machine paths or creation time in its manifest. Identical selected inputs produce identical bytes. Output is exclusive and never overwrites an existing file. The manifest records each file's SHA-256 and size, selected SDK/runtime and optional compiler version. Compression can be applied outside the tool if desired; its metadata is then the compressor's responsibility.

## Optional offline TypeScript

If TypeScript is already installed locally, add `--typescript` to `kit`. The exporter copies only the local compiler runtime, declarations, standard library declarations, package metadata and its license/notices. It never installs or downloads packages. `check` uses this vendored compiler after extraction. The standard kit omits it to reduce size; only `check` needs it. The compiler version is recorded in the manifest so exact inputs can be reproduced.

Keep extracted kit sources unchanged if you intend to reproduce the same archive. Write toys and outputs outside the kit. Author discovery defaults to the extracted kit ceiling and rejects newer versions. SDK support does not establish support in a released native app; only a verified host that accepts the selected runtime can launch its pack.

The SDK guide includes module notes for every profile. Run `samples` and `api` for the exact set of starters and callable symbols in this archive. The repository's test cases and gallery builder stay outside the kit. Pinned 1.2 code, declarations, provenance notes and licenses remain included; its separate project-specific demo README and unbundled legacy examples are not part of this kit.
