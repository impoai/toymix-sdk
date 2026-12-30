# SDK 1.4 battle kit and original toy examples

These are original Toymix components. They use the existing scene, Signal, math
and GUI conventions. They do not port Godot combat code or add account, network,
wallet, publishing or native permission APIs.

## Rules and presentation

Use `HealthComponent`, `Cooldown`, `Targeting2D`, `StatusEffect`, `StatusStack`
and `WaveSpawner` as explicitly advanced rules. They do not register a global
loop or a SceneTree system. Their time units are seconds. Pause by stopping
advancement; reset a `FixedStepClock` at resume to discard partial input time.

```js
const { HealthComponent, Cooldown, WaveSpawner, StatusEffect, StatusStack } = require('../../sdk/1.4/godot');
const health = new HealthComponent(100);
const cast = new Cooldown(6);
const statuses = new StatusStack();
statuses.add(new StatusEffect('frost', {
  duration: 2, policy: 'stack', max_stacks: 3, modifiers: { speed: 0.8 },
}));
const waves = new WaveSpawner();
waves.spawned.connect((event) => {
  const enemy = spawnEnemy(event.kind);
  waves.track(enemy.id);
  enemy.health.depleted.once(() => waves.retire(enemy.id));
});
waves.start([{ at: 0, kind: 'walker' }, { at: 2, kind: 'charger' }]);
```

`WaveSpawner.completed` means all scheduled events were dispatched. `cleared`
means all dispatched actors tracked by the caller were retired as well. Track
actors synchronously in the spawned listener. `start` resets the prior schedule.
Stable schedule ties preserve declaration order. No scene object is created by
the spawner.

`StatusEffect` definitions are immutable. A refresh keeps the stack count and
periodic phase but resets duration; replace starts at one stack with a fresh
phase; stack adds one capped stack and resets duration. Modifiers multiply per
stack. `ticked(id, stacks, source, count)` batches periodic ticks for a long step;
the listener applies the count. It never invokes damage or callbacks from a
serialized effect definition. The collection supports one active entry per id,
with a shared expiry for its stack. Independent per-stack expiry is not offered.

`Targeting2D` accepts plain x/y records, records with position, and Node2D global
positions. Range is inclusive. Equal priorities retain input order. The swept
segment query returns the first circle-entry fraction, zero when already inside,
or null on a miss.

Use `HealthBar2D.bind(health)` and `AbilityButton.bind(cooldown)` for presentation.
An ability button emits `activated` but leaves cooldown consumption to the rule.
Both detach listeners when freed or removed from the tree. Rebind after moving
one to a different tree. `UpgradePanel` creates SDK `Button` nodes from translated labels. `choose` locks before an apply callback, charges
once, and refunds on false or throw. An apply callback must not partially mutate
rules before returning false or throwing. It is an in-memory game wallet, not a
real-money balance. Refresh options for the next selection.

`Projectile2D.launch(position, velocity, lifetime)` uses world coordinates. Its
swept-circle hit query sorts by entry time, prevents repeated hits on the same
object, supports a bounded lifetime, optional homing and a pierce count. Supply
`targets` and `predicate`, then let SceneTree advance it. For a separate rules
loop set `auto_process = false` and call `advance(dt, targets)` once. Rendering
is the caller's responsibility. Free projectiles at round disposal. There is no
rigid-body collision response, terrain query or target-leading solver here.

Feedback remains optional. Connect `health.damaged`, `projectile.hit`,
`wave.spawned/cleared` or `upgrade.chosen` to `HitFeedback2D`, sound, reward
or hit-stop components. Do not advance a feedback node manually after adding it
to the tree. Lantern Guard demonstrates the scene-owned hit marker and the
host's sound preference, with reduced-motion stationary markers.

`CampaignProgress` accepts only contiguous stage wins, copies save records, and
allows only the next stage to clear. It does not provide stage selection.
`RoundScore` freezes a bounded integer at the first finish, including zero.
Its caller forwards to the existing host finish path. No new result or share
screen is provided.

