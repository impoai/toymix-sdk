export type PainterFill2D = PaintColor | CanvasGradient | CanvasPattern;
export type PainterGradientStop2D = PaintColor | { offset: number; color: PaintColor };
export type PainterSurface2D = PainterFill2D | readonly PainterGradientStop2D[];
export type PainterShape2D = 'round' | 'bevel' | 'rect';
export interface PainterTextStyle2D {
  color?: PainterFill2D;
  family?: string;
  serif_family?: string;
  max_width?: number;
  weight?: number;
  outline_color?: PainterFill2D;
  outline_width?: number;
  outline_offset_y?: number;
}
export interface PainterPanelLayer2D {
  x?: number;
  y?: number;
  fill?: PainterSurface2D | null;
  stroke?: PainterFill2D | null;
  width?: number;
}
export interface PainterPanelStyle2D {
  shape?: PainterShape2D;
  radius?: number;
  fill?: PainterSurface2D | null;
  active_fill?: PainterSurface2D | null;
  stroke?: PainterFill2D | null;
  width?: number;
  shadow?: PainterPanelLayer2D;
  inner?: PainterPanelLayer2D & { radius_offset?: number };
}
export interface PainterButtonStyle2D {
  panel?: string;
  radius?: number;
  active?: boolean;
  inset?: number;
  face_radius?: number;
  shape?: PainterShape2D;
  fill?: PainterSurface2D | null;
  press_x?: number;
  press_y?: number;
  text_color?: PainterFill2D;
  text_inset?: number;
  text_outline?: number | PainterFill2D;
  decorate?: (painter: CanvasPainter2D, x: number, y: number, width: number, height: number) => void;
}
export interface PainterPattern2D {
  spacing_x?: number;
  spacing_y?: number;
  stagger?: number;
  radii?: readonly number[];
  offset_y?: number;
  start_angle?: number;
  end_angle?: number;
  line_width?: number;
  overdraw_left?: number;
  overdraw_right?: number;
  overdraw_bottom?: number;
}
export interface PainterTheme2D {
  palette?: Readonly<Record<string, PainterFill2D>>;
  text?: PainterTextStyle2D;
  star?: { points?: number; inner_ratio?: number };
  pattern?: PainterPattern2D;
  panels?: Readonly<Record<string, PainterPanelStyle2D>>;
  rim?: string;
  button?: PainterButtonStyle2D;
  buttons?: Readonly<Record<string, PainterButtonStyle2D>>;
}
export class CanvasPainter2D {
  constructor(context: Graphics2DContext, theme?: PainterTheme2D);
  c: Graphics2DContext | null;
  readonly theme: Readonly<PainterTheme2D> | null;
  readonly palette: Readonly<Record<string, PainterFill2D>> | null;
  set_theme(theme?: PainterTheme2D): this;
  color(value: PainterFill2D): Fill;
  block(x: number, y: number, width: number, height: number, fill: PainterFill2D): void;
  line(x: number, y: number, endX: number, endY: number, color: PainterFill2D, width?: number): void;
  oval(x: number, y: number, radiusX: number, radiusY: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, width?: number): void;
  poly(points: readonly number[], fill?: PainterFill2D | null, stroke?: PainterFill2D | null, width?: number): void;
  box(x: number, y: number, width: number, height: number, radius: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, strokeWidth?: number): void;
  bevel(x: number, y: number, width: number, height: number, radius: number, fill?: PainterFill2D | null, stroke?: PainterFill2D | null, strokeWidth?: number): void;
  linear_gradient(x: number, y: number, endX: number, endY: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  radial_gradient(x: number, y: number, radius: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  grad(y: number, height: number, stops: readonly PainterGradientStop2D[]): CanvasGradient;
  halo(x: number, y: number, radius: number, color: PaintColor): void;
  text(value: string | number, x: number, y: number, size?: number, color?: PainterFill2D, max?: number, outline?: number | PainterFill2D, align?: CanvasTextAlign, weight?: number, serif?: boolean): void;
  gem(x: number, y: number, radius: number, color: PainterFill2D, edge?: PainterFill2D | null): void;
  star(x: number, y: number, radius: number, color: PainterFill2D, points?: number, inner?: number): void;
  pattern(x: number, y: number, width: number, height: number, color: PainterFill2D, options?: PainterPattern2D): void;
  panel(x: number, y: number, width: number, height: number, style?: string | PainterPanelStyle2D, radius?: number, active?: boolean): void;
  rim(x: number, y: number, width: number, height: number, radius: number, active?: boolean): void;
  button(x: number, y: number, width: number, height: number, label?: string | number | null, skin?: string, pressed?: boolean, size?: number): void;
  arrow(x: number, y: number, scale?: number, direction?: number, color?: PainterFill2D): void;
  dispose(): void;
}
