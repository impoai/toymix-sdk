# Animation, 2D bones and weighted meshes

SDK 1.3/runtime 4 provides `animation`, `blend` and `animationtree`.
SDK 1.4/runtime 5 adds `skeleton` and `skin`. Select the exact profile in the game
entry; SDK 1.2 retains its original API.

```js
const {
  Animation, AnimationLibrary, AnimationPlayer, AnimationCurve,
  AnimationTree, AnimationNodeAnimation, AnimationNodeBlendSpace1D,
  AnimationNodeStateMachine, AnimationNodeStateMachineTransition,
  Skeleton2D, Bone2D, Skin2D, SkinnedMesh2D,
} = require('../../sdk/1.4/godot');
```

## Clip playback and cross-fades

Create ordinary `Animation` tracks and add them to an `AnimationLibrary` on an
`AnimationPlayer`. Positive `player.play('attack', 0.15)` starts a real cross-fade.
`default_blend_time` is zero for compatibility. `set_blend_time(from,to,seconds)`
overrides the default for a pair. Explicit zero cuts immediately. Negative blend
arguments select the configured duration. `transition_curve = new
AnimationCurve('smoothstep')` chooses the curve for subsequent fades. Curves also
support linear, quadratic ease-in/out, smootherstep and cubic Bezier controls.

The outgoing clip keeps moving during a first fade. If interrupted, the next
fade starts from the displayed mixed pose. The interrupted source is frozen to
avoid a discontinuity. Missing destination tracks return to the captured baseline
at transition entry. A baseline is not a separately authored RESET clip.
`pause()` freezes time and the fade. `play()` resumes a paused full clip; to
resume a section, call `play_section` with the same name and bounds. `seek()`
cancels the fade and does not fire historical methods. `stop(true)` keeps the
visible pose. Stop without that argument applies the assigned clip's start pose.
A short destination clip can finish its timeline before its fade; the fade then
continues to its final pose until paused or stopped.

Numeric continuous values, vectors/colors, angular scalars, quaternions and
explicit discrete tracks use different interpolation. Scalar `rotation`/`skew`
paths and angular interpolation modes take the shortest arc. Quaternion tracks
use spherical interpolation. Discrete cross-fades select the destination at
weight 0.5; their within-clip sampling remains step based. Methods fire only on
the incoming clip. Reverse, loop and section traversal reuse the bounded player
event walker. A callback that starts/stops/seeks playback interrupts the old walk.

## State machines and blend spaces

```js
const motion = new AnimationNodeBlendSpace1D();
motion.add_blend_point('idle', 0);
motion.add_blend_point('run', 1);
const graph = new AnimationNodeStateMachine();
graph.add_node('motion', motion);
graph.add_node('attack', new AnimationNodeAnimation('attack'));
graph.add_transition('motion', 'attack', new AnimationNodeStateMachineTransition(0.08));
const recover = new AnimationNodeStateMachineTransition(0.14);
recover.switch_mode = AnimationNodeStateMachineTransition.SWITCH_MODE_AT_END;
recover.advance_mode = AnimationNodeStateMachineTransition.ADVANCE_MODE_AUTO;
graph.add_transition('attack', 'motion', recover);
const tree = root.add_child(new AnimationTree(player));
tree.tree_root = graph;
tree.set('parameters/motion/blend_position', 0.7);
tree.playback.start('motion');
tree.playback.travel('attack');
```

A tree claims one player's automatic timeline while active, so a frame cannot
advance both systems. Do not call the controlled player's `advance` manually.
Set `process_callback = AnimationTree.ANIMATION_PROCESS_MANUAL` before using manual
`tree.advance(dt)`; otherwise the scene updates it once. Physics and idle modes
are available. `active = false` pauses the tree and releases ownership. The
player remains paused until explicitly played. `playback.stop()` stops, releases
ownership and disables automatic restart. `playback.start(name,false)` resumes
the saved state time. Normal start resets it. Freeing/removing the tree releases
ownership and clears retained poses when freed.

`travel` uses the shortest enabled graph route. No route teleports to the target.
The `reset_on_teleport` argument controls that fallback. The remaining route is
available from `get_travel_path()`. Each routed/automatic transition is considered
at frame entry and after timeline advancement; very large steps are not a
subframe simulation of a chain of states. `switch_mode` selects immediate,
normalized-time sync or wait-until-end. `reset=false` resumes a state's saved
clock. `advance_condition='grounded'` checks
`parameters/conditions/grounded === true`. Smaller `priority` wins equal choices.
Automatic cycles must be designed to progress across frames.

A 1D blend space linearly combines adjacent points and clamps outside endpoints.
A 2D space uses barycentric weights inside declared triangles and the closest
triangle edge outside them. With no triangles, up to 16 points are searched for
an enclosing triangle; collinear points fall back to nearest segments. Add
explicit triangles for larger spaces (maximum 32 points). 1D has at most 64
points. Duplicate positions, zero-area triangles and invalid indices fail.
Nested spaces use their own `blend_position`; the tree parameter sets the
outer space position. State node clip speeds must be positive. Scalar playback
can still run backwards through AnimationPlayer.

