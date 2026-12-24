export interface AudioByteLoader {
  load_bytes(path: string): Promise<ArrayBuffer>;
}
export class AudioSample {
  constructor(buffer?: AudioBuffer | null);
  static load(loader: AudioByteLoader, path: string, mixer: AudioMixer): Promise<AudioSample>;
  static from_pcm(mixer: AudioMixer, channels: Float32Array[], sample_rate?: number): AudioSample;
  readonly buffer: AudioBuffer | null;
  readonly disposed: boolean;
  get_length(): number;
  dispose(): void;
}
export class AudioMusic {
  constructor(loader: AudioByteLoader, chunks: {path: string; duration: number}[], options?: {loop?: boolean});
  loop: boolean;
  readonly disposed: boolean;
  get_length(): number;
  locate(seconds: number): {index: number; offset: number};
  load_chunk(index: number, mixer: AudioMixer): Promise<AudioBuffer | null>;
  release_cache(): void;
  dispose(): void;
}
export interface AudioPlayerProperties {
  mixer: AudioMixer | null;
  bus: string;
  volume_db: number;
  priority: number;
  max_polyphony: number;
  loop: boolean;
  audio_channel: 'effects' | 'music';
  failed: Signal<[unknown]>;
  dispose(): void;
}
export interface AudioStreamPlayer extends AudioPlayerProperties {}
export class AudioStreamPlayer2D extends Node2D implements AudioPlayerProperties {
  constructor(mixer?: AudioMixer | null);
  mixer: AudioMixer | null;
  stream: ToneSequence | AudioSample | AudioMusic | null;
  bus: string; volume_db: number; priority: number; max_polyphony: number; loop: boolean;
  audio_channel: 'effects' | 'music';
  pitch_scale: number; playing: boolean; stream_paused: boolean;
  listener_position: Vector2; max_distance: number; attenuation: number; pan_range: number;
  finished: Signal; failed: Signal<[unknown]>;
  play(from_position?: number): void;
  stop(): void;
  seek(seconds: number): void;
  get_playback_position(): number;
  dispose(): void;
}
export class BeatClock {
  constructor(options?: {bpm?: number; beats_per_bar?: number});
  bpm: number; beats_per_bar: number;
  running: boolean; seconds: number;
  beat: Signal<[index: number, seconds: number, bar: number]>;
  start(seconds?: number): void;
  stop(): void;
  seek(seconds: number): void;
  time_at_beat(index: number): number;
  get_phase(): number;
  quantize(seconds: number, subdivision?: number): number;
  advance(delta: number): void;
  dispose(): void;
}
