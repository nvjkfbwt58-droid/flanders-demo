import {StartupFlow} from './startup-flow.js?v=keeper-threshold';

export class StartupSequence{
 constructor(root,callbacks){
  this.root=root;this.cb=callbacks;this.active=false;this.stageHost=root.querySelector('.intro-stage');this.caption=root.querySelector('#intro-caption');this.action=root.querySelector('#intro-action');this.letter=root.querySelector('.keeper-letter');this.loader=root.querySelector('#intro-load-label');this.bar=root.querySelector('[role="progressbar"]');this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.epoch=0;
  this.drawInterval=document.documentElement.classList.contains('iphone')||matchMedia('(pointer: coarse)').matches?32:15.5;
  root.querySelector('#intro-skip').onclick=()=>this.skip();root.querySelector('#intro-pause').onclick=()=>this.pause();root.querySelector('#intro-sound').onclick=()=>this.cb.sound();root.querySelector('#intro-retry').onclick=()=>location.reload();
  this.action.onclick=()=>this.advance();
  root.addEventListener('pointerdown',()=>this.cb.gesture?.());
  document.addEventListener('keydown',e=>{
   if(!this.active||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.skip();}
   else if(e.key===' '&&!e.target.closest?.('button')){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.pause();}
   else if((e.key==='Enter'&&!e.target.closest?.('button'))||['ArrowRight','e','E','у','У'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)this.advance();}
   this.cb.gesture?.();
  },{capture:true});
  document.addEventListener('visibilitychange',()=>{this.last=0;});
  window.addEventListener('resize',()=>this.scene?.resize());
 }
 start({returning=false}={}){
  cancelAnimationFrame(this.raf);this.scene?.dispose();this.scene=null;this.epoch++;
  this.flow=new StartupFlow({returning});this.active=true;this.leaving=false;this.last=0;this.lastDraw=0;this.visualTime=0;this.stage=null;this.world=null;this.skipped=false;this.sceneReady=returning;
  this.root.hidden=false;this.root.inert=false;this.root.classList.remove('intro-leaving','intro-error','intro-paused','intro-rendered','intro-continuous');
  this.root.classList.toggle('intro-returning',returning);this.root.setAttribute('aria-busy','true');
  this.root.querySelector('#intro-pause').textContent='Пауза';this.root.querySelector('#intro-pause').setAttribute('aria-pressed','false');
  this.root.querySelector('#intro-skip').disabled=false;this.root.querySelector('#intro-skip').innerHTML='Пропустить <kbd>Esc</kbd>';
  this.cb.suspend();this.renderFrame();this.prepare();
  if(!returning)this.prepareScene(this.epoch);
  this.raf=requestAnimationFrame(t=>this.frame(t));this.root.focus({preventScroll:true});
 }
 async prepareScene(epoch){
  try{
   const {PrologueScene}=await import('./prologue-scene.js?v=mobile-performance');
   if(epoch!==this.epoch||!this.active||this.leaving||this.skipped)return;
   this.scene=new PrologueScene(this.stageHost);
   this.scene.draw(this.flow.frame,0,this.reduced);
   let timer;
   try{await Promise.race([this.scene.ready,new Promise(resolve=>{timer=setTimeout(resolve,3000);})]);}
   finally{clearTimeout(timer);}
   if(epoch!==this.epoch||!this.active||this.leaving)return;
   this.root.classList.add('intro-rendered');
  }catch(error){console.warn('Пролог показан без 3D',error);}
  finally{if(epoch===this.epoch)this.sceneReady=true;}
 }
 async prepare(){
  const epoch=this.epoch;this.flow.retry();this.root.classList.remove('intro-error');this.progress(0,4,'Открываем письмо');
  let timer;try{const world=await Promise.race([this.cb.prepare(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Loading timed out')),65000);})]);if(epoch!==this.epoch)return;this.world=world;this.flow.markReady();this.progress(4,4,'Мир готов');this.root.setAttribute('aria-busy','false');this.maybeEnter();}
  catch(error){if(epoch!==this.epoch)return;console.warn('Не удалось подготовить мир',error);this.flow.fail(error);this.root.classList.add('intro-error');this.loader.textContent='Не удалось открыть мир';this.root.setAttribute('aria-busy','false');this.root.querySelector('#intro-retry').focus({preventScroll:true});}
  finally{clearTimeout(timer);}
 }
 progress(done,total,label){if(!this.active||!this.flow)return;this.flow.milestone(done,total);this.root.style.setProperty('--load',this.flow.progress);this.bar.setAttribute('aria-valuenow',String(Math.round(this.flow.progress*100)));this.loader.textContent=label;}
 setSound(enabled){const b=this.root.querySelector('#intro-sound');b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label',enabled?'Выключить звук':'Включить звук');b.querySelector('use').setAttribute('href',enabled?'#ui-music':'#ui-muted');b.querySelector('span').textContent=enabled?'Звук включён':'Без звука';}
 skip(){if(!this.active||this.leaving)return;this.skipped=true;this.scene?.dispose();this.scene=null;this.flow.skip();this.root.classList.remove('intro-paused');this.renderFrame();this.root.querySelector('#intro-skip').disabled=true;this.root.querySelector('#intro-skip').textContent='Входим в мир';this.maybeEnter();}
 advance(){
  if(!this.active||this.leaving||!this.flow.awaitingAction)return;
  if(this.flow.frame.id==='lantern')this.cb.lift?.();
  if(this.flow.paused)this.pause();
  this.flow.advance();this.renderFrame();(this.letter.hidden?this.root:this.letter).focus({preventScroll:true});this.maybeEnter();
 }
 pause(){if(!this.active||this.leaving)return;this.flow.paused=!this.flow.paused;this.root.classList.toggle('intro-paused',this.flow.paused);this.root.querySelector('#intro-pause').textContent=this.flow.paused?'Продолжить':'Пауза';this.root.querySelector('#intro-pause').setAttribute('aria-pressed',String(this.flow.paused));}
 renderFrame(){
  const f=this.flow.frame;
  const showAction=this.flow.awaitingAction;
  if(showAction&&this.action.hidden)this.action.textContent=f.action;
  this.action.hidden=!showAction;
  if(this.stage===f.id)return;
  this.stage=f.id;this.root.dataset.stage=f.id;this.letter.hidden=f.id!=='letter';
  this.caption.textContent=f.id==='portal'&&!this.flow.returning?'':f.caption;
 }
 async maybeEnter(){
  if(!this.active||this.leaving||!this.flow.canEnter)return;this.leaving=true;const epoch=this.epoch;
  try{
   const continuous=!this.skipped&&this.scene?.crossing;
   if(continuous){
    this.scene.draw(this.flow.frame,this.visualTime,this.reduced,this.world);
    this.root.classList.add('intro-continuous');
   }
   this.scene?.dispose();this.scene=null;
   await this.cb.reveal();if(epoch!==this.epoch)return;
   this.root.classList.add('intro-leaving');
   await new Promise(r=>setTimeout(r,continuous?160:this.reduced?120:this.flow.returning?300:650));
   if(epoch!==this.epoch)return;
   this.active=false;cancelAnimationFrame(this.raf);this.root.hidden=true;this.root.inert=true;this.cb.play();
  }
  catch(error){this.leaving=false;this.flow.fail(error);this.root.classList.add('intro-error');this.loader.textContent='Не удалось открыть мир';}
 }
 frame(ms){
  if(!this.active)return;
  const dt=this.last?Math.min((ms-this.last)/1000,.15):0;this.last=ms;
  if(!document.hidden&&!this.leaving){
   const waitingForMaterials=!this.sceneReady&&this.flow.frame.id==='brand'&&this.flow.frame.local>.84;
   if(!waitingForMaterials)this.flow.tick(dt);
   if(!this.flow.paused)this.visualTime+=dt;
   this.renderFrame();
   if(this.scene&&!this.skipped&&ms-this.lastDraw>=(this.world?.budget.compact?32:this.drawInterval)){this.scene.draw(this.flow.frame,this.visualTime,this.reduced,this.world);this.lastDraw=ms;}
   if(this.flow.frame.id==='portal'&&!this.flow.returning&&this.flow.frame.local>.78&&!this.caption.textContent)this.caption.textContent=this.cb.arrival?.()??this.flow.frame.caption;
   this.maybeEnter();
  }
  this.raf=requestAnimationFrame(t=>this.frame(t));
 }
}
