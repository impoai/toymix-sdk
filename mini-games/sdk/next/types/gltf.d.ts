export interface GLTFImage {
  bytes: Uint8Array;
  mime_type: string;
  image: any | null;
}
export interface GLTFResources {
  [path: string]: ArrayBuffer | Uint8Array | any;
  images?: any[];
}
export class GLTFScene {
  readonly root: Node3D;
  readonly nodes: Node3D[];
  readonly meshes: ArrayMesh[];
  readonly skins: Skin3D[];
  readonly materials: StandardMaterial3D[];
  readonly images: GLTFImage[];
  readonly animations: GLTFAnimationClip[];
  readonly animation_player: GLTFAnimationPlayer;
  readonly disposed: boolean;
  update(delta?: number): void;
  set_image(index: number, decoded_image: any): void;
  dispose(): void;
}
export class GLTFDocument {
  static readonly LIMITS: Readonly<Record<string, number>>;
  static parse(source: ArrayBuffer | Uint8Array | object, resources?: GLTFResources): GLTFScene;
}
