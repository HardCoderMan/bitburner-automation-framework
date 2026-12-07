import {createLogger} from '../../Core/Logger/logger.js';
import {advancedAccess} from '../../Core/Capabilities/advanced-access.js';
export function officeCare(office,funds){return {tea:office.avgEnergy<95&&funds>1e9,party:office.avgMorale<95&&office.numEmployees>0&&funds>1e9+office.numEmployees*100000};}
export async function main(ns){
 const log=createLogger(ns,'CORPORATION',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--maintain'].includes(mode))return log.warn('Usage: baf corporation [--check|--maintain]');
 if(advancedAccess(ns,'corporation')!==true)return log.warn('Corporation LOCKED or unknown');
 if(ns.getHostname()!=='home'||ns.ps('home').some(p=>p.pid!==ns.pid&&p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,'')))return;
 try{const c=ns.corporation;if(!c.hasCorporation())return log.warn('Corporation must be founded first');const company=c.getCorporation();log.info(`${company.name} · funds ${ns.format.number(company.funds)} · revenue ${ns.format.number(company.revenue)} · expenses ${ns.format.number(company.expenses)}`);
 let actions=0;for(const division of company.divisions)for(const city of c.getDivision(division).cities){const office=c.getOffice(division,city);log.info(`${division}/${city}: ${office.numEmployees}/${office.size} · energy ${office.avgEnergy} · morale ${office.avgMorale}`);if(mode!=='--maintain')continue;const plan=officeCare(office,c.getCorporation().funds);if(plan.tea&&c.buyTea(division,city))actions++;if(officeCare(office,c.getCorporation().funds).party){c.throwParty(division,city,100000);actions++;}}
 log.success(mode==='--check'?'Read-only check complete':`${actions} office care actions; no expansion or product changes`);
 }catch(e){log.error(String(e));}
}
