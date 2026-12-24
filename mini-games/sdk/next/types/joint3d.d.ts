export class Joint3D extends Node {
  constructor(body_a: PhysicsBody3D, body_b?: PhysicsBody3D | null);
  body_a: PhysicsBody3D; body_b: PhysicsBody3D | null; world: PhysicsWorld3D | null;
  local_anchor_a: Vector3; local_anchor_b: Vector3; world_anchor: Vector3;
  exclude_nodes_from_collision: boolean; enabled: boolean; bias: number; max_force: number;
  break_force: number; broken: Signal;
}
export class PinJoint3D extends Joint3D {}
export class DistanceJoint3D extends Joint3D { length: number; min_length: number; max_length: number; stiffness: number; damping: number; }
export class HingeJoint3D extends PinJoint3D {
  local_axis_a: Vector3; local_axis_b: Vector3; world_axis: Vector3; world_reference: Vector3;
  limit_enabled: boolean; limit_lower: number; limit_upper: number;
  motor_enabled: boolean; motor_target_velocity: number; motor_max_torque: number;
  get_joint_angle(): number;
}
