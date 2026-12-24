# SDK 1.4: 2D materials, light and pooled effects

Materials, lighting and pooled effects require SDK 1.4/runtime 5 or later. They supplement the existing `CanvasItem`, `CPUParticles2D`, `Trail2D` and `Feedback2D` APIs. Keep clocks and GPU objects scoped to the current round. The modules use local Canvas/WebGL surfaces without remote resources.

## Themeable Canvas painting

`CanvasPainter2D` supplies context-bound drawing primitives, labels, panels and
button skins without a scene node or GPU dependency. Create it once for a
Canvas 2D context. Methods bind once and remain callable after destructuring.
Construction copies the theme without drawing or reading context methods.

For a weather dashboard, keep its visual choices in a small theme:

```js
const { CanvasPainter2D } = require('../../sdk/1.4/godot');
const paint = new CanvasPainter2D(ctx, {
  palette: { paper: '#f2f5fa', ink: '#17324d', accent: '#be4b35' },
  text: { family: 'sans-serif', weight: 600, color: '$ink' },
  panels: { paper: { shape: 'round', radius: 8, fill: '$paper', stroke: '$ink' } },
  button: { shape: 'round', panel: 'paper', fill: '$accent', text_color: 'white' },
  buttons: { save: {} },
});
const { panel, text, button } = paint;
panel(8, 8, 240, 136, 'paper');
text('Weather station', 128, 34, 20);
button(28, 82, 200, 44, 'Save reading', 'save');
```

Use `block`, `line`, `oval`, `poly`, `box`, `bevel`, `gem`, `star`, `arrow`
and `text` for individual elements. Coordinates are local Canvas pixels.
`box` rounds corners; `bevel` cuts them. `text` accepts a size, fill, maximum
width, outline width or paint, alignment, weight and optional serif family.
The theme supplies the default label style. `star` accepts a point count and
inner-radius ratio; the default is a five-point star.

`grad(y, height, stops)` creates a vertical gradient. `linear_gradient` and
`radial_gradient` accept explicit coordinates. Stops are colors at equal
intervals or ordered `{offset, color}` records with offsets in 0–1. `halo`
fades a color to transparent while retaining its RGB channels. Paints accept
Color values, named colors, hexadecimal colors, numeric `rgb`/`rgba` colors,
CanvasGradient and CanvasPattern. A `$name` resolves a theme palette entry;
unknown entries and alias cycles fail. Gradients are created in the current
Canvas transform, so no stale transform-dependent cache is shared across draws.

Named `panels` support round, bevel and rectangular silhouettes, gradient or
solid fills, active fills, strokes, a shadow layer and an inset border.
`panel` selects one by name; `rim` uses the theme's `rim` selection.
`button` combines a panel, inset face, optional pressed offset and label.
Common `button` options merge with a named entry in `buttons`. An optional
`decorate(painter,x,y,width,height)` callback keeps custom ornaments in the
authored theme. Both pressed buttons and clipped patterns restore Canvas state
even when drawing throws. Basic primitives intentionally set ordinary Canvas
styles; save/restore the surrounding context when another renderer needs them.

`pattern` draws clipped, staggered arc tiles. Configure spacing, radii, start/end
angles, overdraw and line width. Full circles provide a ring grid; semicircles
provide a scalloped pattern. Pattern geometry remains bounded at 32,768 arcs per
call. Other limits include 1,024 polygon vertices, 3–64 star points, 2–32 gradient
stops, finite coordinates within ±1,000,000, dimensions/radii up to 16,384,
stroke widths up to 256, font sizes up to 512 and labels up to 16,384 characters.
Derived geometry must fit those bounds too. Theme maps/arrays have at most 64
entries each and eight nesting levels. Decorators are authored code and must
keep their own work bounded.

