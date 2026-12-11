export function cameraRelativeMovement(right,forward,yaw){return {x:-right*Math.cos(yaw)+forward*Math.sin(yaw),z:right*Math.sin(yaw)+forward*Math.cos(yaw)};}
const GRAVITY=16;
export function stepJump(offset,velocity,dt){velocity-=GRAVITY*dt;offset+=velocity*dt;return offset<=0?{offset:0,velocity:0}:{offset,velocity};}

export function stepAirborne(height,velocity,dt,floor,waterline){
 velocity-=GRAVITY*dt;
 height+=velocity*dt;
 if(velocity<=0&&height<=floor&&(waterline===null||floor>=waterline)){
  return {height:floor,velocity:0,landed:true,submerged:false};
 }
 const submerged=waterline!==null&&height<waterline-.74;
 return {height,velocity,landed:false,submerged};
}
