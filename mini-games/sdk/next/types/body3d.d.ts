export class PhysicsMaterial3D { constructor(friction?: number, bounce?: number); friction: number; bounce: number; }
export class CollisionShape3D extends Node3D { constructor(shape?: Shape3D | null); shape: Shape3D | null; disabled: boolean; }
export class CollisionObject3D extends Node3D {
  collision_layer: number; collision_mask: number; world: PhysicsWorld3D | null;
  set_collision_layer_value(layer: number, value: boolean): void;
  get_collision_layer_value(layer: number): boolean;
  set_collision_mask_value(layer: number, value: boolean): void;
  get_collision_mask_value(layer: number): boolean;
  add_collision_exception_with(body: CollisionObject3D): void;
  remove_collision_exception_with(body: CollisionObject3D): void;
  get_collision_exceptions(): CollisionObject3D[];
}
export class KinematicCollision3D {
  constructor(collider: CollisionObject3D, normal: Vector3, position: Vector3, travel: Vector3, remainder: Vector3, depth?: number, collider_shape?: number, local_shape?: number);
  collider: CollisionObject3D; normal: Vector3; position: Vector3; travel: Vector3; remainder: Vector3;
  depth: number; collider_shape: number; local_shape: number;
  get_collider(): CollisionObject3D; get_normal(): Vector3; get_position(): Vector3;
  get_travel(): Vector3; get_remainder(): Vector3; get_depth(): number; get_collider_velocity(): Vector3;
}
export class PhysicsBody3D extends CollisionObject3D {
  physics_material_override: PhysicsMaterial3D | null;
  move_and_collide(motion: Vector3, test_only?: boolean, safe_margin?: number): KinematicCollision3D | null;
  test_move(from: Transform3D, motion: Vector3, collision?: KinematicCollision3D | null, safe_margin?: number): boolean;
}
export class StaticBody3D extends PhysicsBody3D { constant_linear_velocity: Vector3; constant_angular_velocity: Vector3; }
export class RigidBody3D extends PhysicsBody3D {
  mass: number; inertia: Vector3; gravity_scale: number; linear_damp: number; angular_damp: number;
  linear_velocity: Vector3; angular_velocity: Vector3; constant_force: Vector3; constant_torque: Vector3;
  freeze: boolean; lock_rotation: boolean; continuous_cd: boolean; can_sleep: boolean; sleeping: boolean;
  sleeping_state_changed: Signal; body_entered: Signal<[CollisionObject3D]>; body_exited: Signal<[CollisionObject3D]>; contact_monitor: boolean;
  wake_up(): void; apply_central_impulse(impulse: Vector3): void;
  apply_impulse(impulse: Vector3, position?: Vector3): void; apply_torque_impulse(impulse: Vector3): void;
  apply_central_force(force: Vector3): void; apply_force(force: Vector3, position?: Vector3): void;
  apply_torque(torque: Vector3): void; get_colliding_bodies(): CollisionObject3D[];
}
export class CharacterBody3D extends PhysicsBody3D {
  velocity: Vector3; up_direction: Vector3; floor_max_angle: number; floor_snap_length: number;
  floor_stop_on_slope: boolean; max_slides: number; safe_margin: number;
  move_and_slide(delta?: number): boolean; apply_floor_snap(): void;
  is_on_floor(): boolean; is_on_wall(): boolean; is_on_ceiling(): boolean;
  get_floor_normal(): Vector3; get_floor_angle(up?: Vector3): number;
  get_slide_collision_count(): number; get_slide_collision(index: number): KinematicCollision3D | null;
  get_last_slide_collision(): KinematicCollision3D | null;
  get_real_velocity(): Vector3; get_position_delta(): Vector3;
}
export class Area3D extends CollisionObject3D {
  monitoring: boolean; monitorable: boolean;
  body_entered: Signal<[CollisionObject3D]>; body_exited: Signal<[CollisionObject3D]>; area_entered: Signal<[Area3D]>; area_exited: Signal<[Area3D]>;
  get_overlapping_bodies(): CollisionObject3D[]; get_overlapping_areas(): Area3D[];
  overlaps_body(body: CollisionObject3D): boolean; overlaps_area(area: Area3D): boolean;
}
