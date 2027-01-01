'use strict';
const {
  Node2D,
  Vector2,
  Vector2i,
  Rect2i,
  TileMapLayer,
  TileMapPattern,
  NavigationMap2D,
  NavigationAgent2D,
  InputEventScreenTouch,
  scene,
} = require('../../sdk/1.5/godot');
const words = require('./words.json');
const progress = (note) => globalThis.wx?.experimental?.progress?.(note);
const V = (x, y) => new Vector2(x, y),
  I = (x, y) => new Vector2i(x, y),
  cream = '#fff2cf',
  ink = '#184953';
exports.bg = ink;
exports.words = words;
exports.goal = true;
exports.fps = 60;
exports.cover = (d) =>
  d.tile('#78bba4', '#245569', () => {
    d.box(39, 0, 23, 100, '#307e98');
    d.box(34, 34, 34, 14, '#edb96f', 4);
    d.ball(20, 65, 11, cream);
    d.ball(79, 27, 11, cream);
    d.ball(18, 62, 2, ink);
    d.ball(77, 24, 2, ink);
    d.ball(13, 57, 5, '#e7ae90'); d.ball(27, 57, 5, '#e7ae90');
    d.ball(79, 29, 3, '#ef9767');
  });
class RiverMouse extends Node2D {
  number = 0;
  velocity = V(0, 0);
  agent = this.add_child(new NavigationAgent2D());
  receiveVelocity = (velocity = Vector2.ZERO) => {
    if (this.is_inside_tree() && !this.is_queued_for_deletion()) this.velocity = velocity;
  };
  _enter_tree() {
    this.agent.velocity_computed.connect(this.receiveVelocity);
  }
  _exit_tree() {
    this.agent.velocity_computed.disconnect(this.receiveVelocity);
    this.velocity = V(0, 0);
  }
}
class River extends Node2D {
  /** @type {RiverMouse[]} */
  friends = [];
  _ready() {
    this.w = words[this.game.language] ?? words.en;
    this.clock = 0;
    this.started = false;
    this.open = -1;
    this.hazard = -1;
    this.sent = 0;
    this.friends = [];
    this.delivered = 0;
    this.map = new NavigationMap2D(new Rect2i(0, 0, 9, 8), V(34, 34), V(44, 117));
    this.tiles = this.add_child(new TileMapLayer(V(34, 34)));
    this.tiles.position = V(27, 100);
    this.tiles.sources.set(0, (node, rect, id, atlas) => this.paintTile(rect.position, id, atlas.x));
    this.tiles.sources.set(1, (node, rect, id) => this.paintTile(rect.position, id, 0));
    const variants = Array.from({ length: 16 }, (_, mask) => ({
      mask,
      source: 0,
      atlas: I(mask, 0),
    }));
    this.tiles.define_terrain(0, 0, variants);
    const land = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) if (x !== 4) land.push(I(x, y));
    this.tiles.set_cells_terrain_connect(land, 0, 0);
    const bridge = new TileMapPattern();
    bridge.set_cell(I(0, 0), 1, I(0, 0));
    this.tiles.set_pattern(I(4, 2), bridge);
    this.tiles.set_pattern(I(4, 5), bridge);
    this.disconnectMap = this.tiles.sync_navigation(this.map);
    this.map.set_obstacle('sluice', [I(4, 2), I(4, 5)]);
    this.drawAbove = this.add_child(new Node2D());
    this.drawAbove._draw = () => this.markers();
  }
  scoreSheet() { return { line: this.delivered + ' / 6' }; }
  _exit_tree() {
    this.disconnectMap?.();
  }
  _unhandled_input(e) {
    if (!(e instanceof InputEventScreenTouch) || !e.pressed || this.game.over) return;
    const p = e.world_position;
    if (p.y > 427 && p.x > 258) {
      this.game.finish(false);
      progress({ result: 'quit' });
      return;
    }
    if (p.x < 140 || p.x > 220 || p.y < 145 || p.y > 337) return;
    this.started = true;
    this.open = p.y < 237 ? 0 : 1;
    this.updateGates();
  }
  updateGates() {
    this.map.set_obstacle('sluice', [I(4, this.open === 0 ? 5 : 2)]);
    this.map.set_obstacle('log', this.hazard < 0 ? [] : [I(4, this.hazard === 0 ? 2 : 5)]);
  }
  spawn() {
    const friend = this.add_child(new RiverMouse());
    friend.position = this.map.map_to_world(I(1, 2 + (this.sent % 3)));
    const agent = friend.agent;
    agent.navigation_map = this.map;
    agent.target_position = this.map.map_to_world(I(7, 3));
    agent.radius = 7;
    agent.max_speed = 38;
    agent.path_desired_distance = 3;
    agent.neighbor_distance = 80;
    agent.time_horizon = 0.65;
    friend.number = this.sent++;
    friend._draw = () => {
      const d = this.game.d,
        bob = this.get_tree().reduced_motion ? 0 : Math.sin(this.game.t * 7 + friend.number) * 1.2;
      d.oval(0, 8, 10, 4, '#16494950');
      d.ball(0, bob, 9, friend.number % 2 ? '#ffd49d' : cream);
      d.ball(-6, -8 + bob, 4, '#d3aa7d');
      d.ball(5, -8 + bob, 4, '#d3aa7d');
      d.ball(3, -1 + bob, 1.7, ink);
      d.line([-9, 3, -13, 7], '#bc9670', 2);
      d.star(-1, 4 + bob, 3, '#ea9367', 4);
    };
    this.friends.push(friend);
  }
  _physics_process(dt) {
    if (!this.started || this.game.over) return;
    this.clock += dt;
    const phase = Math.floor(this.clock / 7) % 3,
      hazard = phase === 0 ? -1 : phase - 1;
    if (hazard !== this.hazard) {
      this.hazard = hazard;
      this.updateGates();
    }
    if (this.sent < 6 && this.clock > this.sent * 2.6) this.spawn();
    for (const friend of this.friends) {
      const next = friend.position.add(friend.velocity.mul(dt));
      if (this.map.is_segment_walkable(friend.position, next)) friend.position = next;
      if (friend.agent.is_target_reached()) {
        this.delivered++;
        this.game.gain(100, friend.position.x, friend.position.y);
        friend.queue_free();
      }
    }
    this.friends = this.friends.filter((f) => !f.is_queued_for_deletion());
    if (this.delivered === 6) this.game.finish(true);
    else if (this.clock > 48) this.game.finish(false);
  }
  _draw() {
    const d = this.game.d,
      time = this.get_tree().reduced_motion ? 0 : this.game.t;
    d.box(0, 0, 360, 480, d.gradient(0, 0, 340, 480, '#cae0b4', '#8abeae', '#4b9299'));
    d.cloud(46, 56, 29, '#edf2c28a');
    d.cloud(302, 52, 35, '#edf2c28a');
    d.box(19, 92, 322, 290, '#476b62', 18);
    d.box(23, 96, 314, 282, '#4b9aa2', 14);
    for (let i = 0; i < 20; i++) {
      const y = 110 + ((i * 29 + time * 13) % 262);
      d.line([168, y, 177, y + 2, 191, y], '#bce3cb70', 1.7);
    }
    d.text(this.w.title, 180, 34, 23, ink, 324);
    d.text(this.w.begin, 180, 67, 12, ink, 330);
    d.box(17, 391, 326, 29, '#e2e5b6', 10);
    for (let i = 0; i < 6; i++) {
      const x = 75 + i * 42, home = i < this.delivered;
      d.ball(x - 6, 400, 4, home ? '#de9366' : '#94af7c');
      d.ball(x + 6, 400, 4, home ? '#de9366' : '#94af7c');
      d.oval(x, 406, 9, 8, home ? cream : '#b7c98e');
      if (home) {
        d.ball(x - 4, 405, 1.35, ink); d.ball(x + 4, 405, 1.35, ink);
        d.oval(x, 409, 2, 1.5, '#c96a56');
      }
    }
    d.text(this.delivered + ' / 6', 72, 449, 20, cream, 100);
    d.text(Math.max(0, 48 - Math.floor(this.clock)) + 's', 185, 449, 17, cream, 80);
    if (this.game.over) return;
    d.box(264, 430, 80, 36, '#35636b', 12);
    d.text(this.w.end, 304, 449, 13, cream, 74);
  }
  paintTile(p, id, mask) {
    const d = this.game.d,
      x = p.x,
      y = p.y;
    if (id.x === 4) {
      const gate = id.y === 2 ? 0 : 1,
        open = this.open === gate,
        blocked = this.hazard === gate;
      d.box(x - 2, y + 4, 38, 27, open ? '#f1c67b' : '#796b57', 3);
      for (let i = 0; i < 4; i++) d.line([x + i * 9, y + 6, x + i * 9, y + 28], '#956f4b', 1.4);
      if (!open) d.line([x + 4, y + 5, x + 29, y + 28, x + 29, y + 5, x + 4, y + 28], '#ef9867', 3);
      if (blocked) {
        d.oval(x + 18, y + 22, 31, 5, '#18495355');
        d.box(x - 10, y + 10, 55, 12, '#725848', 6);
        d.oval(x + 40, y + 16, 5, 6, '#deb174');
        d.oval(x + 40, y + 16, 2.5, 3.5, '#925f42');
        d.line([x - 5, y + 13, x + 39, y + 16], '#bd9f6a', 2);
      }
      return;
    }
    d.box(x, y, 34, 34, (id.x + id.y) % 2 ? '#a5c783' : '#b8d493', 3);
    const edges = [
      [x, y, x + 34, y],
      [x + 34, y, x + 34, y + 34],
      [x, y + 34, x + 34, y + 34],
      [x, y, x, y + 34],
    ];
    for (let i = 0; i < 4; i++) if (!(mask & (1 << i))) d.line(edges[i], '#e4dfa3', 3);
    if ((id.x * 7 + id.y * 3) % 11 === 0) {
      d.line([x + 17, y + 28, x + 17, y + 16], '#5f9667', 2);
      d.ball(x + 15, y + 14, 4, '#f7eac1');
      d.ball(x + 20, y + 15, 4, '#e9b77d');
    }
  }
  markers() {
    const d = this.game.d,
      p = this.map.map_to_world(I(7, 3));
    d.oval(p.x, p.y + 12, 21, 6, '#3d665e70');
    d.box(p.x - 17, p.y - 12, 34, 27, '#d89e68', 4);
    d.poly([p.x - 24, p.y - 12, p.x, p.y - 31, p.x + 24, p.y - 12], '#546b52');
    d.box(p.x - 5, p.y + 2, 10, 14, ink, 3);
    d.star(p.x, p.y - 16, 5, cream, 4);
    for (const y of [185, 287])
      d.ring(180, y, 23, this.open === (y === 185 ? 0 : 1) ? cream : '#ffdf885e', 2);
  }
}
exports.create = scene(River);
