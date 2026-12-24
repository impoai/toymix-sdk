# Twin Tides: an original SDK 1.3 arcade sample

Source: `mini-games/examples-next/twin-tides/`. SDK 1.3, runtime 4, local arcade.
The game is one score run with nine rescue targets. Artwork consists of
original Canvas paths and gradients: a paper-sail skiff, warm floating lanterns,
coral reefs, sea urchins, water contours, a cone of light and responsive controls.
There are no downloaded images or external dependencies.

## Open the example

From the repository or extracted creator-kit root:

```sh
node scripts/mini-games/sdk-next/cli.mjs inspect mini-games/examples-next/twin-tides
node scripts/mini-games/sdk-next/cli.mjs preview mini-games/examples-next/twin-tides twin-tides.html --language en
```

Choose a new output path; the CLI does not overwrite existing files. Open the
HTML for local play and use the same source for native-player checks.

## First action and complete round

The first frame shows the skiff facing a lantern inside its gold light cone.
The left mint control steers; the right gold control points the lamp. The first
touch starts the standard arcade host and acts on the game immediately. A white
ring fills while a lantern is within 110 world units, unblocked by a reef and
inside the beam. A full ring rescues it for 100 points. A lantern is recognizable
without sound; light alignment, fill, pickup stars and hull hits are visual.

Rescue all nine lanterns to win. The run ends earlier at zero hearts or 72 tide
seconds. Winning adds 50 points for each remaining heart: the maximum is 1,050.
A non-winning round can end at zero. Pulse gives a 1.2-tide-second shield and
briefly faster charging, then needs five tide seconds to recharge. Urchin hits
cost one heart and provide a 1.8-second invulnerability window. Reefs block both
boat and lamp but do not take hearts.

`TwinTides` calls `g.finish(won)` once when the rules reach a terminal state. The
standard arcade host submits the score, including zero, and owns results, replay
and sharing. The game draws no result or sharing page. The standard menu can end
the round early. Its score is always the currently rescued lantern score; the
victory bonus is added only after all nine are rescued.

Pause keeps the simulation, lantern charge, hearts and pulse cooldown. It clears
touches, keys and the water destination. Resume never restores held input. Exit
abandons this short run; a new presentation or standard Retry always starts at
the same harbor with three hearts and the same launch tuning. No progression or
level selection is stored. The host retains its usual best score only.

## Equivalent controls

| Input | Move | Aim | Pulse |
| --- | --- | --- | --- |
| Two fingers | Left stick | Right stick with its own captured finger | Center button |
| One finger | Left stick, or tap/drag water to set a destination | Automatic nearest unblocked lantern | Center button after releasing the stick |
| Keyboard | WASD | Arrow keys; release to return to automatic light | Space |
| Mouse | Click intermediate destinations around reefs | Automatic light, or drag right stick while the boat follows the destination | Click center button |

Manual aim does not change boat direction. Releasing one stick does not release
the other. Water drags also claim only their own finger. A destination moves in
a straight line; there is no hidden pathfinder, so choose intermediate points
around a reef. One-thumb play has the same targets, scoring and ending as manual
aim. It does not require simultaneously holding Pulse and a stick.

The HUD uses AdaptiveHUD, real Label hot-zone/layout measurements, a SkillBar
cooldown button and two VirtualJoystick2D controls. The sample places Pulse in
the gap between the sticks. Safe areas drive the field, status, skill and
control positions. The standard arcade host fits the 360 × 480 logical stage
inside portrait or landscape safe content; its landscape player chrome remains
host-owned. The sample also lays out safely when a host directly changes the
logical viewport. Reduced motion freezes decorative water drift and skiff bob,
while preserving gameplay movement and readable feedback.

## Difficulty and replay

The nine targets are a fixed authored course. Replaying changes the player's
route and timing, not an unseen random layout. A short score run supports repeat
play through fewer hits, better route choices and use of a wider manual aim
window. Compare route choices and shield timing while keeping target geometry,
hearts and score fixed.

