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
}
export class DirectionalLight3D extends Node3D {
  light_color: Color;
  light_energy: number;
}
export type PrimitiveMesh = BoxMesh | PlaneMesh | SphereMesh | CylinderMesh;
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
  index: number;
  double_tap: boolean;
}
export class InputEventScreenDrag extends InputEvent {
  constructor(position?: Vector2, relative?: Vector2, velocity?: Vector2);
  position: Vector2;
  relative: Vector2;
  velocity: Vector2;
  index: number;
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
export class Marker2D extends Node2D {}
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
export interface PlatformMotor2D extends PlatformOptions {}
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
  constructor();
  stream: ToneSequence | null;
  pitch_scale: number;
  stream_paused: boolean;
  finished: Signal;
  playing: boolean;
  play(from_position?: number): void;
  seek(seconds: number): void;
  get_playback_position(): number;
  stop(): void;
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
}
export class Panel extends Control {}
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
}
export class CheckButton extends Button {}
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
export class CenterContainer extends Container {}
export class MarginContainer extends Container {}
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
