import {stockIntent,journalStockTrade,acknowledgeStockIntent} from '../../Core/Resources/stock-journal.js';
import {liveOrderStatus,validPosition,longShareCapacity,stockAdmission,stockPurchaseBudget,affordableStockQuote,stockExecutionOutcome,validStockSymbols} from '../../Core/Resources/stock-exposure.js';
import {pendingProductiveOffers,productiveCashReserve} from '../../Core/Resources/spending-roi.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {tradingCashReserve} from '../../Core/Resources/program-savings.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {isLocked} from '../../Core/State/state.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';

export function stockRiskQuote({forecast,vol,ask,bid,shares,fee=100000}){
 if(![forecast,vol,ask,bid,shares,fee].every(Number.isFinite)||forecast<0||forecast>1||
    vol<0||vol>1||ask<=0||bid<=0||bid>ask||!Number.isSafeInteger(shares)||shares<1||fee<0)return null;
 // A conservative heuristic: 20 ticks of directional edge, minus spread and
 // both commissions, and one tick of volatility as a risk buffer.
 const edge=(2*forecast-1)*vol;
 const notional=shares*ask;if(!Number.isFinite(notional)||notional<=0)return null;
 const friction=(ask-bid)/ask+2*fee/notional;
 const net=20*edge-friction-vol;
 return {edge,friction,net,score:net/Math.max(vol,0.000001)};
}
// Rank the affordable order, not the displayed single-share edge.
// Every chosen symbol is re-planned against current cash before execution.
export function rankStockOrders(plans){
 return plans.filter(p=>p&&typeof p.s==='string'&&Number.isFinite(p.risk?.score)&&p.risk.net>0&&Number.isFinite(p.quote)&&p.quote>0)
  .sort((a,b)=>b.risk.score-a.risk.score||b.risk.net-a.risk.net||a.s.localeCompare(b.s));
}
export function validPaperState(s,symbols){
 if(!s||typeof s!=='object'||!Number.isFinite(s.cash)||s.cash<0||!Number.isFinite(s.realized)||
    !Number.isSafeInteger(s.trades)||s.trades<0||!Number.isSafeInteger(s.ticks)||s.ticks<0||
    !s.positions||typeof s.positions!=='object'||Array.isArray(s.positions))return false;
 return Object.entries(s.positions).every(([symbol,p])=>symbols.includes(symbol)&&p&&
   Number.isSafeInteger(p.shares)&&p.shares>0&&Number.isFinite(p.price)&&p.price>0&&(p.buyFees===undefined||(Number.isFinite(p.buyFees)&&p.buyFees>=0)));
}
// Paper state is simulation-only; verify each persisted checkpoint before
// continuing. An unexpected file edit must not be silently overwritten.
export async function checkpointPaper(ns,file,state,symbols,expectedRaw){
 if(!validPaperState(state,symbols)||typeof expectedRaw!=='string'||ns.read(file)!==expectedRaw)return null;
 const next=JSON.stringify(state);
 await ns.write(file,next,'w');
 return ns.read(file)===next?next:null;
}
/** Bitburner Stock Manager v2.2 - 4S, long only. @param {NS} ns */
export async function main(ns) {
    const f = ns.flags([["check",false],["mode","paper"],["confirm-live",false],["reserve",100e9],["capital-fraction",0.85],["per-stock-fraction",0.25],["max-positions",8],["paper-cash",5e9],["reset-paper",false],["liquidate",false],["acknowledge-order",""]]);
    ns.disableLog("ALL");
    const mode = String(f.mode).toLowerCase();
    const live = mode === "live", paper = mode === "paper";
    if (ns.getHostname() !== "home" || !["live","paper","watch"].includes(mode)) { moduleOutput(ns,'STOCK')("ERROR: Run on home with --mode paper, watch or live"); return; }
    if(f.check){const j=stockIntent(ns);moduleOutput(ns,'STOCK')(`BAF STOCK CHECK: TIX ${ns.stock.hasTixApiAccess()}, 4S ${ns.stock.has4SDataTixApi()}; no orders | journal ${j.status}${j.status==='pending'?' '+j.data.token+' '+j.data.symbol:''}`);return;}
    if(!pilotAllowed(ns,['stock-manager.js'])){moduleOutput(ns,'STOCK')('BAF STOCK: legacy supervisor or trader active');return;}
    const LOCK = "augmentation-stock-lock.txt";
    function locked() {
        if (isLocked(ns,"augmentation-lock")) return true;
        if (!ns.fileExists(LOCK, "home")) return false;
        try {
            const lock = JSON.parse(ns.read(LOCK));
            return !Number.isFinite(lock.lastAugReset) || ns.getResetInfo().lastAugReset <= lock.lastAugReset;
        } catch { return true; }
    }
    if (live && !f.liquidate && locked()) {
        moduleOutput(ns,'STOCK')("BLOCKED: Augmentation stock lock is active.");
        return;
    }
    if (live && !f["confirm-live"]) { moduleOutput(ns,'STOCK')("BLOCKED: --confirm-live required"); return; }
    if (f.liquidate && !live) { moduleOutput(ns,'STOCK')("BLOCKED: liquidation requires live confirmation"); return; }
    if (ns.ps("home").some(p => String(p.filename).replace(/^\//,'') === String(ns.getScriptName()).replace(/^\//,'') && p.pid !== ns.pid)) { moduleOutput(ns,'STOCK')("BLOCKED: Another stock manager is running"); return; }
    if (!ns.stock.hasTixApiAccess()) { moduleOutput(ns,'STOCK')("ERROR: TIX API required"); return; }
    if (!f.liquidate && !f['acknowledge-order'] && !ns.stock.has4SDataTixApi()) { moduleOutput(ns,'STOCK')("ERROR: Buy 4S Market Data TIX API Access first"); return; }
    const reserve = Number(f.reserve), fraction = Number(f["capital-fraction"]), perStock = Number(f["per-stock-fraction"]), maxPositions = Number(f["max-positions"]);
    if (![reserve,fraction,perStock,maxPositions,Number(f["paper-cash"])].every(Number.isFinite) || reserve < 0 || fraction <= 0 || fraction > 1 || perStock <= 0 || perStock > 1 || !Number.isSafeInteger(maxPositions) || maxPositions < 1 || Number(f["paper-cash"]) < 0) { moduleOutput(ns,'STOCK')("ERROR: Invalid configuration"); return; }
    const config=live?loadConfig(ns):null;
    const fee = 100000, symbols = ns.stock.getSymbols();
    if(!validStockSymbols(symbols)){moduleOutput(ns,'STOCK')('BLOCKED: Invalid symbol inventory');return;}
    const file = "/BAF/stock-manager-" + mode + ".txt";
    const money = n => "$" + ns.format.number(n);
    let state = {cash:Number(f["paper-cash"]),positions:{},realized:0,trades:0,ticks:0};
    let paperRaw=paper?ns.read(file):"";
    if (paper && !f["reset-paper"]) {
        try { const raw=paperRaw; if(raw){const saved=JSON.parse(raw);if(!validPaperState(saved,symbols))throw Error("invalid paper state");state=saved;} } catch { moduleOutput(ns,'STOCK')("BLOCKED: Invalid paper state; inspect or explicitly use --reset-paper");return; }
    }
    // LIVE deliberately manages ALL existing long positions, including cache rewards.
    // Short positions are never opened or closed by this script.
    const position = s => live ? ns.stock.getPosition(s) : [state.positions[s]?.shares || 0,state.positions[s]?.price || 0,0,0];
    const cash = () => live ? ns.getServerMoneyAvailable("home") : state.cash;
    function market(s) {
        const forecast = ns.stock.getForecast(s), vol = ns.stock.getVolatility(s);
        const ask = ns.stock.getAskPrice(s), bid = ns.stock.getBidPrice(s);
        const edge = (2 * forecast - 1) * vol;
        return {s,forecast,vol,ask,bid,score:edge - (ask-bid)/ask/20};
    }
    function mutationAllowed(){
        if(!live)return true;
        const ps=ns.ps('home');
        if(maintenanceActive(ps)||ps.some(p=>p.pid!==ns.pid&&String(p.filename).replace(/^\//,'')===String(ns.getScriptName()).replace(/^\//,'')))return false;
        // Explicit liquidation keeps its existing augmentation-lock exception;
        // never bypass booster locks or package maintenance.
        return !isLocked(ns,'rep-booster-lock')&&!isLocked(ns,'xp-booster-lock')&&(f.liquidate||!locked());
    }
    if(f['acknowledge-order']&&(!live||!f['confirm-live']||f.liquidate)){moduleOutput(ns,'STOCK')('BLOCKED: acknowledgement requires live confirmation, without liquidation');return;}
    if(live){
        const j=stockIntent(ns);
        if(f['acknowledge-order']){
            if(j.status!=='pending'||j.data.token!==f['acknowledge-order']||!symbols.includes(j.data.symbol)){moduleOutput(ns,'STOCK')('BLOCKED: no matching pending order');return;}
            const permitted=()=>{const book=liveOrderStatus(ns,symbols);return mutationAllowed()&&['empty','open'].includes(book.status)&&!book.symbols.includes(j.data.symbol);};
            const ok=await acknowledgeStockIntent(ns,j.data.token,position(j.data.symbol),permitted);
            moduleOutput(ns,'STOCK')(ok?'Pending intent acknowledged; no order submitted.':'BLOCKED: acknowledgement not verified');return;
        }
        if(j.status!=='ready'){moduleOutput(ns,'STOCK')('BLOCKED: live stock journal '+j.status+(j.status==='pending'?' | inspect '+j.data.symbol+' | token '+j.data.token:''));return;}
    }
    let sequence=0;
    const journal=(s,side,shares,before,action)=>journalStockTrade(ns,{token:ns.pid+'-'+Date.now()+'-'+(++sequence),symbol:s,side,shares,before,at:Date.now()},mutationAllowed,action);
    function execute(s,side,shares,before,action){
        if(!mutationAllowed())return null;
        const fresh=position(s);
        if(!validPosition(fresh)||!before.every((n,i)=>n===fresh[i]))return null;
        let price,after;
        try{price=action();after=position(s);}catch(e){throw Error('Stock execution unverified for '+s+'; stop and inspect positions: '+String(e));}
        const outcome=stockExecutionOutcome(before,after,side,shares,price);
        if(outcome==='unknown')throw Error('Stock execution unverified for '+s+'; stop and inspect positions');
        return outcome==='confirmed'?price:null;
    }
    async function sell(s) {
        if(live){if(!mutationAllowed())return;const book=liveOrderStatus(ns,symbols);if(book.status==='unknown'||book.symbols.includes(s))return;}
        const pos=position(s);if(!validPosition(pos))return;
        const [shares,entry] = pos;
        if (!shares) return;
        const price = live ? await journal(s,'sell',shares,pos,()=>{const book=liveOrderStatus(ns,symbols);if(book.status==='unknown'||book.symbols.includes(s))return null;if(!f.liquidate){const forecast=ns.stock.getForecast(s);if(!Number.isFinite(forecast)||forecast<0||forecast>.53)return null;}return execute(s,'sell',shares,pos,()=>ns.stock.sellStock(s,shares));}) : ns.stock.getBidPrice(s);
        if (!(price > 0)||!Number.isFinite(price)) return;
        if (paper&&state.cash+shares*price-fee<0)return;
        const pnl = shares*(price-entry)-fee-(paper?(state.positions[s]?.buyFees??fee):fee);
        if (paper) { state.cash += shares*price-fee; delete state.positions[s]; }
        state.realized += pnl; state.trades++;
        moduleOutput(ns,'STOCK','log')("SELL " + s + " | " + shares + " | est. PnL " + money(pnl));
    }
    if (f.liquidate) {
        try{for (const s of symbols) await sell(s);}catch(e){moduleOutput(ns,'STOCK')('BLOCKED: '+String(e));return;}
        const positions=symbols.map(s=>({s,p:position(s)}));
        if(positions.some(r=>!validPosition(r.p))){moduleOutput(ns,'STOCK')('WARNING: Final positions unverified');return;}
        const remaining=positions.filter(r=>r.p[0]>0).map(r=>r.s);
        moduleOutput(ns,'STOCK')(remaining.length ? "WARNING: Remaining longs: " + remaining.join(", ") : "No remaining long positions. Short positions and open orders are not liquidated. Cash: " + money(cash()));
        return;
    }
    function exposure() { return symbols.reduce((sum,s) => sum+position(s)[0]*ns.stock.getBidPrice(s),0); }
    function investmentReserve(){
        const current=cash(),base=tradingCashReserve(ns,config,reserve);
        if(base===null)return null;
        return config.resources.coordinatedRoi?productiveCashReserve(pendingProductiveOffers(ns,'stock'),current,base,Date.now()):base;
    }
    function planBuy(p) {
        if(live&&!mutationAllowed())return;
        const rows=symbols.map(symbol=>({symbol,position:position(symbol),bid:ns.stock.getBidPrice(symbol)}));
        if(live&&!stockAdmission(liveOrderStatus(ns,symbols),rows.map(r=>r.position)).buy)return;
        const current=cash(),keep=live?investmentReserve():0;
        if(keep===null)return;
        const budget=stockPurchaseBudget(rows,p.s,{cash:current,reserve:keep,fraction:Math.min(fraction,live?config.stock.capitalFraction:1),perStock,maxPositions});
        if(budget<fee*100)return;
        const pos=rows.find(r=>r.symbol===p.s)?.position;if(!validPosition(pos))return;
        const [old,entry]=pos,fresh=market(p.s);
        if(!Number.isFinite(fresh.ask)||fresh.ask<=0)return;
        const maxShares=Math.min(longShareCapacity(ns.stock.getMaxShares(p.s),pos),Math.floor((budget-fee)/fresh.ask));
        const quoteFor=n=>live?ns.stock.getPurchaseCost(p.s,n,'L'):n*fresh.ask+fee;
        const order=affordableStockQuote(maxShares,budget,quoteFor,fee);if(!order)return;
        const {shares}=order,quote=quoteFor(shares);
        if(quote!==order.cost||quote>budget)return;
        // Live execution quotes include size-related price impact; don't rank
        // a large purchase using only the displayed unit ask.
        const risk=stockRiskQuote({...fresh,ask:Math.max(fresh.ask,(quote-fee)/shares),shares,fee});
        if(!risk||fresh.forecast<0.60||risk.net<=0)return;
        return {s:p.s,pos,old,entry,fresh,budget,shares,quote,quoteFor,risk};
    }
    async function buy(p) {
        const plan=planBuy(p);if(!plan)return;
        const {pos,old,entry,fresh,budget,shares,quote,quoteFor}=plan;
        // The planning reserve above is advisory; the shared purchase guard adds the
        // current productive offer once to the base reserve at execution time.
        const price=live?await journal(p.s,'buy',shares,pos,()=>{
            const latest=loadConfig(ns),currentRows=symbols.map(symbol=>({symbol,position:position(symbol),bid:ns.stock.getBidPrice(symbol)}));
            if(!stockAdmission(liveOrderStatus(ns,symbols),currentRows.map(r=>r.position)).buy)return null;
            const freshReserve=tradingCashReserve(ns,latest,reserve);
            if(freshReserve===null)return null;
            const freshBudget=stockPurchaseBudget(currentRows,p.s,{cash:cash(),reserve:freshReserve,fraction:Math.min(fraction,latest.stock.capitalFraction),perStock,maxPositions});
            const actual=market(p.s),actualQuote=quoteFor(shares);
            const actualRisk=stockRiskQuote({...actual,ask:Math.max(actual.ask,(actualQuote-fee)/shares),shares,fee});
            if(actualQuote!==quote||quote>freshBudget||!actualRisk||actual.forecast<.60||actualRisk.net<=0)return null;
            const attempt=purchaseWithinPolicy(ns,latest,quote,()=>execute(p.s,'buy',shares,pos,()=>ns.stock.buyStock(p.s,shares)),{remaining:Math.min(budget,freshBudget),extraReserve:freshReserve});
            return attempt.ok?attempt.result:null;
        }):fresh.ask;
        if (!(price > 0)||!Number.isFinite(price)) return;
        if (paper) { state.cash -= shares*price+fee; state.positions[p.s]={shares:old+shares,price:(old*entry+shares*price)/(old+shares),buyFees:(state.positions[p.s]?.buyFees??(old?fee:0))+fee}; }
        state.trades++;
        moduleOutput(ns,'STOCK','log')("BUY " + p.s + " | " + shares + " | " + money(shares*price+fee));
    }
    moduleOutput(ns,'STOCK')("STOCK MANAGER v2.2 | " + mode.toUpperCase() + " | 4S | long only");
    if (live) moduleOutput(ns,'STOCK')("Managing all existing long positions. Reserve: " + money(reserve));
    let lastMarketNotice=null;
    while (true) {
        if (!pilotAllowed(ns,["stock-manager.js"])) return;
        if(paper&&ns.read(file)!==paperRaw){moduleOutput(ns,'STOCK')('BLOCKED: paper checkpoint changed before next tick; simulation stopped');return;}
        if (live && !mutationAllowed()) { moduleOutput(ns,'STOCK')("STOCK PAUSED: Safety gate closed"); return; }
        const picks = symbols.map(market).filter(p => Number.isFinite(p.score) && Number.isFinite(p.forecast) && p.forecast>=0 && p.forecast<=1 && Number.isFinite(p.vol) && p.vol>=0 && p.vol<=1 && Number.isFinite(p.ask) && Number.isFinite(p.bid) && p.ask>0 && p.bid>0 && p.bid<=p.ask).sort((a,b)=>b.score-a.score);
        const admission=live?stockAdmission(liveOrderStatus(ns,symbols),symbols.map(position)):{sell:true,buy:true,reason:null};
        if(live&&admission.reason!==lastMarketNotice){
            if(admission.reason)moduleOutput(ns,'STOCK')('Stock guard: '+admission.reason+'; '+(admission.buy?'ordinary TIX trading allowed':'new buys paused'));
            else if(lastMarketNotice)moduleOutput(ns,'STOCK')('Stock guard cleared');
            lastMarketNotice=admission.reason;
        }
        try{if ((live || paper)&&admission.sell) {
            for (const p of picks) if (p.forecast <= 0.53) await sell(p.s);
            if(admission.buy){
                const ranked=rankStockOrders(picks.filter(p=>p.forecast>=0.60&&p.score>0).map(planBuy));
                for(const p of ranked){
                    if(live&&locked())return;
                    await buy(p);
                }
            }
        }}catch(e){moduleOutput(ns,'STOCK')('BLOCKED: '+String(e));return;}
        state.ticks++;
        const top = picks.slice(0,3).map(p=>p.s+":"+(p.forecast*100).toFixed(1)+"%").join(" | ");
        moduleOutput(ns,'STOCK','log')(mode.toUpperCase()+" | Cash "+money(cash())+" | Long "+money(exposure())+" | Equity "+money(cash()+exposure())+" | Session est. PnL "+money(state.realized)+" | Trades "+state.trades+" | "+top);
        if(paper){
            try{
                const saved=await checkpointPaper(ns,file,state,symbols,paperRaw);
                if(saved===null)throw Error('paper checkpoint conflict or invalid state');
                paperRaw=saved;
            }catch(e){moduleOutput(ns,'STOCK')('BLOCKED: paper checkpoint unverified; simulation stopped: '+String(e));return;}
        }
        await ns.stock.nextUpdate();
    }
}