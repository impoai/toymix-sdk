export type AudioCueNote = readonly [from_hz: number, to_hz: number, seconds: number, delay?: number, gain?: number, wave?: 'sine' | 'triangle' | 'square' | 'sawtooth'];
export interface AudioCueEnvelope {
  attack?: number;
  floor?: number;
  tail?: number;
}
export interface AudioCueDefinition {
  notes: readonly AudioCueNote[];
  cooldown?: number;
  envelope?: AudioCueEnvelope;
}
export class AudioCueBank {
  constructor(host: ToymixAudioHost | null, cues: Record<string, readonly AudioCueNote[] | AudioCueDefinition>, options?: {
    cooldown?: number;
    max_voices?: number;
    enabled?: () => boolean;
    owns_context?: boolean;
  });
  readonly supported: boolean;
  readonly active_voices: number;
  readonly muted: boolean;
  readonly paused: boolean;
  readonly disposed: boolean;
  has(name: string): boolean;
  touch(): Promise<boolean>;
  play(name: string): boolean;
  set_muted(muted: boolean): void;
  stop(): void;
  pause(): void;
  resume(): Promise<boolean>;
  dispose(): void;
}
