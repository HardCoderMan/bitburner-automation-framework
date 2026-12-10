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
// Distant unlocks retain a partial reserve; near-affordable unlocks protect their cost.
export const FORMULAS_COST=5e9;
export const DARKSCAPE_COST=50e6;
export function unlockReserve(available,cost){
 if(!Number.isFinite(available)||available<0||!Number.isFinite(cost)||cost<=0)return 0;
 return Math.min(cost,available>=cost*.8?available:available*.25);
}
export const FORMULAS_CLOUD_TARGET=128;
export function cloudGrowthPending(rams,limit){
 return Array.isArray(rams)&&rams.length>0&&Number.isFinite(limit)&&limit>0&&rams.every(r=>Number.isFinite(r)&&r>0&&r<=limit)&&rams.some(r=>r<Math.min(FORMULAS_CLOUD_TARGET,limit));
}
// Full savings only after every slot has a verified useful baseline.
// Below the baseline or with unavailable inventory, keep existing pacing.
export function matureCloudFleet(rams,slots,limit){
 return Number.isSafeInteger(slots)&&slots>0&&Array.isArray(rams)&&rams.length===slots&&Number.isFinite(limit)&&limit>0&&rams.every(r=>Number.isFinite(r)&&r>=Math.min(FORMULAS_CLOUD_TARGET,limit)&&r<=limit);
}
export function formulasSavings(available,rams,slots,limit){
 if(!Number.isFinite(available)||available<0)return 0;
 return matureCloudFleet(rams,slots,limit)?Math.min(available,FORMULAS_COST):unlockReserve(available,FORMULAS_COST);
}
export function establishedProgramReserve(step,available,infra,formulasOwned){
 const base=establishedPortReserve(step,available,infra);
 if(step!==null||formulasOwned!==false||!Number.isFinite(available)||available<0||infra?.programsEnabled!==true||infra.homeRam<128||!Number.isFinite(infra.homeRam)||!Number.isSafeInteger(infra.cloudLimit)||infra.cloudLimit<=0||!Number.isSafeInteger(infra.cloudCount)||infra.cloudCount<infra.cloudLimit)return base;
 return Math.max(base,formulasSavings(available,infra.cloudRams,infra.cloudLimit,infra.cloudRamLimit));
}
// Growth managers use estimates only; the buyer supplies live Singularity quotes.
export function managedUnlockTarget(ns,{quote=null}={}){
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.programs!==true||!ns.hasTorRouter())return null;
 const offered=(id,cost)=>{if(ns.fileExists(id,'home'))return null;if(quote){try{const live=quote(id);if(!Number.isFinite(live)||live<=0)return null;return {id,kind:'program',cost:live};}catch{return null;}}return {id,kind:'program',cost};};
 const dark=offered('DarkscapeNavigator.exe',DARKSCAPE_COST);
 if(dark)return dark;
 if(ns.getServerMaxRam('home')<128)return null;
 try{const hosts=ns.cloud.getServerNames(),limit=ns.cloud.getServerLimit();if(!Number.isSafeInteger(limit)||limit<=0||hosts.length<limit)return null;}catch{return null;}
 return offered('Formulas.exe',FORMULAS_COST);
}
export function managedProgramReserve(ns,available){
 const step=portStep(ns),p=readState(ns,'system-profile');
 if(step){
  if(step.id!=='SQLInject.exe'||p.status!=='active'||p.data?.enabled?.programs!==true||ns.getServerMaxRam('home')<128)return growthProgramReserve(step,available);
  try{return establishedPortReserve(step,available,{homeRam:ns.getServerMaxRam('home'),cloudCount:ns.cloud.getServerNames().length,cloudLimit:ns.cloud.getServerLimit(),programsEnabled:true});}catch{return growthProgramReserve(step,available);}
 }
 const target=managedUnlockTarget(ns);if(!target)return 0;
 const attempt=readState(ns,'program-attempt');
 if(attempt.status==='active'&&attempt.data?.id===target.id&&attempt.data?.ok===false&&typeof attempt.data.reason==='string'&&!attempt.data.reason.startsWith('budget:'))return Math.min(target.cost,Math.max(0,available)*.25);
 // If the buyer observed a different target, it did not offer this estimate.
 if(attempt.status==='active'&&attempt.data?.policy==='unlock-v2'&&attempt.data?.id==='Formulas.exe'&&target.id==='DarkscapeNavigator.exe')return unlockReserve(available,FORMULAS_COST);
 if(target.id==='Formulas.exe')try{const hosts=ns.cloud.getServerNames();return formulasSavings(available,hosts.map(h=>ns.getServerMaxRam(h)),ns.cloud.getServerLimit(),ns.cloud.getRamLimit());}catch{/* keep previous pacing on unavailable inventory */}
 return unlockReserve(available,target.cost);
}

// Recompute the protected cash using the live balance immediately before a
// managed investment, including after an awaited ROI offer publication.
export function managedGrowthCash(ns,cfg){
 const {available,reserve}=cashCapacity(ns.getServerMoneyAvailable('home'),cfg);
 const earmark=managedProgramReserve(ns,available);
 return {available,reserve,earmark,surplus:Math.max(0,available-earmark),protectedCash:reserve+earmark};
}

// Separate acquisition priority from the ordinary utility purchase loop.
export function scheduledProgramStep(ns,quote=null){
 return portStep(ns)??managedUnlockTarget(ns,{quote});
}

// Trading keeps the greater of its own cash floor and the managed program
// reserve, without counting the base cash floor twice. No program earmark
// is imposed when no active program-purchase profile exists.
export function protectedPlayerCash(ns,cfg,minimum=0){
 if(!Number.isFinite(minimum)||minimum<0)return null;
 try{
  const cash=ns.getServerMoneyAvailable('home'),base=cashCapacity(cash,cfg).reserve,p=readState(ns,'system-profile');
  if(!['active','missing','stale'].includes(p.status))return null;
  if(p.status!=='active'||p.data?.enabled?.programs!==true)return Math.max(minimum,base);
  const available=cash-base,earmark=managedProgramReserve(ns,available);
  if(!Number.isFinite(earmark)||earmark<0||earmark>available)return null;
  return Math.max(minimum,base+earmark);
 }catch{return null;}
}

// Preserve the existing Stock Manager contract.
export const tradingCashReserve=protectedPlayerCash;
