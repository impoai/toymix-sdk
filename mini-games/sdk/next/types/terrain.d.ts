export interface TileDataOptions {
  collision?: boolean;
  walkable?: boolean;
  navigation_cost?: number;
  terrain_set?: number;
  terrain?: number;
  custom_data?: Record<string, unknown>;
}
export class TileData {
  constructor(values?: TileDataOptions);
  collision: boolean;
  walkable: boolean;
  navigation_cost: number;
  terrain_set: number;
  terrain: number;
  custom_data: Record<string, unknown>;
  get_custom_data(name: string): unknown;
}
export class TileMapPattern {
  set_cell(id: Vector2i, source: number, atlas?: Vector2i, alternative?: number): void;
  remove_cell(id: Vector2i): void;
  get_used_cells(): Vector2i[];
  get_cell_source_id(id: Vector2i): number;
  get_cell_atlas_coords(id: Vector2i): Vector2i;
  get_cell_alternative_tile(id: Vector2i): number;
  get_size(): Vector2i;
  is_empty(): boolean;
}
