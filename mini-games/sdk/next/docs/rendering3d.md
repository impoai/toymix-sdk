# GPU 3D for SDK 2.0 / runtime 7

GPU rendering, mesh import and 3D skinning require SDK 2.0/runtime 7. The modules retain the SDK 1.2 `Stage3D` and `Node3D` public surface. Select SDK 2.0 explicitly; earlier runtime profiles do not expose these additions.

## Start a scene

```js
const {
  Stage3D, Camera3D, Node3D, Vector3, MeshInstance3D, BoxMesh,
  StandardMaterial3D, ResourceLoader, GLTFDocument,
} = require('../../sdk/2.0/godot');
const stage = root.add_child(new Stage3D());
const camera = stage.add_child(new Camera3D());
camera.look_at_from_position(new Vector3(0, 4, 8), new Vector3());
const cube = stage.add_child(new MeshInstance3D(new BoxMesh()));
cube.material_override = new StandardMaterial3D('#d9a65b');
const loader = new ResourceLoader(wx);
const model = GLTFDocument.parse(await loader.load_bytes('assets/lantern.bin'));
stage.add_child(model.root);
model.animation_player.play(0);
```

Call `model.update(delta)` from one scene process callback. It samples the selected animation then deforms the mesh once. For reduced motion, leave the model at rest (`update(0)` without advancing). On removal call `model.dispose()` and `loader.dispose()`. Stage3D releases GPU buffers, textures, programs, framebuffer and owned canvas on tree exit; direct renderer users own the supplied canvas. Imported decoded image objects are borrowed and remain the caller's responsibility.

## Rendering and selection

Stage3D defaults to `renderer_mode = 'auto'`. It asks the host for an offscreen WebGL2 canvas and composites it into the existing 2D scene. `create_gpu_surface(width,height)` can inject a host canvas. `gpu_available` becomes true after a successful frame. Missing contexts, compile/link errors, upload errors or context loss switch the stage to its retained Canvas depth renderer. `gpu_error` explains the last failure; call `retry_gpu()` after recovery. `renderer_mode = 'canvas'` explicitly selects the portable path; `'gpu'` attempts GPU with the same safe fallback.

GPU rendering provides depth testing, inverse-transpose normals for nonuniform scale, up to four directional lights, per-face colors, triangle UVs, albedo images, gamma conversion, roughness/metallic specular approximation, emission, culling including reflected transforms, alpha masks and sorted transparent objects. It is a small forward renderer, not a full PBR pipeline. Opaque and alpha-mask objects write depth; transparent objects blend after opaque geometry without depth writes. Intersecting transparent meshes are not order-independent.

One shadow map covers `shadow_center ± shadow_extent` using the first directional light, 3×3 filtering and slope-adjusted bias. Default extent is 12, map resolution 512; allowed resolutions are 256/512/1024/2048. Other lights do not cast shadows. `cast_shadow` and `receive_shadow` control mesh instances. Shadow casters currently follow the camera's visibility layers. There are no cascades or point lights. Set `shadows_enabled = false` to reduce GPU cost. Output is capped at one megapixel and 2048 pixels per side.

`pick(screenPoint)` and `visible_object_at(screenPoint)` use the same world triangles and CPU-skinned positions as rendering. They respect stage canvas transforms, the camera near/far planes, cull mask, hidden ancestors and nearest occlusion. An unpickable foreground mesh still blocks a target. GPU picking is a triangle ray test rather than a framebuffer readback. Texture alpha holes and translucent surfaces remain solid for picking; authors should use solid low-poly interaction shapes. Canvas fallback provides flat colors and depth-aware occlusion; UV textures, specular and shadows are GPU-only. If no offscreen 2D canvas is available either, the retained painter path is approximate for intersecting faces. Gameplay must remain readable without those effects. Signal Grove does so with silhouettes and solid shapes.

## Mesh and skeleton data

`new ArrayMesh({ positions, normals?, uvs?, indices?, joints?, weights?, material? })` accepts finite numeric arrays, triangle topology, up to 65,536 vertices and 65,536 triangles. Normals are generated if absent. Normals and UVs have one entry per vertex; four joint indices and nonnegative weights are required together. Topology is fixed. `replace_positions(positions,normals?)` increments the GPU cache revision. Do not mutate typed arrays directly after upload. Primitive BoxMesh, CylinderMesh, SphereMesh and PlaneMesh still work. Primitive UVs use a simple per-face mapping.

`new Skin3D(instance, jointNodes, inverseBindTransforms)` snapshots rest positions/normals and applies mesh-relative joint transforms, inverse binds and normalized weights. A maximum of 128 joints is allowed. This is CPU skinning; it deliberately feeds the same geometry to GPU, Canvas and picking. A mesh used by a Skin3D instance must not also be deformed by another skin. GLTFDocument allocates separate meshes for every instance to preserve that invariant. Keep Node3D transforms nonsingular.

## glTF / GLB import

`GLTFDocument.parse(source, resources = {})` accepts a glTF 2.0 JSON object, UTF-8 JSON bytes or GLB v2 bytes. The result exposes `root`, index-preserving `nodes`, `meshes`, `materials`, `images`, `skins`, `animations` and `animation_player`. Only the selected glTF scene is parented under root. Mesh primitives become child MeshInstance3D nodes, preserving animation targets and joint indices. Transform matrices must be nonsingular affine TRS without shear. No animation is started automatically.

