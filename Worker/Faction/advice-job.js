import {collectFactionBasics,hacknetTotals,HACKING_FACTIONS} from '../../Core/Resources/faction-advice.js';
import {REMOTE_ADVICE_BROKER,remoteBrokerPath} from '../../Core/Resources/module-placement.js';
const norm=p=>String(p.filename).replace(/^\//,'');
export function adviceOwner(processes,pid){
 const owners=processes.filter(p=>remoteBrokerPath(p.filename)),sup=processes.filter(p=>norm(p)==='Core/Supervisor/supervisor.js');
 return owners.length===1&&owners[0].pid===pid&&norm(owners[0])===REMOTE_ADVICE_BROKER&&owners[0].args?.length===1&&owners[0].args[0]==='--once'&&sup.length===1&&sup[0].args?.length===1&&sup[0].args[0]==='--managed'&&!processes.some(p=>norm(p)==='Manager/Faction/faction-advice.js'||norm(p)==='startup.js'||/^(Booster\/|Tools\/)/.test(norm(p)));
}
const epoch=ns=>{const {currentNode,lastNodeReset,lastAugReset}=ns.getResetInfo();return JSON.stringify({currentNode,lastNodeReset,lastAugReset});};
export async function main(ns){
 const [pid,token,expected]=ns.args,host=ns.getHostname();
 if(host==='home'||ns.args.length!==3||!Number.isSafeInteger(pid)||pid<=0||typeof token!=='string'||!/^\d+-\d+$/.test(token)||typeof expected!=='string'||epoch(ns)!==expected||!adviceOwner(ns.ps('home'),pid))return;
 const sample=collectFactionBasics(ns,hacknetTotals(ns)),servers={};
 for(const [,h] of HACKING_FACTIONS){const s=sample.servers[h];if(s)servers[h]={requiredHackingSkill:s.requiredHackingSkill,backdoorInstalled:s.backdoorInstalled,hasAdminRights:s.hasAdminRights};}
 const input={...sample,servers},file='/BAF/remote-advice-'+token+'.txt';
 if(!adviceOwner(ns.ps('home'),pid)||epoch(ns)!==expected||ns.fileExists(file,host)||ns.fileExists(file,'home'))return;
 await ns.write(file,JSON.stringify({token,pid,epoch:expected,at:Date.now(),input}),'w');
 if(adviceOwner(ns.ps('home'),pid)&&epoch(ns)===expected&&!ns.fileExists(file,'home')&&await ns.scp(file,'home',host))ns.rm(file,host);
}
