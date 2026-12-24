export class HealthComponent {
  constructor(maximum?: number, value?: number);
  maximum: number;
  value: number;
  readonly alive: boolean;
  readonly ratio: number;
  changed: Signal;
  damaged: Signal;
  depleted: Signal;
  damage(value: number, source?: unknown): number;
  heal(value: number): number;
  set_maximum(value: number, preserve_ratio?: boolean): void;
  reset(value?: number): void;
  dispose(): void;
}
export class HealthBar2D extends ProgressBar {
  constructor(health?: HealthComponent | null);
  health: HealthComponent | null;
  bind(health: HealthComponent): this;
  unbind(): void;
}
