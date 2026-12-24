# SDK 1.2 provenance and limits

The reference is [Godot 4.6 stable](https://godotengine.org/download/archive/4.6-stable/) at [89cea143987d564363e15d207438530651d943ac](https://github.com/godotengine/godot/tree/89cea143987d564363e15d207438530651d943ac). Paths in the tables below are relative to that tree. The JavaScript is specific to Toymix. There is no Godot executable, C++ loader or WebAssembly module in a game.

## Direct numerical adaptations

| Toymix source | Upstream source | Scope |
| --- | --- | --- |
| `math.js` | `core/math/math_funcs.h`, `vector2.h`, `vector2.cpp`, `vector2i.cpp` | Angles, interpolation, snapping, negative rounding, reflection, bounce and movement. JS arithmetic uses methods. |
| `geometry.js` | `core/math/rect2.h`, `transform_2d.cpp` including `interpolate_with` at line 262, `geometry_2d.h` | Bounds, signed scales, skew, basis transforms, segment and point queries. Convex hull uses a monotone chain. |
| `color.js` | `core/math/color.h`, `color.cpp`, `thirdparty/misc/ok_color.h` and `scene/resources/gradient.cpp` | RGB, HSV, Okhsl, Oklab, blending, sRGB and gradient sampling. The 146 named constants use the nearest byte per channel from the 4.6 API dump. Packed 64-bit colors use signed JS `bigint`. |
| `image.js` | `core/io/image.cpp` and `ImageTexture` conventions | RGB8 and RGBA8 data, pixel, region, fill, crop via `get_region`, blit, flip and quarter-turn operations. Limit 4096 per side and 4,194,304 pixels. No file decoding, compression or mipmaps. `Image.paint(draw)` is a Toymix extension for the Web canvas. Textures snapshot their source until `set_image` or `update`. |
| `random.js` | `thirdparty/misc/pcg.cpp` lines 6–58, `pcg.h`, `core/math/random_pcg.h` and `random_pcg.cpp` | The PCG32 output permutation, seeding, rejection sampling and Godot-style float draws use BigInt for state. Use explicit seeds for replays. Automatic seeds use the host RNG. |
| `animation.js` | `scene/resources/animation.cpp` including `_find`, track ordering, markers and `bezier_track_interpolate`, with `scene/animation/animation_player.cpp` | Binary search in either direction. Ten Bezier subdivision steps followed by linear refinement. The JS player applies named ranges, method events, loops and next-clip queues on the scene clock. |
| `tween.js` | `scene/animation/easing_equations.h` and `scene/animation/tween.cpp` | Twelve transitions, four directions and value interpolation. Toymix schedules steps, delays, parallel groups and callbacks inside a round. |
| `spatial.js` and `geometry3d.js` | `core/math/vector3.h`, `vector3.cpp`, `vector3i.cpp`, `quaternion.cpp`, `basis.cpp`, `transform_3d.cpp`, `plane.cpp`, `aabb.cpp` and `geometry_3d.h` | Vector and quaternion operations, six Euler orders, transforms, bounds, planes, ray and segment math. |
| `navigation.js` | `core/math/a_star_grid_2d.cpp` lines 134–149, 494–617 and the path APIs | Cell centers, diagonal policies and weighted cost rules. Toymix uses its own binary heap and a lower bound on traversal cost. Equal-cost paths may have different shapes. |

## Compatible conventions and original implementations

| Modules | Behavior and boundaries |
| --- | --- |
| `tree`, `signals`, `input` | Inspired by `scene/main/{node,scene_tree,timer}.cpp` and `core/input/{input,input_map}.cpp`. A single root owns its input, groups, tweens and timers. Children enter after the parent and become ready before it. Input actions are local to this round. `add_child` returns the child. `PackedScene` wraps a JS factory. Changes detach the old root, cancel active input and replace it at the frame boundary. Toymix drops scene timers, deferred work, tweens and physics systems at replacement. `root` denotes the gameplay root. There is no persistent Window, scene-file loader, autoload or editor. |
| `canvas`, `sprites`, `textures`, `effects`, `animation`, `paths` | Use `scene/2d/{node_2d,camera_2d,animated_sprite_2d,cpu_particles_2d,path_2d}.cpp` and `scene/resources/{animation,curve}.cpp` as behavioral references. Canvas 2D redraws each frame. Node modulation covers alpha. Sprite sources are Canvas images and atlas regions. Animation supports value, method, Bezier and 3D position, rotation and scale tracks. The player rejects positive cross-fades. There are no compressed, nested animation, blend shape or audio tracks. `Curve.clean_dupes` removes near-coincident offsets while retaining distinct sorted points, an intentional difference from the signed subtraction in Godot 4.6 `curve.cpp`. Sprite frame duplication follows `scene/resources/sprite_frames.cpp`. Particles are capped at 256 per emitter. |
| `shapes`, `physics` | The API follows `scene/2d/physics/{character_body_2d,area_2d}.cpp`. The solver is an independent swept convex solver. It uses the difference of the two shapes and a rounded radius. Use uniform scale on circles and capsules. Polygons are convex with up to 64 points. Rigid bodies use central impulses, damping, friction and restitution. No torque solver, joints, deformable bodies or general stack stabilization. Swept trigger detection is opt-in via `Area2D.continuous` for moving bodies. |
| `gui` | Selected control conventions from `scene/gui/{control,base_button,range,box_container}.cpp`. Containers lay out controls in stage coordinates. Pointer capture, clipping, cancellation, focused keys, labels, themes and sliders are local. No HTML controls or native text input inside the game canvas. |
| `motion`, `gestures`, `board` | `PlatformMotor2D`, `Slingshot2D`, `Gesture2D`, `DragDrop2D`, `VirtualJoystick2D`, `GridBoard2D`, `CardFan2D`, `ToneSequence`, `Trail2D` and `Feedback2D` are Toymix helpers. `TileMapLayer` supports a sparse rectangular grid with atlas cells or callbacks. `AudioStreamPlayer` plays short note sequences through the existing tone channel. The simulation clock is not a sample-accurate audio clock. |
| `projection` | `core/math/{vector4,vector4i,projection}` supplies the four-component arithmetic, column order, frustum planes and field of view conversions. Use `Projection.mul` for matrix and homogeneous vector products. JavaScript numbers generally retain double precision. Field of view extraction follows the reference float steps. Singular inverses and invalid clip ranges throw a RangeError. The stereo helpers generate matrices only. |
| `stage3d` | `scene/3d/camera_3d.cpp` informs projection and ray conventions. A shared projection drives drawing, world-to-screen conversion, frustum checks and picking in orthogonal, perspective and offset frustum modes. Visibility layers are numbered from 1 to 20. A visible opaque, non-pickable foreground still blocks a hit behind it. A primitive has one material surface (index 0). The original renderer transforms low-poly primitives, clips near/far planes, shades faces and rasterizes a per-pixel depth buffer when the host supplies an offscreen 2D surface with ImageData. Its fallback sorts faces. Use opaque materials. Ray picking uses triangles. No imported meshes, shaders, shadows, skeletal animation or 3D physics. |

The JavaScript surface has 26 selectable modules and 159 runtime exports. It covers the documented subset. An existing .godot project, a plug-in or an arbitrary GDScript file needs a separate port. The kit has no game-account, server seat, wallet or publishing API.

## Reproduce the comparisons

The files in `scripts/mini-games/sdk12/` include `reference.gd`, its JSON output and the JS comparisons. To regenerate data without importing any game, use the official 4.6 executable with a scratch directory containing a `project.godot`.

```sh
scratch=$(mktemp -d)
printf '%s\n' 'config_version=5' > "$scratch/project.godot"
godot --headless --path "$scratch" --script "$PWD/scripts/mini-games/sdk12/reference.gd" > "$scratch/godot-reference.log"
tail -n 1 "$scratch/godot-reference.log" > "$scratch/candidate.json"
godot --headless --path "$scratch" --script "$PWD/scripts/mini-games/sdk12/choreography.gd" > "$scratch/godot-animation.log"
tail -n 1 "$scratch/godot-animation.log" > "$scratch/animation-candidate.json"
godot --headless --path "$scratch" --script "$PWD/scripts/mini-games/sdk12/projection.gd" > "$scratch/godot-projection.log"
tail -n 1 "$scratch/godot-projection.log" > "$scratch/projection-candidate.json"
node --test --test-concurrency=1 scripts/mini-games/sdk12/godot.test.mjs scripts/mini-games/sdk12/choreography.test.mjs scripts/mini-games/sdk12/projection.test.mjs
```

The numerical tests read the committed `reference.json`. Check the engine hash and compare the candidate with that file before changing it. The fixture contains 840 results. The groups cover vectors and scalar functions (41), geometry (29), colors (9), seeded random values (24), tween samples (240), grid routes (16), 3D transforms (28), curves (96), solids (53), bounds (60), rotations (74), palette and color conversions (66) and image data and dimensions (104). Strings and booleans must match exactly. The general absolute tolerance for numbers is 0.00001. The largest observed absolute difference was about 0.00000521. The image-data comparisons matched exactly. This sample does not establish identical simulation, timing or rendered frames.

A second fixture, `choreography.json`, adds 231 outputs covering edited timing profiles (30), sprite frames (7), markers (13), key lookup (33), track ordering (5), Bezier samples and handles (71), and 3D animation (72). Its peak absolute difference was below 0.00000016. Compare the generated values with the checked-in JSON after parsing both files.

The third fixture, `projection.json`, adds 582 outputs. These include four-component vectors (61), integer vectors (32), three projection modes with six planes each, matrix products and inverses (264), and projection constructors and adjustments (225). The largest absolute difference in this group was below 0.00000146. The three fixtures contain 1,653 outputs in total.

The method inventory is independent of the numerical checks. Run the following from the kit root with the same Godot executable.

```sh
scratch=$(mktemp -d)
(cd "$scratch" && godot --headless --dump-extension-api)
node scripts/mini-games/sdk12/surface.mjs "$scratch/extension_api.json"
node scripts/mini-games/sdk12/surface.mjs "$scratch/extension_api.json" --all
node scripts/mini-games/sdk12/surface.mjs "$scratch/extension_api.json" --fixture > "$scratch/surface.json"
node scripts/mini-games/sdk12/surface.mjs "$scratch/extension_api.json" --inventory > "$scratch/methods.json"
```

The default report compares 293 ordinary method names and their static or instance placement across 13 types. These are Vector2, Vector2i, Rect2, Rect2i, Transform2D, Vector3, Vector3i, Transform3D, Plane, AABB, Quaternion, Basis and Color. All 293 resolved. The dump excludes internal callbacks and property accessors from this count. The report also checks constant names. The `--all` report includes other names shared between Toymix and Godot, including partial implementations. Review the generated fixtures against `surface.json` and `methods.json` before updating them. The latter holds method names from the other 99 shared types. These include 74 out of 74 ordinary method names on Vector4, Vector4i and Projection. Combined with the 13 default types that makes 367 out of 367 method names on 16 selected types. Together the 112 shared types have 1,455 ordinary method entries, including 972 with matching names and static or instance placement. The denominator excludes all Godot types outside this intersection. `node scripts/mini-games/sdk12/cli.mjs scope Animation` reports gaps. A matching name does not establish argument, performance or behavioral equivalence. JavaScript classes also have reference semantics. Use copies where the game needs independent values.

In the Instant checkout, the additional unit tests use `typescript` and `@napi-rs/canvas`. Run only this kit's tests when required with `node --test --test-concurrency=1 scripts/mini-games/sdk12/*.test.mjs`. The example checks drive actual packed play modules through touch events and the round clock. The pack checks also run the game entry points for arcade and local table using a simulated Web host.

## Notices

- [Godot Engine MIT license](https://github.com/godotengine/godot/blob/89cea143987d564363e15d207438530651d943ac/LICENSE.txt) and [authors](https://github.com/godotengine/godot/blob/89cea143987d564363e15d207438530651d943ac/AUTHORS.md). `math.js` contains the notice in every linked game.
- [Robert Penner easing equations](https://github.com/godotengine/godot/blob/89cea143987d564363e15d207438530651d943ac/scene/animation/easing_equations.h#L35-L57) © 2001 Robert Penner. `tween.js` retains the attribution under the same MIT terms.
- [Okhsl and Oklab](https://github.com/godotengine/godot/blob/89cea143987d564363e15d207438530651d943ac/thirdparty/misc/ok_color.h) © 2021 Björn Ottosson. `color.js` includes the credit and links the shared MIT text in `math.js`.
- [Minimal PCG32](https://github.com/godotengine/godot/blob/89cea143987d564363e15d207438530651d943ac/thirdparty/misc/pcg.cpp) © 2014 M.E. O'Neill. The modified JS file is marked in `random.js`. The [Apache 2.0 text](Apache-2.0.txt) is included as `licenses/pcg.json` when that module ships. The lab retains the notices in its license section.
