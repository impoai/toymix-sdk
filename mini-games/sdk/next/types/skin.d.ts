export interface SkinInfluence2D { bone: number; weight: number; }
export class Skin2D {
  bind(skeleton: Skeleton2D): this;
  get_bind_count(): number;
  add_bind(bone: BoneReference2D, inverse_bind: Transform2D): number;
  set_vertex_weights(vertex: number, influences: SkinInfluence2D[]): void;
  get_vertex_weights(vertex: number): SkinInfluence2D[];
  deform(skeleton: Skeleton2D, vertices: Vector2[]): Vector2[];
  clear(): void;
}
export class SkinnedMesh2D extends Node2D {
  constructor(game?: unknown);
  skeleton: Skeleton2D | string | null;
  skin: Skin2D;
  vertices: Vector2[];
  triangles: number[];
  color: PaintColor;
  triangle_colors: PaintColor[];
  set_mesh(vertices: Vector2[], triangles: number[]): void;
  deform_vertices(): Vector2[];
}
