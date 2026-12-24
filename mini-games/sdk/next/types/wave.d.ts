export interface WaveSpawnEvent { at: number; [key: string]: unknown; }
export class WaveSpawner {
  spawned: Signal;
  completed: Signal;
  cleared: Signal;
  events: WaveSpawnEvent[];
  active: Set<unknown>;
  elapsed: number;
  cursor: number;
  exhausted: boolean;
  running: boolean;
  start(events: WaveSpawnEvent[]): void;
  track<T>(token: T): T;
  retire(token: unknown): void;
  advance(dt: number): void;
  reset(): void;
  dispose(): void;
}
