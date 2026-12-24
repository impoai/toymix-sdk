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
