import * as T from './assets/three.module.js';
import {EnvironmentMaterials,trailTextures} from './environment-materials.js?v=trail-materials';
import {createNightSky} from './night-sky.js?v=style-20261124';
import {createRealmMarks} from './realm-marks.js?v=style-20261124';

// Palettes and mark-making are taken from the four original Flanders label artworks.
export const REALM_THEMES={
  ivan:{id:'ivan',name:'Живая картина',palette:['#17234e','#304f94','#4878ae','#ddae3f','#f1d375','#466b59'],ground:'#bd953d',road:'#e4b954',water:'#335f96',fog:'#7898ae',skyTop:'#15264f',skyHorizon:'#365c92',sun:'#ffe09a',sunIntensity:2.9,ambient:'#bfcde0',ambientIntensity:1.75,groundAmbient:'#b99049',accent:'#f1c456',foliage:{dark:'#123d4d',light:'#57887a'},map:{land:'#b69b48',water:'#314e7e',road:'#f4d38a',ink:'#172b51'},surface:{lime:['#ead6a1','#d6b96e','#819c9b'],timber:['#5a614e','#a29158','#4b5d61'],brick:['#9b6745','#d49356','#755547'],terracotta:['#304f87','#5385b0','#1d315a'],slate:['#304c86','#5e85b0','#213355'],stone:['#718b91','#bda37d','#3e596e'],bark:['#2c5361','#56776b','#243b50'],ground:['#b28b32','#ddae3f','#80925a'],cloth:['#8a6953','#e3c394','#627e88']}},
  granat:{id:'granat',name:'Гранатовый квартал',palette:['#451b40','#762b58','#b83d67','#e34c75','#e29d8e','#e5b45c'],ground:'#78445d',road:'#b27578',water:'#52385f',fog:'#b477a2',skyTop:'#361c4e',skyHorizon:'#d7799f',sun:'#ffc37a',sunIntensity:2.5,ambient:'#e9b8db',ambientIntensity:1.9,groundAmbient:'#6d385d',accent:'#ffbc60',foliage:{dark:'#56224f',light:'#ad526a'},map:{land:'#784457',water:'#45264f',road:'#e8ac98',ink:'#f7d8ae'},surface:{lime:['#d29794','#b65d79','#efc4a2'],timber:['#552b45','#8e4c66','#ac6b76'],brick:['#a64b63','#d87880','#6f2d52'],terracotta:['#943355','#d55c74','#572547'],slate:['#45284f','#804c7d','#a87693'],stone:['#8c6070','#c39298','#65435c'],bark:['#5c3550','#94606a','#442c44'],ground:['#6b4059','#995f71','#b78486'],cloth:['#7f2b5b','#c64670','#e1a17c']}},
  shaman:{id:'shaman',name:'Лес тихих огней',palette:['#142e3c','#164b53','#2a6867','#6e8e75','#d69245','#efb86a'],ground:'#254e4a',road:'#6e7657',water:'#1a5863',fog:'#326a6b',skyTop:'#0c2538',skyHorizon:'#28616a',sun:'#e6bd79',sunIntensity:1.7,ambient:'#a1c7bc',ambientIntensity:1.85,groundAmbient:'#274d45',accent:'#f1a44d',foliage:{dark:'#0c343d',light:'#467c6d'},map:{land:'#264f4b',water:'#112f41',road:'#b39a63',ink:'#efbd79'},surface:{lime:['#628076','#a3a589','#376160'],timber:['#234c4b','#527269','#8b9270'],brick:['#63715b','#a68a61','#354f4c'],terracotta:['#234f56','#4d7774','#123643'],slate:['#173d49','#37666b','#64877d'],stone:['#3f6663','#7f9280','#244d53'],bark:['#244e4d','#56786b','#183941'],ground:['#244d47','#476955','#7a805d'],cloth:['#234551','#447375','#d19653']}},
  ermak:{id:'ermak',name:'Край золотого ветра',palette:['#302d27','#5e5944','#888569','#bba36d','#d6a34b','#f3c55c'],ground:'#8a7b51',road:'#b8a06b',water:'#42595b',fog:'#b6ab83',skyTop:'#544b3b',skyHorizon:'#d5bd80',sun:'#ffd475',sunIntensity:3.0,ambient:'#e5d4aa',ambientIntensity:1.65,groundAmbient:'#5c5a40',accent:'#edb445',foliage:{dark:'#384c42',light:'#7f8a5d'},map:{land:'#8e805b',water:'#3f5351',road:'#e1c187',ink:'#322d26'},surface:{lime:['#c2b38a','#e4d0a0','#8c8a6c'],timber:['#5b5540','#9c8654','#b29a68'],brick:['#82664a','#b08b54','#544a39'],terracotta:['#6d7160','#a4a48a','#4d574c'],slate:['#5a675d','#8a9581','#b5b69a'],stone:['#747b67','#afad83','#4f5b52'],bark:['#4a5946','#7b8059','#a39969'],ground:['#81774e','#b19961','#c7b179'],cloth:['#6b6f50','#a08e5b','#ddb255']}}
};
const NIGHT={
 ivan:{fog:'#14283f',skyTop:'#04091a',skyHorizon:'#172e51',sun:'#c7c9e8',sunIntensity:1.55,ambient:'#91aace',ambientIntensity:.98,groundAmbient:'#182928',ground:'#596246',road:'#9a8b66',foliage:{dark:'#183a49',light:'#508093'}},
 granat:{fog:'#172233',skyTop:'#080c1a',skyHorizon:'#252e47',sun:'#b5c6e1',sunIntensity:1.35,ambient:'#9caec4',ambientIntensity:.88,groundAmbient:'#252b29',ground:'#50534c',road:'#8f938f',foliage:{dark:'#293e35',light:'#82977d'}},
 shaman:{fog:'#0d282c',skyTop:'#030c16',skyHorizon:'#123b41',sun:'#b1d9d3',sunIntensity:1.20,ambient:'#7fa5b0',ambientIntensity:1.02,groundAmbient:'#132c25',ground:'#344b3e',road:'#788177',foliage:{dark:'#123d35',light:'#6d9b88'}},
 ermak:{fog:'#1b2a37',skyTop:'#060d19',skyHorizon:'#273745',sun:'#d2c7a7',sunIntensity:1.65,ambient:'#a5b1be',ambientIntensity:.80,groundAmbient:'#202b29',ground:'#6d6c56',road:'#a3997d',foliage:{dark:'#273d34',light:'#8b9976'}}
};
for(const id of Object.keys(NIGHT))Object.assign(REALM_THEMES[id],NIGHT[id],{water:id==='shaman'?'#102c32':id==='granat'?'#172336':'#11283a'});
Object.assign(REALM_THEMES.granat.surface,{lime:['#d1c6ae','#bcb6a4','#929b91'],timber:['#61523d','#827359','#a19176'],stone:['#7a8586','#a5aba3','#505c61'],bark:['#465342','#69745d','#343f35']});
const TAU=Math.PI*2;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function canvas(size,w=size){const cv=document.createElement('canvas');cv.width=w;cv.height=size;return[cv,cv.getContext('2d')];}
const texture=cv=>{const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;};
function choose(arr,rng){return arr[Math.floor(rng()*arr.length)];}
function line(c,x,y,length,angle,width,color,bend=.15){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.beginPath();c.moveTo(x,y);const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;c.quadraticCurveTo(x+dx*.45-dy*bend,y+dy*.45+dx*bend,x+dx,y+dy);c.stroke();}
function grain(c,size,rng,amount=16000){for(let i=0;i<amount;i++){c.fillStyle=rng()>.46?'#ffffff0c':'#10162213';c.fillRect(rng()*size,rng()*size,1+rng()*1.4,1+rng()*1.4);}}
function petal(c,x,y,r,rotation,color){c.save();c.translate(x,y);c.rotate(rotation);c.fillStyle=color;c.beginPath();c.moveTo(0,r*.68);c.bezierCurveTo(-r*.7,-r*.1,-r*.55,-r*.95,0,-r);c.bezierCurveTo(r*.55,-r*.95,r*.7,-r*.1,0,r*.68);c.fill();c.restore();}

