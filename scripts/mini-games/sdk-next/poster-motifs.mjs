import { bar, both, clamp, CREAM, disc, edge, height, INK, join, mix, NIGHT, poly, slab, WHITE, width } from './poster-canvas.mjs';

const LEAF = [72, 168, 104], WOOD = [138, 88, 62], GOLD = [255, 200, 87], SKY = [190, 232, 255];
const sides = [-1, 1], flat = { shade: 0 }, cast = { cast: true };
const list = (words) => words.split(' ');
const lighter = (color, amount = 0.35) => mix(color, WHITE, amount);
const deeper = (color, amount = 0.3) => mix(color, NIGHT, amount);

function eye({ p, ink }, x, y, r) {
  ink(p.disc(x, y, r), INK, flat);
  ink(p.disc(x - r * 0.3, y - r * 0.35, r * 0.34), WHITE, flat);
}
const starPoints = (outer, inner, x = 0, y = 0) => Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? inner : outer;
  return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
});
const heart = (p, x, y, r) => join(p.disc(x - r * 0.46, y - r * 0.3, r * 0.56), p.disc(x + r * 0.46, y - r * 0.3, r * 0.56),
  p.poly([[x - r * 0.95, y - r * 0.02], [x, y - r * 0.4], [x + r * 0.95, y - r * 0.02], [x, y + r * 1.02]]));

function face(k, ears) {
  const { p, ink, a, c } = k, pale = lighter(a, 0.62);
  ears(k);
  ink(p.oval(0, 0, 0.8, 0.7), a, cast);
  for (const s of sides) {
    ink(p.oval(s * 0.5, 0.2, 0.13, 0.085), c, { shade: 0, opacity: 0.55 });
    eye(k, s * 0.3, -0.06, 0.1);
  }
  ink(p.oval(0, 0.22, 0.27, 0.19), pale, { shade: 0.06 });
  ink(p.oval(0, 0.13, 0.08, 0.055), INK, flat);
  ink(join(p.bar(0, 0.17, 0, 0.25, 0.014), p.bar(0, 0.25, -0.1, 0.3, 0.014), p.bar(0, 0.25, 0.1, 0.3, 0.014)), INK, flat);
}

