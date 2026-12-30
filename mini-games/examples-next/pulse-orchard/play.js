'use strict';
const {
  Node2D, Vector2, Camera2D, InputEventScreenTouch, ResourceLoader, AudioMixer, AudioSample,
  AudioMusic, AudioStreamPlayer, AudioStreamPlayer2D, AudioEffectFilter, AudioEffectCompressor,
  AudioEffectDelay, BeatClock, HitStop, CameraShake, HitFeedback2D, RewardFly2D, scene,
} = require('../../sdk/1.4/godot');
const chart = require('./chart.json');
exports.words = require('./words.json');
exports.bg = '#193c39';
exports.time = 22;
exports.customMusic = true;
exports.playerLayout = true;
exports.cover = (d) => d.tile('#193c39', '#10282b', () => {
  for (const x of [30, 70]) {
    d.line([x, 6, x, 74], '#77a485', 3);
    d.leaf(x, 27, 16, x === 30 ? -0.7 : 0.7, '#63aa80');
    d.ball(x, 66, 16, x === 30 ? '#ffc977' : '#eb977e');
    d.ball(x - 4, 61, 4, '#fff2cb');
    d.ring(x, 70, 22, '#fff2cb', 2);
  }
});
const V = (x, y) => new Vector2(x, y), lanes = [105, 255], colors = ['#ffd18a', '#ec9f8d'];
class Orchard extends Node2D {
  _ready() {
    this.words = exports.words[this.game.language] ?? exports.words.en;
    this.notes = chart.map(([beat, lane]) => ({ at: beat * 0.625, lane, done: false }));
    this.clock = new BeatClock({ bpm: 96 }); this.clock.start();
    this.visual_time = 0; this.message_time = 0; this.message = '';
    this.picked = [0, 0]; this.perfect = 0;
    this.pressed = [-1, -1]; this._paused = false; this._quiet = false;
    const host = typeof wx === 'undefined' ? null : wx;
    this.mixer = new AudioMixer(host?.createWebAudioContext ? {
      createWebAudioContext: () => host.createWebAudioContext(),
    } : null);
    this.loader = new ResourceLoader(host);
    this.mixer.create_bus('Music'); this.mixer.create_bus('Fruit');
    this.mixer.set_bus_volume_db('Music', -16); this.mixer.set_bus_volume_db('Fruit', -5);
    this.sync_audio();
    this.mixer.add_bus_effect('Music', new AudioEffectFilter({ frequency: 4200 }));
    this.mixer.add_bus_effect('Fruit', new AudioEffectCompressor({ threshold: -16, ratio: 3 }));
    this.mixer.add_bus_effect('Fruit', new AudioEffectDelay({ seconds: 0.15625, feedback: 0.14, wet: 0.13 }));
    this.camera = this.add_child(new Camera2D()); this.camera.position = V(180, 240);
    this.stop = new HitStop({ reduced_motion: this.reduced_motion });
    this.shake = new CameraShake(this.camera);
    this.hits = this.add_child(new HitFeedback2D({ hit_stop: this.stop, camera_shake: this.shake }));
    this.rewards = this.add_child(new RewardFly2D()); this.hits.z_index = this.rewards.z_index = 10;
    this.players = lanes.map((x) => {
      const player = this.add_child(new AudioStreamPlayer2D(this.mixer));
      player.position = V(x, 350); player.listener_position = V(180, 350);
      player.max_distance = 900; player.pan_range = 120; player.bus = 'Fruit'; player.priority = 10;
      player.max_polyphony = 3;
      return player;
    });
    this.music = new AudioMusic(this.loader, [
      { path: 'assets/grove-a.wav', duration: 2.5 }, { path: 'assets/grove-b.wav', duration: 2.5 },
    ], { loop: true });
    this.backing = this.add_child(new AudioStreamPlayer(this.mixer));
    this.backing.bus = 'Music'; this.backing.priority = 20; this.backing.stream = this.music;
    this.backing.play();
    this.samples = [];
    ['assets/pear.wav', 'assets/plum.wav'].forEach((path, index) => {
      AudioSample.load(this.loader, path, this.mixer).then((sample) => {
        if (!this.is_inside_tree()) return sample.dispose();
        this.samples.push(sample); this.players[index].stream = sample;
      }).catch(() => {});
    });
  }
  quiet() {
    this._quiet = true; this.sync_audio(); this.backing.stream_paused = true;
    for (const player of this.players) player.stop();
    this.shake.reset();
  }
  sync_audio() {
    const paused = this._paused || this._quiet;
    this.mixer.set_bus_mute('Music', paused || this.game.audio?.music === false);
    this.mixer.set_bus_mute('Fruit', paused || this.game.audio?.effects === false);
  }
  _pause() { this._paused = true; this.quiet(); }
  _resume() {
    this._paused = false; this._quiet = false; this.sync_audio();
    this.mixer.unlock(); this.backing.stream_paused = false;
  }
  _unhandled_input(event) {
    if (!(event instanceof InputEventScreenTouch) || !event.pressed || event.canceled || this.game.over) return;
    const p = event.position;
    if (p.y < 150 || p.y > 455) return;
    if (this._paused) return;
    if (this._quiet) this._resume();
    this.sync_audio(); this.mixer.unlock();
    const lane = p.x < 180 ? 0 : 1;
    const now = this.game.t;
    const note = this.notes.filter((n) => !n.done && n.lane === lane && Math.abs(n.at - now) <= 0.18)
      .sort((a, b) => Math.abs(a.at - now) - Math.abs(b.at - now))[0];
    this.pressed[lane] = now;
    if (!note) {
      const future = this.notes.find((n) => !n.done && n.lane === lane && n.at > now);
      this.message = future ? this.words.early : this.words.late; this.message_time = 0.65;
      return;
    }
    note.done = true;
    const perfect = Math.abs(note.at - now) <= 0.065;
    this.picked[lane]++;
    if (perfect) this.perfect++;
    this.message = perfect ? this.words.perfect : this.words.good; this.message_time = 0.65;
    if (this.players[lane].stream) this.players[lane].play();
    const position = V(lanes[lane], 350);
    this.hits.trigger(position, { color: colors[lane], strength: perfect ? 1 : 0.6 });
    this.rewards.launch(position, V(180, 70), { color: colors[lane], count: perfect ? 5 : 3 });
    this.game.gain(perfect ? 3 : 1, position.x, position.y, colors[lane]);
  }
  _process(delta) {
    this.sync_audio();
    if (this._paused) return;
    if (this._quiet) this._resume();
    this.clock.advance(delta);
    this.visual_time += this.stop.advance(delta); this.shake.advance(delta);
    this.message_time = Math.max(0, this.message_time - delta);
    for (const note of this.notes) if (!note.done && this.game.t - note.at > 0.18) {
      note.done = true; this.message = this.words.late; this.message_time = 0.65;
    }
  }
  scoreSheet() {
    return { line: this.words.tap + '  ' + (this.picked[0] + this.picked[1]) + ' / ' + this.notes.length +
      '   ·   ' + this.words.perfect + '  ' + this.perfect };
  }
  _exit_tree() {
    this.backing.stop(); for (const player of this.players) player.stop();
    this.music.dispose(); for (const sample of this.samples) sample.dispose();
    this.loader.dispose(); this.mixer.dispose(); this.clock.dispose(); this.shake.dispose(); this.stop.dispose();
  }
  _draw() {
    const d = this.game.d, now = this.game.t, sway = this.reduced_motion ? 0 : Math.sin(this.visual_time * 1.3) * 3;
    d.box(0, 0, 360, 480, d.gradient(0, 0, 0, 480, '#193c39', '#10282b'));
    for (let i = 0; i < 14; i++) {
      const x = 15 + i * 27, y = 20 + (i * 79 % 115);
      d.ball(x, y, 1.3, '#d9bb7b65');
    }
    d.box(23, 32, 314, 414, '#0c26294d', 32);
    d.text(this.words.title, 180, 63, 23, '#ffedc8');
    const tally = this.words.tap + '  ' + (this.picked[0] + this.picked[1]) + ' / ' + this.notes.length;
    d.text(this.message_time && !this.game.over ? this.message : tally, 180, 99, 15, '#bed5bd', 270);
    for (let i = 0; i < this.notes.length; i++) {
      const x = 49.5 + i * 9;
      d.ball(x, 121, 2.8, i < this.picked[0] + this.picked[1] ? '#f9cf85' : '#436859');
    }
    for (let lane = 0; lane < 2; lane++) {
      const x = lanes[lane];
      d.line([x, 131, x, 351], '#6e9b7666', 3);
      for (let i = 0; i < 5; i++) {
        const y = 145 + i * 36, side = i % 2 ? 1 : -1;
        d.leaf(x + side * (11 + sway), y, 14, side * 0.6, i % 2 ? '#3b785c' : '#58916c');
      }
      const pressed = now - this.pressed[lane] < 0.12;
      d.oval(x, 399, 58, 10, '#081d20');
      d.box(x - 46, 364, 92, 30, '#906245', 8);
      for (let i = 0; i < 5; i++) d.line([x - 36 + i * 18, 366, x - 32 + i * 18, 393], '#573f35', 2);
      const pulse = this.reduced_motion ? 0 : (1 - this.clock.get_phase()) * 4;
      d.ring(x, 350, 31 + pulse, pressed ? '#fff3d4' : '#93b18b', pressed ? 4 : 2);
      d.ring(x, 350, 24, colors[lane] + '45', 7);
      d.text((lane === 0 ? this.words.left : this.words.right) + '  ' + this.picked[lane], x, 423, 13, '#c9d5bb');
    }
    for (const note of this.notes) {
      const until = note.at - now;
      if (note.done || until > 1.75 || until < -0.18) continue;
      const x = lanes[note.lane], y = 350 - until / 1.75 * 196;
      d.oval(x + 3, y + 12, 18, 6, '#081d204d');
      d.ball(x, y, 18, colors[note.lane]);
      d.ball(x - 5, y - 6, 5, '#fff0ca');
      d.line([x, y - 16, x + 3, y - 24], '#ab8655', 3);
      d.leaf(x + 9, y - 21, 9, 0.3, '#90bd79');
    }
    d.box(45, 456, 270, 3, '#477564', 2);
    d.box(45, 456, 270 * Math.min(1, now / exports.time), 3, '#f0c481', 2);
  }
}
const createScene = scene(Orchard);
exports.create = (game) => {
  const tree = createScene(game), cancel = tree.cancel.bind(tree);
  tree.cancel = () => { tree.current_scene?.quiet(); cancel(); };
  return tree;
};
