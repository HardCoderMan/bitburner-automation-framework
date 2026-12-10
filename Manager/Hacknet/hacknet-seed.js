import {persistInvestments,hacknetObservation,hacknetEvent,recordGrowthAttempt} from '../../Core/Logger/investments.js';
import {loadConfig} from '../../Core/Config/config.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {readState,isLocked} from '../../Core/State/state.js';
import {fullSession} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {managedProgramReserve,managedGrowthCash} from '../../Core/Resources/program-savings.js';
import {growthFraction,discreteGrowthBudget} from '../../Core/Resources/growth-policy.js';
const PATH='Manager/Hacknet/hacknet-seed.js',FULL='Manager/Hacknet/hacknet-manager.js';
const shape=(l,r,c)=>l*1.035**(r-1)*(c+5)/6;
export function ordinaryOptions(h,budget,horizonSeconds=86400){
 if(!Number.isFinite(horizonSeconds)||horizonSeconds<=0)return [];
 const count=h.numNodes(),out=[],stats=Array.from({length:count},(_,i)=>h.getNodeStats(i));
 if(stats.some(s=>'cache' in s))return [];
 const sample=stats.find(s=>Number.isFinite(s.production)&&s.production>0);
 const base=sample?sample.production/shape(sample.level,sample.ram,sample.cores):0;
 const add=(kind,i,cost,gain)=>{if(Number.isFinite(cost)&&cost>0&&cost<=budget&&gain>0&&cost/gain<=horizonSeconds)out.push({kind,i,cost,gain});};
 for(let i=0;i<count;i++){const s=stats[i],rate=shape(s.level,s.ram,s.cores);
  add('level',i,h.getLevelUpgradeCost(i,1),base*(shape(s.level+1,s.ram,s.cores)-rate));
  add('ram',i,h.getRamUpgradeCost(i,1),base*(shape(s.level,s.ram*2,s.cores)-rate));
  add('core',i,h.getCoreUpgradeCost(i,1),base*(shape(s.level,s.ram,s.cores+1)-rate));
 }
 if(count<h.maxNumNodes())add('buy',-1,h.getPurchaseNodeCost(),base);
 return out.sort((a,b)=>a.cost/a.gain-b.cost/b.gain);
}
export async function main(ns){
 if(ns.getHostname()!=='home'||ns.args.length!==1||ns.args[0]!=='--once')return;
 const p=readState(ns,'system-profile');
 if(p.status!=='active'||p.data?.enabled?.hacknet!==true||p.data?.enabled?.['hacknet-seed']!==true)return;
 const allowed=()=>!fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))&&!ns.ps('home').some(x=>x.pid!==ns.pid&&[PATH,FULL].includes(x.filename.replace(/^\//,'')));
 if(!allowed())return;
 const cfg=loadConfig(ns),h=ns.hacknet,{available,reserve}=cashCapacity(ns.getServerMoneyAvailable('home'),cfg),earmark=managedProgramReserve(ns,available);
 let budget=Math.max(0,available-earmark)*growthFraction(ns.getServerMaxRam('home'),'hacknet'),spent=0,actions=0;const events=[];
 if(h.numNodes()===0){const cost=h.getPurchaseNodeCost();if(Number.isFinite(cost)&&cost>0&&cost<=available-earmark&&allowed()){const r=purchaseWithinPolicy(ns,cfg,cost,()=>h.purchaseNode()>=0,{remaining:available-earmark,extraReserve:Math.max(reserve+earmark,managedGrowthCash(ns,cfg).protectedCash)});if(r.ok&&r.result){await persistInvestments(ns,'investment-hacknet-seed',[hacknetEvent(h,{type:'buy',cost},0,null)]);ns.tprint('BAF HACKNET | First node purchased: $'+cost);}}return;}
 if(cfg.resources.coordinatedRoi||'cache' in h.getNodeStats(0))return;
 const horizon=cfg.resources.hacknetRoiHours*3600;
 const pacing=discreteGrowthBudget(budget,Math.max(0,available-earmark),ordinaryOptions(h,Infinity,horizon).map(o=>o.cost));
 if(pacing.extended)budget=pacing.budget;
 const initialBudget=budget;
 for(let i=0;i<(pacing.extended?1:48)&&allowed();i++){
  const a=ordinaryOptions(h,budget,horizon)[0];if(!a)break;
  const quote=a.kind==='buy'?h.getPurchaseNodeCost():a.kind==='level'?h.getLevelUpgradeCost(a.i,1):a.kind==='ram'?h.getRamUpgradeCost(a.i,1):h.getCoreUpgradeCost(a.i,1);
  if(quote!==a.cost)break;
  const offer={type:a.kind,cost:quote},index=a.kind==='buy'?h.numNodes():a.i,before=hacknetObservation(h,offer,index);
  const r=purchaseWithinPolicy(ns,cfg,quote,()=>a.kind==='buy'?h.purchaseNode()>=0:a.kind==='level'?h.upgradeLevel(a.i,1):a.kind==='ram'?h.upgradeRam(a.i,1):h.upgradeCore(a.i,1),{remaining:budget,extraReserve:Math.max(reserve+earmark,managedGrowthCash(ns,cfg).protectedCash)});
  if(!r.ok||!r.result){ns.print('HACKNET | Deferred: '+(r.reason??'API rejected'));break;}
  spent+=quote;budget-=quote;actions++;events.push(hacknetEvent(h,offer,index,before));
 }
 await persistInvestments(ns,'investment-hacknet-seed',events);
 await recordGrowthAttempt(ns,'hacknet-seed',{budget:initialBudget,quote:pacing.quote,actions,spent,reason:actions?'Starter investment completed':pacing.quote===null?'No option passes '+cfg.resources.hacknetRoiHours+'h ROI':'Cheapest ROI-qualified quote exceeds budget or purchase deferred'});
 if(actions)ns.tprint('BAF HACKNET | Starter growth: '+actions+' actions; spent $'+spent+'; nodes '+h.numNodes());
 else ns.print('HACKNET | No eligible affordable '+cfg.resources.hacknetRoiHours+'h ROI upgrade');
}
