# Audio and hit feedback

SDK 1.3/runtime 4 adds local samples, bounded chunked music, mixing and a beat clock through the host Web Audio factory. SDK 1.4/runtime 5 adds presentation feedback. `PlatformMotor2D`, `ToneSequence` and existing `AudioStreamPlayer` methods remain available through `motion`. Samples use local assets; no network URL or additional native permission is required.

## Local samples and music

```js
const {
  ResourceLoader, AudioMixer, AudioSample, AudioMusic, AudioStreamPlayer,
  AudioStreamPlayer2D, AudioEffectCompressor, Vector2,
} = require('../../sdk/1.3/godot');
exports.customMusic = true;
const loader = new ResourceLoader(wx);
const mixer = new AudioMixer(wx, {max_voices: 24});
mixer.create_bus('Music');
mixer.create_bus('Hits');
mixer.set_bus_volume_db('Music', -12);
mixer.add_bus_effect('Hits', new AudioEffectCompressor());
const strike = new AudioStreamPlayer2D(mixer);
strike.bus = 'Hits';
strike.listener_position = new Vector2(180, 240);
strike.pan_range = 180;
strike.stream = await AudioSample.load(loader, 'assets/strike.wav', mixer);
root.add_child(strike);
// Call mixer.unlock() from an actual touch, then strike.play().
```

Use one explicit mixer per round when several scenes share audio. Audio nodes may be attached before or after loading. An omitted mixer is shared per scene tree and disposed when that scene root exits. `AudioSample.from_pcm(mixer, [Float32Array], sample_rate)` copies original PCM channels, validates finite samples in [-1, 1], and caps decoded sample memory. `AudioSample.load` accepts local WAV/MP3 bytes through the loader. Decoder support comes from the host; a missing device creates a silent sample, and a corrupt supported file rejects its loading promise. Handle that rejection and keep the toy playable.

`AudioMusic(loader, [{path, duration}, ...], {loop})` uses independently decodable WAV/MP3 chunks, not arbitrary fragments of an MP3 stream. Declare the decoded duration of each chunk. A discrepancy above 15 ms rejects playback through `player.failed`. At most two decoded chunk entries are cached, and at most two sources are scheduled ahead per music player. The next source uses the preceding chunk's exact end time on the audio clock. Late I/O skips the elapsed portion instead of delaying the game clock. Device and MP3 encoder padding may still prevent seamless seams; WAV chunks are the predictable choice. Whole-file compressed decoding is available for short samples. Seeking selects the correct chunk, and looping wraps at the declared total duration. A music descriptor is intended for one active playback cursor at a time.

The player exposes `bus`, `volume_db`, `priority`, `max_polyphony`, `pitch_scale`, `stream_paused`, `loop`, `playing`, `finished`, `failed`, `play`, `seek` and `stop`. Repeated sample play keeps at most `max_polyphony` voices. `finished` fires once for a natural end; stopping, freeing, pausing or stealing a mixer voice does not emit an extra finish. Set pitch, looping, priority and bus before play; volume and spatial position update while playing. Spatial nodes use a listener position in the same world coordinates, equal-power left/right pan, a bounded pan range and power distance attenuation. StereoPanner is preferred, Panner is the fallback, and a host with neither remains mono.

`AudioMixer` owns at most 128 voices, 32 buses and 8 effects per bus. Defaults are 24 voices and a 15 ms per-player retrigger interval. Incoming voices replace the oldest voice with the lowest priority, unless every live voice has higher priority. Named buses route to an already-created parent, so bus cycles cannot be created. Gain uses decibels; mute silences without changing time. Filter, compressor and delay map to native Web Audio graphs. An unavailable effect is bypassed. Delay feedback is capped at 0.85. Clearing effects and disposing disconnect every graph, including delay feedback paths.

