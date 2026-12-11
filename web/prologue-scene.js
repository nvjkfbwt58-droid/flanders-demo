import * as T from './assets/three.module.js';
import {worldUV} from './environment-materials.js?v=world-ready-20261127';
import {buildReadingShelf,buildDeskObjects,buildBottleShelf,buildGlovedGrip,buildWallChart} from './prologue-props.js?v=closeup';
import {buildRainyLane} from './prologue-street.js?v=closeup';
import {createLanternGlow} from './lantern-glow.js';
import {THRESHOLD,CLEAR_THRESHOLD} from './prologue-camera.js?v=threshold';
import {renderBudget} from './render-budget.js?v=mobile-performance';

const mix = T.MathUtils.lerp;
const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b);

export class PrologueScene {
  constructor(host) {
    this.host = host;
    this.touch=document.documentElement.classList.contains('iphone')||matchMedia('(pointer: coarse)').matches;
    this.scene = new T.Scene();
    this.scene.background = new T.Color('#142638');
    this.scene.fog = new T.Fog('#1d2b40', 12, 72);
    this.camera = new T.PerspectiveCamera(54, 1, .045, 650);
    this.renderer = new T.WebGLRenderer({alpha:true,antialias:!this.touch,powerPreference:'high-performance'});
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    host.append(this.renderer.domElement);

    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.autoUpdate=false;
    this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.lastShadow=-Infinity;
    this.renderer.setClearColor(0x000000,0);
    this.textures = new Map();
    this.materialLoads = [];
    this.loader = new T.TextureLoader();
    this.joinery = new Set();
    this.wood = this.shopSurface('walnut','#d8c8b7',.44,.93,true);
    this.darkWood = this.shopSurface('walnut','#8b7562',.54,.95,true);
    this.floorWood = this.shopSurface('oak','#b7a99a',.60,.91,true);
    this.floorDark = this.shopSurface('oak','#958d82',.56,.95,true);
    this.lime = this.shopSurface('plaster','#e0d1b4',.51,.99);
    this.brick = this.surface('environment/brick','#667a8b',.84);
    this.metal = this.makeBrass();
    this.brassLight = this.metal.clone();
    this.brassLight.color.set('#c08a4d');
    this.brassLight.roughness=.38;
    this.scene.add(new T.HemisphereLight('#abc3df','#6a4b35',1.34));
    this.cold = new T.DirectionalLight('#89b9fa',1.4);
    this.cold.position.set(-2,4,-7);
    this.scene.add(this.cold);
    const fill=new T.PointLight('#efaa67',19,10);
    fill.position.set(-3,2.6,2.4);
    this.scene.add(fill);
    this.deskLight=new T.SpotLight('#ffcb9c',16,5,Math.PI*.29,.83,2);
    this.deskLight.position.set(-.25,1.58,.42);
    this.deskLight.target.position.set(-.9,.84,.74);
    this.deskLight.castShadow=true;
    this.deskLight.shadow.mapSize.set(1024,1024);
    this.deskLight.shadow.camera.near=.04;
    this.deskLight.shadow.bias=-.00015;
    this.deskLight.shadow.normalBias=.018;
    this.scene.add(this.deskLight,this.deskLight.target);
    this.buildReflections();

    this.buildRoom();
    this.buildRunner();
    this.buildExterior();
    this.buildLantern();
    this.ready=Promise.all(this.materialLoads);
    this.resize();

  }

  surface(name,color,strength=.65) {
    return new T.MeshStandardMaterial({
      color,map:this.texture(name+'-color.jpg',true),
      normalMap:this.texture(name+'-normal.jpg'),roughnessMap:this.texture(name+'-rough.jpg'),
      normalScale:new T.Vector2(strength,strength),roughness:.93
    });
  }

  shopSurface(name,color,strength,roughness,grain=false) {
    const file=channel=>`intro/materials/${name}-${channel}.webp`;
    const material=new T.MeshStandardMaterial({
      color,map:this.texture(file('color'),true),
      normalMap:this.texture(file('normal')),roughnessMap:this.texture(file('rough')),
      normalScale:new T.Vector2(strength,strength),roughness
    });
    if(grain)this.joinery.add(material);
    return material;
  }

