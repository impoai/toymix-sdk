export type CanvasMaterialPreset2D = 'none' | 'ripple' | 'fire' | 'ice' | 'flash' | 'outline' | 'glow';
export class Shader2D {
  constructor(fragment: string, fallback?: CanvasMaterialPreset2D);
  fragment: string;
  vertex: string;
  fallback: CanvasMaterialPreset2D;
  sources(webgl2?: boolean): { vertex: string; fragment: string };
  static preset(name: CanvasMaterialPreset2D): Shader2D;
}
