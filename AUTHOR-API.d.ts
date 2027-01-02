export const PI: number;

export const TAU: number;

export function deg_to_rad(x: number): number;

export function rad_to_deg(x: number): number;

export function is_zero_approx(a: number): boolean;

export function is_equal_approx(a: number, b: number): boolean;

export function clamp(x: number, min: number, max: number): number;

export function lerp(a: number, b: number, t: number): number;

export function inverse_lerp(a: number, b: number, x: number): number;

export function remap(x: number, low: number, high: number, to_low: number, to_high: number): number;

export function move_toward(a: number, b: number, delta: number): number;

export function snapped(x: number, step: number): number;

export function fposmod(x: number, mod: number): number;

export function wrapf(value: number, min: number, max: number): number;

export function wrapi(value: number, min: number, max: number): number;

export function pingpong(x: number, length: number): number;

export function angle_difference(from: number, to: number): number;

export function lerp_angle(a: number, b: number, t: number): number;

export function rotate_toward(from: number, to: number, delta: number): number;

export function smoothstep(a: number, b: number, x: number): number;

export function ease(x: number, curve: number): number;

export function cubic_interpolate(a: number, b: number, pre: number, post: number, t: number): number;

export function cubic_interpolate_in_time(
  a: number,
  b: number,
  pre: number,
  post: number,
  t: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number;

export function cubic_interpolate_angle(a: number, b: number, pre: number, post: number, t: number): number;

export function cubic_interpolate_angle_in_time(
  a: number,
  b: number,
  pre: number,
  post: number,
  t: number,
  toTime: number,
  preTime: number,
  postTime: number,
): number;

export function bezier_interpolate(a: number, c1: number, c2: number, b: number, t: number): number;

export function bezier_derivative(a: number, c1: number, c2: number, b: number, t: number): number;

export class Vector2 {
  static readonly INF: Vector2;
  static readonly AXIS_X: 0;
  static readonly AXIS_Y: 1;
  static readonly ZERO: Vector2;
  static readonly ONE: Vector2;
  static readonly UP: Vector2;
  static readonly DOWN: Vector2;
  static readonly LEFT: Vector2;
  static readonly RIGHT: Vector2;
  constructor(x?: number | Vector2, y?: number);
  x: number;
  y: number;
  clone(): Vector2;
  add(v: Vector2): Vector2;
  sub(v: Vector2): Vector2;
  neg(): Vector2;
  mul(v: number | Vector2): Vector2;
  div(v: number | Vector2): Vector2;
  dot(v: Vector2): number;
  cross(v: Vector2): number;
  length_squared(): number;
  length(): number;
  distance_squared_to(v: Vector2): number;
  distance_to(v: Vector2): number;
  direction_to(v: Vector2): Vector2;
  angle_to(v: Vector2): number;
  normalized(): Vector2;
  is_normalized(): boolean;
  is_equal_approx(v: Vector2): boolean;
  is_zero_approx(): boolean;
  is_finite(): boolean;
  limit_length(length?: number): Vector2;
  lerp(to: Vector2, t: number): Vector2;
  slerp(to: Vector2, t: number): Vector2;
  cubic_interpolate(to: Vector2, pre: Vector2, post: Vector2, t: number): Vector2;
  cubic_interpolate_in_time(
    to: Vector2,
    pre: Vector2,
    post: Vector2,
    t: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): Vector2;
  move_toward(v: Vector2, delta: number): Vector2;
  project(v: Vector2): Vector2;
  slide(normal: Vector2): Vector2;
  reflect(normal: Vector2): Vector2;
  bounce(normal: Vector2): Vector2;
  abs(): Vector2;
  sign(): Vector2;
  floor(): Vector2;
  ceil(): Vector2;
  clamp(min: Vector2, max: Vector2): Vector2;
  clampf(min: number, max: number): Vector2;
  max(v: Vector2): Vector2;
  min(v: Vector2): Vector2;
  static from_angle(angle: number): Vector2;
  angle(): number;
  angle_to_point(point: Vector2): number;
  bezier_interpolate(c1: Vector2, c2: Vector2, end: Vector2, t: number): Vector2;
  bezier_derivative(c1: Vector2, c2: Vector2, end: Vector2, t: number): Vector2;
  rotated(radians: number): Vector2;
  orthogonal(): Vector2;
  round(): Vector2;
  inverse(): Vector2;
  aspect(): number;
  posmod(mod: number): Vector2;
  posmodv(mod: Vector2): Vector2;
  snapped(step: Vector2): Vector2;
  snappedf(step: number): Vector2;
  maxf(value: number): Vector2;
  minf(value: number): Vector2;
  min_axis_index(): number;
  max_axis_index(): number;
}

export class Vector2i extends Vector2 {
  static readonly MIN: Vector2i;
  static readonly MAX: Vector2i;
  static readonly AXIS_X: 0;
  static readonly AXIS_Y: 1;
  static readonly ZERO: Vector2i;
  static readonly ONE: Vector2i;
  static readonly UP: Vector2i;
  static readonly DOWN: Vector2i;
  static readonly LEFT: Vector2i;
  static readonly RIGHT: Vector2i;
  clone(): Vector2i;
  add(v: Vector2): Vector2i;
  sub(v: Vector2): Vector2i;
  neg(): Vector2i;
  mul(v: Vector2i): Vector2i;
  mul(v: number | Vector2): Vector2;
  div(v: Vector2i): Vector2i;
  div(v: number | Vector2): Vector2;
  abs(): Vector2i;
  sign(): Vector2i;
  clamp(min: Vector2, max: Vector2): Vector2i;
  clampi(min: number, max: number): Vector2i;
  min(v: Vector2): Vector2i;
  max(v: Vector2): Vector2i;
  mini(v: number): Vector2i;
  maxi(v: number): Vector2i;
  snapped(step: Vector2): Vector2i;
  snappedi(step: number): Vector2i;
}

export class Rect2 {
  constructor(x?: number, y?: number, width?: number, height?: number);
  constructor(position: Vector2, size: Vector2);
  constructor(rect: Rect2);
  position: Vector2;
  size: Vector2;
  end: Vector2;
  get_area(): number;
  get_center(): Vector2;
  has_area(): boolean;
  has_point(p: Vector2): boolean;
  encloses(other: Rect2): boolean;
  intersects(other: Rect2, include_borders?: boolean): boolean;
  intersection(other: Rect2): Rect2;
  merge(other: Rect2): Rect2;
  expand(to: Vector2): Rect2;
  grow(amount: number): Rect2;
  grow_individual(left: number, top: number, right: number, bottom: number): Rect2;
  grow_side(side: number, amount: number): Rect2;
  abs(): Rect2;
  is_finite(): boolean;
  is_equal_approx(r: Rect2): boolean;
  get_support(dir: Vector2): Vector2;
}

export class Rect2i extends Rect2 {
  position: Vector2i;
  size: Vector2i;
  get_center(): Vector2i;
}

export class Transform2D {
  get_origin(): Vector2;
  is_conformal(): boolean;
  static readonly IDENTITY: Transform2D;
  static readonly FLIP_X: Transform2D;
  static readonly FLIP_Y: Transform2D;
  constructor(rotation?: number, origin?: Vector2);
  constructor(rotation: number, scale: Vector2, skew: number, origin: Vector2);
  constructor(x: Vector2, y: Vector2, origin: Vector2);
  constructor(copy: Transform2D);
  x: Vector2;
  y: Vector2;
  origin: Vector2;
  get_rotation(): number;
  get_scale(): Vector2;
  get_skew(): number;
  determinant(): number;
  basis_xform(v: Vector2): Vector2;
  basis_xform_inv(v: Vector2): Vector2;
  xform(v: Vector2): Vector2;
  mul(v: Vector2): Vector2;
  mul(r: Rect2): Rect2;
  mul(other: Transform2D): Transform2D;
  inverse(): Transform2D;
  affine_inverse(): Transform2D;
  translated(p: Vector2): Transform2D;
  translated_local(p: Vector2): Transform2D;
  rotated(angle: number): Transform2D;
  rotated_local(angle: number): Transform2D;
  scaled(v: Vector2): Transform2D;
  scaled_local(v: Vector2): Transform2D;
  orthonormalized(): Transform2D;
  looking_at(target?: Vector2): Transform2D;
  interpolate_with(t: Transform2D, w: number): Transform2D;
  is_equal_approx(t: Transform2D): boolean;
  is_finite(): boolean;
}

export const Geometry2D: {
  bresenham_line(a: Vector2i, b: Vector2i): Vector2i[];
  triangulate_polygon(points: Vector2[]): number[];
  get_closest_point_to_segment(point: Vector2, a: Vector2, b: Vector2): Vector2;
  get_closest_point_to_segment_uncapped(point: Vector2, a: Vector2, b: Vector2): Vector2;
  get_closest_points_between_segments(a: Vector2, b: Vector2, c: Vector2, d: Vector2): [Vector2, Vector2];
  line_intersects_line(a: Vector2, dir: Vector2, b: Vector2, other_dir: Vector2): Vector2 | null;
  segment_intersects_segment(a: Vector2, b: Vector2, c: Vector2, d: Vector2): Vector2 | null;
  segment_intersects_circle(a: Vector2, b: Vector2, center: Vector2, radius: number): number;
  is_point_in_circle(p: Vector2, c: Vector2, r: number): boolean;
  point_is_inside_triangle(p: Vector2, a: Vector2, b: Vector2, c: Vector2): boolean;
  is_point_in_polygon(p: Vector2, vertices: Vector2[]): boolean;
  is_polygon_clockwise(points: Vector2[]): boolean;
  convex_hull(points: Vector2[]): Vector2[];
};

export type PaintColor = string | Color;

export class Color {
  static readonly ALICE_BLUE: Color;
  static readonly ANTIQUE_WHITE: Color;
  static readonly AQUA: Color;
  static readonly AQUAMARINE: Color;
  static readonly AZURE: Color;
  static readonly BEIGE: Color;
  static readonly BISQUE: Color;
  static readonly BLACK: Color;
  static readonly BLANCHED_ALMOND: Color;
  static readonly BLUE: Color;
  static readonly BLUE_VIOLET: Color;
  static readonly BROWN: Color;
  static readonly BURLYWOOD: Color;
  static readonly CADET_BLUE: Color;
  static readonly CHARTREUSE: Color;
  static readonly CHOCOLATE: Color;
  static readonly CORAL: Color;
  static readonly CORNFLOWER_BLUE: Color;
  static readonly CORNSILK: Color;
  static readonly CRIMSON: Color;
  static readonly CYAN: Color;
  static readonly DARK_BLUE: Color;
  static readonly DARK_CYAN: Color;
  static readonly DARK_GOLDENROD: Color;
  static readonly DARK_GRAY: Color;
  static readonly DARK_GREEN: Color;
  static readonly DARK_KHAKI: Color;
  static readonly DARK_MAGENTA: Color;
  static readonly DARK_OLIVE_GREEN: Color;
  static readonly DARK_ORANGE: Color;
  static readonly DARK_ORCHID: Color;
  static readonly DARK_RED: Color;
  static readonly DARK_SALMON: Color;
  static readonly DARK_SEA_GREEN: Color;
  static readonly DARK_SLATE_BLUE: Color;
  static readonly DARK_SLATE_GRAY: Color;
  static readonly DARK_TURQUOISE: Color;
  static readonly DARK_VIOLET: Color;
  static readonly DEEP_PINK: Color;
  static readonly DEEP_SKY_BLUE: Color;
  static readonly DIM_GRAY: Color;
  static readonly DODGER_BLUE: Color;
  static readonly FIREBRICK: Color;
  static readonly FLORAL_WHITE: Color;
  static readonly FOREST_GREEN: Color;
  static readonly FUCHSIA: Color;
  static readonly GAINSBORO: Color;
  static readonly GHOST_WHITE: Color;
  static readonly GOLD: Color;
  static readonly GOLDENROD: Color;
  static readonly GRAY: Color;
  static readonly GREEN: Color;
  static readonly GREEN_YELLOW: Color;
  static readonly HONEYDEW: Color;
  static readonly HOT_PINK: Color;
  static readonly INDIAN_RED: Color;
  static readonly INDIGO: Color;
  static readonly IVORY: Color;
  static readonly KHAKI: Color;
  static readonly LAVENDER: Color;
  static readonly LAVENDER_BLUSH: Color;
  static readonly LAWN_GREEN: Color;
  static readonly LEMON_CHIFFON: Color;
  static readonly LIGHT_BLUE: Color;
  static readonly LIGHT_CORAL: Color;
  static readonly LIGHT_CYAN: Color;
  static readonly LIGHT_GOLDENROD: Color;
  static readonly LIGHT_GRAY: Color;
  static readonly LIGHT_GREEN: Color;
  static readonly LIGHT_PINK: Color;
  static readonly LIGHT_SALMON: Color;
  static readonly LIGHT_SEA_GREEN: Color;
  static readonly LIGHT_SKY_BLUE: Color;
  static readonly LIGHT_SLATE_GRAY: Color;
  static readonly LIGHT_STEEL_BLUE: Color;
  static readonly LIGHT_YELLOW: Color;
  static readonly LIME: Color;
  static readonly LIME_GREEN: Color;
  static readonly LINEN: Color;
  static readonly MAGENTA: Color;
  static readonly MAROON: Color;
  static readonly MEDIUM_AQUAMARINE: Color;
  static readonly MEDIUM_BLUE: Color;
  static readonly MEDIUM_ORCHID: Color;
  static readonly MEDIUM_PURPLE: Color;
  static readonly MEDIUM_SEA_GREEN: Color;
  static readonly MEDIUM_SLATE_BLUE: Color;
  static readonly MEDIUM_SPRING_GREEN: Color;
  static readonly MEDIUM_TURQUOISE: Color;
  static readonly MEDIUM_VIOLET_RED: Color;
  static readonly MIDNIGHT_BLUE: Color;
  static readonly MINT_CREAM: Color;
  static readonly MISTY_ROSE: Color;
  static readonly MOCCASIN: Color;
  static readonly NAVAJO_WHITE: Color;
  static readonly NAVY_BLUE: Color;
  static readonly OLD_LACE: Color;
  static readonly OLIVE: Color;
  static readonly OLIVE_DRAB: Color;
  static readonly ORANGE: Color;
  static readonly ORANGE_RED: Color;
  static readonly ORCHID: Color;
  static readonly PALE_GOLDENROD: Color;
  static readonly PALE_GREEN: Color;
  static readonly PALE_TURQUOISE: Color;
  static readonly PALE_VIOLET_RED: Color;
  static readonly PAPAYA_WHIP: Color;
  static readonly PEACH_PUFF: Color;
  static readonly PERU: Color;
  static readonly PINK: Color;
  static readonly PLUM: Color;
  static readonly POWDER_BLUE: Color;
  static readonly PURPLE: Color;
  static readonly REBECCA_PURPLE: Color;
  static readonly RED: Color;
  static readonly ROSY_BROWN: Color;
  static readonly ROYAL_BLUE: Color;
  static readonly SADDLE_BROWN: Color;
  static readonly SALMON: Color;
  static readonly SANDY_BROWN: Color;
  static readonly SEA_GREEN: Color;
  static readonly SEASHELL: Color;
  static readonly SIENNA: Color;
  static readonly SILVER: Color;
  static readonly SKY_BLUE: Color;
  static readonly SLATE_BLUE: Color;
  static readonly SLATE_GRAY: Color;
  static readonly SNOW: Color;
  static readonly SPRING_GREEN: Color;
  static readonly STEEL_BLUE: Color;
  static readonly TAN: Color;
  static readonly TEAL: Color;
  static readonly THISTLE: Color;
  static readonly TOMATO: Color;
  static readonly TRANSPARENT: Color;
  static readonly TURQUOISE: Color;
  static readonly VIOLET: Color;
  static readonly WEB_GRAY: Color;
  static readonly WEB_GREEN: Color;
  static readonly WEB_MAROON: Color;
  static readonly WEB_PURPLE: Color;
  static readonly WHEAT: Color;
  static readonly WHITE: Color;
  static readonly WHITE_SMOKE: Color;
  static readonly YELLOW: Color;
  static readonly YELLOW_GREEN: Color;
  constructor(r?: number, g?: number, b?: number, a?: number);
  constructor(value: PaintColor, alpha?: number);
  r: number;
  r8: number;
  g8: number;
  b8: number;
  a8: number;
  g: number;
  b: number;
  a: number;
  h: number;
  s: number;
  v: number;
  static from_rgba8(r: number, g: number, b: number, a?: number): Color;
  ok_hsl_h: number;
  ok_hsl_s: number;
  ok_hsl_l: number;
  static hex64(n: number | bigint): Color;
  static from_rgbe9995(packed: number): Color;
  static from_ok_hsl(h: number, s: number, l: number, alpha?: number): Color;
  to_argb32(): number;
  to_abgr32(): number;
  to_argb64(): bigint;
  to_rgba64(): bigint;
  to_abgr64(): bigint;
  static hex(n: number): Color;
  static html_is_valid(s: string): boolean;
  static html(s: string): Color;
  static from_string(s: string, fallback: Color): Color;
  static from_hsv(h: number, s: number, v: number, a?: number): Color;
  clone(): Color;
  to_html(with_alpha?: boolean): string;
  to_rgba32(): number;
  toString(): string;
  lerp(to: Color, t: number): Color;
  add(c: Color): Color;
  sub(c: Color): Color;
  mul(c: Color | number): Color;
  darkened(f: number): Color;
  lightened(f: number): Color;
  inverted(): Color;
  blend(over: Color): Color;
  get_luminance(): number;
  srgb_to_linear(): Color;
  linear_to_srgb(): Color;
  clamp(lo?: Color, hi?: Color): Color;
  is_equal_approx(c: Color): boolean;
}

export class Gradient {
  static readonly GRADIENT_INTERPOLATE_LINEAR: 0;
  static readonly GRADIENT_INTERPOLATE_CONSTANT: 1;
  static readonly GRADIENT_INTERPOLATE_CUBIC: 2;
  static readonly GRADIENT_COLOR_SPACE_SRGB: 0;
  static readonly GRADIENT_COLOR_SPACE_LINEAR_SRGB: 1;
  static readonly GRADIENT_COLOR_SPACE_OKLAB: 2;
  reverse(): void;
  offsets: number[];
  colors: Color[];
  interpolation_mode: number;
  interpolation_color_space: number;
  get_point_count(): number;
  get_offset(i: number): number;
  get_color(i: number): Color;
  set_color(i: number, c: Color): void;
  set_offset(i: number, x: number): void;
  remove_point(i: number): void;
  add_point(offset: number, color: Color): void;
  sample(x: number): Color;
}

export class RandomNumberGenerator {
  constructor(seed?: number | bigint);
  seed: number | bigint;
  get state(): bigint;
  set state(value: bigint | number);
  randomize(): void;
  randi(): number;
  randf(): number;
  randi_range(from: number, to: number): number;
  randf_range(from: number, to: number): number;
  randfn(mean?: number, deviation?: number): number;
  rand_weighted(weights: ArrayLike<number>): number;
  shuffle<T>(array: T[]): T[];
  pick_random<T>(array: T[]): T | null;
}

export class Vector3 {
  static readonly INF: Vector3;
  static readonly MODEL_LEFT: Vector3;
  static readonly MODEL_RIGHT: Vector3;
  static readonly MODEL_TOP: Vector3;
  static readonly MODEL_BOTTOM: Vector3;
  static readonly MODEL_FRONT: Vector3;
  static readonly MODEL_REAR: Vector3;
  min_axis_index(): number;
  max_axis_index(): number;
  inverse(): Vector3;
  round(): Vector3;
  snapped(step: Vector3): Vector3;
  snappedf(step: number): Vector3;
  posmodv(step: Vector3): Vector3;
  posmod(step: number): Vector3;
  minf(limit: number): Vector3;
  maxf(limit: number): Vector3;
  outer(v: Vector3): Basis;
  octahedron_encode(): Vector2;
  static octahedron_decode(p: Vector2): Vector3;
  cubic_interpolate_in_time(
    to: Vector3,
    pre: Vector3,
    post: Vector3,
    t: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): Vector3;
  bezier_interpolate(c1: Vector3, c2: Vector3, b: Vector3, t: number): Vector3;
  bezier_derivative(c1: Vector3, c2: Vector3, b: Vector3, t: number): Vector3;
  static readonly ZERO: Vector3;
  static readonly ONE: Vector3;
  static readonly UP: Vector3;
  static readonly DOWN: Vector3;
  static readonly LEFT: Vector3;
  static readonly RIGHT: Vector3;
  static readonly FORWARD: Vector3;
  static readonly BACK: Vector3;
  static readonly AXIS_X: 0;
  static readonly AXIS_Y: 1;
  static readonly AXIS_Z: 2;
  constructor(x?: number | Vector3, y?: number, z?: number);
  z: number;
  x: number;
  y: number;
  clone(): Vector3;
  add(v: Vector3): Vector3;
  sub(v: Vector3): Vector3;
  neg(): Vector3;
  mul(v: number | Vector3): Vector3;
  div(v: number | Vector3): Vector3;
  dot(v: Vector3): number;
  cross(v: Vector3): Vector3;
  length_squared(): number;
  length(): number;
  distance_squared_to(v: Vector3): number;
  distance_to(v: Vector3): number;
  direction_to(v: Vector3): Vector3;
  angle_to(v: Vector3): number;
  normalized(): Vector3;
  is_normalized(): boolean;
  is_equal_approx(v: Vector3): boolean;
  is_zero_approx(): boolean;
  is_finite(): boolean;
  limit_length(length?: number): Vector3;
  lerp(to: Vector3, t: number): Vector3;
  slerp(to: Vector3, t: number): Vector3;
  cubic_interpolate(to: Vector3, pre: Vector3, post: Vector3, t: number): Vector3;
  move_toward(v: Vector3, delta: number): Vector3;
  project(v: Vector3): Vector3;
  slide(normal: Vector3): Vector3;
  reflect(normal: Vector3): Vector3;
  bounce(normal: Vector3): Vector3;
  abs(): Vector3;
  sign(): Vector3;
  floor(): Vector3;
  ceil(): Vector3;
  clamp(min: Vector3, max: Vector3): Vector3;
  clampf(min: number, max: number): Vector3;
  max(v: Vector3): Vector3;
  min(v: Vector3): Vector3;
  signed_angle_to(to: Vector3, axis: Vector3): number;
  rotated(axis: Vector3, angle: number): Vector3;
}

export class Vector3i extends Vector3 {
  static readonly MIN: Vector3i;
  static readonly MAX: Vector3i;
  static readonly ZERO: Vector3i;
  static readonly ONE: Vector3i;
  static readonly UP: Vector3i;
  static readonly DOWN: Vector3i;
  static readonly LEFT: Vector3i;
  static readonly RIGHT: Vector3i;
  static readonly FORWARD: Vector3i;
  static readonly BACK: Vector3i;
  constructor(x?: number | Vector3, y?: number, z?: number);
  clone(): Vector3i;
  add(v: Vector3): Vector3i;
  sub(v: Vector3): Vector3i;
  neg(): Vector3i;
  mul(v: Vector3i): Vector3i;
  mul(v: number | Vector3): Vector3;
  div(v: Vector3i): Vector3i;
  div(v: number | Vector3): Vector3;
  abs(): Vector3i;
  sign(): Vector3i;
  min(v: Vector3): Vector3i;
  max(v: Vector3): Vector3i;
  mini(v: number): Vector3i;
  maxi(v: number): Vector3i;
  clamp(lo: Vector3, hi: Vector3): Vector3i;
  clampi(lo: number, hi: number): Vector3i;
  snapped(step: Vector3): Vector3i;
  snappedi(step: number): Vector3i;
}

export type EulerOrder = 0 | 1 | 2 | 3 | 4 | 5;

export const EULER_ORDER_XYZ: 0;

export const EULER_ORDER_XZY: 1;

export const EULER_ORDER_YXZ: 2;

export const EULER_ORDER_YZX: 3;

export const EULER_ORDER_ZXY: 4;

export const EULER_ORDER_ZYX: 5;

export class Quaternion {
  static readonly IDENTITY: Quaternion;
  constructor(x?: number | Quaternion, y?: number, z?: number, w?: number);
  constructor(axis: Vector3, angle: number);
  x: number;
  y: number;
  z: number;
  w: number;
  constructor(from: Vector3, to: Vector3);
  constructor(basis: Basis);
  static from_euler(e: Vector3, order?: EulerOrder): Quaternion;
  is_finite(): boolean;
  is_equal_approx(q: Quaternion): boolean;
  log(): Quaternion;
  exp(): Quaternion;
  slerpni(to: Quaternion, t: number): Quaternion;
  spherical_cubic_interpolate(to: Quaternion, pre: Quaternion, post: Quaternion, t: number): Quaternion;
  spherical_cubic_interpolate_in_time(
    to: Quaternion,
    pre: Quaternion,
    post: Quaternion,
    t: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): Quaternion;
  clone(): Quaternion;
  dot(q: Quaternion): number;
  length_squared(): number;
  length(): number;
  normalized(): Quaternion;
  is_normalized(): boolean;
  inverse(): Quaternion;
  get_angle(): number;
  get_axis(): Vector3;
  get_euler(order?: EulerOrder): Vector3;
  angle_to(q: Quaternion): number;
  add(q: Quaternion): Quaternion;
  mul(v: Vector3): Vector3;
  mul(q: number | Quaternion): Quaternion;
  slerp(to: Quaternion, t: number): Quaternion;
}

export class Basis {
  static readonly IDENTITY: Basis;
  static readonly FLIP_X: Basis;
  static readonly FLIP_Y: Basis;
  static readonly FLIP_Z: Basis;
  constructor(x?: Vector3, y?: Vector3, z?: Vector3);
  constructor(rotation: Quaternion);
  constructor(axis: Vector3, angle: number);
  x: Vector3;
  y: Vector3;
  z: Vector3;
  constructor(basis: Basis);
  static from_euler(e: Vector3, order?: EulerOrder): Basis;
  scaled_local(v: Vector3): Basis;
  tdotx(v: Vector3): number;
  tdoty(v: Vector3): number;
  tdotz(v: Vector3): number;
  is_conformal(): boolean;
  is_equal_approx(other: Basis): boolean;
  is_finite(): boolean;
  static from_scale(scale: Vector3): Basis;
  static looking_at(target: Vector3, up?: Vector3, use_model_front?: boolean): Basis;
  clone(): Basis;
  determinant(): number;
  transposed(): Basis;
  inverse(): Basis;
  mul(v: Vector3): Vector3;
  mul(m: Basis): Basis;
  scaled(scale: Vector3): Basis;
  rotated(axis: Vector3, angle: number): Basis;
  get_scale(): Vector3;
  orthonormalized(): Basis;
  get_euler(order?: EulerOrder): Vector3;
  get_rotation_quaternion(): Quaternion;
  slerp(b: Basis, t: number): Basis;
}

export class Transform3D {
  constructor(t: Transform3D);
  constructor(x: Vector3, y: Vector3, z: Vector3, origin: Vector3);
  is_equal_approx(t: Transform3D): boolean;
  is_finite(): boolean;
  static readonly IDENTITY: Transform3D;
  static readonly FLIP_X: Transform3D;
  static readonly FLIP_Y: Transform3D;
  static readonly FLIP_Z: Transform3D;
  constructor(basis?: Basis, origin?: Vector3);
  basis: Basis;
  origin: Vector3;
  clone(): Transform3D;
  mul(v: Vector3): Vector3;
  mul(v: Transform3D): Transform3D;
  inverse(): Transform3D;
  affine_inverse(): Transform3D;
  looking_at(target: Vector3, up?: Vector3, use_model_front?: boolean): Transform3D;
  orthonormalized(): Transform3D;
  translated(p: Vector3): Transform3D;
  translated_local(p: Vector3): Transform3D;
  rotated(axis: Vector3, angle: number): Transform3D;
  rotated_local(axis: Vector3, angle: number): Transform3D;
  scaled(scale: Vector3): Transform3D;
  scaled_local(scale: Vector3): Transform3D;
  interpolate_with(t: Transform3D, w: number): Transform3D;
}

export class Plane {
  static readonly PLANE_YZ: Plane;
  static readonly PLANE_XZ: Plane;
  static readonly PLANE_XY: Plane;
  constructor(plane: Plane);
  constructor(a: number, b: number, c: number, d: number);
  constructor(a: Vector3, b: Vector3, c: Vector3);
  x: number;
  y: number;
  z: number;
  is_equal_approx(p: Plane): boolean;
  is_finite(): boolean;
  intersect_3(b: Plane, c: Plane): Vector3 | null;
  constructor(normal?: Vector3, d?: number | Vector3);
  normal: Vector3;
  d: number;
  normalized(): Plane;
  distance_to(p: Vector3): number;
  has_point(p: Vector3, tolerance?: number): boolean;
  is_point_over(p: Vector3): boolean;
  get_center(): Vector3;
  project(p: Vector3): Vector3;
  intersects_ray(from: Vector3, dir: Vector3): Vector3 | null;
  intersects_segment(a: Vector3, b: Vector3): Vector3 | null;
}

export class AABB {
  constructor(b: AABB);
  abs(): AABB;
  is_equal_approx(b: AABB): boolean;
  is_finite(): boolean;
  has_surface(): boolean;
  encloses(b: AABB): boolean;
  intersection(b: AABB): AABB;
  intersects_plane(plane: Plane): boolean;
  get_support(v: Vector3): Vector3;
  get_longest_axis_index(): number;
  get_longest_axis(): Vector3;
  get_longest_axis_size(): number;
  get_shortest_axis_index(): number;
  get_shortest_axis(): Vector3;
  get_shortest_axis_size(): number;
  get_endpoint(index: number): Vector3;
  intersects_segment(a: Vector3, b: Vector3): Vector3 | null;
  constructor(position?: Vector3, size?: Vector3);
  position: Vector3;
  size: Vector3;
  end: Vector3;
  get_volume(): number;
  has_volume(): boolean;
  get_center(): Vector3;
  has_point(p: Vector3): boolean;
  intersects(other: AABB): boolean;
  merge(other: AABB): AABB;
  expand(p: Vector3): AABB;
  grow(by: number): AABB;
  intersects_ray(from: Vector3, dir: Vector3): Vector3 | null;
}

export const Geometry3D: {
  ray_intersects_triangle(from: Vector3, dir: Vector3, a: Vector3, b: Vector3, c: Vector3): Vector3 | null;
  segment_intersects_triangle(from: Vector3, to: Vector3, a: Vector3, b: Vector3, c: Vector3): Vector3 | null;
  get_closest_point_to_segment(point: Vector3, a: Vector3, b: Vector3): Vector3;
  segment_intersects_sphere(from: Vector3, to: Vector3, center: Vector3, radius: number): [] | [Vector3, Vector3];
};

export class Vector4 {
  static readonly AXIS_X: 0;
  static readonly AXIS_Y: 1;
  static readonly AXIS_Z: 2;
  static readonly AXIS_W: 3;
  static readonly ZERO: Vector4;
  static readonly ONE: Vector4;
  static readonly INF: Vector4;
  constructor(x?: number | Vector4, y?: number, z?: number, w?: number);
  x: number;
  y: number;
  z: number;
  w: number;
  clone(): Vector4;
  add(v: Vector4): Vector4;
  sub(v: Vector4): Vector4;
  neg(): Vector4;
  mul(v: number | Vector4): Vector4;
  div(v: number | Vector4): Vector4;
  min_axis_index(): number;
  max_axis_index(): number;
  length_squared(): number;
  length(): number;
  abs(): Vector4;
  sign(): Vector4;
  floor(): Vector4;
  ceil(): Vector4;
  round(): Vector4;
  lerp(v: Vector4, t: number): Vector4;
  cubic_interpolate(v: Vector4, pre: Vector4, post: Vector4, t: number): Vector4;
  cubic_interpolate_in_time(
    v: Vector4,
    pre: Vector4,
    post: Vector4,
    t: number,
    toTime: number,
    preTime: number,
    postTime: number,
  ): Vector4;
  posmod(m: number): Vector4;
  posmodv(m: Vector4): Vector4;
  snapped(v: Vector4): Vector4;
  snappedf(s: number): Vector4;
  clamp(lo: Vector4, hi: Vector4): Vector4;
  clampf(lo: number, hi: number): Vector4;
  normalized(): Vector4;
  is_normalized(): boolean;
  direction_to(v: Vector4): Vector4;
  distance_squared_to(v: Vector4): number;
  distance_to(v: Vector4): number;
  dot(v: Vector4): number;
  inverse(): Vector4;
  is_equal_approx(v: Vector4): boolean;
  is_zero_approx(): boolean;
  is_finite(): boolean;
  min(v: Vector4): Vector4;
  max(v: Vector4): Vector4;
  minf(n: number): Vector4;
  maxf(n: number): Vector4;
}

export class Vector4i extends Vector4 {
  static readonly AXIS_X: 0;
  static readonly AXIS_Y: 1;
  static readonly AXIS_Z: 2;
  static readonly AXIS_W: 3;
  static readonly MIN: Vector4i;
  static readonly MAX: Vector4i;
  static readonly ZERO: Vector4i;
  static readonly ONE: Vector4i;
  constructor(x?: number | Vector4, y?: number, z?: number, w?: number);
  clone(): Vector4i;
  add(v: Vector4): Vector4i;
  sub(v: Vector4): Vector4i;
  neg(): Vector4i;
  mul(v: Vector4i): Vector4i;
  mul(v: number | Vector4): Vector4;
  div(v: Vector4i): Vector4i;
  div(v: number | Vector4): Vector4;
  abs(): Vector4i;
  sign(): Vector4i;
  min(v: Vector4): Vector4i;
  max(v: Vector4): Vector4i;
  clamp(lo: Vector4, hi: Vector4): Vector4i;
  clampi(lo: number, hi: number): Vector4i;
  snapped(v: Vector4): Vector4i;
  snappedi(n: number): Vector4i;
  mini(n: number): Vector4i;
  maxi(n: number): Vector4i;
}

export class Projection {
  static readonly IDENTITY: Projection;
  static readonly ZERO: Projection;
  static readonly PLANE_NEAR: 0;
  static readonly PLANE_FAR: 1;
  static readonly PLANE_LEFT: 2;
  static readonly PLANE_TOP: 3;
  static readonly PLANE_RIGHT: 4;
  static readonly PLANE_BOTTOM: 5;
  x: Vector4;
  y: Vector4;
  z: Vector4;
  w: Vector4;
  constructor(from?: Projection | Transform3D);
  constructor(x: Vector4, y: Vector4, z: Vector4, w: Vector4);
  clone(): Projection;
  mul(b: Projection): Projection;
  mul(b: Vector4): Vector4;
  static create_depth_correction(flip_y: boolean): Projection;
  static create_light_atlas_rect(rect: Rect2): Projection;
  static create_orthogonal(
    left: number,
    right: number,
    bottom: number,
    top: number,
    near: number,
    far: number,
  ): Projection;
  static create_orthogonal_aspect(
    size: number,
    aspect: number,
    near: number,
    far: number,
    flip?: boolean,
  ): Projection;
  static create_frustum(
    left: number,
    right: number,
    bottom: number,
    top: number,
    near: number,
    far: number,
  ): Projection;
  static create_frustum_aspect(
    size: number,
    aspect: number,
    offset: Vector2,
    near: number,
    far: number,
    flip?: boolean,
  ): Projection;
  static get_fovy(fovx: number, aspect: number): number;
  static create_perspective(fovy: number, aspect: number, near: number, far: number, flip?: boolean): Projection;
  static create_perspective_hmd(
    fovy: number,
    aspect: number,
    near: number,
    far: number,
    flip: boolean,
    eye: number,
    dist: number,
    convergence: number,
  ): Projection;
  static create_for_hmd(
    eye: number,
    aspect: number,
    dist: number,
    width: number,
    distance: number,
    oversample: number,
    near: number,
    far: number,
  ): Projection;
  static create_fit_aabb(bounds: AABB): Projection;
  determinant(): number;
  inverse(): Projection;
  perspective_znear_adjusted(near: number): Projection;
  get_projection_plane(index: number): Plane;
  flipped_y(): Projection;
  jitter_offseted(offset: Vector2): Projection;
  get_z_near(): number;
  get_z_far(): number;
  get_aspect(): number;
  get_fov(): number;
  is_orthogonal(): boolean;
  get_viewport_half_extents(): Vector2;
  get_far_plane_half_extents(): Vector2;
  get_pixels_per_meter(width: number): number;
  get_lod_multiplier(): number;
}

export class Node3D extends Node {
  constructor();
  position: Vector3;
  rotation: Vector3;
  scale: Vector3;
  visible: boolean;
  top_level: boolean;
  rotation_degrees: Vector3;
  quaternion: Quaternion;
  basis: Basis;
  transform: Transform3D;
  global_transform: Transform3D;
  global_position: Vector3;
  get_parent_node_3d(): Node3D | null;
  is_visible_in_tree(): boolean;
  set_identity(): void;
  orthonormalize(): void;
  global_rotate(axis: Vector3, angle: number): void;
  global_scale(v: Vector3): void;
  translate_object_local(v: Vector3): void;
  scale_object_local(v: Vector3): void;
  look_at_from_position(position: Vector3, target: Vector3, up?: Vector3, use_model_front?: boolean): void;
  to_global(p: Vector3): Vector3;
  to_local(p: Vector3): Vector3;
  rotate(axis: Vector3, angle: number): void;
  rotate_x(r: number): void;
  rotate_y(r: number): void;
  rotate_z(r: number): void;
  rotate_object_local(axis: Vector3, r: number): void;
  translate(v: Vector3): void;
  global_translate(v: Vector3): void;
  look_at(target: Vector3, up?: Vector3, use_model_front?: boolean): void;
  show(): void;
  hide(): void;
}

export class Camera3D extends Node3D {
  static readonly PROJECTION_PERSPECTIVE: 0;
  static readonly PROJECTION_ORTHOGONAL: 1;
  static readonly PROJECTION_FRUSTUM: 2;
  static readonly KEEP_WIDTH: 0;
  static readonly KEEP_HEIGHT: 1;
  keep_aspect: number;
  h_offset: number;
  v_offset: number;
  frustum_offset: Vector2;
  cull_mask: number;
  clear_current(enable_next?: boolean): void;
  set_cull_mask_value(layer: number, value: boolean): void;
  get_cull_mask_value(layer: number): boolean;
  set_frustum(size: number, offset: Vector2, near: number, far: number): void;
  get_camera_projection(): Projection;
  get_camera_transform(): Transform3D;
  get_frustum(): Plane[];
  is_position_in_frustum(point: Vector3): boolean;
  project_local_ray_normal(point: Vector2): Vector3;
  fov: number;
  near: number;
  far: number;
  projection: number;
  size: number;
  current: boolean;
  make_current(): void;
  set_perspective(fov: number, near: number, far: number): void;
  set_orthogonal(size: number, near: number, far: number): void;
  unproject_position(world: Vector3): Vector2;
  project_position(screen_point: Vector2, z_depth: number): Vector3;
  project_ray_origin(point: Vector2): Vector3;
  project_ray_normal(point: Vector2): Vector3;
  is_position_behind(p: Vector3): boolean;
}

export class StandardMaterial3D {
  static readonly SHADING_MODE_UNSHADED: 0;
  static readonly SHADING_MODE_PER_PIXEL: 1;
  static readonly CULL_BACK: 0;
  static readonly CULL_FRONT: 1;
  static readonly CULL_DISABLED: 2;
  constructor(color?: PaintColor);
  albedo_color: Color;
  shading_mode: number;
  cull_mode: number;
  albedo_texture: any | null;
  roughness: number;
  metallic: number;
  emission: Color | string;
  alpha_mode: 'OPAQUE' | 'MASK' | 'BLEND';
  alpha_cutoff: number;
}

export class DirectionalLight3D extends Node3D {
  light_color: Color;
  light_energy: number;
}

export type PrimitiveMesh = BoxMesh | PlaneMesh | SphereMesh | CylinderMesh | ArrayMesh;

export class BoxMesh {
  constructor(size?: Vector3);
  size: Vector3;
  material: StandardMaterial3D | null;
  get_aabb(): AABB;
}

export class PlaneMesh {
  constructor(size?: Vector2);
  size: Vector2;
  material: StandardMaterial3D | null;
  get_aabb(): AABB;
}

export class SphereMesh {
  radius: number;
  height: number;
  radial_segments: number;
  rings: number;
  material: StandardMaterial3D | null;
  get_aabb(): AABB;
}

export class CylinderMesh {
  top_radius: number;
  bottom_radius: number;
  height: number;
  radial_segments: number;
  cap_top: boolean;
  cap_bottom: boolean;
  material: StandardMaterial3D | null;
  get_aabb(): AABB;
}

export class MeshInstance3D extends Node3D {
  constructor(mesh?: PrimitiveMesh | null);
  mesh: PrimitiveMesh | null;
  material_override: StandardMaterial3D | null;
  layers: number;
  set_layer_mask_value(layer: number, value: boolean): void;
  get_layer_mask_value(layer: number): boolean;
  get_surface_override_material_count(): number;
  get_surface_override_material(surface: number): StandardMaterial3D | null;
  set_surface_override_material(surface: number, material: StandardMaterial3D | null): void;
  get_active_material(surface: number): StandardMaterial3D | null;
  face_colors: PaintColor[];
  pickable: boolean;
  get_aabb(): AABB;
  cast_shadow: boolean;
  receive_shadow: boolean;
}

export interface Pick3D {
  collider: MeshInstance3D;
  position: Vector3;
  normal: Vector3;
  face: number;
  distance: number;
}

export class Stage3D extends Node2D {
  constructor(size?: Vector2);
  size: Vector2;
  camera: Camera3D | null;
  ambient: number;
  outline: PaintColor | null;
  max_faces: number;
  render_scale: number;
  create_surface: (width: number, height: number) => HTMLCanvasElement | OffscreenCanvas | null | undefined;
  default_material: StandardMaterial3D;
  visible_object_at(screen_point: Vector2): MeshInstance3D | null;
  pick(screen_point: Vector2): Pick3D | null;
  max_triangles: number;
  renderer_mode: 'auto' | 'gpu' | 'canvas';
  readonly gpu_available: boolean;
  readonly last_frame_backend: 'webgl2' | 'canvas' | null;
  readonly gpu_error: string | null;
  shadows_enabled: boolean;
  shadow_extent: number;
  shadow_resolution: 256 | 512 | 1024 | 2048;
  shadow_bias: number;
  shadow_center: Vector3;
  create_gpu_surface: (width: number, height: number) => any;
  retry_gpu(): void;
  dispose(): void;
}

export type Fill = string | CanvasGradient | CanvasPattern;

export interface ToymixArt {
  ctx: CanvasRenderingContext2D;
  ink: string;
  cream: string;
  gold: string;
  red: string;
  sea: string;
  tau: number;
  gradient(x: number, y: number, x2: number, y2: number, ...colors: string[]): CanvasGradient;
  glow(x: number, y: number, r: number, color: string): void;
  path(x: number, y: number, segments: number[][], color: Fill, width?: number): void;
  box(x: number, y: number, w: number, h: number, fill: Fill, r?: number): void;
  oval(x: number, y: number, w: number, h: number, fill: Fill): void;
  ball(x: number, y: number, r: number, fill: Fill): void;
  line(v: number[], color?: Fill, width?: number, closed?: boolean): void;
  poly(v: number[], color: Fill): void;
  ring(x: number, y: number, r: number, c?: Fill, n?: number, a?: number, b?: number): void;
  at(x: number, y: number, scale: number, angle: number, paint: () => void): void;
  text(
    s: string | number,
    x: number,
    y: number,
    size: number,
    c?: Fill,
    max?: number,
    align?: CanvasTextAlign,
    weight?: number,
  ): void;
  star(x: number, y: number, r: number, c?: Fill, sides?: number, phase?: number): void;
  face(x: number, y: number, r: number, sad?: boolean): void;
  cat(x: number, y: number, r: number, c?: Fill, a?: number, sad?: boolean): void;
  fish(x: number, y: number, r: number, c?: Fill, a?: number): void;
  cloud(x: number, y: number, r: number, c?: Fill): void;
  leaf(x: number, y: number, r: number, a?: number, c?: Fill): void;
  tile(c: Fill, b: Fill, paint: () => void): void;
}

export interface ToymixHost {
  createImage(): HTMLImageElement;
  createOffscreenCanvas(options?: { type?: '2d'; width?: number; height?: number }): HTMLCanvasElement;
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: unknown): void;
  createWebAudioContext(): AudioContext | undefined;
  createOffscreenCanvas(options: { type?: '2d' | 'webgl' | 'webgl2'; width?: number; height?: number }): HTMLCanvasElement;
  createOffscreenCanvas(type: '2d' | 'webgl' | 'webgl2', width?: number, height?: number): HTMLCanvasElement;
  getExtConfigSync(): { tuning?: Record<string, number> };
  getLaunchOptionsSync?(): { envVersion: string };
  readPackAsset(path: string): Promise<ArrayBuffer>;
  readPackJSON(path: string): Promise<unknown>;
  experimental?: { progress?(note: ToymixProgress): void };
}

