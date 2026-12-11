import * as T from './assets/three.module.js';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';

export function createCrossingProp(world,crossing){
 const {x,z,centerZ,direction,halfDeck,joins,height}=crossing;
 const baseY=world.heightAt(x,z),localZ=(centerZ-z)*direction,group=new T.Group();
 group.position.set(x,baseY,z);
 if(direction<0)group.rotation.y=Math.PI;
 group.name='river-crossing';
 const timber=world.m('timber'),pier=world.m('bark'),iron=world.m('metal','#69473b'),stone=world.m('stone');
 const solids=[];
 const top=u=>height(u)-baseY;
 const add=(geometry,material,x,y,z)=>world.add(geometry,material,x,y,z,group);
 const box=(width,h,depth,material,x,y,z)=>add(new T.BoxGeometry(width,h,depth),material,x,y,z);
 const beam=(ax,ay,az,bx,by,bz,width,depth,material)=>{
  const direction=new T.Vector3(bx-ax,by-ay,bz-az);
  const object=box(width,direction.length(),depth,material,(ax+bx)/2,(ay+by)/2,(az+bz)/2);
  object.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
  return object;
 };
 const boards=[];
 for(let i=1;i<joins.length;i++){
  const from=joins[i-1],to=joins[i],count=Math.ceil((to-from)/.56);
  for(let j=0;j<count;j++){
   const a=T.MathUtils.lerp(from,to,j/count),b=T.MathUtils.lerp(from,to,(j+1)/count);
   const length=b-a,mid=(a+b)/2,geometry=new T.BoxGeometry(length,.155,halfDeck*2);
   const p=geometry.attributes.position;
   for(let v=0;v<p.count;v++){
    const u=p.getX(v)+mid;
    p.setXYZ(v,u,p.getY(v)+top(u)-.0775,p.getZ(v)+localZ);
   }
   geometry.computeVertexNormals();
   boards.push(geometry);
  }
  for(const side of [-1,1]){
   const edge=localZ+side*(halfDeck+.055);
   beam(from,top(from)-.24,edge,to,top(to)-.24,edge,.24,.21,timber);
   const rail=beam(from,top(from)+.86,edge,to,top(to)+.86,edge,.11,.14,timber);
   solids.push(rail);
  }
 }
 const geometry=mergeGeometries(boards);
 const indexCount=geometry.index.count/boards.length;
 boards.forEach(g=>g.dispose());
 const deck=add(geometry,timber,0,0,0);
 deck.name='crossing-deck';
 const start=joins[0],end=joins.at(-1),posts=Math.ceil((end-start)/2.6);
 for(let i=0;i<=posts;i++){
  const u=T.MathUtils.lerp(start,end,i/posts);
  for(const side of [-1,1]){
   const v=localZ+side*(halfDeck+.055);
   const post=box(.16,1.13,.16,pier,u,top(u)+.45,v);
   solids.push(post);
   box(.178,.068,.178,iron,u,top(u)+.78,v);
   box(.18,.059,.18,timber,u,top(u)+1.03,v);
  }
 }
 for(const u of [joins[1]+.3,(joins[1]+joins[2])*.5,joins[2]-.3]){
  const ground=world.heightAt(x+u*direction,centerZ)-baseY;
  box(.28,.22,halfDeck*2+.52,timber,u,top(u)-.26,localZ);
  for(const side of [-1,1]){
   const edge=localZ+side*(halfDeck-.13);
   const base=Math.min(ground,top(u)-.5);
   box(.57,.40,.57,stone,u,base+.14,edge);
   box(.28,top(u)-base,.28,pier,u,(top(u)+base)*.5-.06,edge);
   beam(u-.88,top(u)-.25,edge,u+.10,base+.43,edge,.15,.15,timber);
  }
 }
 for(const u of [start,end]){
  const approach=u===start?-.27:.27;
  const landing=box(.64,.20,halfDeck*2+.34,stone,u+approach,top(u)-.11,localZ);
  landing.castShadow=false;
 }
 // Spare planks and a low trestle beside the first section are the repair station.
 for(const side of [-1,1])box(.13,.33,.13,pier,.65+side*.30,.16,.50);
 box(.81,.125,.36,timber,.65,.38,.50);
 const spares=[0,1,2].map(i=>box(.66,.071,.18,timber,.64,.477+i*.071,.49-.018*i));
 const update=(progress=0,done=false)=>{
  const count=done?boards.length:Math.floor(progress*boards.length);
  deck.visible=count>0;
  geometry.setDrawRange(0,count*indexCount);
  spares.forEach((plank,i)=>{plank.visible=!done&&progress<(i+1)/3;});
 };
 update();
 return {group,solids,update};
}
