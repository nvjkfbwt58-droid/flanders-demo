import * as T from './assets/three.module.js';

const TAU=Math.PI*2;
const vec=p=>new T.Vector3(...p);
function shape(points){const s=new T.Shape();points.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));s.closePath();return s;}
function seedShape(w=.13,h=.26){const s=new T.Shape();s.moveTo(0,-h*.5);s.bezierCurveTo(-w,-h*.1,-w*.7,h*.4,0,h*.5);s.bezierCurveTo(w*.7,h*.4,w,-h*.1,0,-h*.5);return s;}
function starShape(outer,inner,points=8){const vertices=[];for(let i=0;i<points*2;i++){const a=i/points*Math.PI+Math.PI/2,r=i%2?inner:outer;vertices.push([Math.cos(a)*r,Math.sin(a)*r]);}return shape(vertices);}

// Short sections share the full tube's normals/UVs. Each physical mesh has its
// own true bounds; a broad convex hull must never close an arch's open doorway.
function tubeSections(curve,radius,tubularSegments=72,radialSegments=12,pieces=10){
  const full=new T.TubeGeometry(curve,tubularSegments,radius,radialSegments,false),result=[];
  for(let n=0;n<pieces;n++){
    const first=Math.floor(n*tubularSegments/pieces),last=Math.floor((n+1)*tubularSegments/pieces),count=(last-first+1)*(radialSegments+1),geo=new T.BufferGeometry();
    for(const name of['position','normal','uv']){const a=full.attributes[name],offset=first*(radialSegments+1)*a.itemSize;geo.setAttribute(name,new T.Float32BufferAttribute(a.array.slice(offset,offset+count*a.itemSize),a.itemSize));}
    const indices=[];for(let j=0;j<last-first;j++)for(let k=0;k<radialSegments;k++){const a=j*(radialSegments+1)+k,b=a+radialSegments+1;indices.push(a,b,a+1,b,b+1,a+1);}geo.setIndex(indices);geo.computeBoundingBox();geo.computeBoundingSphere();result.push(geo);
  }
  full.dispose();return result;
}
function slicedCypress(){
  const rows=36,cols=20,positions=[],uv=[],indices=[];
  for(let j=0;j<=rows;j++){const t=j/rows,y=t*4.8,r=.065+Math.sin(Math.PI*Math.pow(t,.76))*.42*(1-t*.33),cx=-1.27+Math.sin(t*4.3)*.12,cz=-.22+Math.sin(t*5.1)*.06;
    for(let i=0;i<=cols;i++){const a=i/cols*TAU,lobe=1+.11*Math.sin(a*3+t*9)+.035*Math.sin(a*7-t*11);positions.push(cx+Math.cos(a)*r*lobe,y,cz+Math.sin(a)*r*lobe*.78);uv.push(i/cols,t*3.0);}
  }
  const full=new T.BufferGeometry();full.setAttribute('position',new T.Float32BufferAttribute(positions,3));full.setAttribute('uv',new T.Float32BufferAttribute(uv,2));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}full.setIndex(indices);full.computeVertexNormals();
  const pieces=[];for(let part=0;part<6;part++){const first=part*6,last=first+6,count=(last-first+1)*(cols+1),g=new T.BufferGeometry();for(const name of['position','normal','uv']){const a=full.attributes[name],offset=first*(cols+1)*a.itemSize;g.setAttribute(name,new T.Float32BufferAttribute(a.array.slice(offset,offset+count*a.itemSize),a.itemSize));}const ids=[];for(let j=0;j<6;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;ids.push(a,b,a+1,b,b+1,a+1);}g.setIndex(ids);pieces.push(g);}full.dispose();return pieces;
}

