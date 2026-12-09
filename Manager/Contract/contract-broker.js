import {acquireRemoteLease,holdsRemoteLease,releaseRemoteLease} from '../../Core/Resources/remote-ram-lease.js';
import {controlPlaneReserve} from '../../Core/Resources/command-reserve.js';
import {loadConfig} from '../../Core/Config/config.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {discover} from '../../Core/Resources/root-plan.js';
import {managerPlacement,starterOwned,sameWorker} from '../../Core/Resources/manager-placement.js';
const JOB='Worker/Contract/contract-job.js',BROKER='Manager/Contract/contract-broker.js',OLD='Manager/Contract/contract-solver.js',LEDGER='contract-solver-v2-failed.txt';
const DEPS=[JOB,OLD,'Manager/Contract/extra-solvers.js','Manager/pilot-guard.js','Core/Logger/logger.js','Core/Logger/colors.js','Core/Logger/icons.js','Core/Logger/formatter.js'];
const norm=p=>p.filename.replace(/^\//,'');
export function validLedger(v){return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.values(v).every(x=>x===true);}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const allowed=()=>{
  const p=readState(ns,'system-profile'),ps=ns.ps('home');
  return p.status==='active'&&p.data?.enabled?.contracts===true&&p.data?.enabled?.['contracts-remote']===true&&
   ps.some(x=>norm(x)==='Core/Supervisor/supervisor.js'&&x.args?.includes('--managed'))&&
   ps.some(x=>norm(x)==='Manager/Hacking/scheduler.js'&&x.args?.length===0)&&
   !ps.some(x=>x.pid!==ns.pid&&[BROKER,OLD,'contract-solver.js','startup.js'].includes(norm(x)))&&
   !ps.some(x=>/^(Booster\/|Tools\/(Updater|Rollback|Installer)\/)/.test(norm(x)))&&
   !maintenanceActive(ps)&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 };
 if(!allowed())return;
 const cfg=loadConfig(ns);if(cfg.resources.coordinatedRoi)return;
 const homeFree=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+ns.getScriptRam(BROKER,'home')-controlPlaneReserve(ns,cfg.resources.homeReserveGb),homeCost=ns.getScriptRam(OLD,'home');
 if(homeCost>0&&homeFree>=homeCost)return; // prefer normal home solver when feasible // do not disrupt coordinated capacity planning
 const hosts=discover(ns),cloud=new Set(ns.cloud.getServerNames()),items=hosts.flatMap(h=>ns.ls(h,'.cct').filter(n=>n.endsWith('.cct')).map(n=>[h,n]));
 if(!items.length)return;
 if(hosts.some(h=>ns.hasRootAccess(h)&&ns.ps(h).some(p=>norm(p)===JOB)))return;
 let ledger;try{ledger=JSON.parse(ns.read(LEDGER)||'{}');if(!validLedger(ledger))throw Error('invalid ledger');}catch(e){return ns.tprint('BAF CONTRACT | Unsafe ledger; distributed execution blocked');}
 const required=ns.getScriptRam(JOB,'home');if(!(required>0)||DEPS.some(p=>!ns.fileExists(p,'home')))return ns.tprint('BAF CONTRACT | Remote job package invalid');
 const row=h=>{
  const rooted=ns.hasRootAccess(h),max=ns.getServerMaxRam(h),used=ns.getServerUsedRam(h);
  const own=rooted?ns.ps(h).filter(starterOwned):[],reclaim=own.reduce((s,p)=>s+p.threads*ns.getScriptRam(p.filename,h),0);
  return {host:h,rooted,cloud:cloud.has(h),max,used,reclaim,own};
 };
 let seq=0;
 async function dispatch(mode,request,preauthorize){
  const options=managerPlacement(hosts.filter(h=>h!=='home'&&!cloud.has(h)).map(row),required);
  for(const opt of options){
   if(!allowed())return null;
   const h=opt.host;
   if(!await ns.scp(DEPS,h,'home')||ns.getScriptRam(JOB,h)!==required)continue;
   if(!allowed())return null;
   const token=ns.pid+'-'+Date.now()+'-'+(++seq),file='/BAF/contract-job-'+token+'.txt',grant='/BAF/contract-grant-'+token+'.txt';
   try{
   if(!await acquireRemoteLease(ns,h,required,token))continue;
   const permitted=()=>allowed()&&holdsRemoteLease(ns,h,required,token);
   if(!permitted())return null;
   if(preauthorize){
    await preauthorize();
    const raw=JSON.stringify({token,pid:ns.pid,key:request.key,expires:Date.now()+20000});
    await ns.write(grant,raw,'w');
    if(ns.read(grant)!==raw||!await ns.scp(grant,h,'home'))return null;
   }
   if(!permitted())return null;
   const live=managerPlacement([row(h)],required)[0];if(!live)return null;
   // Reclaim only exact managed starter workers, never manual processes or batch servers.
   // Scheduler will restore the displaced worker capacity on its next normal pass.
   if(live.needsReclaim){
    for(const p of live.own){
     if(ns.getServerMaxRam(h)-ns.getServerUsedRam(h)>=required)break;
     if(!permitted()||!ns.ps(h).some(x=>sameWorker(x,p))||!ns.kill(p.pid))return null;
    }
   }
   if(!permitted()||ns.getServerMaxRam(h)-ns.getServerUsedRam(h)<required)return null;
   const pid=ns.exec(JOB,h,1,mode,ns.pid,token,JSON.stringify(request));
   if(!pid)return null;
   ns.tprint('BAF DISTRIBUTED | contracts '+mode+' on '+h+' | '+required+' GB'+(live.needsReclaim?' | temporary starter RAM reclaim':''));
   const end=Date.now()+20000;
   while(ns.ps(h).some(p=>p.pid===pid)){
    if(!permitted()||Date.now()>=end){ns.kill(pid);return null;}
    await ns.sleep(100);
   }
   try{const result=JSON.parse(ns.read(file));if(result.token!==token||result.mode!==mode)return null;return result;}catch{return null;}
   }finally{try{for(const name of [file,grant]){ns.rm(name,'home');ns.rm(name,h);}}finally{await releaseRemoteLease(ns,token);}}
  }
  return null;
 }
 const candidate=await dispatch('--inspect',{items,blocked:Object.keys(ledger)});
 if(!candidate)return ns.print('BAF CONTRACT | No safe remote capacity or inspection incomplete');
 if(candidate.status!=='ready'||typeof candidate.key!=='string'||ledger[candidate.key]||!items.some(([h,n])=>h===candidate.host&&n===candidate.name)||!allowed())return;
 const authorize=async()=>{
  // Home is the sole ledger writer. An ambiguous/failed dispatch remains blocked, never retried automatically.
  if(!allowed()||JSON.stringify(JSON.parse(ns.read(LEDGER)||'{}'))!==JSON.stringify(ledger))throw Error('Ledger changed');
  ledger[candidate.key]=true;const raw=JSON.stringify(ledger);
  await ns.write(LEDGER,raw,'w');if(ns.read(LEDGER)!==raw)throw Error('Ledger write not verified');
 };
 const result=await dispatch('--submit',{host:candidate.host,name:candidate.name,key:candidate.key},authorize);
 if(result?.status==='solved'&&result.key===candidate.key){
  delete ledger[candidate.key];await ns.write(LEDGER,JSON.stringify(ledger),'w');ns.tprint('BAF CONTRACT | Remote solved '+candidate.host+' | '+candidate.type+' | '+result.reward);
 }else ns.tprint('BAF CONTRACT | Submission unconfirmed or blocked; ledger retained for safety');
}
