# Touch input and adaptive GUI

Touch input and adaptive controls require SDK 1.3/runtime 4 or later. Use an
exact version import in `play.js`; the packer resolves one class identity for
each logical module across iOS, Android and Web/Desktop.

## Two sticks and a skill

```js
const { Node, CanvasLayer, AdaptiveHUD, scene } = require('../../sdk/1.3/godot');

class Arena extends Node {
  _ready() {
    const canvas = this.add_child(new CanvasLayer());
    this.hud = canvas.add_child(new AdaptiveHUD());
    this.hud.controls.left.actions = ['move_left', 'move_right', 'move_up', 'move_down'];
    this.hud.controls.right.actions = ['aim_left', 'aim_right', 'aim_up', 'aim_down'];
    this.dash = this.hud.skills.add_skill({ id: 'dash', action: 'dash' });
  }
  _physics_process(dt) {
    this.velocity = this.hud.controls.move_vector.mul(180);
    this.aim = this.hud.controls.aim_vector;
    if (this.input.is_action_just_pressed('dash') && this.dash.cooldown_remaining === 0) {
      this.dash.set_cooldown(2.5);
    }
  }
}

module.exports = { create: scene(Arena) };
```

The example is an API fragment, not a complete game. Supply an original icon to
each skill and localized labels from the game's six-language dictionary. There
are no default player-facing strings in these controls. The game keeps its own
round, score and the standard host's menu, finish and retry behavior.

`VirtualJoystick2D` keeps its original radius, direction, actions, colors and
changed signal. Each stick claims one identifier. Crossing the other stick's
area does not transfer ownership. Another finger cannot release or move it.
Each stick updates Input using its own action source. Read the vectors directly
for analog motion, or query the named actions. Add keyboard mappings to the same
InputMap to combine touch and keyboard. Do not update a joystick manually in
addition to SceneTree's dispatch.

`TouchScreenButton(action, text)` holds an Input action from button-down until
button-up or cancellation, including a drag outside. Two controls bound to the
same action use separate sources. A release of one does not release the other.
`button.pressed` retains Button's release-inside activation convention; use the
Input action or button_down/button_up for continuous fire. Keyboard focus can
move to another button while an existing touch remains held. A canceled press
never emits a successful `pressed` activation.

`SkillBar.add_skill({id,action,text,icon})` returns a SkillButton and rejects
duplicate IDs. `activated` emits the ID for release-inside activation. A skill's
`set_cooldown(remaining,total)` disables its touch action and draws a shaded
fraction; the SceneTree advances it once per scene process tick. Cooldowns follow
the scene's pause/process mode. `set_available(false)` cancels a held skill.
`AdaptiveHUD.set_input_enabled(false)` clears all scene input and disables the
sticks and skills; call it when opening an in-game modal menu. Re-enable on close.

## Viewport and layout

`AdaptiveHUD` fills its parent Control, or the viewport when added to a
CanvasLayer. Place it on a CanvasLayer when the game uses a moving camera. The
left/right controls use the safe bottom corners. Status controls flow at the
top. Skills flow above the sticks in portrait and between them in landscape.
`ui_scale` is clamped to 0.6–2. Child transformations are also used for hit testing.
`hud.status.add_child(label)` supports real controls and interactive buttons.
HUD backgrounds do not capture empty canvas space.

`SceneTree.resize(viewport, layer)` accepts optional `safeArea` in **logical stage
coordinates**, with left/top/right/bottom or x/y/width/height. Missing safe area
means the whole stage is usable. The standard host already fits its stage inside
the physical safe area. `get_safe_rect()` returns a copy. Resize cancels every
active contact and held key before the layout changes. All rectangles are local
to this game, not screen pixels or device coordinates.

- Control supports direct anchor_left/top/right/bottom and offset_left/top/right/
  bottom fields, set_anchor, set_offset and set_anchors_preset. Fractional anchors
  track parent size; offsets are logical pixels. Existing preset APIs remain.
- HFlowContainer and VFlowContainer pack visible controls into rows/columns by
  content minimum size and separation. They do not scroll or discard content.
  For a long skill list, allocate sufficient height or paginate in game logic.
- Label measures wrapped content at its allocated width, including long tokens
  and CJK text. VBoxContainer and flow layouts use this width for row heights.
- SafeAreaContainer lays out children inside its intersection with the safe
  rectangle, plus normal MarginContainer theme margins. It is intended for
  unrotated HUDs. AspectRatioContainer fits and centers one or more children with
  a positive ratio, respecting their minimum sizes.
- Button.icon and Theme.set_icon accept a host image, ImageTexture, or a drawing
  function `(ctx, rect, control)`. Set icon_size/icon_gap for content sizing.
  Theme.set_type_variation gives a named control theme a base type. Base class
  and ancestor themes remain available. Existing styleboxes provide replaceable
  backgrounds, borders and corner radii. There are no DOM or native form controls.

## Host integration

`adapt-input.mjs` exports `adaptInput(source, layout)`. The input is the original
kit/game.js for arcade or table/game.js for local tables; the output adds true
multi-touch and the existing SDK lifecycle/configuration/keyboard adaptations.
The packer adds the exact SDK guard separately. If a source template changes,
the adapter rejects it for review instead of silently dropping behavior.