function paintedSurface(id,name){
 const size=512,[cv,c]=canvas(size),[hc,h]=canvas(size),rng=seeded(7931+id.length*97),theme=REALM_THEMES[id],base=id==='granat'?'#6e253e':theme.surface.cloth[0];c.fillStyle=base;c.fillRect(0,0,size,size);h.fillStyle='#808080';h.fillRect(0,0,size,size);
 for(let i=0;i<15000;i++){const x=rng()*size,y=rng()*size;c.fillStyle=rng()>.5?'#ffffff09':'#0000000b';c.fillRect(x,y,1,1);}
 c.strokeStyle='#ffffff08';c.lineWidth=.65;h.strokeStyle='#999999';h.lineWidth=.6;for(let x=0;x<size;x+=2){for(const context of[c,h]){context.beginPath();context.moveTo(x,0);context.lineTo(x,size);context.stroke();}}c.strokeStyle='#0000000d';for(let y=0;y<size;y+=3){c.beginPath();c.moveTo(0,y);c.lineTo(size,y);c.stroke();}
 c.strokeStyle=theme.accent+'66';c.lineWidth=1.1;for(const y of[13,19,493,499]){c.beginPath();c.moveTo(0,y);c.lineTo(size,y);c.stroke();}
 if(id==='granat')for(const y of[39,473])for(let x=32;x<size;x+=64){petal(c,x-5,y,8,-.4,'#c19b5c99');petal(c,x+5,y,8,.4,'#c19b5c99');}
 else if(id==='shaman'){c.strokeStyle=theme.accent+'80';c.lineWidth=1.4;for(const y of[40,472]){c.beginPath();for(let x=0;x<=size;x+=10)c.lineTo(x,y+(Math.round(x/10)%2?9:-9));c.stroke();}}
 else if(id==='ermak'){for(const y of[40,472])for(let x=24;x<size;x+=48){line(c,x-5,y-4,13,.65,1,'#c9aa6680',0);line(c,x+5,y-4,13,2.5,1,'#c9aa6680',0);}}
 const bump=texture(hc);bump.colorSpace=T.NoColorSpace;return{map:texture(cv),bump};
}

