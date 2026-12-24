export interface PhysicsWorldOptions3D {
  gravity?: Vector3; fixed_delta?: number; max_substeps?: number; solver_iterations?: number;
  position_iterations?: number; max_bodies?: number; max_shapes?: number; max_pairs?: number;
  max_contacts?: number; max_joints?: number;
}
export interface PhysicsHit3D { collider: CollisionObject3D; shape: number; position: Vector3; normal: Vector3; depth?: number; fraction?: number; }
export class PhysicsRayQueryParameters3D {
  from: Vector3; to: Vector3; collision_mask: number; exclude: CollisionObject3D[];
  collide_with_bodies: boolean; collide_with_areas: boolean; hit_from_inside: boolean;
  static create(from: Vector3, to: Vector3, collision_mask?: number, exclude?: CollisionObject3D[]): PhysicsRayQueryParameters3D;
}
export class PhysicsShapeQueryParameters3D {
  shape: Shape3D | null; transform: Transform3D; motion: Vector3; margin: number;
  collision_mask: number; exclude: CollisionObject3D[]; collide_with_bodies: boolean; collide_with_areas: boolean;
}
export class PhysicsDirectSpaceState3D {
  constructor(world: PhysicsWorld3D);
  intersect_ray(query: PhysicsRayQueryParameters3D): PhysicsHit3D | Record<string, never>;
  intersect_shape(query: PhysicsShapeQueryParameters3D, max_results?: number): PhysicsHit3D[];
  cast_motion(query: PhysicsShapeQueryParameters3D): [number, number];
  get_rest_info(query: PhysicsShapeQueryParameters3D): (PhysicsHit3D & {point: Vector3; linear_velocity: Vector3}) | Record<string, never>;
}
export class PhysicsWorld3D extends Node {
  constructor(options?: PhysicsWorldOptions3D);
  gravity: Vector3; fixed_delta: number; max_substeps: number; solver_iterations: number; position_iterations: number;
  max_bodies: number; max_shapes: number; max_pairs: number; max_contacts: number; max_joints: number;
  sleep_linear_threshold: number; sleep_angular_threshold: number; sleep_time: number; auto_step: boolean;
  readonly bodies: Set<CollisionObject3D>; readonly joints: Set<Joint3D>;
  readonly direct_space_state: PhysicsDirectSpaceState3D;
  readonly stats: {steps: number; dropped_time: number; pairs: number; contacts: number; ccd_clamps: number};
  add_body<T extends CollisionObject3D>(body: T): T; remove_body(body: CollisionObject3D): boolean;
  add_joint<T extends Joint3D>(joint: T): T; remove_joint(joint: Joint3D): boolean;
  step(delta: number): number; clear(): void; dispose(): void; get_world_3d(): PhysicsWorld3D;
}
