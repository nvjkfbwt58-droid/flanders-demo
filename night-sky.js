import * as T from './assets/three.module.js';

// All values below are scene-linear. The atmosphere stays below bloom threshold;
// only the small stellar cores and the lit centre of the moon carry HDR energy.
const NIGHT={
  ivan:{zenith:[.0014,.0036,.0120],horizon:[.009,.020,.047],cloud:[.016,.034,.075],warm:[.021,.018,.009],moon:'#ffe0a3',moonRadius:5.6,flow:.24,starTint:[.91,.95,1.0]},
  granat:{zenith:[.0015,.0020,.0100],horizon:[.009,.012,.030],cloud:[.025,.014,.039],warm:[.021,.014,.012],moon:'#ffd0ae',moonRadius:5.2,flow:.08,starTint:[.96,.96,1.0]},
  shaman:{zenith:[.0010,.0050,.0100],horizon:[.004,.023,.031],cloud:[.008,.041,.044],warm:[.024,.023,.011],moon:'#efd5a1',moonRadius:5.0,flow:.11,starTint:[.88,1.0,.97]},
  ermak:{zenith:[.0025,.0040,.0110],horizon:[.011,.022,.040],cloud:[.020,.031,.049],warm:[.040,.029,.012],moon:'#f7c77d',moonRadius:5.9,flow:.07,starTint:[1.0,.96,.88]}
};
const TAU=Math.PI*2;
const random=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};

const atmosphereVertex=`
  varying vec3 vSkyDirection;
  void main(){
    vSkyDirection=normalize(position);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
  }
`;
const atmosphereFragment=`
  precision highp float;
  varying vec3 vSkyDirection;
  uniform float uTime;
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uCloud;
  uniform vec3 uWarm;
  uniform float uFlow;
  uniform int uRealm;
  uniform sampler2D uPaintedSky;
  float hash31(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float noise3(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),
                   mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),
                   mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  float fbm(vec3 p){
    float value=0.0,weight=.55;
    for(int i=0;i<4;i++){
      value+=noise3(p)*weight;
      p=p*2.03+vec3(11.2,7.8,2.4);
      weight*=.48;
    }
    return value;
  }
  void main(){
    vec3 direction=normalize(vSkyDirection);
    float elevation=max(direction.y,0.0);
    float gradient=pow(elevation,.43);
    vec3 colour=mix(uHorizon,uZenith,gradient);
    // Slow atmospheric flow rather than a bright, painted panorama.
    float turn=sin(direction.y*5.5+direction.x*2.1+uTime*.006)*uFlow;
    mat2 rotation=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
    vec3 sampleDirection=direction;
    sampleDirection.xz=rotation*sampleDirection.xz;
    vec3 p=sampleDirection*4.6+vec3(uTime*.0018,0.0,uTime*.0009);
    float broad=noise3(p*.53+vec3(1.7,0.0,4.2));
    float detail=fbm(p+vec3(broad*.85,broad*.35,broad*.70));
    float wisps=pow(smoothstep(.45,.78,detail),1.8);
    float cloudAltitude=smoothstep(-.04,.17,direction.y)*(1.0-smoothstep(.82,.99,direction.y));
    colour+=uCloud*wisps*.40*cloudAltitude;
    vec3 bandDirection=normalize(vec3(.44,.22,.87));
    float dustBand=pow(max(0.0,1.0-abs(dot(direction,bandDirection))*1.72),5.0);
    colour+=uCloud*dustBand*(.075+detail*.14)*cloudAltitude;
    float horizonGlow=exp(-direction.y*direction.y*62.0);
    colour+=uHorizon*horizonGlow*.16;
    // A minute warm haze low in the west, never a full-sky exposure lift.
    float warmHaze=pow(max(0.0,dot(direction,normalize(vec3(-.7,.07,.55)))),12.0);
    colour+=uWarm*warmHaze*horizonGlow*.20;
    // Each sky has the mark-making of its label, held inside the night exposure.
    float azimuth=atan(direction.z,direction.x);
    vec2 labelUv=vec2(azimuth/6.2831853+.5,asin(clamp(direction.y,-1.,1.))/3.14159265+.5);
    if(uRealm==0){
      vec2 paintUv=vec2(fract(labelUv.x*2.+.04),clamp(.5+(labelUv.y-.5)*1.65,0.,1.));vec3 paint=texture2D(uPaintedSky,paintUv).rgb;colour=mix(colour,paint*.88,.92);
    }else if(uRealm==1){
      float motif=0.;for(int i=0;i<3;i++){float f=float(i);vec2 d=labelUv-vec2(.12+f*.33,.61+.025*sin(f));d.x=fract(d.x+.5)-.5;d.y*=.83;float a=atan(d.y,d.x),r=length(d);float petalRadius=.040+.016*cos(a*5.);motif+=exp(-pow((r-petalRadius)/.012,2.))*(1.-smoothstep(.06,.1,r));}
      colour+=vec3(.044,.018,.075)*motif*.43*cloudAltitude;
    }else if(uRealm==2){
      float wave=.23+.055*sin(azimuth*3.1)+.022*sin(azimuth*7.+uTime*.012);float band=exp(-pow((direction.y-wave)/.035,2.));float edge=exp(-pow((direction.y-wave-.047)/.012,2.));float cuts=.72+.28*smoothstep(-.15,.8,sin(azimuth*44.));colour+=vec3(.012,.068,.064)*(band*.46+edge*.16)*cuts;
    }else{
      float contour=pow(.5+.5*cos(direction.y*178.+sin(azimuth*3.)*4.),24.);float horizonBand=exp(-pow((direction.y-.18)/.16,2.));float meridian=pow(abs(sin(azimuth*9.)),100.)*.26;colour+=vec3(.055,.043,.021)*(contour*.15+meridian)*horizonBand;
    }
    if(direction.y<0.0)colour=mix(colour,uZenith*.68,smoothstep(0.0,.36,-direction.y));
    colour+=vec3((hash31(direction*1900.0)-.5)*.00028);
    gl_FragColor=vec4(clamp(colour,vec3(0.0),vec3(.16)),1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const starVertex=`
  attribute vec3 aRadiance;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vStarRadiance;
  void main(){
    float twinkle=.87+.105*sin(uTime*aSpeed+aPhase)+.035*sin(uTime*aSpeed*.37+aPhase*.73);
    vStarRadiance=aRadiance*twinkle;
    vec4 viewPosition=modelViewMatrix*vec4(position,1.0);
    gl_Position=projectionMatrix*viewPosition;
    gl_PointSize=aSize*uPixelRatio;
  }
