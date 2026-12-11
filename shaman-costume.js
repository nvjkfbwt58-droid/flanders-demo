import * as T from './assets/three.module.js';
import {LimbIK} from './limb-ik.js';
import {costumeKit} from './character-art.js?v=labels-20261126a';

const OLD_HEAD=new Set(['Carved indigo face','Ochre planes of mask','Ink-dark sculpted feather vanes']);
const TAU=Math.PI*2;
const width=v=>.048+.073*Math.sin(Math.PI*v)**.64;
const surface=(u,v)=>{
 const x=(2*u-1)*width(v);
 const y=1.48+.306*v;
 const cheek=Math.exp(-((Math.abs(x)-.073)**2/.0016+(y-1.621)**2/.0015));
 const nose=Math.exp(-(x*x/.00055+(y-1.622)**2/.00062));
 const brow=Math.exp(-((Math.abs(x)-.052)**2/.0015+(y-1.696)**2/.00026));
 const socket=Math.exp(-((Math.abs(x)-.057)**2/.00068+(y-1.668)**2/.00021));
 const z=.127+.096*Math.sqrt(Math.max(0,1-(u*2-1)**2))+.037*nose+.015*cheek+.012*brow-.013*socket;
 return [x,y,z];
};

function paintedWood(){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d');
 const pixels=ctx.createImageData(512,512);
 let seed=9341;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const noise=seed/4294967296-.5;
  const grain=Math.sin(x*.48+Math.sin(y*.025)*3+Math.sin(x*.07-y*.022)*2);
  const worn=8*noise+3*grain+2.5*Math.sin(x*.15+Math.sin(y*.035)*2);
  const edge=1-.32*Math.abs(x/256-1);
  const index=(y*512+x)*4;
  pixels.data[index]=(51+worn)*edge;
  pixels.data[index+1]=(59+worn)*edge;
  pixels.data[index+2]=(58+worn)*edge;
  pixels.data[index+3]=255;
 }
 ctx.putImageData(pixels,0,0);
 for(const side of [-1,1]){
  ctx.save();
  ctx.translate(256,0);ctx.scale(side,1);
  const glaze=ctx.createLinearGradient(46,189,148,348);
  glaze.addColorStop(0,'#bc7f4b');glaze.addColorStop(.55,'#8e5438');glaze.addColorStop(1,'#452e2c');
  ctx.beginPath();ctx.moveTo(32,205);ctx.quadraticCurveTo(104,222,171,182);ctx.lineTo(157,274);
  ctx.quadraticCurveTo(125,336,67,372);ctx.lineTo(89,297);ctx.lineTo(35,283);ctx.closePath();
  ctx.fillStyle=glaze;ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='#c38e58';ctx.stroke();

  // Carved eye recess with a small, warm reflection within it.
  ctx.beginPath();ctx.moveTo(37,194);ctx.quadraticCurveTo(88,163,148,183);
  ctx.quadraticCurveTo(107,220,43,207);ctx.closePath();
  ctx.fillStyle='#1b1716';ctx.fill();
  ctx.strokeStyle='#916548';ctx.lineWidth=4;ctx.stroke();
  ctx.beginPath();ctx.ellipse(87,193,10,7,0,0,TAU);ctx.fillStyle='#674538';ctx.fill();
  ctx.beginPath();ctx.ellipse(86,193,4.7,5.3,0,0,TAU);ctx.fillStyle='#1a1513';ctx.fill();
  ctx.beginPath();ctx.arc(88,191,1.8,0,TAU);ctx.fillStyle='#c49160';ctx.fill();

  ctx.strokeStyle='#b19061';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(23,160);ctx.quadraticCurveTo(74,116,146,153);ctx.stroke();
  ctx.strokeStyle='#648e82';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(62,112);ctx.bezierCurveTo(143,66,182,105,143,134);ctx.stroke();
  for(let i=0;i<8;i++){
   ctx.beginPath();ctx.arc(126+i*5,268-i*8,2.1,0,TAU);
   ctx.fillStyle=i%3?'#d28d5b':'#649087';ctx.fill();
  }
  ctx.restore();
 }
 ctx.beginPath();ctx.moveTo(226,224);ctx.quadraticCurveTo(242,180,254,178);
 ctx.quadraticCurveTo(268,208,289,243);ctx.lineTo(257,291);ctx.lineTo(223,266);ctx.closePath();
 ctx.fillStyle='#a57049';ctx.fill();
 ctx.beginPath();ctx.moveTo(215,346);ctx.quadraticCurveTo(252,333,295,348);
 ctx.quadraticCurveTo(260,363,218,360);ctx.closePath();ctx.fillStyle='#302423';ctx.fill();
 ctx.strokeStyle='#824e39';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(223,372);ctx.quadraticCurveTo(251,386,281,372);ctx.stroke();
 ctx.strokeStyle='#c08b51';ctx.lineWidth=7;
 ctx.beginPath();ctx.ellipse(256,97,30,29,0,0,TAU);ctx.stroke();
 ctx.beginPath();ctx.ellipse(256,97,14,13,0,0,TAU);ctx.stroke();
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=4;
 return texture;
}

