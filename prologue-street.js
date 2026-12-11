import * as T from './assets/three.module.js';

// Each facade faces the lane. The dry indoor scene and the playable
// destination stay separate from these rainy street meshes.
export function buildRainyLane(shop,street) {
  const box=(...args)=>shop.box(...args);
  const wood=shop.darkWood,brick=shop.brick;
  const stone=new T.MeshStandardMaterial({color:'#636b70',map:shop.texture('stone-diff.jpg',true),normalMap:shop.texture('stone-normal.jpg'),normalScale:new T.Vector2(.47,.47),roughness:.83});
  const roof=shop.surface('environment/terracotta','#576373');
  const iron=new T.MeshStandardMaterial({color:'#262d30',metalness:.54,roughness:.61});
  const clay=new T.MeshStandardMaterial({color:'#6f594b',roughness:.88});
  const panes=['#696657','#95583a','#7f6a4d'].map((color,index)=>new T.MeshStandardMaterial({
    color,emissive:index===1?'#e49545':'#b4a07a',emissiveIntensity:[.12,.62,.27][index],roughness:.73
  }));
  function windowAt(parent,x,y,w,h,variant) {
    box(w+.18,h+.18,.12,x,y,.005,stone,parent);
    box(w,h,.10,x,y,.071,wood,parent);
    for(const side of [-1,1]) for(const level of [-1,1]){
      box(w*.45,h*.44,.027,x+side*w*.251,y+level*h*.249,.135,panes[(variant+Number(level>0))%panes.length],parent);
    }
    box(.036,h+.04,.031,x,y,.156,wood,parent);
    box(w+.04,.037,.031,x,y,.156,wood,parent);
    box(w+.25,.083,.23,x,y-h/2-.078,.092,stone,parent);
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const facade=new T.Group(),width=3.65+(i*3%5)*.24,height=4.2+(i*17%7)*.33;
    facade.position.set(side*(2.18+Math.sin(i*.89+side)*.27),-.045,-7.2-i*4.4);
    facade.rotation.y=-side*Math.PI/2;
    street.add(facade);
    const wall=i%3===0?brick:shop.lime;
    box(width,height,2.4,0,height/2,-1.15,wall,facade);
    box(width+.11,.39,.19,0,.19,.075,stone,facade);
    box(width+.08,.13,.20,0,2.16,.079,wood,facade);
    box(width+.19,.15,.22,0,height-.15,.08,wood,facade);
    box(width+.14,.12,.17,0,height-.31,.06,stone,facade);
    for(const edge of [-1,1]){
      for(let j=0;j<7;j++){
        box(.20+(j%2)*.10,.23,.145,edge*(width/2-.14),.54+j*.48,.049,stone,facade);
      }
    }
    const slope=box(width+.31,.19,2.67,0,height+.16,-1.22,roof,facade);
    slope.rotation.x=.22+(i%2)*.13;
    if(i%2===0)box(.38,.80,.41,.76,height+.56,-.92,brick,facade);
    const doorX=i%2===0?-.92:.64;
    box(.99,1.98,.16,doorX,1.01,.091,stone,facade);
    box(.83,1.79,.154,doorX,.96,.145,wood,facade);
    for(const rail of [.31,1.43])box(.80,.073,.042,doorX,rail,.247,iron,facade);
    box(.81,.106,.23,doorX,.074,.213,stone,facade);
    for(let j=0;j<2;j++)windowAt(facade,(j*2-1)*width*.24,3.10+(i%2)*.19,.67,.91,(i+j+3)%3);
    windowAt(facade,-doorX*.83,1.38,.67,.72,(i+2)%3);
    if(i===1||i===3){
      const lantern=new T.Group();lantern.position.set(doorX+.66,2.03,.30);facade.add(lantern);
      box(.05,.05,.33,0,.28,-.12,iron,lantern);
      shop.mesh(new T.CylinderGeometry(.013,.094,.084,6),iron,0,.185,0,lantern);
      box(.113,.145,.116,0,.076,0,panes[1],lantern);
      box(.147,.028,.147,0,-.013,0,iron,lantern);
      for(const x of [-.060,.060])for(const z of [-.061,.061])box(.013,.17,.013,x,.074,z,iron,lantern);
      const glow=new T.PointLight('#f0a055',5.5,4.8,2);glow.position.set(0,.044,.11);lantern.add(glow);
    }
    if(i===0||i===2){
      const sill=shop.mesh(new T.CylinderGeometry(.144,.098,.21,12),clay,.68,.125,.32,facade);
      sill.rotation.y=i*.6;
      box(.33,.10,.26,-.46,.092,.41,wood,facade);
    }
  }
  const corner=new T.Group();corner.position.set(.9,0,-27.9);street.add(corner);
  box(11,5.1,2.2,0,2.55,-.7,brick,corner);
  box(11.25,.23,2.56,0,5.06,-.55,roof,corner);
  for(const x of [-3.1,-.9,1.6,4])windowAt(corner,x,3.23,.71,.98,1);
  box(1.7,2.38,.16,-.87,1.19,.53,wood,corner);
  box(1.9,.13,.27,-.87,2.32,.55,stone,corner);

  const wet=new T.MeshStandardMaterial({color:'#536c84',roughness:.29,metalness:.20,transparent:true,opacity:.30,depthWrite:false,envMapIntensity:1});
  for(let i=0;i<8;i++){
    const puddle=shop.mesh(new T.CircleGeometry(.45+(i%3)*.10,21),wet,Math.sin(i*31)*1.6,-.047,-6-i*2.15,street);
    puddle.rotation.x=-Math.PI/2;puddle.scale.set(1,.79+(i%4)*.26,1);puddle.receiveShadow=false;
  }
}
