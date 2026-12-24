export type AnimationBlendKind = 'continuous' | 'discrete' | 'angle' | 'quaternion';
export class AnimationCurve {
  constructor(mode?: 'linear' | 'ease_in' | 'ease_out' | 'smoothstep' | 'smootherstep' | 'bezier', controls?: number[]);
  mode: string;
  controls: number[];
  sample(value: number): number;
}
export function blend_animation_values<T>(a: T, b: T, weight: number, kind?: AnimationBlendKind): T;
