import * as T from './assets/three.module.js';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';
import {MILL_WORK_Z} from './realm-data.js?v=worksites-order';
import {worldUV} from './environment-materials.js?v=trail-materials';

const TAU=Math.PI*2;
const clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function paintLandscape(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=768;const c=cv.getContext('2d'),rng=random(17531);
  c.fillStyle='#24477d';c.fillRect(0,0,1024,768);
  const stroke=(x,y,l,a,w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a+.16)*l*.5,y+Math.sin(a+.16)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();};
  for(let i=0;i<7200;i++){const x=rng()*1024,y=rng()*425,dx=x-660,dy=(y-185)*1.6,a=Math.atan2(dy,dx)+Math.PI/2;stroke(x,y,7+rng()*22,a,2+rng()*4,['#345e98','#638ab4','#416f9e','#9eb5bd','#1a365e'][i%5]);}
  for(const [x,y,r]of[[760,135,35],[160,115,17],[430,80,15],[900,260,14]]){for(let k=4;k>0;k--){c.strokeStyle=['#e9c35d','#cbaf60','#8fa089','#6288a0'][k-1];c.lineWidth=4;c.beginPath();c.arc(x,y,r+k*7,0,TAU);c.stroke();}c.fillStyle='#f6d97c';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}
  c.fillStyle='#47634f';c.beginPath();c.moveTo(0,455);for(let x=0;x<=1024;x+=12)c.lineTo(x,415+Math.sin(x*.008)*35+Math.sin(x*.015)*17);c.lineTo(1024,768);c.lineTo(0,768);c.fill();
  c.fillStyle='#bc993e';c.beginPath();c.moveTo(0,540);c.bezierCurveTo(350,390,700,570,1024,460);c.lineTo(1024,768);c.lineTo(0,768);c.fill();
  for(let i=0;i<4700;i++){const x=rng()*1024,y=485+rng()*283;stroke(x,y,8+rng()*28,-.25+Math.sin(x*.012)*.2,2+rng()*5,['#e0b849','#c69a33','#f0cd6c','#9e873a','#758052'][i%5]);}
  c.strokeStyle='#e0bc77';c.lineWidth=55;c.beginPath();c.moveTo(530,768);c.bezierCurveTo(580,675,725,632,687,480);c.stroke();
  for(const [x,y,w,h]of[[365,467,95,87],[455,459,80,71],[310,498,60,53]]){c.fillStyle='#d9c38c';c.fillRect(x,y,w,h);c.fillStyle='#35475f';c.beginPath();c.moveTo(x-9,y);c.lineTo(x+w*.45,y-h*.4);c.lineTo(x+w+8,y);c.fill();c.fillStyle='#677b80';for(let j=0;j<3;j++)c.fillRect(x+12+j*w*.25,y+20,12,21);}
  c.fillStyle='#173e46';c.beginPath();c.moveTo(100,768);c.bezierCurveTo(35,520,115,425,93,260);c.bezierCurveTo(145,346,155,410,160,515);c.bezierCurveTo(194,457,170,377,190,338);c.bezierCurveTo(252,488,182,606,217,768);c.fill();for(let i=0;i<350;i++){const x=82+rng()*135,y=330+rng()*438;if(x<100+(y-300)*.24)stroke(x,y,10+rng()*28,-1.3,2,['#2e645d','#3b6a61','#597f6e'][i%3]);}
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
function batchMillParts(root,meshes){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),groups=new Map();
 for(const mesh of meshes){
  const list=groups.get(mesh.material)||[];
  list.push(mesh);groups.set(mesh.material,list);
 }
 for(const [material,parts] of groups){
  if(parts.length<3)continue;
  const geometries=parts.map(mesh=>{
   const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
   geo.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
   return geo;
  });
  const result=mergeGeometries(geometries);
  geometries.forEach(geo=>geo.dispose());
  if(!result)continue;
  const merged=new T.Mesh(result,material);
  merged.castShadow=merged.receiveShadow=true;
  root.add(merged);
  parts.forEach(mesh=>{mesh.removeFromParent();mesh.geometry.dispose();});
 }
}

function flameMaterial(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:{value:0},uPower:{value:1}},vertexShader:'varying vec2 vFlameUv;uniform float uTime;void main(){vFlameUv=uv;vec3 p=position;p.x+=sin(uTime*5.3+uv.y*7.0)*uv.y*uv.y*.09;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',fragmentShader:'varying vec2 vFlameUv;uniform float uTime;uniform float uPower;void main(){vec2 q=vFlameUv;float curl=sin(q.y*11.0-uTime*7.0)*.055+sin(q.y*19.0+uTime*4.0)*.02;float width=(1.0-q.y)*.43+.02;float edge=1.0-smoothstep(width*.56,width,abs(q.x-.5+curl));float alpha=edge*smoothstep(0.0,.10,q.y)*(1.0-smoothstep(.86,1.0,q.y));vec3 color=mix(vec3(1.0,.12,.018),vec3(1.0,.75,.18),clamp((1.0-q.y)*1.4,0.0,1.0));gl_FragColor=vec4(color,alpha*.82*uPower);}' });}