## Complete examples

- `mini-games/examples-next/lantern-guard/`: six sequential action watches,
  original procedural courtyard, lantern keeper and masks. Left and right
  `VirtualJoystick2D` nodes capture separate touch identifiers. WASD moves, arrows aim/fire, Space pulses, Enter starts
  or retries, and 1/2/3 selects a between-watch gift. Input and simulation are
  independent. The pure model uses all battle rules; the scene uses HealthBar2D,
  AbilityButton and UpgradePanel. Each watch has a new decision documented in
  its README. All six locales include first action, rules, enemy warnings and
  controls. It is a finite action run, not fifty short repeated puzzle levels.
- `mini-games/examples-next/foxfire-grove/`: an independent version of our own
  Foxfire Pass. The three maps, twelve waves, bridge, prices, enemy strengths,
  score rules and six-language copy are retained. New storage id prevents a
  collision with old progress. Rules now use health, status, cooldown, stable
  targeting and wave components; fixed-step simulation handles variable frame
  rates. Six identical owned WebP sheets live under assets/, rather than JSON
  data URLs. `foxfire-art.mjs` reproduces that static asset extraction from
  the preserved original. The original example and shipped packages are not
  edited. The field art and cinematic outcome panel remain original assets.

Both use `sdk: 1.4`, `minRuntime: 5`, local table layout and existing player.json
metadata. The versioned packer links modules and local assets; the table host
adapts multi-touch and keyboard events. Client hosts enforce the declared SDK
and runtime before loading the pack.

## Bounded launch tuning

Use the opt-in `read_tuning(source, defaults, schema)` helper for bounded launch
settings. Available since 1.4 in the `tuning` module, it does nothing on import.
Source is an injected getExtConfigSync host or a plain custom settings record.
It returns a fresh record with the same numeric keys as defaults, without
mutating source, defaults or schema.

```js
const { read_tuning } = require('../../sdk/1.4/godot');
exports.tuning = { rate: 1, margin: 16 };
const settings = read_tuning(wx, exports.tuning, {
  rate: { min: 0.5, max: 2, step: 0.25, rounding: true },
  margin: { min: 0, max: 48, step: 8 },
});
```

This can configure a non-tower image viewer: rate controls an authored animation
and margin controls framing. The same schema can read plain custom values with
`read_tuning({ rate: 1.25, margin: 24 }, exports.tuning, schema)`. The helper has
no toy-specific keys, UI, networking, persistence or presets.

Each schema key defines min/max/step. Strict grids reject non-finite values,
strings, off-step values and out-of-range numbers. `rounding: true` admits only
16 scaled machine-epsilon aliases of a grid point, including endpoint noise;
it returns the canonical decimal value. Integer controls do not opt into
rounding, preserving strict previous behavior. Missing or invalid settings
retain the matching source default independently per key. Only own tuning data
properties are read; inherited values and accessors are ignored. Host lookup
errors fall back safely. Reserved keys cannot change prototypes.

Author mistakes throw before reading the host: require 1–64 matching keys,
finite ordered ranges and positive steps, a default on each grid, at most fifteen
decimal places, safely representable scaled integers and at most one billion
steps. A final partial interval is allowed; only grid points at or below max
are accepted. This is a decimal parameter reader, not a formula evaluator.
Types preserve authored keys and return numbers without literal-value narrowing.
Focused new assertions live in tuning.test.mjs and round.test.mjs, awaiting the
single integrated tester.

Each play.js declares exactly one standalone flat `exports.tuning = { ... };`,
then reads an optional object from `wx.getExtConfigSync().tuning`. A finite numeric
setting must lie within the inclusive range and on its step. Strings, arrays,
non-finite numbers, off-step or out-of-range values and missing configuration
retain the source preset. No numeric coercion or silent clamping is used.

