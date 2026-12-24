'use strict';
const { clamp, lerp, fposmod, is_equal_approx, cubic_interpolate } = require('./math');
const byte = (x) => Math.round(clamp(x, 0, 1) * 255);
const names = {
  ALICE_BLUE: 'f0f8ff',
  ANTIQUE_WHITE: 'faebd7',
  AQUA: '00ffff',
  AQUAMARINE: '7fffd4',
  AZURE: 'f0ffff',
  BEIGE: 'f5f5dc',
  BISQUE: 'ffe4c4',
  BLACK: '000000',
  BLANCHED_ALMOND: 'ffebcd',
  BLUE: '0000ff',
  BLUE_VIOLET: '8a2be2',
  BROWN: 'a52a2a',
  BURLYWOOD: 'deb887',
  CADET_BLUE: '5f9ea0',
  CHARTREUSE: '7fff00',
  CHOCOLATE: 'd2691e',
  CORAL: 'ff7f50',
  CORNFLOWER_BLUE: '6495ed',
  CORNSILK: 'fff8dc',
  CRIMSON: 'dc143c',
  CYAN: '00ffff',
  DARK_BLUE: '00008b',
  DARK_CYAN: '008b8b',
  DARK_GOLDENROD: 'b8860b',
  DARK_GRAY: 'a9a9a9',
  DARK_GREEN: '006400',
  DARK_KHAKI: 'bdb76b',
  DARK_MAGENTA: '8b008b',
  DARK_OLIVE_GREEN: '556b2f',
  DARK_ORANGE: 'ff8c00',
  DARK_ORCHID: '9932cc',
  DARK_RED: '8b0000',
  DARK_SALMON: 'e9967a',
  DARK_SEA_GREEN: '8fbc8f',
  DARK_SLATE_BLUE: '483d8b',
  DARK_SLATE_GRAY: '2f4f4f',
  DARK_TURQUOISE: '00ced1',
  DARK_VIOLET: '9400d3',
  DEEP_PINK: 'ff1493',
  DEEP_SKY_BLUE: '00bfff',
  DIM_GRAY: '696969',
  DODGER_BLUE: '1e90ff',
  FIREBRICK: 'b22222',
  FLORAL_WHITE: 'fffaf0',
  FOREST_GREEN: '228b22',
  FUCHSIA: 'ff00ff',
  GAINSBORO: 'dcdcdc',
  GHOST_WHITE: 'f8f8ff',
  GOLD: 'ffd700',
  GOLDENROD: 'daa520',
  GRAY: 'bebebe',
  GREEN: '00ff00',
  GREEN_YELLOW: 'adff2f',
  HONEYDEW: 'f0fff0',
  HOT_PINK: 'ff69b4',
  INDIAN_RED: 'cd5c5c',
  INDIGO: '4b0082',
  IVORY: 'fffff0',
  KHAKI: 'f0e68c',
  LAVENDER: 'e6e6fa',
  LAVENDER_BLUSH: 'fff0f5',
  LAWN_GREEN: '7cfc00',
  LEMON_CHIFFON: 'fffacd',
  LIGHT_BLUE: 'add8e6',
  LIGHT_CORAL: 'f08080',
  LIGHT_CYAN: 'e0ffff',
  LIGHT_GOLDENROD: 'fafad2',
  LIGHT_GRAY: 'd3d3d3',
  LIGHT_GREEN: '90ee90',
  LIGHT_PINK: 'ffb6c1',
  LIGHT_SALMON: 'ffa07a',
  LIGHT_SEA_GREEN: '20b2aa',
  LIGHT_SKY_BLUE: '87cefa',
  LIGHT_SLATE_GRAY: '778899',
  LIGHT_STEEL_BLUE: 'b0c4de',
  LIGHT_YELLOW: 'ffffe0',
  LIME: '00ff00',
  LIME_GREEN: '32cd32',
  LINEN: 'faf0e6',
  MAGENTA: 'ff00ff',
  MAROON: 'b03060',
  MEDIUM_AQUAMARINE: '66cdaa',
  MEDIUM_BLUE: '0000cd',
  MEDIUM_ORCHID: 'ba55d3',
  MEDIUM_PURPLE: '9370db',
  MEDIUM_SEA_GREEN: '3cb371',
  MEDIUM_SLATE_BLUE: '7b68ee',
  MEDIUM_SPRING_GREEN: '00fa9a',
  MEDIUM_TURQUOISE: '48d1cc',
  MEDIUM_VIOLET_RED: 'c71585',
  MIDNIGHT_BLUE: '191970',
  MINT_CREAM: 'f5fffa',
  MISTY_ROSE: 'ffe4e1',
  MOCCASIN: 'ffe4b5',
  NAVAJO_WHITE: 'ffdead',
  NAVY_BLUE: '000080',
  OLD_LACE: 'fdf5e6',
  OLIVE: '808000',
  OLIVE_DRAB: '6b8e23',
  ORANGE: 'ffa500',
  ORANGE_RED: 'ff4500',
  ORCHID: 'da70d6',
  PALE_GOLDENROD: 'eee8aa',
  PALE_GREEN: '98fb98',
  PALE_TURQUOISE: 'afeeee',
  PALE_VIOLET_RED: 'db7093',
  PAPAYA_WHIP: 'ffefd5',
  PEACH_PUFF: 'ffdab9',
  PERU: 'cd853f',
  PINK: 'ffc0cb',
  PLUM: 'dda0dd',
  POWDER_BLUE: 'b0e0e6',
  PURPLE: 'a020f0',
  REBECCA_PURPLE: '663399',
  RED: 'ff0000',
  ROSY_BROWN: 'bc8f8f',
  ROYAL_BLUE: '4169e1',
  SADDLE_BROWN: '8b4513',
  SALMON: 'fa8072',
  SANDY_BROWN: 'f4a460',
  SEA_GREEN: '2e8b57',
  SEASHELL: 'fff5ee',
  SIENNA: 'a0522d',
  SILVER: 'c0c0c0',
  SKY_BLUE: '87ceeb',
  SLATE_BLUE: '6a5acd',
  SLATE_GRAY: '708090',
  SNOW: 'fffafa',
  SPRING_GREEN: '00ff7f',
  STEEL_BLUE: '4682b4',
  TAN: 'd2b48c',
  TEAL: '008080',
  THISTLE: 'd8bfd8',
  TOMATO: 'ff6347',
  TRANSPARENT: 'ffffff00',
  TURQUOISE: '40e0d0',
  VIOLET: 'ee82ee',
  WEB_GRAY: '808080',
  WEB_GREEN: '008000',
  WEB_MAROON: '800000',
  WEB_PURPLE: '800080',
  WHEAT: 'f5deb3',
  WHITE: 'ffffff',
  WHITE_SMOKE: 'f5f5f5',
  YELLOW: 'ffff00',
  YELLOW_GREEN: '9acd32',
};
/* @license MIT
Okhsl and Oklab adapted from thirdparty/misc/ok_color.h in Godot 4.6.
Copyright (c) 2021 Björn Ottosson. The full MIT license is included in math.js.
*/
const rgbRows = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];
const coneRatios = (a, b) => [
  0.3963377774 * a + 0.2158037573 * b,
  -0.1055613458 * a - 0.0638541728 * b,
  -0.0894841775 * a - 1.291485548 * b,
];
const dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
function toLab(c) {
  const { r, g, b, a } = c.srgb_to_linear();
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return new Color(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    a,
  );
}
function labToLinear(light, a, b) {
  const terms = coneRatios(a, b).map((k) => (light + k) ** 3);
  return rgbRows.map((row) => dot3(row, terms));
}
const fromLab = (c) => new Color(...labToLinear(c.r, c.g, c.b), c.a).linear_to_srgb();
function correction(row, slopes, light, chroma, target) {
  const v = slopes.map((k) => light + chroma * k);
  const f =
    dot3(
      row,
      v.map((x) => x ** 3),
    ) - target;
  const d = dot3(
    row,
    v.map((x, i) => 3 * x * x * slopes[i]),
  );
  const dd = dot3(
    row,
    v.map((x, i) => 6 * x * slopes[i] ** 2),
  );
  const scale = d / (d * d - 0.5 * f * dd);
  return target && !(scale >= 0) ? Infinity : -f * scale;
}
function chromaLimits(light, a, b) {
  const index = -1.88170328 * a - 0.80936493 * b > 1 ? 0 : 1.81444104 * a - 1.19445276 * b > 1 ? 1 : 2;
  const [p, q, r, u, v] = [
    [1.19086277, 1.76576728, 0.59662641, 0.75515197, 0.56771245],
    [0.73956515, -0.45954404, 0.08285427, 0.1254107, 0.14503204],
    [1.35733652, -0.00915799, -1.1513021, -0.50559606, 0.00692167],
  ][index];
  const slopes = coneRatios(a, b),
    initial = p + q * a + r * b + u * a * a + v * a * b;
  const s = initial + correction(rgbRows[index], slopes, 1, initial, 0);
  const cusp = Math.cbrt(1 / Math.max(...labToLinear(1, s * a, s * b)));
  const peak = Math.min(light * s, ((1 - light) * cusp * s) / (1 - cusp));
  const max =
    light <= cusp ? peak : peak + Math.min(...rgbRows.map((row) => correction(row, slopes, light, peak, 1)));
  const sm =
    0.11516993 +
    1 /
      (7.4477897 +
        4.1590124 * b +
        a *
          (-2.19557347 +
            1.75198401 * b +
            a * (-2.13704948 - 10.02301043 * b + a * (-4.24894561 + 5.38770819 * b + 4.69891013 * a))));
  const tm =
    0.11239642 +
    1 /
      (1.6132032 -
        0.68124379 * b +
        a *
          (0.40370612 +
            0.90148123 * b +
            a * (-0.27087943 + 0.6122399 * b + a * (0.00299215 - 0.45399568 * b - 0.14661872 * a))));
  const mid = ((0.9 * max) / peak) * ((light * sm) ** -4 + ((1 - light) * tm) ** -4) ** -0.25;
  const low = ((0.4 * light) ** -2 + (0.8 * (1 - light)) ** -2) ** -0.5;
  return { low, mid, max };
}
const toeK = 1.206 / 1.03;
function okHsl(color) {
  const { r: light, g: x, b: y } = toLab(color);
  const f = toeK * light - 0.206,
    l = clamp((f + Math.sqrt(f * f + 0.12 * toeK * light)) / 2, 0, 1);
  const c = Math.hypot(x, y);
  if (c < 1e-7 || l === 0 || l === 1) return [0, 0, l];
  const { low, mid, max } = chromaLimits(light, x / c, y / c);
  const h = fposmod(Math.atan2(y, x) / (Math.PI * 2), 1);
  const first = c < mid,
    delta = first ? c : c - mid,
    k = first ? 0.8 * low : (0.3125 * mid * mid) / low;
  const t = delta / (k + (1 - k / (first ? mid : max - mid)) * delta);
  return [h, clamp(first ? t * 0.8 : 0.8 + 0.2 * t, 0, 1), l];
}
function pack16(c, order) {
  let value = 0n;
  for (const k of order) value = (value << 16n) | BigInt(Math.round(clamp(c[k], 0, 1) * 65535));
  return BigInt.asIntN(64, value);
}
class Color {
  constructor(r = 0, g = 0, b = 0, a = 1) {
    if (r instanceof Color || typeof r === 'string') {
      const c = r instanceof Color ? r : Color.html_is_valid(r) ? Color.html(r) : Color.from_string(r, null);
      if (!c) throw TypeError('Unknown named color');
      this.r = c.r;
      this.g = c.g;
      this.b = c.b;
      this.a = arguments.length > 1 ? g : c.a;
    } else {
      this.r = r;
      this.g = g;
      this.b = b;
      this.a = a;
    }
  }
  static from_rgba8(r, g, b, a = 255) {
    return new Color(r / 255, g / 255, b / 255, a / 255);
  }
  static hex(n) {
    return Color.from_rgba8(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255);
  }
  static hex64(n) {
    if (typeof n === 'number' && !Number.isSafeInteger(n)) throw RangeError('Use BigInt for a 64-bit color');
    const v = BigInt(n);
    return new Color(...[48n, 32n, 16n, 0n].map((shift) => Number((v >> shift) & 65535n) / 65535));
  }
  static from_rgbe9995(packed) {
    const scale = 2 ** ((packed >>> 27) - 24);
    return new Color((packed & 511) * scale, ((packed >>> 9) & 511) * scale, ((packed >>> 18) & 511) * scale);
  }
  static from_ok_hsl(h, s, l, alpha = 1) {
    if (l <= 0 || l >= 1) {
      const v = l <= 0 ? 0 : 1;
      return new Color(v, v, v, clamp(alpha, 0, 1));
    }
    const light = (l * l + 0.206 * l) / (toeK * (l + 0.03)),
      a = Math.cos(2 * Math.PI * h),
      b = Math.sin(2 * Math.PI * h);
    const { low, mid, max } = chromaLimits(light, a, b);
    const first = s < 0.8,
      t = first ? s * 1.25 : (s - 0.8) * 5;
    const k = first ? 0.8 * low : (0.3125 * mid * mid) / low;
    const c = (first ? 0 : mid) + (t * k) / (1 - (1 - k / (first ? mid : max - mid)) * t);
    return new Color(...labToLinear(light, c * a, c * b), alpha).linear_to_srgb().clamp();
  }
  static html_is_valid(s) {
    return /^#?(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s);
  }
  static html(s) {
    if (!Color.html_is_valid(s)) throw TypeError('Expected RGB, RGBA, RRGGBB or RRGGBBAA');
    let h = s.replace(/^#/, '');
    if (h.length <= 4) h = h.replace(/./g, (c) => c + c);
    return Color.hex(parseInt(h.length === 6 ? h + 'ff' : h, 16));
  }
  static from_string(s, fallback) {
    if (Color.html_is_valid(s)) return Color.html(s);
    const key = s.toUpperCase().replace(/[ _-]/g, '');
    const name = Object.keys(names).find((n) => n.replaceAll('_', '') === key);
    if (!name && fallback === null) return null;
    return new Color(name ? Color[name] : fallback);
  }
  static from_hsv(h, s, v, a = 1) {
    const t = fposmod(h, 1) * 6,
      i = Math.floor(t),
      f = t - i,
      l = v * (1 - s),
      m = v * (1 - s * f),
      n = v * (1 - s * (1 - f));
    const rgb = [
      [v, n, l],
      [m, v, l],
      [l, v, n],
      [l, m, v],
      [n, l, v],
      [v, l, m],
    ][i];
    return new Color(...rgb, a);
  }
  get v() {
    return Math.max(this.r, this.g, this.b);
  }
  get s() {
    const v = this.v;
    return v ? (v - Math.min(this.r, this.g, this.b)) / v : 0;
  }
  get h() {
    const { r, g, b, v } = this,
      d = v - Math.min(r, g, b);
    if (!d) return 0;
    return fposmod((v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d) / 6, 1);
  }
  set h(h) {
    Object.assign(this, Color.from_hsv(h, this.s, this.v, this.a));
  }
  set s(s) {
    Object.assign(this, Color.from_hsv(this.h, s, this.v, this.a));
  }
  set v(v) {
    Object.assign(this, Color.from_hsv(this.h, this.s, v, this.a));
  }
  clone() {
    return new Color(this);
  }
  to_html(with_alpha = true) {
    return [this.r, this.g, this.b, ...(with_alpha ? [this.a] : [])]
      .map((c) => byte(c).toString(16).padStart(2, '0'))
      .join('');
  }
  to_argb32() {
    return this.a8 * 16777216 + this.r8 * 65536 + this.g8 * 256 + this.b8;
  }
  to_abgr32() {
    return this.a8 * 16777216 + this.b8 * 65536 + this.g8 * 256 + this.r8;
  }
  to_rgba64() {
    return pack16(this, 'rgba');
  }
  to_argb64() {
    return pack16(this, 'argb');
  }
  to_abgr64() {
    return pack16(this, 'abgr');
  }
  to_rgba32() {
    return parseInt(this.to_html(), 16);
  }
  toString() {
    return '#' + this.to_html(this.a !== 1);
  }
  lerp(to, t) {
    return new Color(lerp(this.r, to.r, t), lerp(this.g, to.g, t), lerp(this.b, to.b, t), lerp(this.a, to.a, t));
  }
  add(v) {
    return new Color(this.r + v.r, this.g + v.g, this.b + v.b, this.a + v.a);
  }
  sub(v) {
    return new Color(this.r - v.r, this.g - v.g, this.b - v.b, this.a - v.a);
  }
  mul(v) {
    return typeof v === 'number'
      ? new Color(this.r * v, this.g * v, this.b * v, this.a * v)
      : new Color(this.r * v.r, this.g * v.g, this.b * v.b, this.a * v.a);
  }
  darkened(f) {
    return new Color(this.mul(1 - f), this.a);
  }
  lightened(f) {
    return new Color(this.lerp(Color.WHITE, f), this.a);
  }
  inverted() {
    return new Color(1 - this.r, 1 - this.g, 1 - this.b, this.a);
  }
  blend(over) {
    const left = this.a * (1 - over.a),
      a = left + over.a;
    if (!a) return new Color(0, 0, 0, 0);
    return new Color(
      (this.r * left + over.r * over.a) / a,
      (this.g * left + over.g * over.a) / a,
      (this.b * left + over.b * over.a) / a,
      a,
    );
  }
  get_luminance() {
    return this.r * 0.2126 + this.g * 0.7152 + this.b * 0.0722;
  }
  srgb_to_linear() {
    const f = (c) => (c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return new Color(f(this.r), f(this.g), f(this.b), this.a);
  }
  linear_to_srgb() {
    const f = (c) => (c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
    return new Color(f(this.r), f(this.g), f(this.b), this.a);
  }
  clamp(lo = new Color(0, 0, 0, 0), hi = Color.WHITE) {
    return new Color(...['r', 'g', 'b', 'a'].map((k) => clamp(this[k], lo[k], hi[k])));
  }
  is_equal_approx(c) {
    return ['r', 'g', 'b', 'a'].every((k) => is_equal_approx(this[k], c[k]));
  }
}
for (const [name, s] of Object.entries(names)) Color[name] = Object.freeze(Color.html(s));
for (const k of ['r', 'g', 'b', 'a'])
  Object.defineProperty(Color.prototype, k + '8', {
    get() {
      return byte(this[k]);
    },
    set(v) {
      this[k] = clamp(v, 0, 255) / 255;
    },
  });

for (const [i, key] of ['ok_hsl_h', 'ok_hsl_s', 'ok_hsl_l'].entries()) {
  Object.defineProperty(Color.prototype, key, {
    get() {
      return okHsl(this)[i];
    },
    set(value) {
      const hsl = okHsl(this);
      hsl[i] = value;
      Object.assign(this, Color.from_ok_hsl(...hsl, this.a));
    },
  });
}
class Gradient {
  constructor() {
    this.offsets = [0, 1];
    this.colors = [Color.BLACK, Color.WHITE];
    this.interpolation_mode = Gradient.GRADIENT_INTERPOLATE_LINEAR;
    this.interpolation_color_space = Gradient.GRADIENT_COLOR_SPACE_SRGB;
  }
  reverse() {
    this.offsets = this.offsets.map((x) => 1 - x).reverse();
    this.colors = this.colors.slice().reverse();
  }
  get_point_count() {
    return this.offsets.length;
  }
  get_offset(i) {
    return this.offsets[i];
  }
  get_color(i) {
    return this.colors[i];
  }
  set_color(i, c) {
    this.colors[i] = c;
  }
  set_offset(i, x) {
    const c = this.colors[i];
    this.remove_point(i);
    this.add_point(x, c);
  }
  remove_point(i) {
    this.offsets.splice(i, 1);
    this.colors.splice(i, 1);
  }
  add_point(offset, color) {
    let i = this.offsets.findIndex((o) => o > offset);
    if (i < 0) i = this.offsets.length;
    this.offsets.splice(i, 0, offset);
    this.colors.splice(i, 0, color);
  }
  sample(x) {
    const a = this.offsets,
      c = this.colors;
    if (c.length !== a.length || !a.length) throw RangeError('Expected one color for each gradient offset');
    const i = a.findIndex((v) => v > x);
    if (i === 0) return c[0].clone();
    if (i < 0) return c[c.length - 1].clone();
    const t = (x - a[i - 1]) / (a[i] - a[i - 1]);
    if (this.interpolation_mode === Gradient.GRADIENT_INTERPOLATE_CONSTANT) return c[i - 1].clone();
    const linear = this.interpolation_color_space === Gradient.GRADIENT_COLOR_SPACE_LINEAR_SRGB;
    const lab = this.interpolation_color_space === Gradient.GRADIENT_COLOR_SPACE_OKLAB;
    const at = (j) => (linear ? c[j].srgb_to_linear() : lab ? toLab(c[j]) : c[j]);
    const left = at(i - 1),
      right = at(i);
    let out;
    if (this.interpolation_mode === Gradient.GRADIENT_INTERPOLATE_CUBIC) {
      const pre = at(Math.max(i - 2, 0)),
        post = at(Math.min(i + 1, c.length - 1));
      out = new Color(
        ...['r', 'g', 'b', 'a'].map((k) => cubic_interpolate(left[k], right[k], pre[k], post[k], t)),
      );
    } else out = left.lerp(right, t);
    return linear ? out.linear_to_srgb() : lab ? fromLab(out) : out;
  }
}
Object.assign(Gradient, {
  GRADIENT_INTERPOLATE_LINEAR: 0,
  GRADIENT_INTERPOLATE_CONSTANT: 1,
  GRADIENT_INTERPOLATE_CUBIC: 2,
  GRADIENT_COLOR_SPACE_SRGB: 0,
  GRADIENT_COLOR_SPACE_LINEAR_SRGB: 1,
  GRADIENT_COLOR_SPACE_OKLAB: 2,
});
module.exports = { Color, Gradient };
