import * as T from './assets/three.module.js';

const rng = seed => () => {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
};

function tube(points,radius) {
  const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
  return new T.TubeGeometry(curve,Math.max(8,points.length*4),radius,7,false);
}

function bookSpines(scene) {
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=512;
  const c=canvas.getContext('2d'),random=rng(1832);
  const pairs=[['#623237','#a78451'],['#303d3b','#ba9e72'],['#69523b','#bfa37b'],['#4a3733','#a87c55'],['#36434b','#999377'],['#594434','#b49a7b'],['#33393a','#9d8a57'],['#754535','#ac9668']];
  const titles=['МАЯКИ','ТРАКТЫ','ПЕЧАТИ','АТЛАС','ОГНИ','ПУТИ','ЗАПИСИ','ЛЕТА'];
  for(let i=0;i<8;i++){
    const [leather,gilt]=pairs[i],x=i*128;
    const edge=c.createLinearGradient(x,0,x+128,0);
    edge.addColorStop(0,'#1d1919');edge.addColorStop(.26,leather);
    edge.addColorStop(.76,leather);edge.addColorStop(1,'#231b19');
    c.fillStyle=edge;c.fillRect(x,0,128,512);
    for(let n=0;n<3300;n++){
      c.fillStyle=n%4?'#0c090913':'#edd7b526';
      c.fillRect(x+random()*126,random()*512,random()*2+.3,random()*4+.4);
    }
    c.strokeStyle=gilt;c.fillStyle=gilt;c.lineWidth=1.6;
    for(const y of [26,88,425,482]){
      c.fillRect(x+11,y,106,2);
      c.fillRect(x+15,y+7,98,1);
    }
    c.strokeRect(x+12,107,104,197);
    c.strokeRect(x+19,114,90,183);
    c.textAlign='center';c.font='bold 17px Georgia';
    c.fillText(titles[i],x+64,151,84);
    c.font='italic 20px Georgia';c.fillText(String(i%4+1),x+64,180);
    c.beginPath();c.arc(x+64,241,16,0,Math.PI*2);c.stroke();
    if(i%2===0){
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        c.beginPath();c.moveTo(x+64+11*Math.cos(a),241+11*Math.sin(a));
        c.lineTo(x+64+21*Math.cos(a),241+21*Math.sin(a));c.stroke();
      }
    }
    c.fillStyle='#24201e38';c.fillRect(x,493,128,19);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  scene.textures.set('book-spines',map);
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0018,roughness:.88});
}

function pageMaterial(scene) {
  const cached=scene.textures.get('book-pages');
  if(cached)return new T.MeshStandardMaterial({map:cached,bumpMap:cached,bumpScale:.0025,roughness:.99});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d'),random=rng(49);
  c.fillStyle='#b8a47f';c.fillRect(0,0,256,256);
  for(let y=0;y<256;y+=2){
    c.globalAlpha=.16+random()*.46;
    c.fillStyle=y%6===0?'#ead9af':'#58442f';
    c.fillRect(0,y,256,1);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  scene.textures.set('book-pages',map);
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0025,roughness:.99});
}

