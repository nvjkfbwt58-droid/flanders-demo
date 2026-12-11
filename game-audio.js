import {MUSIC_TRACKS} from './audio-tracks.js?v=music-20261124';

const MIX_KEY='flanders-legends-audio-mix-v1';
const clamp=v=>Math.max(0,Math.min(1,Number.isFinite(Number(v))?Number(v):0));
export function loadMix(storage=globalThis.localStorage){
 const mix={music:.56,ambience:.3,effects:.55};
 try{const saved=JSON.parse(storage.getItem(MIX_KEY));for(const k of Object.keys(mix))if(typeof saved?.[k]==='number'&&Number.isFinite(saved[k]))mix[k]=clamp(saved[k]);}catch{}
 return mix;
}
function hold(param,now){if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);else{const value=param.value;param.cancelScheduledValues(now);param.setValueAtTime(value,now);}}
function target(param,value,now,tau=.18){hold(param,now);param.setTargetAtTime(value,now,tau);}
function fade(param,end,now,seconds){
 hold(param,now);
 const start=param.value,curve=new Float32Array(64);
 for(let i=0;i<curve.length;i++){const t=i/(curve.length-1);curve[i]=end>start?start+(end-start)*Math.sin(t*Math.PI/2):end+(start-end)*Math.cos(t*Math.PI/2);}
 param.setValueCurveAtTime(curve,now,Math.max(.05,seconds));
}

