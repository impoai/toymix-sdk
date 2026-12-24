'use strict';
const { Vector3 } = require('./spatial');

function positive(value, name) {
  if (!Number.isFinite(value) || value <= 0) throw RangeError(name + ' must be finite and positive');
  return value;
}
class Shape3D {}
class SphereShape3D extends Shape3D {
  constructor(radius = 0.5) {
    super();
    this.radius = positive(radius, 'radius');
  }
}
class BoxShape3D extends Shape3D {
  constructor(size = Vector3.ONE) {
    super();
    this.size = size.clone();
    for (const k of ['x', 'y', 'z']) positive(this.size[k], 'size');
  }
}
class CapsuleShape3D extends Shape3D {
  constructor(radius = 0.5, height = 2) {
    super();
    this.radius = positive(radius, 'radius');
    this.height = positive(height, 'height');
    if (height < radius * 2) throw RangeError('Capsule height includes both hemispheres');
  }
}
class WorldBoundaryShape3D extends Shape3D {
  constructor(normal = Vector3.UP, d = 0) {
    super();
    if (!normal.is_finite() || normal.length_squared() < 1e-12 || !Number.isFinite(d))
      throw RangeError('Expected a finite plane');
    const length = normal.length();
    this.normal = normal.div(length);
    this.d = d / length;
  }
}
module.exports = { Shape3D, SphereShape3D, BoxShape3D, CapsuleShape3D, WorldBoundaryShape3D };