| Segment | Familiar action | New judgment | Visible clue | Typical mistake | A useful retry change |
| --- | --- | --- | --- | --- | --- |
| Lantern 1 | Point a lamp at the nearby lantern | Hold alignment until the ring fills | Gold cone and partial white ring | Turn away during charging | Leave the beam steady briefly |
| Lanterns 2–3 | Steer toward the light | Move inside range without sitting behind a reef | Beam ends behind the coral island; ring stops | Drive directly through the island | Choose a point above or below it first |
| Lanterns 4–6 | Illuminate around reefs | Plan a crossing while the first urchin moves sideways | Red spines and a horizontal wake | Follow the moving target into the crossing | Cross after the urchin passes; keep light on the target |
| Lanterns 7–9 | Combine steering and aiming | Choose one of two drifting targets and time a second crossing | Two visible rings and a second red urchin | Spend the shield on a safe part of the route | Save Pulse for the occupied crossing |

Route to check during play: warm the first lantern
without moving; go above the left reef for lantern 2; cross the upper water for
lantern 3; move along the left edge toward the lower target; wait for the upper
urchin or cross with Pulse; collect the next visible lantern from the clear side
of a reef; use the lower perimeter before crossing back for the last drifting
targets. Manual aim lets a moving skiff charge a lantern off its travel axis.

Representative failure: follow a lantern through the center of a reef, then
chase a moving lantern directly into the red crossing. The failed beam and
heart loss identify two separate causes. A retry can keep the same target order
and change only the crossing point or Pulse timing. A second route through the
opposite side of the reefs checks whether that judgment transfers. Compare both
routes during play rather than inferring difficulty from target count.

The most demanding transition is lantern 6 to 7: a second crossing becomes
active while two lanterns can drift at once. Keep target positions, hit radii,
hearts and score fixed when comparing speed 80 to 100. Lower speed gives more
real reaction time; raising it makes the same geometry and decisions faster.

## Tuning contract

The source contains the single flat literal `exports.tuning = { speed: 100 };`.
Each new round reads `wx.getExtConfigSync().tuning.speed`, accepts finite numbers
only, clamps to 60–140 and rounds to the nearest multiple of 10. Missing,
throwing, nonnumeric and nonfinite launch values keep the source default.

| Key | English label | Default | Minimum | Maximum | Step | Unit | First alternate |
| --- | --- | --- | --- | --- | --- | --- | --- |
| speed | Tide speed | 100 | 60 | 140 | 10 | % | 80, Slow tide |

All simulation time advances by real delta × speed/100: boat, current, hazards,
lantern drift/charge, pulse and tide deadline. At 80, one real second advances
0.8 tide seconds and a full timeout lasts 90 real seconds. The default timeout
lasts 72 real seconds. Pulse's displayed cooldown uses the same conversion. The
game reads tuning at round creation; no setting mutates a running round. Labels
and instructions are supplied for en, zh-Hans, zh-Hant, ja, ko and es in the
project copy and words files.

## Regression and play checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/twin-tides.test.mjs
```

Assertions include bounded tuning, the 80% clock conversion, assisted rescue,
reef occlusion, terminal scoring, zero-score timeout, hit immunity, separate
captured fingers, viewport changes, desktop input, pause and fresh replay.
The scoring fixture positions the boat directly; check route feasibility through
normal controls as well.

- Complete a win and a loss with manual aim and with one-thumb assistance.
  Check the first touch, blocked beams, charging rings and urchin crossings.
- Compare speed 80 and 100 without changing targets, hit radii, hearts or score.
  Check that Pulse and the displayed deadline follow the selected tide clock.
- Repeat with sound muted and reduced motion enabled. Charging and damage must
  remain readable.
- Check physical iOS/Android touch and browser/Electron input. Hold both sticks,
  release one, cancel the other, pause/resume and rotate without stale input.
- End at zero, win with three hearts for 1,050, and replay. Each round must
  submit one result. Open and cancel the host share UI without sending.