export interface ToymixAudio {
  readonly music: boolean;
  readonly effects: boolean;
  readonly playing: boolean;
  play(): void;
  pause(): void;
  time(): number;
}

export interface ToymixRound {
  audio: ToymixAudio;
  d: ToymixArt;
  language: string;
  best: number;
  t: number;
  score: number;
  over: boolean;
  win: boolean;
  lives: number;
  remaining: number;
  stage: number;
  bump: number;
  flash: number;
  bar: string;
  readonly playhead: number;
  tone(hz: number): void;
  gain(n?: number, x?: number, y?: number, color?: string): void;
  hit(x: number, y: number): void;
  finish(win?: boolean): void;
  burst(x: number, y: number, color: string, count?: number): void;
  rand(n: number): number;
  clamp(n: number, min: number, max: number): number;
  dist(x: number, y: number, x2: number, y2: number): number;
  shuffle<T>(a: T[]): T[];
  grid(x: number, y: number, left: number, top: number, size: number, columns: number, rows?: number): number;
  readonly player?: ToymixPlayer | null;
}

export interface SceneOptions {
  size?: Vector2;
  reduced_motion?: boolean;
}

export interface GameViewport {
  width: number;
  height: number;
  w: number;
  h: number;
  x: number;
  y: number;
  z: number;
  ratio: number;
  wide: boolean;
  player?: { menu: PlayerSpace; close: PlayerSpace; header: PlayerSpace; content: PlayerSpace };
  safeArea?: { left?: number; top?: number; right?: number; bottom?: number; x?: number; y?: number; width?: number; height?: number };
}