export const motifs = {
  fish: { words: list('fish fishing koi whale shark dolphin goldfish angler'), scene: 'deep', crowd: true, draw(k) {
    const { p, ink, a, b, c } = k;
    ink(p.poly([[0.42, 0], [1, -0.44], [0.86, 0], [1, 0.44]], 0.05), b, cast);
    ink(p.poly([[-0.24, -0.4], [0.2, -0.76], [0.4, -0.28]], 0.04), b);
    ink(p.oval(-0.1, 0, 0.74, 0.48), a, cast);
    ink(p.oval(-0.1, 0.2, 0.56, 0.22), lighter(a, 0.6), { shade: 0, opacity: 0.45 });
    ink(join(p.bar(0.1, -0.28, 0.1, 0.28, 0.05), p.bar(0.33, -0.18, 0.33, 0.18, 0.045)), c);
    ink(p.oval(-0.06, 0.12, 0.2, 0.1, 0.5), b);
    ink(p.disc(-0.48, -0.1, 0.14), WHITE, flat);
    eye(k, -0.51, -0.1, 0.085);
    ink(p.bar(-0.77, 0.12, -0.67, 0.16, 0.018), INK, flat);
  } },
  boat: { words: list('boat ship ferry sail sailing harbor harbour raft river tide captain pirate canoe'), scene: 'sea', draw({ p, ink, a, b, c }) {
    ink(p.bar(0, -0.88, 0, 0.24, 0.028), WOOD);
    ink(p.poly([[0.07, -0.82], [0.72, 0.08], [0.07, 0.08]], 0.03), CREAM, cast);
    ink(p.poly([[-0.07, -0.62], [-0.56, 0.08], [-0.07, 0.08]], 0.03), b, cast);
    ink(p.poly([[0.02, -1.02], [0.3, -0.93], [0.02, -0.84]], 0.01), c);
    ink(p.poly([[-0.86, 0.2], [0.86, 0.2], [0.56, 0.64], [-0.56, 0.64]], 0.06), a, cast);
    ink(p.slab(0, 0.27, 0.82, 0.035, 0.02), CREAM, { shade: 0.05 });
  } },
  rocket: { words: list('rocket spaceship astronaut launch ufo alien starship spacecraft'), scene: 'space', tilt: 0.42, draw({ p, ink, a, b, c }) {
    ink(p.oval(0, 0.9, 0.2, 0.36), c, { soft: 14 });
    ink(p.oval(0, 0.82, 0.11, 0.22), CREAM, { shade: 0, soft: 8 });
    for (const s of sides) ink(p.poly([[s * 0.26, 0.2], [s * 0.64, 0.74], [s * 0.22, 0.62]], 0.04), b, cast);
    const body = p.oval(0, -0.05, 0.37, 0.84);
    ink(body, CREAM, cast);
    ink(both(body, p.slab(0, -0.78, 0.6, 0.3)), a);
    ink(p.slab(0, 0.66, 0.21, 0.07, 0.03), b);
    ink(p.disc(0, -0.16, 0.18), b);
    ink(p.disc(0, -0.16, 0.12), SKY);
  } },
  planet: { words: list('planet moon orbit orbital comet gravity galaxy cosmic cosmos space saturn mars'), scene: 'space', tilt: -0.34, draw({ p, ink, a, b, c }) {
    const ring = p.edge(p.oval(0, 0, 1.08, 0.3), 0.055), globe = p.disc(0, 0, 0.64);
    ink(ring, b);
    ink(globe, a, cast);
    ink(both(globe, p.slab(0, -0.2, 1, 0.075)), lighter(a), { shade: 0, opacity: 0.6 });
    ink(both(globe, p.slab(0, 0.2, 1, 0.11)), deeper(a), { shade: 0, opacity: 0.4 });
    ink(p.oval(-0.24, -0.38, 0.17, 0.08, -0.6), WHITE, { shade: 0, opacity: 0.35 });
    ink(both(ring, p.slab(0, 0.6, 2, 0.6)), b);
    ink(p.disc(0.74, -0.76, 0.14), c, cast);
  } },
  star: { words: list('star starlight constellation wish twinkle'), scene: 'night', crowd: true, draw(k) {
    const { p, ink, a } = k;
    ink(p.poly(starPoints(0.8, 0.42), 0.08), mix(a, GOLD, 0.45), cast);
    for (const s of sides) eye(k, s * 0.17, 0, 0.065);
    ink(join(p.bar(-0.08, 0.14, 0, 0.18, 0.016), p.bar(0, 0.18, 0.08, 0.14, 0.016)), INK, flat);
  } },
  flower: { words: list('flower bloom garden petal blossom rose tulip daisy sunflower lotus plant bouquet'), scene: 'meadow', crowd: true, draw({ p, ink, a, b, c }) {
    ink(p.bar(0, 0.3, 0, 1.25, 0.045), LEAF);
    for (const s of sides) ink(p.oval(s * 0.22, 0.98, 0.24, 0.1, s * -0.5), LEAF);
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      ink(p.oval(Math.cos(angle) * 0.48, Math.sin(angle) * 0.48, 0.36, 0.19, angle), i % 2 ? a : lighter(a, 0.22), i % 3 ? {} : cast);
    }
    ink(p.disc(0, 0, 0.28), mix(c, GOLD, 0.5), cast);
    for (let i = 0; i < 7; i++) ink(p.disc(Math.cos(i * 0.9) * 0.15, Math.sin(i * 0.9) * 0.15, 0.025), b, flat);
  } },
  butterfly: { words: list('butterfly moth bee firefly dragonfly ladybug beetle insect ant caterpillar'), scene: 'meadow', crowd: true, draw({ p, ink, a, b, c }) {
    for (const s of sides) {
      ink(p.oval(s * 0.36, 0.32, 0.32, 0.26, s * 0.7), b, cast);
      ink(p.oval(s * 0.46, -0.28, 0.48, 0.34, s * -0.5), a, cast);
      ink(p.disc(s * 0.6, -0.36, 0.11), c);
      ink(p.disc(s * 0.42, 0.38, 0.08), lighter(b));
      ink(p.bar(0, -0.42, s * 0.22, -0.74, 0.016), INK, flat);
      ink(p.disc(s * 0.22, -0.74, 0.035), INK, flat);
    }
    ink(p.bar(0, -0.38, 0, 0.42, 0.065), INK);
  } },
  tree: { words: list('tree forest grove leaf leaves wood woods orchard bamboo jungle autumn'), scene: 'forest', draw({ p, ink, a, c }) {
    const green = mix(a, LEAF, 0.6);
    ink(p.poly([[-0.1, 0.2], [0.1, 0.2], [0.17, 1], [-0.17, 1]], 0.03), WOOD, cast);
    for (const s of sides) ink(p.disc(s * 0.4, 0.04, 0.4), deeper(green, 0.16), cast);
    ink(p.disc(0, -0.38, 0.5), green, cast);
    ink(p.disc(0, 0.06, 0.44), lighter(green, 0.1));
    for (const [x, y] of [[-0.42, 0.02], [0.34, -0.12], [0.02, -0.5], [0.12, 0.24], [-0.16, -0.2], [0.52, 0.14]]) ink(p.disc(x, y, 0.07), c, cast);
  } },
  mountain: { words: list('mountain climb climber peak summit alpine ski skiing avalanche cliff volcano'), scene: 'snow', draw({ p, ink, a, c }) {
    ink(p.poly([[-1.15, 0.8], [-0.25, -0.6], [0.3, 0.1], [0.55, -0.25], [1.2, 0.8]], 0.03), a, cast);
    ink(p.poly([[-0.25, -0.6], [0, -0.28], [-0.1, -0.2], [-0.22, -0.3], [-0.34, -0.16], [-0.46, -0.27]], 0.02), WHITE, { shade: 0.05 });
    ink(p.poly([[0.55, -0.25], [0.71, 0], [0.62, 0.05], [0.54, -0.04], [0.46, 0.06], [0.37, 0]], 0.02), WHITE, { shade: 0.05 });
    ink(p.bar(-0.25, -0.62, -0.25, -0.98, 0.016), INK, flat);
    ink(p.poly([[-0.24, -0.98], [0.06, -0.88], [-0.24, -0.78]], 0.01), c);
  } },
  cat: { words: list('cat kitty kitten kittens meow tiger lion fox wolf'), scene: 'meadow', draw(k) {
    face(k, ({ p, ink, a, c }) => {
      for (const s of sides) {
        ink(p.poly([[s * 0.68, -0.2], [s * 0.62, -0.96], [s * 0.12, -0.6]], 0.05), a, cast);
        ink(p.poly([[s * 0.58, -0.4], [s * 0.55, -0.8], [s * 0.28, -0.6]], 0.02), c);
      }
    });
    for (const s of sides) for (const y of [0.1, 0.2]) k.ink(k.p.bar(s * 0.56, y, s * 0.98, y * 2 - 0.16, 0.012), WHITE, flat);
  } },
  bear: { words: list('bear panda animal hamster mouse mice monkey koala pet zoo hedgehog raccoon capybara otter badger beaver'), scene: 'meadow', draw(k) {
    face(k, ({ p, ink, a, c }) => {
      for (const s of sides) { ink(p.disc(s * 0.54, -0.56, 0.25), a, cast); ink(p.disc(s * 0.54, -0.56, 0.13), c); }
    });
  } },
  rabbit: { words: list('rabbit bunny hare hop'), scene: 'meadow', draw(k) {
    face(k, ({ p, ink, a, c }) => {
      for (const s of sides) { ink(p.oval(s * 0.3, -0.88, 0.17, 0.5, s * 0.14), a, cast); ink(p.oval(s * 0.3, -0.86, 0.08, 0.34, s * 0.14), c); }
    });
  } },
  dog: { words: list('dog puppy corgi hound shepherd sheep'), scene: 'meadow', draw(k) {
    face(k, () => {});
    for (const s of sides) k.ink(k.p.oval(s * 0.74, -0.14, 0.2, 0.44, s * -0.24), deeper(k.a), cast);
  } },
  bird: { words: list('bird owl duck chick chicken penguin parrot feather nest wing flap crow swan sparrow'), scene: 'sky', crowd: true, draw(k) {
    const { p, ink, a, b, c } = k;
    ink(p.poly([[0.4, -0.08], [1, -0.32], [0.94, 0.1], [0.42, 0.24]], 0.04), b, cast);
    for (const x of [-0.14, 0.12]) ink(p.bar(x, 0.44, x, 0.74, 0.024), GOLD);
    ink(p.poly([[-0.48, -0.16], [-0.9, -0.02], [-0.48, 0.12]], 0.03), GOLD);
    ink(p.oval(0, 0, 0.62, 0.55), a, cast);
    ink(p.oval(-0.12, 0.22, 0.38, 0.28), lighter(a, 0.6), { shade: 0.05 });
    ink(p.oval(0.2, 0.02, 0.36, 0.22, 0.35), b, cast);
    ink(join(p.bar(-0.06, -0.5, 0.02, -0.74, 0.035), p.bar(-0.14, -0.5, -0.2, -0.7, 0.03)), c);
    ink(p.disc(-0.3, -0.18, 0.13), WHITE, flat);
    eye(k, -0.33, -0.18, 0.08);
  } },
  car: { words: list('car race racing racer road drive driver driving truck traffic taxi bus highway drift parking'), scene: 'road', grounded: 0.62, draw({ p, ink, a, c }) {
    ink(p.poly([[-0.56, 0], [-0.36, -0.42], [0.3, -0.42], [0.58, 0]], 0.07), deeper(a, 0.14), cast);
    ink(p.slab(0, 0.18, 0.94, 0.24, 0.15), a, cast);
    ink(p.poly([[-0.42, -0.06], [-0.29, -0.34], [-0.04, -0.34], [-0.04, -0.06]], 0.02), SKY);
    ink(p.poly([[0.06, -0.06], [0.06, -0.34], [0.26, -0.34], [0.43, -0.06]], 0.02), SKY);
    ink(p.slab(0, 0.2, 0.92, 0.028, 0.02), c, flat);
    ink(p.disc(-0.86, 0.12, 0.07), CREAM, flat);
    for (const s of sides) { ink(p.disc(s * 0.52, 0.42, 0.21), INK, cast); ink(p.disc(s * 0.52, 0.42, 0.1), CREAM); }
  } },
  ball: { words: list('ball bounce bouncing pinball basket basketball soccer football golf marble bowling tennis billiard dribble paddle'), scene: 'stage', crowd: true, grounded: 1, draw({ p, ink, a }) {
    const ball = p.disc(0, 0, 0.72), line = deeper(a, 0.62);
    ink(ball, a, { cast: true, shade: 0.26 });
    for (const s of sides) ink(both(ball, p.edge(p.disc(s * 0.98, 0, 0.72), 0.024)), line, flat);
    ink(both(ball, join(p.slab(0, 0, 0.8, 0.024), p.slab(0, 0, 0.024, 0.8))), line, flat);
    ink(p.oval(-0.3, -0.38, 0.2, 0.11, -0.7), WHITE, { shade: 0, opacity: 0.4, soft: 10 });
  } },
  blocks: { words: list('block brick stack stacking tower cube merge tile puzzle match sudoku tetris swap sort jigsaw word words letter number numbers'), scene: 'grid', common: true, draw({ p, ink, a, b, c }) {
    const rows = [[-0.52, 0.52, a], [0, 0.52, c], [0.52, 0.52, b], [-0.26, 0, b], [0.26, 0, a], [0, -0.52, c]];
    for (const [x, y, color] of rows) {
      ink(p.slab(x, y, 0.24, 0.24, 0.07), color, cast);
      ink(p.slab(x, y - 0.02, 0.15, 0.14, 0.04), lighter(color, 0.45), { shade: 0.06, opacity: 0.6 });
    }
  } },
  gem: { words: list('gem crystal jewel diamond treasure mine miner mining gold emerald ruby coin sapphire'), scene: 'cave', crowd: true, draw({ p, ink, a }) {
    const crown = [[-0.7, -0.26], [-0.4, -0.64], [0.4, -0.64], [0.7, -0.26]], tip = [0, 0.8], left = [-0.24, -0.26], right = [0.24, -0.26];
    ink(p.poly([...crown, tip], 0.02), a, cast);
    ink(p.poly([crown[0], crown[1], left]), lighter(a, 0.3), flat);
    ink(p.poly([crown[1], crown[2], right, left]), lighter(a, 0.62), flat);
    ink(p.poly([crown[2], crown[3], right]), lighter(a, 0.2), flat);
    ink(p.poly([crown[0], left, tip]), lighter(a, 0.14), flat);
    ink(p.poly([left, right, tip]), lighter(a, 0.42), flat);
    ink(p.poly([right, crown[3], tip]), deeper(a, 0.24), flat);
  } },
  cake: { words: list('cake candy cookie cupcake dessert bakery bake chef cook cooking kitchen food fruit apple sushi ramen noodle dumpling bento pizza burger chocolate donut tea coffee icecream'), scene: 'table', grounded: 0.84, draw({ p, ink, a, b, c }) {
    ink(p.poly([[-0.52, 0.14], [0.52, 0.14], [0.36, 0.78], [-0.36, 0.78]], 0.04), b, cast);
    for (const x of [-0.3, -0.1, 0.1, 0.3]) ink(p.bar(x * 1.3, 0.2, x * 0.95, 0.76, 0.022), lighter(b, 0.45), { shade: 0, opacity: 0.7 });
    ink(p.oval(0, 0.1, 0.66, 0.25), a, cast);
    ink(p.oval(0, -0.15, 0.5, 0.23), lighter(a, 0.12), cast);
    ink(p.oval(0, -0.38, 0.32, 0.19), lighter(a, 0.26), cast);
    ink(p.disc(0, -0.62, 0.14), c, cast);
    ink(p.bar(0, -0.74, 0.12, -0.94, 0.016), LEAF);
    for (const [x, y, turn] of [[-0.4, 0.08, 0.6], [-0.14, 0.18, -0.4], [0.2, 0.1, 0.9], [0.44, 0.14, -0.7], [-0.2, -0.14, 0.2], [0.16, -0.18, -0.9], [0.02, -0.34, 0.5]])
      ink(p.slab(x, y, 0.05, 0.016, 0.014, turn), CREAM, flat);
  } },
  music: { words: list('music note beat rhythm song piano drum guitar melody chord sound violin concert dance'), scene: 'sound', common: true, draw({ p, ink, a }) {
    ink(join(p.oval(-0.44, 0.52, 0.27, 0.2, -0.35), p.oval(0.42, 0.36, 0.27, 0.2, -0.35), p.bar(-0.21, 0.46, -0.21, -0.5, 0.05), p.bar(0.65, 0.3, 0.65, -0.66, 0.05),
      p.poly([[-0.24, -0.6], [0.68, -0.76], [0.68, -0.48], [-0.24, -0.32]], 0.02)), a, cast);
  } },
  lantern: { words: list('lantern lamp candle torch campfire flame fire ember glow night dream'), scene: 'night', draw({ p, ink, a, glow }) {
    const amber = mix(a, GOLD, 0.6), [x, y] = [width / 2, 590];
    if (p.size > 100) glow(x, y, 380, GOLD, 0.5);
    ink(p.edge(p.disc(0, -0.72, 0.2), 0.028), INK);
    ink(p.slab(0, 0.02, 0.5, 0.54, 0.22), amber, cast);
    ink(p.oval(0, 0.04, 0.32, 0.4), CREAM, { shade: 0, opacity: 0.85, soft: 40 });
    ink(join(p.slab(-0.24, 0.02, 0.018, 0.5), p.slab(0.24, 0.02, 0.018, 0.5)), deeper(amber, 0.5), { shade: 0, opacity: 0.55 });
    for (const s of sides) ink(p.slab(0, s * 0.56, 0.38, 0.075, 0.03), INK);
  } },
  cards: { words: list('card poker solitaire deck tarot blackjack rummy'), scene: 'table', draw({ p, ink, a, b, c }) {
    for (const [s, color] of [[-1, b], [1, c]]) {
      ink(p.slab(s * 0.42, 0.1, 0.36, 0.54, 0.07, s * 0.3), color, cast);
      ink(p.slab(s * 0.42, 0.1, 0.28, 0.46, 0.05, s * 0.3), lighter(color, 0.3), { shade: 0.05 });
    }
    ink(p.slab(0, -0.04, 0.4, 0.6, 0.07), CREAM, { cast: true, shade: 0.06 });
    ink(heart(p, 0, -0.02, 0.24), a);
    for (const s of sides) ink(heart(p, s * -0.27, s * -0.48 - 0.03, 0.06), a, flat);
  } },
  heart: { words: list('heart love valentine kiss hug cuddle'), scene: 'stage', crowd: true, draw({ p, ink, a }) {
    ink(heart(p, 0, 0, 0.72), a, { cast: true, shade: 0.22 });
    ink(p.oval(-0.42, -0.36, 0.17, 0.1, -0.7), WHITE, { shade: 0, opacity: 0.45, soft: 8 });
  } },
  shield: { words: list('guard guardian defense defence defend castle knight kingdom sword battle hero dragon warrior fortress siege monster dungeon quest ninja'), scene: 'sky', draw({ p, ink, a, b, c }) {
    const outline = [[-0.68, -0.62], [0, -0.82], [0.68, -0.62], [0.62, 0.14], [0, 0.88], [-0.62, 0.14]];
    ink(p.poly(outline, 0.06), b, cast);
    ink(p.poly(outline.map(([x, y]) => [x * 0.82, y * 0.82]), 0.04), a);
    ink(p.poly(starPoints(0.36, 0.17, 0, -0.06), 0.03), mix(c, GOLD, 0.4), cast);
  } },
  ghost: { words: list('ghost spooky slime jelly blob goo squishy halloween spirit'), scene: 'cave', draw(k) {
    const { p, ink, a, c } = k;
    ink(join(p.disc(0, -0.12, 0.62), p.slab(0, 0.32, 0.72, 0.36, 0.24)), a, cast);
    ink(p.oval(-0.3, -0.44, 0.16, 0.09, -0.7), WHITE, { shade: 0, opacity: 0.45, soft: 8 });
    for (const s of sides) { eye(k, s * 0.24, -0.06, 0.11); ink(p.oval(s * 0.46, 0.14, 0.1, 0.06), c, { shade: 0, opacity: 0.6 }); }
    ink(p.oval(0, 0.16, 0.09, 0.07), INK, flat);
  } },
  drop: { words: list('water ink paint drop droplet liquid bubble rain fluid ferro magnet splash pool pond wave ripple aqua'), scene: 'deep', crowd: true, common: true, draw({ p, ink, a, b }) {
    ink(join(p.disc(0, 0.2, 0.56), p.poly([[-0.49, -0.07], [0, -0.96], [0.49, -0.07]])), a, { cast: true, shade: 0.24 });
    ink(p.oval(0.06, 0.42, 0.34, 0.2), lighter(b, 0.3), { shade: 0, opacity: 0.35, soft: 30 });
    ink(p.oval(-0.24, 0.06, 0.09, 0.2, 0.35), WHITE, { shade: 0, opacity: 0.55, soft: 8 });
  } },
  house: { words: list('house home room apartment village town city shop hotel inn building builder street market'), scene: 'city', draw({ p, ink, a, b, c }) {
    ink(p.slab(0.4, -0.5, 0.09, 0.24, 0.02), deeper(b));
    ink(p.slab(0, 0.36, 0.6, 0.48, 0.05), a, cast);
    ink(p.poly([[-0.8, -0.06], [0, -0.78], [0.8, -0.06]], 0.05), b, cast);
    ink(p.slab(0, 0.56, 0.15, 0.28, 0.06), c);
    ink(p.disc(0.08, 0.58, 0.022), INK, flat);
    for (const s of sides) {
      ink(p.slab(s * 0.36, 0.26, 0.13, 0.13, 0.03), GOLD);
      ink(join(p.slab(s * 0.36, 0.26, 0.13, 0.012), p.slab(s * 0.36, 0.26, 0.012, 0.13)), deeper(a, 0.5), flat);
    }
  } },
  robot: { words: list('robot machine android mech circuit cyber laser neon'), scene: 'grid', draw({ p, ink, a, b, c }) {
    ink(p.bar(0, -0.5, 0, -0.8, 0.03), INK);
    ink(p.disc(0, -0.86, 0.1), c, cast);
    for (const s of sides) ink(p.slab(s * 0.74, 0, 0.1, 0.22, 0.05), b, cast);
    ink(p.slab(0, 0, 0.7, 0.56, 0.18), a, cast);
    ink(p.slab(0, -0.04, 0.54, 0.36, 0.13), INK);
    for (const s of sides) ink(p.disc(s * 0.23, -0.1, 0.1), lighter(c, 0.4), flat);
    ink(p.slab(0, 0.15, 0.16, 0.028, 0.028), lighter(c, 0.4), flat);
  } },
  clock: { words: list('clock watch hourglass minute midnight alarm'), scene: 'stage', common: true, draw({ p, ink, a, b, c }) {
    ink(p.disc(0, 0, 0.78), a, cast);
    ink(p.disc(0, 0, 0.64), CREAM, { shade: 0.05 });
    for (let i = 0; i < 12; i++) ink(p.disc(Math.cos(i * Math.PI / 6) * 0.52, Math.sin(i * Math.PI / 6) * 0.52, i % 3 ? 0.022 : 0.04), INK, flat);
    ink(p.bar(0, 0, 0.2, -0.24, 0.04), INK, flat);
    ink(p.bar(0, 0, -0.12, -0.42, 0.028), b, flat);
    ink(p.disc(0, 0, 0.06), c, flat);
  } },
  orb: { words: [], scene: 'stage', draw({ p, ink, a, b, c, roll }) {
    ink(p.edge(p.disc(0, 0, 0.98), 0.016), b, { shade: 0, opacity: 0.65 });
    ink(p.edge(p.disc(0, 0, 0.72), 0.024), c, { shade: 0, opacity: 0.8 });
    ink(p.disc(0, 0, 0.44), a, { cast: true, shade: 0.26 });
    ink(p.oval(-0.17, -0.22, 0.13, 0.08, -0.7), WHITE, { shade: 0, opacity: 0.45, soft: 8 });
    for (const [far, r, color] of [[0.72, 0.12, c], [0.98, 0.09, a], [0.98, 0.14, b]]) {
      const angle = roll() * Math.PI * 2;
      ink(p.disc(Math.cos(angle) * far, Math.sin(angle) * far, r), color, cast);
    }
  } },
};

