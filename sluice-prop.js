import * as T from './assets/three.module.js';
import {createLanternGlow} from './lantern-glow.js';

const GATE_Z=-2.46;
const AQUEDUCT=[
 [0,.82,-8.25],[0,.70,-6.75],[0,.56,-4.75],[0,.44,GATE_Z],
 [.17,.37,-1.25],[.92,.29,-.48],[2.25,.25,-.11],
 [3.81,.20,-.26],[5.16,.16,-.95],[6.79,.105,-1.36],
 [9.5,.095,-2.16],[12.6,.086,-3.40],[16.4,.077,-4.40],
 [20.4,.064,-4.08],[24.4,.056,-2.75],[28.2,.04,-1.8]
];
const GROVE=[
 [5.1,2.4,1.08],[8.3,1.0,1.23],[11.3,.3,1.18],[14.5,-.35,1.34],[18.1,-.60,1.40],[22.3,.15,1.28],[26.5,1.5,1.20],[30.4,2.1,1.03],
 [5.4,-3.4,1.13],[8.7,-5.1,1.22],[12.1,-7.2,1.34],[15.2,-8.7,1.37],[18.6,-8.5,1.11],[22.0,-7.4,1.44],[26.3,-6.2,1.31],[30.1,-4.7,1.25],
 [8.0,5.3,.97],[11.5,4.0,1.12],[15.3,3.8,1.18],[19.1,4.1,1.24],[23.6,4.5,1.26],[27.5,5.7,1.09],
 [7.6,-9.6,1.05],[11.1,-11.7,1.17],[15.0,-12.3,1.41],[19.2,-12.2,1.34],[23.2,-11.4,1.29],[27.1,-9.6,1.17]
];
const TAU=Math.PI*2;
const tint=new T.Color();
const dry=new T.Color('#cbb393'),green=new T.Color('#afe88d');
const width=t=>.57+.34*T.MathUtils.smoothstep(t,.80,1)+.32*(1-T.MathUtils.smoothstep(t,0,.24));

export function sluiceProgress(progress,done){
 const opened=done?1:T.MathUtils.clamp(progress,0,1);
 return {
  gate:opened,
  flow:T.MathUtils.smoothstep(opened,.14,.92),
  grove:T.MathUtils.smoothstep(opened,.69,1)
 };
}

