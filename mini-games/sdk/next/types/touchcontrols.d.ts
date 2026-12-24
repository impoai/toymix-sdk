export class TouchScreenButton extends Button {
  constructor(action?: string, text?: string);
  action: string;
}
export class DualJoystick2D extends Control {
  control_scale: number;
  margin: number;
  left: VirtualJoystick2D;
  right: VirtualJoystick2D;
  readonly move_vector: Vector2;
  readonly aim_vector: Vector2;
  cancel(): void;
}
