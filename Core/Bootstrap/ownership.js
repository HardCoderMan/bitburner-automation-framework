import {bootstrapFlags} from './options.js';
import {legacyNames} from '../Supervisor/recovery-policy.js';
export const WORKER='Worker/Hacking/worker.js',TARGET='n00dles';
const norm=s=>String(s).replace(/^\//,'');
export const ownsBootstrap=p=>norm(p.filename)===WORKER&&p.args?.length===2&&p.args[0]===TARGET&&p.args[1]==='bootstrap';
// Exact read-only invocations must not make the controller exit.
export function earlyReadOnly(p){
 const path=norm(p.filename),a=p.args;
 return Array.isArray(a)&&((path==='Core/Supervisor/system.js'&&a.length===1&&a[0]==='status')||
  (path==='Core/Bootstrap/stop-workers.js'&&a.length===2&&a.includes('--check')&&a.includes('--stop-controller')));
}
export function bootstrapConflict(processes,self){
 return processes.some(p=>p.pid!==self&&!ownsBootstrap(p)&&!earlyReadOnly(p)&&(legacyNames.has(norm(p.filename))||/^(Core\/Supervisor\/|Core\/Bootstrap\/|Manager\/|Booster\/|Worker\/|Tools\/(?:Installer|Updater|Rollback)\/)/.test(norm(p.filename))));
}

// Read-only classification of the early control plane, including transient
// sequential phases. It does not certify throughput or managed service health.
const phases=new Set(['Core/Bootstrap/bootstrap.js','Core/Bootstrap/cloud-seed.js','Core/Bootstrap/tor-step.js','Core/Bootstrap/port-step.js','Core/Bootstrap/faction-advice.js']);
export function bootstrapHealth(processes,self,paused=false){
 const controllers=processes.filter(p=>p.host==='home'&&phases.has(norm(p.filename)));
 const workers=processes.filter(ownsBootstrap);
 if(!controllers.length&&!workers.length)return null;
 const controller=controllers.length===1?controllers[0]:null;
 const valid=!!controller&&Number.isSafeInteger(controller.pid)&&controller.pid>0&&!!bootstrapFlags(controller.args);
 const conflict=controllers.length>1||bootstrapConflict(processes.filter(p=>p.pid!==self),controller?.pid);
 const duplicateWorkers=new Set(workers.map(p=>p.host)).size!==workers.length;
 const remote=workers.filter(p=>p.host!=='home').length;
 const status=conflict||duplicateWorkers?'CONFLICT':!valid?'INSPECT':paused?'PAUSED':remote===0?'STARTING':'ACTIVE';
 return {status,controller:controller?.filename??null,pid:controller?.pid??null,workers:workers.length,remote,duplicateWorkers};
}
export function bootstrapHealthMessage(r){
 return 'Bootstrap: '+r.status+' | '+(r.controller??'no single controller')+(r.pid===null?'':' | PID '+r.pid)+' | '+r.remote+' remote workers / '+r.workers+' total';
}
