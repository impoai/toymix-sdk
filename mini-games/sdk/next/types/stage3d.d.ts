export interface StandardMaterial3D {
  albedo_texture: any | null;
  roughness: number;
  metallic: number;
  emission: Color | string;
  alpha_mode: 'OPAQUE' | 'MASK' | 'BLEND';
  alpha_cutoff: number;
}
export interface MeshInstance3D {
  cast_shadow: boolean;
  receive_shadow: boolean;
}
export interface Stage3D {
  max_triangles: number;
  renderer_mode: 'auto' | 'gpu' | 'canvas';
  readonly gpu_available: boolean;
  readonly last_frame_backend: 'webgl2' | 'canvas' | null;
  readonly gpu_error: string | null;
  shadows_enabled: boolean;
  shadow_extent: number;
  shadow_resolution: 256 | 512 | 1024 | 2048;
  shadow_bias: number;
  shadow_center: Vector3;
  create_gpu_surface: (width: number, height: number) => any;
  retry_gpu(): void;
  dispose(): void;
}