The host must deliver every changed contact with stable `identifier`, `clientX`
and `clientY`, plus its complete `touches` array. The adapter converts coordinates
through the host's existing viewport and calls down/move/up with the identifier.
Individual cancel calls cancel_touch; an empty cancel cancels the whole scene.
Mouse uses identifier 0. Touch IDs can also be strings for keyboard-generated
legacy touch controls. Lost pointer capture, blur, hide and audio interruption
must cancel contacts. `pause`, `resize`, `dispose` and scene replacement also
release keys, captures and action sources. No successful tap is synthesized.

Each GUI control captures at most one touch. SceneTree.claim_touch/release_touch
is available for custom Node controls; an owner handles its own events in
_unhandled_input, including cancellation, and should release its action sources
on exit. get_touch_owner returns the control or null. Built-in gesture helpers
lock their active gesture to its initiating identifier; callers still decide
where to route events and when to call Gesture2D.advance. Hidden ancestors are
checked at the next tick or input event; disabling a button or joystick cancels
immediately. A scene that stops ticking must call cancel before it is hidden.

## Shared arcade HUD contrast

For next-profile arcade packs, an omitted `exports.night` uses the higher
contrast of the host's ink (`#202840`) and cream (`#fff8e6`) against an opaque
`exports.bg` in `#RGB` or `#RRGGBB` form. The comparison uses linear sRGB relative
luminance, including mixed-case hex. It changes only the host's local drawing
choices; the game's exports can remain frozen. Explicit Boolean `night: true`
or `night: false` keeps its original appearance choice.

The selected foreground covers title, score, hint, ordinary countdown and its
ring in both normal and wide layouts. The ready prompt uses that color for its
button and the opposite ink/cream for text. An automatically selected appearance
uses the same foreground for the final-five-second warning if the original red
would fall below 4.5:1 against the background. The player-layout title follows
the chosen appearance; its gold score falls back to the foreground when needed.
Pause/help controls and player menu panels keep their own light boxes and dark
text, without recoloring the game's custom UI.

Named colors, alpha hex, CSS rgb/rgba, gradients, absent backgrounds and other
unknown values keep the original host fallback, including the existing
player-layout cream title and gold score. Supply an explicit night flag when
such a background needs a particular appearance. Table layouts draw their own
text and receive no automatic color override. SDK 1.2 and older host sources
remain unchanged.

## Lossless host suspension

`wx.onHide` and `wx.onShow` form a separate visibility suspension for both next
host layouts, including a table without player UI. Hiding cancels scene contacts,
held keys and tracked player-menu contacts, pauses scene/audio once, and blocks
host simulation, drawing and gameplay input. It preserves the same scene,
score, timer, fractional simulation accumulator and partial rhythm countdown.
Repeated hide/show is idempotent. The first show at launch does not start or
resume anything. Showing rebases the frame timestamp so the hidden wall time
never becomes simulation or audio time. A canceled key must receive a fresh
keydown; a late autorepeat cannot restore its old pressed state. Player-menu
Escape handling and registered native control callbacks also ignore hidden input.

Visibility suspension does not open a player menu. One outer Resume is enough
for a previously running game. A menu or help page opened by the player remains
open, with its page and prior ready/count/play phase preserved. Its own Continue
is still required. An audio interruption creates the usual explicit pause even
if it arrives while hidden; a later show does not dismiss it. In a table without
player UI, a fresh touch or Enter/Space continues that explicit interruption
pause and is consumed rather than becoming a gameplay press.

Audio restarts only if its clock was running before the first suspension, using
the existing music/effects flags and saved playhead. A ready screen remains
ready, a countdown continues from its remaining duration, and a manual resume
does not restart a rhythm lead-in. A deliberate retry replaces the old scene
and starts its new ready state, including if requested while hidden. A finished
round stays finished, never restarts audio, and never resubmits a result. A
terminal result reached while hidden is delivered after showing, through the
standard once-only finish path.

Only the versioned `adaptInput` output changes. The original kit/table templates,
old packages, custom game text, native hosts and public feeds are untouched.
The Web lab's outer pause/source view must deliver these same hide/show events
to the existing live iframe; replacing that iframe is a restart, not a resume.

## Regression and device checks

Run the focused input, GUI and host-adapter checks from the repository root:

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/input.test.mjs scripts/mini-games/sdk-next/gui.test.mjs scripts/mini-games/sdk-next/adapter.test.mjs
```

The focused `scripts/mini-games/sdk-next/lifecycle.test.mjs` source also exercises
real compiled next-profile hosts, the real player callbacks and soundtrack clock
with deterministic canvas/audio devices. It covers the four SDK profiles,
frozen exports, short/long dark and light hex, explicit/unknown appearances,
warning and player-box contrast, single resume, first show, manual help,
interruption ordering, silent music flags, partial countdown, retry, terminal
results, stale touches and changed-template refusal. Run it only when the sole
tester is authorized; writing these assertions is not a device or browser pass.

The assertions exercise crossing fingers, independent releases, button capture,
multiple action sources, cancellation, focus, scene replacement, viewport
rotation, safe areas, content wrapping, themes, HUD skills and both host templates.

On iOS, Android and Web/Desktop, check the actual host dispatch:

- Hold movement and aim/fire together. Cross the fingers, lift one, then cancel
  the other. Each action must follow only its captured identifier.
- Open the standard menu, hide and resume, rotate, and replay. No held key,
  action source or capture may survive cancellation.
- Use keyboard controls, then move focus away. Held actions must release.
- Check physical safe areas, stable native contact IDs and simultaneous touch
  on a device. JavaScript assertions alone do not exercise native dispatch.

See [Twin Tides](twin-tides.md) for a complete two-stick game and bounded
launch tuning.
