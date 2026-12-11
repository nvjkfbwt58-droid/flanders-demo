import {finishGarments} from './garment-finish.js';
import * as T from './assets/three.module.js';
import {GLTFLoader} from './assets/addons/loaders/GLTFLoader.js';
import {GroundedFeet,runPlaybackRate,walkPlaybackRate} from './grounded-gait.js?v=crossings-20261201';
import {refineShaman,ShamanArms} from './shaman-costume.js';

export const CHARACTER_MODELS={
  player:{file:'traveler',height:2.15},
  ivan:{file:'ivan',sculpt:true,height:2.35},
  granat:{file:'granat',sculpt:true,height:2.45},
  shaman:{file:'shaman',sculpt:true,height:2.55},
  ermak:{file:'ermak',sculpt:true,height:2.5}
};
const axis=new T.Vector3(1,0,0);
const stillPose=(source)=>{
  const tracks=[];
  for(const track of source.tracks){
    if(!track.name.endsWith('.quaternion')&&!track.name.endsWith('.position'))continue;
    const value=Array.from(track.createInterpolant().evaluate(.08));
    const bone=track.name.split('.')[0];
    if(track.name.endsWith('.quaternion')&&/UpLeg|Leg|Foot|ToeBase/.test(bone))continue;
    if(track.name.endsWith('.position')&&bone!=='Hips')continue;
    const values=[...value,...value,...value];
    if(/Spine02|Head/.test(bone)&&track.name.endsWith('.quaternion')){
      const q=new T.Quaternion().fromArray(value).multiply(new T.Quaternion().setFromAxisAngle(axis,.018));q.toArray(values,value.length);
    }
    tracks.push(new track.constructor(track.name,[0,1.8,3.6],values));
  }
  return new T.AnimationClip('idle',3.6,tracks);
};
export function createJumpClip(model,idle){
  const pose=new Map(idle.tracks.map(t=>[t.name,Array.from(t.values.slice(0,t.getValueSize()))]));
  const tracks=[];
  const bends={LeftUpLeg:[-.2,-.68,-.38,-.1],RightUpLeg:[-.15,-.4,-.7,-.1],LeftLeg:[.4,1.0,.75,.25],RightLeg:[.4,.8,1.15,.25],LeftArm:[-.2,-.6,-.38,-.1],RightArm:[-.2,-.6,-.38,-.1],Spine02:[.08,.16,.04,.1]};
  for(const [name,angles]of Object.entries(bends)){
    const bone=model.getObjectByName(name);if(!bone)continue;
    const base=pose.get(name+'.quaternion')||bone.quaternion.toArray(),values=[];
    for(const a of angles)new T.Quaternion().fromArray(base).multiply(new T.Quaternion().setFromAxisAngle(axis,a)).toArray(values,values.length);
    tracks.push(new T.QuaternionKeyframeTrack(name+'.quaternion',[0,.2,.6,.85],values));
  }
  return new T.AnimationClip('jump',.85,tracks);
}
export class CharacterActor{
  static async load(id){
    const spec=CHARACTER_MODELS[id];if(!spec)throw new Error('Unknown character '+id);
    const url=new URL('assets/models/compact/'+spec.file+'.glb?v=pre-story-models-20261209',import.meta.url);
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),42000);
    try{
      const response=await fetch(url,{signal:controller.signal});
      if(!response.ok)throw Error('Character '+id+' returned HTTP '+response.status);
      const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),new URL('.',url).href);
      return new CharacterActor(id,gltf,spec);
    }catch(error){
      if(controller.signal.aborted)throw new Error('Истекло время загрузки модели: '+spec.file,{cause:error});
      throw error;
    }finally{clearTimeout(timer);}
  }
  constructor(id,gltf,spec){
    this.id=id;this.root=new T.Group();this.model=gltf.scene;if(id==='shaman'&&typeof document!=='undefined')refineShaman(this.model);this.root.add(this.model);this.bones=new Map();
    this.model.traverse(o=>{if(o.isBone)this.bones.set(o.name,o);if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;for(const m of Array.isArray(o.material)?o.material:[o.material]){m.side=T.FrontSide;m.roughness=Math.max(.65,m.roughness);m.envMapIntensity=.65;if(m.map)m.map.anisotropy=4;}}});
    this.fabricMaps=finishGarments(this.model,id);
    this.model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(this.model),size=box.getSize(new T.Vector3());const scale=spec.height/size.y;this.root.scale.setScalar(scale);this.model.position.y-=box.min.y;this.model.position.x-=(box.min.x+box.max.x)/2;this.model.position.z-=(box.min.z+box.max.z)/2;
    this.mixer=new T.AnimationMixer(this.model);const walk=gltf.animations.find(c=>/walk/i.test(c.name)),run=gltf.animations.find(c=>/run/i.test(c.name));if(!walk||!run)throw new Error('Missing locomotion clips: '+id);
    // Keep authored vertical bounce, but remove horizontal root motion: physics owns travel.
    const inPlace=clip=>{const c=clip.clone();for(const t of c.tracks)if(t.name==='Hips.position')for(let i=0;i<t.values.length;i+=3){t.values[i]=t.values[0];t.values[i+2]=t.values[2];}return c;};
    const idle=stillPose(walk);this.actions={idle:this.mixer.clipAction(idle),walk:this.mixer.clipAction(inPlace(walk)),run:this.mixer.clipAction(inPlace(run)),jump:this.mixer.clipAction(createJumpClip(this.model,idle))};
    this.speechBase=new T.Quaternion();this.speaking=false;
    if(id==='shaman')this.shamanArms=new ShamanArms(this.root,this.bones);
    this.actions.jump.setLoop(T.LoopOnce,1);this.actions.jump.clampWhenFinished=true;this.setState('idle',0);this.mixer.update(.001);this.feet=id==='player'?new GroundedFeet(this.root,this.bones):null;this.ready=true;
  }
  setState(name,fade=.18){
    if(this.state===name)return;const next=this.actions[name];if(!next)return;
    const old=this.current;this.state=name;this.current=next;next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).fadeIn(fade).play();if(old)old.fadeOut(fade);
  }
  update(dt,{moving=false,running=false,airborne=false,paused=false,distance,floorAt,speaking=false,walking=false}={}){
    if(paused)return;
    const groundedTravel=moving&&!airborne&&Number.isFinite(distance)&&this.id==='player';
    const gait=walking?'walk':groundedTravel||running?'run':'walk';
    this.setState(airborne?'jump':moving?gait:'idle',.115);
    this.actions.walk.setEffectiveTimeScale(groundedTravel&&walking?walkPlaybackRate(distance,dt):1.55);
    this.actions.run.setEffectiveTimeScale(groundedTravel?runPlaybackRate(distance,dt):1.45);
    this.shamanArms?.restore();
    const head=this.bones.get('Head');
    if(this.speaking)head.quaternion.copy(this.speechBase);
    this.mixer.update(dt);
    if(speaking){
      this.speechBase.copy(head.quaternion);
      head.rotateX(.029*Math.sin(this.mixer.time*3.1)+.016*Math.sin(this.mixer.time*5.2));
    }
    this.speaking=speaking;
    if(!moving&&!airborne)this.shamanArms?.apply(this.mixer.time,speaking);
    if(groundedTravel&&floorAt){
      const action=this.actions[gait];
      this.feet?.apply(action.time/action.getClip().duration,floorAt,gait);
    }else this.feet?.reset();
  }
  dispose(){for(const map of this.fabricMaps.values())map.dispose();this.mixer.stopAllAction();this.mixer.uncacheRoot(this.model);}
}
