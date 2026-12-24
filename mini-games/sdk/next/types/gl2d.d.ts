export type Graphics2DCanvas = HTMLCanvasElement | OffscreenCanvas;
export type Graphics2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export interface Graphics2DHost {
  createOffscreenCanvas?(options: { type: '2d' | 'webgl' | 'webgl2'; width: number; height: number }): Graphics2DCanvas | null | undefined;
}
export interface GL2DOptions {
  width?: number;
  height?: number;
  max_pixels?: number;
  max_programs?: number;
  render_scale?: number;
  force_canvas?: boolean;
}
export class GL2DRenderer {
  constructor(host: Graphics2DHost, options?: GL2DOptions);
  width: number;
  height: number;
  max_pixels: number;
  max_programs: number;
  render_scale: number;
  backend: 'canvas' | 'webgl' | 'webgl2';
  fallback_reason: string;
  resize(width: number, height: number): void;
  render(source: Graphics2DCanvas, destination: Graphics2DContext, material?: CanvasMaterial2D, options?: { time?: number; reduced_motion?: boolean }): boolean;
  restore(): boolean;
  dispose(): void;
}
