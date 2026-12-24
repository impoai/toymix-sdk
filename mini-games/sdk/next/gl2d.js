'use strict';
const { CanvasMaterial2D } = require('./material2d');

function dimension(value) {
  if (!(Number.isFinite(value) && value > 0)) throw RangeError('Invalid render size');
  return Math.max(1, Math.ceil(value));
}
function createSurface(host, width, height, type = '2d') {
  try {
    const canvas = host?.createOffscreenCanvas?.({ width, height, type });
    if (!canvas) return null;
    canvas.width = width;
    canvas.height = height;
    return canvas;
  } catch { return null; }
}
class GL2DRenderer {
  constructor(host, options = {}) {
    this.host = host;
    this.max_pixels = Math.min(4194304, Math.max(1, Math.trunc(options.max_pixels) || 1048576));
    this.max_programs = Math.min(16, Math.max(1, Math.trunc(options.max_programs) || 8));
    this.render_scale = Math.min(2, Math.max(0.25, options.render_scale || 1));
    this.width = dimension(options.width ?? 360);
    this.height = dimension(options.height ?? 480);
    this.backend = 'canvas';
    this.fallback_reason = 'uninitialized';
    this._programs = new Map();
    this._disposed = false;
    this._lost = false;
    this._onLost = (event) => { event.preventDefault?.(); this._lost = true; this.backend = 'canvas'; this.fallback_reason = 'context-lost'; };
    this._onRestore = () => { this._lost = false; this._releaseGL(); this._initialize(); };
    if (options.force_canvas) this.fallback_reason = 'forced-canvas';
    else this._initialize();
  }
  _initialize() {
    if (this._disposed) return;
    for (const type of ['webgl2', 'webgl']) {
      const canvas = createSurface(this.host, 1, 1, type);
      let gl = null;
      try {
        gl = canvas?.getContext(type, { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
        if (!gl || typeof gl.createShader !== 'function') continue;
        this.gl = gl;
        this.canvas = canvas;
        this._webgl2 = type === 'webgl2';
        this._texture = gl.createTexture();
        this._buffer = gl.createBuffer();
        if (!this._texture || !this._buffer) throw Error('GPU allocation failed');
        gl.bindBuffer(gl.ARRAY_BUFFER, this._buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        canvas.addEventListener?.('webglcontextlost', this._onLost, false);
        canvas.addEventListener?.('webglcontextrestored', this._onRestore, false);
        this.backend = type;
        this.fallback_reason = '';
        return;
      } catch {
        this._releaseGL();
      }
    }
    this.backend = 'canvas';
    this.fallback_reason = 'webgl-unavailable';
  }
  resize(width, height) {
    this.width = dimension(width);
    this.height = dimension(height);
  }
  _program(shader) {
    const gl = this.gl;
    const sources = shader.sources(this._webgl2);
    const key = sources.vertex + sources.fragment;
    if (this._programs.has(key)) return this._programs.get(key);
    const shaders = [], program = gl.createProgram();
    if (!program) throw Error('Program allocation failed');
    try {
      for (const [type, source] of [[gl.VERTEX_SHADER, sources.vertex], [gl.FRAGMENT_SHADER, sources.fragment]]) {
        const stage = gl.createShader(type);
        if (!stage) throw Error('Shader allocation failed');
        shaders.push(stage);
        gl.shaderSource(stage, source);
        gl.compileShader(stage);
        if (!gl.getShaderParameter(stage, gl.COMPILE_STATUS)) throw Error('Shader compilation failed: ' + (gl.getShaderInfoLog(stage) || 'unknown'));
        gl.attachShader(program, stage);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Shader link failed');
      const uniforms = {};
      for (const name of ['texture', 'resolution', 'time', 'amount', 'speed', 'radius', 'color'])
        uniforms[name] = gl.getUniformLocation(program, 'u_' + name);
      const value = { program, uniforms, position: gl.getAttribLocation(program, 'a_position') };
      if (this._programs.size >= this.max_programs) {
        const oldest = this._programs.keys().next().value;
        gl.deleteProgram(this._programs.get(oldest).program);
        this._programs.delete(oldest);
      }
      this._programs.set(key, value);
      return value;
    } catch (error) {
      gl.deleteProgram(program);
      throw error;
    } finally {
      for (const stage of shaders) gl.deleteShader(stage);
    }
  }
  _size(source) {
    const w = dimension(source.width), h = dimension(source.height);
    const scale = Math.min(this.render_scale, 2048 / Math.max(w, h), Math.sqrt(this.max_pixels / (w * h)));
    return [Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale))];
  }
  render(source, destination, material = new CanvasMaterial2D('none'), options = {}) {
    if (this._disposed) throw Error('Renderer is disposed');
    if (!source || !destination?.drawImage || !(material instanceof CanvasMaterial2D)) throw TypeError('Invalid material pass');
    const [w, h] = this._size(source);
    const uniforms = material.get_uniforms();
    const time = options.reduced_motion ? 0 : Number.isFinite(options.time) ? options.time : 0;
    if (this.gl && !this._lost && !this.gl.isContextLost?.()) {
      try {
        const gl = this.gl, data = this._program(material.shader);
        if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(data.program);
        gl.bindBuffer(gl.ARRAY_BUFFER, this._buffer);
        gl.enableVertexAttribArray(data.position);
        gl.vertexAttribPointer(data.position, 2, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this._texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        let upload = source;
        if (source.width !== w || source.height !== h) {
          if (!this._upload) this._upload = createSurface(this.host, w, h);
          const staging = this._upload?.getContext('2d');
          if (!staging) throw Error('GPU staging canvas unavailable');
          if (this._upload.width !== w || this._upload.height !== h) { this._upload.width = w; this._upload.height = h; }
          staging.setTransform(1, 0, 0, 1, 0, 0); staging.clearRect(0, 0, w, h);
          staging.drawImage(source, 0, 0, w, h); upload = this._upload;
        }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, upload);
        gl.uniform1i(data.uniforms.texture, 0);
        gl.uniform2f(data.uniforms.resolution, source.width, source.height);
        gl.uniform1f(data.uniforms.time, time);
        gl.uniform1f(data.uniforms.amount, options.reduced_motion && ['fire', 'ripple'].includes(material.preset) ? 0 : uniforms.amount);
        gl.uniform1f(data.uniforms.speed, uniforms.speed);
        gl.uniform1f(data.uniforms.radius, uniforms.radius);
        gl.uniform4fv(data.uniforms.color, uniforms.color);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (gl.isContextLost?.()) throw Error('GPU context lost during pass');
        if (gl.getError() !== gl.NO_ERROR) throw Error('GPU texture or draw failed');
        destination.drawImage(this.canvas, 0, 0, this.width, this.height);
        this.backend = this._webgl2 ? 'webgl2' : 'webgl';
        this.fallback_reason = '';
        return true;
      } catch (error) {
        this.fallback_reason = String(error.message || error).slice(0, 240);
        this._releaseGL();
      }
    } else if (this.gl) {
      this._lost = true;
      this.fallback_reason = 'context-lost';
    }
    this.backend = 'canvas';
    this._fallback(source, destination, material, { ...options, time }, w, h);
    return false;
  }
  _fallback(source, ctx, material, options, w, h) {
    const p = material.get_uniforms(), preset = material.preset;
    const motion = !options.reduced_motion;
    ctx.save();
    try {
      ctx.beginPath(); ctx.rect(0, 0, this.width, this.height); ctx.clip();
      if (preset === 'ripple' && motion && p.amount) {
        const rows = Math.min(64, source.height);
        for (let i = 0; i < rows; i++) {
          const top = i * source.height / rows, bottom = (i + 1) * source.height / rows;
          const offset = Math.sin(i * 0.8 - options.time * p.speed * 5) * p.amount * this.width * 0.008;
          ctx.drawImage(source, 0, top, source.width, bottom - top, offset, top / source.height * this.height, this.width, (bottom - top) / source.height * this.height + 0.5);
        }
        return;
      }
      if (!['flash', 'fire', 'ice', 'outline', 'glow'].includes(preset) || !p.amount || preset === 'fire' && !motion) {
        ctx.drawImage(source, 0, 0, this.width, this.height);
        return;
      }
      if (!this._scratch) this._scratch = createSurface(this.host, w, h);
      const scratch = this._scratch, layer = scratch?.getContext('2d');
      if (!layer) { ctx.drawImage(source, 0, 0, this.width, this.height); return; }
      if (scratch.width !== w || scratch.height !== h) { scratch.width = w; scratch.height = h; }
      layer.setTransform(1, 0, 0, 1, 0, 0);
      layer.globalCompositeOperation = 'source-over'; layer.globalAlpha = 1;
      layer.clearRect(0, 0, w, h);
      layer.drawImage(source, 0, 0, w, h);
      layer.globalCompositeOperation = 'source-in';
      const color = p.color.map((n) => Math.min(1, Math.max(0, n)));
      layer.fillStyle = preset === 'ice' ? '#9de5ff' : preset === 'fire' ? '#ff802e'
        : 'rgba(' + color.slice(0, 3).map((n) => Math.round(n * 255)).join(',') + ',' + color[3] + ')';
      layer.fillRect(0, 0, w, h);
      layer.globalCompositeOperation = 'source-over';
      if (preset === 'outline' || preset === 'glow') {
        const opacity = ctx.globalAlpha;
        ctx.globalAlpha = opacity * p.amount * (preset === 'glow' ? 0.24 : 1);
        const radius = p.radius * this.width / source.width;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          ctx.drawImage(scratch, Math.cos(a) * radius, Math.sin(a) * radius, this.width, this.height);
        }
        ctx.globalAlpha = opacity;
        ctx.drawImage(source, 0, 0, this.width, this.height);
      } else {
        ctx.drawImage(source, 0, 0, this.width, this.height);
        ctx.globalAlpha *= p.amount * (preset === 'flash' ? 1 : 0.45);
        ctx.drawImage(scratch, 0, 0, this.width, this.height);
      }
    } finally { ctx.restore(); }
  }
  _releaseGL() {
    const gl = this.gl;
    this.canvas?.removeEventListener?.('webglcontextlost', this._onLost, false);
    this.canvas?.removeEventListener?.('webglcontextrestored', this._onRestore, false);
    if (gl) {
      for (const data of this._programs.values()) gl.deleteProgram(data.program);
      if (this._texture) gl.deleteTexture(this._texture);
      if (this._buffer) gl.deleteBuffer(this._buffer);
    }
    if (this.canvas) { this.canvas.width = 1; this.canvas.height = 1; }
    this._programs.clear(); this.gl = null; this.canvas = null;
    this._texture = null; this._buffer = null;
  }
  restore() {
    if (this._disposed) return false;
    this._releaseGL(); this._lost = false; this._initialize();
    return this.backend !== 'canvas';
  }
  dispose() {
    if (this._disposed) return;
    this._releaseGL();
    for (const canvas of [this._scratch, this._upload]) if (canvas) { canvas.width = 1; canvas.height = 1; }
    this._scratch = this._upload = null; this.host = null; this._disposed = true;
    this.backend = 'canvas'; this.fallback_reason = 'disposed';
  }
}
module.exports = { GL2DRenderer };