export function createMissionProp(type,art,realmId='ivan',{landmark=true}={}){
  const group=new T.Group();group.name='mission-prop-'+type;let anchor;const solids=[],pieces={},animations=[],fires=[],glows=[],rng=random(type.length*113+realmId.length*127);
  const mat=(name,tint)=>art.material(name,tint),wood=mat('timber'),stone=mat('stone'),metal=mat('metal','#5b6261'),gold=mat('gold'),cloth=mat('cloth'),accent=art.theme?.accent||'#ebba61';
  const add=(geo,material,x=0,y=0,z=0,parent=group,solid=false)=>{const mesh=new T.Mesh(geo,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);if(solid){mesh.userData.collider=true;solids.push(mesh);}return mesh;};
  const box=(w,h,d,m,x,y,z,parent=group,solid=false)=>add(worldUV(new T.BoxGeometry(w,h,d),.72),m,x,y,z,parent,solid);
  const cylinder=(r1,r2,h,m,x,y,z,parent=group,solid=false,n=18)=>add(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z,parent,solid);
  const beam=(a,b,w=.12,m=wood,parent=group,solid=false)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),delta=B.clone().sub(A),mesh=box(w,delta.length(),w,m,...A.clone().add(B).multiplyScalar(.5).toArray(),parent,solid);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return mesh;};
  const ring=(r,t,m,x,y,z,parent=group)=>add(new T.TorusGeometry(r,t,8,36),m,x,y,z,parent);
  const show=(mesh,value)=>{mesh.visible=value;mesh.userData.colliderDisabled=!value;};
  const glow=(x,y,z,r=.1,color=accent,parent=group)=>{const m=mat('gold',color).clone();m.emissive=new T.Color(color);m.emissiveIntensity=0;const bulb=add(new T.SphereGeometry(r,14,10),m,x,y,z,parent);bulb.castShadow=false;glows.push(bulb);return bulb;};
  const fire=(x,y,z,scale=1,parent=group)=>{const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(scale);parent.add(g);const material=flameMaterial();for(let i=0;i<3;i++){const mesh=add(new T.PlaneGeometry(.65,1.25,1,8),material,0,.62,0,g);mesh.rotation.y=i/3*Math.PI;mesh.castShadow=false;}const light=new T.PointLight('#ff9e43',0,7,2);light.position.y=.65;g.add(light);fires.push({group:g,material,light});return g;};
  const wheel=(r,x,y,z,parent=group,m=wood)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);ring(r,.07,m,0,0,0,g);cylinder(.1,.1,.20,metal,0,0,0,g).rotation.x=Math.PI/2;for(let j=0;j<8;j++){const a=j/8*TAU;beam([0,0,0],[Math.cos(a)*r,Math.sin(a)*r,0],.045,m,g);}return g;};
  const rock=(x,y,z,s=1,parent=group,solid=true)=>{const geo=new T.IcosahedronGeometry(1,1),p=geo.attributes.position;for(let i=0;i<p.count;i++){const px=p.getX(i),py=p.getY(i),pz=p.getZ(i),k=1+.075*Math.sin(px*8+py*7+pz*4);p.setXYZ(i,px*k,py*k,pz*k);}geo.computeVertexNormals();const m=add(geo,stone,x,y,z,parent,solid);m.scale.set(s*(.85+rng()*.2),s*(.7+rng()*.4),s);m.rotation.y=rng()*TAU;return m;};
  const bowl=(x,y,z,parent=group)=>{const base=cylinder(.22,.34,.25,stone,x,y+.125,z,parent,true);const bowlMat=metal.clone();bowlMat.side=T.DoubleSide;const bowl=add(new T.SphereGeometry(.37,24,12,0,TAU,Math.PI*.5,Math.PI*.5),bowlMat,x,y+.40,z,parent);bowl.scale.y=.65;const rim=ring(.37,.024,metal,x,y+.40,z,parent);rim.rotation.x=Math.PI/2;solids.push(bowl);return bowl;};

  if(type==='mill'){
    const towerZ=-15.41,front=-9.16,shaftY=15.5;
    const plaster=mat('lime','#eadbb1'),trim=mat('timber','#867059'),roofMat=mat('slate','#6b7b95');
    const opening=4.34,wallH=18.75,wallD=.55,sideWidth=(13.25-opening)/2;
    const floor=box(13.75,.18,12.95,stone,0,-.045,towerZ,group,true);
    floor.userData.walkableTop=true;
    for(const side of [-1,1]){
      const x=side*(opening+sideWidth)/2;
      box(sideWidth,wallH,wallD,plaster,x,wallH/2,front,group,true);
      box(sideWidth,.71,.67,stone,x,.355,front+.03,group,true);
      box(wallD,wallH,12.5,plaster,side*6.37,wallH/2,towerZ,group,true);
      box(.67,.71,12.5,stone,side*6.42,.355,towerZ,group,true);
    }
    box(13.25,wallH,wallD,plaster,0,wallH/2,towerZ-6.25,group,true);
    box(opening,wallH-3.57,wallD,plaster,0,(wallH+3.57)/2,front,group,true);
    for(const y of [5.0,10.5,18.5])box(13.55,.29,12.76,trim,0,y,towerZ);
    const roof=add(new T.ConeGeometry(11.50,8.25,4),roofMat,0,22.64,towerZ);roof.rotation.y=Math.PI/4;
    box(14.15,.34,13.2,trim,0,18.80,towerZ);
    for(const x of [-6.43,-3.15,3.15,6.43]){
      beam([x,1.10,front],[x,18.4,front],.28,trim);
    }
    for(const [x,y] of [[-4.4,7.3],[4.4,7.3],[-4.4,12.5],[4.4,12.5],[0,17.4]]){
      box(1.48,1.96,.21,trim,x,y,front+.10);
      box(1.21,1.65,.18,mat('metal','#313e50'),x,y,front+.23);
      box(.071,1.67,.11,trim,x,y,front+.33);
      box(1.22,.072,.11,trim,x,y,front+.33);
      box(1.60,.19,.38,stone,x,y-.90,front+.24);
    }
    for(const side of [-1,1]){
      box(.23,3.54,.46,trim,side*2.15,1.77,front+.22,group,true);
      const hinge=new T.Group();
      hinge.position.set(side*2.13,.13,front+.28);hinge.rotation.y=side*1.38;
      group.add(hinge);
      box(2.07,3.26,.12,wood,-side*1.035,1.63,0,hinge,true);
      for(const y of [.44,2.56])box(1.92,.11,.041,metal,-side*1.035,y,.077,hinge);
    }
    box(4.64,.24,.53,trim,0,3.57,front+.22);
    const threshold=box(4.12,.11,.70,stone,0,.043,front+.27,group,true);
    threshold.userData.walkableTop=true;
    const rotor=new T.Group();
    rotor.position.set(0,shaftY,front+1.12);group.add(rotor);
    cylinder(.91,.91,.92,metal,0,0,0,rotor).rotation.x=Math.PI/2;
    ring(.75,.075,gold,0,0,.47,rotor);
    for(let j=0;j<4;j++){
      const arm=new T.Group();arm.rotation.z=j*Math.PI/2;rotor.add(arm);
      beam([0,.53,0],[0,11.75,0],.50,trim,arm);
      beam([-.40,2.72,.11],[-.48,11.27,.11],.17,trim,arm);
      beam([.10,2.68,.11],[2.98,11.27,.11],.17,trim,arm);
      for(let i=0;i<12;i++){
        const y=3.31+i*.66,w=T.MathUtils.lerp(1.1,3.29,i/11);
        box(w,.13,.13,trim,w*.49-.31,y,.18,arm);
        if(i>1&&i<11)box(w*.92,.57,.08,cloth,w*.49-.25,y-.32,.11,arm);
      }
    }
    const controlZ=MILL_WORK_Z;
    anchor=[0,controlZ+.51];
    box(.83,.98,.69,wood,0,.49,controlZ-.37,group,true);
    box(.92,.17,.75,stone,0,.095,controlZ-.39,group,true);
    pieces.crank=wheel(.32,0,1.05,controlZ+.015,group,metal);
    pieces.rotor=rotor;
    box(4.0,.38,3.4,stone,0,.19,controlZ-3.10,group,true);
    const millstones=new T.Group();
    millstones.position.set(0,.42,controlZ-3.05);group.add(millstones);
    cylinder(1.25,1.28,.43,stone,0,.23,0,millstones, true,32);
    cylinder(1.16,1.27,.14,stone,0,.51,0,millstones,false,32);
    const axle=new T.Group();axle.position.set(0,.61,0);millstones.add(axle);
    cylinder(.20,.24,7.85,trim,0,3.99,0,axle);
    const gear=wheel(1.18,0,.72,0,axle,trim);
    gear.rotation.x=Math.PI/2;
    for(let i=0;i<16;i++){
      const a=i/16*TAU;
      const tooth=box(.23,.18,.18,metal,Math.cos(a)*1.21,.72,Math.sin(a)*1.21,axle);
      tooth.rotation.y=-a;
    }
    for(const x of [-4.6,4.6]){
      beam([x,.08,controlZ-2.85],[x,4.3,controlZ-2.85],.35,trim,group,true);
      box(1.52,.68,.77,wood,x,.43,controlZ+.18,group,true);
      const lamp=new T.PointLight('#ffc088',8.4,10,2);
      lamp.position.set(x,2.35,controlZ+.08);group.add(lamp);
      const glass=new T.MeshStandardMaterial({color:'#e4aa59',emissive:'#ffb45c',emissiveIntensity:2,roughness:.66});
      cylinder(.10,.12,.25,glass,x,2.3,controlZ+.08,group,false,10);
      cylinder(.065,.15,.13,metal,x,2.49,controlZ+.08,group,false,10);
    }
    beam([-5.9,4.65,controlZ-2.85],[5.9,4.65,controlZ-2.85],.38,trim);
    beam([0,1.04,controlZ-.76],[0,1.04,controlZ-1.83],.089,metal);
    const sails=[];
    rotor.traverse(o=>{if(o.isMesh)sails.push(o);});
    batchMillParts(rotor,sails);
    batchMillParts(group,group.children.filter(o=>o.isMesh&&!solids.includes(o)));
    animations.push((p,done,t)=>{
      rotor.rotation.z=done?t*.23:p*.91;
      axle.rotation.y=done?t*.68:p*TAU*.74;
      pieces.crank.rotation.z=done?t*.52:p*TAU*3;
    });
  }else if(type==='ore'){
    if(landmark)for(const [x,y,z,size] of [[-4.25,1.05,-4.9,2.9],[3.89,1.05,-5.7,3.0],[-1.9,2.5,-6.8,3.0],[1.5,3.05,-7.65,3.2],[4.7,3.55,-8.6,3.55],[-3.4,4.2,-9.6,4.1],[-.2,5.7,-10.9,4.35],[2.5,5.4,-12,4.3]]){
      rock(x,y,z,size);
    }
    const core=rock(0,.80,-2.05,1.05);pieces.ore=core;const veins=[];for(let j=0;j<6;j++){const vein=beam([-.55+j*.20,.4,-1.14],[-.75+j*.22,1.23,-1.27],.025,gold);veins.push(vein);}const chips=[];for(let i=0;i<8;i++){const m=rock((rng()-.5)*1.6,.12,-1.5-rng(),.13,group,false);chips.push(m);}
    animations.push((p,done,t)=>{const q=done?1:p;core.scale.set(1.0-q*.32,1.02-q*.68,1.0-q*.28);core.position.y=.80-q*.48;core.rotation.z=Math.sin(t*35)*p*(1-p)*.018;for(let i=0;i<chips.length;i++)chips[i].position.y=.1+Math.sin(Math.min(1,p*2)*Math.PI)*.22*(i%3+1);veins.forEach(v=>v.scale.y=1-q*.45);});
  }else if(type==='generator'){
    const brick=mat('brick','#77606a'),slate=mat('slate'),iron=mat('metal','#4b4d60');
    box(7.5,.27,6.6,stone,0,.10,-4.9,group,true).userData.walkableTop=true;
    box(6.8,3.4,.38,brick,0,1.75,-7.60,group,true);
    for(const x of [-3.35,3.35]){
      box(.27,4.6,.27,iron,x,2.3,-4.9,group,true);
      box(.27,4.6,.27,iron,x,2.3,-7.26,group,true);
      const rib=box(.16,.18,3.14,iron,x,4.63,-6.1);
      rib.rotation.x=.18;
    }
    const roof=box(7.26,.24,3.26,slate,0,4.61,-6.09,group,true);
    roof.rotation.x=.18;
    for(const x of [-2.7,2.7])cylinder(.40,.47,5.9,brick,x,2.95,-7.9,group,true);
    box(2.5,.28,1.7,metal,0,.14,-2.0,group,true);for(const x of[-.9,.9])box(.16,1.3,1.3,metal,x,.75,-2.0,group,true);box(1.25,1.0,1.05,mat('stone'),.16,.79,-2.0,group,true);for(let i=0;i<6;i++)box(.07,.52,.035,metal,-.22+i*.15,1.0,-1.44);
    const flywheel=wheel(.68,-.83,1.08,-1.28,group,metal);for(let j=0;j<4;j++){const coil=ring(.24,.044,gold,.55,.85+j*.15,-1.44);coil.rotation.x=Math.PI/2;}beam([.65,.3,-2.25],[.65,1.8,-2.25],.12,metal);beam([.65,1.8,-2.25],[.65,1.8,-1.75],.12,metal);const lamp=glow(.15,1.55,-1.50,.14);const crank=wheel(.24,-.42,.75,-.78);animations.push((p,done,t)=>{flywheel.rotation.z=done?t*4:p*TAU*3;crank.rotation.z=p*TAU*4;lamp.material.emissiveIntensity=(done?1.8:p*1.2);});
  }else if(type==='lights'){
    for(const x of[-3.7,3.7])cylinder(.10,.16,3.7,wood,x,1.85,-2.35,group,true);const curve=new T.CatmullRomCurve3([new T.Vector3(-3.7,3.65,-2.35),new T.Vector3(0,2.95,-2.35),new T.Vector3(3.7,3.65,-2.35)]);add(new T.TubeGeometry(curve,30,.025,6,false),metal);
    const bulbs=[];for(let i=0;i<7;i++){const t=i/6,pt=curve.getPoint(t);beam([pt.x,pt.y,pt.z],[pt.x,pt.y-.35,pt.z],.025,metal);const cap=cylinder(.12,.16,.12,gold,pt.x,pt.y-.38,pt.z);const bulb=glow(pt.x,pt.y-.60,pt.z,.22);bulb.scale.y=1.3;bulbs.push(bulb);cylinder(.10,.14,.08,gold,pt.x,pt.y-.88,pt.z);}
    for (const z of [-8.15,-14.0]){
      const line=new T.CatmullRomCurve3([new T.Vector3(-3.7,3.68,z),new T.Vector3(0,2.98,z),new T.Vector3(3.7,3.68,z)]);
      add(new T.TubeGeometry(line,18,.024,5,false),metal);
      for(const x of [-3.7,3.7]){
        cylinder(.10,.17,3.8,wood,x,1.9,z,group,true);
        cylinder(.20,.24,.36,stone,x,.18,z,group,true);
      }
      for(let j=0;j<7;j++){
        const pt=line.getPoint(j/6);
        box(.041,.35,.041,metal,pt.x,pt.y-.11,pt.z);
        const bulb=glow(pt.x,pt.y-.44,pt.z,.17);
        bulb.scale.y=1.2;bulbs.push(bulb);
      }
    }
    box(.55,.8,.3,wood,-2.9,.65,-1.15,group,true);
    box(.25,.32,.045,metal,-2.9,.88,-.985);
    const switchHandle=box(.12,.06,.10,gold,-2.9,.93,-.95);
    animations.push(p=>{switchHandle.position.y=.93-T.MathUtils.smoothstep(p,.72,.97)*.15;});
    pieces.bulbs=bulbs;animations.push((p,done,t)=>{const q=done?1:p;bulbs.forEach((b,i)=>{b.material.emissiveIntensity=q>(i+.35)/bulbs.length?1.4+Math.sin(t*2+i)*.08:0;});});
  }else if(type==='crate'){
    const z=-1.52;
    box(.64,.42,.48,wood,0,.98,z,group,true);
    const lid=new T.Group();lid.position.set(0,1.19,z-.24);group.add(lid);
    box(.66,.072,.50,wood,0,0,.25,lid);
    for(const x of [-.235,.235]){
      box(.046,.45,.501,metal,x,.98,z);
      box(.05,.022,.49,metal,x,.045,.244,lid);
    }
    box(.17,.043,.045,gold,0,1.056,z+.25);
    animations.push((p,done)=>{lid.rotation.x=-(done?1:T.MathUtils.smoothstep(p,.1,.59))*1.18;});
    pieces.lid=lid;
  }else if(type==='ember'){
    bowl(0,0,-1.8);for(let i=0;i<5;i++){const a=i/5*TAU;const log=beam([Math.cos(a)*.25,.36,-1.8+Math.sin(a)*.25],[-Math.cos(a)*.25,.36,-1.8-Math.sin(a)*.25],.1,wood);}
    const f=fire(0,.36,-1.8,.85);animations.push((p,done,t)=>{const q=done?1:p;f.visible=true;for(const fire of fires){fire.material.uniforms.uPower.value=q;fire.light.intensity=q*6;}});
  }else if(type==='vines'){
    const bark=mat('bark','#95917b');
    cylinder(.34,1.17,10.7,bark,1.55,5.35,-3.58,group,true);
    for(let i=0;i<6;i++){
      const a=i/6*TAU;
      beam([1.54,.88,-3.59],[1.54+Math.cos(a)*2.65,.09,-3.59+Math.sin(a)*2.26],.29,bark,group,true);
      beam([1.55,5.8+i*.56,-3.58],[1.55+Math.cos(a)*3.25,8.42+i*.48,-3.58+Math.sin(a)*2.95],.34-i*.034,bark);
    }
    const crown=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),mat('bark','#768b69'),33);
    const branchTip=new T.Object3D();
    for(let i=0;i<crown.count;i++){
      const a=i*2.39,r=1.1+(i%7)*.41;
      branchTip.position.set(1.55+Math.cos(a)*r,8.55+(i%8)*.49,-3.59+Math.sin(a)*r);
      branchTip.scale.set(1.05+(i%3)*.35,.72+(i%4)*.26,.81+(i%3)*.32);
      branchTip.rotation.y=a;
      branchTip.updateMatrix();crown.setMatrixAt(i,branchTip.matrix);
    }
    crown.castShadow=crown.receiveShadow=true;group.add(crown);
    beam([1.5,2.5,-2.9],[-1.55,3.25,-2.4],.25,mat('bark'),group,true);beam([1.5,3.3,-2.9],[2.4,4.0,-2.8],.18,mat('bark'));
    const vines=[];for(let i=0;i<7;i++){const pts=[];for(let j=0;j<6;j++){const u=j/5;pts.push(new T.Vector3(-1.45+u*3.0,.30+i*.35+Math.sin(u*TAU+i)*.16,-2.0+Math.sin(u*5+i)*.16));}const v=add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),16,.035+(i%2)*.015,6,false),mat('bark'),0,0,0,group,true);vines.push(v);}
    const leafMat=new T.MeshStandardMaterial({color:art.theme?.foliage?.light||'#47745d',roughness:1,side:T.DoubleSide}),leafGeo=new T.SphereGeometry(.1,7,5);const foliage=new T.InstancedMesh(leafGeo,leafMat,60),dummy=new T.Object3D();for(let i=0;i<60;i++){dummy.position.set(-1.45+rng()*3.0,.3+rng()*2.7,-1.9+(rng()-.5)*.3);dummy.scale.set(.6,1.5,.25);dummy.rotation.set(rng(),rng()*TAU,rng()*TAU);dummy.updateMatrix();foliage.setMatrixAt(i,dummy.matrix);}group.add(foliage);pieces.vines=vines;animations.push((p,done)=>{const q=done?1:p;vines.forEach((v,i)=>{show(v,q<(i+1)/7);v.scale.y=Math.max(.03,1-q*.7);});foliage.visible=!done;foliage.scale.setScalar(Math.max(.05,1-q*.7));});
  }else if(type==='lift'){
    for(const x of [-2.25,2.25]){
      for(const z of [-2.35,-5.0]){
        box(.40,10.6,.42,wood,x,5.30,z,group,true);
        box(.69,.46,.70,stone,x,.23,z,group,true);
      }
      beam([x,.7,-5.1],[x,9.83,-2.35],.31,wood);
      beam([x,.7,-2.35],[x,9.83,-5.1],.31,wood);
      beam([x,6.0,-2.04],[x,6.0,-5.25],.26,wood);
    }
    beam([-2.47,10.48,-2.35],[2.47,10.48,-2.35],.37,wood);
    beam([-2.47,10.47,-5.0],[2.47,10.47,-5.0],.37,wood);
    wheel(.91,0,9.75,-2.35,group,metal);
    box(5.3,.22,3.42,mat('slate'),0,10.74,-3.71).rotation.x=.17;
    const turn=wheel(.55,-1.5,1.2,-.95);const cage=new T.Group();cage.position.set(0,0,-2.35);group.add(cage);const deck=box(2.6,.22,2.0,wood,0,.26,0,cage,true);deck.userData.walkableTop=true;for(const x of[-1.18,1.18])for(const z of[-.9,.9])box(.10,2.25,.10,metal,x,1.45,z,cage,true);for(const x of[-1.18,1.18])beam([x,1.0,-.9],[x,1.0,.9],.07,metal,cage,true);beam([-1.18,1.0,-.9],[1.18,1.0,-.9],.07,metal,cage,true);box(2.55,.12,2.0,wood,0,2.6,0,cage);const rope=beam([0,9.75,-2.35],[0,2.6,-2.35],.042,wood);pieces.cage=cage;animations.push((p,done)=>{const q=done?1:p;cage.position.y=q*5.2;turn.rotation.z=q*TAU*4;rope.scale.y=(7.15-q*5.2)/7.15;rope.position.y=6.175+q*2.6;});
  }else if(type==='rockfall'){
    for(const [x,y,z,size] of [[-4.6,1.4,-5.2,2.47],[-4.8,2.4,-8.0,3.36],[5,1.3,-5.9,2.81],[5.15,2.5,-8.65,3.44]]){
      rock(x,y,z,size);
    }
    const rubble=[];for(let i=0;i<9;i++){const m=rock((i%3-1)*1.1,.45+(i>5?.55:0),-2.2-Math.floor(i/3)*.65,.56+rng()*.28);rubble.push({mesh:m,x:m.position.x,z:m.position.z,y:m.position.y,spin:m.rotation.y});}pieces.rubble=rubble;animations.push((p,done,t)=>{const q=done?1:p;rubble.forEach(({mesh:m,x,z,y,spin},i)=>{const side=x===0?(i%2?-1:1):Math.sign(x);m.position.set(x+side*q*(2.2+(i%3)*.25),y*(1-q*.45),z-q*.35);m.rotation.y=spin+side*q*1.5;m.rotation.z=side*q*.5;});});
  }else if(type==='canvas'){
    const backing=box(3.4,2.55,.14,wood,0,2.15,-2.2,group,true);const paintingMat=new T.MeshStandardMaterial({map:paintLandscape(),roughness:1,side:T.DoubleSide}),reveal={value:0};paintingMat.onBeforeCompile=s=>{s.uniforms.uPaintingReveal=reveal;s.fragmentShader='uniform float uPaintingReveal;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\nfloat paintEdge=uPaintingReveal*1.14-.07+sin(vMapUv.y*35.0)*.018;float painted=1.0-smoothstep(paintEdge-.016,paintEdge+.016,vMapUv.x);diffuseColor.rgb=mix(vec3(.72,.65,.49),diffuseColor.rgb,painted);`);};paintingMat.customProgramCacheKey=()=> 'flanders-world-painting';const painting=add(new T.PlaneGeometry(3.17,2.31),paintingMat,0,2.15,-2.115);painting.castShadow=false;for(const x of[-1.65,1.65])box(.10,2.60,.13,mat('gold'),x,2.15,-2.1);for(const y of[.89,3.41])box(3.40,.10,.13,mat('gold'),0,y,-2.1);for(const side of[-1,1])beam([side*1.05,.1,-1.7],[side*.72,3.6,-2.42],.13,wood,group,true);beam([0,.05,-3.2],[0,3.5,-2.3],.12,wood,group,true);box(3.6,.12,.5,wood,0,.74,-2.03,group,true);pieces.painting=painting;animations.push((p,done)=>{reveal.value=done?1:p;});
  }else if(type==='stage'){
    // The rope grip moves with the player's pull.
    const pulley=cylinder(.16,.18,.085,gold,.95,1.81,-.12);
    pulley.rotation.x=Math.PI/2;
    box(.13,1.83,.14,wood,.95,.915,-.24,group,true);
    const grip=box(.34,.075,.075,metal,.95,1.48,.04);
    const rope=box(.045,1.20,.045,wood,.95,1.15,-.03);
    animations.push((p,done)=>{
      const pull=done?1:(1-Math.cos(p*TAU*3))*.5;
      grip.position.y=1.48-.57*pull;
      grip.position.z=.04+.29*pull;
      rope.scale.y=.35+.44*pull;
      rope.position.y=(1.77+grip.position.y)*.5;
    });
    box(10.3,.51,5.1,stone,0,.25,-4.26,group,true).userData.walkableTop=true;
    for(let i=0;i<2;i++){
      const height=.18+i*.16;
      box(2.15,height,.31,stone,-2.36,height/2,-.74-i*.27,group,true).userData.walkableTop=true;
    }

    for(const x of [-4.84,4.84]){
      box(.43,6.7,.45,wood,x,3.6,-2.10,group,true);
      box(.58,.42,.59,gold,x,5.58,-2.08);
      box(1.15,4.66,2.2,mat('brick'),x,2.68,-4.68,group,true);
      rodStage(x);
    }
    box(10.08,.31,.43,wood,0,6.49,-2.12);
    const canopy=box(10.58,.22,4.63,mat('slate'),0,6.56,-4.38);
    canopy.rotation.x=.14;
    function rodStage(x){
      beam([x,6.3,-2.1],[x*.74,5.16,-2.34],.16,metal);
      box(.67,.14,1.06,wood,x,.58,-2.82);
    }
    const deck=box(6.8,.5,3.7,wood,0,.25,-3.0,group,true);deck.userData.walkableTop=true;for(const x of[-3.25,3.25])box(.18,4.4,.18,wood,x,2.2,-2.0,group,true);beam([-3.4,4.4,-2.0],[3.4,4.4,-2.0],.22,wood);const curtains=[];for(const side of[-1,1]){const geo=new T.PlaneGeometry(2.9,3.5,16,2),pos=geo.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*18)*.075);geo.computeVertexNormals();const m=add(geo,cloth,side*1.45,2.5,-1.98);curtains.push(m);}const backdrop=box(6.5,3.8,.15,mat('lime'),0,2.4,-4.8,group,true);const medallion=add(new T.CircleGeometry(1.05,48),mat('gold'),0,2.6,-4.70);for(let i=0;i<3;i++){const bulb=glow((i-1)*2.4,4.15,-1.85,.16);ring(.25,.035,metal,(i-1)*2.4,4.15,-1.85);}const light=new T.PointLight(accent,0,13,2);light.position.set(0,3.2,-2.8);group.add(light);pieces.curtains=curtains;animations.push((p,done,t)=>{const q=done?1:p;curtains.forEach((m,i)=>{m.position.x=(i===0?-1:1)*(1.45+q*2.25);m.scale.x=1-q*.52;});glows.forEach((b,i)=>b.material.emissiveIntensity=q*(1.8+Math.sin(t*2+i)*.12));light.intensity=q*9;});
  }else if(type==='ritual'){
    for(let i=0;i<8;i++){
      const a=i/8*TAU,x=Math.cos(a)*4.65,z=-4.15+Math.sin(a)*3.65;
      if(Math.abs(x)<.9&&z>-4)continue;
      const base=box(.80,.36,.78,stone,x,.18,z,group,true);base.userData.walkableTop=true;
      const stela=box(.47,1.25+(i%3)*.47,.38,stone,x,.99+(i%3)*.235,z,group,true);
      stela.rotation.z=(i%2?1:-1)*.08;
      const cap=add(new T.OctahedronGeometry(.20,1),gold,x,1.78+(i%3)*.47,z);
      cap.scale.y=.35;
    }
    const drum=cylinder(.83,.9,.75,wood,0,.4,-2.6,group,true);cylinder(.86,.86,.06,mat('cloth'),0,.81,-2.6);for(let i=0;i<12;i++){const a=i/12*TAU;beam([Math.cos(a)*.83,.1,-2.6+Math.sin(a)*.83],[Math.cos(a+.2)*.83,.78,-2.6+Math.sin(a+.2)*.83],.023,gold);}const rings=[];for(const r of[1.45,2.15]){const m=ring(r,.025,gold,0,.06,-2.6);m.rotation.x=Math.PI/2;rings.push(m);}for(const [x,z]of[[-1.65,-1.4],[1.65,-1.4],[0,-4.3]]){bowl(x,0,z);fire(x,.36,z,.7);}pieces.rings=rings;animations.push((p,done,t)=>{const q=done?1:p;fires.forEach((f,i)=>{f.group.visible=true;const active=q>(i+.15)/3;f.material.uniforms.uPower.value=active?q:0;f.light.intensity=active?q*4:0;});rings.forEach((m,i)=>{m.rotation.z=done?t*(i?-.04:.04):q*.5;});});
  }else if(type==='beacon'){
    box(.45,.84,.38,wood,0,.42,-1.17,group,true);
    const relay=new T.Group();
    relay.position.set(0,.92,-.98);
    group.add(relay);
    cylinder(.028,.03,.43,metal,0,.20,0,relay);
    box(.29,.085,.09,gold,0,.41,0,relay);
    animations.push((p,done)=>{relay.rotation.x=done?-.48:.53-.99*T.MathUtils.smoothstep(p,.15,.73);});
    const z=-8.0;
    for(let i=0;i<3;i++){
      const base=box(4.95-i*.42,.31,4.65-i*.42,stone,0,.155+i*.31,z,group,true);
      base.userData.walkableTop=true;
    }
    cylinder(1.21,1.88,10.1,stone,0,5.98,z,group,true,14);
    cylinder(1.79,1.50,.36,stone,0,11.20,z,group,true,16);
    cylinder(1.73,1.73,.27,metal,0,11.48,z,group,true,16);
    for(let i=0;i<8;i++){
      const a=i/8*TAU,x=Math.cos(a)*1.44,zs=z+Math.sin(a)*1.44;
      beam([x,11.58,zs],[x*.81,13.55,z+(zs-z)*.81],.11,gold);
      box(.29,.64,.20,stone,x,11.69,zs).rotation.y=-a;
    }
    cylinder(.30,1.63,.93,mat('slate'),0,14.05,z);
    cylinder(.13,.21,.53,gold,0,14.61,z);
    const orb=glow(0,12.68,z,.58);
    const beamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uPower:{value:0},uTime:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv;uniform float uPower;uniform float uTime;void main(){float a=(1.0-vUv.y)*(.22+.06*sin(uTime*1.5+vUv.y*18.0));gl_FragColor=vec4(1.0,.68,.2,a*uPower);}'}),shaft=add(new T.CylinderGeometry(.20,1.1,35,32,1,true),beamMat,0,30.18,z);shaft.castShadow=false;pieces.beam=shaft;animations.push((p,done,t)=>{const q=done?1:p;beamMat.uniforms.uPower.value=q;beamMat.uniforms.uTime.value=t;shaft.visible=q>.02;orb.material.emissiveIntensity=q*2.4;});
  }else{
    throw new Error('Unknown mission prop: '+type);
  }
  let lastProgress=0;
  const update=(progress=0,done=false,time=0)=>{const p=clamp(done?1:progress);lastProgress=p;for(const animate of animations)animate(p,!!done,time);for(const f of fires){f.material.uniforms.uTime.value=time;f.group.scale.y=f.group.scale.x*(.92+Math.sin(time*7.0)*.04+Math.sin(time*11.0)*.025);}};
  update(0,false,0);group.userData.missionProp=type;return {group,solids,pieces,update,anchor};
}
