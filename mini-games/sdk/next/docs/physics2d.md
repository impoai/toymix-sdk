# SDK 1.5: 2D worlds

Dynamics, constraints, terrain and navigation require SDK 1.5/runtime 6 or later. The `physics`, `board` and `navigation` modules retain their SDK 1.2 exports. Import them through the exact versioned entry so physics bodies, queries and scene systems share the same class identities.

## A hanging platform

```js
const {
  Vector2, Node2D, RigidBody2D, RectangleShape2D,
  RopeJoint2D, PhysicsWorld2D, scene,
} = require('../../sdk/1.5/godot');
exports.create = scene(class Ferry extends Node2D {
  _ready() {
    PhysicsWorld2D.for_node(this).gravity = new Vector2(0, 320);
    const body = this.add_child(new RigidBody2D(new RectangleShape2D(new Vector2(80, 12))));
    body.position = new Vector2(180, 250);
    this.add_child(new RopeJoint2D(null, body, new Vector2(180, 70), body.position, 180));
    body.apply_impulse(new Vector2(70, 0), new Vector2(0, -6));
  }
});
```

`apply_impulse`, `apply_force` and `add_constant_force` receive a **world-space offset from the body origin**, not a local point and not an absolute world position. The moment arm is measured relative to `center_of_mass` (a local offset). A central impulse has no angular effect. `inertia = 0` computes compound inertia from the current enabled shapes; a positive value overrides it. Circle and convex polygon moments include offset and scale. Rounded segments/capsules use their bounding rectangle approximation. A body without enabled shapes uses a unit moment per mass. Locking rotation suppresses angular integration and torque impulses.

`PhysicsWorld2D.for_node(node)` returns the existing scene space and ray/point queries. Gravity and solver settings are per scene. The system advances once after node physics callbacks and before area monitoring. Rigid bodies do not independently integrate a second time. Existing character sweeps, masks, collision exceptions, one-way shapes and swept sensor paths use the same body identities. Ray casts updated in node callbacks observe the transforms at that point; explicitly refresh a ray after the world step when current dynamic poses are needed.

The solver has a sweep-and-prune broadphase, convex swept translation, up to two face contact points, accumulated normal/tangent impulses, warm starting and penetration correction. The velocity solver includes angular velocity, effective inertia, geometric-mean friction and restitution. Small impacts use zero restitution. Bodies below linear/angular thresholds sleep after the quiet interval; explicit forces/impulses and sufficiently strong contacts wake them. A sleeping body is stationary until woken.

Defaults are 12 velocity iterations, 4 position iterations, 8 substeps at 1/120 s and 16 CCD events per substep. Caps: 256 physics bodies including statics, 16 enabled shapes per body, 32768 candidate shape pairs, 4096 contact points, 128 joints. Candidate scanning also has a limit of eight times the pair budget. Settings have hard upper bounds and invalid budgets fail with RangeError. `stats` reports peaks, CCD events and dropped time. Long frames drop simulation time beyond the configured substep budget. Exhausting CCD events holds the remaining movement for that substep. Translational CCD handles moving pairs and thin walls; rotating shapes use substeps, not an exact angular time-of-impact solver. Do not use this as a machinery or engineering simulator. Convex shape and uniform-scale round-shape restrictions remain.

## Constraints

Add each joint as a scene node. Both non-null body references must belong to that scene; null anchors are fixed world coordinates. Constructor anchors are world positions and are converted to the attached body's local coordinates. Later edits to `anchor_a`, `anchor_b`, `groove_start` and `groove_end` use those stored local coordinates, or world coordinates for a null body.

- `PinJoint2D(a,b,anchor)` constrains a shared anchor, with optional angular bounds and a torque-limited angular motor. Limits are relative to the constructor's reference angle.
- `DampedSpringJoint2D(a,b,pa,pb)` exposes `rest_length`, `stiffness` and `damping`. Its implicit damping step is bounded for stiff settings.
- `RopeJoint2D(a,b,pa,pb,length)` only limits maximum length. Slack rope does not push.
- `GrooveJoint2D(a,b,start,end,pb)` constrains the second anchor to the first body's finite rail.

`enabled` controls solving. `disable_collision=true` filters the connected pair while the joint is active. Disabling, removing or freeing a joint restores ordinary collision without altering user collision exceptions. Freed or detached bodies invalidate their joints. Joint and solver resources follow scene disposal. Invalid motor, anchor, force-state and material values fail before solving; there is no break-force/destruction API or general articulated-body solver.

## Terrain and patterns

`TileMapLayer` retains sparse atlas/callback rendering. Add `set_tile_data(source,atlas,{collision,walkable,navigation_cost,custom_data},alternative)` for per-tile metadata. Cells without assigned tile data default to walkable and noncolliding; absent cells are not walkable when synchronized to navigation. Costs are finite and at least one. Returned TileData/custom data are snapshots; call `set_tile_data` to change live state.

Define terrain variants with `define_terrain(set,terrain,[{mask,source,atlas,alternative}])`. Cardinal neighbor bits are N=1, E=2, S=4, W=8. `set_cells_terrain_connect` selects exact-mask variants and repairs adjacent cells; missing variants use mask zero, then the first variant. This is a rectangular four-neighbor terrain set, not Godot's eight-neighbor Wang-tile matcher. Negative terrain erasure uses `erase_cell`. `get_pattern(cells)` normalizes the selection to its minimum coordinate, and `set_pattern(origin,pattern)` stamps independent copies with terrain metadata.

