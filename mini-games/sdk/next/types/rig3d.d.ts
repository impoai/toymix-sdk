export class Skin3D {
  constructor(instance: MeshInstance3D, joints: Node3D[], inverse_bind_matrices: Transform3D[]);
  readonly instance: MeshInstance3D;
  readonly joints: Node3D[];
  update(): void;
  dispose(): void;
}
export interface GLTFAnimationChannel {
  node: number;
  path: 'translation' | 'rotation' | 'scale';
  times: Float32Array;
  values: Float32Array;
  interpolation: 'LINEAR' | 'STEP';
}
export interface GLTFAnimationClip {
  name: string;
  duration: number;
  channels: GLTFAnimationChannel[];
}
export class GLTFAnimationPlayer {
  constructor(nodes: Node3D[], clips?: GLTFAnimationClip[]);
  readonly clips: GLTFAnimationClip[];
  readonly position: number;
  readonly current: GLTFAnimationClip | null;
  readonly playing: boolean;
  loop: boolean;
  play(name?: string | number, loop?: boolean): this;
  seek(time: number): void;
  advance(delta: number): void;
  stop(): void;
  dispose(): void;
}