A next-profile toy that supplies its own background track must declare the literal `exports.customMusic = true` in `play.js`. SDK 1.3+ linking passes this strict boolean to the host music factory and skips only the default synthesized accompaniment. The standard audio clock, unlock, music/effects settings and shared tone effects remain active. Omitted or non-true flags retain the default soundtrack. Do not replace `audio.play`, other host methods, or the player's saved preferences to suppress accompaniment. SDK 1.2 and host templates remain unchanged.

`AudioMusic` follows the host's music toggle. Other players follow the effects toggle, or may set `audio_channel = 'music'`. Owners must also synchronize their Music and effects bus mutes from `game.audio.music` and `game.audio.effects` before the first source can be scheduled, before a touch-triggered sound, on menu resume and each update. A paused menu mutes both buses, including delay tails. A resume reads the latest switches before unpausing or seeking. This avoids a stale audible first frame after a preference changed while updates were paused. Music mute leaves its clock moving, so enabling it rejoins the current phrase. A custom toy without `game.audio` relies on its explicit bus mute controls. Existing kit tones retain their existing sound settings.

## Clock and lifecycle

`BeatClock` has `start`, `seek`, `stop`, `advance`, `time_at_beat`, `get_phase`, `quantize` and a `beat(index, seconds, bar)` signal. Call `advance` exactly once per step. Use the audio playback position as the source for rhythm judgment when available. It does not register itself with a tree. Long catch-up steps emit only the last 256 beats, and a callback that seeks or changes tempo stops the current dispatch. Score, round time and beat judgment must use their own unmodified clock.

Call `mixer.unlock()` from first touch. Host touch-start/end automatically retry resume. Host hide/interruption releases sources and closes the stale context; show/interruption-end creates a fresh context. Players preserve their last observed position and reschedule on their next process step. For a dedicated context, `mixer.suspend()` and `mixer.resume()` release and replace it. When the context factory belongs to the shared player, preserve its context during a menu pause: set `stream_paused`, stop hit sources and mute both owned buses. Resume synchronizes settings before restoring source position. The two orchard projects explicitly inject only the context factory and handle touch/pause/resume through their scenes, so a replay never replaces host event callbacks. On exit, free players, dispose music/sample resources, dispose the mixer and dispose the loader. The loader and samples have separate lifetimes so reusable samples are not unexpectedly freed when one player exits. Pending music completions cannot restart stopped players. No background timer or scheduler keeps a departed round alive.

A missing audio API, a blocked resume or unsupported codec must leave gameplay available. Silent fallback advances the player with game delta; it is not a hardware audio clock. The module never changes native volume or permission settings. Check interruption, silent-mode behavior, codec compatibility and stereo output on physical iOS/Android devices and in the browser/Electron host. Silent fallback does not exercise hardware audio output.

## Named oscillator cues · SDK 1.4

`AudioCueBank` keeps a short sound vocabulary in declarative data. Import only this opt-in export when a toy needs named chords, frequency sweeps and envelopes. It reuses `AudioMixer` for context creation/unlock and its transport teardown; oscillator voices stay native, so existing exponential pitch/gain curves do not need to be approximated by decoded buffers. Import and construction create no context or oscillator. The constructor is `new AudioCueBank(host, cues, options)`.

A puzzle can reuse it without any tower-defense behavior:

```js
const {AudioCueBank} = require('../../sdk/1.4/godot');
const settings = {effects: true};
const cues = new AudioCueBank(wx, {
  move: {notes: [[330, 440, 0.08]], cooldown: 0.08},
  solved: {
    notes: [[523, 523, 0.22], [659, 659, 0.28, 0.06], [784, 784, 0.36, 0.12]],
    envelope: {attack: 0.005, floor: 0.0001, tail: 0.02},
  },
}, {max_voices: 12, enabled: () => settings.effects});
async function confirmMove() {
  if (await cues.touch()) cues.play('move');
}
```

