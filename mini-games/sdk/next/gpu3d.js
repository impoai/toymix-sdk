'use strict';
const { Vector3, Basis, Transform3D } = require('./spatial');
const { Projection } = require('./projection');
const { Color } = require('./color');
const { meshArrays } = require('./mesh3d');

const vertexSource = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aColor;
uniform mat4 uModel, uViewProjection, uShadow;
uniform mat3 uNormal;
out vec3 vNormal, vWorld;
out vec2 vUV;
out vec4 vShadow, vColor;
void main(){
  vec4 world = uModel * vec4(aPosition,1.0);
  vWorld = world.xyz; vNormal = uNormal * aNormal; vUV = aUV;
  vShadow = uShadow * world; vColor = aColor;
  gl_Position = uViewProjection * world;
}`;
const fragmentSource = `#version 300 es
precision highp float;
in vec3 vNormal, vWorld;
in vec2 vUV;
in vec4 vShadow, vColor;
uniform vec4 uColor;
uniform vec3 uEmission, uLightDirection[4], uLightColor[4], uEye;
uniform float uAmbient, uRoughness, uMetallic, uAlphaCutoff, uShadowBias, uShadowTexel;
uniform int uLightCount, uTextureOn, uUnshaded, uShadowOn, uAlphaMode, uDepthPass;
uniform sampler2D uTexture, uShadowMap;
out vec4 outColor;
float visibility(vec3 n){
  vec3 p = vShadow.xyz / vShadow.w * 0.5 + 0.5;
  if(uShadowOn==0 || any(lessThan(p,vec3(0.0))) || any(greaterThan(p,vec3(1.0)))) return 1.0;
  float sum=0.0;
  float bias = uShadowBias * (1.0 + 2.0*(1.0-max(0.0,dot(n,uLightDirection[0]))));
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){
    float depth=texture(uShadowMap,p.xy+vec2(float(x),float(y))*uShadowTexel).r;
    sum += p.z-bias <= depth ? 1.0 : 0.0;
  }
  return sum/9.0;
}
void main(){
  vec4 texel = uTextureOn==1 ? texture(uTexture,vUV) : vec4(1.0);
  vec4 base = texel * uColor * vColor;
  if(uAlphaMode==1 && base.a<uAlphaCutoff) discard;
  if(uDepthPass==1){outColor=vec4(1.0);return;}
  if(uAlphaMode!=2) base.a=1.0;
  vec3 albedo=pow(max(base.rgb,vec3(0.0)),vec3(2.2));
  vec3 n=normalize(vNormal)*(gl_FrontFacing?1.0:-1.0);
  vec3 light=albedo*uAmbient;
  vec3 eye=normalize(uEye-vWorld);
  for(int i=0;i<4;i++){
    if(i>=uLightCount) break;
    float diffuse=max(0.0,dot(n,uLightDirection[i]));
    vec3 halfVector=normalize(uLightDirection[i]+eye);
    float exponent=mix(128.0,2.0,clamp(uRoughness,0.0,1.0));
    float specular=pow(max(0.0,dot(n,halfVector)),exponent)*diffuse*(1.0-uRoughness*0.7);
    float shadow=i==0?visibility(n):1.0;
    light+=(albedo*diffuse*(1.0-uMetallic)+mix(vec3(0.04),albedo,uMetallic)*specular)*uLightColor[i]*shadow;
  }
  if(uUnshaded==1) light=albedo;
  outColor=vec4(pow(max(light+uEmission,vec3(0.0)),vec3(1.0/2.2)),base.a);
}`;
function transformMatrix(t) {
  const { x, y, z } = t.basis, p = t.origin;
  return new Float32Array([x.x,x.y,x.z,0,y.x,y.y,y.z,0,z.x,z.y,z.z,0,p.x,p.y,p.z,1]);
}
function projectionMatrix(p) {
  return new Float32Array(['x','y','z','w'].flatMap(k => [p[k].x,p[k].y,p[k].z,p[k].w]));
}
function multiplyMatrix(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    for (let i = 0; i < 4; i++) out[c * 4 + r] += a[i * 4 + r] * b[c * 4 + i];
  return out;
}
class GPURenderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas?.getContext?.('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!this.gl || typeof this.gl.createVertexArray !== 'function') throw Error('WebGL2 unavailable');
    this.buffers = new Map(); this.textures = new Map(); this.uniforms = new Map();
    this.disposed = false; this.shadow_size = 0;
    try { this._initialize(); } catch (error) { this.dispose(); throw error; }
  }
  _initialize() {
    const gl = this.gl, shaders = [];
    try {
      for (const [kind, source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
        const shader = gl.createShader(kind); shaders.push(shader);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error('3D shader compilation failed');
      }
      this.program = gl.createProgram();
      for (const shader of shaders) gl.attachShader(this.program, shader);
      gl.linkProgram(this.program);
      if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) throw Error('3D shader linking failed');
    } finally { for (const shader of shaders) gl.deleteShader(shader); }
    this.white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.white);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }
  _uniform(name) {
    if (!this.uniforms.has(name)) this.uniforms.set(name, this.gl.getUniformLocation(this.program, name));
    return this.uniforms.get(name);
  }
  _mesh(node) {
    const gl = this.gl, mesh = node.mesh;
    if (mesh.disposed) return null;
    if (mesh.revision === undefined) mesh._faces();
    const key = String(mesh.revision ?? mesh._key) + '/' + node.face_colors.join('|');
    let record = this.buffers.get(node);
    if (record?.mesh === mesh && record.key === key) { record.used = true; return record; }
    const data = meshArrays(mesh), packed = new Float32Array(data.indices.length * 12);
    let cursor = 0;
    for (let i = 0; i < data.indices.length; i++) {
      const k = data.indices[i], face = data.face_indices?.[i] ?? Math.floor(i / 3);
      const color = new Color(node.face_colors[face] ?? '#ffffff');
      for (const value of [...data.positions.slice(k*3,k*3+3),...data.normals.slice(k*3,k*3+3),
        ...data.uvs.slice(k*2,k*2+2),color.r,color.g,color.b,color.a]) packed[cursor++] = value;
    }
    record = { mesh, key, count: data.indices.length, buffer: record?.buffer || gl.createBuffer(), vao: record?.vao || gl.createVertexArray(), used: true };
    this.buffers.set(node, record);
    gl.bindVertexArray(record.vao); gl.bindBuffer(gl.ARRAY_BUFFER, record.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.DYNAMIC_DRAW);
    for (const [slot,size,offset] of [[0,3,0],[1,3,12],[2,2,24],[3,4,32]]) {
      gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot,size,gl.FLOAT,false,48,offset);
    }
    return record;
  }
  _texture(image) {
    const gl = this.gl;
    if (!image) return this.white;
    if (!image.width || !image.height || image.width > 4096 || image.height > 4096 || image.width*image.height > 4194304)
      throw RangeError('3D texture budget exceeded');
    if (!this.textures.has(image)) {
      let pixels = image.width * image.height;
      for (const existing of this.textures.keys()) pixels += existing.width * existing.height;
      if (pixels > 16777216) throw RangeError('3D decoded texture budget exceeded');
      const texture = gl.createTexture();
      try {
        gl.bindTexture(gl.TEXTURE_2D,texture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
      } catch (error) { gl.deleteTexture(texture); throw error; }
      this.textures.set(image, { texture, used: true });
    }
    const record = this.textures.get(image); record.used = true; return record.texture;
  }
  _shadow(size) {
    const gl = this.gl;
    if (size === this.shadow_size) return;
    if (this.shadow_texture) gl.deleteTexture(this.shadow_texture);
    if (this.shadow_buffer) gl.deleteFramebuffer(this.shadow_buffer);
    this.shadow_size = size; this.shadow_texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,this.shadow_texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.shadow_buffer = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadow_buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shadow_texture,0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('3D shadow target unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  _drawNode(stage, node, vp, shadow, depth) {
    const gl = this.gl, record = this._mesh(node);
    if (!record) return;
    const mat = node.get_active_material(0) || stage.default_material;
    const color = new Color(mat.albedo_color), emission = new Color(mat.emission ?? '#000000');
    const world = node.global_transform, basis = world.basis.inverse().transposed();
    gl.uniformMatrix4fv(this._uniform('uModel'),false,transformMatrix(world));
    gl.uniformMatrix4fv(this._uniform('uViewProjection'),false,vp);
    gl.uniformMatrix4fv(this._uniform('uShadow'),false,shadow);
    gl.uniformMatrix3fv(this._uniform('uNormal'),false,new Float32Array([basis.x.x,basis.x.y,basis.x.z,basis.y.x,basis.y.y,basis.y.z,basis.z.x,basis.z.y,basis.z.z]));
    gl.uniform4f(this._uniform('uColor'),color.r,color.g,color.b,color.a);
    gl.uniform3f(this._uniform('uEmission'),emission.r,emission.g,emission.b);
    gl.uniform1f(this._uniform('uRoughness'),mat.roughness ?? 0.8);
    gl.uniform1f(this._uniform('uMetallic'),mat.metallic ?? 0);
    gl.uniform1f(this._uniform('uAlphaCutoff'),mat.alpha_cutoff ?? 0.5);
    gl.uniform1i(this._uniform('uAlphaMode'),mat.alpha_mode === 'MASK' ? 1 : mat.alpha_mode === 'BLEND' ? 2 : 0);
    gl.uniform1i(this._uniform('uUnshaded'),mat.shading_mode ? 0 : 1);
    gl.uniform1i(this._uniform('uTextureOn'),mat.albedo_texture ? 1 : 0);
    gl.uniform1i(this._uniform('uDepthPass'),depth ? 1 : 0);
    gl.uniform1i(this._uniform('uShadowOn'),!depth && stage.shadows_enabled && node.receive_shadow !== false ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,this._texture(mat.albedo_texture));
    gl.frontFace(world.basis.determinant() < 0 ? gl.CW : gl.CCW);
    if (mat.cull_mode === 2) gl.disable(gl.CULL_FACE);
    else { gl.enable(gl.CULL_FACE); gl.cullFace(mat.cull_mode === 1 ? gl.FRONT : gl.BACK); }
    gl.bindVertexArray(record.vao); gl.drawArrays(gl.TRIANGLES,0,record.count);
  }
  draw(stage) {
    const gl = this.gl;
    if (this.disposed || gl.isContextLost?.()) return false;
    const camera = stage.camera;
    if (!camera) return true;
    const { meshes, lights } = stage._gather();
    if (meshes.length > 512) throw RangeError('3D instance budget exceeded');
    let triangles = 0;
    for (const node of meshes) {
      if (node.mesh.disposed) continue;
      if (node.mesh.indices) triangles += node.mesh.indices.length / 3;
      else for (const face of node.mesh._faces()) triangles += face.vertices.length - 2;
    }
    if (triangles > stage.max_triangles) throw RangeError('3D triangle budget exceeded');
    for (const record of this.buffers.values()) record.used = false;
    for (const record of this.textures.values()) record.used = false;
    gl.useProgram(this.program); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
    gl.disable(gl.BLEND); gl.uniform1i(this._uniform('uTexture'),0); gl.uniform1i(this._uniform('uShadowMap'),1);
    const direction = lights[0].normal, center = stage.shadow_center;
    const lightWorld = new Transform3D(Basis.looking_at(direction.neg()),center.add(direction.mul(stage.shadow_extent)));
    const shadow = multiplyMatrix(projectionMatrix(Projection.create_orthogonal_aspect(stage.shadow_extent*2,1,0.1,stage.shadow_extent*4,false)),transformMatrix(lightWorld.affine_inverse()));
    if (stage.shadows_enabled) {
      this._shadow(stage.shadow_resolution); gl.bindFramebuffer(gl.FRAMEBUFFER,this.shadow_buffer);
      gl.viewport(0,0,this.shadow_size,this.shadow_size); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.white);
      for (const node of meshes) if (node.cast_shadow !== false && node.get_active_material(0)?.alpha_mode !== 'BLEND')
        this._drawNode(stage,node,shadow,shadow,true);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,this.canvas.width,this.canvas.height); gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D,this.shadow_texture || this.white);
    gl.uniform1f(this._uniform('uShadowBias'),stage.shadow_bias);
    gl.uniform1f(this._uniform('uShadowTexel'),1/(this.shadow_size || 1));
    gl.uniform1f(this._uniform('uAmbient'),stage.ambient);
    gl.uniform1i(this._uniform('uLightCount'),Math.min(4,lights.length));
    lights.slice(0,4).forEach((l,i) => {
      gl.uniform3f(this._uniform('uLightDirection['+i+']'),l.normal.x,l.normal.y,l.normal.z);
      gl.uniform3f(this._uniform('uLightColor['+i+']'),l.color.r,l.color.g,l.color.b);
    });
    const eye = camera.get_camera_transform().origin;
    gl.uniform3f(this._uniform('uEye'),eye.x,eye.y,eye.z);
    const vp = multiplyMatrix(projectionMatrix(camera.get_camera_projection()),transformMatrix(camera.get_camera_transform().affine_inverse()));
    const opaque = [], transparent = [];
    for (const node of meshes) (node.get_active_material(0)?.alpha_mode === 'BLEND' ? transparent : opaque).push(node);
    for (const node of opaque) this._drawNode(stage,node,vp,shadow,false);
    const view = camera.get_camera_transform().affine_inverse();
    transparent.sort((a,b) => view.mul(a.global_position).z-view.mul(b.global_position).z);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const node of transparent) this._drawNode(stage,node,vp,shadow,false);
    gl.depthMask(true); gl.bindVertexArray(null); gl.flush();
    for (const [node,record] of this.buffers) if (!record.used) {
      gl.deleteBuffer(record.buffer); gl.deleteVertexArray(record.vao); this.buffers.delete(node);
    }
    for (const [image,record] of this.textures) if (!record.used) { gl.deleteTexture(record.texture); this.textures.delete(image); }
    return true;
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    for (const record of this.buffers.values()) { gl.deleteBuffer(record.buffer); gl.deleteVertexArray(record.vao); }
    for (const record of this.textures.values()) gl.deleteTexture(record.texture);
    this.buffers.clear(); this.textures.clear();
    if (this.white) gl.deleteTexture(this.white);
    if (this.shadow_texture) gl.deleteTexture(this.shadow_texture);
    if (this.shadow_buffer) gl.deleteFramebuffer(this.shadow_buffer);
    if (this.program) gl.deleteProgram(this.program);
  }
}
module.exports = { GPURenderer3D, transformMatrix, projectionMatrix, multiplyMatrix };
