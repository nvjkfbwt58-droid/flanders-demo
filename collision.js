export function convexHull(points){
 const p=[...new Map(points.map(v=>[v[0].toFixed(5)+':'+v[1].toFixed(5),v])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);const lo=[],hi=[];for(const v of p){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),v)<=0)lo.pop();lo.push(v);}for(const v of [...p].reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),v)<=0)hi.pop();hi.push(v);}lo.pop();hi.pop();return lo.concat(hi);
}
export function boxPolygon(x,z,width,depth,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw);return [[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(([a,b])=>[x+a*c+b*s,z-a*s+b*c]);}
export function pointInPolygon(x,z,p){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export function circlePolygonContact(x,z,r,p){
 let best=Infinity,qx=0,qz=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),px=a[0]+t*dx,pz=a[1]+t*dz,d=(x-px)**2+(z-pz)**2;if(d<best){best=d;qx=px;qz=pz;}}
 const inside=pointInPolygon(x,z,p),distance=Math.sqrt(best);if(!inside&&distance>=r-1e-7)return null;let nx=inside?qx-x:x-qx,nz=inside?qz-z:z-qz;if(distance<1e-8){const cx=p.reduce((a,v)=>a+v[0],0)/p.length,cz=p.reduce((a,v)=>a+v[1],0)/p.length;nx=qx-cx;nz=qz-cz;}const length=Math.hypot(nx,nz)||1;return {x:nx/length,z:nz/length,depth:inside?r+distance:r-distance};
}
export class CollisionWorld{
 constructor(){this.shapes=[];this.hash=new Map();this.dirty=true;}
 add(shape){shape.active=true;shape.yMin??=-Infinity;shape.yMax??=Infinity;if(shape.type==='circle')shape.bounds=[shape.x-shape.r,shape.z-shape.r,shape.x+shape.r,shape.z+shape.r];else{shape.type='polygon';shape.bounds=[Math.min(...shape.points.map(p=>p[0])),Math.min(...shape.points.map(p=>p[1])),Math.max(...shape.points.map(p=>p[0])),Math.max(...shape.points.map(p=>p[1]))];}this.shapes.push(shape);this.dirty=true;return shape;}
 circle(x,z,r,yMin,yMax,id){return this.add({type:'circle',x,z,r,yMin,yMax,id});}
 box(x,z,w,d,yaw,yMin,yMax,id){return this.add({points:boxPolygon(x,z,w,d,yaw),yMin,yMax,id});}
 remove(id){let removed=false;this.shapes=this.shapes.filter(s=>{if(s.id!==id)return true;s.active=false;removed=true;return false;});if(removed)this.dirty=true;}
 index(){this.hash.clear();for(const s of this.shapes){if(!s.active)continue;const [a,b,c,d]=s.bounds;for(let x=Math.floor((a-.65)/12);x<=Math.floor((c+.65)/12);x++)for(let z=Math.floor((b-.65)/12);z<=Math.floor((d+.65)/12);z++){const key=x+'|'+z,list=this.hash.get(key)||[];list.push(s);this.hash.set(key,list);}}this.dirty=false;}
 near(x,z){if(this.dirty)this.index();return this.hash.get(Math.floor(x/12)+'|'+Math.floor(z/12))||[];}
 contact(s,x,z,r,foot,height){if(!s.active||foot>=s.yMax-.015||foot+height<=s.yMin+.015||s.walkableTop&&s.yMax-foot<=.42)return null;if(s.type==='circle'){const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz),depth=r+s.r-d;return depth>1e-7?{x:d>1e-7?dx/d:1,z:d>1e-7?dz/d:0,depth}:null;}return circlePolygonContact(x,z,r,s.points);}
 blocked(x,z,r=.34,foot=0,height=1.9){return this.near(x,z).some(s=>this.contact(s,x,z,r,foot,height));}
 move(x,z,dx,dz,foot,height=1.9,r=.34,allowed=()=>true){
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));for(let n=0;n<steps;n++){const ox=x,oz=z;let nx=x+dx/steps,nz=z+dz/steps;for(let pass=0;pass<4;pass++){let hit=false;for(const s of this.near(nx,nz)){const c=this.contact(s,nx,nz,r,foot,height);if(c){nx+=c.x*(c.depth+1e-5);nz+=c.z*(c.depth+1e-5);hit=true;}}if(!hit)break;}if(allowed(nx,nz)){x=nx;z=nz;}else if(allowed(nx,oz)&&!this.blocked(nx,oz,r,foot,height)){x=nx;}else if(allowed(ox,nz)&&!this.blocked(ox,nz,r,foot,height)){z=nz;}}
  return {x,z};
 }
}
