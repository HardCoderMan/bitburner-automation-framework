import {fullSession} from '../../Core/Resources/engine.js';
import {isLocked} from '../../Core/State/state.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {commandReserve} from '../../Core/Resources/command-reserve.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {loadConfig} from '../../Core/Config/config.js';
export function shareThreads(max,used,own,ram,reserve){
 if(![max,used,own,ram,reserve].every(Number.isFinite)||max<0||used<0||used>max+0.001||
 !Number.isSafeInteger(own)||own<0||ram<=0||reserve<0||own*ram>used+0.001)return 0;
 return Math.max(0,Math.floor((max-Math.max(0,used-own*ram)-Math.min(max,Math.max(reserve,Math.min(64,max*0.5))))/ram));
}
export function reconcileHomeShare(ns,{script,tag,ram,reserve,allowed,check=false}){
 const host='home',owns=p=>p.filename.replace(/^\//,'')===script&&p.args?.length===1&&p.args[0]===tag;
 if(!check&&!allowed())return {status:'blocked',threads:0};
 const ps=ns.ps(host).filter(owns),own=ps.reduce((a,p)=>a+p.threads,0);
 if(ps.some(p=>!Number.isSafeInteger(p.pid)||p.pid<=0||!Number.isSafeInteger(p.threads)||p.threads<=0)||new Set(ps.map(p=>p.pid)).size!==ps.length)return {status:'invalid-ram',threads:0};
 const max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host),keep=reserve();
 if(![max,used,own,ram,keep].every(Number.isFinite)||max<0||used<0||used>max+0.001||
    !Number.isSafeInteger(own)||own<0||ram<=0||keep<0||own*ram>used+0.001)
    return {status:'invalid-ram',threads:own};
 const desired=shareThreads(max,used,own,ram,keep);
 if(check)return {status:'preview',threads:desired};
 if(!(ps.length>1||(!own&&desired)||(!desired&&own)||own>desired||Math.abs(desired-own)>=Math.max(10,own*.05)))return {status:'running',threads:own};
 for(const p of ps){
  const current=ns.ps(host).filter(x=>x.pid===p.pid);
  if(!allowed()||current.length!==1||!owns(current[0])||current[0].threads!==p.threads||!ns.kill(p.pid)||ns.ps(host).some(x=>x.pid===p.pid))return {status:'stop-failed',threads:ns.ps(host).filter(owns).reduce((n,x)=>n+x.threads,0)};
 }
 if(!allowed()||ns.ps(host).some(p=>p.filename.replace(/^\//,'')===script&&p.args?.length===1&&p.args[0]===tag))return {status:'blocked',threads:0};
 const actual=shareThreads(ns.getServerMaxRam(host),ns.getServerUsedRam(host),0,ram,reserve());
 if(!actual)return {status:'idle',threads:0};
 return ns.exec(script,host,actual,tag)>0?{status:'started',threads:actual}:{status:'launch-failed',threads:0};
}
export async function main(ns){
 if(ns.getHostname()!=='home')return;
 ns.disableLog('ALL');const script='Worker/Share/share-ram.js',tag='baf-home-share',check=ns.args.includes('--check'),cfg=loadConfig(ns),ram=ns.getScriptRam(script,'home');
 if(!(ram>0)){moduleOutput(ns,'SHARE')('BAF SHARE: worker missing');return;}
 const allowed=()=>pilotAllowed(ns,['home-share-manager.js','rep-booster.js','hacker-booster.js'])&&
    !fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 while(true){
  const r=reconcileHomeShare(ns,{script,tag,ram,reserve:()=>commandReserve(ns,cfg.resources.homeReserveGb),allowed,check});
  if(check){moduleOutput(ns,'SHARE')(`BAF SHARE CHECK: ${r.status} · ${r.threads} available threads; no changes`);return;}
  if(['stop-failed','launch-failed','invalid-ram'].includes(r.status))moduleOutput(ns,'SHARE','log')('SHARE: '+r.status);
  // A periodic burst may temporarily consume the available worker RAM.
  // Reclaim newly free RAM promptly after periodic jobs; preserve the existing
  // resize hysteresis and command reserve so short-lived fluctuations do not churn.
  await ns.sleep(r.threads===0&&['running','idle','launch-failed'].includes(r.status)?5000:15000);
 }
}
