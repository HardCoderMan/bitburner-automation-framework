import {readState,writeState} from '../State/state.js';
import {remoteBrokerPath,remoteJobPath} from './module-placement.js';
// One live allowlisted Home broker at a time. Existing contract lease format
// is retained; multiple simultaneous broker identities fail closed.
export const REMOTE_RAM_KEY='remote-ram-lease';
export const REMOTE_RAM_TTL=45000;
const norm=p=>String(p.filename).replace(/^\//,'');
const brokers=ps=>ps.filter(p=>remoteBrokerPath(norm(p)));
const validBroker=p=>Array.isArray(p.args)&&p.args.length===1&&p.args[0]==='--once'&&Number.isSafeInteger(p.pid)&&p.pid>0;
export function inspectRemoteLease(record,processes,now=Date.now()){
 const owners=brokers(processes);
 if(!owners.length)return {status:'idle'};
 if(owners.length!==1||!validBroker(owners[0]))return {status:'unknown'};
 if(['missing','stale'].includes(record?.status))return {status:'idle'};
 if(record?.status!=='active')return {status:'unknown'};
 const d=record.data;
 if(d?.lease===null)return {status:'idle'};
 const l=d?.lease;
 if(!l||!Number.isSafeInteger(l.pid)||l.pid<1||typeof l.host!=='string'||!l.host||l.host==='home'||typeof l.token!=='string'||!l.token||!Number.isFinite(l.ram)||l.ram<=0||!Number.isFinite(l.created)||l.created>now||!Number.isFinite(l.expires)||l.expires-l.created!==REMOTE_RAM_TTL)return {status:'unknown'};
 if(l.pid!==owners[0].pid||l.expires<=now)return {status:'idle'};
 return {status:'reserved',lease:l};
}
export function schedulerLeaseAllows(record,processes,host,now=Date.now()){
 const r=inspectRemoteLease(record,processes,now);
 return r.status==='idle'||(r.status==='reserved'&&r.lease.host!==host);
}
export function remoteRamAvailableToConsumer(ns,host){
 // A surviving or manually launched contract job owns its current host until
 // observed exit, even if the broker has died or the lease expired.
 try{
  if(host!=='home'&&ns.ps(host).some(p=>remoteJobPath(norm(p))))return false;
  const ps=ns.ps('home');
  if(!brokers(ps).length)return true;
  return schedulerLeaseAllows(readState(ns,REMOTE_RAM_KEY),ps,host);
 }catch{return false;}
}
// Keep the existing Scheduler contract; all cooperating income/booster workers
// now use the same admission fence.
export const remoteRamAvailableToScheduler=remoteRamAvailableToConsumer;
export async function acquireRemoteLease(ns,host,ram,token,now=Date.now()){
 const ps=ns.ps('home'),owners=brokers(ps);
 if(owners.length!==1||!validBroker(owners[0])||owners[0].pid!==ns.pid||host==='home'||typeof host!=='string'||!host||!Number.isFinite(ram)||ram<=0||typeof token!=='string'||!token)return false;
 const r=inspectRemoteLease(readState(ns,REMOTE_RAM_KEY),ps,now);
 if(r.status!=='idle')return false;
 const lease={pid:ns.pid,host,ram,token,created:now,expires:now+REMOTE_RAM_TTL};
 await writeState(ns,REMOTE_RAM_KEY,{lease});
 return holdsRemoteLease(ns,host,ram,token);
}
export function holdsRemoteLease(ns,host,ram,token,now=Date.now()){
 const r=inspectRemoteLease(readState(ns,REMOTE_RAM_KEY),ns.ps('home'),now);
 return r.status==='reserved'&&r.lease.pid===ns.pid&&r.lease.host===host&&r.lease.ram===ram&&r.lease.token===token;
}
export async function releaseRemoteLease(ns,token){
 const r=readState(ns,REMOTE_RAM_KEY);
 if(r.status==='active'&&r.data?.lease?.pid===ns.pid&&r.data.lease.token===token)await writeState(ns,REMOTE_RAM_KEY,{lease:null});
}