  texture(name,srgb=false) {
    if(this.textures.has(name))return this.textures.get(name);
    const url=new URL('assets/'+name,import.meta.url).href;
    let texture;
    if(name.startsWith('intro/materials/')){
      this.materialLoads.push(new Promise(resolve=>{texture=this.loader.load(url,resolve,undefined,resolve);}));
    }else{
      texture=this.loader.load(url);
    }
    if(srgb)texture.colorSpace=T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=Math.min(12,this.renderer.capabilities.getMaxAnisotropy());
    this.textures.set(name,texture);
    return texture;
  }

  makeBrass() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=256;
    const context=canvas.getContext('2d');
    const data=context.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=4*(y*256+x);
      const n=132+16*Math.sin(y*.66)+12*Math.sin((x+y)*.071)+(x*113+y*719)%29;
      data.data[i]=data.data[i+1]=data.data[i+2]=n;
      data.data[i+3]=255;
    }
    context.putImageData(data,0,0);
    const finish=new T.CanvasTexture(canvas);
    finish.wrapS=finish.wrapT=T.RepeatWrapping;
    this.textures.set('brass-finish',finish);
    return new T.MeshStandardMaterial({color:'#8a5d39',roughness:.82,roughnessMap:finish,bumpMap:finish,bumpScale:.006,metalness:.70,envMapIntensity:1.04});
  }

  buildReflections() {
    const capture=new T.Scene();
    capture.background=new T.Color('#262b32');
    const geometry=new T.PlaneGeometry(5,5);
    const panels=[];
    for(const [color,x,y,z] of [['#ffc58a',-3,3,2],['#a1bef1',1,3,-4],['#a07e56',2,5,1]]) {
      const material=new T.MeshBasicMaterial({color,side:T.DoubleSide});
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);
      mesh.lookAt(0,0,0);
      capture.add(mesh);
      panels.push(material);
    }
    const generator=new T.PMREMGenerator(this.renderer);
    this.reflections=generator.fromScene(capture,.036);
    this.scene.environment=this.reflections.texture;
    generator.dispose();
    panels.forEach(material=>material.dispose());
    geometry.dispose();
  }

  mesh(geometry, material, x, y, z, parent = this.scene) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow=material.isMeshStandardMaterial&&!material.transparent;
    mesh.receiveShadow=mesh.castShadow;
    parent.add(mesh);
    return mesh;
  }

  box(w,h,d,x,y,z,material,parent) {
    const geometry=new T.BoxGeometry(w,h,d);
    if(this.joinery.has(material)){
      // The long direction follows the timber. Each part uses a different cut
      // of the board, keeping the colour, relief and finish registered.
      const dims=[w,h,d],long=dims.indexOf(Math.max(...dims));
      const position=geometry.attributes.position,normal=geometry.attributes.normal,uv=geometry.attributes.uv;
      const offsetX=(Math.sin(x*57+y*31+z*13)+1)*.49;
      const offsetY=(Math.sin(x*17+y*29+z*53)+1)*.49;
      for(let i=0;i<position.count;i++){
        const axis=[Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i))].indexOf(1);
        const axes=[0,1,2].filter(n=>n!==axis);
        const along=axis===long?axes.sort((a,b)=>dims[b]-dims[a])[0]:long;
        const across=axes.find(n=>n!==along);
        const coords=[position.getX(i),position.getY(i),position.getZ(i)];
        uv.setXY(i,coords[across]*1.52+offsetX,coords[along]*.58+offsetY);
      }
    }else if(material===this.lime){
      // Plaster scale is shared across the doorway pieces.
      worldUV(geometry,.78);
      const uv=geometry.attributes.uv,normal=geometry.attributes.normal;
      for(let i=0;i<uv.count;i++){
        const horizontal=Math.abs(normal.getY(i))>.5;
        uv.setXY(i,uv.getX(i)+.78*(Math.abs(normal.getX(i))>.5?z:x),uv.getY(i)+.78*(horizontal?z:y));
      }
    }else{
      worldUV(geometry,.92);
    }
    return this.mesh(geometry,material,x,y,z,parent);
  }

  buildRoom() {
    this.box(9,.22,9,0,-.12,.44,this.floorDark);
    for(let i=0;i<20;i++) {
      const x=-4.33+i*.455;
      const board=this.box(.448,.085,9,x,-.035,.44,i%4===0?this.floorDark:this.floorWood);
      if(i%2===0) board.rotation.y=.0012;
      for(let j=0;j<4;j++){
        const z=-3.6+j*2.35+(i%3)*.51;
        this.box(.439,.004,.014,x,.009,z,this.darkWood);
      }
    }
    for (const x of [-3,3]) this.box(3.3,4,.34,x,2,-4,this.lime);
    this.box(2.8,.73,.36,0,3.55,-4,this.lime);
    this.box(9,.24,10,0,4,.1,this.darkWood);
    for (const x of [-4.3,4.3]) this.box(.36,4,10,x,2,.1,this.lime);
    for (const z of [-3,-.4,2.4,4.5]) this.box(9,.26,.23,0,3.76,z,this.darkWood);
    for (const x of [-1.4,1.4]) this.box(.24,3.2,.43,x,1.6,-4,this.wood);
    this.box(3.1,.23,.55,0,3.16,-4,this.wood);
    const sill=this.surface('environment/brick','#756a62',.62);
    this.box(2.78,.12,.57,0,.035,-3.96,sill);
    for(const x of [-1.52,1.52]){
      this.box(.19,3.35,.17,x,1.68,-3.78,this.darkWood);
      this.box(.034,2.92,.025,x-Math.sign(x)*.072,1.61,-3.673,this.brassLight);
    }
    for(const x of [-3.02,3.02]){
      this.box(2.95,1.25,.085,x,.63,-3.75,this.darkWood);
      this.box(3.1,.084,.145,x,1.28,-3.69,this.wood);
      for(let i=0;i<4;i++)this.box(.49,.95,.038,x-.91+i*.61,.67,-3.68,this.wood);
    }

    this.shutters = new T.Group();
    this.shutters.position.set(1.31,0,-4.05);
    this.scene.add(this.shutters);
    this.box(.08,3.02,2.63,0,1.56,1.27,this.darkWood,this.shutters);
    for(const y of [.6,1.6,2.59]) this.box(.11,.06,2.55,-.06,y,1.26,this.wood,this.shutters);

    const deskX=-1.02, deskZ=.28;
    this.box(2.09,.111,1.207,deskX,.94,deskZ,this.darkWood);
    const top=new T.BoxGeometry(2.12,.032,1.22,3,1,2);
    const pos=top.attributes.position;
    for(let i=0;i<pos.count;i++){
      const side=pos.getY(i)>=0?1:.985;
      pos.setX(i,pos.getX(i)*side);pos.setZ(i,pos.getZ(i)*side);
    }
    top.computeVertexNormals();
    const tex=top.attributes.uv,normal=top.attributes.normal;
    for(let i=0;i<pos.count;i++){
      const across=Math.abs(normal.getY(i))>.6?pos.getZ(i):pos.getY(i);
      tex.setXY(i,across*1.52+.22,pos.getX(i)*.58+.46);
    }
    this.mesh(top,this.wood,deskX,1.001,deskZ);
    for(const z of [-.322,.88]) this.box(2.09,.019,.016,deskX,.971,z,this.wood);
    for(const x of [-1.91,-.14]) for(const z of [-.21,.77]) {
      this.box(.17,.91,.16,x,.47,z,this.darkWood);
    }
    this.box(2.06,.22,.07,deskX,.81,.82,this.darkWood);
    for(const x of [-1.52,-.54]){
      this.box(.89,.155,.037,x,.817,.86,this.wood);
      this.box(.78,.015,.039,x,.873,.875,this.darkWood);
      this.box(.78,.015,.039,x,.761,.875,this.darkWood);
      const pull=this.mesh(new T.TorusGeometry(.045,.009,9,24),this.metal,x,.804,.901);
      pull.rotation.x=-.19;
    }
    buildDeskObjects(this);
    const blotter=this.box(.54,.014,.37,-1.53,1.014,.49,new T.MeshStandardMaterial({color:'#704046',map:this.texture('leather-diff.jpg',true),normalMap:this.texture('leather-normal.jpg'),roughness:.78}));
    blotter.rotation.y=.13;
    this.addLetter();

    buildReadingShelf(this);
    buildWallChart(this);
    for (const z of [-2.18,.97]) this.box(.74,2.76,.11,-3.95,1.61,z,this.darkWood);
    this.box(.6,.11,3.1,-3.94,2.99,-.6,this.wood);
    buildBottleShelf(this);
    this.box(1.7,.1,.76,3.1,1.125,-2.9,this.wood);
    this.box(1.6,.09,.63,3.1,.48,-2.9,this.wood);
    for(const x of [2.4,3.8]) for(const z of [-3.15,-2.62]) this.box(.12,1.08,.12,x,.56,z,this.darkWood);
  }

  addLetter(){
    const paper=document.createElement('canvas');
    paper.width=512;
    paper.height=384;
    const c=paper.getContext('2d');
    const base=c.createRadialGradient(232,141,25,244,179,311);
    base.addColorStop(0,'#e1cba4');base.addColorStop(.75,'#c7ab82');base.addColorStop(1,'#9b7955');
    c.fillStyle=base;c.fillRect(0,0,512,384);
    for(let i=0;i<9500;i++){
      const x=(i*1193%9973)/9973*512,y=(i*3517%9983)/9983*384;
      c.fillStyle=i%3?'#44331f18':'#fbeac143';c.fillRect(x,y,1+(i%7===0?2:0),.7);
    }
    c.lineWidth=2;
    c.strokeStyle='#765b3c70';
    c.beginPath();c.moveTo(6,20);c.lineTo(267,199);c.lineTo(507,18);c.stroke();
    c.strokeStyle='#a48a677b';
    c.beginPath();c.moveTo(4,379);c.lineTo(196,152);c.moveTo(506,379);c.lineTo(324,153);c.stroke();
    const map=new T.CanvasTexture(paper);
    map.colorSpace=T.SRGBColorSpace;
    this.textures.set('envelope',map);
    const material=new T.MeshStandardMaterial({color:'#b8a78c',map,bumpMap:map,bumpScale:.0015,roughness:1.0});
    const envelope=new T.Group();
    envelope.position.set(-.83,1.032,.49);
    envelope.rotation.y=-.19;
    this.scene.add(envelope);
    this.mesh(new T.BoxGeometry(.32,.007,.23),material,0,-.008,0,envelope);
    const seal=new T.MeshStandardMaterial({color:'#8e322b',roughness:.55,metalness:.035});
    const wax=this.mesh(new T.CylinderGeometry(.029,.032,.006,24),seal,0,-.001,-.006,envelope);
    wax.rotation.y=.16;
    const mark=new T.MeshStandardMaterial({map:this.texture('monk.webp',true),color:'#e4ac87',transparent:true,alphaTest:.16,roughness:.82});
    this.mesh(new T.CircleGeometry(.022,29),mark,0,.0027,-.006,envelope).rotation.x=-Math.PI/2;
  }

  buildRunner() {
    const map=this.texture('intro/materials/runner-color.webp',true);
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
    const weave=this.texture('cloth-normal.jpg').clone();
    weave.repeat.set(3,8);
    this.textures.set('runner-weave',weave);
    const wool=new T.MeshPhysicalMaterial({
      map,normalMap:weave,normalScale:new T.Vector2(.29,.29),
      roughness:.93,sheen:.46,sheenColor:new T.Color('#bda887'),sheenRoughness:.76,side:T.DoubleSide
    });
    const mat=this.mesh(new T.PlaneGeometry(1.43,4.1),wool,1.28,.018,-1.25);
    mat.rotation.x=-Math.PI/2;
    mat.castShadow=false;
    const yarn=new T.MeshStandardMaterial({color:'#9b8769',roughness:1});
    for(let i=0;i<31;i++){
      const x=.593+i*.046;
      for(const z of [-3.34,.83]){
        const tassel=this.box(.013,.012,.084+(i%3)*.008,x,.014,z,yarn);
        tassel.rotation.y=(i%5-2)*.08;
        tassel.castShadow=false;
      }
    }
  }

  buildExterior() {
    this.street = new T.Group();
    this.scene.add(this.street);
    const paving=new T.MeshStandardMaterial({map:this.texture('stone-diff.jpg',true),normalMap:this.texture('stone-normal.jpg'),color:'#8292a8',roughness:.44,envMapIntensity:.30});
    paving.roughness=.37;
    this.mesh(worldUV(new T.BoxGeometry(15,.16,39),.72),paving,0,-.13,-21,this.street);
    buildRainyLane(this,this.street);
    this.street.traverse(object=>{if(object.isMesh)object.castShadow=false;});
    const rainPositions=new Float32Array(400*6);
    this.rainSeeds=Array.from({length:400},(_,i)=>new T.Vector3((i*377%829)/63-6.5,(i*193%509)/59,-4.8-(i*139%749)/49));
    const rainGeometry=new T.BufferGeometry();
    rainGeometry.setAttribute('position',new T.BufferAttribute(rainPositions,3));
    this.rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:'#97b9d1',transparent:true,opacity:.38,depthWrite:false}));
    this.rain.frustumCulled=false;
    this.street.add(this.rain);

    const reveal=new T.MeshStandardMaterial({color:'#ffe5a7',emissive:'#ffbc6a',emissiveIntensity:2,transparent:true,opacity:0,depthWrite:false,roughness:.65});
    this.thresholdLight=this.box(2.7,.015,.045,0,.10,THRESHOLD,reveal);
  }

  buildLantern() {
    this.lantern = new T.Group();
    this.scene.add(this.lantern);
    this.lanternOnCounter=new T.Vector3(-.25,1.017,.42);
    this.lantern.position.copy(this.lanternOnCounter);
    const lens=new T.MeshPhysicalMaterial({color:'#bfaa8e',roughness:.31,metalness:.02,transparent:true,opacity:.22,depthWrite:false,clearcoat:.74,clearcoatRoughness:.35,envMapIntensity:.97});
    const brass=this.brassLight,body=this.metal;
    const profile=[[0,0],[.111,0],[.128,.01],[.127,.023],[.115,.034],[.116,.046],[.101,.051]].map(([r,y])=>new T.Vector2(r,y));
    this.mesh(new T.LatheGeometry(profile,32),body,0,0,0,this.lantern);
    this.mesh(new T.CylinderGeometry(.089,.105,.208,30,1,true),lens,0,.155,0,this.lantern).renderOrder=4;
    const cowl=[[.117,0],[.120,.009],[.109,.025],[.078,.053],[.068,.068],[.053,.076],[.051,.095],[.047,.102]].map(([r,y])=>new T.Vector2(r,y));
    this.mesh(new T.LatheGeometry(cowl,32),body,0,.252,0,this.lantern);
    this.mesh(new T.TorusGeometry(.051,.008,12,32),brass,0,.388,0,this.lantern);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,cos=Math.cos(a),sin=Math.sin(a);
      const rail=this.box(.010,.212,.014,cos*.101,.154,sin*.101,body,this.lantern);
      rail.rotation.y=-a;
      const edge=this.box(.003,.205,.003,cos*.108,.153,sin*.108,brass,this.lantern);
      edge.rotation.y=-a;
      this.mesh(new T.CylinderGeometry(.008,.010,.022,10),brass,cos*.105,.064,sin*.105,this.lantern);
      this.mesh(new T.CylinderGeometry(.004,.006,.003,10),body,cos*.061,.327,sin*.061,this.lantern);
    }
    for(const [radius,y] of [[.125,.022],[.116,.034],[.118,.261],[.062,.315]]){
      this.mesh(new T.TorusGeometry(radius,.0035,8,36),brass,0,y,0,this.lantern).rotation.x=Math.PI/2;
    }
    this.mesh(new T.CylinderGeometry(.031,.039,.022,18),body,0,.078,0,this.lantern);
    this.mesh(new T.CylinderGeometry(.009,.013,.028,10),brass,0,.094,0,this.lantern);
    const wick=new T.MeshStandardMaterial({color:'#362720',roughness:1});
    this.mesh(new T.CylinderGeometry(.005,.007,.015,8),wick,0,.110,0,this.lantern);
    this.lanternClock={value:0};
    const flame=createLanternGlow({width:.095,height:.153,haloWidth:.29,haloHeight:.27,clock:this.lanternClock,haloOpacity:.29});
    flame.position.set(0,.156,.014);
    this.lantern.add(flame);
    this.mesh(new T.TorusGeometry(.111,.008,8,24),this.metal,0,.056,0,this.lantern).rotation.x=Math.PI/2;
    this.mesh(new T.TorusGeometry(.103,.008,8,24),this.metal,0,.266,0,this.lantern).rotation.x=Math.PI/2;
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      this.mesh(new T.SphereGeometry(.014,9,7),this.metal,Math.cos(a)*.116,.061,Math.sin(a)*.116,this.lantern);
    }
    this.grip=buildGlovedGrip(this,this.lantern);
    this.lanternLight=new T.PointLight('#ffc080',13,5.5,2);
    this.lanternLight.position.set(0,.19,.09);
    this.lantern.add(this.lanternLight);
  }

  resize() {
    const w=this.host.clientWidth||innerWidth,h=this.host.clientHeight||innerHeight;
    this.camera.aspect=w/h;
    this.camera.fov=w<h?66:54;
    this.camera.updateProjectionMatrix();
    const budget=renderBudget({touch:this.touch,width:w,height:h,ratio:devicePixelRatio});
    this.renderer.setDrawingBufferSize(w,h,this.touch?Math.min(budget.ratio,1.22):budget.ratio);
  }

  draw(frame,time,reduced,world=null) {
    const {id,local:t}=frame;
    const pose=new T.Vector3(.13,1.63,3.7);
    const look=new T.Vector3(-.38,1.25,-2.9);
    let lift=0,shine=0,cameraProgress=0;
    if(id==='arrival'){
      const step=reduced?1:ease(t,0,1);
      pose.set(mix(.13,-.30,step),1.63+(reduced?0:Math.sin(step*17)*.018),mix(3.7,1.84,step));
      look.set(mix(-.38,-.75,step),mix(1.25,1.015,step),mix(-2.9,.45,step));
    }else if(id==='letter'||id==='lantern'){
      pose.set(-.30,1.63,1.84);
      look.set(id==='letter'?-.75:-.25,1.06,.43);
    }else if(id==='portal'){
      const tilt=reduced?1:ease(t,.05,.25),walk=reduced?(t>.43?1:0):ease(t,.29,.62);
      lift=ease(t,0,.22);
      shine=ease(t,.17,.25)*(1-ease(t,.27,.39));
      pose.set(mix(-.30,.72,tilt)*(1-walk),mix(1.63,1.68,walk),mix(1.84,CLEAR_THRESHOLD,walk));
      look.set(mix(-.25,.04,tilt),mix(1.06,1.47,tilt),mix(.43,-12,tilt));
      cameraProgress=reduced?(t>.43?1:0):ease(t,.64,1);
    }
    this.camera.position.copy(pose);
    this.camera.lookAt(look);
    this.camera.updateMatrixWorld();

    if(id==='portal'&&t>=.24&&world&&!this.crossing) {
      this.crossing=world;
      this.street.visible=false;
      this.scene.background=null;
      world.attachPrologue(this.host);
    }
    if(this.crossing)this.crossing.drawPrologue(this.camera,cameraProgress,time);
    this.lanternClock.value=time;
    this.lantern.position.copy(this.lanternOnCounter);
    this.lantern.rotation.z=0;
    this.grip.visible=lift>.25;
    if(lift>0) {
      const handheld=this.camera.localToWorld(new T.Vector3(.43,-.50-.55*ease(cameraProgress,0,.48),-1.11));
      this.lantern.position.lerp(handheld,lift);
      this.lantern.rotation.z=.041*Math.sin(time*3.1)*lift;
    }
    this.lanternLight.position.set(-lift*.07,.19,-lift*.12+.09);
    this.lanternLight.intensity=mix(3.3,1.52,lift)+Math.sin(time*7)*mix(.48,.16,lift);
    this.deskLight.intensity=16*(1-lift);
    this.cold.color.set(this.crossing?'#aabdd6':'#89b9fa');
    this.thresholdLight.material.opacity=shine*.78;
    this.shutters.rotation.y=1.11;
    if(this.street.visible&&!reduced){
      const attr=this.rain.geometry.attributes.position;
      for(let i=0;i<this.rainSeeds.length;i++){
        const {x,y,z}=this.rainSeeds[i],h=(y+160-(time%32)*4.8)%8.5;
        attr.setXYZ(i*2,x,h,z);
        attr.setXYZ(i*2+1,x-.044,h-.27,z+.055);
      }
      attr.needsUpdate=true;
    }
    this.host.style.setProperty('--threshold',String(shine*.23));
    if(cameraProgress>.53&&!this.renderer.domElement.hidden)this.renderer.domElement.hidden=true;
    if(!this.renderer.domElement.hidden){
      if(this.lastShadow===-Infinity||(lift>0&&lift<1&&time-this.lastShadow>=.10)){
        this.renderer.shadowMap.needsUpdate=true;
        this.lastShadow=time;
      }
      this.renderer.render(this.scene,this.camera);
    }
  }

  dispose() {
    this.crossing?.releasePrologue();
    const materials=new Set(),geometries=new Set();
    this.scene.traverse(object=>{
      if(object.geometry)geometries.add(object.geometry);
      if(object.material)materials.add(object.material);
    });
    geometries.forEach(geometry=>geometry.dispose());
    materials.forEach(material=>material.dispose());
    this.reflections.dispose();
    this.textures.forEach(texture=>texture.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}
