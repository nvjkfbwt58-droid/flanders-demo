import * as T from './assets/three.module.js';
function posterTexture(variant){
 const cv=document.createElement('canvas');cv.width=768;cv.height=1024;const c=cv.getContext('2d');c.fillStyle=variant?'#3c3055':'#54223b';c.fillRect(0,0,768,1024);
 const petal=(x,y,w,h,a,colour)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=colour;c.beginPath();c.moveTo(0,h*.45);c.bezierCurveTo(-w*.75,h*.1,-w*.55,-h*.5,0,-h*.55);c.bezierCurveTo(w*.55,-h*.5,w*.75,h*.1,0,h*.45);c.fill();c.restore();};
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;petal(384+Math.cos(a)*330,470+Math.sin(a)*390,155,260,a+Math.PI/2,i%3===0?'#bd596b':i%3===1?'#8e4972':'#cf9b68');}
 c.fillStyle=variant?'#30293d':'#492032';c.beginPath();c.ellipse(384,490,270,335,0,0,Math.PI*2);c.fill();c.strokeStyle='#d8b477';c.lineWidth=3;c.strokeRect(28,28,712,968);
 c.fillStyle='#eddbb3';c.textAlign='center';c.font='italic bold 91px Georgia';c.fillText('Брат',384,380);c.fillText('Гранат',384,485);c.font='500 29px Arial';c.fillText(variant?'ГОРОД БОЛЬШОЙ МУЗЫКИ':'ПЛОЩАДЬ ПОСЛЕДНЕГО КОНЦЕРТА',384,610);c.font='25px Arial';c.fillText('НОЧНАЯ СЦЕНА',384,670);
 for(let i=0;i<9;i++)petal(228+i*39,760,14,29,(i-4)*.06,i%2?'#e1b96f':'#ad5265');c.fillStyle='#d5b077';c.font='22px Georgia';c.fillText('ЗА ПРЕДЕЛАМИ ЭТИКЕТКИ',384,930);
 for(let i=0;i<15000;i++){const x=(i*73.13)%768,y=(i*137.51)%1024;c.fillStyle=i%2?'#ffffff06':'#00000006';c.fillRect(x,y,1,1);}const texture=new T.CanvasTexture(cv);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;return texture;
}
export function addRealmPosters(w){
 if(w.realmId!=='granat')return;
 for(const [i,x,z,yaw]of[[0,-12,0,.15],[1,16,-16,-.15]]){const g=w.group(x,z);g.rotation.y=yaw;const wood=w.m('timber'),metal=w.m('gold');for(const side of[-1,1]){const post=w.box(.11,3.95,.11,wood,side*1.10,1.975,0,g);w.collide(post,'poster-post-'+post.uuid);}const board=w.box(2.38,3.12,.13,wood,0,2.2,0,g);w.collide(board,'poster-board-'+board.uuid);for(const sx of[-1.15,1.15])w.box(.055,3.13,.19,metal,sx,2.2,.04,g);for(const sy of[.66,3.74])w.box(2.35,.055,.19,metal,0,sy,.04,g);const tex=posterTexture(i);w.art.extraTextures.add(tex);const material=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#ffffff',emissiveIntensity:.10,roughness:.94});w.art.materials.set('retro-poster-'+i,material);const face=w.add(new T.PlaneGeometry(2.22,2.96),material,0,2.2,.073,g);face.castShadow=false;}
}
