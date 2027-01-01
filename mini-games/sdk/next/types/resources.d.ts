export interface ToymixHost {
  createOffscreenCanvas(options: { type?: '2d' | 'webgl' | 'webgl2'; width?: number; height?: number }): HTMLCanvasElement;
  createOffscreenCanvas(type: '2d' | 'webgl' | 'webgl2', width?: number, height?: number): HTMLCanvasElement;
  getExtConfigSync(): { tuning?: Record<string, number> };
  getLaunchOptionsSync?(): { envVersion: string };
  readPackAsset(path: string): Promise<ArrayBuffer>;
  readPackJSON(path: string): Promise<unknown>;
  experimental?: { progress?(note: ToymixProgress): void };
}
export interface ToymixProgress {
  stage?: number;
  of?: number;
  tier?: number;
  stars?: number;
  won?: boolean;
  resumed?: boolean;
  help?: boolean;
  result?: 'won' | 'lost' | 'quit';
}
export interface PackResourceHost {
  readPackAsset(path: string): Promise<ArrayBuffer>;
  readPackJSON?(path: string): Promise<unknown>;
  createImage(): any;
}
export class ResourceLoader {
  constructor(host?: PackResourceHost, options?: { timeout?: number; json?: Record<string, unknown> });
  load_bytes(path: string): Promise<ArrayBuffer>;
  load_image(path: string): Promise<any>;
  load_json(path: string): Promise<any>;
  load_atlas(path: string, regions: Record<string, [number, number, number, number]>): Promise<Record<string, AtlasTexture>>;
  preload(items: Array<string | { path: string; type: 'bytes' | 'image' | 'json' }>): Promise<any[]>;
  has_cached(path: string, type?: 'bytes' | 'image' | 'json'): boolean;
  release(path: string): void;
  clear(): void;
  dispose(): void;
}
