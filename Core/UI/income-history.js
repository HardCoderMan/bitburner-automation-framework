import {readState,writeState,resetEpoch} from '../State/state.js';
import {INCOME_HISTORY_MS,INCOME_HISTORY_LIMIT} from './presentation.js';
export const INCOME_HISTORY_KEY='dashboard-income';
export const INCOME_CHECKPOINT_MS=30000;
const METRICS=['hacking','hacknet','contracts','cash','cashSample','stock','wealth'];
const sameEpoch=(a,b)=>a&&b&&a.currentNode===b.currentNode&&a.lastNodeReset===b.lastNodeReset&&a.lastAugReset===b.lastAugReset;
const validTime=t=>Number.isSafeInteger(t)&&t>=0;
export function encodeIncomeHistory(history,now){
 if(!Array.isArray(history)||!validTime(now)||history.length>INCOME_HISTORY_LIMIT)throw Error('Invalid income history');
 let previous=-1;const rows=[];
 for(const row of history){
  if(!validTime(row?.time)||row.time<=previous||row.time>now)throw Error('Invalid income timestamp');
  previous=row.time;
  if(row.time<now-INCOME_HISTORY_MS)continue;
  rows.push([row.time,...METRICS.map(k=>Number.isFinite(row[k])?row[k]:null)]);
 }
 return {schema:1,rows};
}
export function decodeIncomeHistory(data,now){
 if(data?.schema!==1||!Array.isArray(data.rows)||data.rows.length>INCOME_HISTORY_LIMIT||!validTime(now))throw Error('Invalid income checkpoint');
 let previous=-1;const rows=[];
 for(const row of data.rows){
  if(!Array.isArray(row)||row.length!==METRICS.length+1||!validTime(row[0])||row[0]<=previous||row[0]>now||!Array.from(row).slice(1).every(v=>v===null||Number.isFinite(v)))throw Error('Invalid income checkpoint row');
  previous=row[0];
  if(row[0]>=now-INCOME_HISTORY_MS)rows.push({time:row[0],...Object.fromEntries(METRICS.map((k,i)=>[k,row[i+1]]))});
 }
 return rows;
}
export function loadIncomeHistory(ns,now){
 try{
  const epoch=resetEpoch(ns),record=readState(ns,INCOME_HISTORY_KEY);
  if(record.status==='active')return {epoch,rows:decodeIncomeHistory(record.data,now),status:'restored'};
  if(['missing','stale'].includes(record.status))return {epoch,rows:[],status:'ready'};
  return {epoch,rows:[],status:'blocked'};
 }catch{return {epoch:null,rows:[],status:'blocked'};}
}
export async function saveIncomeHistory(ns,history,epoch,now){
 try{
  if(!sameEpoch(epoch,resetEpoch(ns)))return false;
  const old=readState(ns,INCOME_HISTORY_KEY);
  if(old.status==='active')decodeIncomeHistory(old.data,now);
  else if(!['missing','stale'].includes(old.status))return false;
  const data=encodeIncomeHistory(history,now);
  if(!sameEpoch(epoch,resetEpoch(ns)))return false;
  const written=await writeState(ns,INCOME_HISTORY_KEY,data);
  return written.status==='active'&&sameEpoch(epoch,resetEpoch(ns));
 }catch{return false;}
}
// The missing period is explicitly represented, including a very short close
// and reopen. Never derive a cash rate across separate dashboard sessions.
export function resumeIncomeHistory(rows,now){
 if(!rows.length)return [];
 const last=rows.at(-1).time;
 if(last>=now)return rows;
 return [...rows.filter(r=>r.time>=now-INCOME_HISTORY_MS).slice(-(INCOME_HISTORY_LIMIT-1)),{time:now}];
}
