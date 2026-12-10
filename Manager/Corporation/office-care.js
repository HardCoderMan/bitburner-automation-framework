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

export function maintainOffices(c,company,log,budget,permitted,formatOffice){
 let actions=0;
 for(const division of company.divisions)for(const city of c.getDivision(division).cities){
  const office=c.getOffice(division,city);log.info(formatOffice(division,city,office));if(!budget)continue;
  const plan=officeCare(office,c.getCorporation().funds);
  if(plan.tea&&budget.spend(office.numEmployees*500000,()=>c.buyTea(division,city)))actions++;
  const fresh=c.getOffice(division,city);
  if(officeCare(fresh,c.getCorporation().funds).party&&budget.spend(fresh.numEmployees*100000,()=>c.throwParty(division,city,100000)))actions++;
 }
 return actions;
}
export const officeLine=(division,city,office)=>division+'/'+city+': '+office.numEmployees+'/'+office.size+' · energy '+office.avgEnergy+' · morale '+office.avgMorale;
