export interface SceneTree<T extends Node = Node> {
  down(x: number, y: number, index?: number | string): void;
  move(x: number, y: number, index?: number | string): void;
  up(x: number, y: number, index?: number | string): void;
  cancel_touch(index?: number | string): void;
  claim_touch(index: number | string, owner: Node): boolean;
  release_touch(index: number | string, owner: Node): void;
  get_touch_owner(index: number | string): Node | null;
  resize(viewport: Partial<GameViewport> & Pick<GameViewport, 'width' | 'height'>, layer: ToymixArt | null): void;
  get_safe_rect(): Rect2;
  safe_area: Rect2 | null;
}
export interface GameViewport {
  safeArea?: { left?: number; top?: number; right?: number; bottom?: number; x?: number; y?: number; width?: number; height?: number };
}
