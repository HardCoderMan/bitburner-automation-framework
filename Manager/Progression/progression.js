import {createLogger} from '../../Core/Logger/logger.js';
// Unlock-first strategy. These are suggestions, not automatic destructive transitions.
const GOALS=Object.freeze([
 [4,3,'Singularity automation / RAM cost'],[2,1,'Gang'],[3,1,'Corporation'],[7,1,'Bladeburner'],[10,1,'Sleeve'],[13,1,'Stanek'],[14,1,'IPvGO advanced access'],[8,3,'Stock order API'],[9,1,'Hacknet servers']
]);
export function sourceFilePlan(current,owned){const levels=Object.fromEntries(owned);return [4,2,3,7,10,13,14].filter(n=>n!==current&&(levels[n]??0)===0);}
export function progressionPlan(current,owned){
 if(!Number.isSafeInteger(current)||current<1||!owned||typeof owned[Symbol.iterator]!=='function')return [];
 const levels=new Map(owned);return GOALS.flatMap(([node,target,purpose])=>{
  const level=levels.get(node)??0;if(!Number.isInteger(level)||level<0||level>=target)return [];
  return [{node,level,target,purpose,current:node===current}];
 }).sort((a,b)=>Number(b.current)-Number(a.current));
}
export function daemonReadiness(server,level){
 if(!server)return {ready:false,reason:'World daemon not visible; install The Red Pill and discover the server when eligible'};
 if(!Number.isFinite(level)||!Number.isFinite(server.requiredHackingSkill))return {ready:false,reason:'Hacking requirement unknown'};
 if(!server.hasAdminRights)return {ready:false,reason:'World daemon root access missing'};
 if(level<server.requiredHackingSkill)return {ready:false,reason:`Hacking ${level}/${server.requiredHackingSkill}`};
 return {ready:true,reason:'Root and hacking checks passed; manually verify the endgame and export a save before transition'};
}
export async function main(ns){
 const log=createLogger(ns,'PROGRESSION',{output:'terminal'});
 if(ns.args.length&&!(ns.args.length===1&&ns.args[0]==='--check'))return log.warn('Usage: baf progression [--check]');
 try{const r=ns.getResetInfo();log.info(`BitNode ${r.currentNode}; Source-Files: ${[...r.ownedSF].map(([n,l])=>`${n}.${l}`).join(', ')||'none'}`);
 const plan=progressionPlan(r.currentNode,r.ownedSF);
 for(const p of plan)log.info(`BN${p.node}: SF ${p.level}/${p.target} · ${p.purpose}${p.current?' · current node':''}`);
 const next=plan.find(p=>!p.current);log.info(next?`Suggested next BitNode: ${next.node} (${next.purpose})`:'Configured automation unlock goals satisfied');
 const daemon=ns.serverExists('w0r1d_d43m0n')?ns.getServer('w0r1d_d43m0n'):null;
 const status=daemonReadiness(daemon,ns.getHackingLevel());(status.ready?log.info:log.warn)(status.reason);
 log.info('Read-only plan; no reset, transition or player work started.');
 if(status.ready)log.info('Before transition: export save, verify destination BitNode and stop or reconcile active automation and stock positions. BAF does not invoke a BitNode reset.');
 }catch(e){log.warn(`Progression data unavailable: ${String(e)}`);}
}
