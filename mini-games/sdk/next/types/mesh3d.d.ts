export interface ArrayMeshData {
  positions: ArrayLike<number>;
  normals?: ArrayLike<number>;
  uvs?: ArrayLike<number>;
  indices?: ArrayLike<number>;
  joints?: ArrayLike<number>;
  weights?: ArrayLike<number>;
  material?: StandardMaterial3D;
}
export class ArrayMesh {
  constructor(data: ArrayMeshData);
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint32Array;
  joints: Float32Array | null;
  weights: Float32Array | null;
  material: StandardMaterial3D | null;
  readonly vertex_count: number;
  readonly revision: number;
  readonly disposed: boolean;
  replace_positions(positions: ArrayLike<number>, normals?: ArrayLike<number>): void;
  get_aabb(): AABB;
  dispose(): void;
}
export function meshArrays(mesh: PrimitiveMesh | ArrayMesh): ArrayMesh;
