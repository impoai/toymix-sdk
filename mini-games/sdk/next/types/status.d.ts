export interface StatusEffectOptions {
  duration?: number;
  max_stacks?: number;
  policy?: 'refresh' | 'replace' | 'stack';
  interval?: number;
  modifiers?: Record<string, number>;
}
export class StatusEffect {
  constructor(id: string, options?: StatusEffectOptions);
  readonly id: string;
  readonly duration: number;
  readonly max_stacks: number;
  readonly policy: 'refresh' | 'replace' | 'stack';
  readonly interval: number;
  readonly modifiers: Readonly<Record<string, number>>;
}
export interface StatusEntry {
  effect: StatusEffect;
  source: unknown;
  stacks: number;
  left: number;
  until_tick: number;
}
export class StatusStack {
  effects: Map<string, StatusEntry>;
  changed: Signal;
  ticked: Signal;
  expired: Signal;
  add(effect: StatusEffect, source?: unknown): number;
  has(id: string): boolean;
  count(id: string): number;
  multiplier(stat: string): number;
  remove(id: string): boolean;
  advance(dt: number): void;
  clear(): void;
  dispose(): void;
}
