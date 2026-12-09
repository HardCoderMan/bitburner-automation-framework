import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {purchaseWithinPolicy,spendingLimit} from '../../Core/Resources/spending.js';
import {loadConfig} from '../../Core/Config/config.js';
/** Conservative task policy: reduce wanted penalty first, train weak members, otherwise select a productive task. */
export function gangTaskPlan(g,member,tasks){
 const valid=tasks.filter(t=>g.isHacking?t.isHacking:t.isCombat);
 if(g.wantedPenalty<0.9&&g.wantedLevel>1){const t=valid.filter(t=>t.baseWanted<0).sort((a,b)=>a.baseWanted-b.baseWanted)[0];if(t)return t.name;}
 const power=g.isHacking?member.hack:Math.min(member.str,member.def,member.dex,member.agi);
 const train=g.isHacking?'Train Hacking':'Train Combat';
 if(power<100&&tasks.some(t=>t.name===train))return train;
 const t=valid.filter(t=>t.baseMoney>0&&t.difficulty<=Math.max(1,power/100)).sort((a,b)=>b.baseMoney-a.baseMoney)[0];
 return t?.name??(tasks.some(t=>t.name===train)?train:null);
}
// Coordinate a whole team, not independent copies of the same penalty rule.
// Actual wanted gain is a lagging per-cycle observation, never a prediction.
export function gangTeamPlan(g,members,tasks){
 if(typeof g?.isHacking!=='boolean'||typeof g.territoryWarfareEngaged!=='boolean'||![g.wantedPenalty,g.wantedLevel,g.wantedLevelGainRate].every(Number.isFinite)||g.wantedPenalty<0||g.wantedPenalty>1||g.wantedLevel<0||!Array.isArray(members)||!Array.isArray(tasks)||g.territoryWarfareEngaged)return [];
 const names=new Set();
 const power=m=>g.isHacking?m.hack:Math.min(m.str,m.def,m.dex,m.agi);
 if(members.some(m=>!m||typeof m.name!=='string'||!m.name||names.has(m.name)||!names.add(m.name)||typeof m.task!=='string'||!Number.isFinite(power(m))||power(m)<0))return [];
 const usable=tasks.filter(t=>t&&typeof t.name==='string'&&[t.baseWanted,t.baseRespect,t.baseMoney,t.difficulty].every(Number.isFinite)&&(g.isHacking?t.isHacking:t.isCombat));
 const reducers=usable.filter(t=>t.baseWanted<0).sort((a,b)=>a.baseWanted-b.baseWanted||a.name.localeCompare(b.name));
 const reducer=reducers[0]?.name,reduceNames=new Set(reducers.map(t=>t.name));
 const eligible=members.filter(m=>m.task!=='Territory Warfare');
 const existing=eligible.filter(m=>reduceNames.has(m.task));
 const recovering=g.wantedLevel>1&&(g.wantedPenalty<.90||existing.length>0&&g.wantedPenalty<.97);
 const hold=new Set(recovering?existing.map(m=>m.name):[]);
 if(recovering&&reducer&&(g.wantedLevelGainRate>=0||!hold.size||g.wantedPenalty<.80)){
  const candidates=eligible.filter(m=>!hold.has(m.name)).sort((a,b)=>power(b)-power(a)||a.name.localeCompare(b.name));
  // Emergency recovery may use the whole team; otherwise add at most one
  // reducer each pass and observe the next cycle before escalating.
  for(const m of candidates.slice(0,g.wantedPenalty<.80?candidates.length:1))hold.add(m.name);
 }
 const train=g.isHacking?'Train Hacking':'Train Combat',hasTrain=tasks.some(t=>t?.name===train);
 const recruiting=members.length<12&&Number.isFinite(g.respectForNextRecruit)&&g.respectForNextRecruit>0;
 const output=[];
 for(const m of eligible){
  let task=null;
  if(hold.has(m.name))task=reduceNames.has(m.task)?m.task:reducer;
  else if(recovering&&reduceNames.size===0)task=hasTrain?train:null;
  else if(power(m)<100&&hasTrain)task=train;
  else{
   const options=usable.filter(t=>t.difficulty<=Math.max(1,power(m)/100)&&(recruiting?t.baseRespect>0:t.baseMoney>0));
   options.sort((a,b)=>recruiting?b.baseRespect-a.baseRespect||b.baseMoney-a.baseMoney||a.name.localeCompare(b.name):b.baseMoney-a.baseMoney||b.baseRespect-a.baseRespect||a.name.localeCompare(b.name));
   task=options[0]?.name??(hasTrain?train:null);
  }
  if(task&&task!==m.task)output.push({name:m.name,from:m.task,task});
 }
 return output;
}
export function ascensionWorthwhile(hacking,r){return !!r&&(hacking?Number.isFinite(r.hack)&&r.hack>=1.5:['str','def','dex','agi'].every(k=>Number.isFinite(r[k])&&r[k]>=1.5));}
export function bestAscension(api,names,hacking){
 const rows=names.map(name=>({name,result:api.getAscensionResult(name)})).filter(x=>ascensionWorthwhile(hacking,x.result));
 const score=r=>hacking?r.hack:Math.min(r.str,r.def,r.dex,r.agi);
 return rows.sort((a,b)=>score(b.result)-score(a.result)||a.name.localeCompare(b.name))[0]?.name??null;
}
export function equipmentScore(hacking,stats){const keys=hacking?['hack']:['str','def','dex','agi'];if(!stats||keys.some(k=>stats[k]!==undefined&&(!Number.isFinite(stats[k])||stats[k]<=0)))return 0;return keys.reduce((sum,k)=>sum+Math.max(0,(stats[k]??1)-1),0);}
export function gangDevelopmentReady(g){return typeof g?.isHacking==='boolean'&&g.territoryWarfareEngaged===false&&Number.isFinite(g.wantedPenalty)&&g.wantedPenalty>=0&&g.wantedPenalty<=1;}
export function safeAscensionCandidate(api,g,names){
 if(!gangDevelopmentReady(g)||g.wantedPenalty<.95||!Array.isArray(names)||names.length<6||new Set(names).size!==names.length)return null;
 const eligible=names.filter(name=>{const m=api.getMemberInformation(name);return typeof m?.task==='string'&&m.task!=='Territory Warfare';});
 return bestAscension(api,eligible,g.isHacking);
}
export function developGang(ns,g,log){const api=ns.gang,cfg=loadConfig(ns);let remaining=spendingLimit(ns.getServerMoneyAvailable('home'),cfg,{fraction:.01}),bought=0,ascended=0;
 const names=api.getMemberNames();
 if(!gangDevelopmentReady(g))return {ascended,bought};
 const best=safeAscensionCandidate(api,g,names);
 if(best){const fresh=api.getGangInformation(),member=api.getMemberInformation(best);if(gangDevelopmentReady(fresh)&&fresh.isHacking===g.isHacking&&fresh.wantedPenalty>=.95&&api.getMemberNames().includes(best)&&typeof member?.task==='string'&&member.task!=='Territory Warfare'&&ascensionWorthwhile(g.isHacking,api.getAscensionResult(best))&&api.ascendMember(best))ascended++;}
 for(const name of names){if(!gangDevelopmentReady(api.getGangInformation()))break;const m=api.getMemberInformation(name);if(typeof m?.task!=='string'||m.task==='Territory Warfare')continue;const owned=new Set([...(m.upgrades??[]),...(m.augmentations??[])]);const candidates=api.getEquipmentNames().filter(n=>!owned.has(n)).map(n=>({n,cost:api.getEquipmentCost(n),score:equipmentScore(g.isHacking,api.getEquipmentStats(n))})).filter(x=>x.score>0&&x.cost>0&&Number.isFinite(x.cost)).sort((a,b)=>b.score/b.cost-a.score/a.cost);
 for(const x of candidates){const quote=api.getEquipmentCost(x.n),current=api.getMemberInformation(name);if(!gangDevelopmentReady(api.getGangInformation()))break;if(!Number.isFinite(quote)||quote<=0||quote!==x.cost||typeof current?.task!=='string'||current.task==='Territory Warfare'||[...(current.upgrades??[]),...(current.augmentations??[])].includes(x.n))continue;const p=purchaseWithinPolicy(ns,cfg,quote,()=>api.purchaseEquipment(name,x.n),{remaining});if(p.ok&&p.result){remaining-=quote;bought++;break;}}
 }
 log.info(`${ascended} ascension; ${bought} equipment purchases; warfare unchanged`);return {ascended,bought};}
