export interface ToymixAudioHost {
  createWebAudioContext?(): AudioContext | undefined;
  onTouchStart?(callback: (...args: unknown[]) => void): void | (() => void);
  offTouchStart?(callback: (...args: unknown[]) => void): void;
  onTouchEnd?(callback: (...args: unknown[]) => void): void | (() => void);
  offTouchEnd?(callback: (...args: unknown[]) => void): void;
  onHide?(callback: () => void): void | (() => void);
  offHide?(callback: () => void): void;
  onShow?(callback: () => void): void | (() => void);
  offShow?(callback: () => void): void;
  onAudioInterruptionBegin?(callback: () => void): void | (() => void);
  offAudioInterruptionBegin?(callback: () => void): void;
  onAudioInterruptionEnd?(callback: () => void): void | (() => void);
  offAudioInterruptionEnd?(callback: () => void): void;
}
export class AudioEffectFilter {
  constructor(options?: {type?: 'lowpass' | 'highpass' | 'bandpass' | 'notch'; frequency?: number; q?: number});
  type: string; frequency: number; q: number;
}
export class AudioEffectCompressor {
  constructor(options?: {threshold?: number; ratio?: number; attack?: number; release?: number; knee?: number});
  threshold: number; ratio: number; attack: number; release: number; knee: number;
}
export class AudioEffectDelay {
  constructor(options?: {seconds?: number; feedback?: number; wet?: number});
  seconds: number; feedback: number; wet: number;
}
export interface ToymixAudioVoice {
  readonly active: boolean;
  readonly when: number;
  readonly priority: number;
  stop(): void;
  set_spatial(pan: number, gain: number, volume_db?: number): void;
}
export class AudioMixer {
  constructor(host?: ToymixAudioHost | null, options?: {max_voices?: number; min_interval?: number});
  readonly supported: boolean;
  readonly context: AudioContext | null;
  readonly current_time: number;
  readonly active_voices: number;
  readonly suspended: boolean;
  readonly disposed: boolean;
  readonly generation: number;
  state_changed: Signal<[string]>;
  unlock(): Promise<boolean>;
  suspend(): void;
  resume(): void;
  create_bus(name: string, parent?: string): string;
  has_bus(name: string): boolean;
  set_bus_volume_db(name: string, db: number): void;
  get_bus_volume_db(name: string): number;
  set_bus_mute(name: string, mute: boolean): void;
  is_bus_muted(name: string): boolean;
  add_bus_effect(name: string, effect: AudioEffectFilter | AudioEffectCompressor | AudioEffectDelay): void;
  clear_bus_effects(name: string): void;
  decode(bytes: ArrayBuffer): Promise<AudioBuffer | null>;
  play_buffer(buffer: AudioBuffer | null, options?: {
    bus?: string; volume_db?: number; pitch_scale?: number; when?: number; offset?: number;
    loop?: boolean; priority?: number; pan?: number; gain?: number; rate_key?: object | null;
    onended?: (() => void) | null;
  }): ToymixAudioVoice | null;
  dispose(): void;
}
