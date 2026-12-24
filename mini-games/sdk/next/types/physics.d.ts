export interface RigidBody2D {
  inertia: number;
  center_of_mass: Vector2;
  constant_torque: number;
  can_sleep: boolean;
  continuous_cd: boolean;
  sleeping_state_changed: Signal<[]>;
  get_inertia(): number;
  wake_up(): void;
  apply_impulse(value: Vector2, position?: Vector2): void;
  apply_torque_impulse(value: number): void;
  apply_force(value: Vector2, position?: Vector2): void;
  apply_torque(value: number): void;
  add_constant_force(value: Vector2, position?: Vector2): void;
  add_constant_torque(value: number): void;
  get_contact_count(): number;
}
export class PhysicsWorld2D {
  static for_node(node: Node): PhysicsWorld2D;
  gravity: Vector2;
  velocity_iterations: number;
  position_iterations: number;
  max_substeps: number;
  max_step: number;
  max_ccd_events: number;
  max_bodies: number;
  max_pairs: number;
  max_contacts: number;
  max_joints: number;
  contact_slop: number;
  max_correction: number;
  bounce_threshold: number;
  sleep_linear_threshold: number;
  sleep_angular_threshold: number;
  sleep_time: number;
  readonly stats: {
    bodies: number;
    pairs: number;
    contacts: number;
    ccd_events: number;
    dropped_time: number;
  };
  intersect_ray(query: PhysicsRayQueryParameters2D): {
    collider?: CollisionObject2D;
    position?: Vector2;
    normal?: Vector2;
    shape?: number;
    time?: number;
  };
  intersect_point(
    query: PhysicsPointQueryParameters2D,
    max_results?: number,
  ): {
    collider: CollisionObject2D;
    position: Vector2;
    normal: Vector2;
    shape: number;
    time: number;
  }[];
}
