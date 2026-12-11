export const INTRO_SCENES=[
 {id:'brand',duration:1.55,caption:''},
 {id:'arrival',duration:3.6,action:'Прочесть письмо',caption:''},
 {id:'letter',duration:.9,action:'Убрать письмо',caption:''},
 {id:'lantern',duration:.85,action:'Поднять фонарь',caption:''},
 {id:'portal',duration:8.1,caption:'Найти Ивана Гога'}
];
export class StartupFlow{
 constructor({returning=false}={}){this.returning=returning;this.scenes=returning?[{id:'brand',duration:.38,caption:''},{id:'portal',duration:.87,caption:'Твоя история продолжается.'}]:INTRO_SCENES;this.duration=this.scenes.reduce((n,s)=>n+s.duration,0);this.elapsed=0;this.progress=0;this.ready=false;this.error=null;this.paused=false;}
 get frame(){let start=0;for(let i=0;i<this.scenes.length;i++){const s=this.scenes[i];if(this.elapsed<start+s.duration||i===this.scenes.length-1)return {...s,index:i,local:Math.max(0,Math.min(1,(this.elapsed-start)/s.duration))};start+=s.duration;}}
 tick(dt){if(!this.paused&&!this.error){
  const f=this.frame, start=this.elapsed-f.local*f.duration;
  const ceiling=f.action?start+f.duration-.00001:
    f.id==='portal'&&!this.ready&&!this.returning?start+f.duration*.22:this.duration;
  this.elapsed=Math.max(this.elapsed,Math.min(ceiling,this.elapsed+Math.max(0,Math.min(.15,dt))));
 }return this.frame;}
 milestone(done,total){if(total>0&&Number.isFinite(done))this.progress=Math.max(this.progress,Math.max(0,Math.min(1,done/total)));}
 markReady(){this.ready=true;this.progress=1;this.error=null;}
 fail(error){this.error=error||new Error('World loading failed');this.ready=false;}
 retry(){this.error=null;this.ready=false;this.progress=0;}
 skip(){this.elapsed=this.duration;this.paused=false;}
 advance(){let end=0;for(const s of this.scenes){end+=s.duration;if(end>this.elapsed){this.elapsed=Math.min(end,this.duration);break;}}}
 get awaitingAction(){const f=this.frame;return !!f.action&&f.local>.998;}
 get canEnter(){return this.ready&&!this.error&&this.elapsed>=this.duration;}
}
