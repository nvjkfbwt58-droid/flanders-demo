import * as T from './assets/three.module.js';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';
const TAU=Math.PI*2;
const vertex=`attribute float aPhase;attribute float aScale;varying float vGlow;uniform float uTime;uniform float uPixelRatio;void main(){vec3 p=position;float cycle=uTime*.43+aPhase;p.x+=sin(cycle)*.55+sin(cycle*.67+aPhase)*.25;p.z+=cos(cycle*.77)*.48;p.y+=sin(cycle*1.3)*.22;vec4 mv=modelViewMatrix*vec4(p,1.);float pulse=pow(.5+.5*sin(uTime*(.8+fract(aPhase)*.6)+aPhase*3.),2.);vGlow=mix(.05,1.,pulse);gl_PointSize=min(15.,aScale*uPixelRatio*210./max(3.,-mv.z));gl_Position=projectionMatrix*mv;}`;
const fragment=`varying float vGlow;uniform vec3 uColor;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float core=exp(-r*r*26.);float halo=exp(-r*r*5.)*.20;gl_FragColor=vec4(uColor*(core*3.4+halo)*vGlow,1.);}`;
export class NightLife{
 constructor(w){this.w=w;this.floorCells=[];this.mist=[];this.materials=[];this.group=new T.Group();this.group.name='night-atmosphere';w.scene.add(this.group);const count=w.realmId==='shaman'?170:95,positions=[],phase=[],scale=[];
  // Fireflies belong to clearings and banks rather than forming a screen-wide particle filter.
  const clusters=[[-17,17],[17,19],[-38,-26],[40,42],[-60,47],[52,-65],[0,-90],[-86,18],[84,69]];
  for(let i=0;i<count;i++){const c=clusters[i%clusters.length],a=w.rng()*TAU,r=Math.sqrt(w.rng())*10,x=c[0]+Math.cos(a)*r,z=c[1]+Math.sin(a)*r;if(w.isWater(x,z)||w.mapBuildings.some(b=>Math.hypot(x-b.x,z-b.z)<5))continue;positions.push(x,w.heightAt(x,z)+.45+w.rng()*2.1,z);phase.push(w.rng()*TAU*7);scale.push(.35+w.rng()*.75);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('aPhase',new T.Float32BufferAttribute(phase,1));geo.setAttribute('aScale',new T.Float32BufferAttribute(scale,1));this.uniforms={uTime:w.art.time,uPixelRatio:{value:w.renderer.getPixelRatio()},uColor:{value:new T.Color(w.realmId==='shaman'?'#83f5c4':'#ffe18a')}};const mat=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});this.materials.push(mat);const points=new T.Points(geo,mat);points.frustumCulled=false;this.group.add(points);
  this.mistMaterial=new T.ShaderMaterial({uniforms:{uTime:w.art.time,uColor:{value:new T.Color(w.art.theme.fog)}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 vUv;uniform float uTime;uniform vec3 uColor;float noise(vec2 p){return sin(p.x*2.+sin(p.y*1.3))*sin(p.y*1.7+cos(p.x*.8));}void main(){float edge=pow(max(0.,1.-length((vUv-.5)*2.)),1.8);float wisps=.5+.5*noise(vUv*6.+vec2(uTime*.015,-uTime*.009));float a=edge*wisps*.10;gl_FragColor=vec4(uColor*1.25,a);}`});
  for(let i=0;i<14;i++){const a=i/14*TAU,r=28+(i%4)*19,x=Math.cos(a)*r,z=Math.sin(a)*r;const mesh=new T.Mesh(new T.PlaneGeometry(24+w.rng()*20,3.2),this.mistMaterial);mesh.position.set(x,w.heightAt(x,z)+.85,z);mesh.rotation.y=a+.5;mesh.userData.anchorX=x;this.group.add(mesh);this.mist.push(mesh);}
  // Small blue bells near the paths, kept sparse and at their real world depth.
  this.addWildflowers();this.addForestFloor();this.practicals=[];w.scene.traverse(o=>{if(o.isPointLight){this.practicals.push({source:o,position:new T.Vector3(),distance:0});o.visible=false;}});this.lightPool=Array.from({length:w.budget.compact?4:6},()=>{const light=new T.PointLight('#ffd497',0,16,2);this.group.add(light);return light;});
  this.nearLights=[];this.nextCull=-Infinity;
 }
 addWildflowers(){const w=this.w,geo=new T.SphereGeometry(.035,6,4),mat=new T.MeshStandardMaterial({color:w.realmId==='granat'?'#c788a6':'#87a4d4',emissive:w.realmId==='granat'?'#c4738e':'#537db7',emissiveIntensity:.12,roughness:.85}),count=380,matrices=[],d=new T.Object3D();let n=0;for(let i=0;i<1200&&n<count;i++){const x=(w.rng()-.5)*145,z=(w.rng()-.5)*145;if(Math.hypot(x,z)<15||w.isWater(x,z)||w.objects.some(o=>Math.hypot(x-o.x,z-o.z)<5)||w.mapBuildings.some(b=>Math.hypot(x-b.x,z-b.z)<7))continue;const base=w.heightAt(x,z);d.position.set(x,base+.18+w.rng()*.12,z);d.scale.set(1.1,.8,1.1);d.rotation.set(0,w.rng()*TAU,0);d.updateMatrix();matrices.push(d.matrix.clone());n++;}this.materials.push(mat);this.addFloorCells(geo,mat,matrices);}
 addForestFloor(){
  const w=this.w,d=new T.Object3D(),leafParts=[];
  for(let frond=0;frond<6;frond++){const a=frond/6*TAU;for(let j=1;j<=7;j++)for(const side of[-1,1]){const t=j/8,len=.18*Math.sin(t*Math.PI),geo=new T.PlaneGeometry(len,.045,1,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const u=(p.getX(i)/len+.5);p.setZ(i,Math.sin(u*Math.PI)*.025);p.setY(i,p.getY(i)*(1-u*.8));}geo.rotateX(-1.0);geo.rotateY(a+side*.7);geo.translate(Math.sin(a)*t*.37,Math.sin(t*2)*.30,Math.cos(a)*t*.37);leafParts.push(geo);}}
  const fernGeo=mergeGeometries(leafParts);leafParts.forEach(g=>g.dispose());const fernMat=new T.MeshStandardMaterial({color:'#52775e',roughness:.95,side:T.DoubleSide});w.art.stylize(fernMat,'ferns');this.materials.push(fernMat);const ferns=[];let n=0;for(let i=0;i<2500&&n<420;i++){const tree=w.treePlacements[i%w.treePlacements.length],a=w.rng()*TAU,r=1.3+w.rng()*2.4,x=tree.x+Math.cos(a)*r,z=tree.z+Math.sin(a)*r;if(w.isWater(x,z)||w.realmId==='granat'&&Math.hypot(x,z)<65||w.objects.some(o=>Math.hypot(x-o.x,z-o.z)<4))continue;d.position.set(x,w.heightAt(x,z)+.02,z);d.rotation.set(0,w.rng()*TAU,0);d.scale.setScalar(.8+w.rng()*1.4);d.updateMatrix();ferns.push(d.matrix.clone());n++;}this.addFloorCells(fernGeo,fernMat,ferns,34);
  const stones=[];n=0;for(let i=0;i<2000&&n<650;i++){const x=(w.rng()-.5)*210,z=(w.rng()-.5)*210;if(w.isWater(x,z)||Math.hypot(x,z)<10||w.realmId==='granat'&&Math.hypot(x,z)<66)continue;const s=.04+w.rng()*.12;d.position.set(x,w.heightAt(x,z)+s*.17,z);d.rotation.set(w.rng(),w.rng()*TAU,w.rng());d.scale.set(s,s*.5,s*(.8+w.rng()*.8));d.updateMatrix();stones.push(d.matrix.clone());n++;}this.addFloorCells(new T.IcosahedronGeometry(1,0),w.m('stone'),stones,32);
 }
 addFloorCells(geometry,material,matrices,range=32){
  const cells=new Map();
  for(const matrix of matrices){
   const key=Math.floor(matrix.elements[12]/16)+'|'+Math.floor(matrix.elements[14]/16);
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(matrix);
  }
  for(const cell of cells.values()){
   const mesh=new T.InstancedMesh(geometry,material,cell.length);
   cell.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
   mesh.receiveShadow=true;
   mesh.computeBoundingSphere();
   this.group.add(mesh);
   this.floorCells.push({mesh,limit:(range+mesh.boundingSphere.radius)**2});
  }
 }
 addMoonShafts(){const w=this.w,material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:w.art.time,uColor:{value:new T.Color(w.realmId==='granat'?'#9281cc':'#658cba')}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform float uTime;uniform vec3 uColor;void main(){float width=sin(vUv.x*3.14159);float fade=sin(vUv.y*3.14159);float streak=.75+.25*sin(vUv.x*53.+uTime*.12);gl_FragColor=vec4(uColor,.025*width*width*fade*streak);}'});this.materials.push(material);for(const[x,z]of[[-24,-28],[37,-35],[-54,39],[61,44]]){const mesh=new T.Mesh(new T.PlaneGeometry(5.8,23),material);mesh.position.set(x,w.heightAt(x,z)+11,z);mesh.rotation.z=-.32;this.group.add(mesh);}}
 update(time,camera){
  const w=this.w,on=w.realmId!=='granat'||w.state.journey.tasks.granat[1];
  if(time>=this.nextCull||on!==this.streetOn||w.introView){
   this.nextCull=time+.12;this.streetOn=on;this.nearLights.length=0;
   for(const {mesh,limit} of this.floorCells)mesh.visible=camera.position.distanceToSquared(mesh.boundingSphere.center)<limit;
   for(const lamp of this.practicals){
    const {source,position}=lamp;
    if(source.intensity<=0||source.userData.streetLamp&&!on&&!source.userData.alwaysOn)continue;
    source.getWorldPosition(position);lamp.distance=camera.position.distanceToSquared(position);
    if(lamp.distance<35**2)this.nearLights.push(lamp);
   }
   this.nearLights.sort((a,b)=>a.distance-b.distance);
   this.lightPool.forEach((light,i)=>{const lamp=this.nearLights[i];if(lamp){light.position.copy(lamp.position);light.color.copy(lamp.source.color);light.distance=lamp.source.distance;}});
  }
  this.lightPool.forEach((light,i)=>{light.intensity=this.nearLights[i]?.source.intensity??0;});
  for(let i=0;i<this.mist.length;i++){const m=this.mist[i];m.position.x=m.userData.anchorX+Math.sin(time*.08+i)*.6;m.rotation.y=Math.atan2(camera.position.x-m.position.x,camera.position.z-m.position.z);}
  this.uniforms.uPixelRatio.value=w.renderer.getPixelRatio();
 }

 dispose(){const geometries=new Set();this.group.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.isInstancedMesh)o.dispose();});for(const geometry of geometries)geometry.dispose();for(const m of this.materials)m.dispose();this.mistMaterial.dispose();this.group.removeFromParent();}
}
