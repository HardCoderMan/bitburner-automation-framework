import {loadConfig} from '../../Core/Config/config.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {portStep,programEarmark} from '../../Core/Resources/program-priority.js';
import {cloudSeedRam} from '../../Core/Resources/cloud-starter.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const PATH='Manager/Cloud/cloud-seed.js',NAME='cloud-worker-0';
const norm=p=>p.filename.replace(/^\//,'');
export function firstCloudBudget(available,step){return Math.max(0,available-programEarmark(step,available))*.25;}
export function seedAllowed(processes,self){
 return processes.some(p=>norm(p)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'))&&processes.some(p=>norm(p)==='Manager/Hacking/scheduler.js'&&p.args?.length===0)&&!processes.some(p=>p.pid!==self&&[PATH,'Manager/Cloud/cloud-manager.js','Core/Bootstrap/bootstrap.js'].includes(norm(p)));
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.cloud!==true||p.data?.enabled?.['cloud-seed']!==true)return;
 const allowed=()=>seedAllowed(ns.ps('home'),ns.pid)&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return;
 try{
  if(ns.cloud.getServerNames().length||ns.cloud.getServerLimit()<1||ns.serverExists(NAME))return;
  const cfg=loadConfig(ns),ram=cloudSeedRam(ns.getScriptRam('Worker/Hacking/worker.js','home'));
  if(ram===null||ram>ns.cloud.getRamLimit())return;
  const {available,reserve}=cashCapacity(ns.getServerMoneyAvailable('home'),cfg),step=portStep(ns),budget=firstCloudBudget(available,step),quote=ns.cloud.getServerCost(ram);
  if(!Number.isFinite(quote)||quote<=0||quote>budget||!allowed())return;
  const r=purchaseWithinPolicy(ns,cfg,quote,()=>ns.cloud.purchaseServer(NAME,ram),{remaining:budget,extraReserve:reserve+programEarmark(step,available)});
  ns.tprint(r.ok&&r.result===NAME?'BAF CLOUD | Starter purchased '+NAME+' '+ram+' GB for $'+quote:'BAF CLOUD | Starter deferred: '+(r.reason??'API rejected'));
 }catch(e){ns.tprint('BAF CLOUD | Starter unavailable: '+String(e));}
}
