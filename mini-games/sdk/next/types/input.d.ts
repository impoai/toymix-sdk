export interface Input {
  action_press(name: string, strength?: number, source?: unknown): void;
  action_release(name: string, source?: unknown): void;
  release_source(source: unknown): void;
}
