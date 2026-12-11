import * as T from './assets/three.module.js';
import {MILL_WORK_Z} from './realm-data.js?v=worksites-order';
import {LimbIK} from './limb-ik.js';

const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const turn=Math.PI*2;
const mix=T.MathUtils.lerp;
const sweep=(p,n)=>Math.sin(p*n*turn);
const cycle=(p,n)=>p*n%1;
const strike=(p,n)=>{
 const t=cycle(p,n);
 return ease(t,.06,.47)*(1-ease(t,.47,.77));
};
const orbit=(p,n,radius,phase=0)=>{
 const angle=p*n*turn+phase;
 return [-Math.cos(angle)*radius,Math.sin(angle)*radius,0];
};
const add=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z];

// Stations are measured in each prop's coordinates. The motion offsets are in
// the traveler's facing direction, relative to the contact point.
const STATIONS={
 mill:{
  stand:[0,MILL_WORK_Z+.76],point:[0,1.05,MILL_WORK_Z+.08],tool:'wrench',
  motion:p=>{const rim=orbit(p,3,.18,-.3);return {lean:.23,twist:.12*sweep(p,3),right:add(rim,-.10,.05,-.34),left:orbit(p,3,.18,Math.PI),tip:rim};}
 },
 ore:{
  stand:[0,.02],point:[0,.94,-1.13],tool:'pickaxe',
  motion:p=>{const lift=strike(p,3),right=[-.23,.16+.83*lift,-.67-.22*lift];return {lean:.36-.45*lift,turn:.20*lift,crouch:.12-.08*lift,right,left:add(right,.22,-.13,-.11),tip:[.02,.08+1.05*lift,-.09-.84*lift]};}
 },
 sluice:{
  stand:[-.92,-.27],point:[-.92,1.5,-.88],
  motion:p=>({lean:.24,turn:.11*sweep(p,3),left:orbit(p,3,.31,Math.PI),right:orbit(p,3,.31)})
 },
 canvas:{
  stand:[0,-1.29],point:[0,1.56,-2.085],tool:'brush',
  motion:p=>{const line=sweep(p,2)*.235,level=.34*p;return {lean:.13,turn:.10+sweep(p,2)*.11,right:[-.10+line,-.13+level,-.29],left:[.34,-.38,-.3],tip:[line,.02+level,0]};}
 },
 generator:{
  stand:[-.42,-.19],point:[-.42,.75,-.73],
  motion:p=>({lean:.43,crouch:.28,turn:.16+.12*sweep(p,4),right:orbit(p,4,.17),left:[-.27,.43,-.14]})
 },
 lights:{
  stand:[-2.9,-.26],point:[-2.9,.95,-.97],tool:'wrench',
  motion:p=>{const adjust=sweep(p,3),pull=ease(p,.75,.98);return {lean:.42,crouch:.20,turn:.08,right:[-.12,.04+.08*adjust-.15*pull,-.30],left:[.24,.05,0],tip:[-.07,.05*adjust-.15*pull,0]};}
 },
 crate:{
  stand:[0,-.47],point:[0,1.15,-1.245],
  motion:p=>{const open=ease(p,.10,.55),take=ease(p,.54,.91);return {lean:.20+.41*take,crouch:.28*take,right:[-.25,.26*open-.37*take,-.09-.11*take],left:[.25,.26*open-.37*take,-.09-.11*take]};}
 },
 stage:{
  stand:[.95,.88],point:[.95,1.22,.04],
  motion:p=>{const pull=(1-Math.cos(p*3*turn))*.5;return {lean:.14-.22*pull,crouch:.15*pull,turn:.14*pull,right:[-.13,.31-.59*pull,-.08-.28*pull],left:[.14,.12-.56*pull,-.07-.28*pull]};}
 },
 bridge:{
  stand:[.65,1.10],point:[.65,.59,.34],tool:'hammer',
  motion:p=>{const lift=strike(p,4);return {lean:.56-.17*lift,crouch:.32,turn:.13*lift,right:[-.17,.29+.50*lift,-.41-.11*lift],left:[.20,.04,-.04],tip:[-.02,.04+.93*lift,-.01-.44*lift]};}
 },
 ember:{
  stand:[0,-.53],point:[0,.55,-1.41],
  motion:p=>{const reach=ease(p,.04,.45),lift=ease(p,.57,.97);return {lean:.51*reach-.34*lift,crouch:.30*reach-.15*lift,right:[-.15,-.09+.54*lift,-.03-.32*lift],left:[.15,-.03+.54*lift,-.01-.32*lift]};}
 },
 vines:{
  stand:[.23,-1.04],point:[.30,1.29,-1.92],tool:'axe',
  motion:p=>{const backswing=strike(p,3);return {lean:.24,crouch:.12,turn:-.48*backswing,right:[-.22-.37*backswing,.04+.20*backswing,-.54-.25*backswing],left:[-.02-.37*backswing,-.12+.20*backswing,-.58-.25*backswing],tip:[-.01-.98*backswing,-.02+.27*backswing,-.01-.97*backswing]};}
 },
 ritual:{
  stand:[0,-1.07],point:[0,.84,-1.79],
  motion:p=>{const beat=sweep(p,5);return {lean:.39,crouch:.22,turn:beat*.11,right:[-.24,Math.max(0,beat)*.30,-.04],left:[.24,Math.max(0,-beat)*.30,-.04]};}
 },
 lift:{
  stand:[-1.5,-.24],point:[-1.5,1.20,-.90],
  motion:p=>({lean:.25,crouch:.08,turn:-.20*sweep(p,4),right:orbit(p,4,.29,Math.PI*.2),left:orbit(p,4,.29,Math.PI*1.2)})
 },
 rockfall:{
  stand:[.04,-.58],point:[0,.86,-1.63],tool:'pickaxe',
  motion:p=>{const lift=strike(p,3);return {lean:.42-.14*lift,crouch:.17,turn:.38*lift,right:[-.24-.17*lift,-.02+.48*lift,-.60-.16*lift],left:[.01-.17*lift,-.12+.48*lift,-.65-.16*lift],tip:[.02-.84*lift,-.03+.66*lift,-.04-.76*lift]};}
 },
 beacon:{
  stand:[0,-.18],point:[0,1.24,-.88],
  motion:p=>{const raise=ease(p,.15,.73);return {lean:.21-.22*raise,turn:.13,right:[-.10,.01+.34*raise,-.02-.09*raise],left:[.18,-.25,.04]};}
 },
 dig:{
  stand:[0,.64],point:[0,.30,-.39],tool:'shovel',
  motion:p=>{const scoop=strike(p,3);return {lean:.60-.32*scoop,crouch:.22,turn:.37*scoop,right:[-.19-.18*scoop,.52+.29*scoop,-.57],left:[-.01-.15*scoop,.35+.22*scoop,-.61],tip:[-.03-.77*scoop,.03+.72*scoop,0-.34*scoop]};}
 },
 chest:{
  stand:[0,.18],point:[0,.88,-.54],
  motion:p=>{const open=ease(p,.14,.62),take=ease(p,.65,.95);return {lean:.37+.20*take,crouch:.21,right:[-.21,.34*open-.15*take,-.08-.26*take],left:[.23,.33*open-.06*take,-.09]};}
 },
 align:{
  stand:[0,.18],point:[0,.85,-.54],
  motion:p=>{const search=sweep(p,3),open=ease(p,.72,.95);return {lean:.49,crouch:.21,turn:.08*search,right:[-.10+.18*search,.06+.31*open,-.02-.11*open],left:[.29,.07+.22*open,-.04]};}
 },
 'set-crate':{
  stand:[0,.86],point:[0,.22,.07],
  motion:p=>{const set=ease(p,.10,.90);return {lean:.52*set,crouch:.33*set,right:[-.36,.85-.77*set,-.35],left:[.36,.85-.77*set,-.35]};}
 },
 'set-ember':{
  stand:[0,.82],point:[0,.44,.10],
  motion:p=>{const set=ease(p,.12,.87);return {lean:.58*set,crouch:.25*set,right:[-.18,.58-.55*set,-.34],left:[.18,.58-.55*set,-.34]};}
 },
 camp:{stand:[0,.98],point:[0,.56,-1.74],seat:true}
};

