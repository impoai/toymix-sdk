'use strict';
const {
  Node2D, Node3D, Vector3, Camera3D, Stage3D, MeshInstance3D, StandardMaterial3D,
  InputEventScreenTouch, InputEventScreenDrag, InputEventKey,
  BoxMesh, CylinderMesh, SphereMesh, DirectionalLight3D, Gesture2D, GLTFDocument, ResourceLoader, scene,
} = require('../../sdk/2.0/godot');
const words = require('./words.json');
const progress = (note) => globalThis.wx?.experimental?.progress?.(note);
const V = (x,y,z) => new Vector3(x,y,z);
const compareButtons = [
  {mode:'auto',x:24,y:362,width:154,height:44,key:'webgl'},
  {mode:'canvas',x:182,y:362,width:154,height:44,key:'canvas'},
];
const inside = (point,rect) => point.x>=rect.x && point.x<rect.x+rect.width && point.y>=rect.y && point.y<rect.y+rect.height;
const palette = { ink:'#163c40', moss:'#458970', jade:'#75b789', amber:'#ffbe4c', cream:'#fff2d1' };
exports.bg = '#142e3a';
exports.time = 75;
exports.words = words;
exports.goal = true;
exports.fps = 60;
exports.cover = d => d.tile('#142e3a','#367968',() => {
  d.oval(50,73,39,16,'#376b63'); d.box(45,41,10,29,'#b0744e',3);
  d.poly([50,13,66,36,50,52,34,36],palette.amber); d.star(50,29,6,palette.cream,4);
  d.oval(22,65,12,21,palette.jade); d.oval(79,59,13,26,palette.moss);
});
function mesh(parent, geometry, color, x,y,z) {
  const node=parent.add_child(new MeshInstance3D(geometry)); node.position=V(x,y,z);
  node.material_override=new StandardMaterial3D(color); return node;
}
function pillar(parent,x,y,z,bottom,top,height,color) {
  const shape=new CylinderMesh(); shape.top_radius=top; shape.bottom_radius=bottom; shape.height=height; shape.radial_segments=8;
  return mesh(parent,shape,color,x,y,z);
}
class LanternToken extends Node3D {
  constructor(index=0) {
    super();
    this.token=true; this.taken=false; this.index=index;
    /** @type {ReturnType<typeof GLTFDocument.parse> | null} */
    this.model=null;
    pillar(this,0,-.38,0,.22,.13,.38,'#ba8a4e').pickable=false;
    const shape=new SphereMesh(); shape.radial_segments=6; shape.rings=2; shape.radius=.34; shape.height=.95;
    this.body=new MeshInstance3D(shape);
    this.body.material_override=new StandardMaterial3D(palette.amber);
    this.body.material_override.emission=palette.amber;
    this.add_child(this.body);
  }
}
/** @param {MeshInstance3D | null | undefined} collider */
function tokenOwner(collider) {
  let node=collider?.get_parent();
  while(node && !(node instanceof LanternToken)) node=node.get_parent();
  return node instanceof LanternToken?node:null;
}
class SignalGrove extends Node2D {
  _ready() {
    this.words=words[this.game.language] || words.en;
    this.wave=0; this.taken=0; this.waitingForPlayer=false; this.delay=0; this.loaded=[]; this.closed=false;
    this.compare=wx.getLaunchOptionsSync?.()?.envVersion!=='release';
    this.compare_touches=new Map(); this.model_loading=false;
    this.stage=this.add_child(new Stage3D()); this.stage.ambient=.38; this.stage.shadow_extent=6;
    this.cam=this.stage.add_child(new Camera3D()); this.cam.set_orthogonal(8.6,.1,60);
    this.cam.look_at_from_position(V(0,7.5,11),V(0,.7,0));
    const light=this.stage.add_child(new DirectionalLight3D()); light.rotation=V(-.8,-.6,0); light.light_energy=1.2;
    this.grove=this.stage.add_child(new Node3D()); this.grove.rotation.y=.3;
    pillar(this.grove,0,-.3,0,2.65,2.45,.5,'#314d56');
    pillar(this.grove,0,-.02,0,2.46,2.38,.12,palette.moss);
    for(let i=0;i<9;i++) {
      const a=i*2.399, radius=1.65+(i%2)*.35, x=Math.sin(a)*radius,z=Math.cos(a)*radius;
      const tree=this.grove.add_child(new Node3D()); tree.position=V(x,0,z);
      pillar(tree,0,.47,0,.12,.09,.95,'#946544');
      pillar(tree,0,1.1,0,.48,.05,1.35,i%2?palette.jade:palette.moss);
      pillar(tree,0,1.65,0,.35,0,1.1,i%2?'#5fa58b':'#397960');
    }
    pillar(this.grove,0,.85,0,.58,.46,1.7,'#557476');
    pillar(this.grove,0,1.78,0,.72,.09,.65,'#82a597');
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      mesh(this.grove,new BoxMesh(V(.22,.04,.4)),'#bfd3ad',Math.sin(a)*1.05,.08,Math.cos(a)*1.05).rotation.y=a;
    }
    /** @type {LanternToken[]} */
    this.targets=[];
    this.spawn();
    this.touch=new Gesture2D({threshold:6});
    this.touch.dragged.connect((p,delta) => {
      if(this.game.over || this.waitingForPlayer) return;
      this.grove.rotation.y+=delta.x*.012; this.turned=(this.turned || 0)+Math.abs(delta.x);
    });
    this.clock=0;
    this.touch.tapped.connect(p=>this.collect(p));
    this.touch.double_tapped.connect(p=>this.collect(p));
    const overlay=this.add_child(new Node2D()); overlay._draw=()=>this.overlay();
    if(typeof wx!=='undefined' && wx.readPackAsset) {
      this.loader=new ResourceLoader(wx); this.model_loading=true;
      this.loader.load_bytes('assets/lantern.bin').then(data=> {
        this.model_loading=false;
        if(this.closed || this.game.over) return;
        this.model_bytes=data;
        for(const target of this.targets) if(!target.taken) this.install_model(target);
      }).catch(()=> { this.model_loading=false; });
    }
  }
  install_model(target) {
    if(!(target instanceof LanternToken)) return false;
    let model;
    try {
      model=GLTFDocument.parse(this.model_bytes);
      model.animation_player.play('Sway'); model.update(0);
      target.add_child(model.root);
    } catch (_) {
      model?.dispose(); return false;
    }
    target.model?.dispose(); target.model=model; target.body.hide();
    this.loaded.push(model); return true;
  }
  model_status() {
    const active=this.targets.filter(target=>!target.taken);
    const targets=active.length?active:this.targets;
    const count=targets.filter(target=>target.model && !target.model.disposed).length;
    if(count && count===targets.length) return 'model_glb';
    if(count) return 'model_mixed';
    return this.model_loading?'model_loading':'model_fallback';
  }
  compare_status() {
    const backend=this.stage.last_frame_backend;
    const key=backend==='webgl2'?'frame_webgl':backend==='canvas'?'frame_canvas':'frame_pending';
    return this.words[key]+' · '+this.words[this.model_status()];
  }
  compare_input(event) {
    if(!(event instanceof InputEventScreenTouch || event instanceof InputEventScreenDrag)) return false;
    const id=event.index ?? 0, captured=this.compare_touches.get(id);
    if(captured) {
      event.accept();
      if(event.canceled) { this.compare_touches.delete(id); return true; }
      if(event.position.distance_to(captured.start)>8) captured.moved=true;
      if(event instanceof InputEventScreenTouch && !event.pressed) {
        this.compare_touches.delete(id);
        if(!captured.moved && inside(event.position,captured.button) && !this.game.over && !this.closed) {
          this.stage.renderer_mode=captured.button.mode;
          if(captured.button.mode==='auto') this.stage.retry_gpu();
        }
      }
      return true;
    }
    if(event instanceof InputEventScreenTouch && event.pressed && !event.canceled && !this.game.over && !this.closed) {
      const button=compareButtons.find(rect=>inside(event.position,rect));
      if(button) {
        this.compare_touches.set(id,{button,start:event.position.clone(),moved:false});
        event.accept(); return true;
      }
    }
    return false;
  }
  spawn() {
    for(const model of this.loaded) model.dispose(); this.loaded=[];
    for(const target of this.targets) target.queue_free();
    this.targets=[];
    const angles=[[-.7,.7,2.5],[1.6,3.8,5.4],[.3,2.4,4.5]][this.wave];
    for(let i=0;i<3;i++) {
      const a=angles[i], target=this.grove.add_child(new LanternToken(i));
      target.position=V(Math.sin(a)*1.6,this.wave===2?.9:.7,Math.cos(a)*1.6);
      if(this.model_bytes) this.install_model(target);
      this.targets.push(target);
    }
    this.game.stage=this.wave+1;
    progress({stage:this.wave+1,of:3});
  }
  collect(point) {
    if(this.game.over || this.closed || this.waitingForPlayer) return;
    const node=tokenOwner(this.stage.pick(point)?.collider);
    if(!node || node.taken) return;
    node.taken=true; node.hide(); this.taken++;
    this.game.gain(100,point.x,point.y,palette.amber);
    if(this.targets.every(t=>t.taken)) {
      progress({stage:this.wave+1,won:true});
      if(this.wave===2) { this.game.finish(true); return; }
      this.delay=.32; this.waitingForPlayer=true;
    }
  }
  nextWave() {
    if(!this.waitingForPlayer || this.delay || this.game.over || this.closed) return;
    this.waitingForPlayer=false;
    this.wave++; this.spawn();
  }
  scoreSheet() { return {line:this.taken+' / 9'}; }
  _unhandled_input(event) {
    if(this.compare && this.compare_input(event)) return;
    if(event.position && event.pressed && event.position.y>408 && event.position.y<456 && event.position.x>236) {
      event.accept(); if(!this.game.over) { this.game.finish(false); progress({result:'quit'}); } return;
    }
    if(this.waitingForPlayer) {
      if((event instanceof InputEventKey && event.is_pressed() && !event.echo && event.keycode==='Enter') ||
         (event instanceof InputEventScreenTouch && event.pressed && !event.canceled &&
          inside(event.position,{x:20,y:412,width:204,height:46}))) {
        event.accept(); this.nextWave();
      }
      return;
    }
    this.touch.handle_input(event);
  }
  _process(delta) {
    if(this.waitingForPlayer) { this.delay=Math.max(0,this.delay-delta); return; }
    this.clock+=delta;
    for(const target of this.targets) if(target.model && !this.reduced_motion) target.model.update(delta);
  }
  _exit_tree() {
    this.closed=true; this.compare_touches.clear(); this.loader?.dispose();
    for(const model of this.loaded) model.dispose(); this.loaded=[]; this.stage.dispose();
  }
  overlay() {
    const d=this.game.d;
    d.box(20,63,320,55,'#12353ae8',16);
    const left=this.targets.filter(target=>!target.taken).length;
    d.text(!(this.turned>60) && !this.taken?this.words.first:left===1?this.words.one:this.words.more.replace('{n}',left),180,81,15,palette.cream,292);
    d.text(this.words.wave+' '+(this.wave+1)+' / 3',91,103,13,'#b8d8ce',116);
    for(let i=0;i<9;i++) {
      const x=173+i*15+Math.floor(i/3)*8, lit=i<this.taken;
      if(lit) d.glow(x,103,13,'#ffbd5838');
      d.box(x-3,96,6,14,'#cc9d61',2);
      d.box(x-5,98,10,10,lit?palette.amber:'#45666b',4);
      if(lit) d.oval(x-1,102,1.6,3,palette.cream);
    }
    if(this.game.over) return;
    if(this.compare) this.draw_compare();
    // A dot goes left and right until the player has turned the grove.
    if(!(this.turned>60) && !this.waitingForPlayer) {
      const y=this.compare?326:366, x=180+62*Math.sin((this.clock || 0)*2.2);
      d.line([104,y,256,y],'#fff2d177',4);
      for(const s of [-1,1]) d.poly([180+s*92,y,180+s*76,y-9,180+s*76,y+9],palette.cream);
      d.ball(x,y,13,palette.amber); d.ring(x,y,16,palette.cream,3);
    }
    d.box(238,412,102,46,'#234e53',14); d.text(this.words.end,289,435,13,palette.cream,90);
    if(this.waitingForPlayer) {
      d.box(20,416,204,46,'#513922',15);
      d.box(20,412,204,46,palette.amber,15);
      d.text(this.words.next,122,435,16,palette.ink,186);
    } else d.text(this.taken+' / 9',115,435,18,palette.cream,188);
  }
  draw_compare() {
    const d=this.game.d;
    d.box(20,342,320,66,'#12353af0',14);
    d.ball(32,353,3,this.stage.last_frame_backend==='webgl2'?palette.jade:palette.amber);
    d.text(this.compare_status(),188,357,11,'#d1e4d8',286);
    for(const button of compareButtons) {
      const selected=this.stage.renderer_mode===button.mode;
      d.box(button.x,button.y,button.width,button.height,selected?'#396b61':'#1e4147',10);
      if(selected) d.box(button.x+28,button.y+38,button.width-56,2,palette.amber,1);
      d.text(this.words[button.key],button.x+button.width/2,button.y+26,14,selected?palette.cream:'#a6c5bd',button.width-18);
    }
  }
  _draw() {
    const d=this.game.d;
    d.box(0,0,360,480,d.gradient(0,0,0,480,'#142e3a','#26595c','#91b7a1'));
    d.ball(286,151,27,'#ffecc58c'); d.oval(180,340,142,56,'#102f3b6b');
    for(let i=0;i<16;i++) d.ball(20+(i*67)%320,145+(i*37)%250,1+(i%2),'#d4e5b44f');
  }
}
exports.create=scene(SignalGrove);
