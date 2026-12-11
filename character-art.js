import * as T from './assets/three.module.js';

const rgb=hex=>{const c=new T.Color(hex);return `vec3(${c.r.toFixed(5)},${c.g.toFixed(5)},${c.b.toFixed(5)})`;};
const inkFinish=`
  float labelLum=dot(outgoingLight,vec3(.299,.587,.114));
  float labelBand=floor(sqrt(max(labelLum,0.))*6.+.5)/6.;
  outgoingLight*=mix(1.,labelBand*labelBand/max(labelLum,.004),.12*smoothstep(.025,.16,labelLum));
`;

// Bind-pose paint follows the complete rig without sliding or replacing faces.
export function paintLabelBody(id,mesh){
  const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  const result=materials.map(source=>{
    const m=source.clone();m.color.set('#ffffff');m.roughness=.93;m.metalness=0;m.envMapIntensity=.35;
    if(m.normalScale)m.normalScale.multiplyScalar(.24);
    m.name='label-painted-'+id;m.userData.labelCharacter=id;
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 vLabelRest;\n'+s.vertexShader;
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLabelRest=position;');
      s.fragmentShader='varying vec3 vLabelRest;\n'+s.fragmentShader;
      let effect='vec3 lp=vLabelRest;vec3 oldLabel=diffuseColor.rgb;float oldValue=clamp(dot(oldLabel,vec3(.3,.59,.11)),0.,1.);';
      if(id==='ivan')effect+=`
        bool face=lp.y>1.43&&abs(lp.x)<.17;
        bool hand=abs(lp.x)>.36&&lp.y<1.12&&lp.y>.79;
        if(!face&&!hand){
          vec3 dye=lp.y>.80?${rgb('#e2aeb9')}:${rgb('#3d565f')};
          vec2 cell=floor(vec2(lp.x*48.+lp.y*17.,lp.y*53.+lp.z*25.));
          float seed=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
          vec2 mark=fract(vec2(lp.x*48.+lp.y*17.,lp.y*53.+lp.z*25.));
          float dash=(1.-smoothstep(.10,.19,abs(mark.x-.5)))*(1.-smoothstep(.21,.38,abs(mark.y-.5)));
          if(lp.y>.82)dye=mix(dye,seed>.62?${rgb('#628678')}:${rgb('#f3d7bd')},dash*.56);
          diffuseColor.rgb=dye*(.88+oldValue*.18);
        }
      `;
      else if(id==='granat')effect+=`
        bool face=lp.y>1.40&&abs(lp.x)<.18;
        bool hand=abs(lp.x)>.33&&lp.y>.78&&lp.y<1.10;
        if(face||hand){if(max(oldLabel.r,max(oldLabel.g,oldLabel.b))>.08)diffuseColor.rgb=${rgb('#9b6949')}*(.58+oldValue*.65);}
        else{
          vec3 dye=lp.y>.75?${rgb('#342343')}:${rgb('#433441')};
          vec2 tile=vec2(lp.x*37.+lp.y*4.,lp.y*24.);
          vec2 q=fract(tile)-.5;float seedShape=1.-smoothstep(.17,.24,length(q*vec2(1.45,.68)));
          if(lp.y>.77)dye=mix(dye,${rgb('#a63361')},seedShape*.84);
          if(abs(lp.x)<.075&&lp.y>1.02&&lp.y<1.40&&lp.z>.055)dye=${rgb('#e9b7b7')};
          diffuseColor.rgb=dye*(.88+oldValue*.20);
        }
      `;
      else if(id==='shaman')effect+=`
        bool hand=abs(lp.x)>.44&&lp.y>.85&&lp.y<1.17;
        vec3 dye=hand?${rgb('#cb934c')} : ${rgb('#1d3441')};
        if(!hand){
          float band=step(.72,fract(lp.y*8.8+lp.z*.4));
          float zig=step(.62,fract(lp.y*8.8+abs(fract(lp.x*13.)-.5)*.58));
          if(lp.y<1.43)dye=mix(dye,${rgb('#ac854c')},band*.45*zig);
          float teal=step(.86,fract(lp.y*5.4+lp.x*.4));dye=mix(dye,${rgb('#527e76')},teal*.70);
        }
        diffuseColor.rgb=dye*(.90+oldValue*.14);
      `;
      else if(id==='ermak')effect+=`
        bool face=lp.y>1.51&&abs(lp.x)<.15;
        bool hand=abs(lp.x)>.44&&lp.y>.82&&lp.y<1.12;
        if(!face&&!hand){
          vec3 dye=lp.y>1.04?${rgb('#758479')}:${rgb('#3e5947')};
          if(abs(lp.x)<.24&&lp.y>1.03&&lp.y<1.45&&lp.z>.08)dye=${rgb('#c89b4c')};
          if(lp.y>.84&&lp.y<1.01)dye=${rgb('#a15139')};
          if(lp.y<.45)dye=${rgb('#524738')};
          float hatch=1.-smoothstep(.10,.16,abs(fract(lp.x*64.+lp.y*32.)-.5));
          diffuseColor.rgb=dye*(.88+oldValue*.17)*(1.-hatch*.065);
        }
      `;
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+effect);
      s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',inkFinish+'\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey=()=> 'flanders-label-body-'+id+'-v3';return m;
  });
  mesh.material=Array.isArray(mesh.material)?result:result[0];
}