export function interactionStation(node){
 let key=node.spec?.type;
 if(node.kind==='portal'&&node.id==='ermak')return {...STATIONS.beacon,stand:[1.16,1.53],point:[1.16,1.57,.82]};
 if(key==='light-window')return {...STATIONS.beacon,stand:[.12,.12],point:[.12,1.6,-.65]};
 if(key==='ink-dip')return {...STATIONS.align,tool:'brush'};
 if(key==='dig-mark')return STATIONS.align;
 if(node.kind==='relic')key={mine:'ore',dig:'dig',lock:'chest',align:'align'}[node.data.type];
 if(node.kind==='delivery')key=node.spec.type==='ember'?'set-ember':'set-crate';
 if(node.kind==='camp')key='camp';
 return STATIONS[key];
}

const TIP_AXIS=new T.Vector3(0,-1,0);
const LEG_POSES={Left:[.22,.216,-.025],Right:[-.225,.215,.017]};
const SIT_HANDS={left:[.26,.68,-.08],right:[-.26,.69,-.08]};

export class InteractionPose{
 constructor(player,actor,tools,floorAt){
  this.player=player;
  this.bones=actor.bones;
  this.tools=tools;
  this.floorAt=floorAt;
  this.ik=new LimbIK();
  this.hips=this.bones.get('Hips');
  this.hipRest=new T.Vector3();
  this.saved=false;
  this.weight=0;
  this.joints=['Spine02','Spine01','Head','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftArm','RightArm','LeftForeArm','RightForeArm','LeftHand','RightHand']
   .map(name=>({bone:this.bones.get(name),base:new T.Quaternion()}));
  this.arms=this.chains('Arm','ForeArm','Hand');
  this.legs=this.chains('UpLeg','Leg','Foot');
  this.goal=new T.Vector3();
  this.pole=new T.Vector3();
  this.origin=new T.Vector3();
  this.aimPoint=new T.Vector3();
  this.q=new T.Quaternion();
  this.worldQ=new T.Quaternion();
  this.parentQ=new T.Quaternion();
  this.euler=new T.Euler();
 }