/** Explicit one-pass territory decision, with a fail-closed opponent check. */
export function warfareDecision(api,g){
 if(!Number.isFinite(g.territory)||g.territory<0||g.territory>=1||!Number.isFinite(g.wantedPenalty)||g.wantedPenalty<.95||api.getMemberNames().length<12)return false;
 const all=api.getAllGangInformation();if(!all||typeof all!=='object')return false;
 const opponents=Object.entries(all).filter(([name,v])=>name!==g.faction&&Number.isFinite(v?.territory)&&v.territory>0);
 if(!opponents.length||Object.entries(all).some(([name,v])=>name!==g.faction&&!Number.isFinite(v?.territory)))return false;
 return opponents.every(([name])=>{const chance=api.getChanceToWinClash(name);return Number.isFinite(chance)&&chance>=.97&&chance<=1;});
}
export async function main(ns){const log=createLogger(ns,'GANG',{output:'terminal'}),mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--recruit','--manage','--develop','--warfare','--peace'].includes(mode))return log.warn('Usage: baf gang [--check|--recruit|--manage|--develop|--warfare|--peace]');try{if(!advancedReady(ns,'gang',log,mode!=='--check'))return;const api=ns.gang;if(!api.inGang())return log.warn('Gang membership required');const g=api.getGangInformation(),members=api.getMemberNames();log.info(`${g.faction} · ${members.length} members · wanted ${g.wantedLevel} · territory ${(g.territory*100).toFixed(1)}%`);if(mode==='--check')return;if(mode==='--warfare'||mode==='--peace'){let engage=false;try{engage=mode==='--warfare'&&warfareDecision(api,g);}catch(e){log.warn('Clash estimates unavailable; disabling warfare');}api.setTerritoryWarfare(engage);log.info(`Territory warfare ${engage?'enabled':'disabled'}; one-pass decision, not continuous monitoring`);return;}if(mode==='--manage'||mode==='--develop'){if(loadConfig(ns).automation.advancedStrategy&&g.territoryWarfareEngaged===true){let safe=false;try{safe=warfareDecision(api,g);}catch{}if(!safe){api.setTerritoryWarfare(false);log.warn('Unsafe territory warfare stopped');}}}let n=0;while(api.canRecruitMember()&&n<12){const name=Array.from({length:100},(_,i)=>`BAF-${i+1}`).find(x=>!api.getMemberNames().includes(x));if(!name||!api.recruitMember(name))break;n++;}log.success(`${n} members recruited`);if(mode==='--develop')developGang(ns,api.getGangInformation(),log);if(mode==='--manage'||mode==='--develop'){const current=api.getGangInformation();if(current.territoryWarfareEngaged===true)return log.info('Active territory warfare; task assignments preserved');const tasks=api.getTaskNames().map(t=>api.getTaskStats(t)),rows=api.getMemberNames().map(name=>api.getMemberInformation(name));let changed=0;for(const step of gangTeamPlan(current,rows,tasks)){if(api.getGangInformation().territoryWarfareEngaged!==false)break;if(api.getMemberInformation(step.name).task!==step.from)continue;if(api.setMemberTask(step.name,step.task)&&api.getMemberInformation(step.name).task===step.task)changed++;}log.info(`${changed} tasks changed | observed wanted gain ${current.wantedLevelGainRate} per cycle | respect ${current.respect} | money ${current.moneyGainRate} per cycle`);}}catch(e){log.warn(String(e));}}
