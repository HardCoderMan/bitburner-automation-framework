import {createLogger} from '../../Core/Logger/logger.js';
import {isLocked} from '../../Core/State/state.js';
import {legacyNames} from '../../Core/Supervisor/recovery-policy.js';
// Unlock-first strategy. These are suggestions, not automatic destructive transitions.
const GOALS=Object.freeze([
 [4,3,'Singularity automation / RAM cost'],[5,1,'Permanent Formulas.exe / Intelligence'],[1,1,'32 GB starting Home RAM'],[2,1,'Gang'],[3,1,'Corporation'],[7,1,'Bladeburner'],[10,1,'Sleeve'],[13,1,'Stanek'],[14,1,'IPvGO advanced access'],[8,3,'Stock order API'],[9,1,'Hacknet servers']
]);
export function verifiedSourceFiles(current,owned){
 if(!Number.isSafeInteger(current)||current<1||!owned||typeof owned[Symbol.iterator]!=='function')return null;
 const levels=new Map();try{for(const entry of owned){if(!Array.isArray(entry)||entry.length!==2)return null;const [node,level]=entry;if(!Number.isSafeInteger(node)||node<1||!Number.isSafeInteger(level)||level<0||levels.has(node))return null;levels.set(node,level);}}catch{return null;}
 return levels;
}
// Capture inventory and reset identity together. A changing or unknown
// epoch cannot support a transition-readiness report.
export function progressionSnapshot(r){
 const levels=verifiedSourceFiles(r?.currentNode,r?.ownedSF);
 if(!levels||![r.lastNodeReset,r.lastAugReset].every(t=>Number.isFinite(t)&&t>=0))return null;
 return {currentNode:r.currentNode,lastNodeReset:r.lastNodeReset,lastAugReset:r.lastAugReset,levels:[...levels].sort((a,b)=>a[0]-b[0])};
}
export function sameProgressionSnapshot(a,b){
 return !!a&&!!b&&a.currentNode===b.currentNode&&a.lastNodeReset===b.lastNodeReset&&a.lastAugReset===b.lastAugReset&&JSON.stringify(a.levels)===JSON.stringify(b.levels);
}
// Home-only observation, not proof that the game is safe to reset. Unknown
// processes and safety locks block this checklist; remote and stock checks remain manual.
export function transitionHomeCheck(processes,locks,selfPid){
 if(!Array.isArray(processes)||!Array.isArray(locks)||locks.length!==3||!Array.from(locks).every(x=>typeof x==='boolean')||!Array.from(processes).every(p=>typeof p?.filename==='string'&&p.filename.length>0&&Number.isSafeInteger(p.pid)&&p.pid>0)||new Set(processes.map(p=>p.pid)).size!==processes.length)return {status:'unknown',reasons:['Home inventory or safety locks unavailable']};
 const reasons=[];
 if(locks.some(Boolean))reasons.push('Safety lock active or unverifiable');
 const active=processes.filter(p=>p.pid!==selfPid).map(p=>p.filename.replace(/^\//,'')).filter(n=>/^(Core\/(Supervisor|Bootstrap)\/|Manager\/|Worker\/|Booster\/|Tools\/(Installer|Updater|Rollback)\/)/.test(n)||legacyNames.has(n));
 if(active.length)reasons.push('Active automation/maintenance on Home: '+[...new Set(active)].sort().join(', '));
 return {status:reasons.length?'blocked':'clear',reasons};
}
export function sourceFilePlan(current,owned){const levels=verifiedSourceFiles(current,owned);return levels?[4,2,3,7,10,13,14].filter(n=>n!==current&&(levels.get(n)??0)===0):[];}
export function progressionPlan(current,owned){
 const levels=verifiedSourceFiles(current,owned);if(!levels)return [];
 return GOALS.flatMap(([node,target,purpose])=>{
  const level=levels.get(node)??0;if(!Number.isInteger(level)||level<0||level>=target)return [];
  return [{node,level,target,purpose,current:node===current}];
 }).sort((a,b)=>Number(b.current)-Number(a.current));
}
export function daemonReadiness(server,level){
 if(!server)return {ready:false,reason:'World daemon not visible; install The Red Pill and discover the server when eligible'};
 if(!Number.isFinite(level)||level<0||!Number.isFinite(server.requiredHackingSkill)||server.requiredHackingSkill<0)return {ready:false,reason:'Hacking requirement unknown'};
 if(server.hasAdminRights!==true)return {ready:false,reason:'World daemon root access missing'};
 if(level<server.requiredHackingSkill)return {ready:false,reason:`Hacking ${level}/${server.requiredHackingSkill}`};
 return {ready:true,reason:'Root and hacking checks passed; manually verify the endgame and export a save before transition'};
}
export function transitionAdvice(plan,status,hasFlume){
 if(!Array.isArray(plan))return ['Source-File inventory unavailable; no unlock or transition recommendation.'];
 const current=plan.find(p=>p.current),next=plan.find(p=>!p.current);
 return [
  current?'Current BN'+current.node+' goal: SF '+current.level+'/'+current.target+'; finish this BitNode to earn the next level. Do not abandon for an unlock recommendation.':'Current node has no unfinished configured unlock goal; finishing still earns its Source-File when eligible.',
  next?'After completing current run, consider BN'+next.node+' ('+next.purpose+').':'Configured automation unlock goals satisfied.',
  hasFlume?'b1t_flum3.exe: OWNED — emergency/manual exit only; leaving early forfeits current run progress and does not grant its completion reward.':'b1t_flum3.exe: not owned — can be created in Create Program when the game permits it; not sold on Darkweb.',
  status.ready?'Endgame prerequisites sampled; verify manually before any transition.':'No transition recommended now: '+status.reason
 ];
}
export async function main(ns){
 const log=createLogger(ns,'PROGRESSION',{output:'terminal'});
 if(ns.args.length&&!(ns.args.length===1&&ns.args[0]==='--check'))return log.warn('Usage: baf progression [--check]');
 try{const r=ns.getResetInfo(),first=progressionSnapshot(r);
 if(!first)return log.warn('Source-File inventory or reset epoch unavailable or invalid; no unlock or transition recommendation');
 const levels=new Map(first.levels),plan=progressionPlan(first.currentNode,levels);
 const daemon=ns.serverExists('w0r1d_d43m0n')?ns.getServer('w0r1d_d43m0n'):null;
 const status=daemonReadiness(daemon,ns.getHackingLevel()),hasFlume=ns.fileExists('b1t_flum3.exe','home');
 let home={status:'unknown',reasons:['Home inventory not sampled']};
 if(status.ready)try{home=transitionHomeCheck(ns.ps('home'),['augmentation-lock','rep-booster-lock','xp-booster-lock'].map(k=>isLocked(ns,k)),ns.pid);}catch{}
 if(!sameProgressionSnapshot(first,progressionSnapshot(ns.getResetInfo())))return log.warn('Reset epoch or Source-File inventory changed during inspection; report deferred');
 log.info(`BitNode ${first.currentNode}; Source-Files: ${first.levels.map(([n,l])=>`${n}.${l}`).join(', ')||'none'}`);
 for(const p of plan)log.info(`BN${p.node}: SF ${p.level}/${p.target} · ${p.purpose}${p.current?' · current node':''}`);
 const sf4=levels.get(4)??0;log.info('Singularity RAM multiplier outside BN4: '+([null,16,4,1][sf4]??'locked')+' (owned SF4; active overrides may differ)');
 (status.ready?log.info:log.warn)(status.reason);
 for(const line of transitionAdvice(plan,status,hasFlume))log.info(line);
 log.info('Read-only plan; no reset, transition or player work started.');
 if(status.ready){
  log.info('Home transition checklist: '+home.status.toUpperCase()+' (Home observation only; not reset authorization)');
  for(const reason of home.reasons)log.warn(reason);
  log.info('Before transition: export save, verify destination BitNode, manually verify the actual completion route, stop/reconcile all automation including remote workers, and verify stock positions/orders. BAF does not invoke a BitNode reset.');
 }
 }catch(e){log.warn(`Progression data unavailable: ${String(e)}`);}
}
