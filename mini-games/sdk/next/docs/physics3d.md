# SDK 2.0: 3D physics and characters

This source adds pure JavaScript 3D physics for runtime 7. It shares `Vector3`,
`Quaternion`, `Basis`, `Transform3D` and `Node3D` with the selected renderer.
It needs no GPU, native physics engine, network, editor or external package.
The five logical modules are `shape3d`, `collision3d`, `body3d`, `joint3d` and
`physics3d`. Import public names through the versioned `godot` entry.

```js
const {
  Vector3, PhysicsWorld3D, StaticBody3D, RigidBody3D,
  CollisionShape3D, WorldBoundaryShape3D, SphereShape3D,
  PhysicsRayQueryParameters3D,
} = require('../../sdk/2.0/godot');
const world = new PhysicsWorld3D();
const floor = new StaticBody3D();
floor.add_child(new CollisionShape3D(new WorldBoundaryShape3D()));
world.add_body(floor);
const cargo = new RigidBody3D();
cargo.position = new Vector3(0, 2, 0);
cargo.add_child(new CollisionShape3D(new SphereShape3D(0.25)));
cargo.continuous_cd = true;
world.add_body(cargo);
world.step(1 / 60);
const query = PhysicsRayQueryParameters3D.create(new Vector3(0, 5, 0), new Vector3(0, -5, 0));
const hit = world.direct_space_state.intersect_ray(query);
world.dispose();
```

Add a `MeshInstance3D` as another child of each body to render it. Add the bodies
to a `Stage3D` hierarchy and explicitly register them with the world. The world
is a `Node`, not a renderer or a second scene tree. Its default `auto_step=false`
requires one explicit `step(delta)` from the scene's physics callback. Alternatively,
add the world to the tree and set `auto_step=true`; then omit manual stepping.
Do not do both. Characters move explicitly once per physics callback; world
stepping does not apply character gravity or move characters a second time.

## Shapes and transforms

- `SphereShape3D(radius)` defaults to 0.5.
- `BoxShape3D(size)` defaults to `(1,1,1)` and uses oriented box collision.
- `CapsuleShape3D(radius,height)` defaults to `(0.5,2)`. Height includes the
  hemispheres; the cylinder follows local Y. Height must be at least 2 × radius.
- `WorldBoundaryShape3D(normal,d)` is the solid half-space `normal·p ≤ d`.
  Its default is the ground `y=0` with an upward surface normal. Rotate a static
  body's boundary or box to make an actual 3D slope.

Dimensions must be positive and finite. Collision transforms must be finite,
non-singular and orthogonal. Boxes accept nonuniform scale. Round shapes require
uniform scale. Shear is rejected. A rigid body cannot contain an infinite plane.
CollisionShape3D children may be nested below ordinary nodes; nested bodies own
separate shapes. Disabled, queued and freed shapes do not participate. Shape
nodes and bodies retain normal Node3D parenting, global transforms and top_level.
No triangle-mesh, heightfield, cylinder or concave physics shapes are provided.

The narrow phase uses segment distances for round shapes, segment/OBB closest
points, box separating axes and transformed plane support. Box/box and box/plane
manifolds include multiple support contacts. Capsule/plane contacts include both
endpoints when parallel. Queries and rendering use actual X, Y and Z coordinates.

## Rigid bodies

`mass`, `linear_velocity`, `angular_velocity`, `gravity_scale`, `linear_damp`,
`angular_damp`, `freeze`, `lock_rotation`, `continuous_cd`, `can_sleep` and
`sleeping` control the body. Rotation integrates in world space through the
shared transform implementation. `apply_impulse`, `apply_force`, torque variants
and central variants are available. The optional position parameter is a world
space offset from the body's origin, matching the lever arm used for torque.
Call `apply_force` once per rendered update before `step`: it applies to every
fixed substep in that update and clears only when at least one substep ran.
`constant_force` and `constant_torque` persist. Assign velocities or call
`wake_up()` after editing a sleeping body's state.

