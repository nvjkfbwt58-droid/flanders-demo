import * as THREE from './assets/three.module.js';
import {createFlyingPig} from './retrowave-pig.js';

const TAU=Math.PI*2;
const clamp=THREE.MathUtils.clamp;
const vertexWorld=`
 varying vec3 vWorld;
 void main(){
   vWorld=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
 }
`;
const hash=i=>{const value=Math.sin(i*43.718)*15427.745;return value-Math.floor(value);};
const keys={
  forward:['w','ц','arrowup'],back:['s','ы','arrowdown'],left:['a','ф','arrowleft'],
  right:['d','в','arrowright'],up:[' '],down:['c','с','control'],boost:['shift']
};

function addSky(scene){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(330,38,22),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:vertexWorld,
    fragmentShader:`
      varying vec3 vWorld;
      void main(){
        vec3 d=normalize(vWorld-vec3(0.,-12.,0.));float h=max(d.y,0.);
        vec3 c=mix(vec3(.22,.039,.22),vec3(.011,.009,.059),smoothstep(0.,.57,h));
        vec3 sun=normalize(vec3(.045,.206,1.));float r=length(d-sun);
        c+=vec3(.36,.045,.14)*exp(-r*r*7.);
        c+=vec3(.94,.17,.14)*exp(-r*r*39.)*.48;
        float p=(d.y-.047)*87.;
        float ribbon=mix(.54,.03,smoothstep(.08,.25,d.y));
        float slot=smoothstep(ribbon-.021,ribbon+.021,fract(p));
        float disc=(1.-smoothstep(.129,.132,r))*slot;
        vec3 color=mix(vec3(1.10,.022,.238),vec3(1.46,.54,.083),smoothstep(.04,.29,d.y));
        c=mix(c,color,disc);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  const data=[];
  for(let i=0;i<310;i++){
    const a=hash(i+340)*TAU,y=.16+hash(i+770)*.84,r=Math.sqrt(1-y*y);
    data.push(263*Math.sin(a)*r,263*y,263*Math.cos(a)*r);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
  scene.add(new THREE.Points(geo,new THREE.PointsMaterial({color:'#b6c6ff',size:.66,opacity:.73,transparent:true,fog:false})));
}

function addGrid(scene){
  const surface=new THREE.Mesh(new THREE.PlaneGeometry(640,640),new THREE.ShaderMaterial({
    vertexShader:vertexWorld,fragmentShader:`
    varying vec3 vWorld;
    float grid(vec2 p,vec2 pitch){
      vec2 q=p/pitch;
      vec2 wave=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.0001));
      return 1.-min(min(wave.x,wave.y),1.);
    }
    void main(){
      vec2 p=vWorld.xz;
      float r=length(vWorld-cameraPosition);
      float fade=exp(-r*.020);
      float closeGrid=grid(p,vec2(3.4));
      float wideGrid=grid(p,vec2(17.));
      vec3 c=mix(vec3(.061,.009,.12),vec3(.009,.013,.053),fade);
      c+=closeGrid*fade*vec3(.48,.025,.54);
      c+=wideGrid*fade*fade*vec3(.055,.52,.77);
      float aisle=(p.x-15.)*.024;c+=vec3(.18,.015,.21)*exp(-aisle*aisle)*.24;
      gl_FragColor=vec4(c,1.);
    }`
  }));
  surface.rotation.x=-Math.PI/2;surface.position.y=-8.7;scene.add(surface);
}

function addMountainRim(scene){
  const positions=[],edges=[],colors=[];
  for(let range=0;range<3;range++){
    const radius=192+range*39,count=100;
    const heights=Array.from({length:count},(_,i)=>(9+hash(i*2+12+range*90)*13+Math.abs(Math.sin(i*.25+range))*(9+range*6))*(Math.sin(i/count*TAU)>.71?.55:1));
    const vertex=(i,r,y)=>[Math.cos(i/ count*TAU)*r,y,Math.sin(i/count*TAU)*r];
    for(let i=0;i<count;i++){
      const top=vertex(i,radius+hash(i+90)*13,heights[i]),next=vertex(i+1,radius+hash((i+1)%count+90)*13,heights[(i+1)%count]);
      const front=vertex(i+.35,radius-27,-8.4);
      const ground=vertex(i+1.35,radius-27,-8.4);
      positions.push(...front,...top,...next,...front,...next,...ground);
      edges.push(...top,...next);
      if(range===0&&i%3===0)edges.push(...front,...top);
      const color=new THREE.Color(['#2b193d','#4b2354','#59375f'][range]).multiplyScalar(.62+.47*hash(i+range*76));
      for(let j=0;j<6;j++)colors.push(color.r,color.g,color.b);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  scene.add(new THREE.Mesh(geo,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:true})));
  const lines=new THREE.BufferGeometry();lines.setAttribute('position',new THREE.Float32BufferAttribute(edges,3));
  scene.add(new THREE.LineSegments(lines,new THREE.LineBasicMaterial({color:'#d167bc',transparent:true,opacity:.43})));
}

function addBeacons(scene){
  const positions=[[0,5.6,27],[9,8,47],[24,10,56],[40,12,48],[53,10,31],[56,7,10]];
  const ringGeometry=new THREE.TorusGeometry(2.8,.047,6,56);
  return positions.map((p,index)=>{
    const material=new THREE.MeshStandardMaterial({color:'#53cbe6',emissive:'#3dd7ff',emissiveIntensity:index?1.1:2.4,roughness:.42});
    const ring=new THREE.Mesh(ringGeometry,material);ring.position.set(...p);
    const ahead=positions[index+1]||[62,5,-12];
    ring.rotation.y=Math.atan2(ahead[0]-p[0],ahead[2]-p[2])*.70;
    scene.add(ring);return ring;
  });
}

export class RetrowaveFlight{
  constructor(actor,aspect,onBeacon){
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#100e2c');this.scene.fog=new THREE.FogExp2('#201339',.0065);
    this.camera=new THREE.PerspectiveCamera(63,aspect,.1,700);
    this.pig=createFlyingPig();
    this.scene.add(this.pig.root);
    this.pig.root.position.set(0,5.5,0);
    this.pig.root.name='Летающая свинья';
    this.time=0;this.yaw=0;this.bank=0;this.speed=11;this.altitude=5.5;this.beacon=0;
    this.actor=actor;this.onBeacon=onBeacon;
    this.original={parent:actor.root.parent,position:actor.root.position.clone(),rotation:actor.root.rotation.clone(),scale:actor.root.scale.clone()};
    this.pig.seat.add(actor.root);
    actor.root.position.set(0,-1.04,0);
    actor.root.rotation.set(0,0,0);
    actor.root.scale.multiplyScalar(.84);
    actor.setState('idle',0);
    const key=new THREE.DirectionalLight('#ffd0a0',2.1);key.position.set(-10,14,-8);this.scene.add(key);
    const rim=new THREE.DirectionalLight('#77d9ff',2.8);rim.position.set(9,4,10);this.scene.add(rim);
    this.scene.add(new THREE.HemisphereLight('#e9b9ff','#621455',2.05));
    addSky(this.scene);addGrid(this.scene);addMountainRim(this.scene);this.beacons=addBeacons(this.scene);
    this.look=new THREE.Vector3();this.forward=new THREE.Vector3();
    this.desired=new THREE.Vector3();
    this.camera.position.set(-5.4,7.8,-.65);
    this.camera.lookAt(0,5.8,4.8);
    this.riderBends={LeftUpLeg:-.84,RightUpLeg:-.84,LeftLeg:1.30,RightLeg:1.30,LeftArm:-.61,RightArm:-.61,LeftForeArm:-.53,RightForeArm:-.53};
    this.riderPose=new Map();this.restPose=new Map();
    actor.mixer.update(.001);
    this.axis=new THREE.Vector3(1,0,0);
    for(const [name,angle]of Object.entries(this.riderBends)){
      const bone=actor.bones.get(name);
      if(bone){
        this.restPose.set(bone,bone.quaternion.clone());
        this.riderPose.set(bone,bone.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(this.axis,angle)));
      }
    }
  }

  update(dt,controls){
    const held=(action)=>keys[action].some(key=>controls[key]);
    const x=Number(held('left'))-Number(held('right'));
    const throttle=Number(held('forward'))-Number(held('back'));
    const lift=Number(held('up'))-Number(held('down'));
    this.time+=dt;
    const targetSpeed=held('boost')?30:throttle>0?23:throttle<0?4.8:13;
    this.speed=THREE.MathUtils.damp(this.speed,targetSpeed,3.6,dt);
    this.bank=THREE.MathUtils.damp(this.bank,x*.43,5,dt);
    this.yaw+=this.bank*3.4*dt;
    const pig=this.pig.root,p=pig.position;
    this.forward.set(Math.sin(this.yaw),0,Math.cos(this.yaw));
    p.addScaledVector(this.forward,this.speed*dt);
    this.altitude=clamp(this.altitude+lift*8.5*dt,-1,29);
    // Soft boundary: the mount turns naturally back toward the lit circuit.
    if(Math.hypot(p.x,p.z)>81){
      const inward=Math.atan2(-p.x,-p.z);
      const delta=inward-this.yaw;
      this.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*dt*1.7;
    }
    p.y=THREE.MathUtils.damp(p.y,this.altitude+Math.sin(this.time*4)*.17,5,dt);
    pig.rotation.order='YXZ';
    pig.rotation.set(-lift*.15,this.yaw,-this.bank);
    this.pig.update(this.time,this.speed,this.bank);
    this.actor.mixer.update(dt);
    for(const [bone,pose] of this.riderPose)bone.quaternion.copy(pose);
    const ahead=this.beacons[this.beacon];
    if(ahead&&p.distanceToSquared(ahead.position)<12){
      ahead.material.emissive.set('#ffa95d');ahead.material.emissiveIntensity=3.1;
      this.onBeacon?.(++this.beacon,this.beacons.length);
      if(this.beacons[this.beacon])this.beacons[this.beacon].material.emissiveIntensity=2.6;
    }
    const open=THREE.MathUtils.smoothstep(this.time,.35,2.15);
    const chase=THREE.MathUtils.lerp(-.65,-5.7,open);
    const side=THREE.MathUtils.lerp(5.1,3.15,open);
    this.desired.copy(p).addScaledVector(this.forward,chase);this.desired.y+=1.95;
    this.desired.x-=Math.cos(this.yaw)*side;this.desired.z+=Math.sin(this.yaw)*side;
    this.camera.position.lerp(this.desired,1-Math.exp(-dt*4.2));
    this.look.copy(p).addScaledVector(this.forward,2.5*open);this.look.y+=.75;
    this.camera.lookAt(this.look);
  }

  resize(aspect){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
  dispose(){
    const {parent,position,rotation,scale}=this.original;
    parent.add(this.actor.root);
    this.actor.root.position.copy(position);
    this.actor.root.rotation.copy(rotation);
    this.actor.root.scale.copy(scale);
    this.actor.feet?.reset();
    this.actor.mixer.update(.05);
    for(const [bone,pose] of this.restPose)bone.quaternion.copy(pose);
    this.pig.root.removeFromParent();
    this.pig.dispose();
    const geometries=new Set(),materials=new Set();
    this.scene.traverse(node=>{
      if(node.geometry)geometries.add(node.geometry);
      if(node.material)materials.add(node.material);
    });
    for(const geometry of geometries)geometry.dispose();
    for(const material of materials)material.dispose();
    this.scene.clear();
  }
}

// Short original loop scheduled in the existing music bus.
export function playFlightScore(audio){
  const ctx=audio.ctx;
  if(!ctx||ctx.state!=='running')return ()=>{};
  const output=ctx.createGain();output.gain.value=.24;output.connect(audio.music);
  const beat=60/104/4,root=[45,41,48,43],melody=[0,7,12,7,15,12,19,12,0,7,12,15,17,15,12,7];
  let next=ctx.currentTime+.06,step=0;
  const live=new Set();
  const note=(midi,time,duration,volume,type)=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
    gain.gain.setValueAtTime(.0001,time);
    gain.gain.exponentialRampToValueAtTime(volume,time+.028);
    gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(gain).connect(output);osc.start(time);osc.stop(time+duration+.025);
    live.add(osc);osc.onended=()=>{live.delete(osc);osc.disconnect();gain.disconnect();};
  };
  const schedule=()=>{
    if(next<ctx.currentTime)next=ctx.currentTime+.03;
    while(next<ctx.currentTime+.23){
      const bass=root[Math.floor(step/16)%4];
      if(step%4===0)note(bass-12,next,beat*2.9,.32,'sine');
      if(step%2===0)note(bass,next,beat*1.7,.096,'triangle');
      note(bass+12+melody[step%16],next,beat*2.25,step%4===2?.09:.055,'triangle');
      if(step%16===0)for(const chord of [0,7,12])note(bass+chord+12,next,beat*14,.025,'sine');
      next+=beat;step++;
    }
  };
  schedule();const timer=setInterval(schedule,65);
  return ()=>{
    clearInterval(timer);
    for(const osc of live){try{osc.stop();}catch{}}
    output.disconnect();
  };
}
