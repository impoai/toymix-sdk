export class Shape3D {}
export class SphereShape3D extends Shape3D { constructor(radius?: number); radius: number; }
export class BoxShape3D extends Shape3D { constructor(size?: Vector3); size: Vector3; }
export class CapsuleShape3D extends Shape3D { constructor(radius?: number, height?: number); radius: number; height: number; }
export class WorldBoundaryShape3D extends Shape3D { constructor(normal?: Vector3, d?: number); normal: Vector3; d: number; }
