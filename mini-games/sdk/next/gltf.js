'use strict';
const { Vector3, Quaternion, Basis, Transform3D } = require('./spatial');
const { Node3D, MeshInstance3D, StandardMaterial3D } = require('./stage3d');
const { Color } = require('./color');
const { ArrayMesh } = require('./mesh3d');
const { Skin3D, GLTFAnimationPlayer } = require('./rig3d');

const MAX_BYTES = 16 * 1024 * 1024;
const LIMITS = Object.freeze({ input_bytes: MAX_BYTES, resource_bytes: 48*1024*1024,
  nodes: 512, meshes: 128, primitives: 256, vertices: 65536, triangles: 65536, joints: 128,
  animations: 64, channels: 512, accessor_values: 4194304 });
function check(condition, message) { if (!condition) throw RangeError('glTF: ' + message); }
function integer(n, min, max) { return Number.isInteger(n) && n >= min && n <= max; }
function bytes(value) {
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (value instanceof Uint8Array) return value;
  throw TypeError('glTF: expected local ArrayBuffer or Uint8Array');
}
function utf8(data) {
  let out = '';
  for (let i = 0; i < data.length;) {
    const a = data[i++];
    if (a < 128) { out += String.fromCharCode(a); continue; }
    const count = a >= 194 && a <= 223 ? 1 : a >= 224 && a <= 239 ? 2 : a >= 240 && a <= 244 ? 3 : -1;
    check(count >= 0 && i + count <= data.length, 'invalid UTF-8');
    let point = a & (count === 1 ? 31 : count === 2 ? 15 : 7);
    for (let k = 0; k < count; k++) {
      const b = data[i++]; check(b >= 128 && b <= 191, 'invalid UTF-8'); point = point*64 + (b & 63);
    }
    check(point >= [0,128,2048,65536][count] && point <= 1114111 && !(point >= 55296 && point <= 57343), 'invalid UTF-8');
    out += String.fromCodePoint(point);
  }
  return out;
}
function dataURI(uri) {
  const match = /^data:(application\/(?:octet-stream|gltf-buffer)|image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/]*={0,2})$/.exec(uri);
  check(match && match[2].length % 4 === 0 && match[2].length <= Math.ceil(MAX_BYTES/3)*4, 'invalid embedded resource');
  const encoded = match[2], alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0;
  const out = new Uint8Array(encoded.length/4*3-padding);
  let offset = 0;
  for (let i = 0; i < encoded.length; i += 4) {
    const values = [0,1,2,3].map(k => encoded[i+k] === '=' ? 0 : alphabet.indexOf(encoded[i+k]));
    const n = values[0]*262144 + values[1]*4096 + values[2]*64 + values[3];
    for (const shift of [16,8,0]) if (offset < out.length) out[offset++] = (n >>> shift) & 255;
  }
  return { bytes: out, mime_type: match[1] };
}
function localURI(uri) {
  check(typeof uri === 'string' && uri.length <= 240 && /^[a-z0-9][a-z0-9._/-]*$/.test(uri) &&
    uri.split('/').every(p => p && p !== '.' && p !== '..'), 'external or unsafe URI');
  return uri;
}
function vector(value, size, fallback) {
  if (value === undefined) return fallback;
  check(Array.isArray(value) && value.length === size && value.every(Number.isFinite), 'invalid transform or factor');
  return value;
}
function matrix(value) {
  const a = vector(value === undefined ? null : value,16,null);
  check(a && a[3] === 0 && a[7] === 0 && a[11] === 0 && a[15] === 1, 'non-affine matrix');
  const basis=new Basis(new Vector3(...a.slice(0,3)),new Vector3(...a.slice(4,7)),new Vector3(...a.slice(8,11)));
  check(Math.abs(basis.determinant())>1e-10, 'singular matrix');
  return new Transform3D(basis,new Vector3(...a.slice(12,15)));
}
function sourceDocument(source) {
  if (!(source instanceof ArrayBuffer) && !(source instanceof Uint8Array)) {
    check(source && typeof source === 'object' && !Array.isArray(source), 'invalid document');
    check(JSON.stringify(source).length <= MAX_BYTES, 'JSON input budget exceeded');
    return { json: source, binary: null };
  }
  const input = bytes(source); check(input.length > 0 && input.length <= MAX_BYTES, 'input budget exceeded');
  const view = new DataView(input.buffer,input.byteOffset,input.byteLength);
  if (input.length < 4 || view.getUint32(0,true) !== 0x46546c67) return { json: JSON.parse(utf8(input)), binary: null };
  check(input.length >= 20 && view.getUint32(4,true) === 2 && view.getUint32(8,true) === input.length, 'invalid GLB header');
  let offset = 12, json = null, binary = null;
  while (offset < input.length) {
    check(offset + 8 <= input.length, 'truncated GLB chunk');
    const length = view.getUint32(offset,true), type = view.getUint32(offset+4,true);
    offset += 8; check(length % 4 === 0 && offset + length <= input.length, 'invalid GLB chunk');
    const data = input.subarray(offset,offset+length);
    if (json === null) {
      check(type === 0x4e4f534a, 'JSON must be first GLB chunk'); json = JSON.parse(utf8(data));
    } else if (type === 0x004e4942) { check(binary === null, 'duplicate BIN chunk'); binary = data; }
    else check(type !== 0x4e4f534a, 'duplicate JSON chunk');
    offset += length;
  }
  check(json !== null, 'missing JSON chunk'); return { json, binary };
}
class GLTFScene {
  constructor() { this.disposed = false; }
  update(delta = 0) {
    if (this.disposed) return;
    this.animation_player.advance(delta);
    for (const skin of this.skins) skin.update();
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; this.animation_player.dispose();
    for (const skin of this.skins) skin.dispose();
    for (const mesh of this.meshes) mesh.dispose();
    this.root.queue_free();
    for (const node of this.nodes) if (!node.get_parent() && node !== this.root) node.queue_free();
    this.nodes = []; this.animations = [];
    this.images.length = 0; this.materials.length = 0;
  }
  set_image(index, image) {
    check(integer(index,0,this.images.length-1) && image && image.width > 0 && image.height > 0 &&
      image.width <= 4096 && image.height <= 4096 && image.width*image.height <= 4194304, 'invalid decoded image');
    this.images[index].image = image;
    for (const material of this.materials) if (material._gltf_image === index) material.albedo_texture = image;
  }
}
class GLTFDocument {
  static parse(source, resources = {}) {
    const { json: d, binary } = sourceDocument(source);
    check(d.asset?.version === '2.0' && (!d.asset.minVersion || d.asset.minVersion === '2.0'), 'requires glTF 2.0');
    check(!d.extensionsRequired?.length, 'required extensions unsupported');
    const list = (name,max) => { const a = d[name] ?? []; check(Array.isArray(a) && a.length <= max, name+' budget exceeded'); return a; };
    const bufferDefs=list('buffers',96), views=list('bufferViews',1024), accessors=list('accessors',2048);
    const nodeDefs=list('nodes',512), meshDefs=list('meshes',128), skinDefs=list('skins',128);
    const materialDefs=list('materials',256), textures=list('textures',96), imageDefs=list('images',96);
    const animationDefs=list('animations',64), scenes=list('scenes',64);
    let totalBytes = 0, totalValues = 0, primitives = 0, totalVertices = 0, totalTriangles = 0, channelCount = 0;
    const charge = data => { totalBytes += data.length; check(data.length <= MAX_BYTES && totalBytes <= LIMITS.resource_bytes, 'resource byte budget exceeded'); return data; };
    const resource = uri => {
      if (typeof uri === 'string' && uri.startsWith('data:')) return dataURI(uri);
      const path=localURI(uri); check(Object.prototype.hasOwnProperty.call(resources,path), 'missing local resource '+path);
      return { bytes: bytes(resources[path]), mime_type: null };
    };
    const buffers = bufferDefs.map((b,i) => {
      check(integer(b.byteLength,0,MAX_BYTES), 'invalid buffer length');
      const data = b.uri !== undefined ? resource(b.uri).bytes : (check(i === 0 && binary, 'missing GLB buffer'),binary);
      check(data.length >= b.byteLength && (b.uri !== undefined || data.length <= b.byteLength+3), 'buffer length mismatch');
      return charge(data.subarray(0,b.byteLength));
    });
    const bufferView = index => {
      check(integer(index,0,views.length-1), 'bufferView out of range');
      const v=views[index]; check(integer(v.buffer,0,buffers.length-1), 'buffer out of range');
      const offset=v.byteOffset ?? 0;
      check(integer(offset,0,MAX_BYTES) && integer(v.byteLength,0,MAX_BYTES) && offset+v.byteLength<=buffers[v.buffer].length, 'bufferView bounds');
      return { definition:v, data:buffers[v.buffer].subarray(offset,offset+v.byteLength), offset };
    };
    const cache = new Map();
    const accessor = index => {
      check(integer(index,0,accessors.length-1), 'accessor out of range');
      if (cache.has(index)) return cache.get(index);
      const a=accessors[index], sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
      const formats={5120:[1,'getInt8',127],5121:[1,'getUint8',255],5122:[2,'getInt16',32767],5123:[2,'getUint16',65535],5125:[4,'getUint32',4294967295],5126:[4,'getFloat32',1]};
      check(!a.sparse && sizes[a.type] && formats[a.componentType] && integer(a.count,1,196608), 'unsupported accessor');
      const size=sizes[a.type], [width,method,divisor]=formats[a.componentType], view=bufferView(a.bufferView);
      const offset=a.byteOffset ?? 0, stride=view.definition.byteStride ?? size*width;
      check(integer(offset,0,MAX_BYTES) && offset%width===0 && view.offset%width===0 &&
        integer(stride,size*width,252) && stride%width===0 && offset+(a.count-1)*stride+size*width<=view.data.length, 'accessor bounds or stride');
      check(!a.normalized || [5120,5121,5122,5123].includes(a.componentType), 'invalid normalized accessor');
      totalValues+=a.count*size; check(totalValues<=LIMITS.accessor_values,'decoded accessor budget exceeded');
      const out=new Float32Array(a.count*size), dv=new DataView(view.data.buffer,view.data.byteOffset,view.data.byteLength);
      for(let i=0;i<a.count;i++) for(let k=0;k<size;k++) {
        let value=dv[method](offset+i*stride+k*width,true);
        if(a.normalized) value=Math.max(-1,value/divisor);
        check(Number.isFinite(value),'non-finite accessor'); out[i*size+k]=value;
      }
      const result={values:out,count:a.count,type:a.type,component:a.componentType,normalized:!!a.normalized}; cache.set(index,result); return result;
    };
    const attribute=(index,type,components,normalized) => {
      const a=accessor(index); check(a.type===type && components.includes(a.component) &&
        (normalized === undefined || a.normalized===normalized),'invalid attribute format'); return a.values;
    };
    const result=new GLTFScene(); result.root=new Node3D(); result.root.name='GLTFScene'; result.meshes=[]; result.skins=[];
    result.images=imageDefs.map(image => {
      check((image.uri !== undefined) !== (image.bufferView !== undefined),'invalid image source');
      const data=image.uri !== undefined ? resource(image.uri) : {bytes:bufferView(image.bufferView).data,mime_type:image.mimeType};
      const mime=image.mimeType || data.mime_type || (typeof image.uri === 'string' ? ({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[image.uri.split('.').pop()]) : null);
      check(['image/png','image/jpeg','image/webp'].includes(mime),'unsupported image MIME');
      charge(data.bytes); return {bytes:data.bytes.slice(),mime_type:mime,image:null};
    });
    result.materials=materialDefs.map(m => {
      const p=m.pbrMetallicRoughness || {}, color=vector(p.baseColorFactor,4,[1,1,1,1]);
      check(color.every(v=>v>=0 && v<=1),'base color out of range');
      const mat=new StandardMaterial3D(new Color(...color).linear_to_srgb()); mat.cull_mode=m.doubleSided ? 2 : 0;
      mat.roughness=p.roughnessFactor ?? 1; mat.metallic=p.metallicFactor ?? 1;
      check(Number.isFinite(mat.roughness) && mat.roughness>=0 && mat.roughness<=1 && Number.isFinite(mat.metallic) && mat.metallic>=0 && mat.metallic<=1,'invalid material factors');
      mat.alpha_mode=m.alphaMode ?? 'OPAQUE'; mat.alpha_cutoff=m.alphaCutoff ?? 0.5;
      check(['OPAQUE','MASK','BLEND'].includes(mat.alpha_mode) && Number.isFinite(mat.alpha_cutoff) && mat.alpha_cutoff>=0 && mat.alpha_cutoff<=1,'invalid alpha mode');
      const emission=vector(m.emissiveFactor,3,[0,0,0]); check(emission.every(v=>v>=0 && v<=1),'invalid emissive factor');
      mat.emission=new Color(...emission);
      if(p.baseColorTexture) {
        check((p.baseColorTexture.texCoord ?? 0)===0 && integer(p.baseColorTexture.index,0,textures.length-1),'invalid base texture');
        const texture=textures[p.baseColorTexture.index]; check(integer(texture.source,0,result.images.length-1),'invalid texture image');
        mat._gltf_image=texture.source;
      }
      return mat;
    });
    const templates=meshDefs.map(def => {
      check(Array.isArray(def.primitives) && def.primitives.length>0,'empty mesh');
      return def.primitives.map(p => {
        check(++primitives<=256 && (p.mode ?? 4)===4 && !p.targets && !p.extensions,'unsupported primitive');
        const attrs=p.attributes; check(attrs && attrs.POSITION !== undefined,'missing positions');
        const positions=attribute(attrs.POSITION,'VEC3',[5126],false), count=positions.length/3;
        const normals=attrs.NORMAL === undefined ? undefined : attribute(attrs.NORMAL,'VEC3',[5126],false);
        const uvs=attrs.TEXCOORD_0 === undefined ? undefined : attribute(attrs.TEXCOORD_0,'VEC2',[5126,5121,5123]);
        const joints=attrs.JOINTS_0 === undefined ? undefined : attribute(attrs.JOINTS_0,'VEC4',[5121,5123],false);
        const weights=attrs.WEIGHTS_0 === undefined ? undefined : attribute(attrs.WEIGHTS_0,'VEC4',[5126,5121,5123]);
        if(attrs.TEXCOORD_0 !== undefined) { const a=accessor(attrs.TEXCOORD_0); check(a.component===5126 || a.normalized,'integer UVs must be normalized'); }
        if(attrs.WEIGHTS_0 !== undefined) { const a=accessor(attrs.WEIGHTS_0); check(a.component===5126 || a.normalized,'integer weights must be normalized'); }
        const indices=p.indices===undefined ? undefined : attribute(p.indices,'SCALAR',[5121,5123,5125],false);
        totalVertices+=count; totalTriangles+=(indices?.length ?? count)/3;
        check(totalVertices<=65536 && totalTriangles<=65536,'geometry budget exceeded');
        check(p.material===undefined || integer(p.material,0,result.materials.length-1),'material out of range');
        return {positions,normals,uvs,joints,weights,indices,material:result.materials[p.material] || new StandardMaterial3D()};
      });
    });
    result.nodes=nodeDefs.map(def => {
      check(!def.weights,'morph weights unsupported');
      const node=new Node3D(); node.name=typeof def.name==='string' ? def.name.slice(0,128) : '';
      if(def.matrix !== undefined) {
        check(def.translation===undefined && def.rotation===undefined && def.scale===undefined,'matrix and TRS mixed');
        const t=matrix(def.matrix); node.transform=t;
        const rebuilt=node.transform;
        check(['x','y','z'].every(k=>rebuilt.basis[k].distance_to(t.basis[k])<0.0001),'sheared matrix unsupported');
      } else {
        node.position=new Vector3(...vector(def.translation,3,[0,0,0]));
        const q=vector(def.rotation,4,[0,0,0,1]); check(q.reduce((s,v)=>s+v*v,0)>1e-12,'zero quaternion');
        node.quaternion=new Quaternion(...q).normalized(); node.scale=new Vector3(...vector(def.scale,3,[1,1,1]));
      }
      check(Math.abs(node.basis.determinant())>1e-10,'singular node transform'); return node;
    });
    const parents=new Map();
    nodeDefs.forEach((def,i) => {
      const children=def.children ?? []; check(Array.isArray(children) && children.length<=512,'invalid children');
      for(const child of children) { check(integer(child,0,result.nodes.length-1) && child!==i && !parents.has(child),'invalid node parent'); parents.set(child,i); }
    });
    for(let i=0;i<result.nodes.length;i++) {
      const seen=new Set(); for(let n=i; parents.has(n);n=parents.get(n)) { check(!seen.has(n),'cyclic scene'); seen.add(n); }
    }
    for(const [child,parent] of parents) result.nodes[parent].add_child(result.nodes[child]);
    let roots=result.nodes.map((_,i)=>i).filter(i=>!parents.has(i));
    if(scenes.length) {
      const active=d.scene ?? 0; check(integer(active,0,scenes.length-1),'scene out of range');
      roots=scenes[active].nodes ?? []; check(Array.isArray(roots) && new Set(roots).size===roots.length,'invalid scene roots');
      for(const i of roots) check(integer(i,0,result.nodes.length-1) && !parents.has(i),'invalid scene root');
    }
    for(const i of roots) result.root.add_child(result.nodes[i]);
    let instanceVertices=0, instanceTriangles=0;
    nodeDefs.forEach((def,i) => {
      if(def.mesh===undefined) return;
      check(integer(def.mesh,0,templates.length-1),'mesh out of range');
      for(const template of templates[def.mesh]) {
        instanceVertices+=template.positions.length/3; instanceTriangles+=(template.indices?.length ?? template.positions.length/3)/3;
        check(instanceVertices<=65536 && instanceTriangles<=65536,'instanced geometry budget exceeded');
        const mesh=new ArrayMesh(template), instance=result.nodes[i].add_child(new MeshInstance3D(mesh)); result.meshes.push(mesh);
        if(def.skin !== undefined) {
          check(integer(def.skin,0,skinDefs.length-1),'skin out of range'); const skin=skinDefs[def.skin];
          check(Array.isArray(skin.joints) && skin.joints.length>0 && skin.joints.length<=128 && new Set(skin.joints).size===skin.joints.length,'invalid skin joints');
          const joints=skin.joints.map(j=> {check(integer(j,0,result.nodes.length-1),'joint out of range'); return result.nodes[j];});
          let bind=joints.map(()=>new Transform3D());
          if(skin.inverseBindMatrices!==undefined) {
            const a=attribute(skin.inverseBindMatrices,'MAT4',[5126],false); check(a.length===joints.length*16,'inverse bind count mismatch');
            bind=joints.map((_,j)=>matrix(Array.from(a.slice(j*16,j*16+16))));
          }
          result.skins.push(new Skin3D(instance,joints,bind));
        }
      }
    });
    result.animations=animationDefs.map((animation,index) => {
      check(Array.isArray(animation.channels) && Array.isArray(animation.samplers) && animation.samplers.length<=512,'invalid animation');
      let duration=0; const targets=new Set();
      const channels=animation.channels.map(channel => {
        check(++channelCount<=512 && integer(channel.sampler,0,animation.samplers.length-1),'animation channel budget');
        const target=channel.target, sampler=animation.samplers[channel.sampler];
        check(target && integer(target.node,0,result.nodes.length-1) && ['translation','rotation','scale'].includes(target.path),'unsupported animation target');
        const key=target.node+'/'+target.path; check(!targets.has(key),'duplicate animation target'); targets.add(key);
        check(nodeDefs[target.node].matrix===undefined,'matrix node animation unsupported');
        const interpolation=sampler.interpolation ?? 'LINEAR'; check(['LINEAR','STEP'].includes(interpolation),'unsupported animation interpolation');
        const times=attribute(sampler.input,'SCALAR',[5126],false), values=attribute(sampler.output,target.path==='rotation'?'VEC4':'VEC3',[5126],false);
        check(times.length<=16384 && times[0]>=0 && times[times.length-1]<=86400 && times.every((n,k)=>!k || n>times[k-1]) && values.length===times.length*(target.path==='rotation'?4:3),'invalid animation keys');
        if(target.path==='rotation') for(let k=0;k<values.length;k+=4) check(values.slice(k,k+4).some(v=>Math.abs(v)>1e-8),'zero animation quaternion');
        if(target.path==='scale') check(values.every((v,k)=>Math.abs(v)>1e-8 && (k<3 || interpolation==='STEP' || Math.sign(v)===Math.sign(values[k-3]))),'singular animation scale');
        duration=Math.max(duration,times[times.length-1]);
        return {node:target.node,path:target.path,times,values,interpolation};
      });
      return {name:typeof animation.name==='string'?animation.name.slice(0,128):String(index),duration,channels};
    });
    result.animation_player=new GLTFAnimationPlayer(result.nodes,result.animations);
    for(let i=0;i<result.images.length;i++) if(resources.images?.[i]) result.set_image(i,resources.images[i]);
    result.update(0); return result;
  }
}
GLTFDocument.LIMITS=LIMITS;
module.exports = { GLTFDocument, GLTFScene };
