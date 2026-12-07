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
import {createLogger} from '../../Core/Logger/logger.js';
export async function main(ns){
 if(ns.ps(ns.getHostname()).some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return;
const log=createLogger(ns,'GANG',{output:'terminal'});const mode=ns.args[0]??'--check';if(ns.args.length>1||!['--check','--recruit','--manage'].includes(mode))return log.warn('Usage: baf gang [--check|--recruit|--manage]');try{if(!ns.gang.inGang())return log.warn('Gang membership required');const g=ns.gang.getGangInformation(),members=ns.gang.getMemberNames();log.info(`${g.faction} · ${members.length} members · wanted ${g.wantedLevel} · territory ${(g.territory*100).toFixed(1)}%`);if(mode==='--recruit'||mode==='--manage'){let n=0;while(ns.gang.canRecruitMember()&&n<12){const name=Array.from({length:100},(_,i)=>`BAF-${i+1}`).find(x=>!ns.gang.getMemberNames().includes(x));if(!name||!ns.gang.recruitMember(name))break;n++;}log.success(`${n} members recruited`);if(mode==='--manage'){const tasks=ns.gang.getTaskNames().map(t=>ns.gang.getTaskStats(t));let changed=0;for(const name of ns.gang.getMemberNames()){const member=ns.gang.getMemberInformation(name),task=gangTaskPlan(ns.gang.getGangInformation(),member,tasks);if(task&&member.task!==task&&ns.gang.setMemberTask(name,task))changed++;}log.info(`${changed} tasks changed; no ascension, purchases or warfare`);}}}catch(e){log.error(String(e));}}
