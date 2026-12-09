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
// Same established-infrastructure gate as SQL; protect Formulas only once all
// ports are owned. Full earmark is deliberate: avoid reinvesting the savings.
// Free creation remains available under the existing idle-work policy.
export const FORMULAS_COST=5e9;
export function establishedProgramReserve(step,available,infra,formulasOwned){
 const base=establishedPortReserve(step,available,infra);
 if(step!==null||formulasOwned!==false||!Number.isFinite(available)||available<0||infra?.programsEnabled!==true||infra.homeRam<128||!Number.isFinite(infra.homeRam)||!Number.isSafeInteger(infra.cloudLimit)||infra.cloudLimit<=0||!Number.isSafeInteger(infra.cloudCount)||infra.cloudCount<infra.cloudLimit)return base;
 return Math.max(base,Math.min(available,FORMULAS_COST));
}
export function managedProgramReserve(ns,available){
 const step=portStep(ns),p=readState(ns,'system-profile');
 if((step!==null&&step.id!=='SQLInject.exe')||p.status!=='active'||p.data?.enabled?.programs!==true||ns.getServerMaxRam('home')<128)return growthProgramReserve(step,available);
 try{return establishedProgramReserve(step,available,{homeRam:ns.getServerMaxRam('home'),cloudCount:ns.cloud.getServerNames().length,cloudLimit:ns.cloud.getServerLimit(),programsEnabled:true},ns.fileExists('Formulas.exe','home'));}
 catch{return growthProgramReserve(step,available);}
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
 // A positive full-savings target with no port step is the established
 // infrastructure Formulas policy; this does not add purchase permission.
 return managedProgramReserve(ns,1)>0?{id:'Formulas.exe',kind:'program',cost:FORMULAS_COST}:null;
}