export function buildReadingShelf(scene) {
  const spine=bookSpines(scene),pages=pageMaterial(scene),random=rng(404);
  const leather=scene.texture('leather-diff.jpg',true),grain=scene.texture('leather-normal.jpg');
  const covers=['#684237','#443e36','#756146','#483535','#3c4a4b'].map(color=>new T.MeshStandardMaterial({color,map:leather,normalMap:grain,roughness:.9}));
  const addBook=(parent,depth,height,width,style)=>{
    scene.mesh(new T.BoxGeometry(depth*.90,height*.946,width*.82),pages,-.01,0,0,parent);
    for(const z of [-width*.464,width*.464]){
      scene.mesh(new T.BoxGeometry(depth,height,width*.072),covers[style%5],0,0,z,parent);
    }
    const geo=new T.PlaneGeometry(width,height,6,1);
    const p=geo.attributes.position,uv=geo.attributes.uv;
    for(let j=0;j<p.count;j++){
      const u=uv.getX(j);
      p.setZ(j,.009*Math.sin(u*Math.PI));
      uv.setX(j,(style+.018+.964*u)/8);
    }
    geo.computeVertexNormals();
    scene.mesh(geo,spine,depth/2-.009,0,0,parent).rotation.y=Math.PI/2;
  };
  for (const [shelf,y] of [.72,1.35,2.0,2.66].entries()) {
    scene.box(.7,.12,3.05,-3.95,y,-.6,scene.wood);
    let z=-2.03;
    for(let i=0;i<15&&z<.72;i++){
      const depth=.26+random()*.12,height=.23+random()*.24,width=.073+random()*.10,gap=i%6===4?.13:.018;
      const group=new T.Group();
      group.position.set(-3.90+random()*.12,y+.062+height/2,z+width/2);
      group.rotation.x=i%6===4?.24:(random()-.5)*.11;
      group.rotation.y=(random()-.5)*.16;
      scene.scene.add(group);
      addBook(group,depth,height,width,(i*3+shelf)%8);
      z+=width+gap;
    }
    if(shelf<3){
      for(let i=0;i<3;i++){
        const group=new T.Group();
        group.position.set(-3.93+i*.017,y+.10+i*.066,.65);
        group.rotation.set(Math.PI/2,(i-1)*.23,0);
        scene.scene.add(group);
        addBook(group,.32,.40,.062,(i+shelf+2)%8);
      }
    }
  }
}

export function buildDeskObjects(scene) {
  const ceramic=new T.MeshPhysicalMaterial({color:'#293e44',metalness:.09,roughness:.27,clearcoat:.61,clearcoatRoughness:.22});
  const profile=[[0,0],[.051,0],[.061,.012],[.060,.047],[.048,.068],[.029,.073],[.031,.089],[.034,.095],[.019,.096]].map(([r,y])=>new T.Vector2(r,y));
  scene.mesh(new T.LatheGeometry(profile,24),ceramic,-1.69,1.017,.11);
  const indiaInk=new T.MeshStandardMaterial({color:'#110d0b',roughness:.17});
  scene.mesh(new T.CircleGeometry(.019,20),indiaInk,-1.69,1.105,.11).rotation.x=-Math.PI/2;

  const quill=new T.Group();
  quill.position.set(-1.69,1.102,.11);
  quill.rotation.z=-.66;
  quill.rotation.y=-.54;
  scene.scene.add(quill);
  const rachis=new T.MeshStandardMaterial({color:'#b8a17e',roughness:.82});
  scene.mesh(tube([[0,0,0],[0,.105,0],[.012,.23,-.023],[.055,.33,-.065]],.0028),rachis,0,0,0,quill);
  const points=[],indices=[];
  for(let i=0;i<36;i++){
    const u=i/35,centerX=.056*u*u,centerY=.066+.264*u,centerZ=-.063*u*u;
    const width=Math.pow(Math.sin(Math.PI*u),.85)*(.032+.007*Math.sin(u*19));
    const j=points.length/3;
    points.push(centerX-width,centerY+.018,centerZ-.007,centerX,centerY,centerZ,centerX+width*.73,centerY+.011,centerZ-.005);
    if(i>0)indices.push(j-3,j,j-2,j,j+1,j-2,j-2,j+1,j-1,j+1,j+2,j-1);
  }
  const feather=new T.BufferGeometry();
  feather.setAttribute('position',new T.Float32BufferAttribute(points,3));
  feather.setIndex(indices);feather.computeVertexNormals();
  const fiber=new T.MeshStandardMaterial({color:'#887a62',side:T.DoubleSide,roughness:1});
  scene.mesh(feather,fiber,0,0,0,quill);
  const lines=[];
  for(let i=1;i<34;i++){
    const a=points.slice(i*9,i*9+9);
    lines.push(a[0],a[1],a[2]+.0007,a[3],a[4],a[5]+.0007,a[3],a[4],a[5]+.0007,a[6],a[7],a[8]+.0007);
  }
  const veins=new T.BufferGeometry();
  veins.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  quill.add(new T.LineSegments(veins,new T.LineBasicMaterial({color:'#a69b83',transparent:true,opacity:.58})));
}