 chains(upper,lower,tip){
  return ['Left','Right'].map(side=>({side,thigh:this.bones.get(side+upper),shin:this.bones.get(side+lower),foot:this.bones.get(side+tip)}));
 }

 restore(){
  if(!this.saved)return;
  this.hips.position.copy(this.hipRest);
  for(const {bone,base} of this.joints)bone.quaternion.copy(base);
  this.saved=false;
 }

 rotate(name,lean,turn,side){
  const bone=this.bones.get(name);
  this.q.setFromEuler(this.euler.set(lean,turn,side));
  this.worldQ.copy(this.q).premultiply(this.player.quaternion).multiply(this.parentQ.copy(this.player.quaternion).invert());
  bone.getWorldQuaternion(this.q).premultiply(this.worldQ);
  bone.parent.getWorldQuaternion(this.parentQ).invert();
  bone.quaternion.copy(this.q.premultiply(this.parentQ));
 }

 place(chain,localTarget,localPole,weight,keepTip){
  const {foot}=chain;
  this.goal.fromArray(localTarget);
  this.player.localToWorld(this.goal);
  if(keepTip&&this.floorAt)this.goal.y=this.floorAt(this.goal.x,this.goal.z)+.221;
  this.goal.lerp(foot.getWorldPosition(this.origin),1-weight);
  this.player.localToWorld(this.pole.fromArray(localPole));
  this.ik.reach(chain,this.goal,this.pole,keepTip);
 }

 update(dt,request,carry){
  const target=request||carry;
  if(target)this.previous=target;
  this.weight+=(Number(!!target)-this.weight)*(1-Math.exp(-dt*13));
  for(const tool of this.tools.values())tool.visible=false;
  if(this.weight<.012||!this.previous){this.previous=null;return;}
  const {station,progress,contact,cargo,seat}=this.previous;
  const sit=station?.seat;
  const seated=sit?ease(progress,0,1):0;
  const pose=sit?{lean:.14,crouch:.60,...SIT_HANDS}:cargo?
   {lean:.05,right:[-.32,1.00,.44],left:[.32,1.00,.44]}:station.motion(progress);
  const factor=sit?seated*this.weight:this.weight;
  if(factor<=0)return;
  this.saved=true;
  this.hipRest.copy(this.hips.position);
  for(const {bone,base} of this.joints)base.copy(bone.quaternion);

  const crouch=(pose.crouch||0)*factor;
  const lean=(pose.lean||0)*factor;
  const turn=(pose.turn||0)*factor;
  this.hips.getWorldPosition(this.goal);
  this.player.worldToLocal(this.goal);
  if(sit&&seat){
   this.goal.x=mix(this.goal.x,seat[0],factor);
   this.goal.y=mix(this.goal.y,seat[1]+.117,factor);
   this.goal.z=mix(this.goal.z,seat[2]-.035,factor);
  }else{
   this.goal.y-=crouch;
   this.goal.z+=lean*.16;
  }
  this.hips.parent.worldToLocal(this.player.localToWorld(this.goal));
  this.hips.position.copy(this.goal);
  this.rotate('Spine02',lean*.80,turn*.73,0);
  this.rotate('Spine01',lean*.20,turn*.27,(pose.twist||0)*factor);
  this.rotate('Head',lean*-.35,-turn*.55,0);

  if(crouch>.006)for(const leg of this.legs){
   const foot=LEG_POSES[leg.side];
   const ground=sit?add(foot,0,0,.07*seated):foot;
   this.place(leg,ground,[foot[0],.67,.88],this.weight,true);
  }

  const tool=this.tools.get(station?.tool);
  const tip=tool&&pose.tip?add(contact,...pose.tip):null;
  for(const arm of this.arms){
   const side=arm.side==='Left'?1:-1;
   const offset=side===1?pose.left:pose.right;
   let grip=sit||cargo?offset:add(contact,...offset);
   if(side<0&&tip){
    const direction=this.aimPoint.fromArray(grip).sub(this.origin.fromArray(tip)).normalize();
    grip=this.origin.addScaledVector(direction,tool.userData.tip||.56).toArray();
   }
   this.place(arm,grip,[side*.76,.95,.20],factor,false);
  }

  if(tip&&factor>.16){
   tool.visible=true;
   this.bones.get('RightHand').getWorldPosition(tool.position);
   this.player.worldToLocal(tool.position);
   this.aimPoint.fromArray(tip).sub(tool.position);
   if(this.aimPoint.lengthSq()>.0001)tool.quaternion.setFromUnitVectors(TIP_AXIS,this.aimPoint.normalize());
  }
 }
}
