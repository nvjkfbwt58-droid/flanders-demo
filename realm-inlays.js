import * as T from './assets/three.module.js';
const TAU=Math.PI*2;
const polygon=points=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;};
const seed=()=>{const s=new T.Shape();s.moveTo(0,-.4);s.bezierCurveTo(-.32,-.12,-.24,.28,0,.43);s.bezierCurveTo(.24,.28,.32,-.12,0,-.4);return s;};
export function addRealmInlays(w){
 if(w.realmId==='ivan')return;
 const material=(colour,metal=false)=>{const m=w.m(metal?'gold':'stone').clone();m.color.set(colour);if(metal){m.metalness=.35;m.roughness=.63;}w.art.stylize(m,'inlay-'+colour);w.art.materials.set('inlay-'+colour,m);return m;};
 const gold=material('#c5aa72',true),cream=material('#c5b88f'),ink=material('#344c55'),red=material('#743c54');
 const flat=(geo,mat,x,z,angle=0)=>{const mesh=w.add(geo,mat,x,w.heightAt(x,z)+.045,z);mesh.rotation.set(-Math.PI/2,0,angle);mesh.castShadow=false;return mesh;};
 const ring=(r,width,mat,x=0,z=0)=>flat(new T.RingGeometry(r-width/2,r+width/2,96),mat,x,z);
 if(w.realmId==='granat'){
  ring(13.6,.035,gold);ring(12.7,.025,cream);
  for(let i=0;i<64;i++){const a=i/64*TAU,r=13.15,geo=new T.ShapeGeometry(seed(),18);flat(geo,i%4===0?red:i%3===0?cream:gold,Math.sin(a)*r,Math.cos(a)*r,-a);}
  for(const[x,z]of[[-8,8],[8,8],[-10,-3],[10,-12]]){const points=[];for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?.24:.54;points.push([Math.cos(a)*r,Math.sin(a)*r]);}flat(new T.ShapeGeometry(polygon(points)),cream,x,z,.12);}
 }else if(w.realmId==='shaman'){
  const teal=material('#3d756d'),cx=-7,cz=-7.6;ring(3.6,.035,ink,cx,cz);ring(3.88,.022,gold,cx,cz);
  for(let i=0;i<16;i++){const a=i/16*TAU;const shape=polygon([[-.25,-.10],[0,.18],[.25,-.10],[.30,-.02],[0,.33],[-.30,-.02]]);flat(new T.ShapeGeometry(shape),i%4===0?gold:teal,cx+Math.sin(a)*3.75,cz+Math.cos(a)*3.75,-a);}
  for(const[x,z]of[[-6,-16],[-8,-24],[-3,-43],[3,-62],[2,-90]]){const shape=polygon([[-.38,0],[0,.52],[.38,0],[0,-.52]]);flat(new T.ShapeGeometry(shape),ink,x,z);flat(new T.ShapeGeometry(polygon([[-.13,0],[0,.23],[.13,0],[0,-.23]])),gold,x,z);}
 }else if(w.realmId==='ermak'){
  gold.metalness=.08;gold.roughness=.91;
  ring(5.2,.035,gold);ring(5.43,.02,ink);
  // Keep each ray inside its angular sector so the inlays never share a surface.
  const shoulder=.96,halfWidth=Math.tan(Math.PI/16)*shoulder*.86;
  for(let i=0;i<16;i++){
   const a=i/16*TAU,len=i%2===0?4.75:3.55;
   flat(new T.ShapeGeometry(polygon([[0,.51],[-halfWidth,shoulder],[0,len]])),i%2===0?cream:gold,0,0,-a);
   flat(new T.ShapeGeometry(polygon([[0,.51],[0,len],[halfWidth,shoulder]])),ink,0,0,-a);
  }
  flat(new T.CircleGeometry(.45,48),ink,0,0);ring(.48,.035,gold);
  for(let i=0;i<64;i++){const a=i/64*TAU,r=5.30,g=new T.PlaneGeometry(i%4===0?.025:.012,i%4===0?.24:.12);flat(g,i%4===0?gold:ink,Math.sin(a)*r,Math.cos(a)*r,-a);}
  for(const[label,x,z,rotation]of[['С',0,-6.1,0],['В',6.1,0,-Math.PI/2],['Ю',0,6.1,Math.PI],['З',-6.1,0,Math.PI/2]]){const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');c.fillStyle='#dac69a';c.font='600 180px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(label,128,136);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;w.art.extraTextures.add(tex);const mat=new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.15,depthWrite:false,roughness:.9});w.art.materials.set('cardinal-'+label,mat);flat(new T.PlaneGeometry(.65,.65),mat,x,z,rotation);}
 }
}
