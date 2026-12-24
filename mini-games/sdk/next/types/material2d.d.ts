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