function sprinkle({ layer, roll }, count, color, low, high) {
  for (let i = 0; i < count; i++) {
    const x = roll() * width, y = low + roll() * (high - low), r = 1.2 + roll() * roll() * 4.5, dot = disc(x, y, r), opacity = 0.35 + roll() * 0.6;
    layer([x - r - 1, y - r - 1, x + r + 1, y + r + 1], (px, py) => clamp(0.5 - dot.at(px, py)) * opacity, color);
  }
}
function cloud({ ink }, x, y, r, opacity = 0.75) {
  ink(join(disc(x, y, r), disc(x - r * 0.95, y + r * 0.28, r * 0.68), disc(x + r, y + r * 0.22, r * 0.76), slab(x, y + r * 0.62, r * 1.62, r * 0.38, r * 0.36)), WHITE, { shade: 0.06, opacity });
}
const pine = (x, y, tall) => join(poly([[x - tall * 0.3, y], [x, y - tall * 0.62], [x + tall * 0.3, y]]), poly([[x - tall * 0.23, y - tall * 0.3], [x, y - tall * 0.84], [x + tall * 0.23, y - tall * 0.3]]),
  poly([[x - tall * 0.15, y - tall * 0.6], [x, y - tall], [x + tall * 0.15, y - tall * 0.6]]));
