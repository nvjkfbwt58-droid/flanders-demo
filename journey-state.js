import {blankSurvey,readSurvey,nextChapterStep} from './keeper-road.js?v=chapter-order';
import {freshState,loadState,saveState,collect,seal,issueRealmCoupon} from './game-state.js';
import {REALM_ORDER,REALMS} from './realm-data.js';
const key=()=>new URLSearchParams(globalThis.location?.search||'').has('qa')?'flanders-legends-qa-v1':'flanders-legends-v1';
const defaults=()=>({revision:2,windows:Object.fromEntries(REALM_ORDER.map(id=>[id,null])),surveys:Object.fromEntries(REALM_ORDER.map(id=>[id,Array.from({length:3},blankSurvey)])),entered:['ivan'],tasks:Object.fromEntries(REALM_ORDER.map(id=>[id,[false,false,false,false]])),positions:{},explored:{},carry:null,discoveries:[]});
export function freshJourney(){return {...freshState(),journey:defaults()};}
export function loadJourney(storage=globalThis.localStorage){
 const s=loadState(storage),j=defaults();let raw;try{raw=JSON.parse(storage.getItem(key()));}catch{}
 const saved=raw?.journey;if(saved?.revision===2){
  j.entered=['ivan'];for(let i=1;i<4;i++){const id=REALM_ORDER[i],prev=REALM_ORDER[i-1];if(j.entered.includes(prev)&&s.quests[prev].sealed&&saved.entered?.includes(id))j.entered.push(id);else break;}
  for(const id of REALM_ORDER){j.windows[id]=[0,1].includes(saved.windows?.[id])?saved.windows[id]:null;j.surveys[id]=[0,1,2].map(i=>readSurvey(saved.surveys?.[id]?.[i]));const arr=saved.tasks?.[id];if(Array.isArray(arr))j.tasks[id]=[0,1,2,3].map(i=>arr[i]===true);if(!j.tasks[id].slice(0,3).every(Boolean))j.tasks[id][3]=false;const p=saved.positions?.[id];if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&Math.hypot(...p)<230)j.positions[id]=p;const ex=saved.explored?.[id];j.explored[id]=Array.isArray(ex)?[...new Set(ex.filter(v=>Number.isInteger(v)&&v>=0&&v<625))]:[];}
  if(saved.carry&&REALM_ORDER.includes(saved.carry.realm)&&[0,1,2].includes(saved.carry.index)&&REALMS[saved.carry.realm].missions[saved.carry.index].delivery&&!j.tasks[saved.carry.realm][saved.carry.index])j.carry={realm:saved.carry.realm,index:saved.carry.index};j.discoveries=Array.isArray(saved.discoveries)?saved.discoveries.filter(v=>typeof v==='string').slice(0,40):[];
 }else{
  for(let i=0;i<4;i++){const id=REALM_ORDER[i],q=s.quests[id];if(q.sealed){j.tasks[id]=[true,true,true,true];if(i<3&&REALM_ORDER.slice(0,i+1).every(r=>s.quests[r].sealed))j.entered.push(REALM_ORDER[i+1]);}else{q.collected=[];q.solved=false;}}
  s.position=null;
 }
 s.journey=j;for(const id of REALM_ORDER){if(j.tasks[id][3]||s.quests[id].sealed)for(const survey of j.surveys[id]){survey.done=true;survey.seen=true;}if(s.quests[id].sealed){j.tasks[id]=[true,true,true,true];issueRealmCoupon(s,id);}}if(!j.entered.includes(s.active))s.active=j.entered.at(-1);if(saved?.revision===2)s.position=j.positions[s.active]||null;return s;
}
export function canEnter(s,id){return s.journey.entered.includes(id);}
export function missionAllowed(s,id,index){
 if(s.active!==id||!canEnter(s,id)||!s.quests[id].accepted||s.quests[id].sealed)return false;
 const step=nextChapterStep(s,id);
 return step?.kind==='mission'&&step.index===index;
}
export function activeCargo(s,id){
 const carry=s.journey.carry;
 return carry?.realm===id&&missionAllowed(s,id,carry.index)?carry:null;
}
export function completeMission(s,id,index){if(!Number.isInteger(index)||index<0||index>3||!missionAllowed(s,id,index))return false;s.journey.tasks[id][index]=true;if(index<3)collect(s,id,index);else s.quests[id].solved=true;if(s.journey.carry?.realm===id&&s.journey.carry.index===index)s.journey.carry=null;return true;}
export function claimSeal(s,id){if(!s.journey.tasks[id].every(Boolean))return false;if(!seal(s,id))return false;issueRealmCoupon(s,id);return true;}
export function enterNext(s,id){const index=REALM_ORDER.indexOf(id);if(index<0||!s.quests[id].sealed||!s.journey.tasks[id].every(Boolean))return null;if(index===3)return 'home';const next=REALM_ORDER[index+1];if(!s.journey.entered.includes(next))s.journey.entered.push(next);s.active=next;s.position=s.journey.positions[next]||null;return next;}
export function saveJourney(s,storage=globalThis.localStorage){return saveState(s,storage);}
