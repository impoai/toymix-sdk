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
