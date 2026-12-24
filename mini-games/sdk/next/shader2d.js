'use strict';

const vertex = `attribute vec2 a_position;
varying vec2 v_uv;
void main(){v_uv=vec2(a_position.x*0.5+0.5,0.5-a_position.y*0.5);gl_Position=vec4(a_position,0.0,1.0);}`;
const preamble = `precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_amount;
uniform float u_speed;
uniform float u_radius;
uniform vec4 u_color;
`;
const bodies = Object.freeze({
  none: 'gl_FragColor=texture2D(u_texture,v_uv);',
  ripple: `vec2 p=v_uv-0.5;float r=length(p);vec2 dir=p/max(r,0.001);
vec2 uv=clamp(v_uv+dir*sin(r*55.0-u_time*u_speed*5.0)*0.012*u_amount,0.0,1.0);
gl_FragColor=texture2D(u_texture,uv);`,
  fire: `float wave=sin(v_uv.y*31.0+u_time*u_speed*4.0)+sin(v_uv.y*59.0-u_time*u_speed*3.0);
vec2 uv=clamp(v_uv+vec2(wave*0.008*u_amount,0.0),0.0,1.0);
vec4 c=texture2D(u_texture,uv);float heat=clamp((1.0-v_uv.y)*0.5+0.25+wave*0.08,0.0,1.0);
c.rgb=mix(c.rgb,c.rgb*vec3(1.2,0.48,0.18)+vec3(0.3,0.08,0.0)*heat,clamp(u_amount,0.0,1.0));gl_FragColor=c;`,
  ice: `vec4 c=texture2D(u_texture,v_uv);float facet=abs(sin((v_uv.x+v_uv.y)*44.0))*0.18;
c.rgb=mix(c.rgb,mix(c.rgb,vec3(0.55,0.88,1.0),0.45)+facet,clamp(u_amount,0.0,1.0));gl_FragColor=c;`,
  flash: `vec4 c=texture2D(u_texture,v_uv);c.rgb=mix(c.rgb,u_color.rgb,clamp(u_amount*u_color.a,0.0,1.0));gl_FragColor=c;`,
  outline: `vec4 c=texture2D(u_texture,v_uv);vec2 d=vec2(u_radius)/u_resolution;
float a=0.0;
a=max(a,texture2D(u_texture,clamp(v_uv+vec2(d.x,0.0),0.0,1.0)).a);
a=max(a,texture2D(u_texture,clamp(v_uv-vec2(d.x,0.0),0.0,1.0)).a);
a=max(a,texture2D(u_texture,clamp(v_uv+vec2(0.0,d.y),0.0,1.0)).a);
a=max(a,texture2D(u_texture,clamp(v_uv-vec2(0.0,d.y),0.0,1.0)).a);
float edge=max(0.0,a-c.a)*clamp(u_amount,0.0,1.0)*u_color.a;
float outAlpha=c.a+edge*(1.0-c.a);
gl_FragColor=vec4((c.rgb*c.a+u_color.rgb*edge*(1.0-c.a))/max(outAlpha,0.0001),outAlpha);`,
  glow: `vec4 c=texture2D(u_texture,v_uv);vec2 d=vec2(u_radius)/u_resolution;
vec4 b=texture2D(u_texture,clamp(v_uv+d,0.0,1.0));
b+=texture2D(u_texture,clamp(v_uv-d,0.0,1.0));
b+=texture2D(u_texture,clamp(v_uv+vec2(d.x,-d.y),0.0,1.0));
b+=texture2D(u_texture,clamp(v_uv+vec2(-d.x,d.y),0.0,1.0));
float halo=b.a*0.25*clamp(u_amount,0.0,1.0)*u_color.a;
float a=c.a+halo*(1.0-c.a);
gl_FragColor=vec4((c.rgb*c.a+u_color.rgb*halo*(1.0-c.a))/max(a,0.0001),a);`,
});
class Shader2D {
  constructor(fragment, fallback = 'none') {
    if (typeof fragment !== 'string' || !fragment.trim() || fragment.length > 32768)
      throw RangeError('Expected a fragment body of at most 32768 characters');
    if (!Object.hasOwn(bodies, fallback)) throw RangeError('Unknown Canvas fallback');
    this.fragment = preamble + '\nvoid main(){\n' + fragment + '\n}';
    this.fallback = fallback;
    this.vertex = vertex;
  }
  sources(webgl2 = false) {
    if (!webgl2) return { vertex: this.vertex, fragment: this.fragment };
    return {
      vertex: '#version 300 es\n' + this.vertex.replace('attribute ', 'in ').replace('varying ', 'out '),
      fragment: '#version 300 es\n' + this.fragment.replace('varying ', 'in ')
        .replace('uniform sampler2D', 'out vec4 fragmentColor;\nuniform sampler2D')
        .replace(/texture2D\(/g, 'texture(').replace(/gl_FragColor/g, 'fragmentColor'),
    };
  }
  static preset(name) {
    if (!Object.hasOwn(bodies, name)) throw RangeError('Unknown material preset ' + name);
    return new Shader2D(bodies[name], name);
  }
}
module.exports = { Shader2D };
