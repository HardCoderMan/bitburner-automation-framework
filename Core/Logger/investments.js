import {readState,writeState} from '../State/state.js';
// One reset-scoped journal per writer. No shared read-modify-write file.
// Best effort only: spending is already committed; telemetry must not retry it.
export const INVESTMENT_KEYS=Object.freeze(['cloud-manager','cloud-seed','bootstrap-cloud-seed','hacknet-manager','hacknet-seed'].map(x=>'investment-'+x));
export const INVESTMENT_LIMIT=200;
export function investmentEvent(module,action,subject,cost,before=null,after=null,at=Date.now()){
 if(!['CLOUD','HACKNET'].includes(module)||!['buy','upgrade','level','ram','core','cache'].includes(action)||typeof subject!=='string'||!subject||subject.length>120||!Number.isFinite(cost)||cost<=0||!Number.isFinite(at)||at<0)return null;
 return {module,action,subject,cost,before:Number.isFinite(before)?before:null,after:Number.isFinite(after)?after:null,at};
}
export function investmentRows(rows){
 return Array.isArray(rows)?rows.filter(r=>r&&investmentEvent(r.module,r.action,r.subject,r.cost,r.before,r.after,r.at)).slice(-INVESTMENT_LIMIT):[];
}
export async function persistInvestments(ns,key,events){
 if(!INVESTMENT_KEYS.includes(key)||!events?.length)return false;
 try{
  if(ns.getHostname()!=='home')return false;
  const old=readState(ns,key);
  if(!['active','missing','stale'].includes(old.status))return false;
  const fresh=investmentRows(events);if(!fresh.length)return false;
  await writeState(ns,key,[...investmentRows(old.data),...fresh].slice(-INVESTMENT_LIMIT));return true;
 }catch{return false;}
}
export function readInvestments(ns){
 return INVESTMENT_KEYS.flatMap(key=>{try{const s=readState(ns,key);return s.status==='active'?investmentRows(s.data).map(r=>({...r,writer:key})):[];}catch{return [];}}).sort((a,b)=>b.at-a.at);
}
// Sample the known node immediately before and after a successful API action.
// Do not infer an upgrade from an unrelated inventory delta.
export function hacknetObservation(h,offer,index){
 try{if(offer.type==='buy')return null;const s=h.getNodeStats(index);return s[offer.type==='core'?'cores':offer.type]??null;}catch{return null;}
}
export function hacknetEvent(h,offer,index,before){
 return investmentEvent('HACKNET',offer.type,'hacknet-'+index,offer.cost,before,offer.type==='buy'?null:hacknetObservation(h,offer,index));
}

export const GROWTH_ATTEMPT_IDS=Object.freeze(['home-auto-ram','cloud','cloud-seed','hacknet','hacknet-seed']);
export async function recordGrowthAttempt(ns,id,{budget=null,quote=null,actions=0,spent=0,reason}={}){
 if(!GROWTH_ATTEMPT_IDS.includes(id)||typeof reason!=='string'||!Number.isSafeInteger(actions)||actions<0||!Number.isFinite(spent)||spent<0)return false;
 const amount=v=>Number.isFinite(v)&&v>=0?v:null;
 try{await writeState(ns,'growth-attempt-'+id,{at:Date.now(),budget:amount(budget),quote:amount(quote),actions,spent,reason:reason.slice(0,240)});return true;}catch{return false;}
}
export function growthAttemptRows(ns){
 return GROWTH_ATTEMPT_IDS.map(id=>{try{const r=readState(ns,'growth-attempt-'+id),d=r.data;return {id,status:r.status,data:r.status==='active'&&d&&typeof d.reason==='string'&&Number.isFinite(d.at)?d:null};}catch{return {id,status:'unknown',data:null};}});
}
