import {readState,writeState} from '../../Core/State/state.js';
const SUP='Core/Supervisor/supervisor.js';
export function validResumeProfile(p){return !!p&&!!p.enabled&&typeof p.enabled==='object'&&!Array.isArray(p.enabled)&&Object.values(p.enabled).every(v=>typeof v==='boolean')&&Object.values(p.enabled).some(Boolean)&&Array.isArray(p.stockArgs)&&p.stockArgs.every(a=>typeof a==='string');}
export function resumeProfile(record,epoch){const d=record?.data;if(record?.status!=='active'||d?.pending!==true||!Number.isFinite(d.from)||!(epoch.lastAugReset>d.from)||!validResumeProfile(d.profile))return null;return d.profile;}
export async function main(ns){
 if(ns.getHostname()!=='home')return;
 try{const r=readState(ns,'augmentation-resume','bitnode'),p=resumeProfile(r,ns.getResetInfo());if(!p)return ns.tprint('BAF resume: no authorized post-reset profile');
 const exclusive=()=>!ns.ps('home').some(x=>x.pid!==ns.pid&&/^(Core\/(Supervisor|Bootstrap)\/|Manager\/|Worker\/|Booster\/|Tools\/(Updater|Installer|Rollback)\/|startup\.js)/.test(x.filename.replace(/^\//,'')));
 const sameIntent=()=>{const current=readState(ns,'augmentation-resume','bitnode');return current.status==='active'&&JSON.stringify(current.data)===JSON.stringify(r.data)&&resumeProfile(current,ns.getResetInfo())!==null;};
 const sameProfile=()=>{const current=readState(ns,'system-profile');return current.status==='active'&&JSON.stringify(current.data)===JSON.stringify(p);};
 if(!exclusive()||!sameIntent())return ns.tprint('BAF resume: existing automation or changed intent; inspect baf status');
 const existing=readState(ns,'system-profile');
 if(!['missing','stale'].includes(existing.status)&&!sameProfile())return ns.tprint('BAF resume: existing profile differs or is unknown; inspect baf status');
 await writeState(ns,'system-profile',p);
 if(!exclusive()||!sameIntent()||!sameProfile())return ns.tprint('BAF resume: ownership, profile or intent changed; no Supervisor launch');
 await writeState(ns,'augmentation-resume',{...r.data,pending:false},'bitnode');
 const consumed=readState(ns,'augmentation-resume','bitnode');
 if(!exclusive()||!sameProfile()||consumed.status!=='active'||JSON.stringify(consumed.data)!==JSON.stringify({...r.data,pending:false}))return ns.tprint('BAF resume: final ownership or checkpoint changed; no Supervisor launch');
 const ram=ns.getScriptRam(SUP,'home'),self=ns.getRunningScript(),free=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+(self?.ramUsage??0)*(self?.threads??1);
 if(!(ram>0&&ram<=free))return ns.tprint('BAF resume: profile restored; insufficient Supervisor RAM. Run baf bootstrap or baf start after upgrading RAM.');
 ns.tprint('BAF resume: starting saved managed profile');ns.spawn(SUP,{threads:1,spawnDelay:0},'--managed');
 }catch(e){ns.tprint('BAF resume failed: '+String(e));}
}
