export const TELEMETRY_SCRIPT='Core/Telemetry/income-collector.js';
export const TELEMETRY_MIN_RAM=128;
export const TELEMETRY_SAMPLE_MS=5000;
export const TELEMETRY_CHECKPOINT_MS=30000;
const SUP='Core/Supervisor/supervisor.js';
const norm=p=>String(p?.filename??'').replace(/^\//,'');
const managed=p=>Number.isSafeInteger(p?.pid)&&p.pid>0&&p.threads===1&&p.args?.length===1&&p.args[0]==='--managed';
export function collectorOwner(processes,pid,profile){
 if(profile?.status!=='active'||!profile.data?.enabled||!Object.values(profile.data.enabled).some(v=>v===true)||!Array.isArray(processes))return null;
 const self=processes.filter(p=>norm(p)===TELEMETRY_SCRIPT),sup=processes.filter(p=>norm(p)===SUP);
 return self.length===1&&managed(self[0])&&self[0].pid===pid&&sup.length===1&&managed(sup[0])?sup[0].pid:null;
}
export function telemetryReadStatus(status,rows,now,processes){
 if(status==='blocked')return 'SAVE BLOCKED';
 const owners=processes.filter(p=>norm(p)===TELEMETRY_SCRIPT);
 if(owners.length!==1||!managed(owners[0]))return owners.length>1?'COLLECTOR CONFLICT':'COLLECTOR NOT RUNNING';
 const latest=rows.at(-1)?.time;
 if(!Number.isFinite(latest))return 'COLLECTING';
 return now-latest>2*TELEMETRY_CHECKPOINT_MS?'CHECKPOINT STALE':'CHECKPOINT READY';
}
