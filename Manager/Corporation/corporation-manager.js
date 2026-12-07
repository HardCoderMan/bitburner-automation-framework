import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
export function officeCare(office,funds){return {tea:office.avgEnergy<95&&funds>1e9,party:office.avgMorale<95&&office.numEmployees>0&&funds>1e9+office.numEmployees*100000};}
// Use corporation funds only. Retain a conservative expense buffer and at least 80% of cash.
export function corporationBudget(c){return Number.isFinite(c.funds)&&Number.isFinite(c.expenses)?Math.max(0,Math.min(c.funds*.2,c.funds-Math.max(1e9,Math.max(0,c.expenses)*100))):0;}
export function jobPlan(n){if(!Number.isSafeInteger(n)||n<0)return null;const r=Math.floor(n*.2),b=Math.floor(n*.2),e=Math.floor(n*.3);return {'Operations':n-r-b-e,'Engineer':e,'Business':b,'Research & Development':r};}
export function manageGrowth(c,log){
 let budget=corporationBudget(c.getCorporation()),actions=0,officeExpanded=false;
 const buy=(cost,fn)=>{if(!Number.isFinite(cost)||cost<=0||cost>Math.min(budget,corporationBudget(c.getCorporation())))return false;const result=fn();if(result===false)return false;budget-=cost;actions++;return true;};
 const company=c.getCorporation();
 for(const name of company.divisions){const d=c.getDivision(name);for(const city of d.cities){const o=c.getOffice(name,city);
  if(o.numEmployees<o.size){for(let i=0;i<Math.min(3,o.size-o.numEmployees);i++){if(!c.hireEmployee(name,city,'Unassigned'))break;actions++;}}
  const updated=c.getOffice(name,city);const jobs=updated.employeeJobs;
  // Preserve existing player assignments; assign only when all employees are unassigned.
  if(updated.numEmployees>0&&jobs?.Unassigned===updated.numEmployees){for(const [job,count] of Object.entries(jobPlan(updated.numEmployees)))if(count>0&&c.setAutoJobAssignment(name,city,job,count)!==false)actions++;}
  if(!officeExpanded&&company.revenue>company.expenses&&updated.numEmployees===updated.size&&updated.size>0&&typeof c.getOfficeSizeUpgradeCost==='function'){officeExpanded=buy(c.getOfficeSizeUpgradeCost(name,city,3),()=>c.upgradeOfficeSize(name,city,3));}
  if(c.hasWarehouse(name,city)){
   const w=c.getWarehouse(name,city);if(w.size>0&&w.sizeUsed/w.size>.85)buy(c.getUpgradeWarehouseCost(name,city,1),()=>c.upgradeWarehouse(name,city,1));
   if(c.hasUnlock('Smart Supply'))c.setSmartSupply(name,city,true);
   // Existing produced materials/products only; no new industry, no exports or discontinuation.
   const industry=c.getIndustryData(d.type);
   for(const material of industry.producedMaterials??[])c.sellMaterial(name,city,material,'MAX','MP');
   for(const product of d.products??[]){const p=c.getProduct(name,city,product);if(p.developmentProgress>=100)c.sellProduct(name,city,product,'MAX','MP',false);}
  }
 }}
 if(company.revenue>company.expenses){const upgrade='Smart Factories';buy(c.getUpgradeLevelCost(upgrade),()=>c.levelUpgrade(upgrade));}
 log.info(`${actions} staffing/investment actions; existing production sales configured; no industry/product creation`);return actions;
}
export async function main(ns){
 const log=createLogger(ns,'CORPORATION',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--maintain','--manage'].includes(mode))return log.warn('Usage: baf corporation [--check|--maintain|--manage]');
 try{if(!advancedReady(ns,'corporation',log,mode!=='--check'))return;const c=ns.corporation;if(!c.hasCorporation())return log.warn('Corporation must be founded first');const company=c.getCorporation();log.info(`${company.name} · funds ${ns.format.number(company.funds)} · revenue ${ns.format.number(company.revenue)} · expenses ${ns.format.number(company.expenses)}`);
 let actions=0;for(const division of company.divisions)for(const city of c.getDivision(division).cities){const office=c.getOffice(division,city);log.info(`${division}/${city}: ${office.numEmployees}/${office.size} · energy ${office.avgEnergy} · morale ${office.avgMorale}`);if(mode==='--check')continue;const plan=officeCare(office,c.getCorporation().funds);if(plan.tea&&corporationBudget(c.getCorporation())>=office.numEmployees*500000){c.buyTea(division,city);actions++;}if(officeCare(office,c.getCorporation().funds).party&&corporationBudget(c.getCorporation())>=office.numEmployees*100000){c.throwParty(division,city,100000);actions++;}}
 if(mode==='--manage')manageGrowth(c,log);
 log.success(mode==='--check'?'Read-only check complete':`${actions} office care actions`);
 }catch(e){log.warn(String(e));}
}
