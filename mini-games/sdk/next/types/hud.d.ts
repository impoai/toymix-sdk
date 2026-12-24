export interface SkillOptions {
  id: string;
  action?: string;
  text?: string;
  icon?: ControlIcon | null;
}
export class SkillButton extends TouchScreenButton {
  constructor(options?: SkillOptions);
  skill_id: string;
  cooldown_remaining: number;
  cooldown_total: number;
  set_cooldown(remaining: number, total?: number): void;
  set_available(available: boolean): void;
}
export class SkillBar extends HFlowContainer {
  activated: Signal<[string]>;
  add_skill(options: SkillOptions): SkillButton;
  get_skill(id: string): SkillButton | null;
  set_input_enabled(enabled: boolean): void;
}
export class AdaptiveHUD extends Control {
  ui_scale: number;
  margin: number;
  controls: DualJoystick2D;
  status: HFlowContainer;
  skills: SkillBar;
  _layout(): void;
  set_input_enabled(enabled: boolean): void;
}
