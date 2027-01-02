# Complete starter projects

Run `node "$author" samples` to list the projects included up to your kit's SDK ceiling. A smaller kit includes only projects whose exact SDK is supported. Each project includes its source, six-language metadata, its illustrated how-to-play pages in `guide.json`, optional player configuration and required local assets. Read `guide.json` of a sample near your idea before you draw your own. Root example READMEs are documentation and are not authored or packaged toy files.

| SDK / runtime | Projects | Main use |
| --- | --- | --- |
| 1.3 / 4 | twin-tides, threadwake | Two sticks, adaptive layout and adjustable movement |
| 1.4 / 5 | kinetic-bloom, pulse-orchard, glow-garden, lantern-guard, foxfire-grove | Animation/skin, audio, light/effects and action/campaign components |
| 1.5 / 6 | rope-ferry, river-path | Joints/dynamics, terrain and navigation |
| 2.0 / 7 | signal-grove, tilt-harbor | Local model assets/rendering and 3D collisions |

Clone a complete project with the shared CLI. Keep its exact SDK/runtime and use a fresh target name:

```sh
node "$author" samples --sdk 1.3
node "$cli" init "$kit/mini-games/examples-next/twin-tides" my-tides --sdk 1.3
node "$cli" init "$kit/mini-games/examples-next/lantern-guard" my-guard --sdk 1.4
node "$cli" init "$kit/mini-games/examples-next/river-path" my-river --sdk 1.5
node "$cli" init "$kit/mini-games/examples-next/tilt-harbor" my-harbor --sdk 2.0
```

The last three commands require a kit with the corresponding profile. Run only the examples included in your kit. `--sdk` does not upgrade an existing project; the shared loader preserves its own metadata. Use `version <project> --uses Class.member` to inspect requirements before an intentional version change.

```sh
node "$author" version my-tides
node "$cli" inspect my-tides
node "$cli" preview my-tides my-tides.html
node "$cli" export my-tides my-tides.toymix.json
```

Check that the destination player accepts the declared runtime before handing out a pack. For a browser demo, send the standalone HTML preview. Send the editable project separately to someone who wants to change the toy.
