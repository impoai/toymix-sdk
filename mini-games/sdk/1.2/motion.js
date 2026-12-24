'use strict';
const { Vector2, move_toward, clamp } = require('./math');
const { Node } = require('./tree');
const { Signal } = require('./signals');
const { InputEventScreenTouch } = require('./input');

class PlatformMotor2D {
  constructor(
    body,
    {
      speed = 145,
      acceleration = 1020,
      braking = 1350,
      gravity = 1080,
      jump_speed = 400,
      fall_speed = 630,
      coyote_time = 0.085,
      buffer_time = 0.11,
      release_factor = 0.5,
    } = {},
  ) {
    Object.assign(this, {
      body,
      speed,
      acceleration,
      braking,
      gravity,
      jump_speed,
      fall_speed,
      coyote_time,
      buffer_time,
      release_factor,
    });
    this.jumped = new Signal();
    this.landed = new Signal();
    this.reset();
  }
  reset() {
    this._grace = 0;
    this._pending = 0;
    this._tap = false;
    this._held = false;
    this._cut = false;
    this._airborne = false;
  }
  press_jump() {
    this._tap = true;
    this._held = true;
    this._pending = this.buffer_time;
  }
  release_jump() {
    this._held = false;
    this._cut = true;
  }
  cancel_jump() {
    this._tap = false;
    this._pending = 0;
    this._held = false;
    this._cut = true;
  }
  handle_input(event) {
    if (!(event instanceof InputEventScreenTouch)) return false;
    if (event.canceled) this.cancel_jump();
    else if (event.pressed) this.press_jump();
    else this.release_jump();
    return true;
  }
  step(axis, dt) {
    const b = this.body,
      ground = b.is_on_floor(),
      wasFalling = b.velocity.y > 0;
    if (ground) this._grace = this.coyote_time;
    let y = Math.min(this.fall_speed, b.velocity.y + this.gravity * dt);
    const x = move_toward(
      b.velocity.x,
      clamp(axis, -1, 1) * this.speed,
      (axis ? this.acceleration : this.braking) * dt,
    );
    const jumping = (ground || this._grace > 0) && (this._tap || this._pending > 0);
    if (jumping) {
      this._pending = this._grace = 0;
      y = -this.jump_speed;
      this._airborne = true;
      this._cut = !this._held;
    }
    if (this._cut && y < 0 && this._airborne) y *= clamp(this.release_factor, 0, 1);
    this._tap = this._cut = false;
    b.velocity = new Vector2(x, y);
    if (jumping) this.jumped.emit();
    b.move_and_slide();
    if (b.is_on_floor()) {
      if (!ground && wasFalling) this.landed.emit(y);
      this._airborne = false;
    } else if (!ground) this._grace = Math.max(0, this._grace - dt);
    this._pending = Math.max(0, this._pending - dt);
  }
}

class ToneSequence {
  constructor(notes) {
    if (!Array.isArray(notes) || notes.length > 128) throw RangeError('Expected at most 128 tones');
    this.notes = notes
      .map(([at, hz]) => {
        if (!Number.isFinite(at) || at < 0 || !Number.isFinite(hz) || hz < 40 || hz > 10000)
          throw RangeError('Expected seconds and a pitch in Hz');
        return { at, hz };
      })
      .sort((a, b) => a.at - b.at);
  }
  get_length() {
    return (this.notes.at(-1)?.at ?? 0) + 0.1;
  }
}
class AudioStreamPlayer extends Node {
  constructor() {
    super();
    this.stream = null;
    this.pitch_scale = 1;
    this.stream_paused = false;
    this.finished = new Signal();
    this.stop();
  }
  get playing() {
    return this._playing;
  }
  set playing(on) {
    if (on) this.play();
    else this.stop();
  }
  play(from_position = 0) {
    if (!(this.stream instanceof ToneSequence))
      throw TypeError('Expected a ToneSequence for the host tone channel');
    this._at = Math.max(0, from_position);
    this._next = 0;
    while (this._next < this.stream.notes.length && this.stream.notes[this._next].at < this._at) this._next++;
    this._playing = true;
    if (this._tree) this._internal_process(0);
  }
  seek(seconds) {
    if (this.playing) this.play(seconds);
  }
  get_playback_position() {
    return this._at;
  }
  stop() {
    this._playing = false;
    this._at = 0;
    this._next = 0;
  }
  _internal_exit() {
    this.stop();
  }
  _internal_process(delta) {
    if (!this._playing || this.stream_paused) return;
    if (!this.stream) {
      this.stop();
      return;
    }
    this._at += delta;
    while (this._next < this.stream.notes.length && this.stream.notes[this._next].at <= this._at) {
      const { hz } = this.stream.notes[this._next++];
      this.game.tone?.(clamp(hz * this.pitch_scale, 40, 10000));
    }
    if (this._at >= this.stream.get_length()) {
      this.stop();
      this.finished.emit();
    }
  }
}
module.exports = { PlatformMotor2D, ToneSequence, AudioStreamPlayer };