A state's clip clocks start together and loop independently. Duration is the
longest contributing clip duration after speed adjustment. The largest-weight
clip owns events; equal weights keep insertion order. Changing dominant clips
does not replay earlier keys. Fade sources never emit methods. Event intervals
are bounded to 511 segments per advance, as with the original player. Continuous
poses can blend several clips while methods remain one logical action.

## Skeletons, IK and meshes

Build a hierarchy of `Bone2D` under `Skeleton2D`; other ancestors inside it must
be Node2D. `capture_rest()` stores local bind transforms. `get_pose()` returns
local offsets relative to rest, and `set_pose(poses,weight)` blends those offsets.
Animate ordinary bone `rotation`, `position`, `scale` properties through clip
paths. `reset_pose()` restores rest. Nested skeletons have separate bone lists.
`get_bone_global_pose/rest` return skeleton-local transforms despite the naming;
`Bone2D.get_endpoint` returns world space. Returned rest transforms are copies.

`SkeletonModification2DTwoBoneIK(upper,lower,target)` solves a direct two-bone
chain. References can be bones, indices or unique bone names; a target is a
world-space Vector2 or Node2D. Set `flip_bend_direction` and `strength` as needed.
`execute(skeleton)` returns whether the target lies in reach. Outside targets
clamp to reach. Zero-length links return false without writing the pose.
A coincident target remains finite. Nonuniform, reflected, skewed and singular
transforms fail explicitly; use uniform positive scales on the entire chain.
`enabled=false` is inert. Add a modification to the skeleton for automatic idle
updates; skeleton priority 100 makes these run after default animation priority.
Manual animation must advance before manually executing IK. There are no joint
angle limits, collision constraints or stretch in this solver.

```js
const skin = new Skin2D().bind(skeleton);
skin.set_vertex_weights(0, [{ bone: 0, weight: 0.25 }, { bone: 1, weight: 0.75 }]);
mesh.skeleton = skeleton;
mesh.skin = skin;
mesh.set_mesh(verticesInSkeletonBindSpace, triangleIndices);
```

Skin bind matrices are inverse skeleton-space rest transforms. Moving the entire
skeleton does not deform its local shape. Each vertex supports up to 16
influences; duplicate influences merge, positive weights normalize, zero/empty
weights preserve the vertex. Negative, nonfinite and unknown-bone weights fail.
Mesh coordinates are converted from skeleton space to mesh space exactly once.
Drawing uses deformed solid-color triangles through Canvas 2D. Per-triangle
colors provide faceted artwork without image distortion. Geometry is bounded to
65,536 vertices and 65,536 triangles. No textured UVs, GPU palettes, automatic
weight painting, mesh import or editor is supplied. Rebind/rebuild weights if the
bone hierarchy changes. `clear()` releases a skin; meshes release their geometry
on free. A Skin2D may be shared, so freeing a mesh does not clear it implicitly.

## Kinetic Bloom

`mini-games/examples-next/kinetic-bloom` is an original single-run action sample,
not a level campaign. First input starts a 45-second run. Movement controls
spacing; an attack's method key delivers the hit only at blade contact. Initial
slow enemies teach reach. Shells introduced at 12 seconds require a second cut
and retreat. Mixed speeds at 27 seconds require selecting the next safe opening.
Three hits end the run. Each cleared bloom is exactly 100 points. The sample
uses a weighted cape, state recovery, six-language rules and keyboard/touch
controls. Closing abandons partial progress; reopening or replay starts fresh.
The host owns menu, finish, replay and sharing. No alternative result overlay.

All artwork is procedural. Reduced motion preserves input, hit outcomes and
attack poses while removing idle sway, enemy bob and flashing.

