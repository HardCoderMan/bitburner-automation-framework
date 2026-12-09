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
export function managedProgramReserve(ns,available){
 const step=portStep(ns),p=readState(ns,'system-profile');
 if(step?.id!=='SQLInject.exe'||p.status!=='active'||p.data?.enabled?.programs!==true||ns.getServerMaxRam('home')<128)return growthProgramReserve(step,available);
 try{return establishedPortReserve(step,available,{homeRam:ns.getServerMaxRam('home'),cloudCount:ns.cloud.getServerNames().length,cloudLimit:ns.cloud.getServerLimit(),programsEnabled:true});}
 catch{return growthProgramReserve(step,available);}
}
