import {buildKeeperStations,buildLastDoor} from './keeper-stations.js?v=chapter-order';
import * as T from './assets/three.module.js';
import {RIFT_REALM,riftContour} from './rift-data.js';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';
import {buildVegetation} from './environment-vegetation.js?v=stability-20261202';
import {createSluice} from './sluice-prop.js?v=worksites-order';
import {createCrossingProp} from './crossing-prop.js';
import {createMissionProp} from './realm-props.js?v=worksites-order';
import {REALM_ORDER,REALMS,RELIC_LOCATIONS,CAMPS} from './realm-data.js';
import {ARTIFACTS} from './artifact-data.js';
import {dressRealm} from './realm-dressing.js?v=night-20261124b';
import {createRealmSignature} from './realm-signatures.js?v=style-20261124';
import {addRealmInlays} from './realm-inlays.js?v=crossings-20261201';
import {addRealmPosters} from './realm-posters.js?v=style-20261124';
import {createLanternGlow} from './lantern-glow.js';
const TAU=Math.PI*2;
function ribbon(w,points,width,mat,offset=.025){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)));
 const sample=curve.getPoints(Math.max(16,points.length*13));
 const positions=[],uvs=[],crossing=[],indices=[];
 const columns=[-1,-.72,0,.72,1],stride=columns.length;
 for(let i=0;i<sample.length;i++){
  const p=sample[i],prev=sample[Math.max(0,i-1)],next=sample[Math.min(sample.length-1,i+1)];
  const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1;
  for(const side of columns){
   const x=p.x-dz/len*width/2*side,z=p.z+dx/len*width/2*side;
   positions.push(x,w.heightAt(x,z)+offset,z);
   uvs.push(x*.59,-z*.59);crossing.push(side);
  }
  if(i===sample.length-1)continue;
  for(let col=0;col<stride-1;col++){
   const j=i*stride+col;
   indices.push(j,j+1,j+stride,j+1,j+stride+1,j+stride);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geo.setAttribute('trailCrossing',new T.Float32BufferAttribute(crossing,1));
 geo.setIndex(indices);geo.computeVertexNormals();
 const m=w.add(geo,mat);m.castShadow=false;return sample.map(({x,z})=>[x,z]);
}
function vergeStones(w){
 const points=w.roadPaths.flatMap(path=>path.filter((_,index)=>index%5===1));
 const geometry=new T.IcosahedronGeometry(.20,1),p=geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  const factor=.83+.17*Math.sin(p.getX(i)*27+p.getZ(i)*39);
  p.setXYZ(i,p.getX(i)*factor,p.getY(i)*factor,p.getZ(i)*factor);
 }
 geometry.computeVertexNormals();
 const stones=new T.InstancedMesh(geometry,w.m('stone'),points.length*2);
 const transform=new T.Object3D(),color=new T.Color();
 let count=0;
 for(const [x,z] of points){
  for(let side of [-1,1]){
   const angle=Math.sin((x+z)*.12)*2.1,dx=Math.cos(angle)*side*2.15,dz=Math.sin(angle)*side*2.15;
   const sx=x+dx,sz=z+dz;
   if(w.isWater(sx,sz)||w.mapBuildings.some(b=>Math.hypot(sx-b.x,sz-b.z)<Math.max(b.w,b.d)*.65))continue;
   const size=.35+(1+Math.sin(x*5.7+z*13.9))*.33;
   transform.position.set(sx,w.heightAt(sx,sz)+.025,sz);
   transform.rotation.set(.19+Math.cos(x)*.27,angle+side,.14);
   transform.scale.set(size,.55*size,size*1.25);
   transform.updateMatrix();
   const tone=.74+.25*Math.sin(sz*4.4)**2;
   stones.setMatrixAt(count,transform.matrix);
   stones.setColorAt(count,color.setRGB(tone,tone,tone));
   count++;
  }
 }
 stones.count=count;
 stones.receiveShadow=true;
 stones.computeBoundingSphere();
 w.scene.add(stones);
}
function light(w,x,z,height=3.4,alwaysOn=false){
 if(w.realmId==='shaman'){const prop=createMissionProp('ember',w.art,w.realmId);prop.group.scale.setScalar(.72);prop.group.position.set(x,w.heightAt(x,z),z+1.3);prop.update(1,true,0);w.scene.add(prop.group);w.props.push(prop);for(const solid of prop.solids)w.collide(solid,'path-brazier-'+solid.uuid);return;}
 const g=w.group(x,z),metal=w.m('metal','#46505a'),post=w.box(.12,height,.12,w.m('timber'),0,height/2,0,g);w.collide(post,'lamp-'+post.uuid);
 const brass=w.m('metal','#8a633e');
 w.box(.36,.070,.36,metal,0,height-.07,0,g);
 w.box(.38,.022,.38,brass,0,height-.035,0,g);
 for(const sideX of [-1,1])for(const sideZ of [-1,1]){
  const rail=w.box(.027,.42,.027,metal,sideX*.168,height+.175,sideZ*.168,g);
  rail.rotation.z=-sideX*.115;
  rail.rotation.x=sideZ*.115;
 }
 const roof=w.cyl(.093,.337,.17,metal,0,height+.455,0,g,4);
 roof.rotation.y=Math.PI/4;
 w.box(.475,.024,.475,brass,0,height+.372,0,g);
 w.cyl(.032,.068,.07,metal,0,height+.57,0,g,8);
 w.add(new T.SphereGeometry(.036,10,8),brass,0,height+.622,0,g);
 w.cyl(.045,.090,.08,metal,0,height+.016,0,g,12);

 const glass=new T.MeshBasicMaterial({color:'#d2a471',opacity:.14,transparent:true,depthWrite:false});
 const pane=w.add(new T.CylinderGeometry(.263,.203,.39,4,1,true),glass,0,height+.177,0,g);
 pane.rotation.y=Math.PI/4;
 pane.castShadow=pane.receiveShadow=false;
 pane.renderOrder=3;
 const glow=createLanternGlow({width:.19,height:.255,haloWidth:.74,haloHeight:.70,haloOpacity:.34,clock:w.art.time,phase:x*.37+z*.19});
 glow.position.y=height+.177;
 g.add(glow);

 const source=new T.PointLight('#ffc588',11.6,15,2);
 source.position.y=height-.65;
 source.userData.streetLamp=true;
 source.userData.alwaysOn=alwaysOn;
 g.add(source);
 w.lamps.push({glow,alwaysOn});
}