function maskGeometry(){
 const positions=[],uvs=[],indices=[],cols=40,rows=46;
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const u=x/cols,v=y/rows;
  positions.push(...surface(u,v));uvs.push(u,v);
  if(x===cols||y===rows)continue;
  const a=y*(cols+1)+x,b=a+cols+1;
  indices.push(a,a+1,b,b,a+1,b+1);
 }
 const mesh=new T.BufferGeometry();
 mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 mesh.setIndex(indices);mesh.computeVertexNormals();
 return mesh;
}

export function refineShaman(model){
 const obsolete=[];
 model.traverse(o=>{if(o.isMesh&&OLD_HEAD.has(o.material.name))obsolete.push(o);});
 if(!obsolete.length)return;
 for(const mesh of obsolete)mesh.removeFromParent();

 const {group,mesh,bind,material,lock,line,ellipsoid}=costumeKit(model,'shaman');
 const head=group('carved-mask');
 const dark=material('#253938'),ink=material('#172929'),teal=material('#517f72'),bronze=material('#b48550',.32);
 const hide=material('#3c2828'),rust=material('#854d3b');
 ellipsoid(.135,[.94,1.14,1.10],ink,0,1.643,.055,head);
 const wood=new T.MeshStandardMaterial({map:paintedWood(),roughness:.83,metalness:.035});
 mesh(maskGeometry(),wood,0,0,0,head);
 for(const side of [-1,1]){
  const edge=Array.from({length:10},(_,i)=>surface(side===1?.978:.022,.18+i*.068));
  line(edge,.0045,hide,head);
  for(let i=0;i<3;i++){
   const x=side*(.105+i*.011);
   lock([[side*.092,1.739,.132],[x,1.635,.118],[side*(.126+i*.014),1.515-i*.021,.115]],.008,.005,i===1?rust:dark,head);
   ellipsoid(.010,[1,.87,.8],i===1?teal:bronze,side*(.114+i*.011),1.622-i*.025,.127,head);
  }
  const temple=mesh(new T.TorusGeometry(.025,.003,6,24),bronze,side*.112,1.713,.167,head);
  temple.rotation.y=side*.51;
 }
 for(let i=0;i<9;i++){
  const t=i/8,x=(t-.5)*.177;
  const tips=[
   [x,1.746,.066],
   [x-.050*(1-t),1.843+.045*Math.sin(t*Math.PI),-.020],
   [x-.130*(1-t),1.915+.088*Math.sin(t*Math.PI),-.124],
   [x-.170*(1-t),1.956+.084*Math.sin(t*Math.PI),-.209]
  ];
  lock(tips,.025+Math.sin(t*Math.PI)*.009,.0075,i%3===0?dark:ink,head);
  line(tips.map(([px,py,pz])=>[px,py,pz+.007]),.0024,i%3===1?teal:bronze,head);
 }
 bind(head,'Head');

 const jewelry=group('ochre-necklace');
 for(const side of [-1,1]){
  line([[side*.138,1.461,.105],[side*.091,1.318,.165],[side*.022,1.254,.202]],.006,hide,jewelry);
  for(let i=0;i<5;i++){
   const t=i/4;
   ellipsoid(.009,[1,1.1,.75],i%3?bronze:teal,side*(.126-.100*t),1.428-.170*t,.132+.068*t,jewelry);
  }
 }
 mesh(new T.TorusGeometry(.032,.006,8,24),bronze,0,1.235,.208,jewelry);
 ellipsoid(.023,[.73,1.05,.34],rust,0,1.236,.202,jewelry);
 bind(jewelry,'Spine');
}

export class ShamanArms{
 constructor(root,bones){
  this.root=root;
  this.ik=new LimbIK();
  this.arms=['Left','Right'].map((side,i)=>({
   sign:i===0?1:-1,
   thigh:bones.get(side+'Arm'),shin:bones.get(side+'ForeArm'),foot:bones.get(side+'Hand'),
   rest:[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()]
  }));
  this.goal=new T.Vector3();
  this.pole=new T.Vector3();
  this.active=false;
 }

 restore(){
  if(!this.active)return;
  for(const arm of this.arms){
   arm.thigh.quaternion.copy(arm.rest[0]);
   arm.shin.quaternion.copy(arm.rest[1]);
   arm.foot.quaternion.copy(arm.rest[2]);
  }
  this.active=false;
 }

 apply(time,speaking){
  for(const arm of this.arms){
   arm.rest[0].copy(arm.thigh.quaternion);
   arm.rest[1].copy(arm.shin.quaternion);
   arm.rest[2].copy(arm.foot.quaternion);
   arm.foot.getWorldPosition(this.goal);
   this.root.worldToLocal(this.goal);
   const gesture=arm.sign<0&&speaking ? .5+.5*Math.sin(time*2.7) : 0;
   this.goal.x*=.60;
   this.goal.y+=-.065+gesture*.23;
   this.goal.z+=.08+gesture*.15;
   this.root.localToWorld(this.goal);
   this.root.localToWorld(this.pole.set(arm.sign*.59,.78,-.03));
   this.ik.reach(arm,this.goal,this.pole);
  }
  this.active=true;
 }
}
