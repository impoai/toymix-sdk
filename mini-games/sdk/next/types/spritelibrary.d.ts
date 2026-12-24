export interface SpriteAnimationDefinition2D {
  regions?: Array<[number, number, number, number]>;
  frames?: number[];
  fps?: number;
  loop?: boolean;
}
export interface SpriteSheetDefinition2D {
  path: string;
  design_width?: number;
  regions?: Array<[number, number, number, number]>;
  animations?: Record<string, SpriteAnimationDefinition2D>;
}
export class SpriteLibrary2D {
  static row(columns: number[], y: number, width: number, height: number): Array<[number, number, number, number]>;
  constructor(host: Pick<ToymixHost, 'createImage'>, sheets: Record<string, string | SpriteSheetDefinition2D>);
  readonly images: Record<string, HTMLImageElement>;
  readonly ready: boolean;
  readonly warning: boolean;
  readonly error: Error | null;
  readonly loaded: Promise<boolean>;
  get_regions(sheet: string): readonly AtlasTexture[];
  get_frames(sheet: string): SpriteFrames;
  get_texture(sheet: string): AtlasTexture | null;
  draw(context: CanvasRenderingContext2D, texture: TextureSource | null | undefined, x: number, y: number, width: number, height?: number | null, flip?: boolean, rotation?: number, anchor?: [number, number]): boolean;
  draw_frame(context: CanvasRenderingContext2D, sheet: string, animation: string, frame: number, x: number, y: number, width: number, height?: number | null, flip?: boolean, rotation?: number, anchor?: [number, number]): boolean;
  dispose(): void;
}
