import {riverCenter,riverSurface} from './river-crossing.js';
import {riftContour,RIFT_REALM} from './rift-data.js';
const symbols={window:'☼',survey:'✧',npc:'●',mission:'◆',delivery:'◆',portal:'◉',relic:'✦',camp:'△'};
export function mountMap(canvas,world,{mini=false,onSelect}={}){
 const ctx=canvas.getContext('2d'),view={zoom:mini?3.0:1,x:0,z:0},hits=[];let pointer=null,mapping=null,lastFrame='';
 function draw(skipUnchanged=false){
  if(!world.realm)return;
  const d=world.getMapData(),rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const w=rect.width,h=rect.height,ratio=Math.min(devicePixelRatio,2);
  if(mini){
   const key=[w,h,ratio,d.player.x,d.player.z,d.player.yaw,d.explored.length,d.path.length,d.path.at(-1),d.tasks,d.accepted].join('|');
   if(skipUnchanged&&key===lastFrame)return;
   lastFrame=key;view.x=d.player.x;view.z=d.player.z;
  }
  const bw=Math.round(w*ratio),bh=Math.round(h*ratio);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);const palette=d.theme.map,R=d.realm.radius;const scale=Math.min(w,h)/(R*2+20)*view.zoom,point=(x,z)=>[w/2+(x-view.x)*scale,h/2+(z-view.z)*scale];mapping={w,h,scale,point};ctx.fillStyle=palette.water;ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(...point(0,0));ctx.scale(R*scale,R*.92*scale);ctx.beginPath();ctx.arc(0,0,.97,0,Math.PI*2);ctx.restore();ctx.fillStyle=palette.land;ctx.fill();ctx.save();ctx.clip();
  // Terrain contours are an ink layer; they remain subordinate to paths and landmarks.
  ctx.strokeStyle=d.realm.id==='ermak'?'#e3c18c42':'#d5cfad24';ctx.lineWidth=.7;for(let j=-8;j<=8;j++){ctx.beginPath();for(let i=-R;i<=R;i+=5){const z=j*20+Math.sin(i*.026+j*.7)*8+Math.sin(i*.067)*2,p=point(i,z);i===-R?ctx.moveTo(...p):ctx.lineTo(...p);}ctx.stroke();}
  const river=riverSurface(d.realm.id);
  if(river){ctx.strokeStyle=palette.water;ctx.lineWidth=river.halfWidth*2*scale;ctx.beginPath();for(let z=-R;z<=R;z+=3){const p=point(riverCenter(river,z),z);if(z===-R)ctx.moveTo(...p);else ctx.lineTo(...p);}ctx.stroke();}
  ctx.lineCap='round';ctx.lineJoin='round';for(const path of d.roads){ctx.strokeStyle=palette.road;ctx.lineWidth=mini?2:2.5;ctx.beginPath();path.forEach((p,i)=>i?ctx.lineTo(...point(...p)):ctx.moveTo(...point(...p)));ctx.stroke();}
  if(d.crossing){
   ctx.strokeStyle=d.theme.accent;ctx.lineWidth=mini?2.5:3.3;ctx.beginPath();
   ctx.moveTo(...point(...d.crossing[0]));ctx.lineTo(...point(...d.crossing[1]));ctx.stroke();
  }
  ctx.fillStyle=d.realm.id==='ivan'?'#244f6090':d.realm.id==='granat'?'#56264f90':'#183e3990';
  const dot=Math.max(1,1.4*scale);
  for(const tree of d.trees){const [x,y]=point(tree.x,tree.z);if(x<-dot||x>w+dot||y<-dot||y>h+dot)continue;ctx.beginPath();ctx.arc(x,y,dot,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle=palette.ink+'a0';
  for(const b of d.buildings){const p=point(b.x,b.z),pad=Math.hypot(b.w,b.d)*scale*.5;if(p[0]<-pad||p[0]>w+pad||p[1]<-pad||p[1]>h+pad)continue;ctx.save();ctx.translate(...p);ctx.rotate(-b.yaw);ctx.fillRect(-b.w/2*scale,-b.d/2*scale,b.w*scale,b.d*scale);ctx.restore();}
  const explored=new Set(d.explored),cell=R*2/25;
  const minCell=(center,size)=>Math.max(0,Math.floor((center-size/(2*scale)+R)/cell));
  const maxCell=(center,size)=>Math.min(25,1+Math.floor((center+size/(2*scale)+R)/cell));
  ctx.fillStyle='#07161b6a';for(let z=minCell(view.z,h);z<maxCell(view.z,h);z++)for(let x=minCell(view.x,w);x<maxCell(view.x,w);x++){if(explored.has(z*25+x))continue;const p=point(-R+x*cell,-R+z*cell);ctx.fillRect(p[0],p[1],cell*scale+.5,cell*scale+.5);}ctx.restore();
  if(d.realm.id===RIFT_REALM){
    ctx.save();ctx.lineWidth=mini?.75:1.1;
    const colors=['#e7a9d18c','#b7c9c888','#e7a9d17c'];
    for(const [i,[a,b]] of riftContour(d.realm).entries()){
      ctx.strokeStyle=colors[i];ctx.beginPath();ctx.moveTo(...point(...a));ctx.lineTo(...point(...b));ctx.stroke();
    }
    ctx.restore();
  }
  if(d.path.length){ctx.strokeStyle='#f5deb3';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(...point(d.player.x,d.player.z));d.path.forEach(p=>ctx.lineTo(...point(...p)));ctx.stroke();ctx.setLineDash([]);}
  hits.length=0;for(const o of d.objects){if(!o.mesh.visible)continue;const p=point(o.x,o.z);if(p[0]<-10||p[0]>w+10||p[1]<-10||p[1]>h+10)continue;const done=o.done,active=o.kind!=='mission'||world.usable(o);ctx.fillStyle=done?'#98baa4':active?d.theme.accent:'#b4b6b0';ctx.strokeStyle='#0c2528';ctx.lineWidth=3;ctx.font=(mini?'13':'19')+'px Manrope,Arial';ctx.textAlign='center';ctx.textBaseline='middle';const icon=done&&o.kind==='mission'?'✓':symbols[o.kind]||'·';ctx.strokeText(icon,...p);ctx.fillText(icon,...p);if(!mini&&['npc','portal','camp'].includes(o.kind)){ctx.font='12px Manrope,Arial';ctx.fillStyle=palette.ink;ctx.fillText(o.name,p[0],p[1]+18);}hits.push({o,x:p[0],y:p[1]});}
  const p=point(d.player.x,d.player.z);ctx.save();ctx.translate(...p);ctx.rotate(Math.PI-d.player.yaw);ctx.fillStyle='#fff5d8';ctx.strokeStyle='#102d35';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,6);ctx.lineTo(0,3);ctx.lineTo(-6,6);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore();ctx.fillStyle='#f5e6bb';ctx.textAlign='left';ctx.font='12px Manrope,Arial';ctx.fillText('N',12,16);ctx.fillRect(15,23,1,13);if(!mini){ctx.fillStyle=palette.ink;ctx.font='12px Manrope,Arial';ctx.textAlign='right';ctx.fillText(Math.round(65/scale)+' м',w-13,h-15);ctx.fillRect(w-87,h-10,65,1);} }
 function down(e){if(mini)return;pointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);}
 function move(e){if(!pointer||!mapping)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;view.x-=dx/mapping.scale;view.z-=dy/mapping.scale;pointer.x=e.clientX;pointer.y=e.clientY;if(Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)>6)pointer.moved=true;draw();}
 function up(e){if(!pointer||!mapping)return;const moved=pointer.moved;pointer=null;if(moved)return;const r=canvas.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,hit=hits.find(p=>Math.hypot(x-p.x,y-p.y)<18);if(hit)onSelect?.(hit.o);else onSelect?.({kind:'waypoint',name:'Отметка на карте',x:(x-mapping.w/2)/mapping.scale+view.x,z:(y-mapping.h/2)/mapping.scale+view.z});}
 function wheel(e){if(mini)return;e.preventDefault();view.zoom=Math.max(.8,Math.min(4,view.zoom*Math.exp(-e.deltaY*.001)));draw();}
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('wheel',wheel,{passive:false});draw();return {draw,dispose(){canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('wheel',wheel);}};
}
