import {REMOTE_ADVICE_BROKER as BROKER,REMOTE_ADVICE_JOB as JOB,remoteBrokerPath,remoteJobPath} from '../../Core/Resources/module-placement.js';
import {acquireRemoteLease,holdsRemoteLease,releaseRemoteLease} from '../../Core/Resources/remote-ram-lease.js';
import {managerPlacement} from '../../Core/Resources/manager-placement.js';
import {discover} from '../../Core/Resources/root-plan.js';
import {factionRows,suggestedWork,HACKING_FACTIONS,ADVICE_KEY} from '../../Core/Resources/faction-advice.js';
import {readState,writeState,resetEpoch,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
const PRIMARY='Manager/Faction/faction-advice.js',SUP='Core/Supervisor/supervisor.js';
const DEPS=[JOB,'Core/Resources/faction-advice.js','Core/Resources/module-placement.js'];
const norm=p=>String(p.filename).replace(/^\//,'');
const finite=n=>Number.isFinite(n)&&n>=0;
export function validAdviceSample(value,{pid,token,epoch,started,now}){
 const d=value?.input;
 return Boolean(value?.pid===pid&&value.token===token&&value.epoch===epoch&&Number.isFinite(value.at)&&value.at>=started&&value.at<=now&&now-value.at<=20000&&d&&Array.isArray(d.members)&&d.members.length<=100&&d.members.every(s=>typeof s==='string'&&s.length<=120)&&finite(d.level)&&finite(d.cash)&&typeof d.city==='string'&&d.city.length<=80&&d.servers&&typeof d.servers==='object'&&!Array.isArray(d.servers)&&Object.entries(d.servers).every(([h,s])=>HACKING_FACTIONS.some(([,name])=>name===h)&&s&&finite(s.requiredHackingSkill)&&typeof s.backdoorInstalled==='boolean'&&typeof s.hasAdminRights==='boolean')&&(d.hacknet===null||d.hacknet&&['level','ram','cores'].every(k=>finite(d.hacknet[k]))));
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const epoch=JSON.stringify(resetEpoch(ns)),started=Date.now(),token=ns.pid+'-'+started,file='/BAF/remote-advice-'+token+'.txt';
 const allowed=()=>{
  const p=readState(ns,'system-profile'),ps=ns.ps('home'),owners=ps.filter(x=>remoteBrokerPath(x.filename)),sup=ps.filter(x=>norm(x)===SUP);
  return p.status==='active'&&p.data?.enabled?.['faction-advice']===true&&JSON.stringify(resetEpoch(ns))===epoch&&owners.length===1&&owners[0].pid===ns.pid&&norm(owners[0])===BROKER&&owners[0].args?.length===1&&owners[0].args[0]==='--once'&&sup.length===1&&sup[0].args?.length===1&&sup[0].args[0]==='--managed'&&!ps.some(x=>norm(x)===PRIMARY||norm(x)==='startup.js'||/^(Booster\/|Tools\/)/.test(norm(x)))&&!maintenanceActive(ps)&&!fullSession(ns)&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
 };
 if(!allowed()||ns.fileExists(file,'home')||DEPS.some(p=>!ns.fileExists(p,'home')))return;
 const required=ns.getScriptRam(JOB,'home');if(!finite(required)||required===0)return;
 const clouds=new Set(ns.cloud.getServerNames());
 // Advice is opportunistic: no starter reclaim, Cloud reservation or eviction.
 const candidates=managerPlacement(discover(ns).filter(h=>h!=='home'&&!clouds.has(h)&&ns.hasRootAccess(h)&&!ns.ps(h).some(p=>remoteJobPath(p.filename))).map(host=>({host,rooted:true,cloud:false,max:ns.getServerMaxRam(host),used:ns.getServerUsedRam(host),reclaim:0})),required);
 for(const {host} of candidates){
  let child=0,args=null,leased=false,staged=false;
  const permitted=()=>allowed()&&holdsRemoteLease(ns,host,required,token)&&ns.serverExists(host)&&ns.hasRootAccess(host)&&!ns.cloud.getServerNames().includes(host);
  try{
   if(!allowed())return;
   if(ns.fileExists(file,host)||ns.ps(host).some(p=>remoteJobPath(p.filename)))continue;
   leased=await acquireRemoteLease(ns,host,required,token);if(!leased)continue;
   if(!permitted()||!await ns.scp(DEPS,host,'home'))continue;
   if(!permitted()||ns.ps(host).some(p=>remoteJobPath(p.filename))||ns.getScriptRam(JOB,host)!==required||ns.getServerMaxRam(host)-ns.getServerUsedRam(host)<required||ns.fileExists(file,host)||ns.fileExists(file,'home'))continue;
   args=[ns.pid,token,epoch];child=ns.exec(JOB,host,1,...args);if(!child)continue;staged=true;
   const end=Date.now()+20000;
   while(ns.ps(host).some(p=>p.pid===child)){if(!permitted()||Date.now()>=end)return;await ns.sleep(100);}
   if(!permitted()||!ns.fileExists(file,'home'))return;
   const value=JSON.parse(ns.read(file));
   if(!validAdviceSample(value,{pid:ns.pid,token,epoch,started,now:Date.now()}))return;
   const rows=factionRows(value.input),work=suggestedWork(rows);
   // Home is the only durable publisher. Suppress notices on fallback;
   // the primary handles the complete manual/automatic work guidance.
   if(permitted())await writeState(ns,ADVICE_KEY,{at:value.at,rows,work,placement:host});
   return;
  }finally{
   try{if(child){const rows=ns.ps(host).filter(p=>p.pid===child);if(rows.length===1&&norm(rows[0])===JOB&&rows[0].threads===1&&JSON.stringify(rows[0].args)===JSON.stringify(args))ns.kill(child);}
    if(staged&&!ns.ps(host).some(p=>p.pid===child)){ns.rm(file,'home');ns.rm(file,host);}
   }finally{if(leased)await releaseRemoteLease(ns,token);}
  }
 }
}
