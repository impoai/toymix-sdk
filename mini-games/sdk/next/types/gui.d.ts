export type ControlIcon = CanvasImageSource | ImageTexture | ((ctx: CanvasRenderingContext2D, rect: Rect2, control: Control) => void);
export interface Theme {
  set_icon(name: string, type: string, value: ControlIcon): void;
  set_type_variation(type: string, base: string): void;
}
export interface Control {
  theme_type_variation: string;
  anchor_left: number;
  anchor_top: number;
  anchor_right: number;
  anchor_bottom: number;
  offset_left: number;
  offset_top: number;
  offset_right: number;
  offset_bottom: number;
  set_anchor(side: number, value: number, keep_offset?: boolean): void;
  set_offset(side: number, value: number): void;
  set_anchors_preset(preset: number, keep_offsets?: boolean): void;
  add_theme_icon_override(name: string, icon: ControlIcon): void;
  get_theme_icon(name: string): ControlIcon | undefined;
  remove_theme_override(name: string): void;
}
export interface Button {
  icon: ControlIcon | null;
  icon_size: Vector2;
  icon_gap: number;
}
export interface Label {
  get_minimum_size_for_width(width: number): Vector2;
}
export class FlowContainer extends Container {
  constructor(vertical?: boolean);
  vertical: boolean;
  alignment: number;
}
export class HFlowContainer extends FlowContainer { constructor(); }
export class VFlowContainer extends FlowContainer { constructor(); }
export class SafeAreaContainer extends MarginContainer {}
export class AspectRatioContainer extends Container { ratio: number; }
