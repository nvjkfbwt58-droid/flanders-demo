import * as T from './assets/three.module.js';
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
// Greyscale marks modulate the lit PBR surface; they never replace its colour or lighting.
export function createRealmMarks(id){
 const cv=document.createElement('canvas');cv.width=cv.height=512;const c=cv.getContext('2d'),rng=seeded(17351+id.length*139);c.fillStyle='#929292';c.fillRect(0,0,512,512);
 if(id==='ivan'){
  c.lineCap='round';for(let i=0;i<1900;i++){const x=rng()*512,y=rng()*512,a=Math.sin(x*.013+y*.009)*.42,len=9+rng()*35,width=1+rng()*3,gray=Math.floor(65+rng()*135);c.strokeStyle=`rgb(${gray},${gray},${gray})`;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*len*.5,y+Math.sin(a)*len*.5+3,x+Math.cos(a)*len,y+Math.sin(a)*len);c.stroke();c.strokeStyle='#dfdfdf';c.lineWidth=.55;c.beginPath();c.moveTo(x+2,y-.6);c.lineTo(x+Math.cos(a)*len*.8,y+Math.sin(a)*len*.8-.6);c.stroke();}
 }else if(id==='granat'){
  c.fillStyle='#b6b6b6';c.fillRect(0,0,512,512);for(let y=-10;y<530;y+=16)for(let x=-10;x<530;x+=16){c.fillStyle='#606060';c.beginPath();c.arc(x+(Math.round(y/16)%2)*8,y,1.3,0,Math.PI*2);c.fill();}for(let i=0;i<11000;i++){c.fillStyle=rng()>.5?'#ffffff16':'#00000013';c.fillRect(rng()*512,rng()*512,1,1);}
 }else if(id==='shaman'){
  c.fillStyle='#ababab';c.fillRect(0,0,512,512);c.strokeStyle='#666666';c.lineWidth=2;for(let y=32;y<512;y+=128){for(const d of[-11,11]){c.beginPath();for(let x=0;x<=512;x+=16)c.lineTo(x,y+d+(Math.floor(x/16)%2?9:-9));c.stroke();}c.lineWidth=1;c.strokeRect(0,y-24,512,48);c.lineWidth=2;}
 }else{
  c.fillStyle='#b8b8b8';c.fillRect(0,0,512,512);c.lineWidth=.7;c.strokeStyle='#747474';for(let y=-512;y<1024;y+=8){c.beginPath();c.moveTo(0,y);c.lineTo(512,y+256);c.stroke();}c.strokeStyle='#3a3a3a';c.lineWidth=1.2;for(let band=0;band<11;band++){c.beginPath();for(let x=0;x<=512;x+=4){const y=band*52+Math.sin(x*.016+band*.4)*16+Math.cos(x*.033)*4;x?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}}
 const texture=new T.CanvasTexture(cv);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=8;texture.colorSpace=T.NoColorSpace;return texture;
}
