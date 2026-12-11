import * as T from './assets/three.module.js';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';
const TAU=Math.PI*2;
export const FOLIAGE_UV={pine:[.030,.635,.205,.955],leaf:[.415,.78,.538,.96]};
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

function treeGeometry(type,variant,far=false){
  const rng=random(371+variant*337+type.length*712),bark=[],leaves=[];
  const branch=(a,b,r1,r2)=>{const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from),length=delta.length(),geo=new T.CylinderGeometry(r2,r1,length,far?5:7,1),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*length*.8+from.y*.8);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));geo.translate(...from.add(to).multiplyScalar(.5).toArray());bark.push(geo);};
  const card=(base,direction,width,height,spin=0)=>{const geo=new T.PlaneGeometry(width,height,1,2),pos=geo.attributes.position,uv=geo.attributes.uv,rect=FOLIAGE_UV[(type==='broad'||type==='bush')?'leaf':'pine'];for(let i=0;i<pos.count;i++){const v=uv.getY(i);pos.setY(i,pos.getY(i)+height/2);pos.setZ(i,Math.sin(v*Math.PI)*width*.12);uv.setXY(i,T.MathUtils.lerp(rect[0],rect[2],uv.getX(i)),T.MathUtils.lerp(rect[1],rect[3],v));}geo.computeVertexNormals();geo.rotateY(spin);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...direction).normalize()));geo.translate(...base);leaves.push(geo);};
  const height=(type==='bush'?1.15:type==='cypress'?7.4:type==='broad'?5.9:8.5)*(1+variant*.055),lean=(variant-1)*.08;
  let last=[0,0,0];for(let j=1;j<=7;j++){const t=j/7,next=[Math.sin(t*2+variant)*.12*t,height*t,lean*t*t];branch(last,next,(type==='broad'?.28:.23)*(1-(j-1)/8),.025+(type==='broad'?.24:.20)*(1-j/7));last=next;}
  if(type!=='bush')for(let i=0;i<5;i++){const a=i/5*TAU+variant;branch([0,.35,0],[Math.cos(a)*.75,.025,Math.sin(a)*.75],.13,.035);}
  if(type==='bush'){for(let i=0;i<(far?54:110);i++){const az=rng()*TAU,el=Math.acos(1-2*rng()),r=Math.cbrt(rng())*.63;card([Math.cos(az)*Math.sin(el)*r,.55+Math.cos(el)*r*.7,Math.sin(az)*Math.sin(el)*r],[Math.cos(az),.3+rng(),Math.sin(az)],.26,.36,rng()*TAU);}}else if(type==='pine'||type==='cypress'){
    const levels=far?(type==='cypress'?7:5):(type==='cypress'?12:9),top=height*.96;
    for(let j=0;j<levels;j++){
      const t=j/(levels-1),y=1.55+t*(top-1.55),radius=type==='cypress'?(.23+Math.sin(t*Math.PI)*.55):(2.25*Math.pow(1-t,.82)+.12),count=far?3:5;
      for(let k=0;k<count;k++){
        const a=k/count*TAU+j*2.4+variant*.4,r=radius*(.82+rng()*.3),end=[Math.cos(a)*r,y+.17+(type==='cypress'?.35:0),Math.sin(a)*r];
        branch([Math.sin(y)*.04,y-.12,lean*t],end,.065*(1-t)+.012,.012);
        const steps=far?1:2;for(let n=1;n<=steps;n++){const q=n/steps,b=[end[0]*q,y+(end[1]-y)*q,end[2]*q];for(const side of [-1,1]){const angle=a+side*.65;card(b,[Math.cos(angle),type==='cypress'?1.5:.45,Math.sin(angle)],type==='cypress'?.48:.68,(type==='cypress'?.95:1.08)*(1-t*.45),rng()*TAU);}}
        card(end,[Math.cos(a)*.7,.75,Math.sin(a)*.7],.55,.85*(1-t*.3),rng()*TAU);
      }
    }
    card([0,top-.15,0],[0,1,0],.4,.9,0);card([0,top-.15,0],[0,1,0],.4,.9,Math.PI/2);
  }else{
    // Irregular branching canopy. Individual leaf clusters use only the leaf island in the source atlas.
    for(let j=0;j<9;j++){
      const a=j*2.399+variant*.8,y=2.55+(j%3)*.7,r=1.45+(j%4)*.24,end=[Math.cos(a)*r,y+1.25,Math.sin(a)*r];branch([0,y-.7,0],end,.13,.035);
      for(let b=0;b<3;b++){const angle=a+(b-1)*.55,tip=[end[0]+Math.cos(angle)*.65,end[1]+.35+(b%2)*.35,end[2]+Math.sin(angle)*.65];branch(end,tip,.037,.012);
        const count=far?5:19;for(let q=0;q<count;q++){const az=rng()*TAU,el=Math.acos(1-2*rng()),rad=Math.cbrt(rng())*.95,base=[tip[0]+Math.cos(az)*Math.sin(el)*rad,tip[1]+Math.cos(el)*rad*.75,tip[2]+Math.sin(az)*Math.sin(el)*rad];card(base,[Math.cos(az),.3+rng(),Math.sin(az)],.42+rng()*.2,.5+rng()*.26,rng()*TAU);}
      }
    }
  }
  const merge=list=>{const geo=mergeGeometries(list,false);for(const g of list)g.dispose();geo.computeBoundingSphere();return geo;};
  return {bark:merge(bark),leaves:merge(leaves)};
}