export function buildWallChart(scene) {
  const x=-2.73,y=2.28,z=-3.63;
  scene.box(1.47,1.02,.083,x,y,z,scene.darkWood);
  for(const side of [-1,1]){
    scene.box(1.48,.055,.061,x,y+side*.506,z+.04,scene.wood);
    scene.box(.055,.988,.061,x+side*.717,y,z+.04,scene.wood);
  }
  const canvas=document.createElement('canvas');
  canvas.width=672;canvas.height=456;
  const c=canvas.getContext('2d'),random=rng(618);
  const paper=c.createRadialGradient(296,182,17,312,202,413);
  paper.addColorStop(0,'#e1c897');paper.addColorStop(.63,'#bba477');paper.addColorStop(1,'#776142');
  c.fillStyle=paper;c.fillRect(0,0,672,456);
  for(let i=0;i<19000;i++){
    c.fillStyle=i%4?'#31251717':'#d7c6a93c';c.fillRect(672*random(),456*random(),.7+random()*3,1);
  }
  c.strokeStyle='#6b604ca0';c.lineWidth=1;
  c.strokeRect(17,17,638,422);c.strokeRect(22,22,628,412);
  for(let i=0;i<13;i++){
    c.beginPath();
    for(let x=28;x<644;x+=7){
      const y=43+i*28+14*Math.sin(x*.013+i*.41)+8*Math.sin(x*.030+i*.66);
      if(x===28)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.stroke();
  }
  c.strokeStyle='#686e6177';c.lineWidth=7;
  c.beginPath();c.moveTo(238,29);c.bezierCurveTo(150,146,416,164,373,256);c.bezierCurveTo(348,314,455,335,451,426);c.stroke();
  c.strokeStyle='#783e31';c.lineWidth=3;c.setLineDash([6,6]);
  c.beginPath();c.moveTo(71,340);c.bezierCurveTo(182,238,188,298,275,232);c.bezierCurveTo(366,144,412,177,524,105);c.stroke();c.setLineDash([]);
  c.strokeStyle='#6c4331';c.fillStyle='#956b46';
  for(const [x,y] of [[71,340],[275,232],[524,105]]){
    c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill();c.stroke();
  }
  c.beginPath();c.arc(557,333,45,0,Math.PI*2);c.stroke();
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    c.beginPath();c.moveTo(557,333);c.lineTo(557+39*Math.cos(angle),333+39*Math.sin(angle));c.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  scene.textures.set('wall-chart',map);
  scene.mesh(new T.PlaneGeometry(1.35,.90),new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0015,color:'#cdbb9e',roughness:1}),x,y,z+.048);
  for(const dx of [-.638,.638])for(const dy of [-.418,.418]){
    scene.mesh(new T.SphereGeometry(.009,10,7),scene.metal,x+dx,y+dy,z+.058);
  }
}

export function buildBottleShelf(scene) {
  const colours=['#243c3c','#444924','#563e2b','#243447','#514a34'];
  const cork=scene.shopSurface('oak','#bea173',.35,.93);
  const paper=pageMaterial(scene),seal=new T.MeshStandardMaterial({color:'#694c37',roughness:.92});
  for(let i=0;i<5;i++){
    const x=2.53+i*.29,z=-2.77-(i%2)*.16,scale=.84+(i%3)*.14;
    const group=new T.Group();
    group.position.set(x,1.175,z);
    group.scale.setScalar(scale);
    scene.scene.add(group);
    const silhouette=[[.055,0],[.069,.012],[.073,.048],[.069,.157],[.058,.201],[.029,.228],[.029,.296],[.035,.308],[.035,.319],[.023,.323]].map(([r,y])=>new T.Vector2(r,y));
    const glass=new T.MeshPhysicalMaterial({color:colours[i],metalness:.11,roughness:.24+(i%2)*.07,clearcoat:.77,clearcoatRoughness:.24});
    scene.mesh(new T.LatheGeometry(silhouette,20),glass,0,0,0,group);
    scene.mesh(new T.CylinderGeometry(.023,.024,.042,12),cork,0,.331,0,group);
    const label=scene.mesh(new T.CylinderGeometry(.0695,.072,.054,12,1,true,-.48,.98),paper,0,.121,0,group);
    label.rotation.y=(i-2)*.19;
    scene.mesh(new T.CircleGeometry(.011,14),seal,0,.12,.071,group);
  }
}

