export interface BattlePoint2D { x: number; y: number; }
export type BattleTarget2D = BattlePoint2D | { position: BattlePoint2D } | { global_position: BattlePoint2D };
export class Targeting2D {
  static in_radius(origin: BattleTarget2D, target: BattleTarget2D, radius: number): boolean;
  static select<T extends BattleTarget2D>(origin: BattleTarget2D, targets: T[], radius: number, predicate?: (target: T) => boolean, priority?: ((target: T) => number) | null): T[];
  static nearest<T extends BattleTarget2D>(origin: BattleTarget2D, targets: T[], radius: number, predicate?: (target: T) => boolean, priority?: ((target: T) => number) | null): T | null;
  static segment_hit(from: BattleTarget2D, to: BattleTarget2D, target: BattleTarget2D, radius: number): number | null;
}
