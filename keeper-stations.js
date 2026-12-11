import * as T from './assets/three.module.js';
import {ROAD,BEARINGS,canSurvey,WINDOWS,windowReady} from './keeper-road.js?v=chapter-order';

const inks=['#d9aa48','#4f7bd4','#598c66'];
const numerals=['I','II','III'];
function trackGlyph(c,k){
 c.save();c.translate(256,96);c.fillStyle='#ddc89b';c.strokeStyle='#ddc89b';c.lineWidth=7;c.lineCap='round';
 if(k===0){for(const side of [-1,1]){c.beginPath();c.ellipse(side*13,0,9,24,side*.23,0,Math.PI*2);c.fill();}}
 else if(k===1){for(const [x,y] of [[-25,-18],[0,-30],[23,-21],[5,26]]){c.beginPath();c.moveTo(0,7);c.lineTo(x,y);c.stroke();}}
 else{c.beginPath();c.ellipse(0,12,16,12,0,0,Math.PI*2);c.fill();for(const [x,y] of [[-20,-4],[-8,-18],[8,-18],[20,-4]]){c.beginPath();c.ellipse(x,y,5,8,0,0,Math.PI*2);c.fill();}}
 c.restore();
}
const maskLabel=mask=>numerals.filter((_,k)=>mask&(1<<k)).join(' + ');