`PhysicsMaterial3D(friction=0.7,bounce=0)` supplies Coulomb friction and restitution.
Pair friction is the geometric mean; bounce is the larger restitution. Very small
normal speeds use an inelastic response to reduce resting jitter. Normal and
vector friction impulses accumulate across solver iterations and warm-start
nearby contacts in the next substep. Positional correction is separate from
velocity restitution. `StaticBody3D.constant_linear_velocity` and
`constant_angular_velocity` describe contact surface velocity; they do not move
its transform automatically.

A single sphere and aligned box have their usual mass inertia. Capsule inertia
uses a cylinder-length plus spherical approximation. Multiple shapes receive
an equal mass share; their oriented inertia and parallel-axis offsets are
accumulated into a diagonal tensor in body space. Cross-axis tensor terms and
an automatic displaced center of mass are not modeled. Set a positive `inertia`
component to replace that computed principal component. This is a small-game
solver, not native Godot physics or an engineering simulator.

Contact-connected rigid bodies sleep together after 0.6 s below default speed
thresholds. Active motors, applied forces and constant forces prevent sleep.
New bodies, removed supports and externally moved body transforms wake the
world. An active rigid contact wakes its sleeping neighbor. Directly changing
only a shape child or removing only a shape does not automatically wake the
world: call `wake_up()` on affected bodies. Body contact signals require
`contact_monitor=true`; `get_colliding_bodies()` reports the latest fixed step.

## Characters and areas

Set a `CharacterBody3D.velocity` and call `move_and_slide(delta)` once. Apply
gravity in the scene before that call. `up_direction`, `floor_max_angle`,
`floor_snap_length`, `floor_stop_on_slope`, `safe_margin` and `max_slides` tune it.
The default slope limit is 45 degrees. The call recovers overlaps, sweeps each
shape, records contacts and slides remaining motion along contact planes.
`is_on_floor/wall/ceiling`, `get_floor_normal`, `get_floor_angle`, slide collision
accessors, `get_real_velocity` and `get_position_delta` report the last move.
Snap retains a previously established floor when descending; it never cancels
an upward jump. There is no automatic stair climb, step-up, platform following,
character impulse pushing or built-in jump motor. A character is infinite mass
for rigid contact response. `move_and_collide(motion,test_only,margin)` and
`test_move(from,motion,collision,margin)` support lower-level motion; test-only
calls restore the full transform, including parent-relative coordinates.

`Area3D` has monitoring/monitorable flags and body/area entered/exited signals.
Its mask is directional: a matching target need not include the area in its own
mask. Area shapes do not generate physical impulses. Overlaps update on fixed
steps, once per target even with compound shapes. Removal clears references and
emits exit signals. Monitor callbacks may remove a body or clear the world.

## Filtering and queries

Bodies have uint32 layers and masks with one-based bit helpers for layers 1–32.
Physical contact requires both masks to select the opposite layer. Body collision
exceptions and joint collision exclusions also apply to body motion and CCD.
Queries select target layers with their own mask and explicit excluded objects;
they do not inherit a querying body's mask. Query areas are opt-in.

- `PhysicsRayQueryParameters3D.create(from,to,mask,exclude)` describes a finite
  segment. `intersect_ray` returns the closest `{collider,shape,position,normal,
  fraction}` or `{}`. A start inside a finite shape is skipped by default;
  `hit_from_inside=true` returns fraction zero and a zero normal.
- `PhysicsShapeQueryParameters3D` stores shape, transform, motion, margin, mask,
  excludes and body/area flags. `intersect_shape(q,max_results)` returns bounded
  overlap results; `get_rest_info(q)` returns the first overlap and surface
  velocity. These ignore `motion` and are not a nearest-surface query.
- `cast_motion(q)` returns `[safeFraction,unsafeFraction]`, or `[1,1]` on no hit.
  It uses bounded conservative advancement, including capsule and oriented box
  motion. Exhausting advancement stops conservatively instead of tunneling.
  Starting overlap reports fraction zero. Tangent or separating near-touch
  movement is allowed.

