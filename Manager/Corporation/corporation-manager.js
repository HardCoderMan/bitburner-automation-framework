import {loadConfig} from '../../Core/Config/config.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {advancedReady} from '../../Core/Resources/advanced-guard.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
export function officeCare(office,funds){
 const valid=Number.isFinite(funds)&&Number.isSafeInteger(office?.numEmployees)&&office.numEmployees>0;
 return {tea:valid&&Number.isFinite(office.avgEnergy)&&office.avgEnergy<Math.min(95,Number.isFinite(office.maxEnergy)?office.maxEnergy:95)&&funds>1e9,party:valid&&Number.isFinite(office.avgMorale)&&office.avgMorale<Math.min(95,Number.isFinite(office.maxMorale)?office.maxMorale:95)&&funds>1e9+office.numEmployees*100000};
}
// Use corporation funds only. Retain a conservative expense buffer and at least 80% of cash.
export function corporationBudget(c){return Number.isFinite(c?.funds)&&c.funds>=0&&Number.isFinite(c.expenses)&&c.expenses>=0?Math.max(0,Math.min(c.funds*.2,c.funds-Math.max(1e9,Math.max(0,c.expenses)*100))):0;}
export function profitableCorporation(c){return !!c&&[c.revenue,c.expenses,c.funds].every(Number.isFinite)&&c.funds>=0&&c.expenses>=0&&c.revenue>c.expenses;}
// One shared discretionary spending ceiling for an entire management pass.
export function requireCorporationAdmission(permitted){if(!permitted())throw Error('Corporation mutation safety gate closed');}
export function corporationPassBudget(c,permitted=()=>true){
 let remaining=corporationBudget(c.getCorporation());
 return {available:()=>Math.max(0,Math.min(remaining,corporationBudget(c.getCorporation()))),
  spend(cost,fn){
   requireCorporationAdmission(permitted);
   if(!Number.isFinite(cost)||cost<=0||cost>Math.min(remaining,corporationBudget(c.getCorporation())))return false;
   // Reserve the quoted amount even on rejection or exception.
   remaining-=cost;const result=fn();return result!==false&&(typeof result!=='number'||Number.isFinite(result)&&result>0);
  }};
}
export function jobPlan(n){if(!Number.isSafeInteger(n)||n<0)return null;const r=Math.floor(n*.2),b=Math.floor(n*.2),e=Math.floor(n*.3);return {'Operations':n-r-b-e,'Engineer':e,'Business':b,'Research & Development':r};}
// Assign only unassigned staff, never reduce a filled job. This also
// handles newly hired employees after an office size upgrade.
export function staffingPlan(office){
 const n=office?.numEmployees,jobs=office?.employeeJobs,desired=jobPlan(n);
 if(!desired||!jobs||typeof jobs!=='object'||Array.isArray(jobs)||!Number.isSafeInteger(jobs.Unassigned)||jobs.Unassigned<0||!Object.keys(desired).every(k=>Number.isSafeInteger(jobs[k])&&jobs[k]>=0)||!Object.values(jobs).every(v=>Number.isSafeInteger(v)&&v>=0)||Object.values(jobs).reduce((a,b)=>a+b,0)!==n)return null;
 let remaining=jobs.Unassigned;const result=[];
 const deficits=Object.keys(desired).map(job=>({job,deficit:Math.max(0,desired[job]-jobs[job])})).sort((a,b)=>b.deficit-a.deficit||a.job.localeCompare(b.job));
 for(const {job,deficit} of deficits){const add=Math.min(remaining,deficit);if(add>0){result.push({job,count:jobs[job]+add});remaining-=add;}}
 return result;
}
export function assignUnassigned(c,name,city,permitted=()=>true){
 const plan=staffingPlan(c.getOffice(name,city));if(!plan)return 0;let actions=0;
 for(const {job,count} of plan){
  const current=c.getOffice(name,city),fresh=staffingPlan(current);
  if(!fresh||!fresh.some(x=>x.job===job&&x.count===count)||current.employeeJobs[job]>=count||count-current.employeeJobs[job]>current.employeeJobs.Unassigned)break;
  requireCorporationAdmission(permitted);
  if(c.setJobAssignment(name,city,job,count)!==true)break;
  const after=c.getOffice(name,city);
  if(after.employeeJobs?.[job]!==count||after.numEmployees!==current.numEmployees||after.employeeJobs?.Unassigned!==current.employeeJobs.Unassigned-(count-current.employeeJobs[job])||Object.keys(current.employeeJobs).some(k=>k!==job&&k!=='Unassigned'&&after.employeeJobs?.[k]!==current.employeeJobs[k]))throw Error('Corporation job assignment unverified; stop pass');
  actions++;
 }
 return actions;
}
export function hireVerified(c,name,city,permitted=()=>true){
 const before=c.getOffice(name,city);
 if(!Number.isSafeInteger(before?.numEmployees)||!Number.isSafeInteger(before?.size)||before.numEmployees<0||before.numEmployees>=before.size)return false;
 requireCorporationAdmission(permitted);
 const accepted=c.hireEmployee(name,city,'Unassigned'),after=c.getOffice(name,city);
 if(accepted===false&&after.numEmployees===before.numEmployees&&after.size===before.size)return false;
 if(accepted!==true||after.size!==before.size||after.numEmployees!==before.numEmployees+1)throw Error('Corporation hire result unverified; stop pass');
 return true;
}
export function manageGrowth(c,log,budget=corporationPassBudget(c),permitted=()=>true){
 let actions=0,officeExpanded=false;
 const buy=(cost,fn)=>{requireCorporationAdmission(permitted);if(!budget.spend(cost,fn))return false;actions++;return true;};
 const company=c.getCorporation();
 for(const name of company.divisions){const d=c.getDivision(name);for(const city of d.cities){const o=c.getOffice(name,city);
  if(o.numEmployees<o.size){for(let i=0;i<Math.min(3,o.size-o.numEmployees);i++){if(!hireVerified(c,name,city,permitted))break;actions++;}}
  actions+=assignUnassigned(c,name,city,permitted);
  const updated=c.getOffice(name,city);
  if(!officeExpanded&&profitableCorporation(c.getCorporation())&&updated.numEmployees===updated.size&&updated.size>0&&staffingPlan(updated)!==null&&updated.employeeJobs.Unassigned===0&&typeof c.getOfficeSizeUpgradeCost==='function'){officeExpanded=buy(c.getOfficeSizeUpgradeCost(name,city,3),()=>{c.upgradeOfficeSize(name,city,3);return c.getOffice(name,city).size===updated.size+3;});}
  if(c.hasWarehouse(name,city)){
   const w=c.getWarehouse(name,city);if(Number.isFinite(w.size)&&w.size>0&&Number.isFinite(w.sizeUsed)&&w.sizeUsed/w.size>.85)buy(c.getUpgradeWarehouseCost(name,city,1),()=>{c.upgradeWarehouse(name,city,1);return c.getWarehouse(name,city).size>w.size;});
   if(c.hasUnlock('Smart Supply')){requireCorporationAdmission(permitted);c.setSmartSupply(name,city,true);}
   // Existing produced materials/products only; no new industry, no exports or discontinuation.
   const industry=c.getIndustryData(d.industry??d.type);
   for(const material of industry.producedMaterials??[]){requireCorporationAdmission(permitted);c.sellMaterial(name,city,material,'MAX','MP');}
   for(const product of d.products??[]){const p=c.getProduct(name,city,product);if(p.developmentProgress>=100){requireCorporationAdmission(permitted);c.sellProduct(name,city,product,'MAX','MP',false);}}
  }
 }}
 if(profitableCorporation(c.getCorporation())){const upgrade='Smart Factories';buy(c.getUpgradeLevelCost(upgrade),()=>{const old=c.getUpgradeLevel(upgrade);c.levelUpgrade(upgrade);return c.getUpgradeLevel(upgrade)>old;});}
 log.info(`${actions} staffing/investment actions; existing production sales configured; no industry/product creation`);return actions;
}
/** Create at most one product in an existing profitable division; never discontinue products. */
export function developProduct(c,log,budget=corporationPassBudget(c),permitted=()=>true){
 const company=c.getCorporation();if(!profitableCorporation(company))return false;
 for(const name of company.divisions){const d=c.getDivision(name);
  if(!Number.isSafeInteger(d.maxProducts)||d.maxProducts<=0||!Array.isArray(d.products)||d.products.length>=d.maxProducts)continue;
  const city=d.cities.filter(x=>c.hasWarehouse(name,x)).map(x=>({x,staff:c.getOffice(name,x).numEmployees})).filter(x=>x.staff>0).sort((a,b)=>b.staff-a.staff)[0]?.x;
  if(!city||d.products.some(p=>!(c.getProduct(name,city,p).developmentProgress>=100)))continue;
  const current=c.getCorporation();if(!profitableCorporation(current))return false;
  const investment=Math.floor(Math.min(budget.available(),current.funds*.02)/2);
  if(!Number.isFinite(investment)||investment<1e9)continue;
  let i=1;while(d.products.includes(`BAF-Product-${i}`))i++;
  const product=`BAF-Product-${i}`;const fresh=c.getDivision(name);
  if(!Array.isArray(fresh.products)||fresh.products.length!==d.products.length||fresh.products.some((p,j)=>p!==d.products[j])||!Number.isSafeInteger(fresh.maxProducts)||fresh.products.length>=fresh.maxProducts||!profitableCorporation(c.getCorporation()))return false;
  if(!fresh.cities.includes(city)||!c.hasWarehouse(name,city)||!(c.getOffice(name,city).numEmployees>0)||fresh.products.some(p=>!(c.getProduct(name,city,p).developmentProgress>=100)))return false;
  requireCorporationAdmission(permitted);
  if(!budget.spend(investment*2,()=>c.makeProduct(name,city,product,investment,investment)))return false;
  const created=c.getDivision(name).products.includes(product);if(created)log.info(`Product development started: ${name}/${product}`);return created;
 }return false;
}
/** Enable automatic market pricing only on existing completed products/materials with researched Market-TA.II. */
export function applyMarketPricing(c,log,permitted=()=>true){let n=0;for(const name of c.getCorporation().divisions){if(!c.hasResearched(name,'Market-TA.II'))continue;const d=c.getDivision(name),industry=c.getIndustryData(d.industry??d.type);for(const city of d.cities){if(!c.hasWarehouse(name,city))continue;for(const material of industry.producedMaterials??[]){requireCorporationAdmission(permitted);try{if(c.setMaterialMarketTA2(name,city,material,true)!==false)n++;}catch{}}}for(const product of d.products??[]){const city=d.cities.find(x=>c.hasWarehouse(name,x));if(!city)continue;requireCorporationAdmission(permitted);try{if(c.getProduct(name,city,product).developmentProgress>=100&&c.setProductMarketTA2(name,product,true)!==false)n++;}catch{}}}log.info(`${n} Market-TA.II pricing settings applied`);return n;}
/** One conservative research purchase per explicit invocation; no product deletion. */
export function researchDivision(c,log,permitted=()=>true){
 for(const name of c.getCorporation().divisions){const d=c.getDivision(name),research=['Hi-Tech R&D Laboratory','Market-TA.I','Market-TA.II'].find(r=>!c.hasResearched(name,r));
  if(!research)continue;
  const cost=c.getResearchCost(name,research);if(!Number.isFinite(cost)||cost<=0||!Number.isFinite(d.researchPoints)||d.researchPoints<cost*1.25)continue;
  requireCorporationAdmission(permitted);
  if(c.research(name,research)===false)return false;
  const ok=c.hasResearched(name,research);if(ok)log.info(`Research acquired: ${name}/${research}`);return ok;
 }return false;
}
export async function main(ns){
 const log=createLogger(ns,'CORPORATION',{output:'terminal'}),mode=ns.args[0]??'--check';
 if(ns.args.length>1||!['--check','--maintain','--manage','--product','--research'].includes(mode))return log.warn('Usage: baf corporation [--check|--maintain|--manage|--product|--research]');
 try{if(!advancedReady(ns,'corporation',log,mode!=='--check'))return;const c=ns.corporation;const permitted=()=>advancedReady(ns,'corporation',log,true)&&!maintenanceActive(ns.ps('home'));if(!c.hasCorporation())return log.warn('Corporation must be founded first');const company=c.getCorporation();log.info(`${company.name} · funds ${ns.format.number(company.funds)} · revenue ${ns.format.number(company.revenue)} · expenses ${ns.format.number(company.expenses)}`);
 if(mode==='--research'){if(!researchDivision(c,log,permitted))log.info('No eligible research or reserve');return;}
 if(mode==='--product'){if(!developProduct(c,log,corporationPassBudget(c,permitted),permitted))log.info('No eligible product slot or budget');return;}
 const budget=mode==='--check'?null:corporationPassBudget(c,permitted);let actions=0;for(const division of company.divisions)for(const city of c.getDivision(division).cities){const office=c.getOffice(division,city);log.info(`${division}/${city}: ${office.numEmployees}/${office.size} · energy ${office.avgEnergy} · morale ${office.avgMorale}`);if(mode==='--check')continue;const plan=officeCare(office,c.getCorporation().funds);if(plan.tea&&budget.spend(office.numEmployees*500000,()=>c.buyTea(division,city)))actions++;if(officeCare(office,c.getCorporation().funds).party&&budget.spend(office.numEmployees*100000,()=>c.throwParty(division,city,100000)))actions++;}
 if(mode==='--manage'){manageGrowth(c,log,budget,permitted);if(loadConfig(ns).automation.advancedStrategy){researchDivision(c,log,permitted);developProduct(c,log,budget,permitted);applyMarketPricing(c,log,permitted);}}
 log.success(mode==='--check'?'Read-only check complete':`${actions} office care actions`);
 }catch(e){log.warn(String(e));}
}
