import {readState,writeState} from '../../Core/State/state.js';
const SUP='Core/Supervisor/supervisor.js';
export function resumeProfile(record,epoch){const d=record?.data;if(record?.status!=='active'||d?.pending!==true||!Number.isFinite(d.from)||!(epoch.lastAugReset>d.from)||!d.profile?.enabled||typeof d.profile.enabled!=='object'||Array.isArray(d.profile.enabled)||!Object.values(d.profile.enabled).every(v=>typeof v==='boolean')||!Array.isArray(d.profile.stockArgs))return null;return d.profile;}
export async function main(ns){
 if(ns.getHostname()!=='home')return;
 try{const r=readState(ns,'augmentation-resume','bitnode'),p=resumeProfile(r,ns.getResetInfo());if(!p)return ns.tprint('BAF resume: no authorized post-reset profile');
 if(ns.ps('home').some(x=>x.pid!==ns.pid&&/^(Core\/Supervisor\/|Manager\/|Worker\/|Booster\/|startup\.js)/.test(x.filename.replace(/^\//,''))))return ns.tprint('BAF resume: existing automation; inspect baf status');
 await writeState(ns,'system-profile',p);await writeState(ns,'augmentation-resume',{...r.data,pending:false},'bitnode');
 const ram=ns.getScriptRam(SUP,'home'),self=ns.getRunningScript(),free=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+(self?.ramUsage??0)*(self?.threads??1);
 if(!(ram>0&&ram<=free))return ns.tprint('BAF resume: profile restored; insufficient Supervisor RAM. Run baf bootstrap or baf start after upgrading RAM.');
 ns.tprint('BAF resume: starting saved managed profile');ns.spawn(SUP,{threads:1,spawnDelay:0},'--managed');
 }catch(e){ns.tprint('BAF resume failed: '+String(e));}
}
