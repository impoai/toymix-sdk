export class MaterialCanvas2D extends Node2D {
  constructor(host: Graphics2DHost, options?: GL2DOptions);
  size: Vector2;
  material: CanvasMaterial2D;
  draw_source: ((ctx: Graphics2DContext, size: Vector2) => void) | null;
  renderer: GL2DRenderer | null;
  fallback_reason: string;
  dispose(): void;
}