Each cue is a note array or `{notes, cooldown?, envelope?}`. Each note is `[from_hz, to_hz, seconds, delay=0, gain=0.04, wave='sine']`. Concurrent notes form a chord; delays form a short phrase. An exponential frequency ramp ends at `to_hz` after `seconds`. Gain starts at the envelope floor, rises exponentially to the note gain at `attack`, then returns to the floor at the duration. The oscillator stops after `tail`. Envelope defaults are 7 ms attack, 0.0001 floor and 10 ms tail. Definitions are copied on construction; later author-data mutation does not change an active bank. Waveforms are sine, triangle, square or sawtooth. There is no toy-specific cue name, note, balance or visual data in the module.

Options are `cooldown=0`, `max_voices=24`, `enabled=()=>true` and `owns_context=false`. Cue cooldown overrides the default and only throttles that name. The limits are 128 cues, 32 notes per cue, 2,048 notes total, 20–20,000 Hz, 1 ms–10 s duration, 0–10 s delay, a positive floor no greater than gain, and at most 128 configured voices. Attack cannot exceed a note's duration. Unsupported keys, malformed notes, nonfinite values and unsafe names fail during construction. If a complete chord cannot fit, `play` returns false without truncating it; an allocation failure rolls back only that cue. Unknown, paused, muted, rate-limited or unavailable cues return false. Rejected requests are never queued for later playback.

Call `touch():Promise<boolean>` from an actual gesture, then `play(name):boolean`. A blocked device returns false and can be retried by another gesture; the bank never waits to replay a rejected cue. `set_muted(true)` stops all active and future notes. `pause()` does the same and blocks new cues; `resume():Promise<boolean>` unpauses and retries unlock without replaying old notes. `stop()` silences without pausing. Stop, mute and pause reset cue cooldown bookkeeping. `has`, `supported`, `active_voices`, `muted`, `paused` and `disposed` provide local state. `dispose()` is idempotent and releases every owned oscillator and gain, including delayed starts and partial failures. `enabled()` is read by touch/play/resume and a false or throwing predicate also silences the bank. Forward scene pause/resume and settings changes through these APIs; there is no polling loop or automatic host event registration.

The context factory alone is passed to the internal transport: the bank never calls `wx.onTouchStart`, `onHide` or other registration methods, so it cannot replace the player's callbacks. Host contexts are borrowed by default. Disposal disconnects the bank's own graphs and does not close a shared native context or stop unrelated voices. Set `owns_context:true` only when the supplied factory is guaranteed to create a context exclusively for this bank; then dispose also closes it. There is no Web Audio, codec or microphone permission fallback beyond silent no-op behavior.

Foxfire Grove's exact helper signature is `sound(host, game, AudioCueBank)`. It keeps all 15 original cue definitions, with 90 ms default, 79 ms arrow and 180 ms gem cooldowns and a 64-voice ceiling explicitly in `sound.js`. Its five bound methods are `touch`, `play(name)`, `pause`, `resume` and `dispose`; the enabled predicate reads the existing effects switch. The supported preview and client runtime factories create a separate context on each call, so this adapter explicitly sets `owns_context:true` for its dedicated cue context. Final exit closes that context exactly once, including repeated disposal, while leaving the separate shared soundtrack context alone. This is a sample-specific ownership decision; the generic bank still borrows by default. A custom host injecting this adapter must provide a factory with the same dedicated-context guarantee. W10 passes the constructor from the single SDK import, forwards scene lifecycle and disposes the helper only at final session exit. The soundtrack and original Foxfire Pass are unchanged. A saturated scene drops a whole cue rather than grow unbounded; do not use cue success to drive scoring or battle rules.

The authored `audiocues.test.mjs` cases cover lazy construction, a separate puzzle chord, exact envelopes/sweeps, per-name cooldowns, voice limits, partial rollback, deferred unlock, pause/mute, enabled settings, missing audio, native context ownership and the complete game cue trace against the untouched original. They are test source only in this handoff. Run them once through the sole tester after all reuse workers finish; physical sound and lifecycle still require supported host acceptance.

## Hit feedback