export function scene<T extends Node>(
  Scene: new (game: ToymixRound) => T,
  options?: SceneOptions,
): (game: ToymixRound) => SceneTree<T>;

export class Signal<Args extends unknown[] = []> {
  static readonly CONNECT_ONE_SHOT: 4;
  connect(callback: (...args: Args) => void, flags?: number): boolean;
  once(callback: (...args: Args) => void): boolean;
  disconnect(callback: (...args: Args) => void): boolean;
  is_connected(callback: (...args: Args) => void): boolean;
  has_connections(): boolean;
  get_connections(): { signal: Signal<Args>; callable: (...args: Args) => void; flags: number }[];
  clear(): void;
  emit(...args: Args): void;
}

export class Node {
  static readonly PROCESS_MODE_INHERIT: 0;
  static readonly PROCESS_MODE_PAUSABLE: 1;
  static readonly PROCESS_MODE_WHEN_PAUSED: 2;
  static readonly PROCESS_MODE_ALWAYS: 3;
  static readonly PROCESS_MODE_DISABLED: 4;
  static readonly CONNECT_ONE_SHOT: 4;
  constructor(game?: ToymixRound | null);
  game: ToymixRound;
  name: string;
  process_mode: number;
  process_priority: number;
  process_physics_priority: number;
  ready: Signal;
  tree_entered: Signal;
  tree_exiting: Signal;
  tree_exited: Signal;
  child_entered_tree: Signal<[Node]>;
  child_exiting_tree: Signal<[Node]>;
  readonly reduced_motion: boolean;
  readonly input: Input;
  readonly input_map: InputMap;
  _enter_tree?(): void;
  _ready?(): void;
  _exit_tree?(): void;
  _physics_process?(delta: number): void;
  _process?(delta: number): void;
  _input?(event: InputEvent): void;
  _unhandled_input?(event: InputEvent): void;
  _configure?(config: Record<string, unknown>, labels: unknown): void;
  _resize?(viewport: GameViewport, layer: ToymixArt | null): void;
  _pause?(): void;
  _resume?(): void;
  _still?(): boolean;
  owner: Node | null;
  _notification?(what: number): void;
  find_child(pattern: string, recursive?: boolean, owned?: boolean): Node | null;
  find_children(pattern: string, type?: string, recursive?: boolean, owned?: boolean): Node[];
  find_parent(pattern: string): Node | null;
  get_tree_string(): string;
  is_greater_than(other: Node): boolean;
  propagate_call(method: string, args?: unknown[], parent_first?: boolean): void;
  propagate_notification(what: number): void;
  get_parent(): Node | null;
  get_tree(): SceneTree | null;
  get_viewport(): SceneTree | null;
  is_inside_tree(): boolean;
  is_node_ready(): boolean;
  request_ready(): void;
  get_children(): Node[];
  get_child_count(): number;
  get_child(i: number): Node | null;
  get_index(): number;
  is_ancestor_of(node: Node): boolean;
  add_child<T extends Node>(node: T): T;
  remove_child(node: Node): void;
  move_child(node: Node, index: number): void;
  reparent(parent: Node, keep_global_transform?: boolean): void;
  get_node_or_null<T extends Node = Node>(path: string): T | null;
  add_sibling<T extends Node>(node: T): T;
  get_path_to(node: Node): string;
  is_processing_input(): boolean;
  set_process_unhandled_input(enable: boolean): void;
  is_processing_unhandled_input(): boolean;
  has_node(path: string): boolean;
  get_node<T extends Node = Node>(path: string): T;
  get_path(): string;
  add_to_group(name: string): void;
  remove_from_group(name: string): void;
  is_in_group(name: string): boolean;
  get_groups(): string[];
  set_process(enable: boolean): void;
  set_physics_process(enable: boolean): void;
  set_process_input(enable: boolean): void;
  is_processing(): boolean;
  is_physics_processing(): boolean;
  can_process(): boolean;
  get_process_delta_time(): number;
  get_physics_process_delta_time(): number;
  create_tween(): Tween;
  call_deferred(method: string, ...args: unknown[]): void;
  is_queued_for_deletion(): boolean;
  queue_free(): void;
  free(): void;
}

export class SceneTree<T extends Node = Node> {
  constructor(root: T, game: ToymixRound, options?: SceneOptions);
  root: T;
  current_scene: T | null;
  scene_changed: Signal;
  static readonly GROUP_CALL_DEFAULT: 0;
  static readonly GROUP_CALL_REVERSE: 1;
  static readonly GROUP_CALL_DEFERRED: 2;
  static readonly GROUP_CALL_UNIQUE: 4;
  change_scene_to_node(node: T): number;
  change_scene_to_packed(scene: PackedScene<T>): number;
  reload_current_scene(): number;
  unload_current_scene(): void;
  call_group_flags(flags: number, group: string, method: string, ...args: unknown[]): void;
  set_group_flags(flags: number, group: string, property: string, value: unknown): void;
  notify_group_flags(flags: number, group: string, what: number): void;
  notify_group(group: string, what: number): void;
  game: ToymixRound;
  size: Vector2;
  reduced_motion: boolean;
  input: Input;
  paused: boolean;
  camera: Camera2D | null;
  delta: number;
  frame: number;
  process_frame: Signal;
  physics_frame: Signal;
  size_changed: Signal;
  get_nodes_in_group(name: string): Node[];
  get_frame(): number;
  get_node_count(): number;
  has_group(name: string): boolean;
  get_node_count_in_group(name: string): number;
  queue_delete(node: Node): void;
  set_group(group: string, property: string, value: unknown): void;
  get_first_node_in_group(name: string): Node | null;
  call_group(group: string, method: string, ...args: unknown[]): void;
  get_visible_rect(): Rect2;
  create_timer(seconds: number, process_always?: boolean): SceneTreeTimer;
  create_tween(): Tween;
  get_processed_tweens(): Tween[];
  tick(delta: number): void;
  get_canvas_transform(): Transform2D;
  draw(): void;
  set_input_as_handled(): void;
  is_input_handled(): boolean;
  push_input(e: InputEvent): void;
  down(x: number, y: number): void;
  move(x: number, y: number): void;
  up(x: number, y: number): void;
  cancel(): void;
  key(code: string, pressed: boolean, echo?: boolean): void;
  configure(config: Record<string, unknown>, labels: unknown): void;
  resize(viewport: GameViewport, layer: ToymixArt | null): void;
  still(): boolean;
  pause(): void;
  resume(): void;
  dispose(): void;
  down(x: number, y: number, index?: number | string): void;
  move(x: number, y: number, index?: number | string): void;
  up(x: number, y: number, index?: number | string): void;
  cancel_touch(index?: number | string): void;
  claim_touch(index: number | string, owner: Node): boolean;
  release_touch(index: number | string, owner: Node): void;
  get_touch_owner(index: number | string): Node | null;
  resize(viewport: Partial<GameViewport> & Pick<GameViewport, 'width' | 'height'>, layer: ToymixArt | null): void;
  get_safe_rect(): Rect2;
  safe_area: Rect2 | null;
}

export class Timer extends Node {
  static readonly TIMER_PROCESS_PHYSICS: 0;
  static readonly TIMER_PROCESS_IDLE: 1;
  constructor();
  wait_time: number;
  one_shot: boolean;
  autostart: boolean;
  paused: boolean;
  process_callback: number;
  timeout: Signal;
  readonly time_left: number;
  start(seconds?: number): void;
  stop(): void;
  is_stopped(): boolean;
}

export class SceneTreeTimer {
  constructor(seconds: number, always: boolean);
  time_left: number;
  timeout: Signal;
}

export class PackedScene<T extends Node = Node> {
  constructor(factory: () => T);
  can_instantiate(): boolean;
  instantiate(): T;
}

export interface Tweener {
  finished: Signal;
  set_trans(type: number): this;
  set_ease(type: number): this;
  set_delay(seconds: number): this;
}

export interface MethodTweener extends Tweener {
  set_custom_interpolator(fn: (progress: number) => number): this;
}

export interface PropertyTweener extends MethodTweener {
  from(value: unknown): this;
  from_current(): this;
  as_relative(): this;
}

export class Tween {
  static readonly TRANS_LINEAR: 0;
  static readonly TRANS_SINE: 1;
  static readonly TRANS_QUINT: 2;
  static readonly TRANS_QUART: 3;
  static readonly TRANS_QUAD: 4;
  static readonly TRANS_EXPO: 5;
  static readonly TRANS_ELASTIC: 6;
  static readonly TRANS_CUBIC: 7;
  static readonly TRANS_CIRC: 8;
  static readonly TRANS_BOUNCE: 9;
  static readonly TRANS_BACK: 10;
  static readonly TRANS_SPRING: 11;
  static readonly EASE_IN: 0;
  static readonly EASE_OUT: 1;
  static readonly EASE_IN_OUT: 2;
  static readonly EASE_OUT_IN: 3;
  trans: number;
  ease: number;
  finished: Signal;
  loop_finished: Signal<[number]>;
  step_finished: Signal<[number]>;
  static interpolate_value<T extends number | Vector2 | Vector3 | Color | Quaternion>(
    initial: T,
    delta: T,
    elapsed: number,
    seconds: number,
    trans: number,
    ease: number,
  ): T;
  tween_property(target: object, property: string, to: unknown, seconds: number): PropertyTweener;
  tween_method<T>(method: (value: T) => void, from: T, to: T, seconds: number): MethodTweener;
  tween_callback(callback: () => void): Tweener;
  tween_interval(seconds: number): Tweener;
  set_trans(type: number): this;
  set_ease(type: number): this;
  parallel(): this;
  chain(): this;
  set_parallel(enable?: boolean): this;
  set_loops(count?: number): this;
  set_speed_scale(speed: number): this;
  bind_node(node: Node): this;
  get_total_elapsed_time(): number;
  get_loops_left(): number;
  is_running(): boolean;
  is_valid(): boolean;
  kill(): void;
  pause(): void;
  stop(): void;
  play(): void;
  custom_step(delta: number): boolean;
}

export class InputEvent {
  pressed: boolean;
  canceled: boolean;
  handled: boolean;
  position?: Vector2;
  world_position?: Vector2;
  global_position?: Vector2;
  is_pressed(): boolean;
  is_canceled(): boolean;
  is_released(): boolean;
  is_action(action: string): boolean;
  is_action_pressed(action: string, allow_echo?: boolean): boolean;
  is_action_released(action: string): boolean;
  get_action_strength(action: string): number;
  accept(): void;
}

export class InputEventAction extends InputEvent {
  constructor(action?: string, pressed?: boolean, strength?: number);
  action: string;
  strength: number;
}

export class InputEventKey extends InputEvent {
  constructor(code?: string, pressed?: boolean, echo?: boolean);
  keycode: string;
  echo: boolean;
  is_echo(): boolean;
}

export class InputEventScreenTouch extends InputEvent {
  constructor(position?: Vector2, pressed?: boolean, canceled?: boolean);
  position: Vector2;
  index: number | string;
  double_tap: boolean;
}

export class InputEventScreenDrag extends InputEvent {
  constructor(position?: Vector2, relative?: Vector2, velocity?: Vector2);
  position: Vector2;
  relative: Vector2;
  velocity: Vector2;
  index: number | string;
}

export type ActionEvent = InputEventKey | InputEventAction | InputEventScreenTouch;

export class InputMap {
  add_action(name: string, deadzone?: number): void;
  has_action(name: string): boolean;
  erase_action(name: string): boolean;
  get_actions(): string[];
  action_set_deadzone(name: string, deadzone: number): void;
  action_get_deadzone(name: string): number;
  action_add_event(name: string, event: ActionEvent): void;
  action_get_events(name: string): ActionEvent[];
  action_has_event(name: string, event: ActionEvent): boolean;
  action_erase_event(name: string, event: ActionEvent): void;
  action_erase_events(name: string): void;
  event_is_action(event: ActionEvent, name: string): boolean;
}

export class Input {
  constructor(map?: InputMap);
  map: InputMap;
  action_press(name: string, strength?: number): void;
  action_release(name: string): void;
  parse_input_event(event: InputEvent): void;
  is_action_pressed(name: string): boolean;
  is_action_just_pressed(name: string): boolean;
  is_action_just_released(name: string): boolean;
  get_action_strength(name: string): number;
  get_action_raw_strength(name: string): number;
  get_axis(negative: string, positive: string): number;
  get_vector(left: string, right: string, up: string, down: string, deadzone?: number): Vector2;
  flush_buffered_events(): void;
  release_pressed_events(): void;
  action_press(name: string, strength?: number, source?: unknown): void;
  action_release(name: string, source?: unknown): void;
  release_source(source: unknown): void;
}

