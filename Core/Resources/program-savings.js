import {cashCapacity} from './resources.js';
import {readState} from '../State/state.js';
import {growthProgramReserve,portStep} from './program-priority.js';
// Once the early infrastructure is established, finite port unlocks take
// precedence over repeated reinvestment of the same cash balance.
export function establishedPortReserve(step,available,{homeRam,cloudCount,cloudLimit,programsEnabled}={}){
 const base=growthProgramReserve(step,available);
 if(!Number.isFinite(available)||available<0)return base;
 return programsEnabled===true&&homeRam>=128&&Number.isSafeInteger(cloudLimit)&&cloudLimit>0&&Number.isSafeInteger(cloudCount)&&cloudCount>=cloudLimit&&step?.id==='SQLInject.exe'
 ? Math.max(base,Math.min(available,step.cost)):base;
}
// Once all ports are owned, balance distant Formulas savings with productive
// growth on a small enabled Cloud fleet. Near the target or after the bounded
// infrastructure milestone, protect the full remaining program cost.
// Unknown fleet data retains conservative full savings.
export const FORMULAS_COST=5e9;
export const FORMULAS_CLOUD_TARGET=128;
export function cloudGrowthPending(rams,limit){
 return Array.isArray(rams)&&rams.length>0&&Number.isFinite(limit)&&limit>0&&rams.every(r=>Number.isFinite(r)&&r>0&&r<=limit)&&rams.some(r=>r<Math.min(FORMULAS_CLOUD_TARGET,limit));
}
export function establishedProgramReserve(step,available,infra,formulasOwned){
 const base=establishedPortReserve(step,available,infra);
 if(step!==null||formulasOwned!==false||!Number.isFinite(available)||available<0||infra?.programsEnabled!==true||infra.homeRam<128||!Number.isFinite(infra.homeRam)||!Number.isSafeInteger(infra.cloudLimit)||infra.cloudLimit<=0||!Number.isSafeInteger(infra.cloudCount)||infra.cloudCount<infra.cloudLimit)return base;
 const target=infra.cloudGrowthPending===true&&available<FORMULAS_COST*.8?available*.5:available;
 return Math.max(base,Math.min(target,FORMULAS_COST));
}
export function managedProgramReserve(ns,available){
 const step=portStep(ns),p=readState(ns,'system-profile');
 if((step!==null&&step.id!=='SQLInject.exe')||p.status!=='active'||p.data?.enabled?.programs!==true||ns.getServerMaxRam('home')<128)return growthProgramReserve(step,available);
 try{
  const hosts=ns.cloud.getServerNames(),cloudLimit=ns.cloud.getServerLimit(),formulasOwned=ns.fileExists('Formulas.exe','home');
  let pending=false;
  if(step===null&&!formulasOwned&&p.data?.enabled?.cloud===true&&available<FORMULAS_COST*.8){
   try{pending=cloudGrowthPending(hosts.map(h=>ns.getServerMaxRam(h)),ns.cloud.getRamLimit());}catch{/* keep conservative savings */}
  }
  return establishedProgramReserve(step,available,{homeRam:ns.getServerMaxRam('home'),cloudCount:hosts.length,cloudLimit,programsEnabled:true,cloudGrowthPending:pending},formulasOwned);
 }catch{return growthProgramReserve(step,available);}
}

// Recompute the protected cash using the live balance immediately before a
// managed investment, including after an awaited ROI offer publication.
export function managedGrowthCash(ns,cfg){
 const {available,reserve}=cashCapacity(ns.getServerMoneyAvailable('home'),cfg);
 const earmark=managedProgramReserve(ns,available);
 return {available,reserve,earmark,surplus:Math.max(0,available-earmark),protectedCash:reserve+earmark};
}

// Separate acquisition priority from the ordinary utility purchase loop.
export function scheduledProgramStep(ns){
 const step=portStep(ns);
 if(step)return step;
 // A positive savings target with no port step is the established
 // infrastructure Formulas policy; this does not add purchase permission.
 return managedProgramReserve(ns,1)>0?{id:'Formulas.exe',kind:'program',cost:FORMULAS_COST}:null;
}