`set_theme(theme)` replaces the copied theme without rebinding methods. Separate
painters do not share a palette or mutable theme. Native gradients/patterns are
borrowed paints. `dispose()` releases only the painter's context/theme references;
it neither clears nor resizes the caller's Canvas. No font, image, WebGL, host,
network or animation service is created. Use the same painter on the Canvas
fallback path and scope its lifetime to the owning round.

Foxfire Grove's `brush(context, CanvasPainter2D)` is an explicit theme adapter.
Its game colors, fonts and ornaments remain in `brush.js`; the SDK contains no
campaign names, balances or art presets. The focused `painter.test.mjs` source
covers ordinary themes, input bounds, cross-realm themes, cleanup, independent
dashboard styling and a pixel comparison against the immutable original brush.

## Materials

```js
const {
  Node2D, Vector2, MaterialCanvas2D, CanvasMaterial2D, Shader2D,
  PointLight2D, LightOccluder2D, LightLayer2D, ParticlePool2D,
} = require('../../sdk/1.4/godot');

const surface = root.add_child(new MaterialCanvas2D(wx, {
  width: 360, height: 480, max_pixels: 360 * 480, max_programs: 8,
}));
surface.material = new CanvasMaterial2D('glow', {
  amount: 0.7, radius: 4, color: '#ffce83',
});
surface.draw_source = (ctx, size) => drawTransparentLanterns(ctx, size);
```

Draw the ordinary background before this child. Use transparent padding around sprites for outlines and halos. MaterialCanvas2D renders a local surface; it does not intercept another CanvasItem's draw calls or alter base-class identity. Its source callback receives a saved local 2D context and logical size. The surface draws with its ordinary Node2D transform, camera, layer, clipping and inherited opacity. It updates once on the scene clock and releases its offscreen surfaces and renderer when leaving the tree. Reentering lazily allocates a fresh renderer.

CanvasMaterial2D presets are `none`, `ripple`, `fire`, `ice`, `flash`, `outline` and `glow`. Parameters are `amount` (0–1), `speed` (0–8), `radius` (0–32 source pixels) and `color` (Color or a supported Color string). Unknown parameters and non-finite numbers fail. Color values are copied. The default radius is 3.

GL2DRenderer uploads the source texture and submits a full-screen triangle strip through compiled, linked GLSL. WebGL 2 uses GLSL ES 3.00; WebGL 1 uses GLSL ES 1.00. There is no CPU shader interpreter. The default working texture budget is 1,048,576 pixels, at most 2,048 pixels on either side and eight cached programs. Both source staging and GPU output obey the budget; the hard maximum is 4,194,304 pixels and 16 programs. `render_scale` is clamped to 0.25–2. Resize changes logical destination dimensions while retaining the pixel cap.

For manual rendering, create `GL2DRenderer(wx, options)`, then call `render(sourceCanvas, destinationContext, material, {time, reduced_motion})`. `resize(width, height)` changes its destination. The boolean return indicates a submitted GPU pass. Inspect `backend` and `fallback_reason` for availability. Call `dispose()` at round end. Do not update a MaterialCanvas2D clock separately.

Custom Shader2D accepts a fragment *body* of at most 32,768 characters and a Canvas fallback preset:

```js
const material = new CanvasMaterial2D('flash');
material.shader = new Shader2D(
  'vec4 c=texture2D(u_texture,v_uv); c.rgb=mix(c.rgb,u_color.rgb,u_amount); gl_FragColor=c;',
  'flash',
);
```

The body runs in `main`. It can read `v_uv`, `u_texture`, `u_resolution`, `u_time`, `u_amount`, `u_speed`, `u_radius` and `u_color`. UV y increases downward. Emit straight RGBA in `gl_FragColor`. The built-in preamble owns the declarations. Use `texture2D`, which the WebGL 2 source adapter converts. This is a fragment-body subset, not Godot's shader language; no includes, custom sampler bindings, vertex effects or framebuffer readback are supplied. A custom shader is trusted game code and still needs review for GPU cost.