function inscription(w,g,title,symbol,color){
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;
 const c=cv.getContext('2d');c.fillStyle='#19282a';c.fillRect(0,0,512,256);
 c.strokeStyle=color;c.lineWidth=3;c.strokeRect(12,12,488,232);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.font='74px Georgia, serif';if(typeof symbol==='number')trackGlyph(c,symbol);else c.fillText(symbol,256,99,440);
 c.font='31px Georgia, serif';c.fillStyle='#f0e2c6';c.fillText(title,256,191,460);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;
 const face=w.add(new T.PlaneGeometry(1.38,.69),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),0,1.34,-.53,g);
 face.castShadow=false;return face;
}
function makePost(w,index,control,step,x,z){
 const id=w.realmId,chapter=ROAD[id],site=chapter.sites[index],note=control==='read';
 const g=w.group(x,z),timber=w.m('timber'),brass=w.m('gold'),stone=w.m('stone');
 const color=w.realm.accent;
 const name=note?site.note:chapter.labels[control];
 const glow=new T.MeshBasicMaterial({color});
 let dial=null,lamps=[],paint=[];
 if(note){
  w.box(.12,1.85,.14,timber,0,.92,-.65,g);
  w.box(1.49,.78,.10,timber,0,1.34,-.62,g);
  inscription(w,g,site.note,'✎',color);
 }else if(id==='ivan'){
  w.cyl(.30,.49,.79,timber,0,.40,-.65,g);
  w.cyl(.54,.32,.19,brass,0,.84,-.65,g);
  w.cyl(.48,.49,.055,w.mat(inks[control]),0,.955,-.65,g,28);
  w.box(.06,1.35,.07,timber,-.8,.66,-.65,g);
  inscription(w,g,name,['●','◆','▲'][control],inks[control]);
  for(let k=0;k<3;k++)paint.push(w.add(new T.SphereGeometry(.067,10,6),glow,(k-1)*.20,1,-.38,g));
 }else if(id==='granat'){
  w.box(1.46,1.36,.40,timber,0,.70,-.82,g);
  inscription(w,g,'Рубильник '+numerals[control],maskLabel(site.masks[control]),color);
  for(let k=0;k<3;k++){
   w.cyl(.09,.12,.08,brass,(k-1)*.31,1.43,-.82,g);
   lamps.push(w.add(new T.SphereGeometry(.087,12,8),glow,(k-1)*.31,1.52,-.82,g));
  }
  dial=new T.Group();g.add(dial);dial.position.set(0,.67,-.50);
  w.box(.08,.38,.09,brass,0,.15,.06,dial);w.box(.32,.08,.14,timber,0,.35,.08,dial);
 }else if(id==='shaman'){
  w.cyl(.26,.43,.85,stone,0,.43,-.65,g,7);
  w.cyl(.18,.23,.55,timber,0,1.11,-.65,g,8);
  inscription(w,g,name,control,color);
  w.add(new T.OctahedronGeometry(.11),glow,0,1.83,-.65,g);
 }else{
  w.cyl(.29,.50,.84,stone,0,.42,-.8,g,12);
  dial=new T.Group();dial.position.set(0,1.84,-.8);g.add(dial);
  w.box(.08,.86,.08,brass,0,-.08,0,dial);
  const ring=w.add(new T.TorusGeometry(.36,.038,8,32),brass,0,.19,0,dial);
  w.add(new T.CircleGeometry(.33,32),w.mat('#9fc7ca',{metalness:.45,roughness:.3,side:T.DoubleSide}),0,ring.position.y,0,dial);
  w.box(.06,.05,.6,glow,0,-.14,-.27,dial);
  inscription(w,g,name,['↶','↷','☼'][control],color);
 }
 const verb=note?'Прочесть запись':id==='ivan'?'Взять мазок · '+name:id==='granat'?'Переключить · '+maskLabel(site.masks[control]):id==='shaman'?'Пойти по следу · '+name:name;
 const o={kind:'survey',id,index,control,step,x,z,name,verb,mesh:g,spec:{type:note?'align':id==='ivan'?'ink-dip':id==='shaman'?'dig-mark':'align'},duration:note?1.15:id==='ermak'?.8:1.15};
 // A completed site leaves a lit signal in the landscape.
 const signal=!note&&control===1&&(id!=='shaman'||step===2)?w.group(x,z):null;
 if(signal){
  const stand=w.cyl(.16,.29,1.66,brass,0,.83,-.65,signal);
  w.cyl(.32,.23,.11,brass,0,1.70,-.65,signal);
  w.add(new T.OctahedronGeometry(.23,1),glow,0,1.98,-.65,signal);
  signal.userData.stand=stand;
 }
 o.syncSurvey=()=>{
  const s=w.state.journey.surveys[id][index],active=canSurvey(w.state,id,index);
  if(signal){signal.visible=s.done;const key='road-signal-'+signal.uuid;w.collisions.remove(key);if(s.done)w.collisions.circle(x,z-.65,.27,signal.position.y,signal.position.y+2,key);}
  g.visible=active&&!s.done&&(note?!s.seen:s.seen&&(id!=='shaman'||s.value===step));
  lamps.forEach((lamp,k)=>lamp.visible=!!(s.value&(1<<k)));
  paint.forEach((dot,k)=>dot.visible=s.paint[control]>k);
  if(dial&&id==='ermak')dial.rotation.y=-s.value*Math.PI/4;
  if(dial&&id==='granat')dial.rotation.x=(s.value&(1<<control))?-.52:.52;
  if(!note&&id==='ermak')o.verb=verb+' · '+BEARINGS[s.value];
 };
 w.objects.push(o);

 o.syncSurvey();
}
// Pick clear ground around the authored site without moving a station on reload.
function clearSpot(w,x,z){
 for(let ring=0;ring<=10;ring++){
  for(let k=0;k<(ring?12:1);k++){
   const a=k*Math.PI/6,px=x+ring*1.6*Math.cos(a),pz=z+ring*1.6*Math.sin(a);
   if(w.walkable(px,pz,1.5)&&w.walkable(px,pz+1,1)&&w.walkable(px,pz-.85,.8)&&
      !w.objects.some(o=>Math.hypot(o.x-px,o.z-pz)<4.4))return [px,pz];
  }
 }
 throw new Error('No clear ground for '+w.realmId+' field station');
}
export function buildKeeperStations(w){
 for(const [i,site] of WINDOWS[w.realmId].entries()){
  const [x,z]=clearSpot(w,...site.at),g=w.group(x,z),wood=w.m('timber'),brass=w.m('gold');
  w.box(.15,2.1,.15,wood,-.52,1.05,-.65,g);
  w.box(.82,.10,.12,wood,-.18,2.02,-.65,g);
  const lamp=w.cyl(.16,.23,.43,w.mat('#90764e'),.12,1.64,-.65,g,6);
  w.cyl(.12,.27,.15,brass,.12,1.91,-.65,g,6);
  w.cyl(.23,.18,.1,brass,.12,1.39,-.65,g,6);
  const pane=w.cyl(.165,.23,.35,new T.MeshBasicMaterial({color:'#ffca77'}),.12,1.64,-.65,g,6);
  inscription(w,g,site.name,'☼',w.realm.accent);
  const id=w.realmId;
  const o={kind:'window',id,index:i,name:site.name,verb:'Оставить здесь свет',duration:2.4,spec:{type:'light-window'},mesh:g,x,z};
  o.syncWindow=()=>{
   const lit=w.state.journey.windows[id]===i;
   g.visible=lit||windowReady(w.state,id);pane.visible=lit;lamp.visible=!lit;o.done=lit;
   const key='window-'+i;w.collisions.remove(key);
   if(g.visible)w.collisions.box(x-.23,z-.65,.88,.18,0,g.position.y,g.position.y+2.1,key);
  };
  w.objects.push(o);o.syncWindow();
 }
 for(const [i,site] of ROAD[w.realmId].sites.entries()){
  const [mx,mz]=w.realm.missions[i].at;
  makePost(w,i,'read',0,...clearSpot(w,mx+5,mz+4));
  const forks=w.realmId==='shaman'?3:1;
  for(let step=0;step<forks;step++){
   for(let k=0;k<3;k++){
    const [x,z]=site.at;
    makePost(w,i,k,step,...clearSpot(w,x+(k-1)*6+step*2,z+step*10+(k===1?-2:0)));
   }
  }
 }
}

export function buildLastDoor(w){
 const portal=w.objects.find(o=>o.kind==='portal');
 const g=portal.mesh,wood=w.m('timber'),brass=w.m('gold');
 const jamb=w.box(.32,3.8,.29,wood,1.45,1.92,.58,g);
 w.collide(jamb,'shop-door');
 w.box(.12,.27,.12,brass,1.16,1.56,.74,g);
 const hook=w.add(new T.TorusGeometry(.12,.025,8,24,Math.PI*1.45),brass,1.17,1.55,.86,g);
 hook.rotation.y=Math.PI/2;
 portal.name='Крюк у двери лавки';portal.verb='Повесить фонарь у двери';portal.duration=2.2;
}
