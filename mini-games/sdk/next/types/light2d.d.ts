export interface LightPoint2D { x: number; y: number; }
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