// Colour sampling removes a stock beard/fur, never constructs a projected face.
// Node's untextured animation checks use the same spatial hat/weapon trim.
function albedoReader(material){
  if(typeof document==='undefined'||!material?.map?.image)return null;
  try{const image=material.map.image,canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const {data}=ctx.getImageData(0,0,canvas.width,canvas.height),w=canvas.width,h=canvas.height;return (u,v)=>{const x=Math.min(w-1,Math.max(0,Math.round(u*(w-1)))),y=Math.min(h-1,Math.max(0,Math.round(v*(h-1)))),i=(y*w+x)*4;return [data[i]/255,data[i+1]/255,data[i+2]/255];};}catch{return null;}
}
export function trimStockCostume(id,mesh){
  const g=mesh.geometry.clone(),p=g.attributes.position,uv=g.attributes.uv,idx=g.index;if(!idx)return;
  const sample=albedoReader(Array.isArray(mesh.material)?mesh.material[0]:mesh.material),keep=[];
  for(let i=0;i<idx.count;i+=3){
    const ids=[idx.getX(i),idx.getX(i+1),idx.getX(i+2)],x=ids.reduce((s,v)=>s+p.getX(v),0)/3,y=ids.reduce((s,v)=>s+p.getY(v),0)/3,z=ids.reduce((s,v)=>s+p.getZ(v),0)/3,maxY=Math.max(...ids.map(v=>p.getY(v)));
    let cut=(id==='ivan'&&maxY>1.69)||(id==='granat'&&maxY>1.66)||(id==='shaman'&&maxY>1.77)||(id==='ermak'&&maxY>1.75);
    if(id==='shaman'&&maxY>1.61&&Math.hypot(x,z-.09)>.155)cut=true;
    if(id==='shaman'&&y>1.28&&y<1.67&&Math.abs(x)<.14&&z>.18)cut=true;
    if(id==='ermak'&&y>1.60&&Math.hypot(x,z)>.235)cut=true;
    if(sample&&uv){const c=sample(ids.reduce((s,v)=>s+uv.getX(v),0)/3,ids.reduce((s,v)=>s+uv.getY(v),0)/3),white=Math.min(...c)>.52&&Math.max(...c)-Math.min(...c)<.22,red=c[0]>c[1]*1.65&&c[1]>c[2]*1.6&&c[2]<.25;
      if(id==='shaman'&&white&&y>1.25&&y<1.78&&Math.abs(x)<.18&&z>.075)cut=true;
      if(id==='ermak'&&((red&&y>1.14&&y<1.57&&Math.abs(x)<.19&&z>.08)||(white&&y>1.34&&Math.abs(x)>.16)))cut=true;
    }
    if(!cut)keep.push(...ids);
  }
  g.setIndex(keep);g.computeBoundingBox();g.computeBoundingSphere();mesh.geometry=g;
}

