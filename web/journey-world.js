import * as T from './assets/three.module.js';
import {World as Navigation} from './world.js';
import {CharacterActor} from './character-actor.js?v=pre-story-models-20261209';
import {RealmArt,REALM_THEMES} from './realm-art.js?v=trail-materials';
import {createHouse} from './environment-architecture.js?v=night-20261124b';
import {queueTree,updateVegetation} from './environment-vegetation.js?v=mobile-performance';
import {mergeGeometries} from './assets/addons/utils/BufferGeometryUtils.js';
import {CollisionWorld,convexHull,pointInPolygon} from './collision.js?v=stability-20261202';
import {REALMS,REALM_ORDER,RELIC_LOCATIONS,CAMPS} from './realm-data.js';
import {canEnter,missionAllowed,activeCargo} from './journey-state.js?v=chapter-order'
import {nextChapterStep} from './keeper-road.js?v=chapter-order';
import {ARTIFACTS} from './artifact-data.js';
import {cameraRelativeMovement,stepAirborne} from './physics.js?v=lantern-20261130';
import {riftPassage,crossedRift,riftReturn,RIFT_REALM} from './rift-data.js';
import {JOG_SPEED,SPRINT_SPEED} from './grounded-gait.js?v=sprint-150';
import {buildRealm} from './realm-layout.js?v=mobile-performance';
import {NightRenderer} from './night-renderer.js?v=mobile-performance';
import {NightLife} from './night-life.js?v=mobile-performance';
import {renderBudget,nextRenderScale} from './render-budget.js?v=mobile-performance';
import {preloadRealmTextures} from './environment-materials.js?v=trail-materials';
import {InteractionPose,interactionStation} from './interaction-pose.js?v=worksites-order';
import {TravelerLantern} from './traveler-lantern.js?v=interactions-20261201';
import {makeCrossing,riverSurface,riverCenter,riverbedAt} from './river-crossing.js';
import {passageCamera,completePassage} from './prologue-camera.js?v=threshold';
const TAU=Math.PI*2,clamp=T.MathUtils.clamp;
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
export class World{
 constructor(host,state,cb){
  this.host=host;this.state=state;this.cb=cb;
  this.graphics={touch:document.documentElement.classList.contains('iphone')||matchMedia('(pointer: coarse)').matches,cores:navigator.hardwareConcurrency,scale:1};
  this.budget=renderBudget({...this.graphics,width:host.clientWidth,height:host.clientHeight,ratio:devicePixelRatio});
  this.viewport={width:0,height:0};this.quietWindows=0;this.nextStats=0;
  this.cameraRay=new T.Raycaster();this.cameraSegment=new T.Box3();this.cameraHits=[];this.cameraCandidates=[];this.blockerBounds=new WeakMap();
  this.shadowAnchor=new T.Vector3();
  this.gaitFloor=(x,z)=>this.floorAt(x,z,this.player.position.y+.45);this.frameSample=[];this.time=0;this.last=0;this.keys={};this.path=[];this.objects=[];this.actors=new Map();this.originalShaders=new WeakMap();this.paused=false;this.visible=true;this.mode='play';this.cameraYaw=Math.PI;this.cameraPitch=.12;this.cameraDistance=6.6;this.verticalVelocity=0;this.grounded=true;this.holding=false;this.ray=new T.Raycaster();this.projected=new T.Vector3();this.pointer=new T.Vector2();this.hitPoint=new T.Vector3();this.lastSafe=[0,15];
  this.renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.autoUpdate=false;this.lastShadowTime=-Infinity;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMappingExposure=1.02;host.appendChild(this.renderer.domElement);this.renderer.domElement.tabIndex=0;this.renderer.domElement.setAttribute('aria-label', this.graphics.touch
    ? 'Игровой мир. Проведи пальцем, чтобы повернуть камеру.'
    : 'Игровой мир. WASD — движение, Space — прыжок, E — взаимодействие.');
  this.post=new NightRenderer(this.renderer,this.budget.compact);this.camera=new T.PerspectiveCamera(58,1,.065,1000);this.cameraPosition=new T.Vector3();this.cameraLook=new T.Vector3();this.player=new T.Group();this.player.userData.character=true;this.ready=this.load();this.bind();this.frame=this.frame.bind(this);this.raf=requestAnimationFrame(this.frame);this.resize();
 }
 async load(){
  const started=performance.now(),id=this.state.active;
  this.cb.loading?.({done:1,total:4,label:'Загружаем персонажей'});
  const [player,guardian]=await Promise.all([
    CharacterActor.load('player'),CharacterActor.load(id),this.preloadSurfaces(id,false)
  ]);
  this.actors.set(id,guardian);
  this.playerActor=player;this.player.add(player.root);this.initTools();this.interactionPose=new InteractionPose(this.player,player,this.tools,this.gaitFloor);this.travelerLantern=new TravelerLantern(this.player,player.bones.get('LeftHand'),player.bones.get('Hips'));
  await this.enterRealm(id,false,true);
  this.renderer.domElement.dataset.prepareMs=String(Math.round(performance.now()-started));
  return this;
 }
 initTools(){
  this.tools=new Map();const wood=new T.MeshStandardMaterial({color:'#806444',roughness:.85}),metal=new T.MeshStandardMaterial({color:'#a4ac9e',metalness:.65,roughness:.5});
  for(const type of ['wrench','pickaxe','hammer','axe','shovel','brush']){const group=new T.Group();this.player.add(group);const add=(geo,mat,x,y,z)=>{const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=true;group.add(mesh);return mesh;};const length=type==='brush'?.46:.65;group.userData.tip=type==='brush'?.42:.56;add(new T.CylinderGeometry(.018,.025,length,10),wood,0,-length*.4,0);
   if(type==='pickaxe'){const head=add(new T.ConeGeometry(.045,.43,8),metal,.08,-.56,0);head.rotation.z=Math.PI/2;const back=add(new T.ConeGeometry(.04,.28,8),metal,-.17,-.56,0);back.rotation.z=-Math.PI/2;}
   else if(type==='hammer')add(new T.BoxGeometry(.26,.11,.13),metal,0,-.55,0);
   else if(type==='axe')add(new T.BoxGeometry(.21,.17,.045),metal,.07,-.55,0);
   else if(type==='shovel')add(new T.SphereGeometry(.10,14,10),metal,0,-.57,0).scale.set(1,1.3,.2);
   else if(type==='brush')add(new T.BoxGeometry(.075,.12,.045),new T.MeshStandardMaterial({color:'#c6aa65',roughness:1}),0,-.4,0);
   else add(new T.TorusGeometry(.065,.018,8,20,Math.PI*1.4),metal,0,-.52,0);group.visible=false;this.tools.set(type,group);
  }
 }
 async getActor(id){if(!this.actors.has(id))this.actors.set(id,await CharacterActor.load(id));return this.actors.get(id);}
 environment(){return this.art;}
 m(name,tint){return this.art.material(name,tint);}
 mat(color,extras={}){this.simpleMats??=new Map();const key=color+JSON.stringify(extras);if(!this.simpleMats.has(key)){const mat=new T.MeshStandardMaterial({color,roughness:.9,...extras});this.art.stylize(mat,'detail-'+key);this.simpleMats.set(key,mat);}return this.simpleMats.get(key);}
 add(geo,mat,x=0,y=0,z=0,parent=this.scene){const mesh=new T.Mesh(geo,typeof mat==='string'?this.m(mat):mat);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;}
 box(w,h,d,mat,x,y,z,parent=this.scene){return this.add(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);}
 cyl(top,bottom,h,mat,x,y,z,parent=this.scene,n=16){return this.add(new T.CylinderGeometry(top,bottom,h,n),mat,x,y,z,parent);}
 group(x,z,y=0){const g=new T.Group();g.position.set(x,this.heightAt(x,z)+y,z);this.scene.add(g);return g;}
 collide(mesh,id){
  if(!mesh.visible||mesh.userData.colliderDisabled)return;mesh.updateWorldMatrix(true,false);const a=mesh.geometry.attributes.position,p=[],v=new T.Vector3();let min=Infinity,max=-Infinity;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);p.push([v.x,v.z]);min=Math.min(min,v.y);max=Math.max(max,v.y);}const hull=convexHull(p);if(hull.length<3)return;const shape=this.collisions.add({points:hull,yMin:min,yMax:max,id,mesh,walkableTop:!!mesh.userData.walkableTop});if(mesh.userData.walkableTop)this.supports.push(shape);this.cameraBlockers.push(mesh);return shape;
 }
 house(x,z,w=5,d=4,h=4,wall='#fff',roof='#3a5060',yaw=0){
  const g=createHouse(this,x,z,w,d,h,wall,roof,yaw);g.position.y=this.heightAt(x,z);const y=g.position.y;this.collisions.box(x,z,w,d,yaw,y+.4,y+h+.45,'house-'+g.uuid);this.collisions.box(x,z,w+.3,d+.3,yaw,y,y+.52,'foundation-'+g.uuid);g.traverse(o=>{if(o.isMesh&&o.geometry.type==='BoxGeometry'&&o.geometry.parameters.height>2&&o.geometry.parameters.width>2)this.cameraBlockers.push(o);if(o.isMesh&&o.geometry.type==='BoxGeometry'&&[1.45,1.12].includes(o.geometry.parameters.width)&&o.geometry.parameters.height===.16){o.userData.walkableTop=true;this.collide(o,'step-'+o.uuid);}});return g;
 }
 tree(type,x,z,scale=1,color){const tree=queueTree(this,type,x,z,scale,color);const r=(type==='broad'?.28:type==='bush'?.08:.23)*scale,y=this.heightAt(x,z);if(type!=='bush')this.collisions.circle(x,z,r,y,y+8*scale,'tree-'+this.treePlacements.length);return tree;}
 rock(x,z,s=1,stretch=1){
  const geo=new T.IcosahedronGeometry(1,2),p=geo.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i),k=1+.07*Math.sin(a*7+b*5+c*9);p.setXYZ(i,a*k,b*k,c*k);}geo.computeVertexNormals();const mesh=this.add(geo,this.m('stone'),x,this.heightAt(x,z)+s*.45,z);mesh.scale.set(s,s*.8*stretch,s*.9);mesh.rotation.y=this.rng()*TAU;this.collide(mesh,'rock-'+mesh.uuid);return mesh;
 }
 fence(x,z,length,yaw=0){const g=this.group(x,z);g.rotation.y=yaw;for(let i=-length/2;i<=length/2;i+=2){const p=this.box(.14,1.1,.14,this.m('timber'),i,.55,0,g);this.collide(p,'fence-'+p.uuid);}for(const y of [.4,.88]){const rail=this.box(length,.10,.10,this.m('timber'),0,y,0,g);this.collide(rail,'fence-'+rail.uuid);}return g;}
 baseHeight(x,z){const id=this.realmId,r=Math.hypot(x,z),ridge=T.MathUtils.smoothstep(r,92,155)*(id==='ermak'?18:9)*(1+Math.sin(Math.atan2(z,x)*5+.4)*.45);let h;if(id==='granat')h=Math.sin(x*.026)*Math.sin(z*.031)*Math.max(0,(r-65)/65)*1.5;else if(id==='ermak')h=(Math.sin(x*.027)*Math.cos(z*.024)*5+Math.sin(x*.067+z*.018)*2.4)*T.MathUtils.smoothstep(r,20,100);else h=(Math.sin(x*.027)*Math.cos(z*.032)*3+Math.sin(x*.067+z*.029))*T.MathUtils.smoothstep(r,16,55);return h+ridge;}

 riverX(z){return riverCenter(this.riverSurface(),z);}
 riverSurface(){return riverSurface(this.realmId);}
 isWater(x,z){const river=this.riverSurface();return river!==null&&Math.abs(x-riverCenter(river,z))<river.halfWidth;}
 bridgeFloor(x,z){return this.crossing&&this.state.journey.tasks[this.realmId][0]?this.crossing.floor(x,z):null;}
 heightAt(x,z){
  let h=this.baseHeight(x,z);
  for(const f of this.flatZones||[]){const distance=(x-f.x)**2+(z-f.z)**2;if(distance<(f.r+9)**2){const t=1-T.MathUtils.smoothstep(Math.sqrt(distance),f.r,f.r+9);f.height??=this.baseHeight(f.x,f.z);h=T.MathUtils.lerp(h,f.height,t);}}
  const river=this.riverSurface();
  if(river){
   const distance=Math.abs(x-riverCenter(river,z));
   if(distance<river.halfWidth+4)h=riverbedAt(h,river,distance);
  }
  const r=Math.hypot(x/this.realm.radius,z/(this.realm.radius*.92));if(r>.92)h=T.MathUtils.lerp(h,-5,T.MathUtils.smoothstep(r,.92,1.05));return h;
 }
 floorAt(x,z,limit=Infinity){let y=this.heightAt(x,z);const deck=this.bridgeFloor(x,z);if(deck!==null&&deck<=limit+.015)y=Math.max(y,deck);for(const s of this.supports||[])if(s.active&&!s.mesh.userData.colliderDisabled&&s.yMax<=limit+.015&&pointInPolygon(x,z,s.points))y=Math.max(y,s.yMax);return y;}
 walkable(x,z,margin=.34){if(Math.hypot(x/this.realm.radius,z/(this.realm.radius*.92))>.965)return false;if(this.isWater(x,z)&&this.bridgeFloor(x,z)===null)return false;const y=this.floorAt(x,z);return y>-3.2&&!this.collisions.blocked(x,z,margin,y+.055,1.9);}
 clearLine(x1,z1,x2,z2,margin=.37){const n=Math.max(1,Math.ceil(Math.hypot(x2-x1,z2-z1)/.28));for(let i=1;i<=n;i++){const t=i/n;if(!this.walkable(x1+(x2-x1)*t,z1+(z2-z1)*t,margin))return false;}return true;}
 navigate(x,z){Navigation.prototype.navigate.call(this,x,z);}
 navigateObject(o){if(!o)return;
  const station=interactionStation(o);
  if(station&&!station.seat){
   const approach=o.mesh.localToWorld(new T.Vector3(station.stand[0],0,station.stand[1]+.65));
   if(this.walkable(approach.x,approach.z,.44)){
    this.path=[];this.navigate(approach.x,approach.z);
    if(this.path.length){this.waypoint=o;this.cb.waypoint?.(o);return;}
   }
  }
  const dx=this.player.position.x-o.x,dz=this.player.position.z-o.z,angle=Math.atan2(dz,dx);let best=null;for(let i=0;i<24;i++){const a=angle+i/24*TAU,px=o.x+Math.cos(a)*2.05,pz=o.z+Math.sin(a)*2.05;if(this.walkable(px,pz,.36)){const d=Math.hypot(px-this.player.position.x,pz-this.player.position.z);if(!best||d<best.d)best={x:px,z:pz,d};}}if(best)this.navigate(best.x,best.z);else this.navigate(o.x,o.z);this.waypoint=o;this.cb.waypoint?.(o);}
 currentObjective(){
  const id=this.realmId,q=this.state.quests[id],cargo=activeCargo(this.state,id);
  if(q.sealed)return this.objects.find(o=>o.kind==='portal');
  if(!q.accepted||q.solved)return this.objects.find(o=>o.kind==='npc');
  if(cargo)return this.objects.find(o=>o.kind==='delivery'&&o.index===cargo.index);
  const step=nextChapterStep(this.state,id);
  if(step?.kind==='mission')return this.objects.find(o=>o.kind==='mission'&&o.index===step.index);
  if(step?.kind==='window')return this.objects.find(o=>o.kind==='window'&&this.usable(o));
  if(step?.kind==='survey')return this.objects.filter(o=>o.kind==='survey'&&o.index===step.index&&o.mesh.visible)
   .sort((a,b)=>this.distance(a)-this.distance(b))[0];
 }
 styleActor(actor){actor.model.traverse(o=>{if(!o.isMesh)return;for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(!this.originalShaders.has(mat))this.originalShaders.set(mat,mat.onBeforeCompile);mat.onBeforeCompile=this.originalShaders.get(mat);this.art.stylize(mat,'character-'+mat.uuid);mat.needsUpdate=true;}});}
 async enterRift(){
  if(this.mode!=='play'||this.realmId!==RIFT_REALM)return;
  this.cancelAction();this.mode='rift-fall';this.riftFall={elapsed:0,height:this.player.position.y};this.grounded=false;this.keys={};this.path=[];this.holding=false;this.playerActor.feet?.reset();
  this.cb.near?.(null);this.cb.marker?.(null);
  const [x,z]=riftReturn(this.realm);
  // Save the safe side before showing the opening, so reload cannot strand a player.
  this.state.position=[x,z];
  this.state.journey.positions[this.realmId]=[x,z];
  this.cb.position?.(true);
  this.cb.rift?.('fall');
  try{
   const [flight]=await Promise.all([
    import('./retrowave.js?v=world-ready-20261127c'),
    new Promise(resolve=>setTimeout(resolve,930))
   ]);
   this.secret=new flight.RetrowaveFlight(this.playerActor,this.camera.aspect,this.cb.riftBeacon);
   this.mode='rift';this.riftFall=null;this.last=0;
   this.cb.rift?.('flight',flight.playFlightScore);
  }catch(error){
   console.warn('Не удалось открыть разлом',error);
   this.returnFromRift();
   this.cb.toast?.('Сигнал потерян. Разлом остался открытым.');
  }
 }
 returnFromRift(){
  this.secret?.dispose();this.secret=null;this.riftFall=null;
  const [x,z]=riftReturn(this.realm);
  this.player.position.set(x,this.floorAt(x,z)+.045,z);
  this.player.rotation.y=Math.atan2(-x,-z);
  this.cameraYaw=this.player.rotation.y;this.last=0;
  this.cameraInitialized=false;this.grounded=true;this.verticalVelocity=0;
  this.playerActor.feet?.reset();
  this.keys={};this.path=[];this.lastShadowTime=-Infinity;
  this.mode='play';this.cb.rift?.('closed');
 }
 riftKey(key,pressed){
  if(!this.secret)return false;
  const k=key.toLowerCase();
  if(k==='e'||k==='у'||k==='escape'){
   if(pressed)this.returnFromRift();
   return true;
  }
  if(['w','a','s','d','ц','ф','ы','в','arrowup','arrowdown','arrowleft','arrowright',' ','c','с','control','shift'].includes(k)){
   this.keys[k]=pressed;
   return true;
  }
  return false;
 }
 preloadSurfaces(id,transition){
  return preloadRealmTextures(id,(loaded,total)=>{
    if(transition)this.cb.transitionProgress?.('Поверхности мира · '+loaded+' / '+total);
    else this.cb.loading?.({done:1+loaded/total,total:4,label:'Загружаем поверхности · '+loaded+' / '+total});
  });
 }
 async enterRealm(id,transition=true,surfacesReady=false){
  if(!canEnter(this.state,id))return false;
  this.mode='loading';this.keys={};this.touchMove=null;this.holding=false;this.nearest=null;this.waypoint=null;this.cancelAction();
  this.cb.transition?.(id,true,transition);
  let guardian;
  try{
   [guardian]=await Promise.all([this.getActor(id),surfacesReady?null:this.preloadSurfaces(id,transition)]);
  }catch(error){
   this.mode='play';
   this.cb.transition?.(this.realmId||id,false,transition);
   throw error;
  }
  this.npcActor=guardian;
  if(transition)await new Promise(resolve=>setTimeout(resolve,90));
  const old=this.scene,oldObjects=this.objects,oldArt=this.art,oldSimpleMats=this.simpleMats,oldGrass=this.grassGeometry;this.nightLife?.dispose();this.realmId=id;this.realm=REALMS[id];this.state.active=id;this.rng=seeded(3812+REALM_ORDER.indexOf(id)*1279);this.scene=new T.Scene();this.art=new RealmArt(id);this.simpleMats=new Map();const theme=this.art.theme;this.scene.background=new T.Color(theme.skyTop);this.scene.fog=new T.Fog(theme.fog,28,210);this.collisions=new CollisionWorld();this.objects=[];this.obstacles=[];this.supports=[];this.cameraBlockers=[];this.treePlacements=[];this.props=[];this.signatureAssets=[];this.lamps=[];this.roadPaths=[];this.mapBuildings=[];this.landmarks=[];this.worldBounds={x:this.realm.radius,z:this.realm.radius*.92};this.flatZones=[{x:0,z:0,r:24},...this.realm.missions.map(m=>({x:m.at[0],z:m.at[1],r:11})),{x:0,z:this.realm.portal[1],r:11}];
  this.scene.add(new T.HemisphereLight(theme.ambient,theme.groundAmbient,theme.ambientIntensity));this.scene.add(new T.AmbientLight(theme.ambient,.08));this.cameraFill=new T.DirectionalLight('#a6bdd5',.38);this.scene.add(this.cameraFill,this.cameraFill.target);this.sun=new T.DirectionalLight(theme.sun,theme.sunIntensity);this.sun.position.set(-55,65,32);this.sun.castShadow=true;this.sun.shadow.mapSize.set(this.budget.shadows,this.budget.shadows);Object.assign(this.sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:170});this.sun.shadow.normalBias=.035;this.sun.shadow.bias=-.00012;this.sun.shadow.radius=2.5;this.scene.add(this.sun,this.sun.target);this.scene.add(this.art.sky());
  this.crossing=this.riverSurface()?makeCrossing(id,this.realm.missions[0].at,(x,z)=>this.heightAt(x,z)):null;
  this.cb.loading?.({done:2,total:4,label:'Собираем мир'});
  // Give the loading screen a paint before the synchronous scene construction.
  await new Promise(resolve=>setTimeout(resolve,0));
  if(id==='ivan'){
   const [mx,mz]=this.realm.missions[0].at,[gx,gz]=this.realm.missions[2].at;
   this.flatZones.push({x:mx,z:mz-14,r:17},{x:gx+14,z:gz-3,r:17});
  }
  const oldTrees=this.vegetationGeometries;
  buildRealm(this);this.nightLife=new NightLife(this);this.scene.add(this.player);this.cb.loading?.({done:3,total:4,label:'Зажигаем огни'});this.npc=new T.Group();this.npc.userData.character=true;this.npc.position.set(0,this.heightAt(0,0)+.04,0);this.npc.add(this.npcActor.root);this.scene.add(this.npc);this.objects.push({kind:'npc',id,x:0,z:0,mesh:this.npc,name:this.cb.heroName?.(id)||id});this.collisions.circle(0,0,.35,this.npc.position.y,this.npc.position.y+2.25,'hero');this.styleActor(this.playerActor);this.styleActor(this.npcActor);
  this.nextDetail=0;this.nextStats=0;this.passiveRendered=false;
  const spawn=this.state.journey.positions[id]||this.realm.spawn;let [x,z]=spawn;if(!this.walkable(x,z)){[x,z]=this.realm.spawn;}this.player.position.set(x,this.floorAt(x,z)+.045,z);this.player.rotation.y=Math.atan2(-x,-z);this.cameraYaw=this.player.rotation.y;this.cameraPitch=.12;this.cameraDistance=6.6;this.cameraInitialized=false;this.lastShadowTime=-Infinity;this.grounded=true;this.verticalVelocity=0;this.lastSafe=[x,z];this.playerActor.feet?.reset();this.mode='play';this.paused=false;this.refresh();this.cb.region?.(id);this.cb.transition?.(id,false,transition);this.resize();
  if(old){
   for(const node of oldObjects)node.prop?.dispose?.();
   const geometries=new Set(oldTrees),materials=new Set(oldSimpleMats?.values()),textures=new Set();
   old.traverse(object=>{
    for(let parent=object;parent;parent=parent.parent)if(parent.userData.character)return;
    if(object.isInstancedMesh)object.dispose();
    if(object.geometry)geometries.add(object.geometry);
    if(object.material)for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
   });
   for(const material of materials){
    for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    for(const uniform of Object.values(material.uniforms||{}))if(uniform.value?.isTexture)textures.add(uniform.value);
    material.dispose();
   }
   for(const texture of textures)texture.dispose();
   for(const geometry of geometries)geometry.dispose();
   oldArt?.dispose();oldGrass?.detailed.dispose();oldGrass?.distant.dispose();old.clear();
  }
  return true;
 }
 refresh(){if(!this.realmId)return;const tasks=this.state.journey.tasks[this.realmId],cargo=activeCargo(this.state,this.realmId);for(const o of this.objects){if(o.kind==='window')o.syncWindow();if(o.kind==='survey'){o.syncSurvey();const key='field-'+o.mesh.uuid;this.collisions.remove(key);if(o.mesh.visible)this.collisions.box(o.x,o.z-.78,1.20,.42,0,o.mesh.position.y,o.mesh.position.y+1.6,key);}if(o.kind==='mission'){o.done=tasks[o.index];o.mesh.visible=!(o.spec.delivery&&(o.done||cargo?.index===o.index));}if(o.kind==='delivery')o.mesh.visible=cargo?.index===o.index;if(o.kind==='relic')o.done=!!this.state.relics[o.id];}this.updateCarry();this.rebuildPropCollisions();}
 rebuildPropCollisions(){this.supports=this.supports.filter(s=>!s.mesh.userData.isMissionSolid);this.cameraBlockers=this.cameraBlockers.filter(m=>!m.userData.isMissionSolid);for(const o of this.objects){if(!o.prop?.solids)continue;this.collisions.remove('prop-'+o.kind+'-'+o.id+'-'+o.index);o.prop.update(o.done?1:0,!!o.done,this.time);for(const mesh of o.prop.solids){if(!o.mesh.visible||mesh.userData.colliderDisabled||!mesh.visible)continue;mesh.userData.isMissionSolid=true;this.collide(mesh,'prop-'+o.kind+'-'+o.id+'-'+o.index);}}this.collisions.remove('gate');if(!this.state.quests[this.realmId].sealed)this.collisions.box(this.realm.portal[0],this.realm.portal[1],3.4,.18,0,this.heightAt(...this.realm.portal),this.heightAt(...this.realm.portal)+5.8,'gate');}
 updateCarry(){
  const c=activeCargo(this.state,this.realmId);
  if(this.carryVisual?.userData.realm===this.realmId&&c?.realm===this.realmId)return;
  if(this.carryVisual){
   this.carryVisual.traverse(o=>{o.geometry?.dispose();if(o.material?.isMeshBasicMaterial)o.material.dispose();});
   this.carryVisual.removeFromParent();
   this.carryVisual=null;
  }
  if(c?.realm!==this.realmId)return;
  const g=new T.Group();g.userData.realm=this.realmId;g.position.set(0,1.02,.48);this.player.add(g);if(this.realmId==='granat'){this.box(.64,.52,.48,this.m('timber'),0,0,0,g);for(const x of [-.23,.23])this.box(.045,.55,.5,this.m('metal'),x,0,0,g);}else{this.cyl(.12,.2,.22,this.m('gold'),0,0,0,g);this.add(new T.SphereGeometry(.1,16,12),new T.MeshBasicMaterial({color:'#ffc66b'}),0,.2,0,g);const l=new T.PointLight('#ffa64a',5,7);g.add(l);}this.carryVisual=g;}
 distance(o){return Math.hypot(o.x-this.player.position.x,o.z-this.player.position.z);}
 usable(o){if(o.kind==='mission')return !o.done&&missionAllowed(this.state,this.realmId,o.index)&&o.mesh.visible;if(o.kind==='window')return o.mesh.visible&&!o.done;if(o.kind==='survey'||o.kind==='delivery')return o.mesh.visible;if(o.kind==='relic')return !o.done;return true;}
 interact(o=this.nearest){
  if(this.mode!=='play'||this.paused||!this.grounded)return;
  if(this.action?.station.seat){this.action.rising=true;return;}
  if(!o||this.distance(o)>3.25||this.action?.node===o)return;
  this.cancelAction();
  if(o.kind==='npc'){this.cb.talk?.(this.realmId);return;}
  if(o.kind==='portal'){
   if(!this.state.quests[this.realmId].sealed){this.cb.toast?.('Врата откроются после всех заданий и разговора с хранителем.');return;}
   if(this.realmId!=='ermak'){this.cb.portal?.(this.realmId);return;}
  }
  if(o.kind==='mission'&&!this.state.quests[this.realmId].accepted){this.cb.toast?.('Сначала поговори с хранителем этого мира.');return;}
  if(!this.usable(o)){if(o.kind==='mission')this.cb.toast?.('Следуй порядку из дневника.');return;}
  const station=interactionStation(o);
  if(!station)return;
  const stand=new T.Vector3(),position=this.player.position;
  const offsets=station.seat?[[0,0]]:[[0,0],[.32,.08],[-.32,.08],[0,.35]];
  for(const [x,z] of offsets){
   o.mesh.localToWorld(stand.set(station.stand[0]+x,0,station.stand[1]+z));
   if(!this.walkable(stand.x,stand.z,.34))continue;
   const near=Math.hypot(stand.x-position.x,stand.z-position.z)<.145;
   if(!near)this.navigate(stand.x,stand.z);
   if(!near&&!this.path.length)continue;
   const target=o.mesh.localToWorld(new T.Vector3(...station.point));
   this.action={node:o,station,stand,contact:target,progress:0,approaching:!near,working:false,rising:false};
   return;
  }
  this.cb.toast?.('Подойди к рабочей стороне.');
 }
 setInteractHeld(value){this.holding=value;if(value&&(this.action?.station.seat||!this.action))this.interact();}
 cancelAction(){
  this.action=null;
  this.path=[];
 }
 finishAction(o){
  let result=false;
  if(o.kind==='portal'){this.cancelAction();this.holding=false;this.cb.portal?.(this.realmId);return;}
  if(o.kind==='window')result=this.cb.lightWindow?.(o);
  else if(o.kind==='survey')result=this.cb.survey?.(o);
  else if(o.kind==='relic')result=this.cb.relic?.(o.id);
  else if(o.kind==='delivery')result=this.cb.deliver?.(o.index);
  else if(o.spec.delivery)result=this.cb.pickup?.(o.index);
  else result=this.cb.mission?.(o.index);
  this.cancelAction();
  this.holding=false;
  this.keys.e=this.keys['у']=false;
  if(result!==false)this.refresh();
 }
 beginDialogue(){if(!this.npc)return;this.cancelAction();this.mode='dialogue';this.touchMove=null;this.path=[];this.keys={};this.holding=false;this.dialogueSpeaker='npc';this.cameraRestore={yaw:this.cameraYaw,pitch:this.cameraPitch,distance:this.cameraDistance};this.player.rotation.y=Math.atan2(-this.player.position.x,-this.player.position.z);this.npc.rotation.y=Math.atan2(this.player.position.x,this.player.position.z);}
 dialogueShot(speaker){this.dialogueSpeaker=speaker;}
 endDialogue(){if(this.mode!=='dialogue')return;this.mode='play';if(this.cameraRestore){this.cameraYaw=this.cameraRestore.yaw;this.cameraPitch=this.cameraRestore.pitch;this.cameraDistance=this.cameraRestore.distance;}this.keys={};}
 jump(){
  if(this.mode!=='play'||this.paused||!this.grounded)return;
  if(this.action?.station.seat){this.action.rising=true;return;}
  this.cancelAction();
  this.verticalVelocity=6.6;
  this.grounded=false;
 }
 setMove(dir,on){
  const names={up:'w',down:'s',left:'a',right:'d'};
  this.keys[names[dir]]=on;
  if(on){this.path=[];if(this.action?.station.seat)this.action.rising=true;}
 }
 setTouchMove(right,forward,sprint){
  if(this.paused||!this.visible||this.mode!=='play')return;
  this.touchMove=Math.hypot(right,forward)>.15?{right,forward,sprint}:null;
  if(this.touchMove){
   this.path=[];
   if(this.action?.station.seat)this.action.rising=true;
  }
 }
 setPaused(value){this.touchMove=null;this.paused=value;this.keys={};this.holding=false;this.last=0;this.frameSample.length=0;this.passiveRendered=false;if(value&&(!this.action?.station.seat||this.action.approaching))this.cancelAction();}
 setVisible(value){this.touchMove=null;this.visible=value;this.keys={};this.last=0;this.passiveRendered=false;}
 travel(id){if(!canEnter(this.state,id)){this.cb.toast?.('Сначала заверши предыдущий мир и пройди через его врата.');return false;}return this.enterRealm(id,true);}
 bind(){const cv=this.renderer.domElement;window.addEventListener('resize',()=>this.resize());window.addEventListener('keydown',e=>{if(this.paused||this.mode!=='play'||!this.visible||e.target.matches('input,textarea,select'))return;const k=e.key.toLowerCase();this.keys[k]=true;if(['w','a','s','d','ц','ф','ы','в','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();this.path=[];if(this.action?.station.seat)this.action.rising=true;}else if(e.code==='Space'){e.preventDefault();this.path=[];}if((k==='e'||k==='у')&&!e.repeat){this.holding=true;this.interact();}if(e.code==='Space'&&!e.repeat)this.jump();});window.addEventListener('keyup',e=>{this.keys[e.key.toLowerCase()]=false;if(['e','у'].includes(e.key.toLowerCase()))this.holding=false;});window.addEventListener('blur',()=>{this.keys={};this.holding=false;});document.addEventListener('visibilitychange',()=>{this.keys={};this.holding=false;this.last=0;});
  cv.addEventListener('pointerdown',e=>{if(this.mode!=='play'||this.paused)return;if(this.drag)return;this.drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false};cv.setPointerCapture(e.pointerId);});cv.addEventListener('pointermove',e=>{if(this.drag?.pointer!==e.pointerId)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;this.drag.x=e.clientX;this.drag.y=e.clientY;if(Math.hypot(e.clientX-this.drag.startX,e.clientY-this.drag.startY)>5)this.drag.moved=true;if(this.drag.moved){this.cameraYaw-=dx*.006;this.cameraPitch=clamp(this.cameraPitch+dy*.004,-.08,.64);}});cv.addEventListener('pointerup',e=>{if(this.drag?.pointer!==e.pointerId)return;const drag=this.drag;this.drag=null;if(!drag||drag.moved||this.paused||this.mode!=='play')return;const rect=cv.getBoundingClientRect();this.pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);this.ray.setFromCamera(this.pointer,this.camera);const hits=this.ray.intersectObjects(this.objects.filter(o=>o.mesh.visible).map(o=>o.mesh),true);if(hits[0]){let object=hits[0].object;while(object&&!this.objects.some(o=>o.mesh===object))object=object.parent;const node=this.objects.find(o=>o.mesh===object);if(node){if(this.distance(node)<3.0&&['npc','camp','portal'].includes(node.kind))this.interact(node);else this.navigateObject(node);return;}}const hit=this.ray.intersectObject(this.ground,false)[0];if(hit)this.navigate(hit.point.x,hit.point.z);});for(const event of ['pointercancel','lostpointercapture'])cv.addEventListener(event,e=>{if(this.drag?.pointer===e.pointerId)this.drag=null;});cv.addEventListener('wheel',e=>{if(this.mode!=='play')return;e.preventDefault();this.cameraDistance=clamp(this.cameraDistance+e.deltaY*.005,3.8,11);},{passive:false});cv.addEventListener('contextmenu',e=>e.preventDefault());
 }
 attachPrologue(host){
  const gameplayCamera=this.camera.clone();
  this.cameraInitialized=false;
  this.camera.fov=60;
  this.cameraFrame(0);
  gameplayCamera.copy(this.camera);
  this.introView={gameplayCamera,view:new T.PerspectiveCamera(),eye:new T.PerspectiveCamera(),actorVisible:this.playerActor.root.visible};
  this.renderer.domElement.classList.add('intro-live-world');
  host.prepend(this.renderer.domElement);
 }
 drawPrologue(local,cameraProgress,time){
  const shot=this.introView;
  if(!shot)return;
  // The lens and eye line match on both sides of the physical door frame.
  shot.gameplayCamera.aspect=this.camera.aspect;
  passageCamera(local,this.player.position,this.cameraYaw,shot.eye);
  completePassage(shot.eye,shot.gameplayCamera,this.cameraYaw,cameraProgress,shot.view);
  this.playerActor.root.visible=shot.actorVisible&&cameraProgress>.44;
  this.travelerLantern.group.visible=cameraProgress>.44;
  this.updateEnvironmentDetail(shot.view);
  this.nightLife?.update(this.time,shot.view);
  if(!shot.shadows){this.renderer.shadowMap.needsUpdate=true;shot.shadows=true;}
  this.post.render(this.scene,shot.view,time);
 }
 releasePrologue(){
  const shot=this.introView;
  if(!shot)return;
  this.playerActor.root.visible=shot.actorVisible;
  this.travelerLantern.group.visible=true;
  this.renderer.domElement.classList.remove('intro-live-world');
  this.host.append(this.renderer.domElement);
  this.camera.copy(shot.gameplayCamera);
  this.introView=null;
  this.renderer.domElement.dataset.realm=this.realmId;
  this.post.render(this.scene,this.camera,this.time);
 }
 resize(){
  const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
  this.budget=renderBudget({...this.graphics,width:w,height:h,ratio:devicePixelRatio});
  this.viewport={width:w,height:h};this.post.compact=this.budget.compact;
  this.renderer.setDrawingBufferSize(w,h,this.budget.ratio);
  this.post?.resize(w,h);this.secret?.resize(w/h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  this.passiveRendered=false;
 }
 adaptResolution(frameTime){
  this.frameSample.push(Math.min(75,frameTime));
  if(this.frameSample.length<48)return;
  const mean=this.frameSample.reduce((sum,time)=>sum+time,0)/this.frameSample.length;
  const slowFrames=this.frameSample.filter(time=>time>23).length/this.frameSample.length;
  this.frameSample.length=0;
  const next=nextRenderScale({compact:this.budget.compact,scale:this.graphics.scale,mean,slowFrames,quietWindows:this.quietWindows});
  this.quietWindows=next.quietWindows;
  if(next.scale===this.graphics.scale)return;
  const {width,height}=this.viewport;
  this.graphics.scale=next.scale;
  const budget=renderBudget({...this.graphics,width,height,ratio:devicePixelRatio});
  if(Math.abs(budget.ratio-this.budget.ratio)>.02)this.resize();
 }
 cameraObstruction(from,to,direction,length){
  const ray=this.cameraRay,box=this.cameraSegment,candidates=this.cameraCandidates,hits=this.cameraHits;
  box.min.copy(from).min(to);box.max.copy(from).max(to);ray.set(from,direction);ray.far=length;
  candidates.length=hits.length=0;
  for(const mesh of this.cameraBlockers){
   if(mesh.userData.colliderDisabled||!mesh.visible)continue;
   if(mesh.userData.isMissionSolid){candidates.push(mesh);continue;}
   let bounds=this.blockerBounds.get(mesh);
   if(!bounds){mesh.updateWorldMatrix(true,false);if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();bounds=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);this.blockerBounds.set(mesh,bounds);}
   if(box.intersectsBox(bounds)&&ray.ray.intersectsBox(bounds))candidates.push(mesh);
  }
  ray.intersectObjects(candidates,false,hits);
  return hits[0];
 }
 updateEnvironmentDetail(camera){
  updateVegetation(this,camera.position);
  for(const cell of this.grassCells||[]){
   const max=(this.budget.compact?40:56)+cell.boundingSphere.radius;
   const distanceSquared=cell.boundingSphere.center.distanceToSquared(camera.position);
   cell.visible=distanceSquared<max*max;
   if(cell.visible)cell.geometry=distanceSquared<(this.budget.compact?23:28)**2?this.grassGeometry.detailed:this.grassGeometry.distant;
  }
 }
 cameraFrame(dt){const p=this.player.position;let desired,target,fov=60;const rest=this.action?.station.seat?T.MathUtils.smoothstep(this.action.progress,0,1)*.52:0;
  if(this.mode==='dialogue'){
   this.player.updateWorldMatrix(true,true);this.npc.updateWorldMatrix(true,true);const ph=this.playerActor.bones.get('Head').getWorldPosition(new T.Vector3()),nh=this.npcActor.bones.get('Head').getWorldPosition(new T.Vector3()),line=new T.Vector3(nh.x-ph.x,0,nh.z-ph.z).normalize(),side=new T.Vector3(-line.z,0,line.x);if(this.dialogueSpeaker==='player'){desired=nh.clone().addScaledVector(line,.60).addScaledVector(side,.66);desired.y+=.14;target=ph.clone();target.y-=.15;}else{desired=ph.clone().addScaledVector(line,-.65).addScaledVector(side,this.realmId==='shaman'?.93:.66);desired.y+=.14;target=nh.clone();target.y+=this.realmId==='shaman'?.035:-.15;}fov=42;
  }else{const sy=Math.sin(this.cameraYaw),cy=Math.cos(this.cameraYaw),cp=Math.cos(this.cameraPitch),sp=Math.sin(this.cameraPitch);target=new T.Vector3(p.x+sy*.45,p.y+1.55-rest,p.z+cy*.45);desired=new T.Vector3(p.x-sy*cp*this.cameraDistance+cy*.45,p.y+2.0-rest+sp*this.cameraDistance,p.z-cy*cp*this.cameraDistance-sy*.45);desired.y=Math.max(desired.y,this.heightAt(desired.x,desired.z)+.65);const delta=desired.clone().sub(target),length=delta.length();const hit=this.cameraObstruction(target,desired,delta.normalize(),length);if(hit)desired.copy(target).addScaledVector(delta,Math.max(1.25,hit.distance-.25));}
  if(!this.cameraInitialized){this.cameraPosition.copy(desired);this.cameraLook.copy(target);this.cameraInitialized=true;}else{const speed=this.mode==='dialogue'?3.3:7;this.cameraPosition.lerp(desired,1-Math.exp(-dt*speed));this.cameraLook.lerp(target,1-Math.exp(-dt*speed*1.2));}this.camera.position.copy(this.cameraPosition);this.camera.lookAt(this.cameraLook);this.camera.fov=T.MathUtils.lerp(this.camera.fov,fov,1-Math.exp(-dt*4));this.camera.updateProjectionMatrix();
 }
 updateAction(dt){
  const a=this.action;
  if(!a)return;
  if(!this.usable(a.node)||(!this.grounded&&!a.station.seat)){this.cancelAction();return;}
  if(a.approaching){
   if(a.rising){this.cancelAction();return;}
   if(Math.hypot(a.stand.x-this.player.position.x,a.stand.z-this.player.position.z)>.17){
    if(!this.path.length)this.cancelAction();
    return;
   }
   a.approaching=false;
   this.path=[];
  }
  const p=this.player.position,yaw=this.player.rotation.y;
  const desired=Math.atan2(a.contact.x-p.x,a.contact.z-p.z);
  const angle=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
  this.player.rotation.y+=angle*Math.min(1,dt*17);
  if(a.station.seat){
   if(!a.working){this.lastSafe=[p.x,p.z];this.cb.camp?.(a.node);}
   if(a.rising&&a.progress===0){this.cancelAction();return;}
   a.progress=clamp(a.progress+dt*(a.rising?-1.8:1.55),0,1);
   a.working=true;
   return;
  }
  a.working=this.holding&&Math.abs(angle)<.24;
  if(a.working){
   a.progress=Math.min(1,a.progress+dt/(a.node.duration||3));
   if(a.progress===1){this.finishAction(a.node);return;}
  }
  this.cb.hold?.(a.node,a.progress);
 }
 poseActor(dt,moving,running,distance,approaching){
  if(!this.paused){
   this.interactionPose.restore();
   this.playerActor.update(dt,{moving,running,airborne:!this.grounded,distance,floorAt:this.gaitFloor,walking:approaching});
   const a=this.action;
   let request=null;
   if(a?.working&&!moving){
    const contact=this.player.worldToLocal(a.contact.clone()).toArray();
    const seat=a.station.seat?this.player.worldToLocal(a.node.mesh.localToWorld(new T.Vector3(...a.node.seatTop))).toArray():null;
    request={station:a.station,progress:a.progress,contact,seat};
   }
   const carry=this.carryVisual&&!request?{cargo:true}:null;
   this.interactionPose.update(dt,request,carry);
   if(this.carryVisual&&request&&(a.node.kind==='delivery'||a.station.seat)){
    const left=this.playerActor.bones.get('LeftHand').getWorldPosition(new T.Vector3());
    const right=this.playerActor.bones.get('RightHand').getWorldPosition(new T.Vector3());
    this.carryVisual.position.copy(this.player.worldToLocal(left.lerp(right,.5)));
    this.carryVisual.position.y+=.10;
   }else if(this.carryVisual)this.carryVisual.position.set(0,1.10,.44);
  }
  this.npcActor.update(dt,{speaking:this.mode==='dialogue'&&this.dialogueSpeaker==='npc'});
  this.travelerLantern.update(this.time,!!(this.carryVisual||this.action?.working&&!this.action.station.seat));
 }
 tickExplore(){const id=this.realmId,r=this.realm.radius,p=this.player.position,ex=this.state.journey.explored[id]??=[];let changed=false;const a=Math.floor((p.x/r*.5+.5)*25),b=Math.floor((p.z/r*.5+.5)*25);for(let x=a-1;x<=a+1;x++)for(let z=b-1;z<=b+1;z++){const k=z*25+x;if(x>=0&&x<25&&z>=0&&z<25&&!ex.includes(k)){ex.push(k);changed=true;}}for(const o of this.landmarks)if(this.distance(o)<18&&!this.state.journey.discoveries.includes(id+':'+o.id)){this.state.journey.discoveries.push(id+':'+o.id);changed=true;this.cb.toast?.('Открыто место: <span>'+o.name+'</span>');}this.state.position=this.grounded?[p.x,p.z]:this.lastSafe.slice();this.state.journey.positions[id]=this.state.position;this.cb.position?.(changed);}
 getMapData(){return {realm:this.realm,theme:this.art.theme,player:{x:this.player.position.x,z:this.player.position.z,yaw:this.player.rotation.y},roads:this.roadPaths,crossing:this.crossing&&this.state.journey.tasks[this.realmId][0]?this.crossing.ends:null,buildings:this.mapBuildings,trees:this.treePlacements,objects:this.objects.filter(o=>!['window','survey','delivery'].includes(o.kind)||o.mesh.visible),landmarks:this.landmarks,path:this.path,explored:this.state.journey.explored[this.realmId]||[],tasks:this.state.journey.tasks[this.realmId],accepted:this.state.quests[this.realmId].accepted};}
 frame(ms){this.raf=requestAnimationFrame(this.frame);if(!this.visible||document.hidden||this.mode==='loading'){this.last=0;return;}const frameTime=this.last?ms-this.last:0;
  if(this.paused&&this.passiveRendered)return;
  if(frameTime>0&&!this.paused)this.adaptResolution(frameTime);
  const dt=frameTime?Math.min(frameTime/1000,.075):.016;this.last=ms;
  if(this.secret){
   this.secret.update(dt,this.keys);
   this.post.render(this.secret.scene,this.secret.camera,this.secret.time);
   if(this.renderer.domElement.dataset.mode!=='rift')this.renderer.domElement.dataset.mode='rift';
   this.passiveRendered=this.paused;
   return;
  }
  this.time+=dt;
  if(this.riftFall){
   this.riftFall.elapsed+=dt;
   this.player.position.y=this.riftFall.height-9*Math.min(1.3,this.riftFall.elapsed)**2;
  }
  if(!this.scene||!this.realm)return;let moving=false,running=false,distanceMoved=0,approachStep=false;
  if(this.mode==='play'&&!this.paused){
   const dx=this.touchMove?.right??((this.keys.d||this.keys['в']||this.keys.arrowright?1:0)-(this.keys.a||this.keys['ф']||this.keys.arrowleft?1:0)),dz=this.touchMove?.forward??((this.keys.w||this.keys['ц']||this.keys.arrowup?1:0)-(this.keys.s||this.keys['ы']||this.keys.arrowdown?1:0));let move=cameraRelativeMovement(dx,dz,this.cameraYaw),wx=move.x,wz=move.z;if(!dx&&!dz&&this.path.length){wx=this.path[0][0]-this.player.position.x;wz=this.path[0][1]-this.player.position.z;if(Math.hypot(wx,wz)<(this.action?.approaching ? .14 : .22)){this.path.shift();wx=wz=0;}}
   if(this.action&&(dx||dz)){
    if(this.action.station.seat&&!this.action.approaching)this.action.rising=true;
    else{this.cancelAction();this.holding=false;}
   }
   const approaching=this.action?.approaching&&(this.action.station.seat||this.holding);
   if((!this.action||approaching)&&Math.hypot(wx,wz)>.01){const len=Math.hypot(wx,wz);wx/=len;wz/=len;running=!!(this.keys.shift||this.touchMove?.sprint);const desiredYaw=Math.atan2(wx,wz),turn=desiredYaw-this.player.rotation.y;
    const angle=Math.atan2(Math.sin(turn),Math.cos(turn));
    this.player.rotation.y+=angle*Math.min(1,dt*21);
    const alignment=Math.max(.22,Math.cos(desiredYaw-this.player.rotation.y));
    const speed=Math.min((approaching?2.45:running?SPRINT_SPEED:JOG_SPEED)*dt*alignment,this.path.length?len:Infinity),p=this.player.position,oldx=p.x,oldz=p.z,res=this.collisions.move(p.x,p.z,wx*speed,wz*speed,p.y,1.9,.34,(x,z)=>{if(Math.hypot(x/this.realm.radius,z/(this.realm.radius*.92))>.965&&!riftPassage(this.realm,x,z))return false;if(this.grounded&&(this.isWater(x,z)&&this.bridgeFloor(x,z)===null||this.floorAt(x,z)-p.y>.42))return false;return true;});p.x=res.x;p.z=res.z;distanceMoved=Math.hypot(p.x-oldx,p.z-oldz);moving=distanceMoved>.001;approachStep=!!approaching&&moving;
    if(Math.abs(angle)>.65)this.playerActor.feet?.reset();if(!moving&&this.path.length)this.path=[];}
   const p=this.player.position;
   if(crossedRift(this.realm,p.x,p.z)){void this.enterRift();return;}
   const floor=this.floorAt(p.x,p.z,p.y+.42)+.045;
   if(this.grounded){p.y=floor;this.lastSafe=[p.x,p.z];}
   else{
    const inRiver=this.isWater(p.x,p.z);
    const waterline=inRiver?this.riverSurface().height:null;
    const landingFloor=inRiver&&this.bridgeFloor(p.x,p.z)===null?-Infinity:floor;
    const jump=stepAirborne(p.y,this.verticalVelocity,dt,landingFloor,waterline);
    p.y=jump.height;this.verticalVelocity=jump.velocity;this.grounded=jump.landed;
    if(jump.landed)this.lastSafe=[p.x,p.z];
    if(jump.submerged){
     p.set(this.lastSafe[0],this.floorAt(...this.lastSafe)+.045,this.lastSafe[1]);
     this.grounded=true;this.verticalVelocity=0;this.cb.toast?.('Здесь слишком глубоко. Найди переправу.');
    }
   }
   let nearest=null,distance=3.1;for(const o of this.objects){if(!o.mesh.visible||o.done&&o.kind!=='npc'&&o.kind!=='portal')continue;const d=this.distance(o);if(d<distance){distance=d;nearest=o;}}this.updateAction(dt);
   this.nearest=this.action?.node||nearest;
   this.cb.near?.(this.nearest,!!(this.action?.station.seat&&!this.action.approaching));
   if(this.action?.station.seat||!this.action)this.cb.hold?.(null,0);
   if(Math.floor(this.time*2)!==Math.floor((this.time-dt)*2))this.tickExplore();if(!this.action&&this.waypoint&&this.distance(this.waypoint)<3){this.waypoint=null;this.path=[];this.target.visible=false;}
  }
  this.art.update(this.time);for(const asset of this.signatureAssets)asset.update(this.time);this.poseActor(dt,moving,running,distanceMoved,approachStep);for(const o of this.objects)if(o.prop){const done=o.kind==='camp'||!!o.done,p=this.action?.node===o?this.action.progress:done?1:0;o.prop.update(p,done,this.time);}for(const prop of this.props)prop.update(1,true,this.time);
  for(const lamp of this.lamps)lamp.glow.visible=this.realmId!=='granat'||this.state.journey.tasks.granat[1]||lamp.alwaysOn;
  if(this.portalMaterial){this.portalMaterial.uniforms.uTime.value=this.time;this.portalMaterial.uniforms.uOpen.value=this.state.quests[this.realmId].sealed?1:0;}
  if(this.target){this.target.visible=!!this.path.length&&!this.action;if(this.path.length){const t=this.path.at(-1);this.target.position.set(t[0],this.floorAt(...t)+.09,t[1]);this.target.rotation.z=this.time*.35;}}
  this.cameraFrame(dt);
  const {width,height}=this.viewport;
  if(this.nearest&&this.mode==='play'){this.projected.set(this.nearest.x,this.heightAt(this.nearest.x,this.nearest.z)+2.5,this.nearest.z).project(this.camera);this.cb.marker?.(this.projected.z<1?this.nearest:null,(this.projected.x*.5+.5)*width,(-this.projected.y*.5+.5)*height);}else this.cb.marker?.(null);
  const inDialogue=this.mode==='dialogue';this.cameraFill.intensity=inDialogue?(this.realmId==='shaman'?2.15:1.65):.38;this.cameraFill.color.set(inDialogue?(this.realmId==='shaman'?'#f0d7b6':'#d9d4c8'):'#a6bdd5');this.cameraFill.position.copy(this.camera.position);this.cameraFill.position.y+=inDialogue?.8:5;this.cameraFill.target.position.copy(inDialogue?this.cameraLook:this.player.position);this.cameraFill.target.updateMatrixWorld();
  if(this.time>=this.nextDetail){this.updateEnvironmentDetail(this.camera);this.nextDetail=this.time+.12;}
  this.nightLife?.update(this.time,this.camera);
  const player=this.player.position;
  const animating=moving||!this.grounded||inDialogue||this.action?.working;
  const shadowInterval=animating?(this.budget.compact?.105:1/16):(this.budget.compact?.6:.25);
  if(this.time-this.lastShadowTime>=shadowInterval||this.shadowAnchor.distanceToSquared(player)>1.45**2){
   this.sun.position.copy(player);this.sun.position.x-=32;this.sun.position.y+=45;this.sun.position.z-=82;
   this.sun.target.position.copy(player);this.sun.target.updateMatrixWorld();this.shadowAnchor.copy(player);
   this.renderer.shadowMap.needsUpdate=true;this.lastShadowTime=this.time;
  }
  this.post.render(this.scene,this.camera,this.time);this.passiveRendered=this.paused;
  if(this.time>=this.nextStats||this.renderer.domElement.dataset.mode!==this.mode){
   const data=this.renderer.domElement.dataset;this.nextStats=this.time+.5;
   this.sceneDrawCalls=this.post.sceneDrawCalls;this.sceneTriangles=this.post.sceneTriangles;
   data.drawCalls=String(this.sceneDrawCalls);data.triangles=String(this.sceneTriangles);
   data.realm=this.realmId;data.mode=this.mode;data.near=this.nearest?.name||'';
  }
  if(Math.floor(this.time*5)!==Math.floor((this.time-dt)*5))this.cb.map?.();
 }
}