export function queueTree(world,type,x,z,scale=1,color){
  world.treePlacements??=[];
  const index=world.treePlacements.length,tree={type,x,z,scale,rotation:world.rng()*TAU,variant:index%3,color};
  world.treePlacements.push(tree);
  world.obstacles.push({x,z,r:(type==='broad'?1:type==='cypress'?.55:.6)*scale});
  return tree;
}
export function buildVegetation(world){
  const env=world.environment(),groups=new Map(),compact=world.budget?.compact,cellSize=compact?28:48;
  for(const tree of world.treePlacements){const far=!compact&&Math.hypot(tree.x,tree.z)>100,key=tree.type+'-'+(compact||far?0:tree.variant)+'-'+far+'-'+Math.floor(tree.x/cellSize)+'|'+Math.floor(tree.z/cellSize),list=groups.get(key)||[];list.push(tree);groups.set(key,list);}
  const meshes=[],templates=new Map(),dummy=new T.Object3D(),tint=new T.Color();
  world.vegetationGeometries=new Set();world.vegetationDetail=[];
  const template=(type,variant,simple)=>{
    const key=type+'-'+variant+'-'+simple;
    if(!templates.has(key)){
      const geometry=treeGeometry(type,variant,simple);
      templates.set(key,geometry);for(const shape of Object.values(geometry))world.vegetationGeometries.add(shape);
    }
    return templates.get(key);
  };
  for(const trees of groups.values()){
    const sample=trees[0],far=Math.hypot(sample.x,sample.z)>100;
    const variant=!compact&&far?0:sample.variant;
    const geos=template(sample.type,variant,!compact&&(far||Math.hypot(sample.x,sample.z)>76));
    const distant=compact?template(sample.type,variant,true):null;
    const cell=[];
    for(const [part,geometry]of Object.entries(geos)){const material=part==='bark'?env.pbr('bark','#d5c4a4',.75):env.foliage((sample.type==='broad'||sample.type==='bush')?'leaf':'pine'),mesh=new T.InstancedMesh(geometry,material,trees.length);trees.forEach((tree,i)=>{dummy.position.set(tree.x,world.heightAt(tree.x,tree.z)+(tree.type==='bush'?.85:0),tree.z);dummy.rotation.set(0,tree.rotation,0);dummy.scale.set(tree.scale*(tree.type==='cypress'?.86:1),tree.scale,tree.scale*(tree.type==='cypress'?.86:1));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,part==='bark'?tint.setRGB(1,1,1):tree.color??tint.setRGB(.8+(i%7)*.025,.88+(i%5)*.025,.74+(i%6)*.028));
      if(part==='leaves'&&tree.irrigation){tree.irrigation.mesh=mesh;tree.irrigation.index=i;}});mesh.castShadow=!far&&(part==='bark'||!compact);mesh.receiveShadow=true;mesh.userData.skipHeight=true;mesh.userData.vegetation=true;mesh.computeBoundingSphere();world.scene.add(mesh);meshes.push(mesh);
      if(distant){cell.push({mesh,near:geometry,far:distant[part]});mesh.geometry=distant[part];}
    }
    if(distant)world.vegetationDetail.push({trees,cell,detailed:false});
  }
  world.vegetationMeshes=meshes;world.foliageMesh=meshes.find(m=>m.material.alphaTest>0);
}

export function updateVegetation(world,position){
  for(const group of world.vegetationDetail||[]){
    const range=group.detailed?34:27;
    const detailed=group.trees.some(tree=>(tree.x-position.x)**2+(tree.z-position.z)**2<range*range);
    if(detailed===group.detailed)continue;
    group.detailed=detailed;
    for(const {mesh,near,far} of group.cell)mesh.geometry=detailed?near:far;
  }
}