A missing or lost GPU, shader compilation/link error, failed texture upload or GL error switches to Canvas. Ripple uses bounded horizontal strips. Fire and ice use source-isolated tinting. Flash uses a source-isolated color overlay. Outline and glow use eight tinted offsets behind the source. The color buffer is not read back. These are approximations; glow is a small halo, not HDR bloom or Gaussian blur. Scratch canvases preserve transparency without tinting unrelated destination pixels. If a 2D offscreen surface is also unavailable, MaterialCanvas2D calls the source callback directly; LightLayer2D leaves the scene unlit and reports why.

Reduced motion freezes shader time, bypasses ripple/fire presets, clears particle pools and trails, and keeps static ice, flash, outline and glow feedback. Context loss listeners are installed when supported; every draw also checks `isContextLost`. A restored context recreates resources. `restore()` explicitly retries after a non-event failure. Failed programs are not retried every frame. Dispose removes listeners, programs, buffers, textures and scratch surfaces. Callers that end a round without detaching its tree must call dispose themselves.

## Point and directional light

```js
const light = root.add_child(new PointLight2D());
light.position = new Vector2(180, 220);
light.radius = 140;
light.color = '#ffe0a1';
const stone = root.add_child(new LightOccluder2D([
  new Vector2(130, 150), new Vector2(170, 150),
  new Vector2(170, 260), new Vector2(130, 260),
]));
const lighting = root.add_child(new LightLayer2D(wx, {
  width: 360, height: 480, ambient: '#51656a', max_lights: 4,
}));
lighting.add_light(light);
lighting.add_occluder(stone);
```

Draw the lighting layer after the world and before controls/HUD. The layer collects current light and occluder world transforms at draw time. Point lights clip a radial gradient to CPU visibility geometry. Directional lights extrude polygon edges along `direction`, rotated by their global rotation; erased regions become dynamic shadows. Light energy is clamped to 0–1 when compositing. A point light inside an occluder contributes no light. Point-light scaling uses the largest transformed axis, so it remains circular rather than elliptical. Directional lights use uniform ambient contribution outside their shadows. There are no normal maps, soft penumbras or shadow maps. Illumination uses bounded Canvas multiply/lighter compositing on all platforms, independently of GPU material support.

Limits: eight lights by default, hard maximum 16; 64 registered occluders; at most 64 vertices per occluder; 128 active segments by default, hard maximum 256; light surfaces default to 262,144 pixels, hard maximum 1,048,576. Each dimension is capped at 2,048 pixels. Registration overflows throw. Geometry over the segment budget skips whole later occluders and increments `stats.skipped_occluders`; keep gameplay occlusion within the same budget. `stats` reports actual lights, segments and pixels. Self-intersecting polygons are unsupported. Two-point occluders act as a segment pair; use closed simple polygons for solid obstacles. A missing Canvas/multiply implementation sets `backend = 'unlit'` with a reason and leaves gameplay visible.

`light_segments(points)` produces closed edge pairs. `light_visibility_polygon(origin, segments, bounds)` casts endpoint rays with small angular offsets and chooses the nearest intersection. `light_shadow_quads(points, direction, distance)` normalizes extrusion. `light_is_occluded(origin, target, segments)` checks the finite light-to-target segment. The helpers validate finite points and bound their input. Use the last helper for gameplay, rather than measuring rendered brightness.

## Particles and trails

```js
const sparks = new ParticlePool2D(96, 23);
sparks.emit(hero.position, {
  count: 12, speed: 65, lifetime: 0.4, gravity: 30, color: '#ffe1a0',
});
sparks.update(delta, reducedMotion);
sparks.draw(ctx);
```

The pool reuses 1–2,048 preallocated records. Overflow drops new emissions and increases `dropped_count`. Seeds make emission reproducible. Analytic linear-drag integration avoids frame-rate-dependent Euler damping. Angles and spread use radians; lifetime and delta use seconds. `snapshot()` copies active records for diagnostics. Set `reduced_motion` before emitting, or call update with the current preference first. `clear()` preserves capacity; `dispose()` releases it. Emitting after disposal fails.

