import {portStep} from '../../Core/Resources/program-priority.js';
import {advisePort} from '../../Core/Resources/program-advice.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {controlPlaneReserve} from '../../Core/Resources/command-reserve.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
export function discover(ns){const seen=new Set(['home']),q=['home'];for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}return q;}
export function rootPlan(ns){const tools=[['BruteSSH.exe',h=>ns.brutessh(h)],['FTPCrack.exe',h=>ns.ftpcrack(h)],['relaySMTP.exe',h=>ns.relaysmtp(h)],['HTTPWorm.exe',h=>ns.httpworm(h)],['SQLInject.exe',h=>ns.sqlinject(h)]].filter(([f])=>ns.fileExists(f,'home'));const hosts=discover(ns);const eligible=hosts.filter(h=>!ns.hasRootAccess(h)&&ns.getServerNumPortsRequired(h)<=tools.length);return {hosts,eligible,tools};}
export async function main(ns){const log=createLogger(ns,'ROOT',{output:'terminal'});if(ns.getHostname()!=='home')return log.warn('Run on home');ns.disableLog('ALL');const check=ns.args.includes('--check');const p=rootPlan(ns);if(check||p.eligible.length)log.info(`${p.hosts.length} hosts, ${p.eligible.length} eligible, ${p.tools.length} port tools`);if(check)return; if(ns.ps('home').some(x=>['startup.js','root-manager.js'].includes(x.filename.replace(/^\//,''))))return log.warn('Legacy root supervision detected; migration required');let done=0;for(const h of p.eligible){try{for(const [,open] of p.tools)open(h);ns.nuke(h);if(ns.hasRootAccess(h))done++;}catch(e){log.warn(`${h}: ${String(e)}`);}}if(done||p.eligible.length)log.success(`${done} newly rooted`);
 if(typeof ns.alert==='function'&&ns.ps('home').some(x=>x.filename.replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&x.args?.includes('--managed'))&&!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))try{
  const cfg=loadConfig(ns),step=portStep(ns),available=cashCapacity(ns.getServerMoneyAvailable('home'),cfg).available,profile=readState(ns,'system-profile'),attempt=readState(ns,'program-attempt');
  const ram=ns.getScriptRam('Manager/Programs/program-manager.js','home');
  const automatic=profile.status==='active'&&profile.data?.enabled?.programs===true&&singularityAccess(ns)===true&&ram>0&&ram<=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')-controlPlaneReserve(ns,cfg.resources.homeReserveGb)&&!(attempt.status==='active'&&attempt.data?.id===step?.id&&attempt.data?.ok===false);
  await advisePort(ns,step,available,{automatic});
 }catch(e){log.warn('Program advice unavailable: '+String(e));}
}
