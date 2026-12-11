import * as T from './assets/three.module.js';
const TAU=Math.PI*2;
// The surroundings repeat the label's visual vocabulary in things that belong in the world.
export function dressRealm(w){
 const solid=(mesh)=>{w.collide(mesh,'dressing-'+mesh.uuid);return mesh;};
 const barrel=(x,z,s=1)=>{const g=w.group(x,z);g.scale.setScalar(s);solid(w.cyl(.34,.40,.85,w.m('timber'),0,.425,0,g,16));for(const y of [.14,.7])w.add(new T.TorusGeometry(.375,.022,6,20),w.m('metal'),0,y,0,g).rotation.x=Math.PI/2;w.cyl(.32,.32,.045,w.m('timber'),0,.86,0,g,16);};
 const bench=(x,z,yaw=0)=>{const g=w.group(x,z);g.rotation.y=yaw;solid(w.box(2,.10,.52,w.m('timber'),0,.49,0,g));for(const side of[-.78,.78]){solid(w.box(.10,.48,.44,w.m('timber'),side,.24,0,g));w.box(.07,.65,.07,w.m('timber'),side,.77,-.23,g);}solid(w.box(2,.26,.07,w.m('timber'),0,.93,-.23,g));};
 const cart=(x,z,yaw=0)=>{const g=w.group(x,z);g.rotation.y=yaw;solid(w.box(1.5,.16,2,w.m('timber'),0,.68,0,g));for(const x of[-.76,.76]){solid(w.box(.09,.64,2,w.m('timber'),x,.95,0,g));for(const z of[-.58,.58]){const wheel=w.add(new T.TorusGeometry(.43,.055,8,28),w.m('timber'),x,.43,z,g);wheel.rotation.y=Math.PI/2;for(let j=0;j<8;j++){const spoke=w.box(.035,.8,.035,w.m('timber'),x,.43,z,g);spoke.rotation.x=j*Math.PI/4;}}}for(const z of[-1,1])solid(w.box(1.5,.6,.08,w.m('timber'),0,.96,z,g));for(const x of[-.45,.45])solid(w.box(.075,.075,1.8,w.m('timber'),x,.55,1.7,g));};
 const flag=(x,z,height=4.6,angle=0)=>{const g=w.group(x,z);g.rotation.y=angle;solid(w.cyl(.04,.065,height,w.m('timber'),0,height/2,0,g,10));const mesh=w.add(new T.PlaneGeometry(.85,1.6,8,6),w.m('cloth'),.44,height-1.0,0,g);const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*5+p.getY(i)*3)*.07);mesh.geometry.computeVertexNormals();mesh.material.side=T.DoubleSide;w.add(new T.SphereGeometry(.09,12,8),w.m('gold'),0,height+.05,0,g);};
 for(const [x,z,yaw]of[[-9,4,.3],[10,3,-.3],[-8,-10,Math.PI]]){if(w.realmId!=='shaman')bench(x,z,yaw);else{const g=w.group(x,z);g.rotation.y=yaw;const log=w.cyl(.20,.27,2.3,w.m('bark'),0,.24,0,g,14);log.rotation.z=Math.PI/2;solid(log);}}
 if(w.realmId==='ivan'){
  for(const[x,z]of[[-17,14],[20,16],[-37,28],[-91,7]]){barrel(x,z);barrel(x+1,z+.4,.8);}cart(-30,18,.5);cart(48,71,-.2);
  // Sunflowers lean with the same directional rhythm as the label's brushwork.
  const stems=[],flowers=[];for(let i=0;i<90;i++){const x=-36+w.rng()*16,z=21+w.rng()*8;if(w.roadPaths.some(p=>p.some(v=>Math.hypot(x-v[0],z-v[1])<2.2)))continue;const g=w.group(x,z),h=1.0+w.rng()*.7;w.cyl(.013,.02,h,w.m('bark'),0,h/2,0,g,5);const flower=w.add(new T.SphereGeometry(.14,12,8),w.m('gold'),0,h,.0,g);flower.scale.z=.22;for(let j=0;j<10;j++){const a=j/10*TAU,petal=w.add(new T.SphereGeometry(.075,7,5),w.m('gold'),Math.cos(a)*.17,h+Math.sin(a)*.17,0,g);petal.scale.set(.65,1.5,.2);petal.rotation.z=-a+Math.PI/2;}const centre=w.add(new T.SphereGeometry(.09,12,8),w.m('timber'),0,h,.035,g);centre.scale.z=.35;}
 }else if(w.realmId==='granat'){
  for(const[x,z]of[[-19,26],[26,27],[-32,-16],[34,-18],[-44,30]]){barrel(x,z,.8);flag(x+1.5,z,4.8,.1);}
  // A small theatre district: curved shop awnings and scalloped festival garlands.
  for(const side of[-1,1])for(let j=0;j<3;j++){const x=side*(17+j*8),z=side<0?23:25,g=w.group(x,z);g.rotation.y=side<0?.16:-.16;solid(w.box(3,.8,1.25,w.m('timber'),0,.65,0,g));for(const px of[-1.35,1.35])solid(w.cyl(.04,.04,2.8,w.m('gold'),px,1.4,0,g));const canopy=w.add(new T.CylinderGeometry(1.5,1.5,1.8,24,1,true,0,Math.PI),w.m('cloth'),0,2.6,0,g);canopy.rotation.z=Math.PI/2;canopy.rotation.x=Math.PI/2;for(let k=0;k<8;k++)w.add(new T.SphereGeometry(.09,12,8),w.m('gold'),-1.2+k*.34,1.13,(k%2)*.25-.1,g);}
  for(const z of[18,-27,-54]){for(const x of[-13,13])flag(x,z,5.2);for(let i=0;i<18;i++){const x=-13+i*26/17,y=4.8-Math.sin(i/17*Math.PI)*.6;const rope=w.box(1.56,.018,.018,w.m('timber'),x,y,z);const flaglet=w.add(new T.ConeGeometry(.18,.4,3),w.m(i%2?'gold':'cloth'),x,y-.25,z);flaglet.rotation.z=Math.PI;}}
 }else if(w.realmId==='shaman'){
  for(const[x,z]of[[-15,8],[16,14],[-19,-10],[28,-22]]){const g=w.group(x,z),pole=solid(w.cyl(.18,.25,3.7,w.m('timber'),0,1.85,0,g,12));for(let i=0;i<5;i++){const ring=w.add(new T.TorusGeometry(.24,.055,8,20),w.m(i%2?'gold':'stone'),0,.65+i*.58,0,g);ring.rotation.x=Math.PI/2;}for(const side of[-1,1]){const wing=w.box(.9,.12,.18,w.m('timber'),side*.58,3.2,0,g);wing.rotation.z=side*.23;}w.add(new T.OctahedronGeometry(.28,1),w.m('gold'),0,3.95,0,g);}
  for(let i=0;i<11;i++){const a=i/11*TAU,x=47+Math.cos(a)*8,z=-69+Math.sin(a)*8;w.rock(x,z,.55+w.rng()*.4,1.5);}cart(-24,-16,.4);
 }else{
  for(const x of[-13,13]){const g=w.group(x,-15);solid(w.box(.7,3.8,.7,w.m('stone'),0,1.9,0,g));for(let j=0;j<6;j++)w.box(.9,.15,.9,w.m('gold'),0,.5+j*.55,0,g);flag(x,-15,6);}
  cart(-27,15,-.2);cart(33,24,.4);for(const[x,z]of[[-22,13],[25,-20],[92,80],[-74,-81]]){barrel(x,z);barrel(x+1,z,.75);flag(x-1,z,4.5);}
  for(const side of[-1,1]){const g=w.group(side*16,-14),beam=solid(w.box(.35,2.8,18,w.m('timber'),0,1.4,0,g));for(let i=0;i<10;i++)solid(w.cyl(.12,.16,3.3,w.m('timber'),0,1.65,-8+i*1.8,g,8));}
 }
}
