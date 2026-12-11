import * as T from './assets/three.module.js';

export function createTraveler(materials){
  const {cloth,leather,skin,dark,hair}=materials,root=new T.Group();
  const add=(geo,mat,x,y,z,parent=root)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const torso=new T.Group();torso.position.y=.95;root.add(torso);
  const chest=add(new T.CapsuleGeometry(.285,.35,10,24),cloth,0,.35,0,torso);chest.scale.z=.75;
  add(new T.CylinderGeometry(.28,.33,.28,24),cloth,0,-.08,0,torso);
  add(new T.CylinderGeometry(.285,.295,.09,24),leather,0,.02,0,torso);
  const neck=add(new T.CylinderGeometry(.09,.12,.16,20),skin,0,.73,0,torso);
  const head=new T.Group();head.position.set(0,.89,0);torso.add(head);
  const face=add(new T.SphereGeometry(.22,32,24),skin,0,.02,.015,head);face.scale.set(.88,1.2,.92);
  add(new T.SphereGeometry(.053,16,12),skin,0,.005,.213,head).scale.set(.65,.9,.75);
  for(const sign of [-1,1]){add(new T.SphereGeometry(.043,14,10),skin,sign*.197,.02,0,head).scale.set(.6,1.2,.7);const eye=add(new T.SphereGeometry(.026,14,10),dark,sign*.078,.067,.197,head);eye.scale.y=.6;}
  const scalp=add(new T.SphereGeometry(.23,32,20,0,Math.PI*2,0,Math.PI*.62),hair,0,.075,0,head);scalp.scale.set(.93,1.03,1.02);
  for(let i=0;i<12;i++){const tuft=add(new T.CapsuleGeometry(.025,.07,4,8),hair,Math.sin(i*2.4)*.14,.245+Math.sin(i)*.018,Math.cos(i*2.4)*.12,head);tuft.rotation.z=Math.sin(i)*.5;}
  const legs=[],knees=[],feet=[],arms=[],elbows=[];
  for(const sign of [-1,1]){
    const leg=new T.Group();leg.position.set(sign*.145,.88,0);root.add(leg);legs.push(leg);
    add(new T.CapsuleGeometry(.112,.21,8,16),dark,0,-.2,0,leg);
    const knee=new T.Group();knee.position.y=-.4;leg.add(knee);knees.push(knee);
    add(new T.CapsuleGeometry(.095,.19,8,16),dark,0,-.17,0,knee);
    const foot=new T.Group();foot.position.set(0,-.35,0);knee.add(foot);feet.push(foot);
    add(new T.CapsuleGeometry(.105,.16,8,16),leather,0,.09,0,foot);
    const sole=add(new T.CapsuleGeometry(.105,.15,8,18),leather,0,-.025,.08,foot);sole.rotation.x=Math.PI/2;sole.scale.y=.7;
    const arm=new T.Group();arm.position.set(sign*.32,.61,0);arm.rotation.z=sign*.12;torso.add(arm);arms.push(arm);
    add(new T.CapsuleGeometry(.105,.19,8,18),cloth,sign*.015,-.17,0,arm);
    const elbow=new T.Group();elbow.position.set(sign*.02,-.34,0);arm.add(elbow);elbows.push(elbow);
    add(new T.CapsuleGeometry(.081,.15,8,16),cloth,0,-.15,0,elbow);
    add(new T.CylinderGeometry(.081,.087,.065,16),leather,0,-.275,0,elbow);
    const palm=add(new T.SphereGeometry(.075,18,14),skin,0,-.35,.015,elbow);palm.scale.set(.75,1.1,.5);
    for(let f=0;f<4;f++)add(new T.CapsuleGeometry(.014,.045,4,7),skin,(f-1.5)*.024,-.417,.017,elbow);
  }
  const rows=24,cols=30,vertices=[],uvs=[],indices=[];
  for(let j=0;j<=rows;j++){const v=j/rows;for(let i=0;i<=cols;i++){const u=i/cols,a=.12*Math.PI+u*.76*Math.PI,r=.43+v*.09;vertices.push(Math.cos(a)*r,.72-v*.84+Math.sin(u*12)*v*.02,-.12-Math.sin(a)*(.2+v*.18));uvs.push(u,v);if(i<cols&&j<rows){const n=j*(cols+1)+i;indices.push(n,n+1,n+cols+1,n+1,n+cols+2,n+cols+1);}}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();const capeMat=cloth.clone();capeMat.side=T.DoubleSide;const cape=add(geo,capeMat,0,0,0,torso);
  const bag=add(new T.CapsuleGeometry(.17,.13,8,20),leather,.33,-.03,.04,torso);bag.scale.z=.52;
  const strap=add(new T.BoxGeometry(.055,.89,.025),leather,0,.34,.23,torso);strap.rotation.z=-.45;
  const bedroll=add(new T.CylinderGeometry(.115,.115,.55,20),cloth,0,.47,-.4,torso);bedroll.rotation.z=Math.PI/2;
  for(const sign of [-1,1]){const tie=add(new T.TorusGeometry(.118,.012,6,24),leather,sign*.18,.47,-.4,torso);tie.rotation.y=Math.PI/2;}
  return {root,torso,head,legs,knees,feet,arms,elbows,cape,capeBase:new Float32Array(vertices),phase:0,landing:0,wasAirborne:false};
}

export function animateTraveler(rig,dt,{moving,running,airborne,verticalVelocity,time}){
  rig.movement=T.MathUtils.lerp(rig.movement||0,moving?1:0,1-Math.exp(-dt*12));rig.phase+=dt*(1+(running?17:11)*rig.movement);
  if(rig.wasAirborne&&!airborne)rig.landing=.18;rig.wasAirborne=airborne;rig.landing=Math.max(0,rig.landing-dt);
  const landing=rig.landing/.18,amount=rig.movement,amplitude=running?.9:.7;
  rig.root.position.y=(moving?Math.abs(Math.sin(rig.phase*2))*.035:0)-landing*.08;
  rig.torso.rotation.x=moving?(running?.24:.12):0;rig.torso.rotation.y=moving?Math.sin(rig.phase)*.055:0;rig.head.rotation.x=-rig.torso.rotation.x*.6;
  for(let i=0;i<2;i++){
    const wave=Math.sin(rig.phase+i*Math.PI);
    rig.legs[i].rotation.x=airborne?-.55:wave*amplitude*amount-landing*.2;
    rig.knees[i].rotation.x=airborne?.95:Math.max(0,-wave)*1.05*amount+landing*.6;
    rig.feet[i].rotation.x=airborne?-.18:-rig.knees[i].rotation.x*.45-wave*.12*amount;
    rig.arms[i].rotation.x=airborne?-.65:-wave*(running?.78:.58)*amount;
    rig.arms[i].rotation.z=(i===0?-1:1)*(airborne?.32:.1);
    rig.elbows[i].rotation.x=airborne?-.4:-(running?.9:.52)*amount;
  }
  const p=rig.cape.geometry.attributes.position;
  for(let i=0;i<p.count;i++){const y=rig.capeBase[i*3+1],fall=Math.max(0,(.72-y)/1.05);p.setZ(i,rig.capeBase[i*3+2]-fall*fall*(moving?(running?.27:.17):0)+Math.sin(time*3.5+rig.capeBase[i*3]*9)*fall*fall*.045);}
  rig.cape.geometry.computeVertexNormals();
}