## Regression and play checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/animation.test.mjs scripts/mini-games/sdk-next/bloom.test.mjs scripts/mini-games/sdk-next/skeleton.test.mjs
```

Assertions include moving fades, interruption, pause, queue crossings, short-clip
fade tails, pair durations, missing tracks, value kinds, curves, incoming-only
events, reverse/loop callbacks, blend weights, graph routes and conditions,
state resume, timeline ownership, rest hierarchies, IK reach and invalid input,
normalized skin weights, bind transforms, mesh coordinates and terminal scoring.

- Inspect the first frame and trigger run → cut → hit → recovery using normal
  input. The cut must deliver damage once at its method key; a hit must interrupt
  it without replaying the canceled attack.
- End once at zero and once with points, then replay and pause/resume. Score,
  enemy state and held input must not carry into a new round.
- Check short, tall and landscape layouts on iOS, Android and Web/Desktop.
  Inspect touch coordinates, safe areas, keyboard releases and cancellation.
- Check shell readability, reduced motion and resource disposal. Use actual
  devices for physical input and performance checks; numerical assertions do
  not measure those properties.

## Named sprite libraries

`SpriteLibrary2D` is an opt-in SDK 1.4/runtime 5 resource helper. It combines
round-scoped `ResourceLoader` image caching with `AtlasTexture`, `SpriteFrames`
and Canvas drawing. Game-specific images, crop coordinates and frame sequences
stay in the game's manifest. The module does no work until constructed.

For a matching-card game, put an original three-face sheet in `assets/cards.png`:

```js
const { SpriteLibrary2D } = require('../../sdk/1.4/godot');
const cards = new SpriteLibrary2D(wx, {
  cards: {
    path: 'assets/cards.png', design_width: 192,
    regions: SpriteLibrary2D.row([0, 64, 128], 0, 64, 64),
    animations: { reveal: { frames: [0, 1, 2], fps: 12, loop: false } },
  },
});
const ready = await cards.loaded;
if (ready) {
  cards.draw(ctx, cards.get_regions('cards')[0], 12, 20, 32, 32, false, 0, [0, 0]);
  cards.draw_frame(ctx, 'cards', 'reveal', frameIndex, 96, 36, 32);
}
```

Advance `frameIndex` from the game's own animation clock. The library does not
install a scene callback, input handler or clock. Call `cards.dispose()` when the
round closes. It does not own the supplied context or another subsystem's images.

Each named sheet is a local PNG/JPEG/WebP path, or an object with `path`, optional
`design_width`, `regions` and `animations`. Regions are `[x,y,width,height]` tuples.
`SpriteLibrary2D.row(columns,y,width,height)` builds those tuples for a horizontal
row. Coordinates use design pixels when `design_width` is supplied; both axes
scale by actual image width / design width without rounding. Up to one physical
pixel beyond the image edge is accepted for independently rounded dimensions.
Larger overflows fail the load. Omitting the design width uses actual pixels.

Each animation has optional local `regions`, `frames`, `fps` and `loop`. Without
local regions, its indices select the sheet's shared regions. Without indices,
all of that animation's source regions are used in order. Repeated indices reuse
the same `AtlasTexture`, including across clips that use the sheet region bank.
Defaults are 5 fps and looping. `get_frames(sheet)` returns a `SpriteFrames` that
can also feed `AnimatedSprite2D`. Frame duration defaults to one unit.

- `images` maps sheet names to loaded host images. `get_texture(sheet)` returns
  a full-image atlas, or null before loading.
- `get_regions(sheet)` returns a stable borrowed array. It starts empty, fills
  after loading, and is cleared at disposal. Treat it as read-only.
- `ready` becomes true only after every sheet and clip is usable. `loaded` is a
  `Promise<boolean>`: true on initial readiness; false on a failed load or disposal
  before completion. It never rejects. Disposal after success clears `ready` but
  cannot change an already resolved promise. Inspect `warning` and `error` for
  load/cleanup failures. Invalid definitions throw before image I/O starts.
- A failure cancels other pending loads and clears partial results. There is no
  implicit retry. Create a new library to retry or start a new round.
- `dispose()` is idempotent. It releases the library's own loader, cancels
  pending work, clears borrowed arrays/frames/images and ignores late results.
  An image path used by several names is cached and released once per library.

`draw(ctx,texture,x,y,width,height?,flip?,rotation?,anchor?)` accepts an atlas,
image/canvas source or `ImageTexture`. Height defaults to the crop's aspect ratio.
The default anchor `[0.5,0.5]` centers the crop at `(x,y)`; `[0,0]` uses its top-left
corner. Rotation uses radians. Horizontal flip is applied before rotation, and
transformed draws always restore the context, including when `drawImage` throws.
The method is bound once, so `const {draw} = cards` keeps its instance.

`draw_frame(ctx,sheet,animation,index,...geometry)` uses the same geometry.
Looping clips wrap integer indices, including negative indices; nonlooping clips
clamp to their endpoints. Empty/missing animations, unavailable textures and
zero-size destinations draw nothing and return false. Successful draws return
true. Unknown sheet names and invalid geometry throw. The helper does not change
score, physics, input or native host state.

Limits are 96 named sheets, 4,096 region definitions, 256 animations and 4,096
frame indices per library. Design regions fit within 65,536 pixels per axis;
images fit within 16,384 per axis and 16,777,216 pixels each, with 67,108,864 total
unique decoded pixels per library. Animation speed is positive and at most
240 fps. Drawing coordinates are bounded to ±1e9; destination sizes to 1e6;
rotation to ±1e6 radians. Anchors are finite fractions in [0,1]. Local resource
paths and image load deadlines follow `ResourceLoader`. There is no texture
packing, weight painting, image transformation or implicit network fetch.

Foxfire Grove's `artwork.js` uses this helper for six named sheets, nine guardian
regions, nine relic regions and four parade rows. The source keeps the original
coordinates, `[0,1,2,1]` frame order, centered anchors and flip/rotation order.
Its `loaded` promise can be awaited before drawing; one shared artwork instance
can span campaign stages and must be disposed only when that session ends.

Focused regression sources are in:

```sh
node --test scripts/mini-games/sdk-next/spritelibrary.test.mjs
```

They include definition snapshots, shared frames, proportional rounding,
anchors/transform restoration, loading failure, cancellation, cross-round
isolation, a matching-card use case and the Grove artwork contract. For host
acceptance, inspect native/browser image dimensions, shared-stage lifetime,
load-error presentation and final-session resource release.