export function createRealmSignature(id,art){
  const group=new T.Group(),solids=[],pulses=[],animations=[];
  group.name='realm-signature-'+id;group.userData.skipHeight=true;group.userData.realmSignature=id;
  const paint=(name,colour,roughness)=>{const m=art.material(name).clone();if(colour)m.color.set(colour);if(roughness!==undefined)m.roughness=roughness;return m;};
  const stone=paint('stone','#bbc4bd',.77),wood=paint('timber','#aa9774',.73),gold=paint('gold','#d5b36f',.43),dark=paint('metal','#34454c',.64);
  const add=(geometry,material,x=0,y=0,z=0,parent=group,solid=false,name='')=>{const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);if(solid){mesh.userData.collider=true;solids.push(mesh);}return mesh;};
  const box=(w,h,d,m,x,y,z,solid=false,parent=group,name='')=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent,solid,name);
  const extrusion=(s,depth,m,x=0,y=0,z=0,solid=false,parent=group,bevel=.018,name='')=>add(new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.6,bevelSegments:2,curveSegments:16}),m,x,y,z,parent,solid,name);
  const beam=(a,b,width,m=wood,solid=false,parent=group)=>{const A=vec(a),B=vec(b),delta=B.clone().sub(A),mesh=box(width,delta.length(),width,m,...A.clone().add(B).multiplyScalar(.5).toArray(),solid,parent);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return mesh;};
  const path=(points,r,m,solid=false,parts=10,parent=group)=>{const curve=new T.CatmullRomCurve3(points.map(vec)),out=[];for(const geo of tubeSections(curve,r,Math.max(32,parts*6),12,parts))out.push(add(geo,m,0,0,0,parent,solid,'carved-curve-section'));return out;};
  const glow=(geometry,colour,x,y,z,intensity=1.25,parent=group)=>{const m=paint('gold',colour,.38);m.emissive=new T.Color(colour);m.emissiveIntensity=intensity;const obj=add(geometry,m,x,y,z,parent);pulses.push({material:m,base:intensity,phase:pulses.length*1.7});return obj;};
  const plinth=(points,height=.16,m=stone)=>{const slab=extrusion(shape(points),height,m,0,.035,0,true,group,.04,'stone-signature-footing');slab.rotation.x=-Math.PI/2;slab.userData.walkableTop=true;return slab;};
  const inlay=(points,z,m=gold,width=.012,parent=group)=>path(points.map(([x,y])=>[x,y,z]),width,m,false,Math.max(2,points.length-1),parent);

  if(id==='ivan'){
    const cobalt=paint('bark','#4d7591',.68),blueRidge=paint('stone','#6d99a8',.70),ochre=paint('lime','#d6b268',.66),ink=paint('stone','#2d4f6b',.74);
    plinth([[-2.05,-1.0],[-1.65,-1.25],[-.25,-1.17],[1.55,-.84],[1.92,-.2],[1.73,.80],[.55,1.10],[-1.43,.96],[-2.10,.35]],.17);
    for(const g of slicedCypress())add(g,cobalt,0,.20,0,group,true,'sculpted-cypress');
    // Raised, individual directional marks follow the form, rather than a flat mural.
    for(let j=0;j<8;j++){const a=j/8*TAU,points=[];for(let k=0;k<11;k++){const t=.10+k*.075,y=t*4.8,r=.075+Math.sin(Math.PI*Math.pow(t,.76))*.42*(1-t*.33),cx=-1.27+Math.sin(t*4.3)*.12,cz=-.22+Math.sin(t*5.1)*.06;points.push([cx+Math.cos(a+.20*Math.sin(t*6))*r,y+.20,cz+Math.sin(a+.20*Math.sin(t*6))*r*.80]);}path(points,.014,j%3===0?ochre:blueRidge,false,5);}
    const sweep=[[1.65,.20,.15],[1.83,1.12,.07],[1.66,2.15,-.04],[1.20,3.26,-.12],[.27,3.83,-.13],[-.44,3.75,-.10],[-.65,3.25,-.03],[-.31,2.95,.03],[.10,3.20,.08],[.03,3.48,.10]];
    path(sweep,.14,ochre,true,14);path(sweep.map(([x,y,z])=>[x+.035,y+.02,z+.15]),.026,ink,false,12);
    const halo=[];for(let j=0;j<=45;j++){const t=j/45,a=-1.1+t*TAU*1.32,r=.61-t*.36;halo.push([.45+Math.cos(a)*r,4.13+Math.sin(a)*r,.12]);}path(halo,.055,ochre,false,9);
    const star=glow(new T.ExtrudeGeometry(starShape(.27,.105,7),{depth:.055,bevelEnabled:true,bevelSize:.016,bevelThickness:.008,bevelSegments:2}), '#e3bd69',.47,4.16,.17,1.18);star.rotation.z=.15;star.userData.animated=true;
    const accent=glow(new T.SphereGeometry(.055,12,8),'#ffe0a1',.47,4.16,.24,1.4);
    const localLight=new T.PointLight('#e9c685',1.1,5.5,2);localLight.position.set(.4,3.8,.6);group.add(localLight);
    animations.push(t=>{star.rotation.z=.15+Math.sin(t*.15)*.018;});
  }else if(id==='granat'){
    const ivory=paint('lime','#e4d9bc',.59),rimStone=paint('stone','#aab9b6',.55),bronze=paint('gold','#c4a36b',.41),burgundy=paint('cloth','#8d3d57',.82),seedGold=paint('gold','#d6b475',.35);
    plinth([[-2.02,-.72],[-1.75,-1.18],[0,-1.43],[1.75,-1.18],[2.02,-.72],[2.02,.72],[1.55,1.12],[0,1.30],[-1.55,1.12],[-2.02,.72]],.15,rimStone);
    const floor=add(new T.CylinderGeometry(1.52,1.55,.13,64),rimStone,0,.24,0,group,true,'fountain-basin-floor');floor.scale.z=.76;floor.userData.walkableTop=true;
    // The rim is physically segmented, leaving the bowl's open interior empty.
    const profile=[new T.Vector2(1.48,.10),new T.Vector2(1.62,.10),new T.Vector2(1.85,.30),new T.Vector2(1.86,.51),new T.Vector2(1.67,.55),new T.Vector2(1.52,.33),new T.Vector2(1.48,.10)];
    for(let i=0;i<12;i++){const segment=add(new T.LatheGeometry(profile,8,i/12*TAU,TAU/12),rimStone,0,.18,0,group,true,'carved-basin-rim');segment.scale.z=.76;}
    const waterMat=new T.MeshPhysicalMaterial({color:'#2a5960',metalness:.12,roughness:.16,transparent:true,opacity:.76,clearcoat:.7,envMapIntensity:1.1});const water=add(new T.CircleGeometry(1.50,64),waterMat,0,.49,0);water.rotation.x=-Math.PI/2;water.scale.y=.76;water.castShadow=false;
    // Open ivory ribs make the pomegranate silhouette light and architectural.
    for(let j=0;j<7;j++){const a=j/7*TAU,points=[];for(let k=0;k<=8;k++){const t=k/8,r=.25+Math.sin(t*Math.PI)*.87;points.push([Math.cos(a)*r,.54+t*3.26,Math.sin(a)*r*.75]);}path(points,.076,j%2?wood:ivory,true,8);}
    const calyx=new T.Group();calyx.position.set(0,3.79,0);group.add(calyx);
    const petal=shape([[-.11,0],[-.24,.25],[-.29,.63],[-.14,.96],[0,1.09],[.14,.96],[.29,.63],[.24,.25],[.11,0]]);
    for(let j=0;j<5;j++){const arm=new T.Group();arm.rotation.y=j/5*TAU;calyx.add(arm);const m=extrusion(petal,.05,burgundy,0,0,.16,false,arm,.025);m.rotation.x=-.34;const edge=inlay([[-.10,.05],[-.18,.35],[-.16,.67],[0,1.02]],.225,bronze,.012,arm);}
    // Seed-shaped raised gold relief sits on the ribs, not on a red world overlay.
    for(let i=0;i<9;i++){const a=-Math.PI*.72+i/8*Math.PI*1.44,y=1.42+(i%3)*.43,r=.92,px=Math.cos(a)*r,pz=Math.sin(a)*r*.75;const seed=extrusion(seedShape(.10,.24),.045,seedGold,px,y,pz,false,group,.018);seed.lookAt(0,y+0.05,0);seed.rotateY(Math.PI);}
    for(const side of[-1,1]){const falling=path([[side*.62,2.63,.56],[side*.76,1.86,.58],[side*.90,.53,.60]],.015,waterMat,false,4);falling.forEach(m=>m.castShadow=false);}
    for(const side of[-1,1])glow(new T.SphereGeometry(.042,12,8),'#e5c794',side*.70,2.69,.57,1.25);
    const warmLight=new T.PointLight('#edcf9b',1.3,5,2);warmLight.position.set(0,2.5,.9);group.add(warmLight);animations.push(t=>{waterMat.opacity=.75+Math.sin(t*.9)*.025;});
  }else if(id==='shaman'){
    const carved=paint('timber','#9b8f70',.77),oldWood=paint('bark','#6d7663',.85),ink=paint('lime','#4c7a76',.80),ivory=paint('lime','#c5bea2',.75),amber=paint('gold','#c5a466',.43);
    for(const side of[-1,1]){
      const foot=box(.80,.30,.86,stone,side*1.55,.15,0,true,group,'gateway-stone-foot');foot.userData.walkableTop=true;
      const postShape=shape([[-.25,0],[.24,0],[.22,1.2],[.18,2.65],[.08,3.56],[-.16,3.68],[-.28,2.5]]);const post=extrusion(postShape,.46,carved,side*1.55,.28,-.25,true,group,.035,'carved-gateway-post');post.rotation.z=side*-.025;
      // Bands wrap the wood; front marks are real raised, bevelled angular shapes.
      for(const y of[.65,1.35,2.10,2.91]){box(.55,.095,.50,ink,side*1.55,y,0);const glyph=shape([[-.19,-.13],[-.08,-.13],[.04,.04],[.15,-.12],[.22,-.05],[.04,.22],[-.04,.22]]);extrusion(glyph,.035,y===1.35?amber:ivory,side*1.55,y+.23,.244,false,group,.008);}
      beam([side*1.55,2.48,-.1],[side*.86,3.54,-.1],.13,oldWood,true);
    }
    const lintelShape=shape([[-1.91,0],[-1.63,.26],[-.54,.18],[0,.28],[.54,.18],[1.63,.26],[1.91,0],[1.68,-.22],[.44,-.17],[0,-.28],[-.44,-.17],[-1.68,-.22]]);
    extrusion(lintelShape,.53,carved,0,3.68,-.29,true,group,.04,'gateway-carved-lintel');
    for(const x of[-1.15,-.75,.75,1.15]){const chevron=shape([[-.10,-.09],[0,.05],[.10,-.09],[.14,-.04],[0,.17],[-.14,-.04]]);extrusion(chevron,.036,ivory,x,3.68,.269,false,group,.008);}
    const crest=extrusion(shape([[-.54,.30],[-.35,.63],[0,.75],[.35,.63],[.54,.30],[.35,-.19],[0,-.36],[-.35,-.19]]),.15,ink,0,3.72,.22,false,group,.025);
    // Angular headdress silhouettes echo the feathers and banding of the label.
    const feather=shape([[-.07,0],[-.13,.45],[-.10,.84],[0,1.03],[.10,.84],[.13,.45],[.07,0]]);
    for(let j=-2;j<=2;j++){const f=extrusion(feather,.065,j%2?carved:ivory,j*.16,4.02-Math.abs(j)*.05,-.08,false,group,.012);f.rotation.z=-j*.18;for(let b=0;b<3;b++){const stripe=box(.16,.055,.02,ink,0,.33+b*.17,.08,false,f);}}
    inlay([[-.27,3.80],[-.14,3.68],[-.06,3.80]],.403,oldWood,.022);inlay([[.27,3.80],[.14,3.68],[.06,3.80]],.403,oldWood,.022);
    for(const side of[-1,1]){const eye=glow(new T.BoxGeometry(.10,.035,.026),'#d3a861',side*.18,3.91,.408,1.20);eye.rotation.z=side*.18;}
    extrusion(shape([[-.07,.0],[0,.16],[.07,0],[0,-.06]]),.035,amber,0,3.67,.414,false,group,.005);
    const light=new T.PointLight('#d9b178',1.2,5,2);light.position.set(0,3.4,.8);group.add(light);
  }else if(id==='ermak'){
    const slate=paint('stone','#8b9c98',.70),deepSlate=paint('stone','#3f6069',.72),olive=paint('stone','#7f8a6c',.73),ivory=paint('lime','#c9c9b1',.66),brass=paint('gold','#c8aa69',.42),engraving=paint('metal','#34464a',.68);
    plinth([[-2.0,-.88],[-1.58,-1.32],[1.58,-1.32],[2.0,-.88],[2.0,.78],[1.42,1.15],[-1.42,1.15],[-2.0,.78]],.19,deepSlate);
    const mapShape=shape([[-1.63,0],[-1.73,2.92],[-1.18,3.56],[-.79,3.25],[-.12,4.33],[.48,3.60],[1.02,3.99],[1.67,3.12],[1.61,0]]);
    const stele=extrusion(mapShape,.35,slate,0,.30,-.23,true,group,.045,'antique-map-stele');
    // Fine cartographic routes are inset-dark relief, with deliberately restrained gold.
    for(let band=0;band<7;band++){const pts=[];for(let j=0;j<=14;j++){const x=-1.42+j*.202;pts.push([x,.70+band*.43+Math.sin(x*2.8+band*.8)*.055]);}inlay(pts,.142,engraving,.007);}
    for(let k=0;k<5;k++){const x=-1.22+k*.62,pts=[];for(let j=0;j<=12;j++)pts.push([x+Math.sin(j*.55+k)*.028,.52+j*.265]);inlay(pts,.145,engraving,.005);}
    const mountains=[{points:[[-1.52,2.93],[-1.04,3.72],[-.34,2.89]],mat:olive},{points:[[-.88,2.88],[-.13,4.34],[.71,2.88]],mat:deepSlate},{points:[[.34,2.89],[1.02,3.98],[1.55,2.89]],mat:olive}];
    for(const mountain of mountains){extrusion(shape(mountain.points),.10,mountain.mat,0,.30,.16,false,group,.012);const p=mountain.points;extrusion(shape([p[1],[p[1][0],p[0][1]+.34],p[2]]),.025,ivory,0,.30,.272,false,group,.007);inlay([p[0],p[1],p[2]].map(([x,y])=>[x,y+.30]),.294,brass,.009);}
    // A carved multi-material rose; it is not a flat gold coin.
    const rose=new T.Group();rose.position.set(0,1.73,.192);group.add(rose);
    for(let j=0;j<8;j++){const a=j/8*TAU,long=j%2===0?1.05:.73,wing=shape([[0,0],[-.125,.34],[0,long],[.125,.34]]),part=extrusion(wing,.055,j%2?olive:ivory,0,0,0,false,rose,.012);part.rotation.z=-a;const half=extrusion(shape([[0,0],[0,long],[.125,.34]]),.012,j%2?slate:deepSlate,0,0,.068,false,part,.003);const tip=extrusion(shape([[-.03,long-.18],[0,long+.012],[.03,long-.18]]),.02,brass,0,0,.084,false,part,.004);}
    const compassRing=add(new T.TorusGeometry(1.16,.008,5,64),engraving,0,1.73,.20);for(let j=0;j<32;j++){const a=j/32*TAU,r1=j%4===0?1.18:1.22,r2=1.29;inlay([[Math.cos(a)*r1,1.73+Math.sin(a)*r1],[Math.cos(a)*r2,1.73+Math.sin(a)*r2]],.205,j%4===0?brass:engraving,.006);}
    glow(new T.ExtrudeGeometry(starShape(.102,.05,4),{depth:.026,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2}), '#d4b475',0,1.73,.285,1.18);
    const light=new T.PointLight('#d8bd85',.9,4.3,2);light.position.set(0,2.3,.9);group.add(light);
  }else throw new Error('Unknown realm signature: '+id);

  // Batch small stationary carving/relief meshes by material. Physical sections
  // stay individual for precise collision, and animated/translucent pieces stay
  // individual for motion and correct blending.
  group.updateMatrixWorld(true);
  const batches=new Map();
  group.traverse(mesh=>{if(!mesh.isMesh||mesh.userData.collider||mesh.userData.animated||mesh.material.transparent||Array.isArray(mesh.material))return;const list=batches.get(mesh.material)||[];list.push(mesh);batches.set(mesh.material,list);});
  for(const [material,meshes] of batches){
    if(meshes.length<2)continue;
    const attributes={position:[],normal:[],uv:[]};
    for(const mesh of meshes){const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geometry.applyMatrix4(mesh.matrixWorld);for(const name of Object.keys(attributes)){const a=geometry.attributes[name];if(!a)throw new Error('Signature detail missing '+name);attributes[name].push(a.array);}geometry.dispose();}
    const geometry=new T.BufferGeometry();for(const [name,arrays] of Object.entries(attributes)){const out=new Float32Array(arrays.reduce((total,a)=>total+a.length,0));let offset=0;for(const a of arrays){out.set(a,offset);offset+=a.length;}geometry.setAttribute(name,new T.BufferAttribute(out,name==='uv'?2:3));}geometry.computeBoundingBox();geometry.computeBoundingSphere();
    for(const mesh of meshes){mesh.removeFromParent();mesh.geometry.dispose();}
    add(geometry,material,0,0,0,group,false,'batched-carved-details');
  }

  const update=time=>{for(const p of pulses)p.material.emissiveIntensity=p.base*(.97+.03*Math.sin(time*.7+p.phase));for(const animate of animations)animate(time);};
  update(0);return {group,solids,update};
}