export class GameAudio{
 constructor({enabled=false,onChange=()=>{}}={}){
  this.enabled=enabled;this.onChange=onChange;this.mix=loadMix();this.realm='ivan';this.engaged=false;this.previewRealm=null;this.dialogue=false;this.version=0;this.decks=new Set();this.status=enabled?'idle':'muted';
  this.root=document.createElement('div');this.root.id='game-audio';this.root.hidden=true;document.body.append(this.root);
  document.addEventListener('visibilitychange',()=>document.hidden?this.sleep():this.wake());
  window.addEventListener('pagehide',()=>this.sleep());this.notify();
 }
 canPlay(){return this.enabled&&(this.engaged||!!this.previewRealm)&&!document.hidden;}
 notify(status=this.status){this.status=status;this.root.dataset.status=status;this.root.dataset.realm=this.pending?.realm||(status==='playing'?this.current?.realm:null)||this.previewRealm||this.realm;this.root.dataset.dialogue=String(this.dialogue);this.onChange({status,realm:this.root.dataset.realm,enabled:this.enabled,mix:{...this.mix}});}
 ensure(){
  if(this.ctx)return;
  const AudioContext=window.AudioContext||window.webkitAudioContext;
  if(!AudioContext)throw new Error('Web Audio unavailable');
  const c=this.ctx=new AudioContext({latencyHint:'playback'});
  this.output=c.createGain();this.output.gain.value=0;
  const limiter=c.createDynamicsCompressor();limiter.threshold.value=-3;limiter.knee.value=5;limiter.ratio.value=8;limiter.attack.value=.005;limiter.release.value=.2;this.output.connect(limiter);limiter.connect(c.destination);
  this.music=c.createGain();this.duck=c.createGain();this.music.connect(this.duck);this.duck.connect(this.output);
  this.ambience=c.createGain();this.ambience.connect(this.output);this.effects=c.createGain();this.effects.connect(this.output);
  const ir=c.createBuffer(2,c.sampleRate*1.3,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3)*.14;}
  this.room=c.createConvolver();this.room.buffer=ir;const wet=c.createGain();wet.gain.value=.23;this.room.connect(wet);wet.connect(this.effects);
  const noise=c.createBuffer(2,c.sampleRate*3,c.sampleRate);
  for(let ch=0;ch<2;ch++){const d=noise.getChannelData(ch);let last=0;for(let i=0;i<d.length;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.5;}}
  this.wind=c.createBufferSource();this.wind.buffer=noise;this.wind.loop=true;this.windFilter=c.createBiquadFilter();this.windFilter.type='lowpass';this.windFilter.Q.value=.2;
  const rumble=c.createBiquadFilter();rumble.type='highpass';rumble.frequency.value=90;this.windGain=c.createGain();this.windGain.gain.value=.15;this.wind.connect(this.windFilter);this.windFilter.connect(rumble);rumble.connect(this.windGain);this.windGain.connect(this.ambience);this.wind.start();
  this.gust=c.createOscillator();this.gust.frequency.value=.073;const depth=c.createGain();depth.gain.value=.035;this.gust.connect(depth);depth.connect(this.windGain.gain);this.gust.start();
  this.timer=setInterval(()=>this.tick(),500);this.applyMix();
 }
 applyMix(){
  if(!this.ctx)return;const t=this.ctx.currentTime;
  target(this.music.gain,this.mix.music,t);target(this.duck.gain,this.dialogue?.38:1,t,.32);
  target(this.ambience.gain,this.mix.ambience*(this.dialogue?.6:1),t);target(this.effects.gain,this.mix.effects,t);
  const id=this.previewRealm||this.realm;
  target(this.windFilter.frequency,{ivan:780,granat:430,shaman:1100,ermak:620}[id],t,.7);
  target(this.windGain.gain,{ivan:.12,granat:.07,shaman:.17,ermak:.3}[id],t,.8);
 }
 setLevel(name,value){if(!Object.hasOwn(this.mix,name))return;this.mix[name]=clamp(value);try{localStorage.setItem(MIX_KEY,JSON.stringify(this.mix));}catch{}this.applyMix();this.notify();}
 setEnabled(value){this.enabled=!!value;if(this.enabled)this.wake();else{this.sleep();this.notify('muted');}}
 start(realm=this.realm){if(MUSIC_TRACKS[realm])this.realm=realm;this.engaged=true;this.wake();}
 setOverride(factory){
  if(this.override===factory)return;
  this.stopOverride?.();this.stopOverride=null;
  this.override=factory;++this.version;
  if(factory){
   if(this.pending){this.disposeDeck(this.pending);this.pending=null;}
   for(const deck of this.decks)deck.audio.pause();
  }
  if(this.canPlay())this.wake();
 }
 stop(){this.engaged=false;this.previewRealm=null;this.sleep();}
 setRealm(id){if(!MUSIC_TRACKS[id])return;this.realm=id;this.applyMix();if(this.canPlay()&&!this.previewRealm)this.changeTrack(id);else this.notify();}
 setDialogue(value){this.dialogue=!!value;this.applyMix();this.notify();}
 preview(id){if(!MUSIC_TRACKS[id])return;this.previewRealm=id;this.applyMix();this.wake();}
 clearPreview(){if(!this.previewRealm)return;this.previewRealm=null;this.applyMix();if(this.canPlay())this.changeTrack(this.realm);else this.sleep();}
 wake(){
  if(!this.canPlay())return;clearTimeout(this.sleepTimer);
  try{this.ensure();const c=this.ctx;c.resume().then(()=>{if(!this.canPlay())return;target(this.output.gain,.9,c.currentTime,.22);this.applyMix();
  if(this.override){
   this.stopOverride??=this.override(this);this.notify('playing');
  }else this.changeTrack(this.previewRealm||this.realm);}).catch(()=>this.notify('blocked'));}
  catch{this.notify('error');}
 }
 sleep(){
  this.stopOverride?.();this.stopOverride=null;
  clearTimeout(this.sleepTimer);++this.version;
  if(this.pending){this.disposeDeck(this.pending);this.pending=null;}
  if(!this.ctx)return;
  target(this.output.gain,0,this.ctx.currentTime,.035);
  this.sleepTimer=setTimeout(()=>{if(this.canPlay())return;for(const d of this.decks)d.audio.pause();this.ctx.suspend().catch(()=>{});this.notify(this.enabled?'paused':'muted');},160);
 }
 async changeTrack(id,force=false){
  if(this.override||!this.canPlay()||!this.ctx||!MUSIC_TRACKS[id])return;
  if(this.pending?.realm===id&&!force)return;
  if(this.pending){++this.version;this.disposeDeck(this.pending);this.pending=null;}
  if(this.current?.realm===id&&!force&&!this.current.audio.ended){
   try{await this.current.audio.play();if(this.canPlay())this.notify('playing');}catch{if(this.canPlay())this.notify('blocked');}return;
  }
  const version=++this.version;
  if(this.pending){this.disposeDeck(this.pending);this.pending=null;}
  if(this.retiring){this.disposeDeck(this.retiring);this.retiring=null;}
  const meta=MUSIC_TRACKS[id],c=this.ctx,audio=document.createElement('audio');audio.preload='auto';audio.setAttribute('playsinline','');audio.dataset.realm=id;audio.src=new URL(meta.file,import.meta.url).href;
  const gain=c.createGain();gain.gain.value=0;const source=c.createMediaElementSource(audio);source.connect(gain);gain.connect(this.music);
  const deck={audio,gain,source,realm:id};this.decks.add(deck);this.pending=deck;this.root.append(audio);this.notify('loading');
  audio.addEventListener('ended',()=>{if(this.current===deck&&this.canPlay()&&!this.pending)this.changeTrack(this.previewRealm||this.realm,true);});
  try{
   await audio.play();
   if(version!==this.version||!this.canPlay()){this.disposeDeck(deck);if(this.pending===deck)this.pending=null;return;}
   const old=this.current;this.current=deck;this.pending=null;this.root.dataset.track=meta.title;
   const seconds=old?(force?3:4):1.5,now=c.currentTime;fade(gain.gain,meta.gain,now,seconds);
   if(old){this.retiring=old;fade(old.gain.gain,0,now,seconds);old.cleanup=setTimeout(()=>{this.disposeDeck(old);if(this.retiring===old)this.retiring=null;},seconds*1000+120);}
   this.notify('playing');
  }catch(error){
   this.disposeDeck(deck);if(this.pending===deck)this.pending=null;
   if(version===this.version&&this.canPlay()){this.retryAfter=Date.now()+15000;this.notify(error.name==='NotAllowedError'?'blocked':'error');}
  }
 }
 disposeDeck(deck){if(!this.decks.has(deck))return;clearTimeout(deck.cleanup);deck.audio.pause();deck.audio.removeAttribute('src');deck.audio.load();deck.audio.remove();deck.source.disconnect();deck.gain.disconnect();this.decks.delete(deck);}
 tick(){
  if(this.override||!this.canPlay()||this.ctx?.state!=='running')return;
  const d=this.current,a=d?.audio;
  if(a&&Number.isFinite(a.duration)&&a.duration-a.currentTime<4.2&&!a.paused&&!this.pending&&Date.now()>(this.retryAfter||0))this.changeTrack(this.previewRealm||this.realm,true);
  const id=this.previewRealm||this.realm;
  if((id==='ivan'||id==='shaman')&&Math.random()<(id==='shaman'?.035:.018))this.chirp();
 }
 chirp(){
  const c=this.ctx,t=c.currentTime+.03,pan=c.createStereoPanner();pan.pan.value=Math.random()*1.6-.8;pan.connect(this.ambience);
  const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(2900+Math.random()*550,t);o.frequency.exponentialRampToValueAtTime(2350,t+.11);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.009,t+.025);g.gain.exponentialRampToValueAtTime(.00001,t+.16);o.connect(g);g.connect(pan);o.start(t);o.stop(t+.18);o.onended=()=>{o.disconnect();g.disconnect();pan.disconnect();};
 }
 cue(index=0){
  if(!this.canPlay()||this.ctx?.state!=='running')return;
  const c=this.ctx,notes=index===3?[523.25,659.25,783.99]:[392,523.25];
  notes.forEach((f,i)=>{const t=c.currentTime+i*.12,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.1,t+.008);g.gain.exponentialRampToValueAtTime(.00001,t+.95);o.connect(g);g.connect(this.effects);g.connect(this.room);o.start(t);o.stop(t+1);o.onended=()=>{o.disconnect();g.disconnect();};});
 }
}
