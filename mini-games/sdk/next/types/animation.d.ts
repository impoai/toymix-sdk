export interface AnimationPlayer {
  default_blend_time: number;
  transition_curve: AnimationCurve;
  set_blend_time(from: string, to: string, seconds: number): void;
  get_blend_time(from: string, to: string): number;
  is_blending(): boolean;
}