```js
const {HitStop, CameraShake, HitFeedback2D, RewardFly2D, Vector2} = require('../../sdk/1.4/godot');
const hitStop = new HitStop({reduced_motion: root.reduced_motion});
const shake = new CameraShake(camera);
const hit = root.add_child(new HitFeedback2D({hit_stop: hitStop, camera_shake: shake}));
const reward = root.add_child(new RewardFly2D());
hit.trigger(new Vector2(100, 200), {strength: 1, stop_seconds: 0.035});
reward.launch(new Vector2(100, 200), new Vector2(180, 40), {count: 5});
// In the owner process step: shake.advance(realDelta).
// For selected simulation only: const simulationDelta = hitStop.advance(realDelta).
```

`HitStop` returns the unfrozen portion of each step, including a partial final step. Overlap takes the longer remaining duration and stronger slowdown; it never adds freezes indefinitely. The default cap is 150 ms. Reduced motion returns the original delta. There is no global timescale, tree patch or implicit physics change. The owner decides which movement uses its output. Never apply it to score, round, beat or input clocks.

`CameraShake` applies deterministic sine offsets. It removes its prior contribution before adding the next, preserves external offset changes and restores the camera on reset/dispose. It never draws from gameplay RNG. Use one shake controller per camera. `HitFeedback2D` draws bounded expanding rings and rays; reduced motion retains a stationary marker. `RewardFly2D` animates bounded original quadratic arcs; reduced motion displays a stationary target marker. Neither changes score or calls a delayed gameplay callback. Award points immediately in rules. Nodes advance themselves when attached to a tree; unattached nodes may be manually advanced. Do not do both. Tree exit clears markers and resets linked hit stop/shake; explicit `dispose` or `free` also cleans unattached nodes.

## Optional haptics

Any toy can request a short pulse after a confirmed action. This is a Runtime
API. It requires no camera, motion input, extra permission or SDK class.
Draw the visible cue first and keep the outcome independent of the device.

```js
function caught(wx, enabled) {
  if (!enabled) return;
  try {
    if (wx.canIUse?.('vibrateShort')) wx.vibrateShort({ type: 'medium', complete() {} });
  } catch {}
}
```

Choose `light`, `medium` (default) or `heavy`. For a rare longer signal, use
`wx.canIUse?.('vibrateLong')` and `wx.vibrateLong({ complete() {} })` instead.
The existing callback and Promise forms remain available. In a Godot project,
the host bridge offers `JavaScriptBridge.get_interface("toymix").vibrate("light")`.
It accepts the three short strengths and, on updated hosts, `"long"`.

Send once on the transition into a confirmed hit. Re-arm on release or a new
target. Never send on every frame of a held input. Respect the toy's feedback
switch and skip requests while paused or hidden. The host may drop requests
within 100 ms of a short pulse, within 600 ms of a long one, or beyond six in
two seconds. A successful call only means the interface accepted the request.
Hardware, settings and browser support vary. Do not queue missed pulses.

### Optional camera border for first-party face actions

For an already authorized `wx.createFaceMotion` session only, call
`handle?.hit?.()` with no arguments when a fresh camera action matches its
target and the toy applies the action. The border and the haptic request
are independent. Touch, invalid input, missed targets and a held posture
must never mark a camera hit. Disarm on tracking loss, a stale sample or
a session change. Keep visual feedback if either method is missing.

The host owns all imagery. The player can move the square to either upper
corner. Reserve both corners while capture is active. In logical safe-area
units, the square has side `min(88, 0.22 * width, 0.18 * height)`, side inset
8 and top inset `min(56, 0.16 * height)`. Leave 4 more units for its border.
Keep controls aligned with the same transform used to draw the scene.
The first-party arcade adapter applies this layout for face action packs
that include `parts/face-feedback.js` and set `game.facePreview` for a live
handle with a `hit` method. Clear the flag and destroy the handle on exit.

## Pulse Orchard

