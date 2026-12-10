import {collectorOwner,TELEMETRY_SAMPLE_MS,TELEMETRY_CHECKPOINT_MS} from './policy.js';
import {incomeObservation,incomeRates,cashSampleRate} from '../UI/income-rates.js';
import {loadIncomeHistory,saveIncomeHistory,resumeIncomeHistory} from '../UI/income-history.js';
import {retainIncomeHistory} from '../UI/presentation.js';
import {readState,resetEpoch} from '../State/state.js';
import {maintenanceActive} from '../Supervisor/recovery-policy.js';
const sameEpoch=(a,b)=>a&&b&&a.currentNode===b.currentNode&&a.lastNodeReset===b.lastNodeReset&&a.lastAugReset===b.lastAugReset;
export function collectIncomeStep(samples,row){
 const previous=samples.at(-1);
 if(previous&&(previous.reset!==row.reset||row.time<=previous.time||row.time-previous.time>10000))samples=[];
 const cashSample=cashSampleRate(samples.at(-1),row);
 const next=[...samples,row].filter(r=>r.time>=row.time-60000);
 const rates=incomeRates(next[0],row);
 return {samples:next,point:{...(rates??{}),cashSample,time:row.time}};
}
export async function runIncomeCollector(ns,{clock=Date.now,observe=incomeObservation}={}){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--managed')return;
 ns.disableLog('ALL');
 const owner=()=>{const ps=ns.ps('home');return maintenanceActive(ps)?null:collectorOwner(ps,ns.pid,readState(ns,'system-profile'));};
 const initialOwner=owner();if(initialOwner===null)return;
 const now=clock(),storage=loadIncomeHistory(ns,now);
 if(storage.status==='blocked'){ns.print('ERROR | TELEMETRY | Saved income checkpoint invalid; manual recovery required');return;}
 let history=resumeIncomeHistory(storage.rows,now),samples=[],lastWrite=now;
 while(true){
  if(owner()!==initialOwner||!sameEpoch(storage.epoch,resetEpoch(ns)))return;
  const row=observe(ns);
  if(!sameEpoch(storage.epoch,resetEpoch(ns))||row.reset!==storage.epoch.lastAugReset)return;
  const next=collectIncomeStep(samples,row);samples=next.samples;history=retainIncomeHistory(history,next.point);
  if(row.time-lastWrite>=TELEMETRY_CHECKPOINT_MS){
   if(owner()!==initialOwner)return;
   if(!await saveIncomeHistory(ns,history,storage.epoch,row.time)){ns.print('ERROR | TELEMETRY | Income checkpoint verification failed; collector stopped');return;}
   lastWrite=row.time;
  }
  await ns.sleep(TELEMETRY_SAMPLE_MS);
 }
}

export async function main(ns){return runIncomeCollector(ns);}