export class Gesture2D {
  constructor(options?: {
    threshold?: number;
    long_press_time?: number;
    swipe_length?: number;
    swipe_time?: number;
  });
  threshold: number;
  long_press_time: number;
  swipe_length: number;
  swipe_time: number;
  pressed: Signal<[Vector2]>;
  tapped: Signal<[Vector2]>;
  double_tapped: Signal<[Vector2]>;
  long_pressed: Signal<[Vector2]>;
  drag_started: Signal<[Vector2]>;
  dragged: Signal<[position: Vector2, delta: Vector2, distance: Vector2]>;
  drag_ended: Signal<[Vector2, Vector2]>;
  swiped: Signal<[direction: Vector2, length: number, elapsed: number]>;
  canceled: Signal<[Vector2]>;
  active: boolean;
  dragging: boolean;
  held: boolean;
  elapsed: number;
  start?: Vector2;
  position?: Vector2;
  advance(delta: number): void;
  cancel(): void;
  handle_input(e: InputEvent): boolean;
}

export interface DropOptions<T extends Node2D, Z> {
  pick(point: Vector2): T | null | undefined;
  accept(item: T, point: Vector2): Z | null | undefined | false;
  drop(item: T, zone: Z, point: Vector2): boolean | void;
  offset?: Vector2;
  return_time?: number;
}

export class DragDrop2D<T extends Node2D = Node2D, Z = number> {
  constructor(node: Node, options: DropOptions<T, Z>);
  node: Node;
  offset: Vector2;
  return_time: number;
  pick: DropOptions<T, Z>['pick'];
  accept: DropOptions<T, Z>['accept'];
  drop: DropOptions<T, Z>['drop'];
  started: Signal<[T]>;
  moved: Signal<[T, Vector2, Z | null | undefined | false]>;
  rejected: Signal<[T, boolean]>;
  completed: Signal<[T, Z]>;
  item: T | null;
  cancel(): void;
  handle_input(e: InputEvent): boolean;
}

export class Slingshot2D {
  constructor(
    node: Node,
    origin: Vector2,
    options?: { max_pull?: number; power?: number; min_speed?: number; draw_ratio?: number },
  );
  node: Node;
  origin: Vector2;
  max_pull: number;
  power: number;
  min_speed: number;
  draw_ratio: number;
  position: Vector2;
  velocity: Vector2;
  charge: number;
  readonly aiming: boolean;
  readonly can_launch: boolean;
  reset(): void;
  handle_input(e: InputEvent): boolean;
  trajectory(
    advance: (p: Vector2, v: Vector2, dt: number) => { position: Vector2; velocity: Vector2 } | null,
    count?: number,
    dt?: number,
  ): Vector2[];
}

export class VirtualJoystick2D extends Node2D {
  constructor();
  radius: number;
  deadzone: number;
  direction: Vector2;
  active: boolean;
  actions: string[];
  changed: Signal<[Vector2]>;
  base_color: PaintColor;
  handle_color: PaintColor;
  enabled: boolean;
  cancel(): void;
}

export class CanvasItem extends Node {
  visible: boolean;
  z_index: number;
  z_as_relative: boolean;
  y_sort_enabled: boolean;
  top_level: boolean;
  modulate: Color;
  self_modulate: Color;
  readonly ctx: CanvasRenderingContext2D;
  _draw?(): void;
  show(): void;
  hide(): void;
  is_visible_in_tree(): boolean;
  get_viewport_rect(): Rect2;
  get_canvas_transform(): Transform2D;
  get_global_transform_with_canvas(): Transform2D;
  make_canvas_position_local(p: Vector2): Vector2;
  draw_set_transform(position: Vector2, rotation?: number, scale?: Vector2): void;
  get_global_mouse_position(): Vector2;
  get_local_mouse_position(): Vector2;
  move_to_front(): void;
  draw_set_transform_matrix(transform: Transform2D): void;
  draw_ellipse(
    center: Vector2,
    major: number,
    minor: number,
    color: PaintColor,
    filled?: boolean,
    width?: number,
  ): void;
  draw_ellipse_arc(
    center: Vector2,
    major: number,
    minor: number,
    from: number,
    to: number,
    count: number,
    color: PaintColor,
    width?: number,
  ): void;
  draw_polyline_colors(points: Vector2[], colors: PaintColor[], width?: number): void;
  draw_multiline(points: Vector2[], color: PaintColor, width?: number): void;
  draw_multiline_colors(points: Vector2[], colors: PaintColor[], width?: number): void;
  draw_style_box(box: StyleBoxFlat, rect: Rect2): void;
  draw_line(from: Vector2, to: Vector2, color: PaintColor, width?: number): void;
  draw_dashed_line(from: Vector2, to: Vector2, color: PaintColor, width?: number, dash?: number): void;
  draw_polyline(points: Vector2[], color: PaintColor, width?: number): void;
  draw_colored_polygon(points: Vector2[], color: PaintColor): void;
  draw_circle(center: Vector2, radius: number, color: PaintColor, filled?: boolean, width?: number): void;
  draw_arc(
    center: Vector2,
    radius: number,
    from: number,
    to: number,
    count: number,
    color: PaintColor,
    width?: number,
  ): void;
  draw_rect(rect: Rect2, color: PaintColor, filled?: boolean, width?: number): void;
  draw_string(
    font: string | null,
    position: Vector2,
    text: string,
    alignment?: number,
    width?: number,
    size?: number,
    color?: PaintColor,
  ): void;
  draw_texture(texture: TextureSource, position: Vector2): void;
  draw_texture_rect(texture: TextureSource, rect: Rect2, tile?: boolean): void;
  draw_texture_rect_region(texture: TextureSource, rect: Rect2, source: Rect2): void;
}

export class Node2D extends CanvasItem {
  position: Vector2;
  rotation: number;
  scale: Vector2;
  skew: number;
  rotation_degrees: number;
  transform: Transform2D;
  global_transform: Transform2D;
  global_position: Vector2;
  global_rotation: number;
  global_rotation_degrees: number;
  global_scale: Vector2;
  to_global(p: Vector2): Vector2;
  to_local(p: Vector2): Vector2;
  get_angle_to(p: Vector2): number;
  look_at(p: Vector2): void;
  rotate(radians: number): void;
  translate(delta: Vector2): void;
  global_translate(delta: Vector2): void;
  get_relative_transform_to_parent(parent: Node2D): Transform2D;
  apply_scale(v: Vector2): void;
  move_local_x(delta: number, scaled?: boolean): void;
  move_local_y(delta: number, scaled?: boolean): void;
}

export class CanvasLayer extends Node {
  constructor();
  layer: number;
  offset: Vector2;
  rotation: number;
  scale: Vector2;
  visible: boolean;
  readonly transform: Transform2D;
  show(): void;
  hide(): void;
}

export class Camera2D extends Node2D {
  constructor();
  enabled: boolean;
  zoom: Vector2;
  offset: Vector2;
  position_smoothing_enabled: boolean;
  position_smoothing_speed: number;
  rotation_smoothing_enabled: boolean;
  rotation_smoothing_speed: number;
  ignore_rotation: boolean;
  limit_left: number;
  limit_top: number;
  limit_right: number;
  limit_bottom: number;
  make_current(): void;
  is_current(): boolean;
  reset_smoothing(): void;
  get_screen_center_position(): Vector2;
  get_target_position(): Vector2;
  get_screen_rotation(): number;
  align(): void;
}

export class Marker2D extends Node2D {

}

export class VisibleOnScreenNotifier2D extends Node2D {
  constructor();
  rect: Rect2;
  screen_entered: Signal;
  screen_exited: Signal;
  is_on_screen(): boolean;
}

export class Shape2D {
  get_rect(): Rect2;
  collide(transform: Transform2D, other: Shape2D, other_transform: Transform2D): boolean;
  collide_with_motion(
    transform: Transform2D,
    motion: Vector2,
    other: Shape2D,
    other_transform: Transform2D,
    other_motion: Vector2,
  ): boolean;
}

export class CircleShape2D extends Shape2D {
  constructor(radius?: number);
  radius: number;
}

export class RectangleShape2D extends Shape2D {
  constructor(size?: Vector2);
  size: Vector2;
}

export class CapsuleShape2D extends Shape2D {
  constructor(radius?: number, height?: number);
  radius: number;
  height: number;
}

export class SegmentShape2D extends Shape2D {
  constructor(a?: Vector2, b?: Vector2);
  a: Vector2;
  b: Vector2;
}

export class ConvexPolygonShape2D extends Shape2D {
  constructor(points?: Vector2[]);
  points: Vector2[];
  set_point_cloud(points: Vector2[]): void;
}

export class CollisionShape2D extends Node2D {
  constructor(shape?: Shape2D | null);
  shape: Shape2D | null;
  disabled: boolean;
  one_way_collision: boolean;
  one_way_collision_margin: number;
}

export class CollisionPolygon2D extends CollisionShape2D {
  constructor(polygon?: Vector2[]);
  polygon: Vector2[];
}

export interface RayHit2D {
  collider: CollisionObject2D;
  position: Vector2;
  normal: Vector2;
  shape: number;
  time: number;
}

export interface PhysicsSpace2D {
  gravity: Vector2;
  intersect_ray(query: PhysicsRayQueryParameters2D): RayHit2D | { collider?: undefined };
  intersect_point(query: PhysicsPointQueryParameters2D, max_results?: number): RayHit2D[];
}

export class CollisionObject2D extends Node2D {
  constructor(shape?: Shape2D);
  collision_layer: number;
  collision_mask: number;
  get_world_2d(): { direct_space_state: PhysicsSpace2D };
  set_collision_layer_value(layer: number, value: boolean): void;
  get_collision_layer_value(layer: number): boolean;
  set_collision_mask_value(layer: number, value: boolean): void;
  get_collision_mask_value(layer: number): boolean;
}

export class PhysicsBody2D extends CollisionObject2D {
  add_collision_exception_with(node: PhysicsBody2D): void;
  remove_collision_exception_with(node: PhysicsBody2D): void;
  get_collision_exceptions(): PhysicsBody2D[];
  get_gravity(): Vector2;
  test_move(
    from: Transform2D,
    motion: Vector2,
    collision?: KinematicCollision2D | null,
    safe_margin?: number,
    recovery_as_collision?: boolean,
  ): boolean;
  move_and_collide(
    motion: Vector2,
    test_only?: boolean,
    safe_margin?: number,
    recovery_as_collision?: boolean,
  ): KinematicCollision2D | null;
}

export class StaticBody2D extends PhysicsBody2D {
  constant_linear_velocity: Vector2;
  physics_material_override?: PhysicsMaterial;
}

export class CharacterBody2D extends PhysicsBody2D {
  static readonly MOTION_MODE_GROUNDED: 0;
  static readonly MOTION_MODE_FLOATING: 1;
  velocity: Vector2;
  up_direction: Vector2;
  motion_mode: number;
  max_slides: number;
  safe_margin: number;
  floor_max_angle: number;
  floor_snap_length: number;
  floor_stop_on_slope: boolean;
  slide_on_ceiling: boolean;
  is_on_floor(): boolean;
  is_on_ceiling(): boolean;
  is_on_wall(): boolean;
  is_on_floor_only(): boolean;
  is_on_wall_only(): boolean;
  is_on_ceiling_only(): boolean;
  get_floor_normal(): Vector2;
  get_wall_normal(): Vector2;
  get_floor_angle(up?: Vector2): number;
  get_platform_velocity(): Vector2;
  get_last_motion(): Vector2;
  get_position_delta(): Vector2;
  get_real_velocity(): Vector2;
  get_slide_collision_count(): number;
  get_slide_collision(index: number): KinematicCollision2D | null;
  get_last_slide_collision(): KinematicCollision2D | null;
  apply_floor_snap(): void;
  move_and_slide(): boolean;
}

export class PhysicsMaterial {
  bounce: number;
  friction: number;
}

export class RigidBody2D extends PhysicsBody2D {
  mass: number;
  gravity_scale: number;
  linear_damp: number;
  angular_damp: number;
  linear_velocity: Vector2;
  angular_velocity: number;
  constant_force: Vector2;
  freeze: boolean;
  sleeping: boolean;
  lock_rotation: boolean;
  physics_material_override: PhysicsMaterial;
  contact_monitor: boolean;
  body_entered: Signal<[PhysicsBody2D]>;
  body_exited: Signal<[PhysicsBody2D]>;
  apply_central_impulse(value: Vector2): void;
  apply_central_force(value: Vector2): void;
  add_constant_central_force(value: Vector2): void;
  inertia: number;
  center_of_mass: Vector2;
  constant_torque: number;
  can_sleep: boolean;
  continuous_cd: boolean;
  sleeping_state_changed: Signal<[]>;
  get_inertia(): number;
  wake_up(): void;
  apply_impulse(value: Vector2, position?: Vector2): void;
  apply_torque_impulse(value: number): void;
  apply_force(value: Vector2, position?: Vector2): void;
  apply_torque(value: number): void;
  add_constant_force(value: Vector2, position?: Vector2): void;
  add_constant_torque(value: number): void;
  get_contact_count(): number;
}

export class Area2D extends CollisionObject2D {
  monitoring: boolean;
  monitorable: boolean;
  continuous: boolean;
  body_entered: Signal<[PhysicsBody2D]>;
  body_exited: Signal<[PhysicsBody2D]>;
  area_entered: Signal<[Area2D]>;
  area_exited: Signal<[Area2D]>;
  get_overlapping_bodies(): PhysicsBody2D[];
  get_overlapping_areas(): Area2D[];
  has_overlapping_bodies(): boolean;
  has_overlapping_areas(): boolean;
  overlaps_body(n: Node): boolean;
  overlaps_area(n: Node): boolean;
}

export class KinematicCollision2D {
  get_collider(): PhysicsBody2D;
  get_collider_shape(): CollisionShape2D;
  get_local_shape(): CollisionShape2D;
  get_collider_velocity(): Vector2;
  get_normal(): Vector2;
  get_position(): Vector2;
  get_angle(up_direction?: Vector2): number;
  get_remainder(): Vector2;
  get_travel(): Vector2;
  get_depth(): number;
}

export class PhysicsRayQueryParameters2D {
  from: Vector2;
  to: Vector2;
  collision_mask: number;
  exclude: CollisionObject2D[];
  collide_with_areas: boolean;
  collide_with_bodies: boolean;
  hit_from_inside: boolean;
  static create(
    from: Vector2,
    to: Vector2,
    collision_mask?: number,
    exclude?: CollisionObject2D[],
  ): PhysicsRayQueryParameters2D;
}

export class PhysicsPointQueryParameters2D {
  position: Vector2;
  collision_mask: number;
  exclude: CollisionObject2D[];
  collide_with_areas: boolean;
  collide_with_bodies: boolean;
}

export class RayCast2D extends Node2D {
  constructor();
  enabled: boolean;
  exclude_parent: boolean;
  target_position: Vector2;
  collision_mask: number;
  collide_with_bodies: boolean;
  collide_with_areas: boolean;
  hit_from_inside: boolean;
  add_exception(node: Node): void;
  remove_exception(node: Node): void;
  clear_exceptions(): void;
  is_colliding(): boolean;
  get_collider(index?: number): CollisionObject2D | null;
  get_collision_normal(index?: number): Vector2;
  get_collision_point(index?: number): Vector2;
  get_collider_shape(index?: number): number;
  force_raycast_update(): void;
}

export class ShapeCast2D extends RayCast2D {
  constructor(shape?: Shape2D | null);
  shape: Shape2D | null;
  max_results: number;
  get_collision_count(): number;
  get_closest_collision_safe_fraction(): number;
  force_shapecast_update(): void;
}

export interface PlatformOptions {
  speed: number;
  acceleration: number;
  braking: number;
  gravity: number;
  jump_speed: number;
  fall_speed: number;
  coyote_time: number;
  buffer_time: number;
  release_factor: number;
}

export interface PlatformMotor2D extends PlatformOptions {

}

export class PlatformMotor2D {
  constructor(body: CharacterBody2D, options?: Partial<PlatformOptions>);
  body: CharacterBody2D;
  jumped: Signal;
  landed: Signal<[speed: number]>;
  reset(): void;
  press_jump(): void;
  release_jump(): void;
  cancel_jump(): void;
  handle_input(event: InputEvent): boolean;
  step(axis: number, dt: number): void;
}

export class ToneSequence {
  constructor(notes: Array<[seconds: number, hz: number]>);
  notes: { at: number; hz: number }[];
  get_length(): number;
}

export class AudioStreamPlayer extends Node {
  constructor(mixer?: AudioMixer | null);
  stream: ToneSequence | AudioSample | AudioMusic | null;
  pitch_scale: number;
  stream_paused: boolean;
  finished: Signal;
  playing: boolean;
  play(from_position?: number): void;
  seek(seconds: number): void;
  get_playback_position(): number;
  stop(): void;
}

export interface AudioStreamPlayer extends AudioPlayerProperties {

}

export class AStarGrid2D {
  static readonly HEURISTIC_EUCLIDEAN: 0;
  static readonly HEURISTIC_MANHATTAN: 1;
  static readonly HEURISTIC_OCTILE: 2;
  static readonly HEURISTIC_CHEBYSHEV: 3;
  static readonly DIAGONAL_MODE_ALWAYS: 0;
  static readonly DIAGONAL_MODE_NEVER: 1;
  static readonly DIAGONAL_MODE_AT_LEAST_ONE_WALKABLE: 2;
  static readonly DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES: 3;
  static readonly CELL_SHAPE_SQUARE: 0;
  static readonly CELL_SHAPE_ISOMETRIC_RIGHT: 1;
  static readonly CELL_SHAPE_ISOMETRIC_DOWN: 2;
  region: Rect2i;
  offset: Vector2;
  cell_size: Vector2;
  cell_shape: number;
  diagonal_mode: number;
  default_compute_heuristic: number;
  default_estimate_heuristic: number;
  _compute_cost(a: Vector2i, b: Vector2i): number;
  _estimate_cost(a: Vector2i, b: Vector2i): number;
  is_dirty(): boolean;
  update(): void;
  clear(): void;
  is_in_bounds(x: number, y: number): boolean;
  is_in_boundsv(p: Vector2i): boolean;
  is_point_solid(p: Vector2i): boolean;
  set_point_solid(p: Vector2i, solid?: boolean): void;
  set_point_weight_scale(p: Vector2i, scale: number): void;
  get_point_weight_scale(p: Vector2i): number;
  get_point_data_in_region(
    rect: Rect2i,
  ): { id: Vector2i; position: Vector2; solid: boolean; weight_scale: number }[];
  fill_solid_region(rect: Rect2i, solid?: boolean): void;
  fill_weight_scale_region(rect: Rect2i, scale: number): void;
  get_point_position(id: Vector2i): Vector2;
  get_id_path(from: Vector2i, to: Vector2i, allow_partial_path?: boolean): Vector2i[];
  get_point_path(from: Vector2i, to: Vector2i, allow_partial_path?: boolean): Vector2[];
}

export class AStar2D {
  _compute_cost(a: number, b: number): number;
  _estimate_cost(a: number, b: number): number;
  add_point(id: number, position: Vector2, weight_scale?: number): void;
  get_available_point_id(): number;
  has_point(id: number): boolean;
  get_point_count(): number;
  get_point_ids(): number[];
  remove_point(id: number): void;
  clear(): void;
  get_point_position(id: number): Vector2;
  set_point_position(id: number, p: Vector2): void;
  get_point_weight_scale(id: number): number;
  set_point_weight_scale(id: number, w: number): void;
  set_point_disabled(id: number, disabled?: boolean): void;
  is_point_disabled(id: number): boolean;
  get_point_connections(id: number): number[];
  connect_points(a: number, b: number, bidirectional?: boolean): void;
  disconnect_points(a: number, b: number, bidirectional?: boolean): void;
  are_points_connected(a: number, b: number, bidirectional?: boolean): boolean;
  get_closest_point(p: Vector2, include_disabled?: boolean): number;
  get_id_path(from: number, to: number, allow_partial_path?: boolean): number[];
  get_point_path(from: number, to: number, allow_partial_path?: boolean): Vector2[];
}