`create_collision_body()` adds/rebuilds a child container of merged full-cell static rectangles. It returns the container, not a single rigid body. Later tile changes rebuild it on the next physics callback. The merge preserves holes. At most 256 merged rectangles are allowed and count toward the scene body budget. There is no custom tile polygon or per-cell dynamic rigid body. Moving/rotating the tile layer transforms its static rectangles normally. A layer/pattern holds at most 65536 cells. Rebuilds are explicit opt-in; do not build terrain collision for purely visual maps.

## Dynamic paths and crowds

```js
const {
  Vector2, Rect2i, NavigationMap2D, NavigationAgent2D,
} = require('../../sdk/1.5/godot');
const map = new NavigationMap2D(new Rect2i(0, 0, 20, 12), new Vector2(16, 16), new Vector2(8, 8));
const agent = actor.add_child(new NavigationAgent2D(map));
agent.target_position = new Vector2(280, 120);
agent.velocity_computed.connect((safe) => { actor.velocity = safe; });
```

The map offset is the world center of cell (0,0). The example assumes the caller has created `actor`, and moves it in its own physics callback. For CharacterBody2D assign its velocity and call `move_and_slide()`. `NavigationAgent2D` never moves its parent; its position is its Node2D parent's world position. Safe velocity is computed after physics, so a consumer ordinarily uses it on the next physics tick.

`set_cell(id,{walkable,cost})` changes base terrain. `set_obstacle(key,cells)` and `remove_obstacle(key)` update bounded dynamic blocker sets. Overlapping blockers reference-count each cell. Removing a blocker preserves base solids. The map version changes only when state changes; agents invalidate their routes on that version or a map swap. Use these methods rather than mutating `map.grid` directly. AStar2D and AStarGrid2D remain available with their original exports. New maps use a cardinal weighted grid and at most 16384 cells; obstacle sets are capped at 128, with 4096 cell references per set. There is no navmesh, hierarchical pathfinding or asynchronous search. Replanning is synchronous and bounded by that grid size. A target outside the map, a blocked start/target or an unreachable target produces an empty route. Agents remain stopped until a later map change permits a route. `is_navigation_finished()` includes this no-route state; `is_target_reached()` distinguishes actual arrival.

`tiles.sync_navigation(map)` populates matching cell IDs and subscribes to tile changes. Configure the map cell centers to the tile layer's world centers yourself; the helper does not apply a rotated/skewed grid transform. Call the returned unsubscribe function when a long-lived map outlives the tiles. Original 1.2 map-to-local and cell selection conventions remain intact.

Automatic avoidance groups agents by map within their scene. The deterministic solver uses spatial bins, at most 32 neighbors (12 by default), 74 candidate velocities and a bounded look-ahead segment check. It emits one `velocity_computed` event per active agent per scene tick. Use `set_velocity` to supply a preferred velocity for the next solve; otherwise the path supplies it. `NavigationCrowd2D.solve(agents,dt)` is available for caller-owned crowds. Never manually solve agents also attached to an automatically updated scene. The limit is 256 agents per map solve. Avoidance reduces predicted overlap; it is a sampled reciprocal steering method, not a collision-proof ORCA implementation. Resolve physical contact with CharacterBody2D when collision-free motion matters. Tile obstacles are point-sampled; add radius clearance to authored blocked cells for wide characters. Dense bottlenecks can stop until traffic clears. Path search, bins and candidate counts are bounded, but worst-case work still scales with the number of agents that need a fresh route.

## Rope Ferry and River Path

`examples-next/rope-ferry` is one 75-second round: move the suspended deck, release early to brake and hold the cargo at alternating docks. Three increasingly heavy/off-center loads require balancing momentum and torque. The third delivery ends automatically; a dropped crate or timeout ends with the earned score. The End button supports an immediate zero-score round. `examples-next/river-path` is one 48-second round: open one of two crossings for six river mice, then switch around a periodic log while the flock replans and steers. Six deliveries end the round. Both are new SDK 1.5 projects with six languages, programmatic original art, reduced-motion decoration, host result/restart controls and no campaign/level selection. Neither writes persistent progress; leaving and restarting starts a new round with zero deliveries. Both are short, replayable runs. No network, native privileges, external assets or sample downloads are required.

## Regression and play checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/physics.test.mjs scripts/mini-games/sdk-next/world.test.mjs scripts/mini-games/sdk-next/examples.test.mjs
```

Assertions include moments and impulses, force integration, moving-pair CCD,
thin walls, swept sensors, sleeping stacks, constraints, budgets, terrain
connections, pattern copies, merged collision holes, dynamic costs, overlapping
blockers, route invalidation, deterministic steering, locales and host scoring.
Numerical tolerances are recorded in the assertions.

- In Rope Ferry, steer both ways, release to brake, deliver all three loads and
  drop a crate. Check torque, rope slack and the dock's hold condition.
- In River Path, switch both gates during each log phase. Check that mice
  replan around the current blockers and resume when a crossing opens.
- For each game, pause/resume, cancel a pointer, End at zero, reach natural
  success/failure, repeat End and use host replay. Each round must submit only
  its earned score once and restart with zero deliveries.
- Check actual iOS, Android and Web/Desktop input, safe areas and frame cost.
  Tune feel parameters after inspecting numerical behavior; crowd steering
  does not guarantee collision-free motion in a dense bottleneck.
