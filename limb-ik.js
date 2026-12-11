import * as THREE from './assets/three.module.js';

export class LimbIK{
  constructor(){
    this.hipPosition=new THREE.Vector3();
    this.kneePosition=new THREE.Vector3();
    this.footPosition=new THREE.Vector3();
    this.axis=new THREE.Vector3();
    this.bend=new THREE.Vector3();
    this.kneeGoal=new THREE.Vector3();
    this.oldDirection=new THREE.Vector3();
    this.newDirection=new THREE.Vector3();
    this.delta=new THREE.Quaternion();
    this.rotation=new THREE.Quaternion();
    this.parentRotation=new THREE.Quaternion();
    this.footRotation=new THREE.Quaternion();
  }

  aim(bone,from,to){
    this.delta.setFromUnitVectors(from.normalize(),to.normalize());
    bone.getWorldQuaternion(this.rotation).premultiply(this.delta);
    bone.parent.getWorldQuaternion(this.parentRotation).invert();
    bone.quaternion.copy(this.rotation.premultiply(this.parentRotation));
    bone.updateWorldMatrix(false,true);
  }

  reach({thigh,shin,foot},goal,pole=null,keepTipOrientation=true){
    thigh.getWorldPosition(this.hipPosition);
    shin.getWorldPosition(this.kneePosition);
    foot.getWorldPosition(this.footPosition);
    foot.getWorldQuaternion(this.footRotation);
    const upper=this.hipPosition.distanceTo(this.kneePosition);
    const lower=this.kneePosition.distanceTo(this.footPosition);
    this.axis.copy(goal).sub(this.hipPosition);
    const distance=THREE.MathUtils.clamp(this.axis.length(),Math.abs(upper-lower)+.001,upper+lower-.001);
    this.axis.normalize();
    this.bend.copy(pole||this.kneePosition).sub(this.hipPosition);
    this.bend.addScaledVector(this.axis,-this.bend.dot(this.axis));
    if(this.bend.lengthSq()<1e-6)return;
    this.bend.normalize();
    const along=(upper*upper+distance*distance-lower*lower)/(2*distance);
    this.kneeGoal.copy(this.hipPosition).addScaledVector(this.axis,along)
      .addScaledVector(this.bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
    this.aim(thigh,this.oldDirection.copy(this.kneePosition).sub(this.hipPosition),
      this.newDirection.copy(this.kneeGoal).sub(this.hipPosition));
    shin.getWorldPosition(this.kneePosition);
    foot.getWorldPosition(this.footPosition);
    this.aim(shin,this.oldDirection.copy(this.footPosition).sub(this.kneePosition),
      this.newDirection.copy(goal).sub(this.kneePosition));
    if(keepTipOrientation){
      foot.parent.getWorldQuaternion(this.parentRotation).invert();
      foot.quaternion.copy(this.footRotation.premultiply(this.parentRotation));
    }
    foot.updateWorldMatrix(false,true);
  }
}
