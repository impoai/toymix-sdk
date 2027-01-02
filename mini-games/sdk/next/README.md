# Toymix SDK 1.3–2.0

Choose an example close to the toy you want to make. Give a coding agent the [creator guide](../../../scripts/mini-games/sdk-next/toymix-create/SKILL.md) and describe the change in play. Start with one observable action, such as making a projectile travel farther when the player holds the right stick. Keep a playable copy of the original for comparison.

New blank projects default to SDK 2.0. The published Toymix catalog requires at least runtime 2.0 (revision 7), including when hosting earlier game packages. Existing local project imports keep their exact SDK. See the [host contract](docs/hosts.md).

## Play and change a toy

Use Node.js 22.16 or later. From a source checkout or an extracted creator kit, set `kit` to that folder. Create a project in a new directory outside the kit.

```sh
kit="$PWD"
author="$kit/scripts/mini-games/sdk-next/author.mjs"
cli="$kit/scripts/mini-games/sdk-next/cli.mjs"
node "$author" samples
node "$author" api DualJoystick2D --sdk 1.3 --inherited
mkdir -p ../toymix-projects
cd ../toymix-projects
node "$cli" init "$kit/mini-games/examples-next/threadwake" first-voyage --sdk 1.3
node "$cli" inspect first-voyage
node "$cli" preview first-voyage first-voyage.html --language en
node "$cli" export first-voyage first-voyage.toymix.json
```

Open the HTML file. Try the left stick to steer and the right stick to aim. In `first-voyage/play.js`, change the value of `drag` in `exports.tuning` from 5 to 3. Generate another preview under a new name. Release the stick at the same speed in both versions and compare how far the boat coasts. The editable project carries the code and assets. The preview carries a runnable copy for a player.

## Choose a profile

| Exact SDK | Minimum runtime | Capabilities added | Examples |
| --- | ---: | --- | --- |
| 1.3 | 4 | [Local resources](docs/packaging.md), [independent touches and layout](docs/input.md), [animation transitions](docs/animation.md), [sampled audio and mixing](docs/audio.md) | [Twin Tides](docs/twin-tides.md), Threadwake |
| 1.4 | 5 | [Weighted 2D bones](docs/animation.md), [lights, shadows and particles](docs/lighting.md), [hit feedback](docs/audio.md), [combat and waves](docs/combat.md) | Kinetic Bloom, Pulse Orchard, Glow Garden, Lantern Guard, Foxfire Grove |
| 1.5 | 6 | [2D dynamics, joints, terrain, navigation and avoidance](docs/physics2d.md) | Rope Ferry, River Path |
| 2.0 | 7 | [WebGL 2, local glTF and picking](docs/rendering3d.md), [3D physics and characters](docs/physics3d.md) | Signal Grove, Tilt Harbor |

Each profile includes the earlier capabilities. A kit may cover only the earlier profiles. Use `samples` to see its actual projects. The [author tools](AUTHORING.md) can find the earliest profile for a requested API, emit declarations and check the project with a local TypeScript compiler.

The author chooses the exact SDK in `toymix.json` and in the static import at the top of `play.js`. The runtime checks the matching minimum version. Older players reject unsupported packages before opening a toy. See [client hosts](docs/hosts.md) for asset access and device constraints.

## Measure the actual package

`inspect` reports the authored sources, binary assets, linked files and the final package header. The final file sizes plus the header must equal the byte length of the playable `.pack`. The exported project and standalone HTML have separate sizes.

| Resource | Per file | Combined |
| --- | ---: | ---: |
| Authored JS and JSON | 1 MiB | 4 MiB in up to 96 files |
| Raw assets | 128 MiB, less the header and code | 128 MiB, less the header and code, in up to 96 files |
| Linked JS and JSON, including the host and SDK | 1 MiB | 8 MiB |
| Complete package, local or published | — | 128 MiB (134,217,728 bytes) with up to 256 entries and a header of at most 64 KiB |

These limits apply together. An asset over 16 MiB, or more than 48 MiB of assets, needs an app with host 2.7. A standalone toy uses its own package. The earlier runtime 1–3 package ceiling remains 8 MiB. The new assets are local to SDK 1.3–2.0 projects. Creating a preview does not publish the project.

## Compatibility

Toymix exposes JavaScript APIs with familiar Godot concepts. The linker combines selected overlays with the pinned SDK 1.2 implementation. The next profiles do not run GDScript or import Godot scenes. The 3D model loader accepts only the [documented glTF subset](docs/rendering3d.md).

In a development checkout, see `mini-games/sdk/next/docs/lab.md` for the interactive gallery. Run `node scripts/mini-games/sdk-next/compatibility.mjs --replay` to compare a fixed sample of method names and replay numerical reference cases. These checks measure the listed behaviors only. Check input feel, GPU rendering, audio and performance on the intended device.
