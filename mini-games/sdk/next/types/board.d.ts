export interface TileMapLayer {
  changed: Signal<[Vector2i[]]>;
  version: number;
  set_tile_data(source: number, atlas: Vector2i, data: TileDataOptions, alternative?: number): void;
  get_cell_tile_data(id: Vector2i): TileData | null;
  define_terrain(
    set: number,
    terrain: number,
    variants: {
      mask: number;
      source: number;
      atlas: Vector2i;
      alternative?: number;
    }[],
  ): void;
  set_cells_terrain_connect(cells: Vector2i[], set: number, terrain: number): void;
  get_pattern(cells: Vector2i[]): TileMapPattern;
  set_pattern(origin: Vector2i, pattern: TileMapPattern): void;
  create_collision_body(): Node2D;
  sync_navigation(map: NavigationMap2D): () => void;
}