| Example | Label | Key | Default | Minimum | Maximum | Step | Unit | First preset |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| lantern-guard | Shot cooldown | cooldown | 400 | 200 | 600 | 50 | ms | 300 |
| foxfire-grove | Spell cooldown | cooldown | 14 | 8 | 20 | 1 | s | 10 |
| foxfire-grove | Fire radius | fireRadius | 56 | 40 | 80 | 1 | logical px | 56 |
| foxfire-grove | Enemy strength | strength | 1 | 0.5 | 1.5 | 0.05 | multiplier | 1 |

LanternBattle receives the setting on every watch/retry, converts milliseconds
into seconds, then applies existing quick-hands gifts. Its six-second pulse does
not change. Grove Defense receives the chosen seconds for Cooldown and
skillTicks, so both spell casting and HUD reflect the setting. Grove accepts
fireRadius and strength independently, applying them to the existing spell
radius and enemy health multiplier. Their source defaults stay 56 and 1.
Strength grid validation tolerates only floating-point rounding noise, with
absolute error at most `16 * Number.EPSILON * max(1, abs(input))` from the nearest
grid value; accepted aliases normalize to `(10 + stepIndex) / 20`. This also
normalizes rounding noise at the inclusive endpoints. True off-step or
out-of-range values retain the source preset. Maps, waves, damage formulas and
old Foxfire Pass are unchanged.

## Regression and play checks

Grove's entry supplies SpriteLibrary2D to artwork(api, host), AudioCueBank to
sound(host, game, AudioCueBank), and CanvasPainter2D to brush(context,
CanvasPainter2D). Only play.js imports the SDK. Sheet coordinates, cues, theme
and balance remain authored in the sample. Artwork exposes loaded as a
Promise<boolean>, ready/warning and dispose(). Await loaded in tests rather
than assuming cached images complete synchronously. The fixture uses all six
real sheet dimensions. Retry and the next pass retain shared session artwork
and cues; final tree disposal closes both, including pending loads or an unloaded
scene. Scene/manual menus forward cue pause/resume without resuming through an
existing manual pause. Host soundtrack ownership remains separate.
Grove explicitly opts into cue-context ownership because supported host factories
create a dedicated context for each call. Final disposal closes that context
exactly once; it does not close the host soundtrack. Other bank callers continue
to borrow by default and must opt in only with an equivalent factory guarantee.

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/components.test.mjs scripts/mini-games/sdk-next/games.test.mjs scripts/mini-games/sdk-next/round.test.mjs scripts/mini-games/sdk-next/tuning.test.mjs
```

The tests import `next/godot.js`; the scene fixture injects that SDK at the exact
1.4 import. Assertions include component boundaries, swept hits, disposal,
cooldowns, stacking, stable spawn/target order, single-use upgrades, zero and
repeated finish, contiguous saves, pause/resume, desktop move/aim, campaign
rules and extracted asset bytes. Tuning checks include shot cadence, spell
availability, retries, range endpoints, the strength grid, floating-point
aliases, radius hits, spawned health and malformed input. Deterministic input
fixtures provide reproducible cases; they do not measure human difficulty.

- In Lantern Guard, clear the first watch, retry a failed watch and resume
  after closing the toy mid-run. Check that only gifts and scores from
  consecutive cleared watches are restored.
- Clear the sixth watch. The courtyard should stay on screen. Open the ledger,
  return to the courtyard, then reopen the ledger and choose Finish. Check that
  repeated taps submit the score only once.
- Hold move and aim/fire independently. Cancel, hide/resume and rotate without
  preserving stale input. Check charge warnings, Pulse feedback and sound
  preferences.
- Compare the default and alternate tuning with the same map, health and
  movement settings. Both the actual rule timing and HUD must use the selected
  value after retry and after advancing to the next stage.
- Check six-language controls, portrait/landscape, image decode and the standard
  menu's End/replay/share on iOS, Android and Web/Desktop. End at zero, after
  points and with repeated taps; each round must submit one bounded score.
- Use physical devices for native touch, audio and platform sharing. Unit scene
  fixtures do not exercise those host services or establish visual quality.