`continuous_cd=true` sweeps rigid translation against filtered body shapes,
accounts for linear target motion, clamps at the first time of impact and
applies an impact impulse. It discards the remaining time of that body's motion
for the substep. It does not sweep rotation, solve multiple ordered impacts in
one substep or predict another body's acceleration. Fast spinning long objects,
very high mass ratios, dense deep overlaps and extreme stacks are outside the
solver's precision scope.

## Joints, budgets and cleanup

Construct `PinJoint3D(a,b)`, `DistanceJoint3D(a,b)` or `HingeJoint3D(a,b)` with
registered bodies, then call `world.add_joint(joint)`. Null B anchors to
`world_anchor`. Local anchors are transformed with the respective bodies.
Pin locks the anchor positions. Distance uses `length`, optional min/max limits,
and optional `stiffness`/`damping` softness. Hinge adds local axes, world axis and
reference, alignment, angular limits and a velocity motor with maximum torque.
Joint constraints solve with the same velocity iterations as contacts. `bias`,
`max_force`, `break_force`, `enabled`, `broken` and
`exclude_nodes_from_collision` control their behavior. Distance springs use a
soft constraint approximation; no native RID, node-path lookup, slider or
six-degree-of-freedom joints are supplied. Configure before stepping and wake
bodies explicitly after editing an idle joint.

Default limits are 128 bodies, 512 shapes, 32768 examined pairs, 4096 manifold
points and 128 joints. The limits are configurable within hard maxima. Fixed
steps default to 1/60 s, 8 substeps per call, 12 velocity iterations and 4
position iterations. Frame debt beyond the substep budget is dropped and counted
in `stats.dropped_time`; an app returning from suspension does not simulate a
long catch-up. Pair/shape/contact overflow throws; it never silently skips
collisions. Queries and body motion have bounded shape/pair/iteration counts.
This is an all-pairs small-world broad phase, not a large-world spatial index.
An exception during a step can leave partial motion; treat it as a failed round,
reduce the scene budget and reset rather than continuing that step.

`remove_body` also removes connected joints, contact cache and references held
by other bodies. Leaving the scene or freeing a body unregisters it. `clear()`
detaches every body/joint but preserves reusable nodes and user signal handlers.
`dispose()` also rejects future simulation/queries/additions. Free the scene
nodes through normal tree ownership after disposing a manually owned world.

## Tilt Harbor

`mini-games/examples-next/tilt-harbor` is an original three-pier teaching slice.
Its timber pier tilts in 3D while gravity rolls the cargo. A perspective camera,
colored low-poly meshes, actual box/sphere/ramp collisions and Area3D docking run
through the pre-existing Canvas Stage3D path. No GPU or imported art is needed.
The drag pad keeps the scene visible; release levels the pier but preserves
momentum. Each pier earns exactly 300 points on completion. Retry resets the
current pier, preventing score farming. Standard host finish accepts zero and
is guarded against duplicate completion. No custom score/share sheet, level
select or skip is added. Only contiguous completed piers are saved; local
storage failure falls back to an unsaved local round. Rules and UI have all six
locales. See the example README for progression and play checks.

## Regression and device checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/physics3d.test.mjs scripts/mini-games/sdk-next/tilt-harbor.test.mjs
```

Assertions include fixed-step debt, parent transforms, nearest ray hits, layer
32, capsules, oriented boxes, casts/tangency, inertia/torque, bounce/friction,
stack sleep, support removal, thin-wall CCD, impulse transfer, character
sliding, penetrations, areas, constraints, motors, limits and budget rejection.
Load the modules through `next/godot.js` to preserve the shared `Node3D` identity.

On iOS, Android and Web/Desktop, check the sample's drag direction, release
braking, all three routes, failed-pier retry, contiguous saves, pause/resume and
standard End/replay. Check zero and partial scores, repeated End taps and one
final result. Exercise runtime 7 selection and unavailable-GPU fallback.
Numerical fixtures do not measure touch playability or physical-device frame
cost. See the example README for route and scoring checks.
