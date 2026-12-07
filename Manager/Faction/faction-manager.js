import {createLogger} from '../../Core/Logger/logger.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
export const CITY_FACTIONS = new Set(['Sector-12','Aevum','Volhaven','Chongqing','New Tokyo','Ishima']);
export function selectFaction(rows){return rows.filter(r=>Number.isFinite(r.deficit)&&r.deficit>0).sort((a,b)=>a.deficit-b.deficit||a.faction.localeCompare(b.faction))[0]??null;}
export async function main(ns){

 const log=createLogger(ns,'FACTION',{output:'terminal'}), [mode='--check',target,amount]=ns.args;
 if(singularityAccess(ns)!==true)return log.warn('Singularity LOCKED or unknown');
 if(ns.ps(ns.getHostname()).some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return;
 if(!['--check','--join','--work','--donate','--auto'].includes(mode)||ns.args.length>(mode==='--donate'?3:['--check','--auto'].includes(mode)?1:2))return log.warn('Usage: --check | --join FACTION | --work FACTION | --donate FACTION AMOUNT | --auto');
 try{const s=ns.singularity, invites=s.checkFactionInvitations(), factions=ns.getPlayer().factions;
 if(mode==='--check'){log.info(`Invitations: ${invites.join(', ')||'none'}`);for(const f of factions)log.info(`${f}: rep ${s.getFactionRep(f).toFixed(2)}, favor ${s.getFactionFavor(f).toFixed(2)}`);return;}
 if(mode==='--auto'){
   for(const f of invites.filter(f=>!CITY_FACTIONS.has(f)))if(s.joinFaction(f))log.success(`Joined ${f}`);
   if(s.getCurrentWork())return log.info('Existing work preserved');
   const owned=new Set(s.getOwnedAugmentations(true)),rows=[];
   for(const faction of ns.getPlayer().factions){const rep=s.getFactionRep(faction);for(const name of s.getAugmentationsFromFaction(faction)){if(name==='NeuroFlux Governor'||owned.has(name))continue;rows.push({faction,deficit:s.getAugmentationRepReq(name)-rep});}}
   const best=selectFaction(rows);if(!best)return log.info('No unmet faction reputation target');
   for(const kind of ['hacking','field','security']){try{if(s.workForFaction(best.faction,kind,false))return log.success(`Working for ${best.faction}: ${kind}`);}catch{}}return log.warn('No supported work type accepted');
 }
 if(mode==='--join'){if(!invites.includes(target))return log.warn('No matching invitation');return log.info(s.joinFaction(target)?`Joined ${target}`:'Join rejected');}
 if(!factions.includes(target))return log.warn('Faction membership required');
 if(mode==='--work'){if(s.getCurrentWork())return log.warn('Existing player work preserved; stop it manually first');return log.info(s.workForFaction(target,'hacking',false)?`Working for ${target}`:'Hacking work rejected');}
 const n=Number(amount);if(!Number.isFinite(n)||n<=0||n>ns.getServerMoneyAvailable('home')*.05)return log.warn('Donation must be positive and at most 5% of current cash');if(s.getFactionFavor(target)<ns.getFavorToDonate())return log.warn('Insufficient favor');log.info(s.donateToFaction(target,n)?'Donation completed':'Donation rejected');
 }catch(e){log.warn(String(e));}
}