`;
const starFragment=`
  precision highp float;
  varying vec3 vStarRadiance;
  void main(){
    vec2 p=gl_PointCoord*2.0-1.0;
    float radiusSquared=dot(p,p);
    if(radiusSquared>1.0)discard;
    float core=exp(-radiusSquared*5.9);
    float edge=1.0-smoothstep(.62,1.0,radiusSquared);
    gl_FragColor=vec4(vStarRadiance,core*edge);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const moonVertex=`
  varying vec2 vMoonUv;
  void main(){vMoonUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const moonFragment=`
  precision highp float;
  varying vec2 vMoonUv;
  uniform vec3 uMoonColour;
  float lunarNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);
    float b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5453);
    float c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5453);
    float d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5453);
    return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
  }
  void main(){
    vec2 p=vMoonUv*2.0-1.0;
    float radiusSquared=dot(p,p);
    if(radiusSquared>1.0)discard;
    float z=sqrt(max(0.0,1.0-radiusSquared));
    vec3 surfaceNormal=vec3(p,z);
    float light=max(0.0,dot(surfaceNormal,normalize(vec3(-.38,.25,1.0))));
    float mare=lunarNoise(p*3.9+vec2(2.2,5.4))*.62+lunarNoise(p*10.4)*.23+lunarNoise(p*28.0)*.15;
    mare=smoothstep(.29,.73,mare);
    float crater=1.0-smoothstep(.10,.17,length(p-vec2(-.28,.16)));
    crater+=.65*(1.0-smoothstep(.05,.11,length(p-vec2(.26,-.32))));
    float litCore=pow(z,2.8);
    float radiance=(.34+light*.44+litCore*.98)*(1.0-mare*.23-crater*.055);
    float edge=1.0-smoothstep(.962,1.0,radiusSquared);
    gl_FragColor=vec4(uMoonColour*radiance,edge);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const haloFragment=`
  precision highp float;
  varying vec2 vMoonUv;
  uniform vec3 uMoonColour;
  uniform float uTime;
  void main(){
    vec2 p=vMoonUv*2.0-1.0;
    float radiusSquared=dot(p,p);
    float outer=exp(-radiusSquared*5.7)*.030;
    float inner=exp(-radiusSquared*34.0)*.065;
    float alpha=(outer+inner)*(1.0-smoothstep(.72,1.0,radiusSquared));
    alpha*=.985+.015*sin(uTime*.12);
    gl_FragColor=vec4(uMoonColour*.42,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createNightSky(realmId='ivan',theme={},timeUniform={value:0},paintedSky=null){
  const palette=NIGHT[realmId]||NIGHT.ivan,group=new T.Group();
  group.name='realm-night-sky';group.userData.realmId=realmId;group.userData.skipHeight=true;group.userData.ignoreCollision=true;
  const time=timeUniform&&typeof timeUniform==='object'?timeUniform:{value:0};
  const atmosphere=new T.ShaderMaterial({vertexShader:atmosphereVertex,fragmentShader:atmosphereFragment,uniforms:{uTime:time,uZenith:{value:new T.Vector3(...palette.zenith)},uHorizon:{value:new T.Vector3(...palette.horizon)},uCloud:{value:new T.Vector3(...palette.cloud)},uWarm:{value:new T.Vector3(...palette.warm)},uFlow:{value:palette.flow},uRealm:{value:['ivan','granat','shaman','ermak'].indexOf(realmId)},uPaintedSky:{value:paintedSky}},side:T.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:true});
  const dome=new T.Mesh(new T.SphereGeometry(555,64,36),atmosphere);dome.name='night-atmosphere';dome.renderOrder=-1000;group.add(dome);

  const count=1680,rng=random(84037+realmId.length*719),positions=new Float32Array(count*3),radiance=new Float32Array(count*3),sizes=new Float32Array(count),phases=new Float32Array(count),speeds=new Float32Array(count);
  for(let i=0;i<count;i++){
    const y=.022+rng()*.978,azimuth=rng()*TAU,horizontal=Math.sqrt(1-y*y),radius=480;
    positions.set([Math.cos(azimuth)*horizontal*radius,y*radius,Math.sin(azimuth)*horizontal*radius],i*3);
    const intensity=.28+Math.pow(rng(),7.5)*5.2,temperature=rng(),base=temperature<.18?[1.0,.80,.55]:temperature>.82?[.64,.79,1.0]:[.88,.94,1.0],horizonFade=T.MathUtils.smoothstep(y,.025,.17);
    radiance.set(base.map((channel,j)=>channel*palette.starTint[j]*intensity*horizonFade),i*3);
    sizes[i]=.95+Math.sqrt(intensity)*.72;if(i<24){const majorY=.12+rng()*.42,majorA=rng()*TAU,majorR=Math.sqrt(1-majorY*majorY);positions.set([Math.cos(majorA)*majorR*480,majorY*480,Math.sin(majorA)*majorR*480],i*3);radiance.set([3.0,2.55,1.70],i*3);sizes[i]=3.1+rng()*1.3;}phases[i]=rng()*TAU;speeds[i]=.40+rng()*.76;
  }
  const starGeometry=new T.BufferGeometry();starGeometry.setAttribute('position',new T.BufferAttribute(positions,3));starGeometry.setAttribute('aRadiance',new T.BufferAttribute(radiance,3));starGeometry.setAttribute('aSize',new T.BufferAttribute(sizes,1));starGeometry.setAttribute('aPhase',new T.BufferAttribute(phases,1));starGeometry.setAttribute('aSpeed',new T.BufferAttribute(speeds,1));
  const starUniforms={uTime:time,uPixelRatio:{value:1}},starMaterial=new T.ShaderMaterial({vertexShader:starVertex,fragmentShader:starFragment,uniforms:starUniforms,transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:true,blending:T.AdditiveBlending});
  const stars=new T.Points(starGeometry,starMaterial);stars.name='distant-twinkling-stars';stars.renderOrder=-990;stars.userData.starCount=count;group.add(stars);

  const moonColour=new T.Color(palette.moon),direction=new T.Vector3(-.30,.25,-.90).normalize(),moonPosition=direction.multiplyScalar(450),moonRadius=palette.moonRadius;
  const haloMaterial=new T.ShaderMaterial({vertexShader:moonVertex,fragmentShader:haloFragment,uniforms:{uTime:time,uMoonColour:{value:moonColour}},transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:true,blending:T.AdditiveBlending});
  const halo=new T.Mesh(new T.PlaneGeometry(moonRadius*9,moonRadius*9),haloMaterial);halo.name='warm-moon-atmosphere';halo.position.copy(moonPosition);halo.lookAt(0,0,0);halo.renderOrder=-980;group.add(halo);
  const moonMaterial=new T.ShaderMaterial({vertexShader:moonVertex,fragmentShader:moonFragment,uniforms:{uMoonColour:{value:moonColour}},transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:true});
  const moon=new T.Mesh(new T.CircleGeometry(moonRadius,72),moonMaterial);moon.name='warm-distant-moon';moon.position.copy(moonPosition);moon.lookAt(0,0,0);moon.renderOrder=-970;group.add(moon);

  // Centre the celestial geometry on each render camera, including reflection cameras.
  // This avoids false stellar parallax while walking through a large world.
  const cameraPosition=new T.Vector3();
  const followCamera=(renderer,scene,camera)=>{
    camera.getWorldPosition(cameraPosition);
    if(group.parent)group.parent.worldToLocal(cameraPosition);
    group.position.copy(cameraPosition);group.updateMatrixWorld(true);
    starUniforms.uPixelRatio.value=Math.min(2,renderer.getPixelRatio());
  };
  group.traverse(object=>{
    if(!object.isMesh&&!object.isPoints)return;
    object.frustumCulled=false;object.castShadow=false;object.receiveShadow=false;
    object.userData.skipHeight=true;object.userData.ignoreCollision=true;
    object.onBeforeRender=followCamera;
  });
  return group;
}