export class GridBoard2D {
  constructor(columns: number, rows: number, cell_size?: Vector2, origin?: Vector2, gap?: Vector2);
  columns: number;
  rows: number;
  cell_size: Vector2;
  origin: Vector2;
  gap: Vector2;
  readonly pitch: Vector2;
  readonly bounds: Rect2;
  contains(p: Vector2i): boolean;
  index(p: Vector2i): number;
  cell(i: number): Vector2i | null;
  rect(p: Vector2i): Rect2;
  center(p: Vector2i): Vector2;
  pick(point: Vector2): Vector2i | null;
  nearest(point: Vector2): Vector2i;
  neighbors(p: Vector2i, diagonal?: boolean): Vector2i[];
  flood_fill(start: Vector2i, accept: (p: Vector2i) => boolean, diagonal?: boolean): Vector2i[];
  line(a: Vector2i, b: Vector2i): Vector2i[];
}

export interface CardPlacement {
  index: number;
  transform: Transform2D;
  selected?: boolean;
}

export class CardFan2D {
  constructor(options?: {
    center?: Vector2;
    card_size?: Vector2;
    width?: number;
    arc?: number;
    rise?: number;
    lift?: number;
  });
  center: Vector2;
  card_size: Vector2;
  width: number;
  arc: number;
  rise: number;
  lift: number;
  layout(count: number, selected?: number): CardPlacement[];
  hit_test(point: Vector2, layout: CardPlacement[]): number;
  draw(
    ctx: CanvasRenderingContext2D,
    layout: CardPlacement[],
    paint: (index: number, selected: boolean | undefined, size: Vector2) => void,
  ): void;
}

export type TilePainter = (
  layer: TileMapLayer,
  rect: Rect2,
  id: Vector2i,
  atlas: Vector2i,
  alternative: number,
) => void;

export class TileMapLayer extends Node2D {
  constructor(cell_size?: Vector2);
  cell_size: Vector2;
  sources: Map<number, CanvasImageSource | TilePainter>;
  local_to_map(p: Vector2): Vector2i;
  map_to_local(id: Vector2i): Vector2;
  set_cell(id: Vector2i, source?: number, atlas?: Vector2i, alternative?: number): void;
  erase_cell(id: Vector2i): void;
  clear(): void;
  get_cell_source_id(id: Vector2i): number;
  get_cell_atlas_coords(id: Vector2i): Vector2i;
  get_cell_alternative_tile(id: Vector2i): number;
  get_used_cells(): Vector2i[];
  get_used_cells_by_id(source?: number, atlas?: Vector2i, alternative?: number): Vector2i[];
  get_used_rect(): Rect2i;
  get_surrounding_cells(id: Vector2i): Vector2i[];
  changed: Signal<[Vector2i[]]>;
  version: number;
  set_tile_data(source: number, atlas: Vector2i, data: TileDataOptions, alternative?: number): void;
  get_cell_tile_data(id: Vector2i): TileData | null;
  define_terrain(
    set: number,
    terrain: number,
    variants: {
      mask: number;
      source: number;
      atlas: Vector2i;
      alternative?: number;
    }[],
  ): void;
  set_cells_terrain_connect(cells: Vector2i[], set: number, terrain: number): void;
  get_pattern(cells: Vector2i[]): TileMapPattern;
  set_pattern(origin: Vector2i, pattern: TileMapPattern): void;
  create_collision_body(): Node2D;
  sync_navigation(map: NavigationMap2D): () => void;
}

export class Curve {
  static readonly TANGENT_FREE: 0;
  static readonly TANGENT_LINEAR: 1;
  min_domain: number;
  max_domain: number;
  min_value: number;
  max_value: number;
  bake_resolution: number;
  readonly point_count: number;
  add_point(
    position: Vector2,
    left_tangent?: number,
    right_tangent?: number,
    left_mode?: number,
    right_mode?: number,
  ): number;
  remove_point(i: number): void;
  clear_points(): void;
  get_point_position(i: number): Vector2;
  set_point_value(i: number, value: number): void;
  clean_dupes(): void;
  get_domain_range(): number;
  get_value_range(): number;
  get_point_left_mode(i: number): number;
  get_point_right_mode(i: number): number;
  get_point_left_tangent(i: number): number;
  get_point_right_tangent(i: number): number;
  set_point_left_mode(i: number, mode: number): void;
  set_point_right_mode(i: number, mode: number): void;
  set_point_offset(i: number, x: number): number;
  set_point_left_tangent(i: number, slope: number): void;
  set_point_right_tangent(i: number, slope: number): void;
  sample(x: number): number;
  bake(): void;
  sample_baked(offset: number): number;
}

export class Curve2D {
  bake_interval: number;
  readonly point_count: number;
  add_point(position: Vector2, incoming?: Vector2, outgoing?: Vector2, index?: number): void;
  remove_point(i: number): void;
  clear_points(): void;
  get_point_position(i: number): Vector2;
  get_point_in(i: number): Vector2;
  get_point_out(i: number): Vector2;
  set_point_position(i: number, p: Vector2): void;
  set_point_in(i: number, p: Vector2): void;
  set_point_out(i: number, p: Vector2): void;
  sample(i: number, t: number): Vector2;
  samplef(f: number): Vector2;
  tessellate_even_length(max_stages?: number, tolerance_length?: number): Vector2[];
  tessellate(max_stages?: number, tolerance_degrees?: number): Vector2[];
  get_baked_length(): number;
  get_baked_points(): Vector2[];
  sample_baked(offset?: number, cubic?: boolean): Vector2;
  sample_baked_with_rotation(offset?: number, cubic?: boolean): Transform2D;
  get_closest_point(p: Vector2): Vector2;
  get_closest_offset(p: Vector2): number;
}

export class Path2D extends Node2D {
  constructor(curve?: Curve2D);
  curve: Curve2D;
}

export class PathFollow2D extends Node2D {
  constructor();
  loop: boolean;
  rotates: boolean;
  cubic_interp: boolean;
  h_offset: number;
  v_offset: number;
  progress: number;
  progress_ratio: number;
}

export class Polygon2D extends Node2D {
  constructor(points?: Vector2[]);
  polygon: Vector2[];
  color: PaintColor;
  offset: Vector2;
}

export interface ScalarCurve {
  sample(t: number): number;
}

export class Line2D extends Node2D {
  static readonly LINE_CAP_NONE: 0;
  static readonly LINE_CAP_BOX: 1;
  static readonly LINE_CAP_ROUND: 2;
  static readonly LINE_JOINT_SHARP: 0;
  static readonly LINE_JOINT_BEVEL: 1;
  static readonly LINE_JOINT_ROUND: 2;
  constructor(points?: Vector2[]);
  points: Vector2[];
  width: number;
  default_color: PaintColor;
  closed: boolean;
  gradient: Gradient | null;
  width_curve: ScalarCurve | null;
  begin_cap_mode: number;
  end_cap_mode: number;
  joint_mode: number;
  add_point(p: Vector2, index?: number): void;
  remove_point(i: number): void;
  clear_points(): void;
  get_point_count(): number;
  set_point_position(i: number, p: Vector2): void;
  get_point_position(i: number): Vector2;
}

export class Trail2D extends Line2D {
  constructor(target?: Node2D | null);
  target: Node2D | null;
  length: number;
  spacing: number;
}

export class CPUParticles2D extends Node2D {
  static readonly EMISSION_SHAPE_POINT: 0;
  static readonly EMISSION_SHAPE_SPHERE: 1;
  static readonly EMISSION_SHAPE_SPHERE_SURFACE: 2;
  static readonly EMISSION_SHAPE_RECTANGLE: 3;
  constructor();
  amount: number;
  lifetime: number;
  one_shot: boolean;
  explosiveness: number;
  speed_scale: number;
  emission_shape: number;
  emission_sphere_radius: number;
  emission_rect_extents: Vector2;
  local_coords: boolean;
  direction: Vector2;
  spread: number;
  gravity: Vector2;
  initial_velocity_min: number;
  initial_velocity_max: number;
  angular_velocity_min: number;
  angular_velocity_max: number;
  angle_min: number;
  angle_max: number;
  damping_min: number;
  damping_max: number;
  scale_amount_min: number;
  scale_amount_max: number;
  scale_amount_curve: ScalarCurve | null;
  color: PaintColor;
  color_ramp: Gradient | null;
  texture: CanvasImageSource | null;
  particle_radius: number;
  finished: Signal;
  seed: number;
  use_fixed_seed: boolean;
  emitting: boolean;
  restart(keep_seed?: boolean): void;
}

export class Feedback2D {
  constructor(node: Node);
  node: Node;
  tone(hz: number): void;
  pop(target: Node2D, factor?: number): Tween | undefined;
  shake(target: Node2D, pixels?: number): Tween | undefined;
  burst(at: Vector2, color?: PaintColor, amount?: number): CPUParticles2D | null;
}

export class Animation {
  static readonly TYPE_POSITION_3D: 1;
  static readonly TYPE_ROTATION_3D: 2;
  static readonly TYPE_SCALE_3D: 3;
  static readonly TYPE_BEZIER: 6;
  static readonly INTERPOLATION_CUBIC_ANGLE: 4;
  static readonly FIND_MODE_NEAREST: 0;
  static readonly FIND_MODE_APPROX: 1;
  static readonly FIND_MODE_EXACT: 2;
  step: number;
  clear(): void;
  add_marker(name: string, time: number): void;
  has_marker(name: string): boolean;
  get_marker_names(): string[];
  get_marker_time(name: string): number;
  get_marker_at_time(time: number): string;
  get_next_marker(time: number): string;
  get_prev_marker(time: number): string;
  get_marker_color(name: string): Color;
  set_marker_color(name: string, color: Color): void;
  remove_marker(name: string): void;
  find_track(path: string, type: number): number;
  track_get_type(i: number): number;
  track_swap(i: number, j: number): void;
  track_move_up(i: number): void;
  track_move_down(i: number): void;
  track_move_to(i: number, to: number): void;
  copy_track(i: number, other: Animation): void;
  track_is_enabled(i: number): boolean;
  track_set_imported(i: number, imported: boolean): void;
  track_is_imported(i: number): boolean;
  track_is_compressed(i: number): boolean;
  track_get_interpolation_type(i: number): number;
  track_set_interpolation_loop_wrap(i: number, wrap: boolean): void;
  track_get_interpolation_loop_wrap(i: number): boolean;
  value_track_get_update_mode(i: number): number;
  track_set_key_value(i: number, k: number, value: unknown): void;
  track_set_key_time(i: number, k: number, time: number): void;
  track_set_key_transition(i: number, k: number, value: number): void;
  track_get_key_transition(i: number, k: number): number;
  track_find_key(i: number, time: number, mode?: number, limit?: boolean, backward?: boolean): number;
  track_remove_key_at_time(i: number, time: number): void;
  method_track_get_name(i: number, k: number): string;
  method_track_get_params(i: number, k: number): unknown[];
  position_track_insert_key(i: number, time: number, value: Vector3): number;
  rotation_track_insert_key(i: number, time: number, value: Quaternion): number;
  scale_track_insert_key(i: number, time: number, value: Vector3): number;
  position_track_interpolate(i: number, time: number, backward?: boolean): Vector3 | null;
  rotation_track_interpolate(i: number, time: number, backward?: boolean): Quaternion | null;
  scale_track_interpolate(i: number, time: number, backward?: boolean): Vector3 | null;
  bezier_track_insert_key(i: number, time: number, value: number, inHandle?: Vector2, outHandle?: Vector2): number;
  bezier_track_get_key_in_handle(i: number, k: number): Vector2;
  bezier_track_get_key_out_handle(i: number, k: number): Vector2;
  bezier_track_get_key_value(i: number, k: number): number;
  bezier_track_set_key_in_handle(i: number, k: number, handle: Vector2): void;
  bezier_track_set_key_out_handle(i: number, k: number, handle: Vector2): void;
  bezier_track_set_key_value(i: number, k: number, value: number): void;
  bezier_track_interpolate(i: number, time: number): number;
  static readonly TYPE_VALUE: 0;
  static readonly TYPE_METHOD: 5;
  static readonly LOOP_NONE: 0;
  static readonly LOOP_LINEAR: 1;
  static readonly LOOP_PINGPONG: 2;
  static readonly INTERPOLATION_NEAREST: 0;
  static readonly INTERPOLATION_LINEAR: 1;
  static readonly INTERPOLATION_CUBIC: 2;
  static readonly INTERPOLATION_LINEAR_ANGLE: 3;
  static readonly UPDATE_CONTINUOUS: 0;
  static readonly UPDATE_DISCRETE: 1;
  length: number;
  loop_mode: number;
  add_track(type: number, at?: number): number;
  remove_track(index: number): void;
  get_track_count(): number;
  track_set_path(i: number, path: string): void;
  track_get_path(i: number): string;
  track_set_enabled(i: number, enabled: boolean): void;
  track_set_interpolation_type(i: number, type: number): void;
  value_track_set_update_mode(i: number, mode: number): void;
  track_get_key_count(i: number): number;
  track_get_key_time(i: number, k: number): number;
  track_get_key_value(i: number, k: number): unknown;
  track_insert_key(i: number, time: number, value: unknown, transition?: number): number;
  track_remove_key(i: number, k: number): void;
  value_track_interpolate(i: number, time: number, backward?: boolean): unknown;
}

export class AnimationLibrary {
  get_animation_list_size(): number;
  rename_animation(from: string, to: string): void;
  has_animation(name: string): boolean;
  add_animation(name: string, clip: Animation): void;
  remove_animation(name: string): void;
  get_animation(name: string): Animation | null;
  get_animation_list(): string[];
}

export class AnimationPlayer extends Node {
  animation_get_next(name: string): string;
  animation_set_next(name: string, next: string): void;
  get_queue(): string[];
  get_root(): string;
  set_root(path: string): void;
  get_section_start_time(): number;
  get_section_end_time(): number;
  has_section(): boolean;
  reset_section(): void;
  set_section(start?: number, end?: number): void;
  set_section_with_markers(start?: string, end?: string): void;
  play_section(
    name?: string,
    start?: number,
    end?: number,
    blend?: number,
    speed?: number,
    fromEnd?: boolean,
  ): void;
  play_section_backwards(name?: string, start?: number, end?: number, blend?: number): void;
  play_section_with_markers(
    name?: string,
    start?: string,
    end?: string,
    blend?: number,
    speed?: number,
    fromEnd?: boolean,
  ): void;
  play_section_with_markers_backwards(name?: string, start?: string, end?: string, blend?: number): void;
  constructor();
  root_node: string;
  speed_scale: number;
  autoplay: string;
  animation_started: Signal<[string]>;
  animation_finished: Signal<[string]>;
  animation_changed: Signal<[string, string]>;
  readonly current_animation: string;
  readonly assigned_animation: string;
  readonly current_animation_position: number;
  readonly current_animation_length: number;
  add_animation_library(name: string, library: AnimationLibrary): void;
  get_animation_library(name: string): AnimationLibrary | null;
  get_animation_list(): string[];
  get_animation(name: string): Animation | null;
  has_animation(name: string): boolean;
  get_playing_speed(): number;
  is_playing(): boolean;
  play(name?: string, custom_blend?: number, custom_speed?: number, from_end?: boolean): void;
  play_backwards(name?: string, blend?: number): void;
  pause(): void;
  stop(keep_state?: boolean): void;
  queue(name: string): void;
  clear_queue(): void;
  seek(time: number, update?: boolean): void;
  advance(dt: number): void;
  default_blend_time: number;
  transition_curve: AnimationCurve;
  set_blend_time(from: string, to: string, seconds: number): void;
  get_blend_time(from: string, to: string): number;
  is_blending(): boolean;
}

export const CLOCKWISE: 0;

export const COUNTERCLOCKWISE: 1;

export type PixelFormat = 4 | 5;

export class Image {
  static readonly FORMAT_RGB8: 4;
  static readonly FORMAT_RGBA8: 5;
  static create_empty(width: number, height: number, use_mipmaps?: false, format?: PixelFormat): Image;
  static create(width: number, height: number, use_mipmaps?: false, format?: PixelFormat): Image;
  static create_from_data(
    width: number,
    height: number,
    use_mipmaps: false,
    format: PixelFormat,
    bytes: Uint8Array | number[],
  ): Image;
  set_data(
    width: number,
    height: number,
    use_mipmaps: false,
    format: PixelFormat,
    bytes: Uint8Array | number[],
  ): void;
  get_width(): number;
  get_height(): number;
  get_size(): Vector2i;
  get_format(): PixelFormat;
  get_data(): Uint8Array;
  get_data_size(): number;
  is_empty(): boolean;
  is_invisible(): boolean;
  has_mipmaps(): false;
  is_compressed(): false;
  duplicate(): Image;
  get_pixel(x: number, y: number): Color;
  get_pixelv(p: Vector2i): Color;
  set_pixel(x: number, y: number, c: PaintColor): void;
  set_pixelv(p: Vector2i, c: PaintColor): void;
  fill(c: PaintColor): void;
  fill_rect(rect: Rect2i, c: PaintColor): void;
  get_used_rect(): Rect2i;
  get_region(rect: Rect2i): Image;
  blit_rect(source: Image, rect: Rect2i, dest: Vector2i): void;
  flip_x(): void;
  flip_y(): void;
  rotate_90(direction: 0 | 1): void;
  rotate_180(): void;
  paint(draw: (ctx: CanvasRenderingContext2D) => void): void;
}

export class ImageTexture {
  static create_from_image(image: Image): ImageTexture;
  set_image(image: Image): void;
  update(image: Image): void;
  get_image(): Image;
  get_width(): number;
  get_height(): number;
  readonly width: number;
  readonly height: number;
  get_size(): Vector2;
  get_format(): PixelFormat;
  has_alpha(): boolean;
  is_pixel_opaque(x: number, y: number): boolean;
  get_canvas(): CanvasImageSource;
}

export type TextureSource = CanvasImageSource | AtlasTexture | ImageTexture;

export class AtlasTexture {
  constructor(atlas?: CanvasImageSource | ImageTexture | null, region?: Rect2);
  atlas: CanvasImageSource | ImageTexture | null;
  region: Rect2;
  readonly width: number;
  readonly height: number;
  get_size(): Vector2;
}

export class Sprite2D extends Node2D {
  is_pixel_opaque(pos: Vector2): boolean;
  constructor(texture?: TextureSource | null);
  texture: TextureSource | null;
  centered: boolean;
  offset: Vector2;
  flip_h: boolean;
  flip_v: boolean;
  region_enabled: boolean;
  region_rect: Rect2;
  hframes: number;
  vframes: number;
  frame_changed: Signal;
  frame: number;
  frame_coords: Vector2i;
  get_rect(): Rect2;
}

export class SpriteFrames {
  clear_all(): void;
  duplicate_animation(from: string, to: string): void;
  rename_animation(from: string, to: string): void;
  add_animation(name: string): void;
  has_animation(name: string): boolean;
  remove_animation(name: string): void;
  get_animation_names(): string[];
  set_animation_loop(name: string, loop: boolean): void;
  get_animation_loop(name: string): boolean;
  set_animation_speed(name: string, fps: number): void;
  get_animation_speed(name: string): number;
  add_frame(name: string, texture: TextureSource, duration?: number, at?: number): void;
  remove_frame(name: string, i: number): void;
  set_frame(name: string, i: number, texture: TextureSource, duration?: number): void;
  clear(name: string): void;
  get_frame_count(name: string): number;
  get_frame_texture(name: string, i: number): TextureSource | null;
  get_frame_duration(name: string, i: number): number;
}

export class AnimatedSprite2D extends Sprite2D {
  constructor();
  sprite_frames: SpriteFrames | null;
  autoplay: string;
  speed_scale: number;
  frame_progress: number;
  animation_finished: Signal;
  animation_changed: Signal;
  animation_looped: Signal;
  animation: string;
  set_frame_and_progress(i: number, progress: number): void;
  play(name?: string, speed?: number, from_end?: boolean): void;
  play_backwards(name?: string): void;
  pause(): void;
  stop(): void;
  is_playing(): boolean;
  get_playing_speed(): number;
}