PooledParticles2D owns one pool on the SceneTree clock and draws in node-local coordinates. Call only its `emit`; do not manually advance its pool. RibbonTrail2D samples `target.global_position` into local coordinates. Its points expire by lifetime and spacing, with a hard 512-point limit. Both clear on tree exit and under reduced motion. Existing 1.2 particle and trail APIs remain available.

## Glow Garden teaching sample

`mini-games/examples-next/glow-garden/` is a six-garden teaching sample. It declares SDK 1.4/runtime 5 and arcade layout. `gardenart.js` supplies original Canvas paths and gradients. Example helper filenames must be unique at pack root and must not overwrite `mini-games/kit/` files; `play.js` remains the required entry and `player.json` the shared-player metadata. English, Simplified Chinese, Traditional Chinese, Japanese, Korean and Spanish include all title, instruction, rule, effect, status and error strings.

Hold or drag to guide the lantern toward a finger at 146 logical pixels/second. The lantern collides with stone. A nearby flower needs about 1.18 seconds of unobstructed light to bloom; partial charge decays slowly. Every flower earns 100 points. A cleared garden also awards its remaining whole seconds. Moths cost three seconds on contact with a 1.5-second cooldown. The clock starts on the first floor input. Effect controls do not start it. E cycles effects and arrow keys guide the lantern in 28-pixel steps.

1. One open flower teaches moving and holding the light.
2. A stone pillar requires a route around it; direct guidance stops at the wall.
3. Two staggered pillars require visiting sheltered corners.
4. A moth teaches waiting or steering around a moving obstacle.
5. Two moth paths cross narrow routes, combining steering and timing.
6. A moving pillar changes the safe route while two moths remain active.

Garden two has a reference route from the start: (140,322), (260,322), (260,180), then via the upper corridor to (104,136). Flower charge can start before the lantern reaches the flower. The six gardens introduce routing, moving obstacles and timing in sequence. Compare each new route through normal controls before adding more gardens.

No picker or skip control exists. Saves accept only a contiguous sequence of cleared gardens. Current position, remaining time and bloomed flowers are saved on a one-second cadence and on input release, cancellation, tree exit and End. Partial flower charge and moth phase reset on reopen. A failure saves only cleared gardens and retries the same garden; completing all six clears the checkpoint. A normal pause keeps in-memory state. The host's menu owns pause, End, score submission, replay and sharing. The example wraps the round finish function to save and release graphics once for natural completion and manual zero-score End. It does not invoke a second result sheet or invent a sharing flow.

## Regression and rendering checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/rendering.test.mjs scripts/mini-games/sdk-next/light-particles.test.mjs scripts/mini-games/sdk-next/garden.test.mjs
```

The assertions exercise material parameters and preset sources, recorded GPU
commands, resource budgets, context failure, Canvas pixels, reduced motion,
visibility geometry, point/directional shadows, pooled emission, trails and
scene cleanup. Game checks include clock start, collision routes, saves,
sequential scoring, timeout, locale parity, pack-root filename collisions and
one finish call, including zero. A recording GL adapter does not compile GLSL.

Check the rendering paths directly on iOS, Android and Web/Desktop:

- Compile and draw all seven presets on WebGL 1 and WebGL 2 where available.
  Render a transparent colored shape with `GL2DRenderer.render`; inspect
  `backend`, `fallback_reason`, the resulting frame and GL errors.
- Force Canvas separately. Move a point light across a pillar, rotate the
  directional light and compare visible shadows with gameplay occlusion.
- Resize at different pixel ratios, exercise context loss/restore where
  available, and inspect reduced motion and transparency.
- In Glow Garden, follow the reference route, collide with stone and a moth,
  then check save/exit, failure/retry, clear/next, final completion and standard
  zero-score End/replay. Do not add a skip control to check later gardens.

A null GPU context selects the supported Canvas fallback. It must not be
reported as GPU execution.
