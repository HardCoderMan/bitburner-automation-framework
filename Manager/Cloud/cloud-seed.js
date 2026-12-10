import {investmentEvent,persistInvestments,recordGrowthAttempt} from '../../Core/Logger/investments.js';
import {loadConfig} from '../../Core/Config/config.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {programEarmark} from '../../Core/Resources/program-priority.js';
import {managedGrowthCash} from '../../Core/Resources/program-savings.js';
import {cloudSeedRam,isCloudStarter} from '../../Core/Resources/cloud-starter.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const PATH='Manager/Cloud/cloud-seed.js';
const norm=p=>p.filename.replace(/^\//,'');
export function firstCloudBudget(available,step){return Math.max(0,available-programEarmark(step,available))*.25;}
export function seedAllowed(processes,self){
 return processes.some(p=>norm(p)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'))&&processes.some(p=>norm(p)==='Manager/Hacking/scheduler.js'&&p.args?.length===0)&&!processes.some(p=>p.pid!==self&&[PATH,'Manager/Cloud/cloud-manager.js','Core/Bootstrap/bootstrap.js','Manager/Hacking/cloud-batch-manager.js'].includes(norm(p)));
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.cloud!==true||p.data?.enabled?.['cloud-seed']!==true)return;
 const allowed=()=>seedAllowed(ns.ps('home'),ns.pid)&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 if(!allowed())return;
 try{
  const hosts=ns.cloud.getServerNames(),limit=ns.cloud.getServerLimit(),max=ns.cloud.getRamLimit();
  if(hosts.length>=limit){await recordGrowthAttempt(ns,'cloud-seed',{reason:'All server slots filled; upgrades belong to Cloud manager'});return;}
  const cfg=loadConfig(ns),workerRam=ns.getScriptRam('Worker/Hacking/worker.js','home'),minimum=cloudSeedRam(workerRam);
  if(minimum===null||minimum>max)return;
  if(hosts.length&&(cfg.resources.coordinatedRoi||hosts.some(h=>!ns.ps(h).some(isCloudStarter)||ns.getServerMaxRam(h)-ns.getServerUsedRam(h)>=workerRam)))return;
  const growth=managedGrowthCash(ns,cfg);
  const budget=growth.surplus*.25;
  let ram=minimum,quote=ns.cloud.getServerCost(ram);
  if(!Number.isFinite(quote)||quote<=0||quote>budget){ns.print('CLOUD | WAIT BUDGET: }
  while(ram*2<=max){const next=ns.cloud.getServerCost(ram*2);if(!Number.isFinite(next)||next<=0||next>budget)break;ram*=2;quote=next;}
  let i=0;while(ns.serverExists('cloud-worker-'+i))i++;
  const name='cloud-worker-'+i;
  if(!allowed()||ns.cloud.getServerNames().length>=limit||ns.cloud.getServerCost(ram)!==quote)return;
  const r=purchaseWithinPolicy(ns,cfg,quote,()=>ns.cloud.purchaseServer(name,ram),{remaining:budget,extraReserve:Math.max(growth.protectedCash,managedGrowthCash(ns,cfg).protectedCash)});
  if(r.ok&&r.result===name)await persistInvestments(ns,'investment-cloud-seed',[investmentEvent('CLOUD','buy',name,quote,null,ram)]);
  await recordGrowthAttempt(ns,'cloud-seed',{budget,quote,actions:r.ok&&r.result===name?1:0,spent:r.ok&&r.result===name?quote:0,reason:r.ok&&r.result===name?'Server purchased':r.reason??'API rejected'});
  ns.tprint(r.ok&&r.result===name?'BAF CLOUD | Purchased '+name+' '+ram+' GB for $'+quote:'BAF CLOUD | Deferred: '+(r.reason??'API rejected'));
 }catch(e){ns.tprint('BAF CLOUD | Starter unavailable: '+String(e));}
}
+Math.floor(budget)+' / }
  while(ram*2<=max){const next=ns.cloud.getServerCost(ram*2);if(!Number.isFinite(next)||next<=0||next>budget)break;ram*=2;quote=next;}
  let i=0;while(ns.serverExists('cloud-worker-'+i))i++;
  const name='cloud-worker-'+i;
  if(!allowed()||ns.cloud.getServerNames().length>=limit||ns.cloud.getServerCost(ram)!==quote)return;
  const r=purchaseWithinPolicy(ns,cfg,quote,()=>ns.cloud.purchaseServer(name,ram),{remaining:budget,extraReserve:Math.max(growth.protectedCash,managedGrowthCash(ns,cfg).protectedCash)});
  if(r.ok&&r.result===name)await persistInvestments(ns,'investment-cloud-seed',[investmentEvent('CLOUD','buy',name,quote,null,ram)]);
  ns.tprint(r.ok&&r.result===name?'BAF CLOUD | Purchased '+name+' '+ram+' GB for $'+quote:'BAF CLOUD | Deferred: '+(r.reason??'API rejected'));
 }catch(e){ns.tprint('BAF CLOUD | Starter unavailable: '+String(e));}
}
+quote);await recordGrowthAttempt(ns,'cloud-seed',{budget,quote,reason:'First server outside budget or quote unavailable'});return;}
  while(ram*2<=max){const next=ns.cloud.getServerCost(ram*2);if(!Number.isFinite(next)||next<=0||next>budget)break;ram*=2;quote=next;}
  let i=0;while(ns.serverExists('cloud-worker-'+i))i++;
  const name='cloud-worker-'+i;
  if(!allowed()||ns.cloud.getServerNames().length>=limit||ns.cloud.getServerCost(ram)!==quote)return;
  const r=purchaseWithinPolicy(ns,cfg,quote,()=>ns.cloud.purchaseServer(name,ram),{remaining:budget,extraReserve:Math.max(growth.protectedCash,managedGrowthCash(ns,cfg).protectedCash)});
  if(r.ok&&r.result===name)await persistInvestments(ns,'investment-cloud-seed',[investmentEvent('CLOUD','buy',name,quote,null,ram)]);
  ns.tprint(r.ok&&r.result===name?'BAF CLOUD | Purchased '+name+' '+ram+' GB for $'+quote:'BAF CLOUD | Deferred: '+(r.reason??'API rejected'));
 }catch(e){ns.tprint('BAF CLOUD | Starter unavailable: '+String(e));}
}