export class Theme {
  set_color(name: string, type: string, value: PaintColor): void;
  set_constant(name: string, type: string, value: number): void;
  set_font_size(name: string, type: string, value: number): void;
  set_stylebox(name: string, type: string, value: StyleBoxFlat): void;
  set_icon(name: string, type: string, value: ControlIcon): void;
  set_type_variation(type: string, base: string): void;
}

export class StyleBoxFlat {
  bg_color: PaintColor;
  border_color: PaintColor;
  set_corner_radius_all(px: number): void;
  set_border_width_all(px: number): void;
  draw(ctx: CanvasRenderingContext2D, rect: Rect2): void;
}

export class Control extends Node2D {
  static readonly MOUSE_FILTER_STOP: 0;
  static readonly MOUSE_FILTER_PASS: 1;
  static readonly MOUSE_FILTER_IGNORE: 2;
  static readonly FOCUS_NONE: 0;
  static readonly FOCUS_CLICK: 1;
  static readonly FOCUS_ALL: 2;
  static readonly SIZE_SHRINK_BEGIN: 0;
  static readonly SIZE_FILL: 1;
  static readonly SIZE_EXPAND: 2;
  static readonly SIZE_EXPAND_FILL: 3;
  static readonly SIZE_SHRINK_CENTER: 4;
  static readonly SIZE_SHRINK_END: 8;
  static readonly PRESET_MODE_MINSIZE: 0;
  static readonly PRESET_MODE_KEEP_WIDTH: 1;
  static readonly PRESET_MODE_KEEP_HEIGHT: 2;
  static readonly PRESET_MODE_KEEP_SIZE: 3;
  static readonly PRESET_TOP_LEFT: 0;
  static readonly PRESET_TOP_RIGHT: 1;
  static readonly PRESET_BOTTOM_LEFT: 2;
  static readonly PRESET_BOTTOM_RIGHT: 3;
  static readonly PRESET_CENTER_LEFT: 4;
  static readonly PRESET_CENTER_TOP: 5;
  static readonly PRESET_CENTER_RIGHT: 6;
  static readonly PRESET_CENTER_BOTTOM: 7;
  static readonly PRESET_CENTER: 8;
  static readonly PRESET_LEFT_WIDE: 9;
  static readonly PRESET_TOP_WIDE: 10;
  static readonly PRESET_RIGHT_WIDE: 11;
  static readonly PRESET_BOTTOM_WIDE: 12;
  static readonly PRESET_VCENTER_WIDE: 13;
  static readonly PRESET_HCENTER_WIDE: 14;
  static readonly PRESET_FULL_RECT: 15;
  size: Vector2;
  custom_minimum_size: Vector2;
  pivot_offset: Vector2;
  clip_contents: boolean;
  mouse_filter: number;
  focus_mode: number;
  focus_entered: Signal;
  focus_exited: Signal;
  gui_input: Signal<[InputEvent]>;
  resized: Signal;
  size_flags_horizontal: number;
  size_flags_vertical: number;
  size_flags_stretch_ratio: number;
  theme: Theme | null;
  _gui_input?(e: InputEvent): void;
  _has_point(local: Vector2): boolean;
  get_rect(): Rect2;
  get_global_rect(): Rect2;
  get_minimum_size(): Vector2;
  get_combined_minimum_size(): Vector2;
  reset_size(): void;
  set_anchors_and_offsets_preset(preset: number, resize_mode?: number, margin?: number): void;
  accept_event(): void;
  has_focus(): boolean;
  grab_focus(): void;
  release_focus(): void;
  add_theme_color_override(name: string, c: PaintColor): void;
  add_theme_constant_override(name: string, value: number): void;
  add_theme_font_size_override(name: string, size: number): void;
  add_theme_stylebox_override(name: string, box: StyleBoxFlat): void;
  get_theme_color(name: string): PaintColor | undefined;
  get_theme_constant(name: string): number | undefined;
  get_theme_font_size(name: string): number | undefined;
  get_theme_stylebox(name: string): StyleBoxFlat | undefined;
  theme_type_variation: string;
  anchor_left: number;
  anchor_top: number;
  anchor_right: number;
  anchor_bottom: number;
  offset_left: number;
  offset_top: number;
  offset_right: number;
  offset_bottom: number;
  set_anchor(side: number, value: number, keep_offset?: boolean): void;
  set_offset(side: number, value: number): void;
  set_anchors_preset(preset: number, keep_offsets?: boolean): void;
  add_theme_icon_override(name: string, icon: ControlIcon): void;
  get_theme_icon(name: string): ControlIcon | undefined;
  remove_theme_override(name: string): void;
}

export class Panel extends Control {

}

export class ColorRect extends Control {
  constructor();
  color: PaintColor;
}

export class Label extends Control {
  constructor(text?: string);
  text: string;
  horizontal_alignment: number;
  vertical_alignment: number;
  autowrap_mode: number;
  max_lines_visible: number;
  get_line_count(): number;
  get_line_height(line?: number): number;
  get_visible_line_count(): number;
  get_total_character_count(): number;
  get_minimum_size_for_width(width: number): Vector2;
}

export class BaseButton extends Control {
  static readonly DRAW_NORMAL: 0;
  static readonly DRAW_PRESSED: 1;
  static readonly DRAW_DISABLED: 3;
  static readonly ACTION_MODE_BUTTON_PRESS: 0;
  static readonly ACTION_MODE_BUTTON_RELEASE: 1;
  constructor();
  action_mode: number;
  toggle_mode: boolean;
  keep_pressed_outside: boolean;
  pressed: Signal;
  button_down: Signal;
  button_up: Signal;
  toggled: Signal<[boolean]>;
  disabled: boolean;
  button_pressed: boolean;
  _pressed?(): void;
  set_pressed_no_signal(pressed: boolean): void;
  get_draw_mode(): number;
}

export class Button extends BaseButton {
  constructor(text?: string);
  text: string;
  flat: boolean;
  icon: ControlIcon | null;
  icon_size: Vector2;
  icon_gap: number;
}

export class CheckButton extends Button {

}

export class Range extends Control {
  constructor();
  value_changed: Signal<[number]>;
  changed: Signal;
  page: number;
  rounded: boolean;
  allow_greater: boolean;
  allow_lesser: boolean;
  min_value: number;
  max_value: number;
  step: number;
  value: number;
  ratio: number;
  set_value_no_signal(v: number): void;
}

export class ProgressBar extends Range {
  show_percentage: boolean;
}

export class Slider extends Range {
  constructor(vertical?: boolean);
  vertical: boolean;
  editable: boolean;
  drag_started: Signal;
  drag_ended: Signal<[boolean]>;
}

export class HSlider extends Slider {
  constructor();
}

export class VSlider extends Slider {
  constructor();
}

export class Container extends Control {
  constructor();
  fit_child_in_rect(child: Control, rect: Rect2): void;
}

export class BoxContainer extends Container {
  static readonly ALIGNMENT_BEGIN: 0;
  static readonly ALIGNMENT_CENTER: 1;
  static readonly ALIGNMENT_END: 2;
  constructor(vertical?: boolean);
  vertical: boolean;
  alignment: number;
}

export class HBoxContainer extends BoxContainer {
  constructor();
}

export class VBoxContainer extends BoxContainer {
  constructor();
}

export class GridContainer extends Container {
  columns: number;
}

export class CenterContainer extends Container {

}

export class MarginContainer extends Container {

}

export class TextureRect extends Control {
  static readonly STRETCH_SCALE: 0;
  static readonly STRETCH_KEEP_CENTERED: 3;
  static readonly STRETCH_KEEP_ASPECT_CENTERED: 5;
  constructor(texture?: TextureSource | null);
  texture: TextureSource | null;
  stretch_mode: number;
}

export class NinePatchRect extends TextureRect {
  draw_center: boolean;
  patch_margin_left: number;
  patch_margin_top: number;
  patch_margin_right: number;
  patch_margin_bottom: number;
}

export class Cooldown {
  constructor(seconds?: number);
  duration: number;
  time_left: number;
  readonly ready: boolean;
  readonly progress: number;
  changed: Signal;
  finished: Signal;
  use(): boolean;
  advance(dt: number): void;
  reset(): void;
  dispose(): void;
}

export class AbilityButton extends Button {
  constructor(text?: string, cooldown?: Cooldown | null);
  cooldown: Cooldown | null;
  activated: Signal;
  readonly cooldown_ratio: number;
  bind(cooldown: Cooldown): this;
  unbind(): void;
}

export interface AnimationBlendWeight {
  animation: string;
  weight: number;
  speed: number;
}

export interface AnimationBlendNode {
  get_weights(position?: number | Vector2): AnimationBlendWeight[];
}

export class AnimationNodeAnimation {
  constructor(animation?: string);
  animation: string;
  speed: number;
  get_weights(): AnimationBlendWeight[];
}

export class AnimationNodeBlendSpace1D {
  blend_position: number;
  add_blend_point(node: string | AnimationNodeAnimation | AnimationNodeBlendSpace1D, position: number): number;
  get_blend_point_count(): number;
  get_weights(position?: number): AnimationBlendWeight[];
}

export class AnimationNodeBlendSpace2D {
  blend_position: Vector2;
  add_blend_point(node: string | AnimationNodeAnimation | AnimationNodeBlendSpace1D | AnimationNodeBlendSpace2D, position: Vector2): number;
  add_triangle(a: number, b: number, c: number): void;
  get_blend_point_count(): number;
  get_weights(position?: Vector2): AnimationBlendWeight[];
}

export class AnimationNodeStateMachineTransition {
  static readonly SWITCH_MODE_IMMEDIATE: 0;
  static readonly SWITCH_MODE_SYNC: 1;
  static readonly SWITCH_MODE_AT_END: 2;
  static readonly ADVANCE_MODE_DISABLED: 0;
  static readonly ADVANCE_MODE_ENABLED: 1;
  static readonly ADVANCE_MODE_AUTO: 2;
  constructor(seconds?: number);
  xfade_time: number;
  xfade_curve: AnimationCurve;
  switch_mode: number;
  advance_mode: number;
  advance_condition: string;
  reset: boolean;
  priority: number;
}

export class AnimationNodeStateMachine {
  start_node: string;
  add_node(name: string, node: string | AnimationNodeAnimation | AnimationNodeBlendSpace1D | AnimationNodeBlendSpace2D): void;
  has_node(name: string): boolean;
  get_node(name: string): AnimationBlendNode | null;
  add_transition(from: string, to: string, transition?: AnimationNodeStateMachineTransition): void;
}

export class AnimationNodeStateMachinePlayback {
  constructor(tree: AnimationTree);
  start(name: string, reset?: boolean): void;
  travel(name: string, reset_on_teleport?: boolean): void;
  next(): void;
  stop(): void;
  is_playing(): boolean;
  get_current_node(): string;
  get_current_play_position(): number;
  get_current_length(): number;
  get_fading_from_node(): string;
  get_travel_path(): string[];
}

export class AnimationTree extends Node {
  static readonly ANIMATION_PROCESS_PHYSICS: 0;
  static readonly ANIMATION_PROCESS_IDLE: 1;
  static readonly ANIMATION_PROCESS_MANUAL: 2;
  constructor(player?: AnimationPlayer | null);
  animation_player: AnimationPlayer | null;
  anim_player: string;
  tree_root: AnimationNodeStateMachine | null;
  active: boolean;
  process_callback: number;
  playback: AnimationNodeStateMachinePlayback;
  state_changed: Signal<[string, string]>;
  animation_finished: Signal<[string]>;
  set(path: string, value: unknown): void;
  get(path: 'parameters/playback'): AnimationNodeStateMachinePlayback;
  get(path: string): unknown;
  advance(dt: number): void;
  stop(): void;
}

export interface AudioByteLoader {
  load_bytes(path: string): Promise<ArrayBuffer>;
}

export class AudioSample {
  constructor(buffer?: AudioBuffer | null);
  static load(loader: AudioByteLoader, path: string, mixer: AudioMixer): Promise<AudioSample>;
  static from_pcm(mixer: AudioMixer, channels: Float32Array[], sample_rate?: number): AudioSample;
  readonly buffer: AudioBuffer | null;
  readonly disposed: boolean;
  get_length(): number;
  dispose(): void;
}

export class AudioMusic {
  constructor(loader: AudioByteLoader, chunks: {path: string; duration: number}[], options?: {loop?: boolean});
  loop: boolean;
  readonly disposed: boolean;
  get_length(): number;
  locate(seconds: number): {index: number; offset: number};
  load_chunk(index: number, mixer: AudioMixer): Promise<AudioBuffer | null>;
  release_cache(): void;
  dispose(): void;
}

export interface AudioPlayerProperties {
  mixer: AudioMixer | null;
  bus: string;
  volume_db: number;
  priority: number;
  max_polyphony: number;
  loop: boolean;
  audio_channel: 'effects' | 'music';
  failed: Signal<[unknown]>;
  dispose(): void;
}

export class AudioStreamPlayer2D extends Node2D implements AudioPlayerProperties {
  constructor(mixer?: AudioMixer | null);
  mixer: AudioMixer | null;
  stream: ToneSequence | AudioSample | AudioMusic | null;
  bus: string;
  volume_db: number;
  priority: number;
  max_polyphony: number;
  loop: boolean;
  audio_channel: 'effects' | 'music';
  pitch_scale: number;
  playing: boolean;
  stream_paused: boolean;
  listener_position: Vector2;
  max_distance: number;
  attenuation: number;
  pan_range: number;
  finished: Signal;
  failed: Signal<[unknown]>;
  play(from_position?: number): void;
  stop(): void;
  seek(seconds: number): void;
  get_playback_position(): number;
  dispose(): void;
}

export class BeatClock {
  constructor(options?: {bpm?: number; beats_per_bar?: number});
  bpm: number;
  beats_per_bar: number;
  running: boolean;
  seconds: number;
  beat: Signal<[index: number, seconds: number, bar: number]>;
  start(seconds?: number): void;
  stop(): void;
  seek(seconds: number): void;
  time_at_beat(index: number): number;
  get_phase(): number;
  quantize(seconds: number, subdivision?: number): number;
  advance(delta: number): void;
  dispose(): void;
}

export type AudioCueNote = readonly [from_hz: number, to_hz: number, seconds: number, delay?: number, gain?: number, wave?: 'sine' | 'triangle' | 'square' | 'sawtooth'];

export interface AudioCueEnvelope {
  attack?: number;
  floor?: number;
  tail?: number;
}

export interface AudioCueDefinition {
  notes: readonly AudioCueNote[];
  cooldown?: number;
  envelope?: AudioCueEnvelope;
}

export class AudioCueBank {
  constructor(host: ToymixAudioHost | null, cues: Record<string, readonly AudioCueNote[] | AudioCueDefinition>, options?: {
    cooldown?: number;
    max_voices?: number;
    enabled?: () => boolean;
    owns_context?: boolean;
  });
  readonly supported: boolean;
  readonly active_voices: number;
  readonly muted: boolean;
  readonly paused: boolean;
  readonly disposed: boolean;
  has(name: string): boolean;
  touch(): Promise<boolean>;
  play(name: string): boolean;
  set_muted(muted: boolean): void;
  stop(): void;
  pause(): void;
  resume(): Promise<boolean>;
  dispose(): void;
}

export class NavigationCrowd2D {
  static solve(agents: NavigationAgent2D[], delta: number): Vector2[];
}

export type AnimationBlendKind = 'continuous' | 'discrete' | 'angle' | 'quaternion';

export class AnimationCurve {
  constructor(mode?: 'linear' | 'ease_in' | 'ease_out' | 'smoothstep' | 'smootherstep' | 'bezier', controls?: number[]);
  mode: string;
  controls: number[];
  sample(value: number): number;
}

export function blend_animation_values<T>(a: T, b: T, weight: number, kind?: AnimationBlendKind): T;

export class PhysicsMaterial3D {
  constructor(friction?: number, bounce?: number);
  friction: number;
  bounce: number;
}

export class CollisionShape3D extends Node3D {
  constructor(shape?: Shape3D | null);
  shape: Shape3D | null;
  disabled: boolean;
}

export class CollisionObject3D extends Node3D {
  collision_layer: number;
  collision_mask: number;
  world: PhysicsWorld3D | null;
  set_collision_layer_value(layer: number, value: boolean): void;
  get_collision_layer_value(layer: number): boolean;
  set_collision_mask_value(layer: number, value: boolean): void;
  get_collision_mask_value(layer: number): boolean;
  add_collision_exception_with(body: CollisionObject3D): void;
  remove_collision_exception_with(body: CollisionObject3D): void;
  get_collision_exceptions(): CollisionObject3D[];
}

export class KinematicCollision3D {
  constructor(collider: CollisionObject3D, normal: Vector3, position: Vector3, travel: Vector3, remainder: Vector3, depth?: number, collider_shape?: number, local_shape?: number);
  collider: CollisionObject3D;
  normal: Vector3;
  position: Vector3;
  travel: Vector3;
  remainder: Vector3;
  depth: number;
  collider_shape: number;
  local_shape: number;
  get_collider(): CollisionObject3D;
  get_normal(): Vector3;
  get_position(): Vector3;
  get_travel(): Vector3;
  get_remainder(): Vector3;
  get_depth(): number;
  get_collider_velocity(): Vector3;
}

export class PhysicsBody3D extends CollisionObject3D {
  physics_material_override: PhysicsMaterial3D | null;
  move_and_collide(motion: Vector3, test_only?: boolean, safe_margin?: number): KinematicCollision3D | null;
  test_move(from: Transform3D, motion: Vector3, collision?: KinematicCollision3D | null, safe_margin?: number): boolean;
}

export class StaticBody3D extends PhysicsBody3D {
  constant_linear_velocity: Vector3;
  constant_angular_velocity: Vector3;
}

export class RigidBody3D extends PhysicsBody3D {
  mass: number;
  inertia: Vector3;
  gravity_scale: number;
  linear_damp: number;
  angular_damp: number;
  linear_velocity: Vector3;
  angular_velocity: Vector3;
  constant_force: Vector3;
  constant_torque: Vector3;
  freeze: boolean;
  lock_rotation: boolean;
  continuous_cd: boolean;
  can_sleep: boolean;
  sleeping: boolean;
  sleeping_state_changed: Signal;
  body_entered: Signal<[CollisionObject3D]>;
  body_exited: Signal<[CollisionObject3D]>;
  contact_monitor: boolean;
  wake_up(): void;
  apply_central_impulse(impulse: Vector3): void;
  apply_impulse(impulse: Vector3, position?: Vector3): void;
  apply_torque_impulse(impulse: Vector3): void;
  apply_central_force(force: Vector3): void;
  apply_force(force: Vector3, position?: Vector3): void;
  apply_torque(torque: Vector3): void;
  get_colliding_bodies(): CollisionObject3D[];
}

export class CharacterBody3D extends PhysicsBody3D {
  velocity: Vector3;
  up_direction: Vector3;
  floor_max_angle: number;
  floor_snap_length: number;
  floor_stop_on_slope: boolean;
  max_slides: number;
  safe_margin: number;
  move_and_slide(delta?: number): boolean;
  apply_floor_snap(): void;
  is_on_floor(): boolean;
  is_on_wall(): boolean;
  is_on_ceiling(): boolean;
  get_floor_normal(): Vector3;
  get_floor_angle(up?: Vector3): number;
  get_slide_collision_count(): number;
  get_slide_collision(index: number): KinematicCollision3D | null;
  get_last_slide_collision(): KinematicCollision3D | null;
  get_real_velocity(): Vector3;
  get_position_delta(): Vector3;
}

export class Area3D extends CollisionObject3D {
  monitoring: boolean;
  monitorable: boolean;
  body_entered: Signal<[CollisionObject3D]>;
  body_exited: Signal<[CollisionObject3D]>;
  area_entered: Signal<[Area3D]>;
  area_exited: Signal<[Area3D]>;
  get_overlapping_bodies(): CollisionObject3D[];
  get_overlapping_areas(): Area3D[];
  overlaps_body(body: CollisionObject3D): boolean;
  overlaps_area(area: Area3D): boolean;
}