function sign(w,x,z,labels,yaw=0){const g=w.group(x,z);g.rotation.y=yaw;const post=w.box(.12,2.4,.12,w.m('timber'),0,1.2,0,g);w.collide(post,'sign-'+g.uuid);labels.forEach((text,i)=>{const board=w.box(2.1,.34,.12,w.m('timber'),0,2.15-i*.4,0,g);w.collide(board,'sign-'+g.uuid);const cv=document.createElement('canvas');cv.width=512;cv.height=96;const c=cv.getContext('2d');c.fillStyle=w.art.theme.accent;c.font='500 24px Manrope,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,48);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false});const label=w.add(new T.PlaneGeometry(2,.32),mat,0,2.15-i*.4,.068,g);label.castShadow=false;});}
function tent(w,x,z,scale=1){const g=w.group(x,z);const canopy=w.add(new T.ConeGeometry(3.0,4.8,32,1,true,.42,TAU-.84),w.m('cloth'),0,2.4,0,g);canopy.material.side=T.DoubleSide;for(let i=0;i<12;i++){const a=.42+i/(11)*(TAU-.84),pole=w.cyl(.035,.06,5.3,w.m('timber'),Math.sin(a)*1.4,2.3,Math.cos(a)*1.4,g,7);pole.rotation.z=Math.cos(a)*-.54;pole.rotation.x=Math.sin(a)*.54;}g.scale.setScalar(scale);for(let i=0;i<16;i++){const a=.42+(i+.5)/16*(TAU-.84),px=x+Math.sin(a)*2.8*scale,pz=z+Math.cos(a)*2.8*scale;w.collisions.box(px,pz,.95*scale,.12,Math.PI/2-a,w.heightAt(x,z),w.heightAt(x,z)+2.7*scale,'tent-'+g.uuid);}return g;}
function mission(w,spec,index){const prop=spec.type==='bridge'?createCrossingProp(w,w.crossing):spec.type==='sluice'?createSluice(w,spec.at):createMissionProp(spec.type,w.art,w.realmId),g=prop.group;if(!['bridge','sluice'].includes(spec.type))g.position.set(spec.at[0],w.heightAt(...spec.at),spec.at[1]);w.scene.add(g);const node={kind:'mission',id:w.realmId,index,spec,x:spec.at[0]+(prop.anchor?.[0]??0),z:spec.at[1]+(prop.anchor?.[1]??0),mesh:g,prop,duration:spec.duration,name:spec.name,verb:spec.verb};w.objects.push(node);if(spec.delivery){const marker=w.group(...spec.deliver),ring=w.add(new T.TorusGeometry(.85,.035,8,48),w.mat(w.art.theme.accent,{emissive:w.art.theme.accent,emissiveIntensity:.7}),0,.08,0,marker);ring.rotation.x=-Math.PI/2;w.objects.push({kind:'delivery',id:w.realmId,index,spec,x:spec.deliver[0],z:spec.deliver[1],mesh:marker,duration:1.2,name:w.realmId==='shaman'?'Чаша живого огня':'Помост сцены',verb:w.realmId==='shaman'?'Перенести огонь':'Поставить ящик'});}return node;}
function worksiteSurroundings(w){
 if(w.realmId==='ivan'){
  const [x,z]=w.realm.missions[0].at;
  w.mapBuildings.push({x,z:z-15.41,w:14.5,d:13.5,yaw:0});
  return;
 }
 if(w.realmId==='granat'){
  const [x,z]=w.realm.missions[2].at;
  w.house(x,z-7.40,6.6,4.50,4.0,'#a89173','#715347');
  w.mapBuildings.push({x,z:z-7.4,w:6.6,d:4.5,yaw:0});
  const sortingBench=w.group(x,z-1.65);
  const wood=w.m('timber'),stone=w.m('stone');
  const slab=w.box(1.70,.10,.95,wood,0,.70,.05,sortingBench);
  w.collide(slab,'warehouse-bench');
  for(const a of [-.67,.67])for(const b of [-.35,.35]){
   const leg=w.box(.12,.65,.14,stone,a,.34,b,sortingBench);
   w.collide(leg,'warehouse-bench');
  }
  return;
 }
 if(w.realmId==='shaman'){
  const [x,z]=w.realm.missions[1].at;
  tent(w,x-4.1,z-6.1,1.08);
  const shelter=w.group(x,z-4.1);
  const stone=w.m('stone'),bark=w.m('bark');
  for(const side of [-1,1]){
   const seat=w.cyl(.17,.21,1.62,bark,side*1.7,.28,0,shelter,14);
   seat.rotation.z=Math.PI/2;w.collide(seat,'ember-shelter');
   w.box(.82,.14,.82,stone,side*1.7,.07,0,shelter);
  }
  const bowl=w.cyl(.65,.79,.51,stone,0,.26,-.37,shelter,18);
  w.collide(bowl,'ember-shelter');
  w.cyl(.63,.60,.052,w.m('metal'),0,.516,-.37,shelter,18);
 }
}
function portal(w){const [x,z]=w.realm.portal,g=w.group(x,z),stone=w.m('stone'),gold=w.m('gold');for(const side of[-1,1]){const p=w.box(.65,4.3,.72,stone,side*2.0,2.15,0,g);w.collide(p,'portal-pillar-'+side);w.box(.95,.2,.96,gold,side*2.0,4.25,0,g);}const arch=w.add(new T.TorusGeometry(2.0,.29,12,56,Math.PI),stone,0,4.2,0,g);arch.castShadow=true;for(let i=0;i<11;i++){const a=i/10*Math.PI;w.add(new T.OctahedronGeometry(.08,1),gold,Math.cos(a)*2,4.2+Math.sin(a)*2,.31,g);}
 const next=REALM_ORDER[REALM_ORDER.indexOf(w.realmId)+1],file=next?({ivan:'ivan.webp',granat:'granat.webp',shaman:'shaman.webp',ermak:'ermak.webp'})[next]:'prologue-art.jpg',tex=new T.TextureLoader().load('assets/'+file);tex.colorSpace=T.SRGBColorSpace;
 const material=new T.ShaderMaterial({uniforms:{uTime:{value:0},uOpen:{value:0},uLabel:{value:tex},uAccent:{value:new T.Color(w.art.theme.accent)}},side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;uniform sampler2D uLabel;uniform float uTime;uniform float uOpen;uniform vec3 uAccent;void main(){vec2 p=(vUv-.5)*2.;float d=length(p*vec2(.8,1.));float edge=smoothstep(.5,1.,d);vec2 uv=vUv+vec2(sin(vUv.y*14.-uTime*.8),cos(vUv.x*9.+uTime))*.006*uOpen;vec3 art=texture2D(uLabel,uv).rgb;vec3 col=mix(art*.13,art*.8+uAccent*(.15+edge*.35),uOpen);float alpha=1.-smoothstep(.94,1.,d);gl_FragColor=vec4(col,alpha*(.92+uOpen*.06));}'});w.add(new T.PlaneGeometry(3.5,5.5),material,0,2.9,0,g).castShadow=false;w.portalMaterial=material;w.objects.push({kind:'portal',id:w.realmId,x,z,mesh:g,name:next?'Врата: '+REALMS[next].subtitle:'Дорога домой',verb:'Пройти через врата'});
 const steps=w.box(5.2,.25,2.2,stone,0,.1,0,g);steps.castShadow=false;sign(w,x+4.1,z+3,[next?'За следующей этикеткой':'Последний шаг домой'],.1);}
function relic(w,id,index){const data=ARTIFACTS.find(a=>a.id===id),[x,z]=RELIC_LOCATIONS[index],g=w.group(x,z),wood=w.m('timber'),gold=w.m('gold');let update,solids=[];
 if(data.type==='mine'){const prop=createMissionProp('ore',w.art,w.realmId,{landmark:false});g.add(prop.group);solids=prop.solids;update=prop.update;}
 else if(data.type==='dig'){const mound=w.add(new T.SphereGeometry(1,24,12),w.m('ground'),0,.16,-1.0,g);mound.scale.set(1.1,.32,.85);const ruin=w.box(.45,.3,.6,w.m('stone'),.6,.22,-.8,g);solids=[ruin];update=(p,done)=>{mound.scale.y=.32*(1-(done?1:p)*.85);};}
 else{const body=w.box(1.5,.8,1.0,wood,0,.44,-1.1,g),lid=new T.Group();lid.position.set(0,.84,-1.6);g.add(lid);w.box(1.54,.16,1.03,wood,0,.08,.5,lid);for(const side of[-.5,.5]){w.box(.08,.83,1.04,gold,side,.44,-1.1,g);w.box(.08,.18,1.05,gold,side,.09,.5,lid);}w.box(.18,.25,.08,gold,0,.78,-.56,g);solids=[body];update=(p,done)=>{const open=done?1:data.type==='align'?T.MathUtils.smoothstep(p,.70,1):T.MathUtils.smoothstep(p,.12,.87);lid.rotation.x=-open*1.65;};}
 const gem=w.add(new T.OctahedronGeometry(.20,1),w.mat(data.color,{emissive:data.color,emissiveIntensity:1.05,metalness:.35}),0,1.28,-1,g);const wrapped=(p,done,t)=>{update(p,done,t);gem.visible=!done&&(data.type==='mine'||p>.64);gem.rotation.y=t*.45;gem.position.y=data.type==='mine'?1.25+Math.sin(t*1.6)*.065:.24+T.MathUtils.smoothstep(p,.64,1)*.92;};w.objects.push({kind:'relic',id,index,data,x,z,mesh:g,prop:{solids,update:wrapped},duration:3.3,name:data.name,verb:data.type==='mine'?'Добыть артефакт':data.type==='dig'?'Раскопать тайник':'Открыть ларец',spec:{tool:data.type==='mine'?'pickaxe':data.type==='dig'?'shovel':'wrench'}});}
function grass(w){
 const blades=(count,segments)=>{
  const parts=[];
  for(let j=0;j<count;j++){
   const h=.23+(j%4)*.08,geo=new T.PlaneGeometry(.053,h,1,segments);
   geo.translate(0,h/2,0);const p=geo.attributes.position;
   for(let i=0;i<p.count;i++){
    const t=p.getY(i)/h;p.setX(i,p.getX(i)*(1-t*.98)+t*t*.07);p.setZ(i,t*t*.04);
   }
   geo.rotateY(j*2.399);geo.translate(Math.sin(j*2.4)*.18,0,Math.cos(j*2.4)*.18);parts.push(geo);
  }
  const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());return geometry;
 };
 const detailed=blades(7,3),distant=blades(5,2);
 w.grassGeometry={detailed,distant};
 const mat=new T.MeshStandardMaterial({color:w.realmId==='ivan'?'#b2a35a':w.realmId==='granat'?'#828577':'#73927c',side:T.DoubleSide,roughness:.9});w.art.stylize(mat,'living-grass');const original=mat.onBeforeCompile;mat.onBeforeCompile=shader=>{original(shader);shader.uniforms.uGrassTime=w.art.time;shader.vertexShader='uniform float uGrassTime;varying float vBladeHeight;\n'+shader.vertexShader;shader.fragmentShader='varying float vBladeHeight;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.22,.36,.28),vec3(.78,.85,.62),clamp(vBladeHeight,0.,1.));');shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBladeHeight=position.y/.42;\n#ifdef USE_INSTANCING\nvec3 grassBase=instanceMatrix[3].xyz;float grassWave=sin(uGrassTime*1.4+grassBase.x*.36+grassBase.z*.27);transformed.x+=grassWave*position.y*position.y*.35;\n#endif');};
 const cells=new Map(),roadCells=new Map(),cellSize=28,roadSize=4,limit=w.budget.grass;
 const roadKey=(x,z)=>Math.floor(x/roadSize)+'|'+Math.floor(z/roadSize);
 for(const path of w.roadPaths)for(const point of path){
  const key=roadKey(point[0],point[1]),list=roadCells.get(key)||[];
  list.push(point);roadCells.set(key,list);
 }
 const nearRoad=(x,z)=>{
  const cx=Math.floor(x/roadSize),cz=Math.floor(z/roadSize);
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const road=roadCells.get((cx+dx)+'|'+(cz+dz));
   if(road?.some(v=>(x-v[0])**2+(z-v[1])**2<2.89))return true;
  }
  return false;
 };
 let count=0;
 for(let i=0;i<limit*5&&count<limit;i++){
  const a=w.rng()*TAU,r=8+w.rng()**.75*(w.realm.radius-18),x=Math.cos(a)*r,z=Math.sin(a)*r*.91;
  if(w.isWater(x,z)||r<9||w.realmId==='granat'&&r<69||
    w.objects.some(o=>(x-o.x)**2+(z-o.z)**2<10.24)||
    w.mapBuildings.some(b=>(x-b.x)**2+(z-b.z)**2<(Math.max(b.w,b.d)*.76)**2)||nearRoad(x,z))continue;
  const patch=Math.sin(x*.23)*Math.cos(z*.17)+Math.sin(x*.071+z*.12)*.7;
  if(patch<-.5&&w.rng()>.18)continue;
  const key=Math.floor(x/cellSize)+'|'+Math.floor(z/cellSize),list=cells.get(key)||[];
  list.push([x,z,w.rng()*TAU,.72+w.rng()*.83,.65+w.rng()*.3,.75+w.rng()*.25,.67+w.rng()*.25]);
  cells.set(key,list);count++;
 }
 const dummy=new T.Object3D(),color=new T.Color();
 w.grassCells=[];
 for(const list of cells.values()){
  const mesh=new T.InstancedMesh(distant,mat,list.length);
  list.forEach(([x,z,yaw,size,r,g,b],i)=>{
   dummy.position.set(x,w.heightAt(x,z)+.01,z);dummy.rotation.y=yaw;dummy.scale.setScalar(size);
   dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.setRGB(r,g,b));
  });
  mesh.computeBoundingSphere();
  mesh.receiveShadow=true;mesh.userData.skipHeight=true;w.scene.add(mesh);w.grassCells.push(mesh);
 }
}

function field(w,cx,cz,size){
 const parts=[],stem=new T.CylinderGeometry(.006,.011,.82,4);
 stem.translate(0,.41,0);parts.push(stem);
 // Keep the shape of a wheat head, using a tapered ear for each stalk.
 const ear=new T.SphereGeometry(.042,5,4);
 ear.scale(.68,3.4,.70);ear.translate(0,.9,0);parts.push(ear);
 const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
 const count=w.budget.compact?480:650,mesh=new T.InstancedMesh(geometry,w.mat('#dbac42'),count),dummy=new T.Object3D();
 for(let i=0;i<count;i++){
  const x=cx+(w.rng()-.5)*size,z=cz+(w.rng()-.5)*size;
  dummy.position.set(x,w.heightAt(x,z),z);dummy.rotation.set(0,w.rng()*TAU,(w.rng()-.5)*.15);
  dummy.scale.setScalar(.65+w.rng()*.4);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
 }
 mesh.computeBoundingSphere();mesh.receiveShadow=true;w.scene.add(mesh);
}

function optimize(w){const skip=new Set([w.ground,...w.objects.map(o=>o.mesh)]),groups=new Map();w.scene.updateMatrixWorld(true);w.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material||Array.isArray(o.material)||o.material.isShaderMaterial||o.geometry.attributes.position.count>12000)return;let p=o;while(p){if(skip.has(p)||p.userData.skipHeight||p.userData.character)return;p=p.parent;}const key=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow,list=groups.get(key)||[];list.push(o);groups.set(key,list);});for(const entries of groups.values()){if(entries.length<3)continue;const list=entries.map(o=>{let g=o.geometry.clone();if(g.index)g=g.toNonIndexed();for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);g.applyMatrix4(o.matrixWorld);return g;}),merged=mergeGeometries(list);if(!merged)continue;const mesh=w.add(merged,entries[0].material);mesh.castShadow=entries[0].castShadow;mesh.receiveShadow=entries[0].receiveShadow;entries.forEach(o=>o.removeFromParent());list.forEach(g=>g.dispose());}}
export function buildRealm(w){
 const R=w.realm.radius,groundGeo=new T.PlaneGeometry(R*2.2,R*2.05,w.budget.compact?132:164,w.budget.compact?128:156),p=groundGeo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,w.heightAt(p.getX(i),-p.getY(i)));groundGeo.computeVertexNormals();w.ground=w.add(groundGeo,w.art.groundMaterial());w.ground.rotation.x=-Math.PI/2;w.ground.castShadow=false;w.ground.receiveShadow=true;
 if(w.realmId===RIFT_REALM){
  const points=[];
  for(const [a,b] of riftContour(w.realm)){
   points.push(a[0],w.heightAt(...a)+.22,a[1],b[0],w.heightAt(...b)+.22,b[1]);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const glint=new T.LineSegments(geo,new T.LineBasicMaterial({color:'#d17aa7',transparent:true,opacity:.35}));
  w.scene.add(glint);
 }
 const river=w.riverSurface();
 const water=new T.ShaderMaterial({
  uniforms:{uColor:{value:new T.Color(w.art.theme.water)},uTime:w.art.time},
  side:T.DoubleSide,
  vertexShader:`varying vec3 vWater;
   void main(){vWater=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWater,1.);}`,
  fragmentShader:`varying vec3 vWater;uniform vec3 uColor;uniform float uTime;
   void main(){
    vec2 p=vWater.xz;
    float shift=sin(p.x*.62+uTime*.57)*.56+sin(p.x*1.36+p.y*.19)*.22;
    float waves=sin(p.y*2.9+shift-uTime*1.28);
    float breaks=smoothstep(.33,1.,sin(p.x*1.5+p.y*.43+uTime*.26)*sin(p.x*.55-p.y*.68));
    float glint=smoothstep(.72,1.,waves)*breaks;
    vec3 surface=uColor*(1.12+.14*waves)+vec3(.014,.028,.034)+vec3(.028,.057,.063)*glint;
    gl_FragColor=vec4(surface,1.);
   }`
 });
 const seaY=river?Math.min(-3.7,river.height-river.depth-.6):-3.7;
 const sea=w.add(new T.PlaneGeometry(900,900),water,0,seaY,0);sea.rotation.x=-Math.PI/2;sea.castShadow=false;
 if(river){
  const vertices=[],indices=[],steps=Math.ceil(R);
  for(let i=0;i<=steps;i++){
   const z=T.MathUtils.lerp(-R,R,i/steps),x=w.riverX(z),width=river.halfWidth;
   vertices.push(x-width,river.height,z,x+width,river.height,z);
   if(i<steps){const k=i*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const surface=w.add(geometry,water);
  surface.castShadow=surface.receiveShadow=false;
 }
 // Paths connect inhabited hubs, work sites, camps, ruins and the next label gate.
 const roadMat=w.art.roadMaterial();for(const spec of w.realm.missions.slice(0,3)){const [x,z]=spec.at,points=[[0,12],[x*.25+8,z*.30+9],[x*.65-4,z*.72],[x,z]];w.roadPaths.push(ribbon(w,points,3.4,roadMat));}w.roadPaths.push(ribbon(w,[[0,12],[-13,-20],[8,-72],w.realm.portal],3.7,roadMat));const loop=[];for(let i=0;i<=16;i++){const a=i/16*TAU;loop.push([Math.sin(a)*95,Math.cos(a)*89]);}w.roadPaths.push(ribbon(w,loop,2.5,roadMat));
 const plaza=w.add(new T.CircleGeometry(w.realmId==='granat'?17:w.realmId==='shaman'?7:12,80),w.realmId==='ivan'?w.ground.material:w.realmId==='shaman'?w.m('ground'):w.m('stone'),0,.02,0);const puv=plaza.geometry.attributes.uv,pp=plaza.geometry.attributes.position;for(let i=0;i<puv.count;i++)puv.setXY(i,w.realmId==='ivan'?pp.getX(i)/(R*2.2)+.5:pp.getX(i)*.35,w.realmId==='ivan'?pp.getY(i)/(R*2.05)+.5:pp.getY(i)*.35);plaza.rotation.x=-Math.PI/2;plaza.castShadow=false;
 // Realm-specific settlement silhouettes, not the same buildings recoloured four times.
 if(w.realmId==='shaman'){for(const [x,z,s]of[[-17,8,.8],[18,12,.9],[-18,-13,.75],[29,-24,.8],[-84,51,.7]])tent(w,x,z,s);}
 else{const homes=w.realmId==='granat'?[[ -22,23],[23,24],[-32,4],[31,2],[-30,-20],[31,-22],[-15,-37],[17,-39],[-45,28],[46,26],[-49,-5],[50,-3],[-72,62],[74,66],[92,-36],[-85,-40]]:[[-19,11],[18,13],[-24,-15],[23,-18],[-37,25],[38,27],[94,83],[-92,5],[-75,-84],[84,-84]];for(let i=0;i<homes.length;i++){const [x,z]=homes[i],width=4.4+(i%3)*.7,depth=4+(i%2)*.8,height=w.realmId==='granat'?5+(i%3)*.7:w.realmId==='ermak'?4.5+(i%2):3.4+(i%3)*.5,yaw=(i%2?-.12:.12);w.house(x,z,width,depth,height,'#fff',w.realmId==='granat'?'#824e43':'#3a5060',yaw);w.mapBuildings.push({x,z,w:width,d:depth,yaw});}}
 if(w.realmId==='ermak'){for(const x of[-10,10]){const g=w.group(x,-11),tower=w.cyl(1.6,1.9,7,w.m('stone'),0,3.5,0,g,20);w.collide(tower,'fort-'+x);for(let j=0;j<9;j++){const a=j/9*TAU;w.box(.45,.65,.45,w.m('stone'),Math.cos(a)*1.55,7.2,Math.sin(a)*1.55,g);}}}
 if(w.realmId==='ivan'){for(const [x,z]of[[-48,24],[50,77],[-78,-51]])field(w,x,z,25);for(const[x,z]of[[-42,40],[43,86],[-76,-36]])w.fence(x,z,17,.25);}
 worksiteSurroundings(w);
 w.realm.missions.forEach((spec,i)=>mission(w,spec,i));w.realm.relics.forEach((id,i)=>relic(w,id,i));portal(w);
 CAMPS.forEach(([x,z],i)=>{
  const prop=createMissionProp('ember',w.art,w.realmId);
  prop.group.position.set(x,w.heightAt(x,z),z);
  w.scene.add(prop.group);
  const seatZ=1.64;
  const yaw=[0,Math.PI*.25,-Math.PI*.25,Math.PI*.5,-Math.PI*.5,Math.PI].find(angle=>{
   const dx=Math.sin(angle),dz=Math.cos(angle);
   return w.walkable(x+dx*.98,z+dz*.98,.49)&&w.walkable(x+dx*seatZ,z+dz*seatZ,.49);
  })??0;
  prop.group.rotation.y=yaw;
  const seatHeight=w.heightAt(x+Math.sin(yaw)*seatZ,z+Math.cos(yaw)*seatZ)-prop.group.position.y;
  const seat=w.cyl(.235,.25,1.52,w.m('bark'),0,seatHeight+.26,seatZ,prop.group,12);
  seat.rotation.z=Math.PI/2;
  w.collide(seat,'camp-seat-'+i);
  for(const end of [-.54,.54])w.box(.16,.18,.52,w.m('timber'),end,seatHeight+.10,seatZ,prop.group);
  w.objects.push({kind:'camp',id:'camp-'+i,x,z,mesh:prop.group,prop,seatTop:[0,seatHeight+.493,seatZ],name:'Дорожный костёр '+(i+1),verb:'Отдохнуть у костра'});
  w.roadPaths.push(ribbon(w,[[x*.8,z*.8],[x,z]],2.2,roadMat));
 });
 for(let i=0;i<5;i++){const loc=i===0?[0,0]:w.realm.missions[i-1].at;w.landmarks.push({id:'landmark-'+i,x:loc[0],z:loc[1],name:w.realm.landmarks[i]});}
 for(const[x,z]of[[-10,17],[18,39],[-25,-31],[10,-72]])sign(w,x,z,[w.realm.landmarks[1],w.realm.landmarks[2]],.3);
 if(w.realmId==='granat'){for(const[x,z]of[[-10,7],[10,7],[-10,-8],[10,-8]])light(w,x,z,2.8,true);for(let i=0;i<19;i++){const a=i/19*TAU;light(w,Math.sin(a)*43,Math.cos(a)*40,3.2+(i%3)*.3);}for(let i=0;i<8;i++)light(w,(i%2?-1:1)*11,-35-i*9,3.5);}
 else for(const[x,z]of[[-10,7],[10,7],[-10,-8],[10,-8],[-25,34],[30,33],[-37,46],[41,39],[17,-42],[-15,-72],[-10,-105],[10,-105]])light(w,x,z,2.8);
 dressRealm(w);addRealmInlays(w);addRealmPosters(w);
 const signature=createRealmSignature(w.realmId,w.art),signatureAt={ivan:[8,-6],granat:[10,-2],shaman:[9,-5],ermak:[-8,-4]}[w.realmId],signatureNames={ivan:'Звёздная арка живописца',granat:'Гранатовый фонтан',shaman:'Врата лесной памяти',ermak:'Камень золотых маршрутов'};
 signature.group.position.set(signatureAt[0],w.heightAt(...signatureAt),signatureAt[1]);w.scene.add(signature.group);const signatureMats=new Set();signature.group.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])signatureMats.add(m);if(o.isPointLight)o.intensity*=4;});for(const mat of signatureMats)if(mat.isMeshStandardMaterial)w.art.stylize(mat,'signature-'+mat.uuid);for(const mesh of signature.solids)w.collide(mesh,'signature-'+mesh.uuid);w.signatureAssets.push(signature);w.landmarks.push({id:'signature',x:signatureAt[0],z:signatureAt[1],name:signatureNames[w.realmId]});
 if(w.realmId==='ermak')buildLastDoor(w);
 buildKeeperStations(w);
 // Forest belts gather into groves; roads and working areas remain clear.
 const treeCount={ivan:340,granat:240,shaman:460,ermak:370}[w.realmId];let planted=0;for(let i=0;i<6500&&planted<treeCount;i++){const a=w.rng()*TAU,r=25+Math.sqrt(w.rng())*(R-35),x=Math.cos(a)*r,z=Math.sin(a)*r*.88;if(w.isWater(x,z)||Math.hypot(x,z)<24||w.objects.some(o=>Math.hypot(x-o.x,z-o.z)<(o.spec?.type==='bridge'?17:8))||w.mapBuildings.some(b=>Math.hypot(x-b.x,z-b.z)<Math.max(b.w,b.d)+2)||w.treePlacements.some(t=>Math.hypot(x-t.x,z-t.z)<2.3))continue;let onRoad=false;for(const path of w.roadPaths){if(path.some(p=>Math.hypot(x-p[0],z-p[1])<3.1)){onRoad=true;break;}}if(onRoad)continue;const type=w.realmId==='ivan'?(w.rng()>.16?'cypress':'broad'):w.realmId==='granat'?'broad':'pine';w.tree(type,x,z,.85+w.rng()*1.05);planted++;}
 for(let i=0;i<35;i++){const a=w.rng()*TAU,r=35+w.rng()*(R-48),x=Math.cos(a)*r,z=Math.sin(a)*r*.87;if(w.objects.some(o=>Math.hypot(x-o.x,z-o.z)<10)||w.isWater(x,z))continue;w.rock(x,z,.5+w.rng()*2.1);}
 vergeStones(w);buildVegetation(w);grass(w);
 const target=w.add(new T.TorusGeometry(.45,.025,6,40),new T.MeshBasicMaterial({color:w.art.theme.accent}),0,.09,0);target.rotation.x=-Math.PI/2;target.visible=false;target.castShadow=false;w.target=target;
 optimize(w);
}
