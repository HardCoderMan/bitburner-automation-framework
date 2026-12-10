import {persistInvestments,hacknetObservation,hacknetEvent,recordGrowthAttempt} from '../../Core/Logger/investments.js';
import {managedProgramReserve,managedGrowthCash} from '../../Core/Resources/program-savings.js';
import {growthFraction,discreteGrowthBudget} from '../../Core/Resources/growth-policy.js';
import {planSpending,publishOffer,competingOffer} from '../../Core/Resources/spending-roi.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {hashMode,hashCycle,hashOptions,hashRoiOptions,sellHashes,applyHashUpgrade,freshHacknetQuote} from './hash-engine.js';
import {fullSession,availableBudget} from '../../Core/Resources/engine.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {loadConfig} from '../../Core/Config/config.js';
// Report the best rejected marginal opportunity without treating a model as income.
export function bestHacknetPayback(options){
 return options.filter(o=>Number.isFinite(o?.cost)&&o.cost>0&&Number.isFinite(o?.payback)&&o.payback>0).reduce((best,o)=>!best||o.payback<best.payback?o:best,null);
}
// Round the positive excess upward so a rejected quote never appears
// equal to the cutoff. Keep modeled gain distinct from measured production.
export function hacknetRoiRejection(offer,limit){
 const excess=Math.max(0,offer.payback-limit);
 return 'No option passes ROI | best '+(offer.payback/3600).toFixed(4)+'h / limit '+(limit/3600).toFixed(4)+'h | over '+Math.ceil(excess)+'s | '+offer.type+' node '+offer.index+' | modeled gain $'+offer.gain.toPrecision(4)+'/s';
}
/** Bitburner Hacknet Manager v2.1 - money nodes, ROI + adaptive full upgrade. @param {NS} ns */
export async function main(ns) {
    const config = loadConfig(ns);
    const f = ns.flags([["check", false],["once", false],["roi-hours", config.resources.hacknetRoiHours], ["full-at", 1e12], ["budget-fraction", 0.001], ["max-nodes", 0]]);
    const reserveCap = config.resources.cashReserveCap;
    const reserveFraction = config.resources.cashReserveFraction;
    const roi = Math.max(0, Number(f["roi-hours"])) * 3600;
    const fullAt = Math.max(0, Number(f["full-at"]));
    const fraction = Math.min(1, Math.max(0, (f.once?growthFraction(ns.getServerMaxRam("home"),"hacknet"):Number(f["budget-fraction"]))));
    const userMax = Math.max(0, Math.floor(Number(f["max-nodes"])));
    if (![reserveCap, reserveFraction, roi, fullAt, fraction, userMax].every(Number.isFinite)) return;
    ns.disableLog("ALL");
    const h = ns.hacknet;
    const money = () => ns.getServerMoneyAvailable("home");
    const fmt = n => ns.format.number(n);
    let nextHashInvestment=0, hashConversion=null;
    while (true) {
        if(f.check){moduleOutput(ns,'HACKNET')(`BAF HACKNET CHECK: ${h.numNodes()} nodes; cash $${fmt(money())}; no purchases`);return;}
        if(!pilotAllowed(ns,["hacknet-manager.js"])) {moduleOutput(ns,'HACKNET')("BAF HACKNET: legacy or duplicate process active");return;} 
        if(f.once&&ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='Manager/Hacknet/hacknet-seed.js'))return;
        const count = h.numNodes(),events=[];
        if(fullSession(ns)){if(f.once)return;await ns.sleep(10000);continue;}
        if (hashMode(ns)) {
            const cash=money(), reserve=cashCapacity(cash,config).reserve;
            const protectedCash=f.once?managedGrowthCash(ns,config).protectedCash:reserve;
            let budget=availableBudget(cash,protectedCash,fraction);
            if(count===0&&fraction>0&&h.getPurchaseNodeCost()<=cash-protectedCash)budget=Math.max(budget,h.getPurchaseNodeCost());
            const initialBudget=budget;
            const now=Date.now();
            const authorize=(cost,action,roiOffer=null)=>{const r=purchaseWithinPolicy(ns,config,cost,action,{remaining:budget,extraReserve:f.once?Math.max(protectedCash,managedGrowthCash(ns,config).protectedCash):0,roiOffer});return r.ok&&r.result;};
            let result;
            const track=(a,action,offer=null)=>{const index=a.type==='buy'?h.numNodes():a.index,before=hacknetObservation(h,a,index);const ok=authorize(a.cost,action,offer);if(ok)events.push(hacknetEvent(h,a,index,before));return ok;};
            if(!config.resources.coordinatedRoi)result=hashCycle(h,now>=nextHashInvestment?budget:0,userMax||Infinity,authorize,track);
            else{
                const sale=sellHashes(h,money);
                if(sale.unit!==null)hashConversion={unit:sale.unit,at:now,cost:h.hashCost('Sell for Money')};
                result={sold:sale.sold,spent:0};
                if(now>=nextHashInvestment){
                    const options=hashOptions(h,budget,userMax||Infinity);
                    const bootstrap=options.find(o=>(count===0&&o.type==='buy')||o.type==='cache');
                    let best=null;
                    if(!bootstrap&&hashConversion&&now-hashConversion.at<=120000&&hashConversion.cost===h.hashCost('Sell for Money')&&ns.fileExists('Formulas.exe','home')){
                        try{const rate=(l,u,r,c)=>ns.formulas.hacknetServers.hashGainRate(l,u,r,c,1);
                            best=hashRoiOptions(h,budget,userMax||Infinity,rate,hashConversion.unit).find(o=>o.cost/o.gainPerSecond<=roi)??null;
                        }catch{best=null;}
                    }
                    if(bootstrap){await publishOffer(ns,'hacknet',null);if(!fullSession(ns)&&freshHacknetQuote(h,bootstrap,userMax||Infinity)!==null&&track(bootstrap,()=>applyHashUpgrade(h,bootstrap)))result.spent=bootstrap.cost;}
                    else if(best){
                        const offer={id:'hacknet',module:'hacknet',cost:best.cost,gainPerSecond:best.gainPerSecond,sampledAt:Date.now()};
                        await publishOffer(ns,'hacknet',offer);
                        const fresh=money();
                        if(competingOffer(ns,'hacknet',offer,fresh,cashCapacity(fresh,config).reserve,budget)){
                            if(!fullSession(ns)&&freshHacknetQuote(h,best,userMax||Infinity)!==null&&track(best,()=>applyHashUpgrade(h,best),offer))result.spent=best.cost;
                            await publishOffer(ns,'hacknet',null);
                        }
                    }else await publishOffer(ns,'hacknet',null);
                }
            }
            if(now>=nextHashInvestment)nextHashInvestment=now+30000;
            await persistInvestments(ns,'investment-hacknet-manager',events);
            if(f.once)await recordGrowthAttempt(ns,'hacknet',{budget:initialBudget,actions:events.length,spent:result.spent,reason:result.spent>0?'Hash investment completed':'No eligible hash investment (budget or ROI)'});
            moduleOutput(ns,'HACKNET','log')(`HASH | sold ${result.sold} lots | spent $${fmt(result.spent)} | balance ${fmt(h.numHashes())}`);
            if(f.once)return;await ns.sleep(1000);continue;
        }
        const cash = money();
        const full = cash >= fullAt;
        const reserve = cashCapacity(cash,config).reserve;
        const earmark=f.once?managedProgramReserve(ns,Math.max(0,cash-reserve)):0;
        const surplus = Math.max(0, cash - reserve-earmark);
        let budget = Math.min(surplus, surplus * fraction);
        if (count === 0 && fraction > 0) {
            const firstCost = h.getPurchaseNodeCost();
            if (Number.isFinite(firstCost) && firstCost <= surplus) budget = Math.max(budget, firstCost);
        }
        let initialBudget=budget,quoteSeen=null,extended=false;
        let spent = 0, actions = 0, reason = budget > 0 ? "no eligible investment" : "no available budget";
        const formulas = ns.fileExists("Formulas.exe", "home");
        const F = formulas ? ns.formulas.hacknetNodes : null;
        const m = ns.getPlayer().mults;
        const limits = F ? F.constants() : { MaxLevel: 200, MaxRam: 64, MaxCores: 16 };
        const maxNodes = Math.min(h.maxNumNodes(), userMax || Infinity);
        const shape = (l, r, c) => l * Math.pow(1.035, r - 1) * ((c + 5) / 6);
        const seed = count ? h.getNodeStats(0) : null;
        const base = seed && seed.production > 0 ? seed.production / shape(seed.level, seed.ram, seed.cores) : 1.5 * m.hacknet_node_money;
        const rate = (l, r, c) => base * shape(l, r, c);
        function add(list, type, index, cost, gain, payback = cost / gain, n = 1) {
            if (Number.isFinite(cost) && cost > 0 && Number.isFinite(gain) && gain > 0 && Number.isFinite(payback)) list.push({type,index,cost,gain,payback,n});
        }
        while (actions < 100 && budget > 0) {
            const nodes = h.numNodes();
            const options = [];
            let allFull = true;
            for (let i = 0; i < nodes; i++) {
                const s = h.getNodeStats(i);
                const lc = h.getLevelUpgradeCost(i, 1), rc = h.getRamUpgradeCost(i, 1), cc = h.getCoreUpgradeCost(i, 1);
                if ([lc,rc,cc].some(x => Number.isFinite(x) && x > 0)) allFull = false;
                add(options,"level",i,lc,rate(s.level+1,s.ram,s.cores)-rate(s.level,s.ram,s.cores));
                add(options,"ram",i,rc,rate(s.level,s.ram*2,s.cores)-rate(s.level,s.ram,s.cores));
                add(options,"core",i,cc,rate(s.level,s.ram,s.cores+1)-rate(s.level,s.ram,s.cores));
                // Full mode may buy whole upgrade blocks if affordable; still ranked by payback.
                if (full) {
                    const l = limits.MaxLevel-s.level, r = Math.floor(Math.log2(limits.MaxRam/s.ram)), c = limits.MaxCores-s.cores;
                    if (l>1) add(options,"level",i,h.getLevelUpgradeCost(i,l),rate(s.level+l,s.ram,s.cores)-rate(s.level,s.ram,s.cores),undefined,l);
                    if (r>1) add(options,"ram",i,h.getRamUpgradeCost(i,r),rate(s.level,s.ram*2**r,s.cores)-rate(s.level,s.ram,s.cores),undefined,r);
                    if (c>1) add(options,"core",i,h.getCoreUpgradeCost(i,c),rate(s.level,s.ram,s.cores+c)-rate(s.level,s.ram,s.cores),undefined,c);
                }
            }
            if (nodes < maxNodes && (!full || allFull || nodes === 0)) {
                const cost = h.getPurchaseNodeCost();
                const gain = rate(1,1,1);
                let payback = cost/gain;
                if (F) {
                    const upgrades = F.levelUpgradeCost(1,limits.MaxLevel-1,m.hacknet_node_level_cost) + F.ramUpgradeCost(1,Math.log2(limits.MaxRam),m.hacknet_node_ram_cost) + F.coreUpgradeCost(1,limits.MaxCores-1,m.hacknet_node_core_cost);
                    const maxGain = rate(limits.MaxLevel,limits.MaxRam,limits.MaxCores);
                    if (cost+upgrades <= budget && maxGain>0) payback = Math.min(payback,(cost+upgrades)/maxGain);
                }
                // Even in FULL mode, never buy an economically unjustified extra node.
                add(options,"buy",-1,cost,gain,payback);
            }
            const currentCash = money();
            const qualified=options.filter(o=>(nodes===0&&o.type==="buy")||(full&&o.type!=="buy")||o.payback<=roi);
            const pacing=discreteGrowthBudget(budget,surplus,qualified.map(o=>o.cost));
            quoteSeen=pacing.quote;
            if(f.once&&!config.resources.coordinatedRoi&&actions===0&&pacing.extended){budget=pacing.budget;initialBudget=budget;extended=true;}
            const available = Math.min(budget, Math.max(0, currentCash - cashCapacity(currentCash,config).reserve));
            // Existing ROI and fresh quote checks remain mandatory.
            const eligible=qualified.filter(o=>o.cost<=available);
            let best;
            if(nodes===0||full){
                best=eligible.sort((a,b)=>a.payback-b.payback || b.gain-a.gain)[0];
            }else if(roi>0){
                const now=Date.now();
                const offers=eligible.map((o,i)=>({id:String(i),module:'hacknet',cost:o.cost,gainPerSecond:o.gain,sampledAt:now}));
                const plan=planSpending(offers,{cash:currentCash,reserve:cashCapacity(currentCash,config).reserve,budget:available,horizonSeconds:roi,now,maxActions:1});
                if(plan.selected.length)best=eligible[Number(plan.selected[0].id)];
            }
            if (!best) {
                if(config.resources.coordinatedRoi)await publishOffer(ns,'hacknet',null);
                const nearest=bestHacknetPayback(options);
                if(!qualified.length&&nearest){
                    quoteSeen=nearest.cost;
                    reason=hacknetRoiRejection(nearest,roi);
                }else reason=!qualified.length?'No eligible node / next node outside ROI':'Cheapest ROI-qualified quote exceeds available budget';
                break;
            }
            let roiOffer=null;if(config.resources.coordinatedRoi&&nodes>0){const offer={id:'hacknet',module:'hacknet',cost:best.cost,gainPerSecond:best.gain,sampledAt:Date.now()};roiOffer=offer;await publishOffer(ns,'hacknet',offer);const fresh=money();if(!competingOffer(ns,'hacknet',offer,fresh,cashCapacity(fresh,config).reserve,budget)){reason='global ROI deferred';break;}}
            if(fullSession(ns)||freshHacknetQuote(h,best,maxNodes)===null){if(config.resources.coordinatedRoi)await publishOffer(ns,'hacknet',null);reason='stale quote or paused';break;}
            const index=best.type==='buy'?h.numNodes():best.index,before=hacknetObservation(h,best,index);
            const purchaseResult=purchaseWithinPolicy(ns,config,best.cost,()=>{let ok=false;
            switch(best.type) {
                case "buy": ok = h.purchaseNode() >= 0; break;
                case "level": ok = h.upgradeLevel(best.index,best.n); break;
                case "ram": ok = h.upgradeRam(best.index,best.n); break;
                case "core": ok = h.upgradeCore(best.index,best.n); break;
            }
            return ok;},{remaining:budget,extraReserve:f.once?Math.max(reserve+earmark,managedGrowthCash(ns,config).protectedCash):reserve+earmark,roiOffer});
            if (!purchaseResult.ok||!purchaseResult.result) { if(config.resources.coordinatedRoi)await publishOffer(ns,'hacknet',null);reason = purchaseResult.reason??"purchase rejected; retry next cycle"; break; }
            quoteSeen=best.cost;budget -= best.cost; spent += best.cost; actions++;reason='Investment completed';events.push(hacknetEvent(h,best,index,before));
            if(extended)break;
            if(config.resources.coordinatedRoi){await publishOffer(ns,'hacknet',null);break;}
            moduleOutput(ns,'HACKNET','log')(`${best.type} | node ${best.index < 0 ? "new" : best.index} | x${best.n} | $${fmt(best.cost)} | ROI ${(best.payback/3600).toFixed(2)}h`);
        }
        await persistInvestments(ns,'investment-hacknet-manager',events);
        if(f.once)await recordGrowthAttempt(ns,'hacknet',{budget:initialBudget,quote:quoteSeen,actions,spent,reason});
        let production = 0, finished = 0;
        for(let i=0;i<h.numNodes();i++) {
            const s=h.getNodeStats(i); production+=s.production;
            if (![h.getLevelUpgradeCost(i,1),h.getRamUpgradeCost(i,1),h.getCoreUpgradeCost(i,1)].some(x=>Number.isFinite(x)&&x>0)) finished++;
        }
        moduleOutput(ns,'HACKNET','log')(`HACKNET v2.1 | ${full?"FULL":"ROI"} | Nodes ${h.numNodes()} | Maxed ${finished}/${h.numNodes()} | $${fmt(production)}/s | Spent $${fmt(spent)} | Actions ${actions} | Reserve $${fmt(reserve)} | Budget left $${fmt(budget)} | ${reason}`);
        if(f.once)return;
        await ns.sleep(30000);
    }
}