import {collectFactionBasics,factionRows,suggestedWork} from '../../Core/Resources/faction-advice.js';
import {publishAdvice} from '../../Core/Resources/faction-advice-state.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {controlPlaneReserve} from '../../Core/Resources/command-reserve.js';
export function hacknetTotals(ns){
 try{const totals={level:0,ram:0,cores:0};for(let i=0;i<ns.hacknet.numNodes();i++){const n=ns.hacknet.getNodeStats(i);for(const k of Object.keys(totals)){if(!Number.isFinite(n[k])||n[k]<0)return null;totals[k]+=n[k];}}return totals;}catch{return null;}
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length>1||!['--check','--once'].includes(ns.args[0]??'--check'))return ns.tprint('Usage: run Manager/Faction/faction-advice.js [--check|--once]');
 const input=collectFactionBasics(ns,hacknetTotals(ns));
 if(ns.args[0]!=='--once'){for(const r of factionRows(input))ns.tprint(r.faction+' | '+r.status+' | '+r.detail);const work=suggestedWork(factionRows(input));if(work)ns.tprint(work);return;}
 if(fullSession(ns)||maintenanceActive(ns.ps('home'))||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return;
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')==='Manager/Faction/faction-advice.js'))return;
 const p=readState(ns,'system-profile'),cfg=loadConfig(ns);
 if(p.status!=='active'||p.data?.enabled?.['faction-advice']!==true)return;
 const free=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+ns.getScriptRam('Manager/Faction/faction-advice.js','home')-controlPlaneReserve(ns,cfg.resources.homeReserveGb);
 const canAuto=(id,script)=>p.data.enabled[id]===true&&singularityAccess(ns)===true&&ns.getScriptRam(script,'home')>0&&ns.getScriptRam(script,'home')<=free;
 let busy=false;
 if(singularityAccess(ns)===true){try{busy=ns.singularity.getCurrentWork()!==null;}catch{busy=true;}}
 const joinAuto=canAuto('faction-join','Manager/Faction/join-manager.js')||canAuto('faction','Manager/Faction/faction-manager.js');
 await publishAdvice(ns,input,{manualBackdoor:true,manualJoin:!joinAuto,manualWork:!busy&&!canAuto('faction','Manager/Faction/faction-manager.js')});
}
