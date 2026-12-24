export class HitStop {
  constructor(options?: {reduced_motion?: boolean; max_duration?: number});
  reduced_motion: boolean; max_duration: number;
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
  hit_stop: HitStop | null; camera_shake: CameraShake | null; motion_reduced: boolean | null;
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
