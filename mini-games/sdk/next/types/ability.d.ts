export class Cooldown {
  constructor(seconds?: number);
  duration: number;
  time_left: number;
  readonly ready: boolean;
  readonly progress: number;
  changed: Signal;
  finished: Signal;
  use(): boolean;
  advance(dt: number): void;
  reset(): void;
  dispose(): void;
}
export class AbilityButton extends Button {
  constructor(text?: string, cooldown?: Cooldown | null);
  cooldown: Cooldown | null;
  activated: Signal;
  readonly cooldown_ratio: number;
  bind(cooldown: Cooldown): this;
  unbind(): void;
}
