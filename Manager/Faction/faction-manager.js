import {createLogger} from '../../Core/Logger/logger.js';
import {singularityAccess} from '../../Core/Capabilities/access.js';
export async function main(ns){
 const log=createLogger(ns,'FACTION',{output:'terminal'}), [mode='--check',target,amount]=ns.args;
 if(singularityAccess(ns)!==true)return log.warn('Singularity LOCKED or unknown');
 if(!['--check','--join','--work','--donate'].includes(mode)||ns.args.length>(mode==='--donate'?3:mode==='--check'?1:2))return log.warn('Usage: --check | --join FACTION | --work FACTION | --donate FACTION AMOUNT');
 try{const s=ns.singularity, invites=s.checkFactionInvitations(), factions=ns.getPlayer().factions;
 if(mode==='--check'){log.info(`Invitations: ${invites.join(', ')||'none'}`);for(const f of factions)log.info(`${f}: rep ${s.getFactionRep(f).toFixed(2)}, favor ${s.getFactionFavor(f).toFixed(2)}`);return;}
 if(mode==='--join'){if(!invites.includes(target))return log.warn('No matching invitation');return log.info(s.joinFaction(target)?`Joined ${target}`:'Join rejected');}
 if(!factions.includes(target))return log.warn('Faction membership required');
 if(mode==='--work'){if(s.getCurrentWork())return log.warn('Existing player work preserved; stop it manually first');return log.info(s.workForFaction(target,'hacking',false)?`Working for ${target}`:'Hacking work rejected');}
 const n=Number(amount);if(!Number.isFinite(n)||n<=0||n>ns.getServerMoneyAvailable('home')*.05)return log.warn('Donation must be positive and at most 5% of current cash');if(s.getFactionFavor(target)<ns.getFavorToDonate())return log.warn('Insufficient favor');log.info(s.donateToFaction(target,n)?'Donation completed':'Donation rejected');
 }catch(e){log.warn(String(e));}
}
