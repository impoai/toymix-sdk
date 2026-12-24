export interface AnimationBlendWeight { animation: string; weight: number; speed: number; }
export interface AnimationBlendNode { get_weights(position?: number | Vector2): AnimationBlendWeight[]; }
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