export class RealmArt{
  constructor(realmId='ivan'){this.id=REALM_THEMES[realmId]?realmId:'ivan';this.theme=REALM_THEMES[this.id];this.materials=new Map();this.surfaces=new Map();this.base=new EnvironmentMaterials();this.wind=this.base.wind;this.time={value:0};this.skyGroup=null;this.extraTextures=new Set();this.marks=createRealmMarks(this.id);}
  texture(file,srgb=false){return this.base.texture(file,srgb);}
  material(name,tint='#ffffff',normalStrength=.45){
    if(name==='foliage')return this.foliage('pine');const key=name+tint+normalStrength;if(this.materials.has(key))return this.materials.get(key);let mat;
    if(name==='metal'||name==='gold')mat=new T.MeshStandardMaterial({color:name==='gold'?this.theme.accent:tint==='#ffffff'?'#78858c':tint,metalness:name==='gold'?.68:.65,roughness:name==='gold'?.38:.52});
    else if(name==='cloth'){if(!this.surfaces.has('cloth'))this.surfaces.set('cloth',paintedSurface(this.id,'cloth'));const s=this.surfaces.get('cloth');mat=new T.MeshStandardMaterial({map:s.map,bumpMap:s.bump,bumpScale:.009,roughness:.72,side:T.DoubleSide});}
    else if(name==='ground'){mat=new T.MeshStandardMaterial({map:this.base.texture(this.id==='ivan'?'realm-style/ivan-ground-painted.jpg':'ground-diff.jpg',true),normalMap:this.base.texture('ground-normal.jpg'),roughnessMap:this.base.texture('ground-rough.jpg'),normalScale:new T.Vector2(this.id==='ivan'?.44:.64,this.id==='ivan'?.44:.64),color:this.id==='ivan'?'#dec497':'#c9c5aa',roughness:.9});}
    else{const source=['lime','timber','brick','terracotta','bark','stone','slate'].includes(name)?name:'stone';const realmTint=new T.Color(this.theme.surface[source]?.[0]||'#bac1bb').lerp(new T.Color('#ffffff'),this.id==='ivan'?.28:this.id==='shaman'?.40:.65);const requested=new T.Color(tint).lerp(new T.Color('#ffffff'),.72);realmTint.multiply(requested);mat=this.base.pbr(source,'#'+realmTint.getHexString(),normalStrength).clone();mat.roughness=.92;}
    this.stylize(mat,name);this.materials.set(key,mat);return mat;
  }
  pbr(name,tint,normalStrength){return this.material(name,tint,normalStrength);}
  foliage(kind='pine'){
    const key='foliage-'+kind;if(this.materials.has(key))return this.materials.get(key);const mat=this.base.foliage(kind).clone(),original=this.base.foliage(kind).onBeforeCompile,tint=new T.Color(this.theme.foliage.light).lerp(new T.Color('#ffffff'),this.id==='shaman'?.30:this.id==='ivan'?.26:.55);mat.color.copy(tint);mat.alphaTest=.38;mat.onBeforeCompile=s=>{original(s);s.fragmentShader=s.fragmentShader.replace('diffuseColor.rgb * .12','diffuseColor.rgb * .035');};this.stylize(mat,key);this.materials.set(key,mat);return mat;
  }
  stylize(mat,name){
    const original=mat.onBeforeCompile,id=this.id,character=name.startsWith('character-');
    // Material colors and textures are uniforms. Only code variants need unique GPU programs.
    const shaderKind=character?'character':name.startsWith('foliage-')?'foliage':name==='terrain'||name==='living-grass'?name:'surface';mat.onBeforeCompile=s=>{original?.(s);s.uniforms.realmArtTime=this.time;s.uniforms.uRealmMarks={value:this.marks};s.vertexShader='varying vec3 vRealmArtPosition;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 realmArtWorld=vec4(transformed,1.0);
#ifdef USE_INSTANCING
realmArtWorld=instanceMatrix*realmArtWorld;
#endif
vRealmArtPosition=(modelMatrix*realmArtWorld).xyz;
#include <project_vertex>`);s.fragmentShader='varying vec3 vRealmArtPosition;uniform float realmArtTime;uniform sampler2D uRealmMarks;\n'+s.fragmentShader;
      let effect='';if(!character){effect=`vec3 realmN=abs(inverseTransformDirection(normal,viewMatrix));vec2 realmUV=realmN.y>max(realmN.x,realmN.z)?vRealmArtPosition.xz:realmN.x>realmN.z?vRealmArtPosition.zy:vRealmArtPosition.xy;float realmInk=texture2D(uRealmMarks,realmUV*.20).r;float realmNear=1.-smoothstep(24.,90.,length(cameraPosition-vRealmArtPosition));`;
       if(id==='ivan')effect+=`float brushLight=(realmInk-.52)*.43*realmNear;outgoingLight*=1.+brushLight;outgoingLight+=vec3(.007,.014,.034)*(1.-smoothstep(.015,.13,dot(outgoingLight,vec3(.3,.59,.11))))*.32;`;
       else if(id==='granat')effect+=`float printShadow=(1.-realmInk)*.14*realmNear;outgoingLight*=1.-printShadow;vec3 printBands=floor(outgoingLight*12.+.5)/12.;outgoingLight=mix(outgoingLight,printBands,.10*smoothstep(.08,.4,dot(outgoingLight,vec3(.3,.59,.11))));`;
       else if(id==='shaman')effect+=`outgoingLight*=1.-(1.-realmInk)*.26*realmNear;float inkShadow=1.-smoothstep(.035,.18,dot(outgoingLight,vec3(.3,.59,.11)));outgoingLight=mix(outgoingLight,outgoingLight*vec3(.77,1.05,1.13),inkShadow*.38);`;
       else effect+=`float etch=(1.-realmInk)*.32*realmNear;outgoingLight*=1.-etch;float paperWarm=smoothstep(.035,.25,dot(outgoingLight,vec3(.3,.59,.11)));outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.12,1.04,.85),paperWarm*.32);`;
      }s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',effect+'\n#include <opaque_fragment>');};mat.customProgramCacheKey=()=>`realm-style-${id}-${shaderKind}`;
  }
  groundMaterial(){const mat=this.material('ground').clone();this.stylize(mat,'terrain');const previous=mat.onBeforeCompile;
    const [colorFile,normalFile]=trailTextures(this.id),detail=this.base.texture(colorFile,true);
    const paving=this.id==='granat'?detail:null;mat.onBeforeCompile=shader=>{previous(shader);shader.uniforms.uTerrainDetail={value:detail};shader.fragmentShader='uniform sampler2D uTerrainDetail;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
      vec2 terrainUv=vRealmArtPosition.xz*vec2(.26,-.26);
      vec3 closeColor=texture2D(map,terrainUv).rgb;
      vec3 rotatedColor=texture2D(map,mat2(.8,-.6,.6,.8)*terrainUv*.37+vec2(.27,.13)).rgb;
      float macro=.5+.5*sin(vRealmArtPosition.x*.063+sin(vRealmArtPosition.z*.041)*2.0)*cos(vRealmArtPosition.z*.053);
      vec3 soil=mix(closeColor,rotatedColor,.32);
      float nearGrain=1.-smoothstep(8.,34.,length(cameraPosition-vRealmArtPosition));
      vec3 closeSurface=texture2D(uTerrainDetail,vRealmArtPosition.xz*vec2(.59,-.59)).rgb;
      float grain=dot(closeSurface,vec3(.30,.59,.11));
      soil*=mix(1.,.88+grain*.51,nearGrain);
      ${this.id==='granat'?'':'soil=mix(soil,closeSurface,.28+nearGrain*.14);'}
      vec3 moss=soil*vec3(.66,.87,.65);
      vec3 surface=mix(soil,moss,smoothstep(.15,.8,macro)*.66);
      ${this.id==='ivan'?"surface=soil*mix(vec3(.88,.77,.71),vec3(1.12,.98,.78),smoothstep(.1,.86,macro));":this.id==='shaman'?"surface=soil*vec3(.60,.98,.90);":this.id==='ermak'?"surface=soil*vec3(1.09,1.04,.79);":''}
      ${this.id==='granat'?"float city=1.-smoothstep(56.,80.,length(vRealmArtPosition.xz));surface=mix(surface,closeSurface*vec3(.92,.92,.93),city);":''}
      diffuseColor.rgb*=surface;
      #endif`);
      // Keep the relief registered with the colour: metre-based UVs also match
      // the separate plaza mesh. The cobbled district has its own stone relief.
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `#ifdef USE_NORMALMAP
        vNormalMapUv=vRealmArtPosition.xz*vec2(.26,-.26);
        #endif
        #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=vRealmArtPosition.xz*vec2(.26,-.26);
        #endif
        #include <project_vertex>`);
      if(paving){
        shader.uniforms.uStoneNormal={value:this.base.texture(normalFile)};
        shader.fragmentShader='uniform sampler2D uStoneNormal;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',
          T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', `vec3 stoneN=texture2D(uStoneNormal,vRealmArtPosition.xz*vec2(.59,-.59)).xyz*2.-1.;
            mapN=normalize(mix(mapN,stoneN,city));
            mapN.xy *= normalScale;`));
      }
    };mat.map=mat.map.clone();mat.map.repeat.set(92,92);mat.normalMap=mat.normalMap.clone();mat.normalMap.repeat.set(92,92);mat.roughnessMap=mat.roughnessMap.clone();mat.roughnessMap.repeat.set(92,92);for(const t of[mat.map,mat.normalMap,mat.roughnessMap])this.extraTextures.add(t);this.materials.set('terrain',mat);return mat;}
  roadMaterial(){
    const [color,normal]=trailTextures(this.id);
    const mat=new T.MeshStandardMaterial({
      map:this.base.texture(color,true),normalMap:this.base.texture(normal),
      normalScale:new T.Vector2(.60,.60),roughness:({ivan:.95,granat:.72,shaman:.83,ermak:.92})[this.id],transparent:true,depthWrite:false,
      color:({ivan:'#d6c6a9',granat:'#b8b2af',shaman:'#b7bcaa',ermak:'#d3c3a9'})[this.id]
    });
    this.stylize(mat,'road');
    const base=mat.onBeforeCompile;
    mat.onBeforeCompile=shader=>{
      base(shader);
      shader.vertexShader='attribute float trailCrossing;varying float vTrailCrossing;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTrailCrossing=trailCrossing;');
      shader.fragmentShader='varying float vTrailCrossing;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float edgeNoise=sin(vRealmArtPosition.x*12.7+vRealmArtPosition.z*9.3)*.035+sin(vRealmArtPosition.z*3.1-vRealmArtPosition.x*3.3)*.046;
        diffuseColor.a*=1.-smoothstep(.58,1.0,abs(vTrailCrossing)+edgeNoise);`);
    };
    mat.customProgramCacheKey=()=>`realm-road-${this.id}`;
    this.materials.set('road',mat);
    return mat;
  }

  sky(){if(!this.skyGroup)this.skyGroup=createNightSky(this.id,this.theme,this.time,this.id==='ivan'?this.base.texture('realm-style/ivan-painted-night.jpg',true):null);return this.skyGroup;}
  update(time){this.time.value=time;this.wind.value=time;}
  dispose(){this.marks.dispose();for(const mat of this.materials.values())mat.dispose();for(const tex of this.extraTextures)tex.dispose();for(const tex of this.base.textures.values())tex.dispose();for(const mat of this.base.materials.values())mat.dispose();for(const {map,bump}of this.surfaces.values()){map.dispose();bump.dispose();}if(this.skyGroup)this.skyGroup.traverse(o=>{if(o.isMesh||o.isPoints){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});}
}
