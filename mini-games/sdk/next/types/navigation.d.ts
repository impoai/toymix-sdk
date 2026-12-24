export class NavigationMap2D {
  constructor(region?: Rect2i, cell_size?: Vector2, offset?: Vector2);
  readonly grid: AStarGrid2D;
  readonly version: number;
  changed: Signal<[number]>;
  world_to_map(p: Vector2): Vector2i;
  map_to_world(id: Vector2i): Vector2;
  is_walkable(id: Vector2i): boolean;
  set_cell(id: Vector2i, data?: { walkable?: boolean; cost?: number }): void;
  set_obstacle(key: unknown, cells: Vector2i[]): void;
  remove_obstacle(key: unknown): void;
  get_path(from: Vector2, to: Vector2): Vector2[];
  is_segment_walkable(from: Vector2, to: Vector2): boolean;
}
export class NavigationAgent2D extends Node {
  constructor(map?: NavigationMap2D | null);
  navigation_map: NavigationMap2D | null;
  target_position: Vector2;
  radius: number;
  max_speed: number;
  neighbor_distance: number;
  max_neighbors: number;
  time_horizon: number;
  path_desired_distance: number;
  target_desired_distance: number;
  avoidance_enabled: boolean;
  path_changed: Signal<[]>;
  target_reached: Signal<[]>;
  velocity_computed: Signal<[Vector2]>;
  get_agent_position(): Vector2;
  get_next_path_position(): Vector2;
  get_current_navigation_path(): Vector2[];
  is_navigation_finished(): boolean;
  is_target_reached(): boolean;
  is_target_reachable(): boolean;
  get_desired_velocity(): Vector2;
  set_velocity(velocity: Vector2): void;
  get_safe_velocity(): Vector2;
}
