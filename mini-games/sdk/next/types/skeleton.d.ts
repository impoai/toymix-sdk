export type BoneReference2D = Bone2D | number | string;
export class Bone2D extends Node2D {
  constructor(game?: unknown);
  rest: Transform2D;
  length: number;
  get_skeleton(): Skeleton2D | null;
  get_index_in_skeleton(): number;
  apply_rest(): void;
  get_pose(): Transform2D;
  set_pose(pose: Transform2D): void;
  get_endpoint(): Vector2;
}
export class Skeleton2D extends Node2D {
  constructor(game?: unknown);
  pose_changed: Signal<[]>;
  get_bones(): Bone2D[];
  get_bone_count(): number;
  get_bone(index: number): Bone2D;
  find_bone(name: string): number;
  capture_rest(): void;
  reset_pose(): void;
  get_pose(): Transform2D[];
  set_pose(poses: Transform2D[], weight?: number): void;
  get_bone_global_rest(bone: BoneReference2D): Transform2D;
  get_bone_global_pose(bone: BoneReference2D): Transform2D;
  add_modification(modification: SkeletonModification2DTwoBoneIK): void;
  remove_modification(modification: SkeletonModification2DTwoBoneIK): void;
}
export class SkeletonModification2DTwoBoneIK {
  constructor(root?: BoneReference2D | null, tip?: BoneReference2D | null, target?: Vector2 | Node2D);
  root_bone: BoneReference2D | null;
  tip_bone: BoneReference2D | null;
  target: Vector2 | Node2D;
  flip_bend_direction: boolean;
  strength: number;
  enabled: boolean;
  execute(skeleton: Skeleton2D, dt?: number): boolean;
}