The `mini-games/examples-next/pulse-orchard/` arcade example targets SDK 1.4/runtime 5. It uses original procedural WAV samples and two looping 2.5-second music chunks. Pear and plum hits pan left/right. Its music and fruit buses demonstrate filtering, compression and a short rhythmic delay. `scripts/mini-games/sdk-next/orchard-assets.py` is the original asset recipe; it is an author-only file and is not shipped in a game pack.

The first frame shows ripe fruit inside the left ring. Touch harvests it immediately. The 22-second chart has 30 fruit and a maximum score of 90: 3 points within 65 ms, 1 within 180 ms, zero otherwise. The first section teaches alternating sides with long gaps; the middle introduces long–short intervals; the end introduces close pairs followed by rests. Fruit position makes each timing visible without sound. The same chart supports comparing accuracy across rounds; the later short interval requires releasing the steady alternating cadence. There are no levels, progression skips or fabricated campaign save data. The host retains best score; leaving starts a new harvest. Pause retains the active chart. The standard menu owns end, replay, sound and sharing; zero is a valid result. No separate settlement panel is drawn. The example's cancel wrapper quiets audio until its next gameplay tick, and disposal releases the round.

Pulse Orchard and its separately generated Concert both declare `exports.customMusic = true`. Only their own streamed accompaniment plays. Their `sync_audio()` methods read the existing Music and effects switches at startup, input, each frame, pause and resume. Menu pause mutes both buses and stops sources; closing the menu restores only the enabled buses. The host audio API and storage are never modified. Timing cues remain visible with either switch disabled.

The optional `scripts/mini-games/sdk-next/orchard-concert.mjs` produces an additional 57.5-second, 96 BPM arrangement with eight original stereo WAV chunks and 89 fruit; it does not register another primary starter. See the adjacent `orchard-concert.md` for standalone generation and verification. Both projects require the next linker custom-music route, and the generated source requires the updated Pulse Orchard input. No binary needs to be checked into source.

## Regression and device checks

```sh
node --test --test-concurrency=1 scripts/mini-games/sdk-next/audio.test.mjs scripts/mini-games/sdk-next/feedback.test.mjs scripts/mini-games/sdk-next/orchard.test.mjs
```

- `audio.test.mjs`: decoding, touch unlock, chunk scheduling, bounded
  lookahead, voice priority, retrigger limits, effects, context replacement,
  repeat/pause/seek/free, panning fallbacks, silent hosts, legacy tones and
  reentrant beat-clock changes.
- `feedback.test.mjs`: partial-step and overlapping hit stop, camera offset
  restoration, reduced motion, bounded markers, unchanged score/RNG and cleanup.
- `orchard.test.mjs`: the chart's ideal score, repeated-input exclusion,
  zero-score timeout, replay, pause, language structure, local WAV assets, strict custom-music flag, immutable host methods and initial/menu-resume bus mute ordering.

For Pulse Orchard, check the following through the standard player:

- Harvest the first fruit, alternate sides, then follow the long–short intervals
  and close pairs. Check scores of 3 inside 65 ms, 1 inside 180 ms and zero
  outside the window; one fruit must not score twice.
- End at zero and after earning points, replay, and check one result per round.
- Pause, background, restore and exit during playback. Audio must stop or resume
  at the retained position, and disposed rounds must remain silent.
- Start with both sound switches disabled, then independently enable/disable each
  in the paused menu and close it. The first resumed source must obey the current
  switches; no host API or saved preference is rewritten.
- Check six-language controls, music/effects preferences, chunk seams, stereo
  position, silent mode and interruptions on actual iOS/Android devices and
  browser/Electron. Unit audio adapters do not exercise codecs or speakers.

Generated declarations for SDK 1.3 and later accept
`AudioStreamPlayer(mixer?: AudioMixer | null)` and
`stream: ToneSequence | AudioSample | AudioMusic | null`. SDK 1.2 retains its
original constructor and stream type.
