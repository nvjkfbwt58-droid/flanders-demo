import * as T from './assets/three.module.js';
import {ARTIFACTS} from './artifact-data.js';

export class ArtifactSites{
  constructor(world,state){this.world=world;this.state=state;this.sites=new Map();for(const relic of ARTIFACTS)this.build(relic);}
  build(relic){const w=this.world,g=new T.Group();g.position.set(relic.x,w.heightAt(relic.x,relic.z),relic.z);w.scene.add(g);const stone=new T.MeshStandardMaterial({color:'#a6a083',map:w.texture('stone-diff.jpg',1,true),normalMap:w.texture('stone-normal.jpg',1),roughness:1});const wood=new T.MeshStandardMaterial({color:'#8d7656',map:w.texture('leather-diff.jpg',2,true),roughness:.95}),gold=w.mat('#ae955d',{metalness:.55,roughness:.65});const add=(geo,mat,x,y,z,parent=g)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
    const floor=add(new T.CylinderGeometry(3,3.15,.18,32),stone,0,.06,0);const site={relic,group:g,lid:null,ore:null,mound:null,dials:[],gem:null,light:null};
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const rubble=add(new T.IcosahedronGeometry(.35,1),stone,Math.cos(a)*3.6,.1,Math.sin(a)*3.6);rubble.scale.y=.55;}
    if(relic.type==='mine'){
      const geo=new T.IcosahedronGeometry(1,2);site.ore=add(geo,new T.MeshStandardMaterial({color:'#777c66',map:w.texture('rock-diff.jpg',1,true),normalMap:w.texture('rock-normal.jpg',1),roughness:1}),0,1.2,0);site.ore.scale.set(1.8,1.6,1.4);for(let j=0;j<5;j++){const vein=add(new T.BoxGeometry(.055,1.15,.06),w.mat(relic.color,{emissive:relic.color,emissiveIntensity:.45}),-.65+j*.31,1.45,1.2);vein.rotation.z=(j-2)*.17;}
      const tool=new T.Group();tool.position.set(1.7,.65,.4);tool.rotation.z=-.6;g.add(tool);add(new T.CylinderGeometry(.045,.06,1.5,10),wood,0,0,0,tool);add(new T.BoxGeometry(.8,.12,.12),gold,0,.65,0,tool);
    }else if(relic.type==='dig'){
      site.mound=add(new T.IcosahedronGeometry(1,2),w.mat('#76694c'),0,.3,0);site.mound.scale.set(1.75,.55,1.5);for(let i=0;i<3;i++)add(new T.BoxGeometry(.35,.13,.65),stone,(i-1)*.7,.55,.3*i-.3);
      const shovel=new T.Group();shovel.position.set(1.9,.75,.4);shovel.rotation.z=.3;g.add(shovel);add(new T.CylinderGeometry(.04,.05,1.5,10),wood,0,0,0,shovel);const blade=add(new T.SphereGeometry(.2,14,10),gold,0,-.78,0,shovel);blade.scale.set(1,1.3,.14);
    }else if(relic.type==='lock'){
      add(new T.BoxGeometry(1.9,1.05,1.2),wood,0,.72,0);for(const x of [-.68,.68])add(new T.BoxGeometry(.12,1.07,1.23),gold,x,.72,0);
      const lid=new T.Group();lid.position.set(0,1.25,-.6);g.add(lid);add(new T.BoxGeometry(1.96,.22,1.26),wood,0,.11,.6,lid);for(const x of [-.68,.68])add(new T.BoxGeometry(.12,.25,1.28),gold,x,.13,.6,lid);site.lid=lid;add(new T.BoxGeometry(.24,.36,.09),gold,0,1.03,.66);
    }else{
      add(new T.CylinderGeometry(.75,1.1,1.25,20),stone,0,.72,0);
      for(let i=0;i<3;i++){const d=new T.Group();d.position.set((i-1)*1.8,1.7,-.8);g.add(d);add(new T.CylinderGeometry(.16,.24,2,12),stone,0,-.55,0,d);const dial=add(new T.TorusGeometry(.62,.075,10,40),gold,0,.45,0,d);add(new T.BoxGeometry(.9,.04,.07),w.mat(relic.color,{emissive:relic.color,emissiveIntensity:.4}),0,.45,0,d);site.dials.push(dial);}
    }
    const gem=add(new T.OctahedronGeometry(.32,1),w.mat(relic.color,{emissive:relic.color,emissiveIntensity:.6,metalness:.25,roughness:.4}),0,1.8,.1);site.gem=gem;
    const light=new T.PointLight(relic.color,3,8,2);light.position.set(0,2.3,.2);g.add(light);site.light=light;
    const marker=add(new T.TorusGeometry(2.8,.025,4,64),w.mat(relic.color,{emissive:relic.color,emissiveIntensity:.5}),0,.18,0);marker.rotation.x=-Math.PI/2;site.marker=marker;
    w.obstacles.push({x:relic.x,z:relic.z,r:1.15});w.objects.push({kind:'relic',id:relic.id,x:relic.x,z:relic.z,mesh:g,name:relic.name});this.sites.set(relic.id,site);this.refresh(relic.id);
  }
  refresh(id){const s=this.sites.get(id);if(!s)return;const owned=!!this.state.relics[id];s.claimed=owned;s.gem.visible=!owned;if(s.ore)s.ore.scale.set(1.8,owned?.27:1.6,1.4);if(s.mound)s.mound.scale.y=owned?.12:.55;if(s.lid)s.lid.rotation.x=owned?-1.7:0;for(const dial of s.dials)dial.rotation.z=owned?Math.PI/4:0;}
  complete(id){this.refresh(id);const site=this.sites.get(id);if(site)site.flashUntil=this.world.time+2;}
  update(t){for(const s of this.sites.values()){s.gem.rotation.y=t*.5;s.gem.position.y=1.8+Math.sin(t*1.6)*.09;const d=Math.hypot(s.relic.x-this.world.player.position.x,s.relic.z-this.world.player.position.z);s.light.visible=d<28;s.light.intensity=s.flashUntil>t?8:s.claimed?.35:2;s.marker.material.emissiveIntensity=s.claimed?.12:.35+Math.sin(t*1.4)*.1;}}
}
