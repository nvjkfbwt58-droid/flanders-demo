import * as T from './assets/three.module.js';

// A self-contained, lit game creature. +Z is forward; seat marks the rider's
// pelvis, not their feet. The caller owns root's world transform and motion.
export function createFlyingPig(){
  const root=new T.Group();root.name='secret-flying-pig';
  const rig=new T.Group();rig.name='pig-body-rig';root.add(rig);
  const material=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.76,metalness:0,...extra});
  const skin=material('#ffffff',{vertexColors:true}),rose=material('#d88794'),crease=material('#8d4a64'),hoof=material('#65405a',{roughness:.65}),eye=material('#1c2336',{roughness:.22}),glint=material('#fff6df',{roughness:.25}),leather=material('#805465',{roughness:.83}),gold=material('#d2b17d',{metalness:.42,roughness:.54}),tack=material('#3f425f'),wingMat=material('#ffffff',{vertexColors:true,roughness:.88,side:T.DoubleSide});
  const pink=new T.Color('#eda7b0'),shadow=new T.Color('#cb798e'),light=new T.Color('#f8c2c2');
  const mesh=(g,m,parent=rig)=>{const o=new T.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
  const sphere=(scale,m,position,parent=rig)=>{const o=mesh(new T.SphereGeometry(1,28,18),m,parent);o.scale.set(...scale);o.position.set(...position);return o;};
  const tube=(points,r,m,parent=rig)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(24,points.length*5),r,9,false),m,parent);
  const cat=(points,t)=>{const f=Math.min(t*(points.length-1),points.length-1.000001),i=Math.floor(f),u=f-i,a=points[Math.max(0,i-1)],b=points[i],c=points[Math.min(points.length-1,i+1)],d=points[Math.min(points.length-1,i+2)];return b.map((_,k)=>.5*(2*b[k]+(-a[k]+c[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(-a[k]+3*b[k]-3*c[k]+d[k])*u*u*u));};
  const colourize=(g,fn)=>{const p=g.attributes.position,out=[];for(let i=0;i<p.count;i++){const c=fn(p.getX(i),p.getY(i),p.getZ(i),i);out.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(out,3));return g;};
  const merge=geometries=>{const attrs={position:[],normal:[],uv:[],color:[]};for(const original of geometries){const g=original.index?original.toNonIndexed():original.clone();if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!g.attributes.color)colourize(g,()=>new T.Color('#ffffff'));for(const name of Object.keys(attrs))attrs[name].push(g.attributes[name].array);g.dispose();}const out=new T.BufferGeometry();for(const[name,arrays]of Object.entries(attrs)){const data=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));let cursor=0;for(const a of arrays){data.set(a,cursor);cursor+=a.length;}out.setAttribute(name,new T.BufferAttribute(data,name==='uv'?2:3));}out.computeBoundingSphere();return out;};
  function bodyGeometry(){
    // The rump, shoulders, cheeks and narrowing muzzle share one smooth surface.
    const sections=[[-1.12,.72,.012,.018],[-1.01,.73,.33,.36],[-.76,.76,.53,.49],[-.31,.78,.62,.57],[.15,.78,.59,.56],[.49,.79,.49,.48],[.78,.80,.405,.38],[1.02,.76,.33,.275],[1.23,.73,.255,.20],[1.36,.73,.235,.178],[1.385,.73,.009,.009]],verts=[],uv=[],ids=[],rows=88,cols=56;
    for(let j=0;j<=rows;j++){const[z,y,rx,ry]=cat(sections,j/rows);for(let k=0;k<=cols;k++){const a=k/cols*Math.PI*2,cheek=1+.022*Math.cos(a*2)*Math.exp(-(((z-.83)/.35)**2));verts.push(Math.cos(a)*rx*cheek,y+Math.sin(a)*ry,z);uv.push(k/cols,j/rows);}}
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;ids.push(a,a+1,b,b,a+1,b+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();
    return colourize(g,(x,y,z)=>pink.clone().lerp(shadow,.12+.21*(1-Math.min(1,y/1.4))).lerp(light,Math.max(0,(y-.72)/1.25)).lerp(new T.Color('#e992a5'),Math.exp(-(((z-.88)/.24)**2)-((x/.35)**2))*.13));
  }
  const body=mesh(bodyGeometry(),skin);body.name='continuous-sculpted-pig';

  // Rounded raised snout with true open nostrils and recessed dark cavities.
  const snoutShape=new T.Shape();snoutShape.absellipse(0,0,.234,.168,0,Math.PI*2,false);
  for(const side of[-1,1]){const hole=new T.Path();hole.absellipse(side*.091,.010,.037,.055,0,Math.PI*2,true);snoutShape.holes.push(hole);}
  const snout=mesh(new T.ExtrudeGeometry(snoutShape,{depth:.036,steps:1,bevelEnabled:true,bevelSize:.015,bevelThickness:.012,bevelSegments:4,curveSegments:30}),rose);snout.position.set(0,.73,1.362);
  const cavityGeos=[];for(const side of[-1,1]){const g=new T.SphereGeometry(1,16,12);g.scale(.034,.052,.012);g.translate(side*.091,.740,1.374);cavityGeos.push(g);}mesh(merge(cavityGeos),crease);cavityGeos.forEach(g=>g.dispose());

  const eyes=new T.InstancedMesh(new T.SphereGeometry(1,20,14),eye,2),gleams=new T.InstancedMesh(new T.SphereGeometry(1,10,8),glint,2),dummy=new T.Object3D();
  for(let i=0;i<2;i++){const side=i?1:-1;dummy.position.set(side*.281,.996,1.000);dummy.scale.set(.049,.055,.035);dummy.rotation.y=side*.28;dummy.updateMatrix();eyes.setMatrixAt(i,dummy.matrix);dummy.position.set(side*.273,1.016,1.032);dummy.scale.set(.010,.012,.006);dummy.updateMatrix();gleams.setMatrixAt(i,dummy.matrix);}eyes.castShadow=true;rig.add(eyes,gleams);
  const faceCurves=[];const stroke=(points,r)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),24,r,7,false);faceCurves.push(g);};
  for(const side of[-1,1]){stroke([[side*.226,1.050,.998],[side*.278,1.067,1.010],[side*.329,1.044,.985]],.011);stroke([[side*.218,.566,1.192],[side*.290,.569,1.090],[side*.316,.595,1.030]],.008);}
  mesh(merge(faceCurves),crease);faceCurves.forEach(g=>g.dispose());

  const ears=[];
  for(const side of[-1,1]){
    const ear=new T.Group();ear.position.set(side*.278,1.115,.646);ear.rotation.z=-side*.23;ear.rotation.x=-.14;rig.add(ear);ears.push(ear);
    const verts=[],uv=[],idx=[],rows=20,cols=24;for(let j=0;j<=rows;j++){const t=j/rows,w=Math.sin(Math.PI*t)**.72*.18+.004,cy=t*.46,cz=-t*.065+Math.sin(t*Math.PI)*.042;for(let k=0;k<=cols;k++){const a=k/cols*Math.PI*2;verts.push(Math.cos(a)*w,cy,cz+Math.sin(a)*w*.24);uv.push(k/cols,t);}}
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();colourize(g,(x,y,z)=>pink.clone().lerp(new T.Color('#c66b87'),Math.max(0,Math.min(1,(z+.005)*20))*.72).lerp(light,Math.max(0,y-.25)*1.4));mesh(g,skin,ear);
  }

  const legs=[];
  for(const side of[-1,1])for(const front of[-1,1]){
    const leg=new T.Group();leg.position.set(side*.385,.545,front>0?.49:-.65);rig.add(leg);legs.push({leg,phase:side*front});
    const points=[[0,.04,0],[side*.018,-.10,front*.016],[side*.025,-.28,-.018],[side*.015,-.40,-.005]],curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),g=new T.TubeGeometry(curve,26,.10,20,false),p=g.attributes.position;
    // Tapered hocks are sculpted from the tube's ring centres.
    for(let j=0;j<=26;j++){const t=j/26,c=curve.getPoint(t),r=1.45-.61*t+.14*Math.sin(t*Math.PI*2);for(let k=0;k<=20;k++){const n=j*21+k,v=new T.Vector3().fromBufferAttribute(p,n).sub(c).multiplyScalar(r).add(c);p.setXYZ(n,v.x,v.y,v.z);}}g.computeVertexNormals();colourize(g,(x,y,z)=>pink.clone().lerp(shadow,.15+Math.max(0,-y)*.55));mesh(g,skin,leg);
    const foot=sphere([.102,.095,.133],hoof,[side*.015,-.405,.014],leg);foot.name='cloven-pig-hoof';
  }

  const tail=new T.Group();tail.position.set(0,.83,-1.064);rig.add(tail);const tailPoints=[];for(let j=0;j<=36;j++){const t=j/36,a=t*Math.PI*2*1.35,r=Math.sin(Math.min(1,t*2)*Math.PI/2)*(.092-t*.045);tailPoints.push([Math.cos(a)*r,Math.sin(a)*r+t*.055,-t*.35]);}tube(tailPoints,.023,rose,tail);

  const wings=[];
  function feather(length,width,zOffset,angle){
    const verts=[],uv=[],ids=[],rows=28,cols=12;for(let j=0;j<=rows;j++){const t=j/rows,w=Math.sin(Math.PI*t)**.58*width+.002,cx=t*length,cy=.065*Math.sin(t*Math.PI)+t*.06,cz=zOffset+Math.sin(t*Math.PI)*.045;for(let k=0;k<=cols;k++){const a=k/cols*Math.PI*2,x=cx,y=cy+Math.sin(a)*w*.26,z=cz+Math.cos(a)*w;verts.push(x*Math.cos(angle)-z*Math.sin(angle),y,x*Math.sin(angle)+z*Math.cos(angle));uv.push(k/cols,t);}}
    for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;ids.push(a,b,a+1,b,b+1,a+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return colourize(g,(x,y,z)=>new T.Color('#f3dacb').lerp(new T.Color('#b39ebd'),.10+Math.max(0,-z)*.18).lerp(new T.Color('#fff0d9'),Math.max(0,y)*1.5));
  }
  const wingGeos=[];for(let i=0;i<8;i++)wingGeos.push(feather(1.10+i*.051,.112,-.29+i*.087,-.26+i*.055));const wingGeo=merge(wingGeos);wingGeos.forEach(g=>g.dispose());
  for(const side of[-1,1]){const wing=new T.Group();wing.position.set(side*.50,.90,-.19);wing.scale.x=side;rig.add(wing);mesh(wingGeo,wingMat,wing);wings.push({wing,side});}

  // The saddle follows the creature's breathing/bank; the seat is a pelvis socket.
  const blanketVerts=[],blanketUV=[],blanketIdx=[],nx=24,nz=24;for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=(i/nx-.5)*1.00,z=-.59+j/nz*.90,y=1.385-.39*(x/.55)**2+.021*Math.cos((z+.16)*5);blanketVerts.push(x,y,z);blanketUV.push(i/nx,j/nz);}for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j,b=a+nz+1;blanketIdx.push(a,a+1,b,b,a+1,b+1);}const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(blanketVerts,3));bg.setAttribute('uv',new T.Float32BufferAttribute(blanketUV,2));bg.setIndex(blanketIdx);bg.computeVertexNormals();mesh(bg,material('#343b57',{side:T.DoubleSide,roughness:.97}));
  const saddleShape=new T.Shape();saddleShape.absellipse(0,0,.305,.415,0,Math.PI*2,false);const saddle=mesh(new T.ExtrudeGeometry(saddleShape,{depth:.065,steps:1,bevelEnabled:true,bevelSize:.035,bevelThickness:.022,bevelSegments:4,curveSegments:24}),leather);saddle.rotation.x=-Math.PI/2;saddle.position.set(0,1.401,-.155);
  const saddlePipes=[];for(const z of[-.51,.22])saddlePipes.push(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.27,1.44,z),new T.Vector3(0,1.535,z),new T.Vector3(.27,1.44,z)]),24,.025,8,false));mesh(merge(saddlePipes),gold);saddlePipes.forEach(g=>g.dispose());
  const seat=new T.Object3D();seat.name='flying-pig-rider-pelvis';seat.position.set(0,1.506,-.16);rig.add(seat);

  const straps=[];const strap=(points,r)=>straps.push(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),40,r,8,false));
  for(const side of[-1,1])strap([[side*.29,1.41,-.22],[side*.55,1.08,-.22],[side*.59,.64,-.22],[side*.42,.27,-.22],[0,.22,-.22]],.019);
  // Slack reins end just in front of the saddle, ready for a sitting rider.
  for(const side of[-1,1])strap([[side*.27,.69,1.28],[side*.37,.88,.99],[side*.36,1.17,.48],[side*.17,1.57,.15]],.014);
  mesh(merge(straps),tack);straps.forEach(g=>g.dispose());
  const stirrupGeos=[];for(const side of[-1,1]){const g=new T.TorusGeometry(.10,.012,8,28);g.scale(.72,1,.6);g.translate(side*.61,.69,-.15);stirrupGeos.push(g);}mesh(merge(stirrupGeos),gold);stirrupGeos.forEach(g=>g.dispose());

  let disposed=false;
  function update(time=0,speed=0,bank=0){
    if(disposed)return;const t=Number.isFinite(time)?time:0,v=Math.min(1,Math.abs(Number.isFinite(speed)?speed:0)/12),b=T.MathUtils.clamp(Number.isFinite(bank)?bank:0,-1,1);
    rig.position.y=Math.sin(t*2.05)*.035;rig.rotation.z=-b*.25;rig.rotation.x=-.035*v+Math.sin(t*1.7)*.012;body.scale.set(1+Math.sin(t*1.8)*.004,1+Math.sin(t*1.8)*.008,1);
    for(const{wing,side}of wings)wing.rotation.z=side*(.18+Math.sin(t*(4.3+v*2.3))*(.27+v*.10));
    for(let i=0;i<ears.length;i++)ears[i].rotation.z=(i?-.23:.23)+Math.sin(t*2.3+i*2)*.045;
    tail.rotation.z=Math.sin(t*3.2)*.16;tail.rotation.y=Math.cos(t*2.1)*.12;
    for(const{leg,phase}of legs){leg.rotation.x=.16+Math.sin(t*3.8+phase)*(.045+v*.05);leg.rotation.z=phase*.035+b*.05;}
  }
  function dispose(){if(disposed)return;disposed=true;const geometries=new Set(),materials=new Set();root.traverse(o=>{if(!o.isMesh)return;geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.removeFromParent();}
  update(0,0,0);return {root,seat,update,dispose};
}
