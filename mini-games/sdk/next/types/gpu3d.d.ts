export class GPURenderer3D {
  constructor(canvas: any);
  readonly canvas: any;
  readonly gl: any;
  readonly disposed: boolean;
  draw(stage: Stage3D): boolean;
  dispose(): void;
}
export function transformMatrix(transform: Transform3D): Float32Array;
export function projectionMatrix(projection: Projection): Float32Array;
export function multiplyMatrix(a: ArrayLike<number>, b: ArrayLike<number>): Float32Array;
