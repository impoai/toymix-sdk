'use strict';
const { Shader2D } = require('./shader2d');
const { Color } = require('./color');

const defaults = Object.freeze({ amount: 1, speed: 1, radius: 3, color: '#ffffff' });
class CanvasMaterial2D {
  constructor(preset = 'glow', parameters = {}) {
    this.shader = Shader2D.preset(preset);
    this._parameters = { ...defaults };
    for (const [name, value] of Object.entries(parameters)) this.set_shader_parameter(name, value);
  }
  get preset() {
    return this.shader.fallback;
  }
  set_shader_parameter(name, value) {
    if (!Object.hasOwn(defaults, name)) throw RangeError('Unknown material parameter ' + name);
    if (name === 'color') {
      const c = value instanceof Color ? value : Color.from_string(value, null);
      if (!c || ![c.r, c.g, c.b, c.a].every(Number.isFinite)) throw TypeError('Invalid material color');
      this._parameters.color = new Color(c);
    } else {
      if (!Number.isFinite(value)) throw TypeError('Expected a finite material parameter');
      const max = name === 'radius' ? 32 : name === 'speed' ? 8 : 1;
      this._parameters[name] = Math.min(max, Math.max(0, value));
    }
    return this;
  }
  get_shader_parameter(name) {
    if (!Object.hasOwn(defaults, name)) throw RangeError('Unknown material parameter ' + name);
    const value = this._parameters[name];
    return value instanceof Color ? new Color(value) : value;
  }
  get_uniforms() {
    const color = this._parameters.color;
    const c = color instanceof Color ? color : Color.from_string(color, Color.WHITE);
    return { ...this._parameters, color: [c.r, c.g, c.b, c.a] };
  }
}
module.exports = { CanvasMaterial2D };