export function buildGlovedGrip(scene,lantern) {
  const grip=new T.Group();
  grip.position.set(.033,.39,.025);
  grip.scale.set(.88,.94,.88);
  lantern.add(grip);
  const cloth=new T.MeshStandardMaterial({color:'#4c5043',map:scene.texture('cloth-diff.jpg',true),normalMap:scene.texture('cloth-normal.jpg'),normalScale:new T.Vector2(.47,.47),roughness:.96});
  const leather=new T.MeshStandardMaterial({color:'#4d3728',map:scene.texture('leather-diff.jpg',true),normalMap:scene.texture('leather-normal.jpg'),normalScale:new T.Vector2(.72,.72),roughness:.85});
  const seam=new T.MeshStandardMaterial({color:'#a68a62',roughness:.93});
  const wrist=new T.Vector3(.053,-.045,.061),elbow=new T.Vector3(.31,-.59,.48),axis=elbow.clone().sub(wrist);
  const u=new T.Vector3(1,0,0).cross(axis).normalize(),v=axis.clone().normalize().cross(u);
  const coords=[],uvs=[],indices=[],around=28,along=16;
  const sleevePoint=(t,a)=>{
    const folds=(Math.sin(a*7+t*16)*.005+Math.sin(a*3-t*21)*.006+Math.sin(t*46+a*2)*.002)*T.MathUtils.smoothstep(t,.025,.135);
    const r=T.MathUtils.lerp(.056,.123,t)+folds;
    return wrist.clone().addScaledVector(axis,t).addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*.88*Math.sin(a));
  };
  for(let j=0;j<=along;j++)for(let i=0;i<=around;i++){
    const t=j/along,a=i/around*Math.PI*2;
    coords.push(...sleevePoint(t,a));uvs.push(i/around*2,t*2);
    if(j&&i){
      const k=j*(around+1)+i;
      indices.push(k-around-2,k-around-1,k-1,k-1,k-around-1,k);
    }
  }
  const sleeve=new T.BufferGeometry();
  sleeve.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  sleeve.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));sleeve.setIndex(indices);sleeve.computeVertexNormals();
  cloth.side=T.DoubleSide;
  scene.mesh(sleeve,cloth,0,0,0,grip);
  const band=scene.mesh(new T.CylinderGeometry(.056,.067,.057,24,1,true),leather,wrist.x,wrist.y,wrist.z,grip);
  leather.side=T.DoubleSide;
  band.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize().negate());
  const cuffLine=Array.from({length:28},(_,i)=>sleevePoint(.032,i/27*Math.PI*2).toArray());
  scene.mesh(tube(cuffLine,.0017),seam,0,0,0,grip);
  const palm=scene.mesh(new T.SphereGeometry(1,20,16),leather,.031,.004,.025,grip);
  palm.scale.set(.054,.034,.039);
  palm.rotation.z=-.32;
  // Separated fingers curl around the metal ring in depth.
  for(let i=0;i<4;i++){
    const x=-.041+i*.020,y=.018+(i%3)*.004;
    scene.mesh(tube([[x,.006,.040],[x-.003,y,.012],[x-.002,y-.007,-.010],[x+.005,y-.024,-.014],[x+.008,y-.038,.002]],.0095-i*.0005),leather,0,0,0,grip);
  }
  scene.mesh(tube([[.068,-.014,.042],[.054,-.032,.024],[.038,-.038,.004],[.023,-.030,-.006]],.0125),leather,0,0,0,grip);
  const stitches=[];
  for(let i=0;i<12;i++){
    const t=.027+i*.008;
    stitches.push(...sleevePoint(t,.85),...sleevePoint(t+.003,.875));
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(stitches,3));
  grip.add(new T.LineSegments(geometry,new T.LineBasicMaterial({color:'#b09568'})));
  grip.visible=false;
  return grip;
}
