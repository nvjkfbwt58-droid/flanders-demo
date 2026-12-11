import {MathUtils} from './assets/three.module.js';

const RIVERS={
 shaman:{height:-1.60,halfWidth:4.6,depth:.83,origin:-71,amplitude:2,bend:.02},
 ermak:{height:-4,halfWidth:5.4,depth:3,origin:68,amplitude:1.3,bend:.012}
};

export const riverSurface=id=>RIVERS[id]??null;
export function riverCenter(river,z){
 return river.origin+Math.sin(z*river.bend)*river.amplitude;
}
export function riverbedAt(ground,river,distance){
 const {height,depth,halfWidth}=river;
 if(distance<=halfWidth)return height-depth*(1-MathUtils.smoothstep(distance,halfWidth-1.7,halfWidth));
 const bank=Math.max(ground,height+.18);
 if(distance<halfWidth+2.1)return MathUtils.lerp(height,bank,MathUtils.smoothstep(distance,halfWidth,halfWidth+2.1));
 return MathUtils.lerp(bank,ground,MathUtils.smoothstep(distance,halfWidth+2.1,halfWidth+4));
}

export function makeCrossing(id,[x,z],heightAt){
 const river=riverSurface(id),direction=id==='shaman'?-1:1,centerZ=z-direction;
 const center=(riverCenter(river,centerZ)-x)*direction;
 const halfDeck=1.60;
 const start=-1.85;
 const end=center+river.halfWidth+5.25;
 const rampEnd=center-river.halfWidth-1.20;
 const rampStart=center+river.halfWidth+1.55;
 const groundTop=u=>Math.max(...[-halfDeck,0,halfDeck].map(v=>heightAt(x+u*direction,centerZ+v)));
 const startY=groundTop(start)+.035,endY=groundTop(end)+.035;
 const deckY=Math.max(startY,endY,groundTop(rampEnd),groundTop(rampStart),river.height+.74)+.13;
 const height=u=>{
  if(u<rampEnd)return MathUtils.lerp(startY,deckY,MathUtils.clamp((u-start)/(rampEnd-start),0,1));
  if(u>rampStart)return MathUtils.lerp(deckY,endY,MathUtils.clamp((u-rampStart)/(end-rampStart),0,1));
  return deckY;
 };
 const floor=(wx,wz)=>{
  const u=(wx-x)*direction;
  return u>=start&&u<=end&&Math.abs(wz-centerZ)<=halfDeck?height(u):null;
 };
 return {x,z,centerZ,direction,halfDeck,joins:[start,rampEnd,rampStart,end],height,floor,
  ends:[[x+start*direction,centerZ],[x+end*direction,centerZ]]};
}