const sun = ({ ink, glow, c }, x, y, r) => { glow(x, y, r * 3.4, CREAM, 0.6); ink(disc(x, y, r), mix(c, CREAM, 0.6), { shade: 0.05 }); };

export const scenes = {
  sky: { colors: ['4aa9dc', 'ff7a59', 'ffd166', '7a6ff0'], back(k) {
    sun(k, 566, 214, 66); cloud(k, 150, 250, 54); cloud(k, 610, 420, 40, 0.6); cloud(k, 90, 700, 46, 0.5);
    k.ridge(1000, 70, 150, 1, mix(k.back, LEAF, 0.45)); k.ridge(1120, 50, 110, 4, mix(k.back, LEAF, 0.7));
  } },
  sea: { colors: ['2b8fc4', 'ff7a59', 'ffd166', '7fe3e0'], words: list('sea harbor sail island tide'), back(k) {
    sun(k, 560, 230, 70); cloud(k, 160, 260, 50); cloud(k, 420, 150, 34, 0.55);
    k.ridge(700, 18, 70, 0.4, mix(k.back, [30, 110, 170], 0.5));
  }, front(k) {
    k.ridge(728, 20, 62, 2, mix(k.back, [24, 128, 190], 0.6), 0.94); k.ridge(880, 24, 78, 3.4, mix(k.back, [18, 104, 168], 0.7), 0.95); k.ridge(1040, 26, 92, 5, mix(k.back, [14, 78, 138], 0.75), 0.95);
  } },
  deep: { colors: ['0f6f9a', 'ff8a5c', 'ffd166', '7fe3e0'], words: list('underwater ocean aquarium reef coral undersea'), back(k) {
    for (const [x, spread] of [[120, 60], [330, 84], [560, 66]]) k.ink(poly([[x - 26, -20], [x + 26, -20], [x + 90 + spread, 1000], [x + 20 - spread, 1000]]), WHITE, { shade: 0, opacity: 0.07, soft: 30 });
    k.ridge(1090, 44, 120, 2, mix(k.back, NIGHT, 0.3)); k.ridge(1170, 30, 80, 5, mix(k.back, NIGHT, 0.46));
    for (const [x, tall] of [[92, 210], [150, 140], [616, 180], [668, 250]]) k.ink(join(bar(x, 1190, x + 14, 1190 - tall * 0.5, 13), bar(x + 14, 1190 - tall * 0.5, x - 8, 1190 - tall, 10)), mix(k.b, LEAF, 0.55));
  }, front(k) {
    for (let i = 0; i < 14; i++) { const r = 7 + k.roll() * 20; k.ink(edge(disc(40 + k.roll() * 640, 140 + k.roll() * 900, r), 2), WHITE, { shade: 0, opacity: 0.45 }); }
  } },
  space: { colors: ['1d1850', 'ff8a5c', '7c6cff', 'ffd36b'], words: list('space galaxy cosmos cosmic orbit asteroid universe nebula'), back(k) {
    sprinkle(k, 130, WHITE, 0, 1040);
    k.ink(disc(118, 250, 46), mix(k.c, k.back, 0.25)); k.ink(disc(360, 1700, 640), mix(k.b, k.back, 0.4), { shade: 0.3 });
  } },
  night: { colors: ['1b2452', 'ffb454', '7aa2ff', 'ff7a8a'], words: list('night midnight dream moonlight sleep starry'), back(k) {
    sprinkle(k, 90, WHITE, 0, 860);
    k.glow(560, 220, 240, CREAM, 0.4); k.ink(both(disc(560, 220, 62), { at: (x, y) => 58 - Math.hypot(x - 588, y - 202), box: [0, 0, width, height] }), CREAM, { shade: 0.05 });
    k.ridge(960, 80, 160, 1.4, mix(k.back, [60, 80, 150], 0.35)); k.ridge(1090, 60, 120, 4, mix(k.back, NIGHT, 0.4));
  } },
  meadow: { colors: ['7ccbb5', 'ff6f91', 'ffc75f', '6c7bff'], words: list('meadow spring picnic farm field'), back(k) {
    sun(k, 150, 220, 58); cloud(k, 560, 240, 46); cloud(k, 310, 130, 30, 0.5);
    k.ridge(900, 70, 170, 0.6, mix(k.back, LEAF, 0.45)); k.ridge(1040, 56, 130, 3, mix(k.back, LEAF, 0.75));
    for (let i = 0; i < 26; i++) { const y = 1080 + k.roll() * 180, x = k.roll() * width, r = 4 + (y - 1080) / 30; k.ink(disc(x, y, r), [k.a, k.b, k.c, WHITE][i % 4], { shade: 0.08 }); }
  } },
  forest: { colors: ['2f7d6a', 'ffb84d', 'ff7a59', 'a7e08c'], words: list('forest jungle woods grove camp'), back(k) {
    sun(k, 540, 230, 60);
    const far = mix(k.back, WHITE, 0.12), near = mix(k.back, NIGHT, 0.32);
    for (let i = 0; i < 8; i++) k.ink(pine(20 + i * 100, 960, 230 + k.roll() * 130), far, { shade: 0.08 });
    k.ridge(940, 26, 120, 1, far);
    for (let i = 0; i < 6; i++) if (i < 2 || i > 3) k.ink(pine(20 + i * 136, 1120, 330 + k.roll() * 130), near);
    k.ridge(1090, 30, 140, 4, near);
  } },
  snow: { colors: ['7db8e8', 'ff7a59', '5f6fd8', 'ffd166'], words: list('snow snowy ice icy winter frozen frost blizzard'), back(k) {
    cloud(k, 170, 230, 50); cloud(k, 580, 320, 40, 0.6);
    k.ridge(900, 90, 180, 2, mix(k.back, WHITE, 0.4)); k.ridge(1040, 54, 130, 5, mix(k.back, WHITE, 0.78));
  }, front(k) { sprinkle(k, 90, WHITE, 0, height); } },
  city: { colors: ['41508f', 'ff9a62', 'ffd166', '5ed0c0'], words: list('city town skyline street downtown rooftop'), back(k) {
    const far = mix(k.back, WHITE, 0.14), near = mix(k.back, NIGHT, 0.34);
    for (let i = 0; i < 8; i++) { const tall = 260 + k.roll() * 300; k.ink(slab(40 + i * 96, 1040 - tall / 2, 44, tall / 2, 6), far, { shade: 0.08 }); }
    for (let i = 0; i < 6; i++) {
      const tall = 220 + k.roll() * 240, x = 50 + i * 126;
      k.ink(slab(x, 1200 - tall / 2, 56, tall / 2, 6), near);
      for (let row = 0; row < Math.floor(tall / 44) - 1; row++) for (const s of [-24, 0, 24]) if (k.roll() > 0.4) k.ink(slab(x + s, 1200 - tall + 34 + row * 44, 7, 10, 2), GOLD, { shade: 0, opacity: 0.8 });
    }
    k.ridge(1190, 8, 200, 0, mix(k.back, NIGHT, 0.5));
  } },
  road: { colors: ['f08a5d', '3d7dff', 'ffd166', '2fc4b2'], words: list('road highway race racing'), back(k) {
    sun(k, 520, 300, 90); cloud(k, 170, 250, 48); k.ridge(660, 70, 120, 1, mix(k.back, NIGHT, 0.26));
    k.ink(slab(360, 800, 380, 110), [70, 68, 92]);
    for (let i = 0; i < 5; i++) k.ink(slab(60 + i * 150, 812, 40, 6, 3), CREAM, flat);
    k.ridge(925, 14, 160, 3, mix(k.back, LEAF, 0.55)); k.ridge(1090, 50, 130, 5, mix(k.back, LEAF, 0.8));
  } },
  cave: { colors: ['33285c', '5ee0d0', 'ff8ac2', 'ffd166'], words: list('cave cavern mine underground dungeon'), back(k) {
    k.ridge(1080, 70, 90, 1, mix(k.back, NIGHT, 0.34));
    for (const [x, y, tall, color] of [[70, 1210, 300, k.b], [150, 1230, 200, k.c], [664, 1210, 340, k.a], [580, 1230, 210, k.b]]) {
      k.ink(poly([[x - tall * 0.16, y], [x - tall * 0.13, y - tall * 0.7], [x, y - tall], [x + tall * 0.13, y - tall * 0.7], [x + tall * 0.16, y]]), mix(color, k.back, 0.35), { shade: 0.3 });
      k.ink(poly([[x - tall * 0.13, y - tall * 0.7], [x, y - tall], [x, y], [x - tall * 0.16, y]]), WHITE, { shade: 0, opacity: 0.16 });
    }
    sprinkle(k, 60, lighter(k.b), 80, 1100);
  } },
  table: { colors: ['f2a48f', 'ff6f7d', '5bb8a6', 'ffd166'], back(k) {
    for (let row = 0; row < 8; row++) for (let i = 0; i < 6; i++) k.ink(disc(40 + i * 130 + (row % 2) * 65, 50 + row * 112, 15), WHITE, { shade: 0, opacity: 0.16 });
    k.ink(slab(360, 1130, 520, 330, 40), mix(k.back, CREAM, 0.5), { cast: true, shade: 0.12 });
  } },
  sound: { colors: ['3a2a78', 'ff6fa5', '5ee0d0', 'ffd166'], words: list('piano rhythm music concert'), back(k) {
    for (const r of [330, 440, 560]) k.ink(edge(disc(360, 590, r), 3), WHITE, { shade: 0, opacity: 0.16 });
    for (let i = 0; i < 15; i++) { const tall = 60 + k.roll() * 250; k.ink(slab(24 + i * 48, 1280 - tall / 2, 16, tall / 2, 12), mix(k.b, k.c, i / 14), { shade: 0.2, opacity: 0.85 }); }
  } },
  grid: { colors: ['4b5bd6', 'ff7a8a', 'ffd166', '4fd1a5'], back(k) {
    for (let row = 0; row < 13; row++) for (let i = 0; i < 7; i++) if (k.roll() > 0.35) k.ink(slab(48 + i * 104, 52 + row * 104, 44, 44, 14), WHITE, { shade: 0, opacity: 0.05 + k.roll() * 0.08 });
  } },
  stage: { colors: ['6a4fd0', 'ff8a5c', '5ee0d0', 'ffd166'], back(k) {
    const from = k.roll() * Math.PI;
    k.layer([0, 0, width, height], (x, y) => {
      const dx = x - 360, dy = y - 590, far = Math.hypot(dx, dy);
      return clamp(0.5 + Math.sin(Math.atan2(dy, dx) * 11 + from) * far / 11) * 0.13 * clamp(1.25 - far / 820);
    }, WHITE);
    for (let i = 0; i < 26; i++) k.ink(slab(k.roll() * width, k.roll() * height, 5 + k.roll() * 9, 4 + k.roll() * 4, 3, k.roll() * 3), [k.a, k.b, k.c, WHITE][i % 4], { shade: 0, opacity: 0.6 });
  } },
};
