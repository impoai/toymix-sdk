'use strict';
const cap = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function layout(view) {
  const viewport = view?.player?.content,
    ux = view.z;
  const x = viewport?.x ?? 0,
    y = viewport ? viewport.y - 60 / ux : 0;
  const sw = viewport?.width ?? view.width,
    sh = viewport ? viewport.height + 60 / ux : view.height;
  const wide = sw / sh > 1.1;
  const s = wide ? Math.min(sw / 674, sh / 430) : Math.min(sw / 384, sh / 704);
  const w = wide ? cap(sw / s, 674, 834) : cap(sw / s, 384, 512),
    h = wide ? 430 : cap(sh / s, 704, 827);
  const X = x + (sw - w * s) / 2,
    Y = y + (sh - h * s) / 2;
  const pad = wide ? cap((w - 405) / 2, 133, 185) : 0;
  const side = wide ? pad + 12 : 0;
  const dock = wide ? 0 : cap(161 + (h - 704) * 0.24, 161, 193);
  const map = wide ? { x: pad, y: 0, w: w - pad - side, h } : { x: Math.max(0, (w - 436) / 2), y: 55, w: Math.min(w, 436), h: h - dock - 55 };
  const bottom = wide ? 0 : h - dock;
  const btn = (x, y, w, h) => ({ x, y, w, h });
  const hand = Array.from({ length: 4 }, (_, i) =>
    wide
      ? btn(w - side + 9, 32 + i * 71, side - 18, 62)
      : btn(9 + ((w - 12) * i) / 4, bottom + 30 + (dock - 161) * 0.19, (w - 36) / 4, 71 + (dock - 161) * 0.28),
  );
  const upgrade = wide
    ? btn(w - side + 9, 132, side - 18, 57)
    : btn(10, bottom + 32, w * 0.43, 65 + (dock - 161) * 0.33);
  const sell = wide
    ? btn(w - side + 9, 198, side - 18, 51)
    : btn(w * 0.43 + 17, bottom + 32, w * 0.31, 65 + (dock - 161) * 0.33);
  const back = wide
    ? btn(w - side + 9, 258, side - 18, 44)
    : btn(w * 0.74 + 24, bottom + 32, w * 0.26 - 34, 65 + (dock - 161) * 0.33);
  const action = wide
    ? btn(w - side + 9, 357, side - 18, 57)
    : btn(w * 0.513, h - 52 - (dock - 161) * 0.19, w * 0.487 - 10, 43);
  const speed = wide ? btn(w - side + 9, 316, side - 18, 32) : btn(w - 151, bottom - 42, 47, 40);
  const results = wide ? btn(w - side + 9, 325, side - 18, 52) : btn(w / 2 - 111, h - 66, 222, 49);
  const field = btn(w / 2 - 125, h / 2 + 93, 119, 43);
  const finish = btn(w / 2 + 6, h / 2 + 93, 119, 43);
  const resume = btn(w / 2 - 118, h / 2 + 35, 236, 49);
  const end = btn(w / 2 - 80, h / 2 + 93, 160, 38);
  return {
    X,
    Y,
    s,
    w,
    h,
    wide,
    pad,
    side,
    bottom,
    map,
    hand,
    upgrade,
    sell,
    back,
    action,
    speed,
    resume,
    end,
    results,
    field,
    finish,
    bounds: {
      x: (-view.x / view.z - X) / s,
      y: (-view.y / view.z - Y) / s,
      w: view.w / view.z / s,
      h: view.h / view.z / s,
    },
    toUI(p) {
      return { x: (p.x - X) / s, y: (p.y - Y) / s };
    },
    toWorld(p, Vector2) {
      return new Vector2(((p.x - map.x) * 384) / map.w, ((p.y - map.y) * 512) / map.h);
    },
    inWorld(p) {
      return p.x >= map.x && p.x <= map.x + map.w && p.y >= map.y && p.y <= map.y + map.h;
    },
  };
}
function hit(v, p) {
  const l = v.layout,
    { b } = v;
  const inside = (r) => p.x >= r.x - 2 && p.x <= r.x + r.w + 2 && p.y >= r.y - 2 && p.y <= r.y + r.h + 2;
  if (b.done) {
    if (!v.results) return inside(l.results) ? 'results' : '';
    if (inside(l.field)) return 'field';
    if (inside(l.finish)) return 'end';
    if (b.phase !== 'final' && inside(l.resume)) return 'resume';
    return '';
  }
  if (v.hold) {
    if (inside(l.resume)) return 'resume';
    if (inside(l.end)) return 'end';
    return '';
  }
  if (inside(l.action)) return 'action';
  if (inside(l.speed)) return 'speed';
  if (v.selected) {
    if (inside(l.upgrade)) return 'upgrade';
    if (inside(l.sell)) return 'sell';
    if (inside(l.back)) return 'back';
  } else {
    for (let i = 0; i < 4; i++) if (inside(l.hand[i])) return 'hand' + i;
  }
  if (l.inWorld(p)) return 'map';
  return '';
}
function closest(v, p) {
  const near = (item, dx, dy) => Math.hypot(item.x + dx - p.x, item.y + dy - p.y);
  let min = Infinity,
    id = -1;
  for (const pad of v.b.pads) {
    const n = Math.min(near(pad, 0, -3), near(pad, 0, pad.unit ? -27 : -3));
    if (n < min && n < (pad.unit ? 25 : 27)) {
      id = pad.i;
      min = n;
    }
  }
  return id;
}
function target(b, p) {
  let best = 1e5,
    mob = null;
  for (const m of b.targets) {
    const diff = Math.hypot(m.x - p.x, m.y - 11 - p.y);
    if (diff < best && diff < (m.kind === 3 ? 31 : 21)) {
      best = diff;
      mob = m;
    }
  }
  return mob;
}
module.exports = { layout, hit, closest, target };
