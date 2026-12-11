import * as T from './assets/three.module.js';

const loadedImages=new Map(),inFlight=new Map();
const oldSurfaces={stone:'stone',slate:'roof'};

const optimizedTextures=new Set([
  'environment/bark-color.jpg',
  'environment/brick-color.jpg',
  'environment/brick-rough.jpg',
  'environment/leaf-alpha.jpg',
  'environment/leaf-color.jpg',
  'environment/leaf-normal.jpg',
  'environment/lime-color.jpg',
  'environment/lime-normal.jpg',
  'environment/pine-alpha.jpg',
  'environment/pine-color.jpg',
  'environment/terracotta-color.jpg',
  'environment/timber-color.jpg',
  'environment/timber-normal.jpg',
  'ground-diff.jpg',
  'ground-rough.jpg',
  'realm-style/ivan-ground-painted.jpg',
  'realm-style/ivan-painted-night.jpg',
  'stone-diff.jpg',
]);

export function surfaceAssetURL(file){
  const path=optimizedTextures.has(file)?'optimized/'+file.replace(/\.jpg$/,'.webp'):file;
  return new URL('assets/'+path+'?v=web-fast-surfaces',import.meta.url);
}

export const needsRoughness=name=>name!=='slate';
function surfaceFiles(name,useRoughness=needsRoughness(name)){
  const base=oldSurfaces[name],prefix=base?'':'environment/';
  return [prefix+(base?base+'-diff.jpg':name+'-color.jpg'),
    prefix+(base||name)+'-normal.jpg',base||!useRoughness?null:prefix+name+'-rough.jpg'];
}
const foliageFiles=kind=>['color','alpha','normal'].map(channel=>'environment/'+kind+'-'+channel+'.jpg');

export function trailTextures(id){
  return [`terrain/${id}-color.webp`,`terrain/${id}-normal.webp`];
}

export function realmTextureFiles(id){
  const ground=id==='ivan'?'realm-style/ivan-ground-painted.jpg':'ground-diff.jpg';
  const surfaces=['stone','slate','lime','timber','brick','terracotta','bark'];
  return [...new Set([ground,'ground-normal.jpg','ground-rough.jpg',...surfaces.flatMap(name=>surfaceFiles(name)),
    ...foliageFiles('pine'),...foliageFiles('leaf'),...trailTextures(id),...(id==='ivan'?['realm-style/ivan-painted-night.jpg']:[])].filter(Boolean))];
}

function loadImage(file){
  if(loadedImages.has(file))return Promise.resolve(loadedImages.get(file));
  if(inFlight.has(file))return inFlight.get(file);
  const promise=new Promise((resolve,reject)=>{
    const image=new Image();
    image.decoding='async';
    const finish=(loaded)=>{
      clearTimeout(timer);
      image.onload=image.onerror=null;
      if(loaded&&image.naturalWidth){loadedImages.set(file,image);resolve(image);}
      else{image.removeAttribute('src');reject(new Error('Не удалось загрузить текстуру: '+file));}
    };
    const timer=setTimeout(()=>finish(false),40000);
    image.onload=()=>finish(true);
    image.onerror=()=>finish(false);
    image.src=surfaceAssetURL(file).href;
  }).finally(()=>inFlight.delete(file));
  inFlight.set(file,promise);
  return promise;
}
export function preloadRealmTextures(id,onProgress){
  const files=realmTextureFiles(id);let done=0;
  return Promise.all(files.map(file=>loadImage(file).then(()=>{
    onProgress?.(++done,files.length);
  })));
}
export class EnvironmentMaterials{
  constructor(){this.textures=new Map();this.materials=new Map();this.wind={value:0};}
  texture(file,srgb=false){
    const key=file+srgb;
    if(!this.textures.has(key)){
      const image=loadedImages.get(file);
      if(!image)throw Error('Мир запрошен до загрузки текстуры: '+file);
      const t=new T.Texture(image);
      t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.needsUpdate=true;
      this.textures.set(key,t);
    }
    return this.textures.get(key);
  }
  pbr(name,tint='#ffffff',strength=.5,useRoughness=needsRoughness(name)){
    const key=name+tint+strength+useRoughness;
    if(this.materials.has(key))return this.materials.get(key);
    const [color,normal,roughness]=surfaceFiles(name,useRoughness);
    const mat=new T.MeshStandardMaterial({color:tint,map:this.texture(color,true),normalMap:this.texture(normal),
      normalScale:new T.Vector2(strength,strength),roughnessMap:roughness?this.texture(roughness):null,roughness:.94,envMapIntensity:.5});
    this.materials.set(key,mat);
    return mat;
  }
  foliage(kind){
    const key='foliage-'+kind;if(this.materials.has(key))return this.materials.get(key);
    const mat=new T.MeshStandardMaterial({map:this.texture('environment/'+kind+'-color.jpg',true),alphaMap:this.texture('environment/'+kind+'-alpha.jpg'),normalMap:this.texture('environment/'+kind+'-normal.jpg'),normalScale:new T.Vector2(.25,.25),color:kind==='pine'?'#d5e8c9':'#d2e8b6',alphaTest:.42,side:T.DoubleSide,roughness:.92,envMapIntensity:.55});
    mat.onBeforeCompile=s=>{s.uniforms.uForestWind=this.wind;s.vertexShader='uniform float uForestWind;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 forestAnchor=instanceMatrix[3].xyz;
        float forestPhase=forestAnchor.x*.23+forestAnchor.z*.17;
        float forestFlex=pow(clamp(position.y/9.0,0.0,1.0),1.5);
        transformed.x+=sin(uForestWind*1.4+forestPhase+position.y*.7)*.065*forestFlex;
        transformed.z+=cos(uForestWind*.95+forestPhase)*.045*forestFlex;
      #endif
    `);s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * .12;');};
    mat.customProgramCacheKey=()=>key;this.materials.set(key,mat);return mat;
  }
}

// Stable metre-based texel density on every box face, independent of object width.
export function worldUV(geometry,scale=1){const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv;for(let i=0;i<p.count;i++){const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(ny>nx&&ny>nz)uv.setXY(i,p.getX(i)*scale,p.getZ(i)*scale);else if(nx>nz)uv.setXY(i,p.getZ(i)*scale,p.getY(i)*scale);else uv.setXY(i,p.getX(i)*scale,p.getY(i)*scale);}uv.needsUpdate=true;return geometry;}
