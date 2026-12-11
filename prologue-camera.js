import * as T from './assets/three.module.js';

export const THRESHOLD = -4.04;
export const CLEAR_THRESHOLD = -5.15;
const FORWARD = new T.Vector3(0,0,-1);
const AXIS = new T.Vector3(0,1,0);

export function passageCamera(local, player, yaw, out) {
  const turn = new T.Quaternion().setFromAxisAngle(AXIS,yaw+Math.PI);
  out.position.copy(local.position);
  out.position.z -= CLEAR_THRESHOLD;
  out.position.applyQuaternion(turn).add(player);
  out.quaternion.copy(local.quaternion).premultiply(turn);
  out.fov=local.fov;
  out.aspect=local.aspect;
  out.updateProjectionMatrix();
}

export function completePassage(eye, game, yaw, progress, out) {
  const t=T.MathUtils.smoothstep(progress,0,1);
  const orbit=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw))
    .multiplyScalar(1.7*Math.sin(Math.PI*t));
  out.position.copy(eye.position).lerp(game.position,t).add(orbit);
  const ahead=FORWARD.clone().applyQuaternion(eye.quaternion).multiplyScalar(5).add(eye.position);
  const toward=FORWARD.clone().applyQuaternion(game.quaternion).multiplyScalar(5).add(game.position);
  out.lookAt(ahead.lerp(toward,t));
  out.fov=T.MathUtils.lerp(eye.fov,game.fov,t);
  out.aspect=game.aspect;
  out.updateProjectionMatrix();
}
