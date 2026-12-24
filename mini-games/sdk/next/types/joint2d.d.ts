export class Joint2D extends Node2D {
  constructor(body_a?: PhysicsBody2D | null, body_b?: PhysicsBody2D | null);
  body_a: PhysicsBody2D | null;
  body_b: PhysicsBody2D | null;
  enabled: boolean;
  disable_collision: boolean;
}
export class PinJoint2D extends Joint2D {
  constructor(a?: PhysicsBody2D | null, b?: PhysicsBody2D | null, anchor?: Vector2);
  anchor_a: Vector2;
  anchor_b: Vector2;
  reference_angle: number;
  angular_limit_enabled: boolean;
  angular_limit_lower: number;
  angular_limit_upper: number;
  motor_enabled: boolean;
  motor_target_velocity: number;
  motor_max_torque: number;
}
export class DampedSpringJoint2D extends Joint2D {
  constructor(a?: PhysicsBody2D | null, b?: PhysicsBody2D | null, anchor_a?: Vector2, anchor_b?: Vector2);
  anchor_a: Vector2;
  anchor_b: Vector2;
  rest_length: number;
  stiffness: number;
  damping: number;
}
export class RopeJoint2D extends Joint2D {
  constructor(
    a?: PhysicsBody2D | null,
    b?: PhysicsBody2D | null,
    anchor_a?: Vector2,
    anchor_b?: Vector2,
    length?: number,
  );
  anchor_a: Vector2;
  anchor_b: Vector2;
  length: number;
}
export class GrooveJoint2D extends Joint2D {
  constructor(
    a?: PhysicsBody2D | null,
    b?: PhysicsBody2D | null,
    start?: Vector2,
    end?: Vector2,
    anchor_b?: Vector2,
  );
  groove_start: Vector2;
  groove_end: Vector2;
  anchor_b: Vector2;
}
