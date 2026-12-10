import {ownsBootstrap,bootstrapConflict,bootstrapHealth} from './ownership.js';
import {discover} from '../Resources/root-plan.js';
import {fullSession} from '../Resources/engine.js';
import {isLocked} from '../State/state.js';

// Only a valid Bootstrap phase and exact tagged workers may be stopped.
export function bootstrapStopPlan(processes,self,{stopController=false,locked=false}={}){
 if(locked)return {blocked:'safety lock',controller:null,workers:[]};
 const early=bootstrapHealth(processes,self);
 const controller=early?.pid==null?null:processes.find(p=>p.host==='home'&&p.pid===early.pid);
 if(early?.status==='CONFLICT'||early?.duplicateWorkers)return {blocked:'automation conflict',controller:null,workers:[]};
 if(controller&&(!stopController||early.status==='INSPECT'))return {blocked:'active or invalid Bootstrap controller',controller:null,workers:[]};
 if(bootstrapConflict(processes.filter(p=>p.pid!==self),controller?.pid))return {blocked:'automation conflict',controller:null,workers:[]};
 const workers=processes.filter(ownsBootstrap);
 if(workers.some(p=>!Number.isSafeInteger(p.pid)||p.pid<=0))return {blocked:'invalid worker identity',controller:null,workers:[]};
 return {blocked:null,controller,workers};
}
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('Run on home');
 const args=ns.args,stopController=args.includes('--stop-controller'),preview=args.includes('--check');
 if(args.some(a=>!['--stop-controller','--check'].includes(a))||new Set(args).size!==args.length)return ns.tprint('Usage: stop-workers.js [--stop-controller] [--check]');
 const inventory=()=>discover(ns).filter(h=>ns.hasRootAccess(h)).flatMap(host=>ns.ps(host).map(p=>({...p,host})));
 const locked=()=>fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 const plan=()=>bootstrapStopPlan(inventory(),ns.pid,{stopController,locked:locked()});
 let p=plan();
 if(p.blocked)return ns.tprint('Bootstrap stop blocked: '+p.blocked);
 if(preview)return ns.tprint('Bootstrap stop preview | '+(p.controller?1:0)+' controller | '+p.workers.length+' tagged workers | no changes');
 // No await between admission and kill; stop producers first, then rescan.
 const stop=pid=>ns.kill(pid)||!inventory().some(x=>x.pid===pid);
 if(p.controller&&!stop(p.controller.pid))return ns.tprint('Bootstrap controller stop failed: '+p.controller.pid);
 p=plan();
 if(p.blocked||p.controller)return ns.tprint('Bootstrap stop interrupted; inspect processes before retrying');
 for(const worker of p.workers)if(!stop(worker.pid))return ns.tprint('Bootstrap worker stop failed: '+worker.pid);
 const remaining=plan();
 if(remaining.blocked||remaining.controller||remaining.workers.length)return ns.tprint('Bootstrap stop incomplete; inspect processes');
 ns.tprint(stopController?'BAF Bootstrap stopped; unrelated scripts preserved':'Bootstrap workers stopped');
}
