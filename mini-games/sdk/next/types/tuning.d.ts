export interface TuningRange {
  min: number;
  max: number;
  step: number;
  rounding?: boolean;
}
export function read_tuning<T extends Record<string, number>>(
  source: unknown,
  defaults: T,
  schema: { readonly [K in keyof T]: TuningRange },
): { -readonly [K in keyof T]: number };
