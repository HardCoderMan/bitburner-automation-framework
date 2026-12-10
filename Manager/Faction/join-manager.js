import {joinCandidates,factionJoinOutcome} from '../../Core/Resources/faction-join.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
import {loadConfig} from '../../Core/Config/config.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once'||singularityAccess(ns)!==true)return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.faction!==true||p.data?.enabled?.['faction-join']!==true)return;
 if(fullSession(ns)||maintenanceActive(ns.ps('home'))||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return;
 if(ns.ps('home').some(x=>x.pid!==ns.pid&&['Manager/Faction/join-manager.js','Manager/Faction/faction-manager.js'].includes(x.filename.replace(/^\//,''))))return;
 try{const s=ns.singularity,cfg=loadConfig(ns);
  const candidates=joinCandidates(s.checkFactionInvitations(),ns.getPlayer().factions,cfg.automation.cityFactionGroup);
  for(const f of candidates){
   const latest=readState(ns,'system-profile');if(latest.status!=='active'||latest.data?.enabled?.faction!==true||latest.data?.enabled?.['faction-join']!==true||fullSession(ns)||maintenanceActive(ns.ps('home'))||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k)))return;
   if(ns.ps('home').some(x=>x.pid!==ns.pid&&['Manager/Faction/join-manager.js','Manager/Faction/faction-manager.js'].includes(x.filename.replace(/^\//,''))))return;
   const fresh=loadConfig(ns);if(!joinCandidates(s.checkFactionInvitations(),ns.getPlayer().factions,fresh.automation.cityFactionGroup).includes(f))continue;
   const outcome=factionJoinOutcome(s.joinFaction(f),ns.getPlayer().factions,f);
   if(outcome==='unknown')return ns.tprint('BAF FACTION | Join result unverified: '+f);
   if(outcome==='confirmed')ns.tprint('BAF FACTION | Joined '+f);
  }
 }catch(e){ns.tprint('BAF FACTION | Join deferred: '+String(e));}
}
