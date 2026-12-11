import * as THREE from './assets/three.module.js';
import {LimbIK} from './limb-ik.js';

export const JOG_SPEED=7;
export const SPRINT_SPEED=JOG_SPEED*1.5;
const AUTHORED_RUN_SPEED=5.35;
export const runPlaybackRate=(distance,seconds)=>seconds>0?distance/(seconds*AUTHORED_RUN_SPEED):0;
export const walkPlaybackRate=(distance,seconds)=>seconds>0?distance/(seconds*1.72):0;

const stanceWindows={
  run:{Left:[.225,.565],Right:[.725,1.065]},
  walk:{Left:[.245,.77],Right:[.745,1.27]}
};
export function stanceWeight(foot,phase,gait='run'){
  const [start,end]=stanceWindows[gait][foot];
  const local=(phase-start+1)%1;
  const duration=end-start;
  return THREE.MathUtils.smoothstep(local,0,.065)*(1-THREE.MathUtils.smoothstep(local,duration-.09,duration));
}

// The animation determines which foot is on the ground. Its anchor is kept in
// world coordinates until the swing begins. Two bone rotations reach the
// contact point without moving the actor or altering its horizontal physics.
export class GroundedFeet{
  constructor(root,bones){
    this.root=root;
    this.legs=['Left','Right'].map(side=>({
      side,thigh:bones.get(side+'UpLeg'),shin:bones.get(side+'Leg'),
      foot:bones.get(side+'Foot'),anchor:null
    })).filter(leg=>leg.thigh&&leg.shin&&leg.foot);
    this.footPosition=new THREE.Vector3();
    this.goal=new THREE.Vector3();
    this.ik=new LimbIK();
  }

  reset(){
    for(const leg of this.legs)leg.anchor=null;
    this.gait=null;
  }

  apply(phase,floorAt,gait='run'){
    if(this.gait!==gait){this.reset();this.gait=gait;}
    this.root.updateWorldMatrix(true,true);
    for(const leg of this.legs){
      const weight=stanceWeight(leg.side,phase,gait);
      if(weight===0){leg.anchor=null;continue;}
      leg.foot.getWorldPosition(this.footPosition);
      if(!leg.anchor){
        leg.anchor=this.footPosition.clone();
        leg.anchor.y=floorAt(leg.anchor.x,leg.anchor.z)+.235;
      }
      // A sharp change of direction can make the last contact unreachable.
      if(this.footPosition.distanceToSquared(leg.anchor)>.42){leg.anchor=null;continue;}
      this.goal.copy(this.footPosition).lerp(leg.anchor,weight);
      this.ik.reach(leg,this.goal);
    }
  }

}
