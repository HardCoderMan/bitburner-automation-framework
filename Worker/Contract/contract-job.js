import {solve,SUPPORTED_TYPES} from '../../Manager/Contract/contract-solver.js';
const BROKER='Manager/Contract/contract-broker.js';
const path=p=>p.filename.replace(/^\//,'');
export function contractKey(host,name,type,data){return JSON.stringify([host,name,type,data],(_,v)=>typeof v==='bigint'?v.toString():v);}
export function ownerPresent(processes,pid){
 return processes.some(p=>p.pid===pid&&path(p)===BROKER&&p.args?.length===1&&p.args[0]==='--once')&&
 processes.some(p=>path(p)==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'))&&
 !processes.some(p=>path(p)==='Manager/Contract/contract-solver.js'||path(p)==='contract-solver.js'||path(p)==='startup.js'||/^(Booster\/|Tools\/(Updater|Rollback|Installer)\/)/.test(path(p))||(path(p)==='Core/Supervisor/system.js'&&['stop','restore','restart'].includes(p.args?.[0])));
}
export function validGrant(g,{token,pid,key,now}){return !!g&&g.token===token&&g.pid===pid&&g.key===key&&Number.isFinite(g.expires)&&g.expires>=now&&g.expires<=now+20000;}
export async function main(ns){
 const [mode,pid,token,raw]=ns.args;
 if(ns.getHostname()==='home'||ns.args.length!==4||!['--inspect','--submit'].includes(mode)||!Number.isSafeInteger(pid)||pid<=0||typeof token!=='string'||!/^[0-9]+-[0-9]+-[0-9]+$/.test(token)||!ownerPresent(ns.ps('home'),pid))return;
 const file='/BAF/contract-job-'+token+'.txt';
 let result={token,mode,status:'error'};
 try{
  const request=JSON.parse(raw),api=ns.codingcontract;
  const inspect=(host,name)=>{
   const type=api.getContractType(name,host),data=api.getData(name,host);
   return {host,name,type,data,key:contractKey(host,name,type,data),tries:api.getNumTriesRemaining(name,host)};
  };
  if(mode==='--inspect'){
   result.status='none';
   for(const [host,name] of request.items){
    if(!ownerPresent(ns.ps('home'),pid))return;
    try{const r=inspect(host,name);if(r.tries<=1||request.blocked.includes(r.key)||!SUPPORTED_TYPES.includes(r.type)||solve(r.type,r.data)===null)continue;
     result={token,mode,status:'ready',host,name,type:r.type,key:r.key};break;
    }catch{}
   }
  }else{
   const grant=JSON.parse(ns.read('/BAF/contract-grant-'+token+'.txt')||'null');
   if(!validGrant(grant,{token,pid,key:request.key,now:Date.now()}))return;
   const r=inspect(request.host,request.name);
   if(r.key!==request.key||r.tries<=1||!SUPPORTED_TYPES.includes(r.type))result.status='changed';
   else{const answer=solve(r.type,r.data);if(answer===null)result.status='unsupported';
    else if(ownerPresent(ns.ps('home'),pid)&&validGrant(grant,{token,pid,key:r.key,now:Date.now()})){
     const reward=api.attempt(answer,r.name,r.host);
     result={token,mode,status:reward?'solved':'failed',reward:reward?String(reward):'',key:r.key};
    }else result.status='cancelled';
   }
  }
 }catch(e){result.message=String(e);}
 if(!ownerPresent(ns.ps('home'),pid))return;
 await ns.write(file,JSON.stringify(result),'w');
 if(await ns.scp(file,'home',ns.getHostname()))ns.rm(file,ns.getHostname());
}
