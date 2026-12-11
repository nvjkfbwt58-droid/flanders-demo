import * as T from './assets/three.module.js';

import {createLanternGlow} from './lantern-glow.js';

export class TravelerLantern{
 constructor(player,hand,hips){
  this.player=player;
  this.hand=hand;
  this.hips=hips;
  this.grip=new T.Vector3();
  this.beltOffset=new T.Vector3(.26,-.09,-.03);
  this.group=new T.Group();
  player.add(this.group);

  const frame=new T.MeshStandardMaterial({color:'#573a24',metalness:.48,roughness:.52});
  const brass=new T.MeshStandardMaterial({color:'#ae7f4e',metalness:.55,roughness:.36});
  const glass=new T.MeshPhysicalMaterial({color:'#e7b782',opacity:.18,transparent:true,roughness:.28,metalness:.15,depthWrite:false});
  const add=(geometry,material,y)=>{
   const mesh=new T.Mesh(geometry,material);
   mesh.position.y=y;
   this.group.add(mesh);
   return mesh;
  };

  add(new T.TorusGeometry(.042,.008,8,20),brass,-.014);
  add(new T.CylinderGeometry(.021,.072,.042,12),frame,-.073);
  add(new T.CylinderGeometry(.074,.074,.011,12),brass,-.098);
  add(new T.CylinderGeometry(.066,.075,.023,12),frame,-.252);
  add(new T.CylinderGeometry(.076,.076,.008,12),brass,-.238);
  const strut=new T.CylinderGeometry(.0055,.0065,.14,6);
  for(let i=0;i<6;i++){
   const angle=i*Math.PI/3;
   const mesh=add(strut,brass,-.17);
   mesh.position.x=Math.cos(angle)*.066;
   mesh.position.z=Math.sin(angle)*.066;
  }
  add(new T.CylinderGeometry(.061,.061,.139,16,1,true),glass,-.168).renderOrder=3;
  add(new T.CylinderGeometry(.028,.036,.024,10),frame,-.224);

  this.glow={value:1};
  this.clock={value:0};
  const glow=createLanternGlow({
   width:.081,height:.106,haloWidth:.46,haloHeight:.43,clock:this.clock,glow:this.glow
  });
  glow.position.y=-.167;
  this.group.add(glow);
  this.light=new T.PointLight('#ffc58c',1.7,4,2);
  this.light.position.set(.029,-.165,.028);
  this.group.add(this.light);
  this.update(0);
 }

 update(time,stowed=false){
  if(stowed&&this.hips){
   this.hips.getWorldPosition(this.grip);
   this.player.worldToLocal(this.grip);
   this.group.position.copy(this.grip).add(this.beltOffset);
  }else if(this.hand){
   this.hand.getWorldPosition(this.grip);
   this.group.position.copy(this.player.worldToLocal(this.grip));
   this.group.position.x+=Math.sign(this.grip.x)*.04;
  }else this.group.position.set(.32,1.12,.08);
  this.group.rotation.z=Math.sin(time*3.2)*.09;
  this.clock.value=time;
  this.glow.value=1+Math.sin(time*6.4)*.044+Math.sin(time*11.3)*.025;
  this.light.intensity=1.7*this.glow.value;
 }
}