export function costumeKit(model,id){
  const cache=new Map();
  const material=(colour,metalness=0)=>{const key=colour+metalness;if(cache.has(key))return cache.get(key);const m=new T.MeshStandardMaterial({color:colour,roughness:metalness?.68:.94,metalness,envMapIntensity:.42});m.name='label-'+id+'-'+colour;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',inkFinish+'\n#include <opaque_fragment>');};m.customProgramCacheKey=()=> 'flanders-native-label-v3';cache.set(key,m);return m;};
  const mesh=(geometry,mat,x=0,y=0,z=0,parent=model)=>{const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;o.userData.labelAccessory=id;parent.add(o);return o;};
  const group=(name)=>{const o=new T.Group();o.name=id+'-'+name;model.add(o);return o;};
  const bind=(obj,name)=>{
    // Each socket is rigid. Merge its stationary painted details by material,
    // while keeping instanced hair and the original skinned body untouched.
    obj.updateWorldMatrix(true,true);const inverse=new T.Matrix4().copy(obj.matrixWorld).invert(),batches=new Map();
    obj.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material))return;const list=batches.get(o.material)||[];list.push(o);batches.set(o.material,list);});
    for(const [material,list]of batches){if(list.length<2)continue;const arrays={position:[],normal:[],uv:[]};
      for(const o of list){const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));for(const key of Object.keys(arrays))arrays[key].push(g.attributes[key].array);g.dispose();}
      const g=new T.BufferGeometry();for(const [key,parts]of Object.entries(arrays)){const data=new Float32Array(parts.reduce((sum,a)=>sum+a.length,0));let cursor=0;for(const a of parts){data.set(a,cursor);cursor+=a.length;}g.setAttribute(key,new T.BufferAttribute(data,key==='uv'?2:3));}g.computeBoundingBox();g.computeBoundingSphere();for(const o of list){o.removeFromParent();o.geometry.dispose();}const combined=mesh(g,material,0,0,0,obj);combined.name='batched-label-detail';
    }
    model.updateMatrixWorld(true);const bone=model.getObjectByName(name);if(bone)bone.attach(obj);return obj;
  };
  const polygon=points=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;};
  const plate=(points,depth,mat,x=0,y=0,z=0,parent=model,bevel=.005)=>mesh(new T.ExtrudeGeometry(polygon(points),{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.65,bevelSegments:2,curveSegments:10}),mat,x,y,z,parent);
  const ellipsoid=(r,scale,mat,x,y,z,parent=model)=>{const o=mesh(new T.SphereGeometry(r,20,12),mat,x,y,z,parent);o.scale.set(...scale);return o;};
  const line=(points,radius,mat,parent=model)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(12,points.length*5),radius,7,false),mat,0,0,0,parent);
  const lock=(points,width,depth,mat,parent=model)=>{const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),positions=[],uvs=[],indices=[],rows=16,cols=10;for(let j=0;j<=rows;j++){const t=j/rows,c=curve.getPoint(t),tangent=curve.getTangent(t),side=new T.Vector3().crossVectors(new T.Vector3(0,0,1),tangent).normalize(),front=new T.Vector3().crossVectors(tangent,side).normalize(),r=Math.pow(Math.sin(Math.PI*t),.62)*.95+.045;for(let k=0;k<=cols;k++){const a=k/cols*Math.PI*2,v=c.clone().addScaledVector(side,Math.cos(a)*width*r).addScaledVector(front,Math.sin(a)*depth*r);positions.push(...v.toArray());uvs.push(k/cols,t);}}for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const a=j*(cols+1)+k,b=a+cols+1;indices.push(a,b,a+1,b,b+1,a+1);}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);geometry.computeVertexNormals();return mesh(geometry,mat,0,0,0,parent);};
  const band=(r,h,mat,x,y,z,parent=model)=>{const o=mesh(new T.CylinderGeometry(r,r*.97,h,20,1,true),mat,x,y,z,parent);o.scale.z=.75;return o;};
  return {material,mesh,group,bind,polygon,plate,ellipsoid,line,lock,band};
}