Resources are supplied explicitly, for example `{ 'assets/mesh.bin': bytes, images: [decodedHostImage] }`. Relative resource paths use lowercase names and reject empty segments, traversal, percent escapes, schemes and absolute paths. Data URIs accept bounded base64 buffer/PNG/JPEG/WebP payloads. No fetch, network, file access or host privilege is used. Embedded image bytes appear in `model.images[i]` as `{bytes,mime_type,image}`. Decode them with a host-supported local image mechanism, then call `set_image(i,image)`. The importer does not synthesize Blob URLs or assume host support for decoding bytes. Decoded images must be ≤4096 per side and ≤4 megapixels; GPU texture uploads total at most 16 megapixels per renderer. Standard material base-color factors are linear in glTF and converted for the renderer's color input.

Supported geometry: TRIANGLES, indexed/nonindexed FLOAT POSITION/NORMAL, TEXCOORD_0 (float or normalized unsigned byte/short), JOINTS_0 (unsigned byte/short), WEIGHTS_0 (float or normalized unsigned byte/short), interleaved accessors and inverse bind matrices. Supported animation: translation, quaternion rotation and scale, LINEAR and STEP. Quaternion interpolation follows the shortest arc. Clip selection/looping/seek are explicit; switching clips leaves unauthored channels at their last value. No animation blending is implied.

Unsupported: sparse accessors, morph targets, compressed meshes/textures, required extensions, CUBICSPLINE, embedded cameras/lights, additional UV sets, normal/occlusion/metallic-roughness textures, texture sampler overrides and texture transforms. Required extensions, unsupported primitive encodings and unsupported animation channels fail explicitly. Optional unsupported material details are ignored. This scope is not a claim of general glTF conformance.

Limits are exposed as `GLTFDocument.LIMITS`: 16 MiB input and per resource, 48 MiB resource bytes (128 MiB each in a package that needs host 2.7), 512 nodes, 128 meshes, 256 primitives, 65,536 instantiated vertices/triangles, 128 joints per skin, 64 animations, 512 total channels and 4,194,304 decoded accessor values. Images, textures, buffers and scenes have additional bounded list counts. Buffer-view bounds, stride, alignment, indices, graph cycles, duplicate parents, finite data, animation times and transforms are checked before use. Resource budgets conservatively charge embedded image slices as well as their parent buffers.

## Signal Grove

`mini-games/examples-next/signal-grove/` is an original 75-second arcade round. Amber faceted lanterns, jade conifers and a pale stone tower stand on a floating grove. Drag to turn it; tap visible lanterns. Three waves contain nine lanterns total, 100 points each, for a maximum 900. The first wave has an easy front lantern; later arrangements require turning to reveal targets behind trees and the tower. The final wave raises lanterns, changing their overlap with canopies. A visible End round control supports an immediate zero-score ending. Timer expiry and success use the host's one-result/replay/share flow. No level selection, skip action or separate result panel is added. Replay starts a fresh round with the same rules; there is no campaign save. Host pause/exit behavior is inherited. The original GLB includes a weighted joint and a looping Sway animation. Primitive lanterns remain available during loading or asset failure.

## Inspect the completed renderer

Stage3D adds readonly `last_frame_backend: 'webgl2' | 'canvas' | null`. It resets at the start of an attempted draw and on disposal. It is assigned only after GPU rendering plus 2D compositing, or after the Canvas depth/painter frame, returns successfully. A failed frame or absent camera leaves it null. It is not a context-capability probe; changing renderer_mode does not fabricate a completed frame.

Signal Grove exposes this value alongside actual GLB/basic/loading state in a footer comparison card with 44-pixel segment hit targets and press/release ownership per touch. Auto explicitly retries GPU creation, while Canvas selects the retained flat-color path. No scene, target, score, angle, camera or model is recreated by the selector. See the example README for checks of invalid bytes, context loss, preserved picks and six-language readability. SDK 2.0 declarations include `ArrayMesh` in `PrimitiveMesh`.

## Regression and device checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/gltf.test.mjs scripts/mini-games/sdk-next/math.test.mjs scripts/mini-games/sdk-next/render.test.mjs
```

- `gltf.test.mjs`: local buffers, GLB parsing, graphs/transforms, the weighted
  sample, animation, malformed accessors, URI rejection and image assignment.
- `math.test.mjs`: global transforms, top-level nodes, matrix composition,
  meshes, inverse binds, STEP animation and occluded/rotated picking.
- `render.test.mjs`: recorded depth/shadow/main passes, UV/material source,
  allocation cleanup, cache reuse, context loss, completed-frame reporting,
  renderer selection, gesture ownership and all three pickup waves.

A recording GL adapter checks calls rather than shader execution. On actual
iOS, Android and browser/Electron hosts, inspect offscreen WebGL2 compositing,
shader compilation, depth, normals, shadows, transparency, texture orientation,
context loss/recovery and readable Canvas fallback. Check touch selection,
reduced motion, host lifecycle and one score submission with replay/share.
Use the same scene and viewpoint when comparing backends.