function channelMesh(curve,bed){
 const positions=[],uvs=[],indices=[],segments=148,lateral=6;
 const lengthInUv=curve.getLength()*.58;
 const axis=new T.Vector3(),point=new T.Vector3();
 for(let i=0;i<=segments;i++){
  const t=i/segments;
  curve.getPointAt(t,point);
  curve.getTangentAt(t,axis);
  const length=Math.hypot(axis.x,axis.z);
  for(let j=0;j<=lateral;j++){
   const u=j/lateral,s=(2*u-1)*(width(t)+(bed ? .16 : 0));
   positions.push(point.x-axis.z/length*s,point.y-(bed ? .139 : 0),point.z+axis.x/length*s);
   uvs.push(u,t*lengthInUv);
   if(i===segments||j===lateral)continue;
   const a=i*(lateral+1)+j,b=a+lateral+1;
   indices.push(a,a+1,b,b,a+1,b+1);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 return geometry;
}

function waterMaterial(fog,cut,lineLength){
 return new T.ShaderMaterial({
  uniforms:{uFront:{value:cut},uTime:{value:0},uTravel:{value:0},uFog:{value:new T.Color(fog)},uExtent:{value:lineLength}},
  side:T.DoubleSide,
  vertexShader:`varying vec2 vFlow;varying float vDistance;
   void main(){
    vFlow=uv;
    vec4 viewPosition=modelViewMatrix*vec4(position,1.);
    vDistance=-viewPosition.z;
    gl_Position=projectionMatrix*viewPosition;
   }`,
  fragmentShader:`varying vec2 vFlow;varying float vDistance;
   uniform float uFront,uTime,uTravel,uExtent;uniform vec3 uFog;
   void main(){
    float x=vFlow.x,y=vFlow.y;
    float lip=(sin(x*15.+uTime*4.)+.5*sin(x*23.-uTime*6.))*.045;
    float nose=uFront+lip*uTravel;
    if(y>nose&&uFront<uExtent-.025)discard;
    float offset=y-uTime*.73;
    float curl=sin(x*8.+offset*1.1)*.52+sin(x*15.-uTime*1.35)*.27;
    float mist=sin(offset*8.2+curl)+sin(offset*16.5+x*12.-uTime)*.23;
    float broken=smoothstep(-.30,.63,sin(offset*4.7+x*22.)*sin(x*16.-offset*2.7));
    float foam=smoothstep(.87,1.15,mist)*broken;
    float middle=pow(max(0.,1.-abs(x-.5)*2.),.44);
    float wave=.48+.28*sin(offset*5.+curl)+.18*sin(offset*11.-x*5.);
    vec3 surface=mix(vec3(.015,.043,.057),vec3(.041,.125,.158),middle*(.54+.46*wave));
    surface+=vec3(.051,.080,.083)*foam*(.45+.55*middle);
    float leading=(1.-smoothstep(.0,.11,abs(y-nose)))*uTravel*step(uFront,uExtent-.028);
    surface+=vec3(.065,.082,.080)*leading;
    gl_FragColor=vec4(mix(surface,uFog,smoothstep(24.,105.,vDistance)),1.);
   }`
 });
}

export function createSluice(world,[x,z]){
 const group=new T.Group();
 group.name='cypress-irrigation';
 group.position.set(x,world.heightAt(x,z),z);
 const solids=[];
 const stone=world.m('stone','#aa9a7c'),moss=world.m('stone','#789068'),bed=world.m('stone','#485f58');
 const oak=world.m('timber','#b49a7f'),iron=world.m('metal','#46555c'),bronze=world.m('metal','#a18055');
 const add=(geometry,material,x=0,y=0,z=0,parent=group,solid=false)=>{
  const mesh=world.add(geometry,material,x,y,z,parent);
  if(solid)solids.push(mesh);
  return mesh;
 };
 const box=(w,h,d,mat,x,y,z,parent=group,solid=false)=>add(new T.BoxGeometry(w,h,d),mat,x,y,z,parent,solid);
 const ground=(lx,lz)=>world.heightAt(x+lx,z+lz)-group.position.y;
 const curve=new T.CatmullRomCurve3(AQUEDUCT.map(([lx,ly,lz],i)=>
  new T.Vector3(lx,i<10?ly:Math.max(ly,ground(lx,lz)+.11),lz)
 ));
 const bedMesh=add(channelMesh(curve,true),bed);
 bedMesh.castShadow=false;
 const len=curve.getLength()*.58;
 let gateCut=0;
 for(let i=0;i<=128;i++){
  if(curve.getPointAt(i/128).z>=GATE_Z){gateCut=len*i/128;break;}
 }
 const material=waterMaterial(world.art.theme.fog,gateCut,len);
 const stream=add(channelMesh(curve,false),material);
 stream.name='sluice-stream';stream.castShadow=stream.receiveShadow=false;

 const pieces=46;
 for(const side of [-1,1]){
  const bank=Array.from({length:pieces+1},(_,i)=>{
   const t=i/pieces,a=curve.getPointAt(t),d=curve.getTangentAt(t),s=(width(t)+.14)*side/Math.hypot(d.x,d.z);
   return a.set(a.x-d.z*s,a.y,a.z+d.x*s);
  });
  for(let i=0;i<pieces;i++){
   const a=bank[i],b=bank[i+1],px=(a.x+b.x)*.5,pz=(a.z+b.z)*.5;
   const base=ground(px,pz)-.055,top=Math.max(base+.23,(a.y+b.y)*.5+.153);
   const span=Math.hypot(b.x-a.x,b.z-a.z);
   const block=box(.23,top-base,span+.036,i%5===1?moss:stone,px,(top+base)*.5,pz,group,true);
   block.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);
   block.userData.walkableTop=top-ground(px,pz)<.38;
  }
 }
 // The intake surrounds a raised stone spring; the channel stays open beneath the shutter.
 box(2.42,.97,1.26,stone,0,.46,-8.62,group,true);
 box(2.52,.17,1.36,moss,0,1.03,-8.63);
 const spout=box(.64,.22,.46,iron,0,.74,-7.98);
 spout.castShadow=false;
 for(const side of [-1,1]){
  box(.48,1.01,.78,stone,side*.97,.50,GATE_Z,group,true);
  box(.19,1.46,.225,oak,side*.86,1.47,GATE_Z,group,true);
  box(.055,1.50,.071,bronze,side*.70,1.43,GATE_Z+.087);
 }
 box(2.19,.25,.49,oak,0,2.25,GATE_Z);
 box(2.28,.116,.57,stone,0,2.433,GATE_Z);
 const shutter=new T.Group();
 group.add(shutter);
 for(let i=-3;i<=3;i++)box(.204,.925,.15,i%2===0?oak:iron,i*.205,0,0,shutter);
 for(const y of [-.29,.30])box(1.48,.105,.086,iron,0,y,.098,shutter);
 for(const y of [-.29,.30])for(const x of [-.58,0,.58])add(new T.SphereGeometry(.041,8,6),bronze,x,y,.152,shutter);
 shutter.position.set(0,.68,GATE_Z);

 // The wheel sits in the traveler's hands. Its axle stays behind the spokes.
 const wheel=new T.Group();
 wheel.position.set(-.92,1.5,-.93);group.add(wheel);
 add(new T.TorusGeometry(.426,.061,10,42),oak,0,0,0,wheel);
 add(new T.TorusGeometry(.426,.019,8,42),iron,0,0,.057,wheel);
 for(let i=0;i<8;i++){
  const a=i/8*TAU;
  const spoke=box(.048,.36,.065,oak,Math.sin(a)*.23,Math.cos(a)*.23,0,wheel);
  spoke.rotation.z=-a;
 }
 const axle=add(new T.CylinderGeometry(.065,.065,1.27,12),iron,-.92,1.5,-1.61);
 axle.rotation.x=Math.PI/2;
 const hub=add(new T.CylinderGeometry(.103,.111,.14,14),bronze,0,0,.055,wheel);
 hub.rotation.x=Math.PI/2;
 box(.41,.44,.38,stone,-.92,.25,-1.70,group,true);
 box(.17,1.25,.16,oak,-.92,.93,-1.70,group,true);
 box(.52,.15,.20,oak,-1.18,1.52,-2.16);
 box(.16,.18,.42,iron,-.92,1.47,-2.28);
 const cable=box(.031,1.08,.031,iron,0,1.63,GATE_Z-.116);

 const lamp=world.add(new T.CylinderGeometry(.09,.109,.13,10),iron,-1.63,1.24,-1.77,group);
 lamp.castShadow=false;
 box(.11,1.06,.12,oak,-1.63,.66,-1.77,group,true);
 const amber=createLanternGlow({width:.09,height:.12,haloWidth:.40,haloHeight:.40,clock:world.art.time,haloOpacity:.26});
 amber.position.set(-1.63,1.36,-1.77);group.add(amber);
 for(const a of [-.063,.063])box(.018,.18,.018,iron,-1.63+a,1.36,-1.77);
 add(new T.ConeGeometry(.123,.101,8),bronze,-1.63,1.485,-1.77);
 const warm=new T.PointLight('#ffbf8d',5.2,7,2);
 warm.position.set(-1.69,1.28,-1.65);group.add(warm);

 const grove=GROVE.map(([lx,lz,scale])=>world.tree('cypress',x+lx,z+lz,scale,dry.clone()));
 grove.forEach(tree=>{tree.irrigation={};});
 const groundcover=new T.Group();
 groundcover.name='cypress-understory';
 group.add(groundcover);
 const stem=new T.ConeGeometry(.038,.39,4),growth=world.m('timber','#8dba70'),flowerMat=world.m('stone','#eac98c');
 const positions=GROVE.map(([lx,lz],i)=>[lx+(i%2?.9:-.8),lz+(i%3-1)*.64]);
 const dummy=new T.Object3D();
 const reeds=new T.InstancedMesh(stem,growth,positions.length*7),buds=new T.InstancedMesh(new T.IcosahedronGeometry(.073,0),flowerMat,positions.length);
 let index=0;
 positions.forEach(([lx,lz],i)=>{
  for(let j=0;j<7;j++){
   const a=j*2.40+i,r=.09+j*.056,px=lx+Math.sin(a)*r,pz=lz+Math.cos(a)*r;
   dummy.position.set(px,ground(px,pz)+.17,pz);dummy.rotation.set(Math.sin(a)*.31,0,Math.cos(a)*.33);
   dummy.scale.setScalar(.68+(j%3)*.17);dummy.updateMatrix();reeds.setMatrixAt(index++,dummy.matrix);
  }
  dummy.position.set(lx,ground(lx,lz)+.25,lz);dummy.rotation.set(0,i*.7,0);
  dummy.scale.setScalar(1);dummy.updateMatrix();buds.setMatrixAt(i,dummy.matrix);
 });
 groundcover.add(reeds,buds);
 let previous=-1;
 function update(progress=0,done=false,time=0){
  const {gate,flow,grove:hydration}=sluiceProgress(progress,done);
  shutter.position.y=.68+gate*1.0;wheel.rotation.z=gate*TAU*3;
  cable.scale.y=Math.max(.08,1-gate*.85);cable.position.y=1.64+gate*.44;
  material.uniforms.uTime.value=time;
  material.uniforms.uFront.value=T.MathUtils.lerp(gateCut,len,flow);
  material.uniforms.uTravel.value=flow>0&&flow<.995?1:0;
  groundcover.visible=hydration>.05;
  if(previous===hydration)return;
  for(const tree of grove){
   const {mesh,index}=tree.irrigation;
   tint.copy(dry).lerp(green,hydration);
   tree.color.copy(tint);
   if(mesh){mesh.setColorAt(index,tint);mesh.instanceColor.needsUpdate=true;}
  }
  if(groundcover.visible){
   reeds.material.color.lerpColors(dry,green,hydration);
   buds.visible=hydration>.72;
  }
  previous=hydration;
 }
 update();
 const dispose=()=>{
  material.dispose();
  amber.traverse(o=>o.material?.dispose());
 };
 return {group,solids,update,dispose,grove};
}
