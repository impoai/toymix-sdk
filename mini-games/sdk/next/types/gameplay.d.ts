export class FixedStepClock {
  constructor(step?: number, max_steps?: number);
  step: number;
  max_steps: number;
  remainder: number;
  advance(dt: number, update: (step: number) => boolean | void): number;
  reset(): void;
}
export interface CampaignWin { stage: number; score: number; }
export class CampaignProgress {
  constructor(count: number, saved?: unknown);
  count: number;
  wins: CampaignWin[];
  readonly complete: boolean;
  readonly stage: number;
  readonly score: number;
  clear(stage: number, score: number): boolean;
  snapshot(): CampaignWin[];
}
export class RoundScore {
  constructor(submit: (score: number) => void);
  score: number;
  finished: boolean;
  set(score: number): number;
  finish(): boolean;
}
