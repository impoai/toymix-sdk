# Runtime and authoring limits

The SDK is a bounded JavaScript subset inspired by Godot, with original Toymix helpers. The JavaScript SDK has no GDScript interpreter, editor, project importer, plug-in system or native engine. To publish a game from the Godot editor, read `$kit/scripts/mini-games/sdk-next/GODOT.md`. Exact signatures come from `api`; module-specific limitations remain in the included SDK documentation.

| Resource | Limit |
| --- | --- |
| Authored JS/JSON | 96 files, 1 MiB each, 4 MiB total |
| `guide.json` | 2–10 steps, 120 drawing items each, 128 KiB |
| Separate binary assets (runtime 4+) | 96 assets that fit in the pack. Over 16 MiB each or 48 MiB together needs host 2.7 |
| Linked JS/JSON including the host, SDK and notices (runtime 4+) | 1 MiB per file, 8 MiB combined |
| Whole runtime 4+ pack, local or published, Godot included | 128 MiB (134,217,728 bytes), at most 256 entries, header at most 64 KiB |
| Runtime 1–3 pack | 8 MiB |
| Asset paths | Lowercase regular files under `assets/`; PNG/JPEG/WebP/WAV/MP3/BIN |

The editable JSON export must fit in 92 MiB for re-import. JSON escaping and base64 overhead count. Use `inspect` before exporting; do not embed base64 images, audio or models inside JavaScript to bypass asset limits. JSON remains source data; it is not an asset accepted by `readPackAsset`.

GPU rendering depends on the host and has a documented Canvas fallback. Custom shaders, PBR, compression, morph targets and imported models have narrower support than the engine. Query the rendering module guide before promising effects. Audio may remain silent until a user gesture or when no supported context exists. Independently decodable chunks are required for bounded streamed music. Physics uses bounded bodies/contacts/steps and is not a native engine or an unbounded simulation.

Type checking does not measure frame rate, bound arbitrary JavaScript CPU use or establish gameplay correctness. Standalone HTML runs in an opaque sandbox; it grants no account or native privileges. Preview and source exports are local files. Physical-device, lifecycle, multi-touch and graphics acceptance are separate validation work.