export class HitStop {
  constructor(options?: {reduced_motion?: boolean; max_duration?: number});
  reduced_motion: boolean;
  max_duration: number;
  readonly remaining: number;
  readonly scale: number;
  trigger(seconds?: number, scale?: number): void;
  advance(real_delta: number): number;
  reset(): void;
  dispose(): void;
}

export class CameraShake {
  constructor(camera: Camera2D, options?: {reduced_motion?: boolean | null});
  reduced_motion: boolean | null;
  trigger(strength?: number, seconds?: number): void;
  advance(real_delta: number): void;
  reset(): void;
  dispose(): void;
}

export class HitFeedback2D extends Node2D {
  constructor(options?: {hit_stop?: HitStop | null; camera_shake?: CameraShake | null; reduced_motion?: boolean | null; capacity?: number});
  hit_stop: HitStop | null;
  camera_shake: CameraShake | null;
  motion_reduced: boolean | null;
  trigger(position: Vector2, options?: {strength?: number; duration?: number; color?: PaintColor; stop_seconds?: number}): void;
  advance(real_delta: number): void;
  clear(): void;
  dispose(): void;
}

export class RewardFly2D extends Node2D {
  constructor(options?: {reduced_motion?: boolean | null; capacity?: number});
  motion_reduced: boolean | null;
  launch(from: Vector2, to: Vector2, options?: {duration?: number; color?: PaintColor; count?: number}): void;
  advance(real_delta: number): void;
  clear(): void;
  dispose(): void;
}

export class FixedStepClock {
  constructor(step?: number, max_steps?: number);
  step: number;
  max_steps: number;
  remainder: number;
  advance(dt: number, update: (step: number) => boolean | void): number;
  reset(): void;
}

export interface CampaignWin {
  stage: number;
  score: number;
}

export class CampaignProgress {
  constructor(count: number, saved?: unknown);
  count: number;
  wins: CampaignWin[];
  readonly complete: boolean;
  readonly stage: number;
  readonly score: number;
  clear(stage: number, score: number): boolean;
  snapshot(): CampaignWin[];
}

export class RoundScore {
  constructor(submit: (score: number) => void);
  score: number;
  finished: boolean;
  set(score: number): number;
  finish(): boolean;
}

export type Graphics2DCanvas = HTMLCanvasElement | OffscreenCanvas;

export type Graphics2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Graphics2DHost {
  createOffscreenCanvas?(options: { type: '2d' | 'webgl' | 'webgl2'; width: number; height: number }): Graphics2DCanvas | null | undefined;
}

export interface GL2DOptions {
  width?: number;
  height?: number;
  max_pixels?: number;
  max_programs?: number;
  render_scale?: number;
  force_canvas?: boolean;
}

export class GL2DRenderer {
  constructor(host: Graphics2DHost, options?: GL2DOptions);
  width: number;
  height: number;
  max_pixels: number;
  max_programs: number;
  render_scale: number;
  backend: 'canvas' | 'webgl' | 'webgl2';
  fallback_reason: string;
  resize(width: number, height: number): void;
  render(source: Graphics2DCanvas, destination: Graphics2DContext, material?: CanvasMaterial2D, options?: { time?: number; reduced_motion?: boolean }): boolean;
  restore(): boolean;
  dispose(): void;
}

export interface GLTFImage {
  bytes: Uint8Array;
  mime_type: string;
  image: any | null;
}

export interface GLTFResources {
  [path: string]: ArrayBuffer | Uint8Array | any;
  images?: any[];
}

export class GLTFScene {
  readonly root: Node3D;
  readonly nodes: Node3D[];
  readonly meshes: ArrayMesh[];
  readonly skins: Skin3D[];
  readonly materials: StandardMaterial3D[];
  readonly images: GLTFImage[];
  readonly animations: GLTFAnimationClip[];
  readonly animation_player: GLTFAnimationPlayer;
  readonly disposed: boolean;
  update(delta?: number): void;
  set_image(index: number, decoded_image: any): void;
  dispose(): void;
}

export class GLTFDocument {
  static readonly LIMITS: Readonly<Record<string, number>>;
  static parse(source: ArrayBuffer | Uint8Array | object, resources?: GLTFResources): GLTFScene;
}

export class GPURenderer3D {
  constructor(canvas: any);
  readonly canvas: any;
  readonly gl: any;
  readonly disposed: boolean;
  draw(stage: Stage3D): boolean;
  dispose(): void;
}

export function transformMatrix(transform: Transform3D): Float32Array;

export function projectionMatrix(projection: Projection): Float32Array;

export function multiplyMatrix(a: ArrayLike<number>, b: ArrayLike<number>): Float32Array;

export type ControlIcon = CanvasImageSource | ImageTexture | ((ctx: CanvasRenderingContext2D, rect: Rect2, control: Control) => void);

export class FlowContainer extends Container {
  constructor(vertical?: boolean);
  vertical: boolean;
  alignment: number;
}

export class HFlowContainer extends FlowContainer {
  constructor();
}

export class VFlowContainer extends FlowContainer {
  constructor();
}

export class SafeAreaContainer extends MarginContainer {

}

export class AspectRatioContainer extends Container {
  ratio: number;
}

export class HealthComponent {
  constructor(maximum?: number, value?: number);
  maximum: number;
  value: number;
  readonly alive: boolean;
  readonly ratio: number;
  changed: Signal;
  damaged: Signal;
  depleted: Signal;
  damage(value: number, source?: unknown): number;
  heal(value: number): number;
  set_maximum(value: number, preserve_ratio?: boolean): void;
  reset(value?: number): void;
  dispose(): void;
}

export class HealthBar2D extends ProgressBar {
  constructor(health?: HealthComponent | null);
  health: HealthComponent | null;
  bind(health: HealthComponent): this;
  unbind(): void;
}

export interface SkillOptions {
  id: string;
  action?: string;
  text?: string;
  icon?: ControlIcon | null;
}

export class SkillButton extends TouchScreenButton {
  constructor(options?: SkillOptions);
  skill_id: string;
  cooldown_remaining: number;
  cooldown_total: number;
  set_cooldown(remaining: number, total?: number): void;
  set_available(available: boolean): void;
}

export class SkillBar extends HFlowContainer {
  activated: Signal<[string]>;
  add_skill(options: SkillOptions): SkillButton;
  get_skill(id: string): SkillButton | null;
  set_input_enabled(enabled: boolean): void;
}

export class AdaptiveHUD extends Control {
  ui_scale: number;
  margin: number;
  controls: DualJoystick2D;
  status: HFlowContainer;
  skills: SkillBar;
  _layout(): void;
  set_input_enabled(enabled: boolean): void;
}

export class Joint2D extends Node2D {
  constructor(body_a?: PhysicsBody2D | null, body_b?: PhysicsBody2D | null);
  body_a: PhysicsBody2D | null;
  body_b: PhysicsBody2D | null;
  enabled: boolean;
  disable_collision: boolean;
}

export class PinJoint2D extends Joint2D {
  constructor(a?: PhysicsBody2D | null, b?: PhysicsBody2D | null, anchor?: Vector2);
  anchor_a: Vector2;
  anchor_b: Vector2;
  reference_angle: number;
  angular_limit_enabled: boolean;
  angular_limit_lower: number;
  angular_limit_upper: number;
  motor_enabled: boolean;
  motor_target_velocity: number;
  motor_max_torque: number;
}

export class DampedSpringJoint2D extends Joint2D {
  constructor(a?: PhysicsBody2D | null, b?: PhysicsBody2D | null, anchor_a?: Vector2, anchor_b?: Vector2);
  anchor_a: Vector2;
  anchor_b: Vector2;
  rest_length: number;
  stiffness: number;
  damping: number;
}

export class RopeJoint2D extends Joint2D {
  constructor(
    a?: PhysicsBody2D | null,
    b?: PhysicsBody2D | null,
    anchor_a?: Vector2,
    anchor_b?: Vector2,
    length?: number,
  );
  anchor_a: Vector2;
  anchor_b: Vector2;
  length: number;
}

export class GrooveJoint2D extends Joint2D {
  constructor(
    a?: PhysicsBody2D | null,
    b?: PhysicsBody2D | null,
    start?: Vector2,
    end?: Vector2,
    anchor_b?: Vector2,
  );
  groove_start: Vector2;
  groove_end: Vector2;
  anchor_b: Vector2;
}

export class Joint3D extends Node {
  constructor(body_a: PhysicsBody3D, body_b?: PhysicsBody3D | null);
  body_a: PhysicsBody3D;
  body_b: PhysicsBody3D | null;
  world: PhysicsWorld3D | null;
  local_anchor_a: Vector3;
  local_anchor_b: Vector3;
  world_anchor: Vector3;
  exclude_nodes_from_collision: boolean;
  enabled: boolean;
  bias: number;
  max_force: number;
  break_force: number;
  broken: Signal;
}

export class PinJoint3D extends Joint3D {

}

export class DistanceJoint3D extends Joint3D {
  length: number;
  min_length: number;
  max_length: number;
  stiffness: number;
  damping: number;
}

export class HingeJoint3D extends PinJoint3D {
  local_axis_a: Vector3;
  local_axis_b: Vector3;
  world_axis: Vector3;
  world_reference: Vector3;
  limit_enabled: boolean;
  limit_lower: number;
  limit_upper: number;
  motor_enabled: boolean;
  motor_target_velocity: number;
  motor_max_torque: number;
  get_joint_angle(): number;
}

export interface LightPoint2D {
  x: number;
  y: number;
}

export type LightSegment2D = [LightPoint2D, LightPoint2D];

export function light_segments(points: LightPoint2D[]): LightSegment2D[];

export function light_visibility_polygon(origin: LightPoint2D, segments: LightSegment2D[], bounds: { x: number; y: number; width: number; height: number }): Vector2[];

export function light_shadow_quads(points: LightPoint2D[], direction: LightPoint2D, distance: number): Vector2[][];

export function light_is_occluded(origin: LightPoint2D, target: LightPoint2D, segments: LightSegment2D[]): boolean;

export class PointLight2D extends Node2D {
  enabled: boolean;
  color: Color | string;
  energy: number;
  radius: number;
  shadow_enabled: boolean;
}

export class DirectionalLight2D extends Node2D {
  enabled: boolean;
  color: Color | string;
  energy: number;
  direction: Vector2;
  shadow_enabled: boolean;
}

export class LightOccluder2D extends Node2D {
  constructor(points?: Vector2[]);
  enabled: boolean;
  polygon: Vector2[];
  get_segments(): LightSegment2D[];
}

export interface LightLayerOptions2D {
  width?: number;
  height?: number;
  ambient?: Color | string;
  max_lights?: number;
  max_segments?: number;
  max_pixels?: number;
  render_scale?: number;
}

export class LightLayer2D extends Node2D {
  constructor(host: Graphics2DHost, options?: LightLayerOptions2D);
  size: Vector2;
  ambient: Color | string;
  max_lights: number;
  max_segments: number;
  max_pixels: number;
  render_scale: number;
  lights: (PointLight2D | DirectionalLight2D)[];
  occluders: LightOccluder2D[];
  backend: 'uninitialized' | 'canvas' | 'unlit';
  fallback_reason: string;
  stats: { lights: number; segments: number; skipped_lights: number; skipped_occluders: number; pixels: number };
  add_light<T extends PointLight2D | DirectionalLight2D>(light: T): T;
  remove_light(light: PointLight2D | DirectionalLight2D): void;
  add_occluder(occluder: LightOccluder2D): LightOccluder2D;
  remove_occluder(occluder: LightOccluder2D): void;
  draw_lighting(ctx: Graphics2DContext, width?: number, height?: number): boolean;
  dispose(): void;
}

export interface CanvasMaterialParameters2D {
  amount?: number;
  speed?: number;
  radius?: number;
  color?: Color | string;
}

export class CanvasMaterial2D {
  constructor(preset?: CanvasMaterialPreset2D, parameters?: CanvasMaterialParameters2D);
  shader: Shader2D;
  readonly preset: CanvasMaterialPreset2D;
  set_shader_parameter(name: 'amount' | 'speed' | 'radius', value: number): this;
  set_shader_parameter(name: 'color', value: Color | string): this;
  get_shader_parameter(name: 'amount' | 'speed' | 'radius'): number;
  get_shader_parameter(name: 'color'): Color | string;
  get_uniforms(): { amount: number; speed: number; radius: number; color: number[] };
}

export interface ArrayMeshData {
  positions: ArrayLike<number>;
  normals?: ArrayLike<number>;
  uvs?: ArrayLike<number>;
  indices?: ArrayLike<number>;
  joints?: ArrayLike<number>;
  weights?: ArrayLike<number>;
  material?: StandardMaterial3D;
}

export class ArrayMesh {
  constructor(data: ArrayMeshData);
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  joints: Float32Array | null;
  weights: Float32Array | null;
  material: StandardMaterial3D | null;
  readonly vertex_count: number;
  readonly revision: number;
  readonly disposed: boolean;
  replace_positions(positions: ArrayLike<number>, normals?: ArrayLike<number>): void;
  get_aabb(): AABB;
  dispose(): void;
}

export function meshArrays(mesh: PrimitiveMesh | ArrayMesh): ArrayMesh;

export class NavigationMap2D {
  constructor(region?: Rect2i, cell_size?: Vector2, offset?: Vector2);
  readonly grid: AStarGrid2D;
  readonly version: number;
  changed: Signal<[number]>;
  world_to_map(p: Vector2): Vector2i;
  map_to_world(id: Vector2i): Vector2;
  is_walkable(id: Vector2i): boolean;
  set_cell(id: Vector2i, data?: { walkable?: boolean; cost?: number }): void;
  set_obstacle(key: unknown, cells: Vector2i[]): void;
  remove_obstacle(key: unknown): void;
  get_path(from: Vector2, to: Vector2): Vector2[];
  is_segment_walkable(from: Vector2, to: Vector2): boolean;
}

export class NavigationAgent2D extends Node {
  constructor(map?: NavigationMap2D | null);
  navigation_map: NavigationMap2D | null;
  target_position: Vector2;
  radius: number;
  max_speed: number;
  neighbor_distance: number;
  max_neighbors: number;
  time_horizon: number;
  path_desired_distance: number;
  target_desired_distance: number;
  avoidance_enabled: boolean;
  path_changed: Signal<[]>;
  target_reached: Signal<[]>;
  velocity_computed: Signal<[Vector2]>;
  get_agent_position(): Vector2;
  get_next_path_position(): Vector2;
  get_current_navigation_path(): Vector2[];
  is_navigation_finished(): boolean;
  is_target_reached(): boolean;
  is_target_reachable(): boolean;
  get_desired_velocity(): Vector2;
  set_velocity(velocity: Vector2): void;
  get_safe_velocity(): Vector2;
}

export type PainterFill2D = PaintColor | CanvasGradient | CanvasPattern;

export type PainterGradientStop2D = PaintColor | { offset: number; color: PaintColor };

export type PainterSurface2D = PainterFill2D | readonly PainterGradientStop2D[];

export type PainterShape2D = 'round' | 'bevel' | 'rect';

export interface PainterTextStyle2D {
  color?: PainterFill2D;
  family?: string;
  serif_family?: string;
  max_width?: number;
  weight?: number;
  outline_color?: PainterFill2D;
  outline_width?: number;
  outline_offset_y?: number;
}

export interface PainterPanelLayer2D {
  x?: number;
  y?: number;
  fill?: PainterSurface2D | null;
  stroke?: PainterFill2D | null;
  width?: number;
}

export interface PainterPanelStyle2D {
  shape?: PainterShape2D;
  radius?: number;
  fill?: PainterSurface2D | null;
  active_fill?: PainterSurface2D | null;
  stroke?: PainterFill2D | null;
  width?: number;
  shadow?: PainterPanelLayer2D;
  inner?: PainterPanelLayer2D & { radius_offset?: number };
}

export interface PainterButtonStyle2D {
  panel?: string;
  radius?: number;
  active?: boolean;
  inset?: number;
  face_radius?: number;
  shape?: PainterShape2D;
  fill?: PainterSurface2D | null;
  press_x?: number;
  press_y?: number;
  text_color?: PainterFill2D;
  text_inset?: number;
  text_outline?: number | PainterFill2D;
  decorate?: (painter: CanvasPainter2D, x: number, y: number, width: number, height: number) => void;
}

export interface PainterPattern2D {
  spacing_x?: number;
  spacing_y?: number;
  stagger?: number;
  radii?: readonly number[];
  offset_y?: number;
  start_angle?: number;
  end_angle?: number;
  line_width?: number;
  overdraw_left?: number;
  overdraw_right?: number;
  overdraw_bottom?: number;
}

export interface PainterTheme2D {
  palette?: Readonly<Record<string, PainterFill2D>>;
  text?: PainterTextStyle2D;
  star?: { points?: number; inner_ratio?: number };
  pattern?: PainterPattern2D;
  panels?: Readonly<Record<string, PainterPanelStyle2D>>;
  rim?: string;
  button?: PainterButtonStyle2D;
  buttons?: Readonly<Record<string, PainterButtonStyle2D>>;
}

