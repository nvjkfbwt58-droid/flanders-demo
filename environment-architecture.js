import * as T from './assets/three.module.js';
import {worldUV} from './environment-materials.js?v=night-20261124b';

export function createHouse(world,x,z,w,d,h,wall,roof,rotation){
  const env=world.environment(),g=new T.Group();g.position.set(x,0,z);g.rotation.y=rotation;g.userData.building=true;world.scene.add(g);
  const warm=roof==='#824e43',lime=env.pbr('lime',warm?'#e9b99f':'#f3e3bb',.34),stone=env.pbr('stone','#c6c3b5',.65),wood=env.pbr('timber','#847461',.45),shutters=env.pbr('timber',warm?'#637c70':'#748a70',.48),tiles=env.pbr(warm?'terracotta':'slate',warm?'#ddd1b9':'#abb8ba',.7),brick=env.pbr('brick','#bcb3a2',.6);
  const add=(geometry,material,px,py,pz,parent=g)=>{const m=new T.Mesh(geometry,material);m.position.set(px,py,pz);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const box=(a,b,c,mat,px,py,pz,scale=.7)=>add(worldUV(new T.BoxGeometry(a,b,c),scale),mat,px,py,pz);
  const beam=(a,b,width=.15,depth=.14)=>{const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from),m=box(width,delta.length(),depth,wood,...from.clone().add(to).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m;};
  const eave=h+.45,rise=T.MathUtils.clamp(w*.39,1.5,2.45),ridge=eave+rise,half=w/2+.37,front=d/2+.065;
  box(w+.3,.52,d+.3,stone,0,.26,0,.72);
  box(w,h,d,lime,0,h/2+.45,0,.5);
  box(w+.08,.62,d+.08,stone,0,.72,0,.68);
  // Gables close the roof, with plaster grain at the same scale as the walls.
  const shape=new T.Shape();shape.moveTo(-w/2,eave);shape.lineTo(w/2,eave);shape.lineTo(0,ridge-.08);shape.closePath();
  for(const side of [-1,1]){const geo=new T.ShapeGeometry(shape);const uv=geo.attributes.uv,p=geo.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)*.5,p.getY(i)*.5);const mat=lime.clone();mat.side=T.DoubleSide;add(geo,mat,0,0,side*d/2);}
  const depth=d+.8,slope=Math.hypot(half,rise),repeat=warm?2.4:2.0;
  for(const side of [-1,1]){const positions=side<0?[-half,eave,-depth/2,0,ridge,-depth/2,0,ridge,depth/2,-half,eave,depth/2]:[0,ridge,-depth/2,half,eave,-depth/2,half,eave,depth/2,0,ridge,depth/2];const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(side<0?[0,0,0,slope/repeat,depth/repeat,slope/repeat,depth/repeat,0]:[0,slope/repeat,0,0,depth/repeat,0,depth/repeat,slope/repeat],2));geo.setIndex([0,2,1,0,3,2]);geo.computeVertexNormals();add(geo,tiles,0,0,0);}
  // Fascia and overhanging eaves give the roof a real edge and a shaded underside.
  for(const side of [-1,1]){beam([side*half,eave-.02,-depth/2],[side*half,eave-.02,depth/2],.16,.16);for(const end of [-1,1])beam([side*half,eave,end*depth/2],[0,ridge,end*depth/2],.16,.16);}
  beam([0,ridge+.035,-depth/2-.06],[0,ridge+.035,depth/2+.06],.14,.18);
  // Half-timber framing on all four sides, with diagonal braces on the gables.
  for(const side of [-1,1]){const fz=side*(d/2+.035);for(const y of [1.0,eave-.05])beam([-w/2,y,fz],[w/2,y,fz],.17,.12);for(const px of [-w/2+.06,w/2-.06])beam([px,.85,fz],[px,eave,fz],.16,.12);beam([0,eave-.05,fz],[0,ridge-.08,fz],.13,.12);beam([-w*.39,eave,fz],[0,ridge-.13,fz],.11,.12);beam([w*.39,eave,fz],[0,ridge-.13,fz],.11,.12);}
  for(const side of [-1,1]){const px=side*(w/2+.035);for(const y of [1,eave-.05])beam([px,y,-d/2],[px,y,d/2],.14,.14);beam([px,.9,0],[px,eave,0],.14,.14);beam([px,1.05,-d*.4],[px,eave-.1,0],.12,.12);}
  const iron=new T.MeshStandardMaterial({color:'#41483e',metalness:.75,roughness:.65}),glass=new T.MeshPhysicalMaterial({color:'#38574e',metalness:.12,roughness:.22,clearcoat:.45,envMapIntensity:1.1,emissive:'#ffbe66',emissiveIntensity:2.6});
  function windowAt(px,y,pz,side=false){const group=new T.Group();group.position.set(px,y,pz);if(side)group.rotation.y=Math.PI/2;g.add(group);const local=(a,b,c,mat,lx,ly,lz)=>{const m=add(worldUV(new T.BoxGeometry(a,b,c),.9),mat,lx,ly,lz,group);return m;};local(.92,1.22,.09,wood,0,0,0);local(.7,1.0,.05,glass,0,0,.06);for(const sx of [-.4,.4])local(.09,1.24,.15,wood,sx,0,.08);for(const sy of [-.56,.56])local(.9,.09,.16,wood,0,sy,.09);local(.055,1.05,.12,wood,0,0,.115);local(.77,.055,.12,wood,0,0,.115);local(1.12,.13,.32,stone,0,-.68,.08);for(const s of [-1,1]){const shutter=local(.32,1.12,.075,shutters,s*.66,0,.07);for(const sy of [-.36,.36])local(.33,.055,.04,wood,s*.66,sy,.125);}}
  for(const sx of [-1,1])windowAt(sx*w*.31,Math.min(2.45,h*.57+.3),front+.04);if(h>4.7)windowAt(0,h-.56,front+.04);
  windowAt(w/2+.065,Math.min(2.7,h*.59),0,true);
  // Recessed plank door, arched lintel, hinges and a small metal pull ring.
  const door=new T.Shape();door.moveTo(-.48,0);door.lineTo(.48,0);door.lineTo(.48,1.55);door.quadraticCurveTo(.48,1.92,0,1.99);door.quadraticCurveTo(-.48,1.92,-.48,1.55);door.closePath();const doorGeo=new T.ExtrudeGeometry(door,{depth:.09,bevelEnabled:true,bevelSize:.025,bevelThickness:.015,bevelSegments:2,steps:1});add(doorGeo,wood,0,.48,front+.025);for(const sx of [-1,1])box(.1,1.7,.14,stone,sx*.56,1.29,front+.12);const arch=add(new T.TorusGeometry(.55,.075,8,32,Math.PI),stone,0,2.08,front+.13);for(const y of [.85,1.75])box(.31,.045,.025,iron,-.27,y,front+.145);const ring=add(new T.TorusGeometry(.055,.012,8,20),iron,.28,1.32,front+.15);box(1.45,.16,.75,stone,0,.28,d/2+.3);box(1.12,.16,.55,stone,0,.43,d/2+.19);
  const cx=w*.27,cz=-d*.18,chimneyHeight=1.6,cy=ridge-.35;box(.63,chimneyHeight,.68,brick,cx,cy,cz,.9);box(.79,.14,.83,stone,cx,cy+chimneyHeight/2,cz);box(.48,.03,.52,iron,cx,cy+chimneyHeight/2+.085,cz);
  world.obstacles.push({x,z,r:Math.max(w,d)*.68});return g;
}