export class CanvasPainter2D {
  constructor(context: Graphics2DContext, theme?: PainterTheme2D);
  c: Graphics2DContext | null;
  readonly theme: Readonly<PainterTheme2D> | null;
  readonly palette: Readonly<Record<string, PainterFill2D>> | null;
  set_theme(theme?: PainterTheme2D): this;
  color(value: PainterFill2D): Fill;
  block(x: number, y: number, width: number, height: number, fill: PainterFill2D): void;
  line(x: number, y: number, endX: number, endY: number, color: PainterFill2D, width?: number): void;
  oval(x: number, y: number, radiusX: number, radiusY: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, width?: number): void;
  poly(points: readonly number[], fill?: PainterFill2D | null, stroke?: PainterFill2D | null, width?: number): void;
  box(x: number, y: number, width: number, height: number, radius: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, strokeWidth?: number): void;
  bevel(x: number, y: number, width: number, height: number, radius: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, strokeWidth?: number): void;
  linear_gradient(x: number, y: number, endX: number, endY: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  radial_gradient(x: number, y: number, radius: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  grad(y: number, height: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  halo(x: number, y: number, radius: number, color: PaintColor): void;
  text(value: string | number, x: number, y: number, size?: number, color?: PainterFill2D, max?: number, outline?: number | PainterFill2D, align?: CanvasTextAlign, weight?: number, serif?: boolean): void;
  gem(x: number, y: number, radius: number, color: PainterFill2D, edge?: PainterFill2D | null): void;
  star(x: number, y: number, radius: number, color: PainterFill2D, points?: number, inner?: number): void;
  pattern(x: number, y: number, width: number, height: number, color: PainterFill2D, options?: PainterPattern2D): void;
  panel(x: number, y: number, width: number, height: number, style?: string | PainterPanelStyle2D, radius?: number, active?: boolean): void;
  rim(x: number, y: number, width: number, height: number, radius: number, active?: boolean): void;
  button(x: number, y: number, width: number, height: number, label?: string | number | null, skin?: string, pressed?: boolean, size?: number): void;
  arrow(x: number, y: number, scale?: number, direction?: number, color?: PainterFill2D): void;
  dispose(): void;
}

export interface PooledParticleOptions2D {
  count?: number;
  lifetime?: number;
  speed?: number;
  direction?: number;
  spread?: number;
  gravity?: number;
  drag?: number;
  size?: number;
  color?: Color | string;
}

export interface PooledParticleSnapshot2D {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  size: number;
  color: Color | string;
  age: number;
  lifetime: number;
}

export class ParticlePool2D {
  constructor(capacity?: number, seed?: number);
  capacity: number;
  active_count: number;
  dropped_count: number;
  reduced_motion: boolean;
  emit(position: { x: number; y: number }, options?: PooledParticleOptions2D): number;
  update(delta: number, reducedMotion?: boolean): void;
  draw(ctx: Graphics2DContext): void;
  snapshot(): PooledParticleSnapshot2D[];
  clear(): void;
  dispose(): void;
}

export class PooledParticles2D extends Node2D {
  constructor(capacity?: number, seed?: number);
  pool: ParticlePool2D;
  emit(position: { x: number; y: number }, options?: PooledParticleOptions2D): number;
}

export class RibbonTrail2D extends Node2D {
  constructor(target?: Node2D | null);
  target: Node2D | null;
  max_points: number;
  lifetime: number;
  spacing: number;
  width: number;
  color: Color | string;
  clear(): void;
}

export class PhysicsWorld2D {
  static for_node(node: Node): PhysicsWorld2D;
  gravity: Vector2;
  velocity_iterations: number;
  position_iterations: number;
  max_substeps: number;
  max_step: number;
  max_ccd_events: number;
  max_bodies: number;
  max_pairs: number;
  max_contacts: number;
  max_joints: number;
  contact_slop: number;
  max_correction: number;
  bounce_threshold: number;
  sleep_linear_threshold: number;
  sleep_angular_threshold: number;
  sleep_time: number;
  readonly stats: {
    bodies: number;
    pairs: number;
    contacts: number;
    ccd_events: number;
    dropped_time: number;
  };
  intersect_ray(query: PhysicsRayQueryParameters2D): {
    collider?: CollisionObject2D;
    position?: Vector2;
    normal?: Vector2;
    shape?: number;
    time?: number;
  };
  intersect_point(
    query: PhysicsPointQueryParameters2D,
    max_results?: number,
  ): {
    collider: CollisionObject2D;
    position: Vector2;
    normal: Vector2;
    shape: number;
    time: number;
  }[];
}

export interface PhysicsWorldOptions3D {
  gravity?: Vector3;
  fixed_delta?: number;
  max_substeps?: number;
  solver_iterations?: number;
  position_iterations?: number;
  max_bodies?: number;
  max_shapes?: number;
  max_pairs?: number;
  max_contacts?: number;
  max_joints?: number;
}

export interface PhysicsHit3D {
  collider: CollisionObject3D;
  shape: number;
  position: Vector3;
  normal: Vector3;
  depth?: number;
  fraction?: number;
}

export class PhysicsRayQueryParameters3D {
  from: Vector3;
  to: Vector3;
  collision_mask: number;
  exclude: CollisionObject3D[];
  collide_with_bodies: boolean;
  collide_with_areas: boolean;
  hit_from_inside: boolean;
  static create(from: Vector3, to: Vector3, collision_mask?: number, exclude?: CollisionObject3D[]): PhysicsRayQueryParameters3D;
}

export class PhysicsShapeQueryParameters3D {
  shape: Shape3D | null;
  transform: Transform3D;
  motion: Vector3;
  margin: number;
  collision_mask: number;
  exclude: CollisionObject3D[];
  collide_with_bodies: boolean;
  collide_with_areas: boolean;
}

export class PhysicsDirectSpaceState3D {
  constructor(world: PhysicsWorld3D);
  intersect_ray(query: PhysicsRayQueryParameters3D): PhysicsHit3D | Record<string, never>;
  intersect_shape(query: PhysicsShapeQueryParameters3D, max_results?: number): PhysicsHit3D[];
  cast_motion(query: PhysicsShapeQueryParameters3D): [number, number];
  get_rest_info(query: PhysicsShapeQueryParameters3D): (PhysicsHit3D & {point: Vector3; linear_velocity: Vector3}) | Record<string, never>;
}

export class PhysicsWorld3D extends Node {
  constructor(options?: PhysicsWorldOptions3D);
  gravity: Vector3;
  fixed_delta: number;
  max_substeps: number;
  solver_iterations: number;
  position_iterations: number;
  max_bodies: number;
  max_shapes: number;
  max_pairs: number;
  max_contacts: number;
  max_joints: number;
  sleep_linear_threshold: number;
  sleep_angular_threshold: number;
  sleep_time: number;
  auto_step: boolean;
  readonly bodies: Set<CollisionObject3D>;
  readonly joints: Set<Joint3D>;
  readonly direct_space_state: PhysicsDirectSpaceState3D;
  readonly stats: {steps: number; dropped_time: number; pairs: number; contacts: number; ccd_clamps: number};
  add_body<T extends CollisionObject3D>(body: T): T;
  remove_body(body: CollisionObject3D): boolean;
  add_joint<T extends Joint3D>(joint: T): T;
  remove_joint(joint: Joint3D): boolean;
  step(delta: number): number;
  clear(): void;
  dispose(): void;
  get_world_3d(): PhysicsWorld3D;
}

export class Projectile2D extends Node2D {
  auto_process: boolean;
  radius: number;
  pierce: number;
  homing: BattleTarget2D | null;
  target_radius: (target: BattleTarget2D) => number;
  predicate: (target: BattleTarget2D) => boolean;
  targets: () => BattleTarget2D[];
  hit: Signal;
  expired: Signal;
  active: boolean;
  velocity: Vector2;
  time_left: number;
  launch(position: BattlePoint2D, velocity: BattlePoint2D, lifetime?: number): this;
  advance(dt: number, targets?: BattleTarget2D[]): void;
  expire(reason?: string): void;
}

export interface ToymixProgress {
  stage?: number;
  of?: number;
  tier?: number;
  stars?: number;
  won?: boolean;
  resumed?: boolean;
  help?: boolean;
  result?: 'won' | 'lost' | 'quit';
}

export interface PackResourceHost {
  readPackAsset(path: string): Promise<ArrayBuffer>;
  readPackJSON?(path: string): Promise<unknown>;
  createImage(): any;
}

export class ResourceLoader {
  constructor(host?: PackResourceHost, options?: { timeout?: number; json?: Record<string, unknown> });
  load_bytes(path: string): Promise<ArrayBuffer>;
  load_image(path: string): Promise<any>;
  load_json(path: string): Promise<any>;
  load_atlas(path: string, regions: Record<string, [number, number, number, number]>): Promise<Record<string, AtlasTexture>>;
  preload(items: Array<string | { path: string; type: 'bytes' | 'image' | 'json' }>): Promise<any[]>;
  has_cached(path: string, type?: 'bytes' | 'image' | 'json'): boolean;
  release(path: string): void;
  clear(): void;
  dispose(): void;
}

export class Skin3D {
  constructor(instance: MeshInstance3D, joints: Node3D[], inverse_bind_matrices: Transform3D[]);
  readonly instance: MeshInstance3D;
  readonly joints: Node3D[];
  update(): void;
  dispose(): void;
}

export interface GLTFAnimationChannel {
  node: number;
  path: 'translation' | 'rotation' | 'scale';
  times: Float32Array;
  values: Float32Array;
  interpolation: 'LINEAR' | 'STEP';
}

export interface GLTFAnimationClip {
  name: string;
  duration: number;
  channels: GLTFAnimationChannel[];
}

export class GLTFAnimationPlayer {
  constructor(nodes: Node3D[], clips?: GLTFAnimationClip[]);
  readonly clips: GLTFAnimationClip[];
  readonly position: number;
  readonly current: GLTFAnimationClip | null;
  readonly playing: boolean;
  loop: boolean;
  play(name?: string | number, loop?: boolean): this;
  seek(time: number): void;
  advance(delta: number): void;
  stop(): void;
  dispose(): void;
}

export type CanvasMaterialPreset2D = 'none' | 'ripple' | 'fire' | 'ice' | 'flash' | 'outline' | 'glow';

export class Shader2D {
  constructor(fragment: string, fallback?: CanvasMaterialPreset2D);
  fragment: string;
  vertex: string;
  fallback: CanvasMaterialPreset2D;
  sources(webgl2?: boolean): { vertex: string; fragment: string };
  static preset(name: CanvasMaterialPreset2D): Shader2D;
}

export class Shape3D {

}

export class SphereShape3D extends Shape3D {
  constructor(radius?: number);
  radius: number;
}

export class BoxShape3D extends Shape3D {
  constructor(size?: Vector3);
  size: Vector3;
}

export class CapsuleShape3D extends Shape3D {
  constructor(radius?: number, height?: number);
  radius: number;
  height: number;
}

export class WorldBoundaryShape3D extends Shape3D {
  constructor(normal?: Vector3, d?: number);
  normal: Vector3;
  d: number;
}

export type BoneReference2D = Bone2D | number | string;

export class Bone2D extends Node2D {
  constructor(game?: unknown);
  rest: Transform2D;
  length: number;
  get_skeleton(): Skeleton2D | null;
  get_index_in_skeleton(): number;
  apply_rest(): void;
  get_pose(): Transform2D;
  set_pose(pose: Transform2D): void;
  get_endpoint(): Vector2;
}

export class Skeleton2D extends Node2D {
  constructor(game?: unknown);
  pose_changed: Signal<[]>;
  get_bones(): Bone2D[];
  get_bone_count(): number;
  get_bone(index: number): Bone2D;
  find_bone(name: string): number;
  capture_rest(): void;
  reset_pose(): void;
  get_pose(): Transform2D[];
  set_pose(poses: Transform2D[], weight?: number): void;
  get_bone_global_rest(bone: BoneReference2D): Transform2D;
  get_bone_global_pose(bone: BoneReference2D): Transform2D;
  add_modification(modification: SkeletonModification2DTwoBoneIK): void;
  remove_modification(modification: SkeletonModification2DTwoBoneIK): void;
}

export class SkeletonModification2DTwoBoneIK {
  constructor(root?: BoneReference2D | null, tip?: BoneReference2D | null, target?: Vector2 | Node2D);
  root_bone: BoneReference2D | null;
  tip_bone: BoneReference2D | null;
  target: Vector2 | Node2D;
  flip_bend_direction: boolean;
  strength: number;
  enabled: boolean;
  execute(skeleton: Skeleton2D, dt?: number): boolean;
}

export interface SkinInfluence2D {
  bone: number;
  weight: number;
}

export class Skin2D {
  bind(skeleton: Skeleton2D): this;
  get_bind_count(): number;
  add_bind(bone: BoneReference2D, inverse_bind: Transform2D): number;
  set_vertex_weights(vertex: number, influences: SkinInfluence2D[]): void;
  get_vertex_weights(vertex: number): SkinInfluence2D[];
  deform(skeleton: Skeleton2D, vertices: Vector2[]): Vector2[];
  clear(): void;
}

export class SkinnedMesh2D extends Node2D {
  constructor(game?: unknown);
  skeleton: Skeleton2D | string | null;
  skin: Skin2D;
  vertices: Vector2[];
  triangles: number[];
  color: PaintColor;
  triangle_colors: PaintColor[];
  set_mesh(vertices: Vector2[], triangles: number[]): void;
  deform_vertices(): Vector2[];
}

export interface ToymixAudioHost {
  createWebAudioContext?(): AudioContext | undefined;
  onTouchStart?(callback: (...args: unknown[]) => void): void | (() => void);
  offTouchStart?(callback: (...args: unknown[]) => void): void;
  onTouchEnd?(callback: (...args: unknown[]) => void): void | (() => void);
  offTouchEnd?(callback: (...args: unknown[]) => void): void;
  onHide?(callback: () => void): void | (() => void);
  offHide?(callback: () => void): void;
  onShow?(callback: () => void): void | (() => void);
  offShow?(callback: () => void): void;
  onAudioInterruptionBegin?(callback: () => void): void | (() => void);
  offAudioInterruptionBegin?(callback: () => void): void;
  onAudioInterruptionEnd?(callback: () => void): void | (() => void);
  offAudioInterruptionEnd?(callback: () => void): void;
}

export class AudioEffectFilter {
  constructor(options?: {type?: 'lowpass' | 'highpass' | 'bandpass' | 'notch'; frequency?: number; q?: number});
  type: string;
  frequency: number;
  q: number;
}

export class AudioEffectCompressor {
  constructor(options?: {threshold?: number; ratio?: number; attack?: number; release?: number; knee?: number});
  threshold: number;
  ratio: number;
  attack: number;
  release: number;
  knee: number;
}

export class AudioEffectDelay {
  constructor(options?: {seconds?: number; feedback?: number; wet?: number});
  seconds: number;
  feedback: number;
  wet: number;
}

export interface ToymixAudioVoice {
  readonly active: boolean;
  readonly when: number;
  readonly priority: number;
  stop(): void;
  set_spatial(pan: number, gain: number, volume_db?: number): void;
}

export class AudioMixer {
  constructor(host?: ToymixAudioHost | null, options?: {max_voices?: number; min_interval?: number});
  readonly supported: boolean;
  readonly context: AudioContext | null;
  readonly current_time: number;
  readonly active_voices: number;
  readonly suspended: boolean;
  readonly disposed: boolean;
  readonly generation: number;
  state_changed: Signal<[string]>;
  unlock(): Promise<boolean>;
  suspend(): void;
  resume(): void;
  create_bus(name: string, parent?: string): string;
  has_bus(name: string): boolean;
  set_bus_volume_db(name: string, db: number): void;
  get_bus_volume_db(name: string): number;
  set_bus_mute(name: string, mute: boolean): void;
  is_bus_muted(name: string): boolean;
  add_bus_effect(name: string, effect: AudioEffectFilter | AudioEffectCompressor | AudioEffectDelay): void;
  clear_bus_effects(name: string): void;
  decode(bytes: ArrayBuffer): Promise<AudioBuffer | null>;
  play_buffer(buffer: AudioBuffer | null, options?: {
    bus?: string; volume_db?: number; pitch_scale?: number; when?: number; offset?: number;
    loop?: boolean; priority?: number; pan?: number; gain?: number; rate_key?: object | null;
    onended?: (() => void) | null;
  }): ToymixAudioVoice | null;
  dispose(): void;
}

export interface SpriteAnimationDefinition2D {
  regions?: Array<[number, number, number, number]>;
  frames?: number[];
  fps?: number;
  loop?: boolean;
}

export interface SpriteSheetDefinition2D {
  path: string;
  design_width?: number;
  regions?: Array<[number, number, number, number]>;
  animations?: Record<string, SpriteAnimationDefinition2D>;
}

export class SpriteLibrary2D {
  static row(columns: number[], y: number, width: number, height: number): Array<[number, number, number, number]>;
  constructor(host: Pick<ToymixHost, 'createImage'>, sheets: Record<string, string | SpriteSheetDefinition2D>);
  readonly images: Record<string, HTMLImageElement>;
  readonly ready: boolean;
  readonly warning: boolean;
  readonly error: Error | null;
  readonly loaded: Promise<boolean>;
  get_regions(sheet: string): readonly AtlasTexture[];
  get_frames(sheet: string): SpriteFrames;
  get_texture(sheet: string): AtlasTexture | null;
  draw(context: CanvasRenderingContext2D, texture: TextureSource | null | undefined, x: number, y: number, width: number, height?: number | null, flip?: boolean, rotation?: number, anchor?: [number, number]): boolean;
  draw_frame(context: CanvasRenderingContext2D, sheet: string, animation: string, frame: number, x: number, y: number, width: number, height?: number | null, flip?: boolean, rotation?: number, anchor?: [number, number]): boolean;
  dispose(): void;
}

export interface StatusEffectOptions {
  duration?: number;
  max_stacks?: number;
  policy?: 'refresh' | 'replace' | 'stack';
  interval?: number;
  modifiers?: Record<string, number>;
}

export class StatusEffect {
  constructor(id: string, options?: StatusEffectOptions);
  readonly id: string;
  readonly duration: number;
  readonly max_stacks: number;
  readonly policy: 'refresh' | 'replace' | 'stack';
  readonly interval: number;
  readonly modifiers: Readonly<Record<string, number>>;
}

export interface StatusEntry {
  effect: StatusEffect;
  source: unknown;
  stacks: number;
  left: number;
  until_tick: number;
}

export class StatusStack {
  effects: Map<string, StatusEntry>;
  changed: Signal;
  ticked: Signal;
  expired: Signal;
  add(effect: StatusEffect, source?: unknown): number;
  has(id: string): boolean;
  count(id: string): number;
  multiplier(stat: string): number;
  remove(id: string): boolean;
  advance(dt: number): void;
  clear(): void;
  dispose(): void;
}

export interface BattlePoint2D {
  x: number;
  y: number;
}

export type BattleTarget2D = BattlePoint2D | { position: BattlePoint2D } | { global_position: BattlePoint2D };

export class Targeting2D {
  static in_radius(origin: BattleTarget2D, target: BattleTarget2D, radius: number): boolean;
  static select<T extends BattleTarget2D>(origin: BattleTarget2D, targets: T[], radius: number, predicate?: (target: T) => boolean, priority?: ((target: T) => number) | null): T[];
  static nearest<T extends BattleTarget2D>(origin: BattleTarget2D, targets: T[], radius: number, predicate?: (target: T) => boolean, priority?: ((target: T) => number) | null): T | null;
  static segment_hit(from: BattleTarget2D, to: BattleTarget2D, target: BattleTarget2D, radius: number): number | null;
}

export interface TileDataOptions {
  collision?: boolean;
  walkable?: boolean;
  navigation_cost?: number;
  terrain_set?: number;
  terrain?: number;
  custom_data?: Record<string, unknown>;
}

export class TileData {
  constructor(values?: TileDataOptions);
  collision: boolean;
  walkable: boolean;
  navigation_cost: number;
  terrain_set: number;
  terrain: number;
  custom_data: Record<string, unknown>;
  get_custom_data(name: string): unknown;
}

export class TileMapPattern {
  set_cell(id: Vector2i, source: number, atlas?: Vector2i, alternative?: number): void;
  remove_cell(id: Vector2i): void;
  get_used_cells(): Vector2i[];
  get_cell_source_id(id: Vector2i): number;
  get_cell_atlas_coords(id: Vector2i): Vector2i;
  get_cell_alternative_tile(id: Vector2i): number;
  get_size(): Vector2i;
  is_empty(): boolean;
}

export class TouchScreenButton extends Button {
  constructor(action?: string, text?: string);
  action: string;
}

export class DualJoystick2D extends Control {
  control_scale: number;
  margin: number;
  left: VirtualJoystick2D;
  right: VirtualJoystick2D;
  readonly move_vector: Vector2;
  readonly aim_vector: Vector2;
  cancel(): void;
}

export interface PlayerSpace {
  x: number;
  y: number;
  width: number;
  height: number
}

export interface ToymixPlayer {
  readonly opened: boolean;
  readonly blocked: boolean;
  readonly bounds: { menu: PlayerSpace; close: PlayerSpace; header: PlayerSpace; content: PlayerSpace };
  open(): void;
  help(): void;
  close(): void;
}

export interface TuningRange {
  min: number;
  max: number;
  step: number;
  rounding?: boolean;
}

export function read_tuning<T extends Record<string, number>>(
  source: unknown,
  defaults: T,
  schema: { readonly [K in keyof T]: TuningRange },
): { -readonly [K in keyof T]: number };

export interface BattleWallet {
  balance: number;
}

export interface BattleUpgrade {
  id: string;
  label: string;
  cost?: number;
  can_choose?: () => boolean;
  apply?: () => boolean | void;
}

export class UpgradePanel extends Control {
  chosen: Signal;
  options: BattleUpgrade[];
  locked: boolean;
  row_height: number;
  wallet: BattleWallet | null;
  set_options(options: BattleUpgrade[], wallet?: BattleWallet | null): void;
  choose(id: string): boolean;
}

export class MaterialCanvas2D extends Node2D {
  constructor(host: Graphics2DHost, options?: GL2DOptions);
  size: Vector2;
  material: CanvasMaterial2D;
  draw_source: ((ctx: Graphics2DContext, size: Vector2) => void) | null;
  renderer: GL2DRenderer | null;
  fallback_reason: string;
  dispose(): void;
}

export interface WaveSpawnEvent {
  at: number;
  [key: string]: unknown;
}

export class WaveSpawner {
  spawned: Signal;
  completed: Signal;
  cleared: Signal;
  events: WaveSpawnEvent[];
  active: Set<unknown>;
  elapsed: number;
  cursor: number;
  exhausted: boolean;
  running: boolean;
  start(events: WaveSpawnEvent[]): void;
  track<T>(token: T): T;
  retire(token: unknown): void;
  advance(dt: number): void;
  reset(): void;
  dispose(): void;
}
