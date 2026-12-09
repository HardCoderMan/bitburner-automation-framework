import {liveOrderStatus,validPosition,longShareCapacity,stockAdmission} from '../../Core/Resources/stock-exposure.js';
import {pendingProductiveOffers,productiveCashReserve} from '../../Core/Resources/spending-roi.js';
import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {cashCapacity} from '../../Core/Resources/resources.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {isLocked} from '../../Core/State/state.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';

export function stockRiskQuote({forecast,vol,ask,bid,shares,fee=100000}){
 if(![forecast,vol,ask,bid,shares,fee].every(Number.isFinite)||forecast<0||forecast>1||
    vol<0||vol>1||ask<=0||bid<=0||bid>ask||!Number.isSafeInteger(shares)||shares<1||fee<0)return null;
 // A conservative heuristic: 20 ticks of directional edge, minus spread and
 // both commissions, and one tick of volatility as a risk buffer.
 const edge=(2*forecast-1)*vol;
 const friction=(ask-bid)/ask+2*fee/(shares*ask);
 const net=20*edge-friction-vol;
 return {edge,friction,net,score:net/Math.max(vol,0.000001)};
}
export function validPaperState(s,symbols){
 if(!s||typeof s!=='object'||!Number.isFinite(s.cash)||s.cash<0||!Number.isFinite(s.realized)||
    !Number.isSafeInteger(s.trades)||s.trades<0||!Number.isSafeInteger(s.ticks)||s.ticks<0||
    !s.positions||typeof s.positions!=='object'||Array.isArray(s.positions))return false;
 return Object.entries(s.positions).every(([symbol,p])=>symbols.includes(symbol)&&p&&
   Number.isSafeInteger(p.shares)&&p.shares>0&&Number.isFinite(p.price)&&p.price>0);
}
/** Bitburner Stock Manager v2.2 - 4S, long only. @param {NS} ns */
export async function main(ns) {
    const f = ns.flags([["check",false],["mode","paper"],["confirm-live",false],["reserve",100e9],["capital-fraction",0.85],["per-stock-fraction",0.25],["max-positions",8],["paper-cash",5e9],["reset-paper",false],["liquidate",false]]);
    ns.disableLog("ALL");
    const mode = String(f.mode).toLowerCase();
    const live = mode === "live", paper = mode === "paper";
    if (ns.getHostname() !== "home" || !["live","paper","watch"].includes(mode)) { moduleOutput(ns,'STOCK')("ERROR: Run on home with --mode paper, watch or live"); return; }
    if(f.check){moduleOutput(ns,'STOCK')(`BAF STOCK CHECK: TIX ${ns.stock.hasTixApiAccess()}, 4S ${ns.stock.has4SDataTixApi()}; no orders`);return;}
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
    if (ns.ps("home").some(p => p.filename === ns.getScriptName() && p.pid !== ns.pid)) { moduleOutput(ns,'STOCK')("BLOCKED: Another stock manager is running"); return; }
    if (!ns.stock.hasTixApiAccess()) { moduleOutput(ns,'STOCK')("ERROR: TIX API required"); return; }
    if (!f.liquidate && !ns.stock.has4SDataTixApi()) { moduleOutput(ns,'STOCK')("ERROR: Buy 4S Market Data TIX API Access first"); return; }
    const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
    const reserve = Number(f.reserve), fraction = Number(f["capital-fraction"]), perStock = Number(f["per-stock-fraction"]), maxPositions = Math.floor(Number(f["max-positions"]));
    if (![reserve,fraction,perStock,maxPositions,Number(f["paper-cash"])].every(Number.isFinite) || reserve < 0 || fraction <= 0 || fraction > 1 || perStock <= 0 || perStock > 1 || maxPositions < 1 || Number(f["paper-cash"]) < 0) { moduleOutput(ns,'STOCK')("ERROR: Invalid configuration"); return; }
    const config=live?loadConfig(ns):null;
    const fee = 100000, symbols = ns.stock.getSymbols();
    const file = "/BAF/stock-manager-" + mode + ".txt";
    const money = n => "$" + ns.format.number(n);
    let state = {cash:Number(f["paper-cash"]),positions:{},realized:0,trades:0,ticks:0};
    if (paper && !f["reset-paper"]) {
        try { const raw=ns.read(file); if(raw){const saved=JSON.parse(raw);if(!validPaperState(saved,symbols))throw Error("invalid paper state");state=saved;} } catch { moduleOutput(ns,'STOCK')("BLOCKED: Invalid paper state; inspect or explicitly use --reset-paper");return; }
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
    function sell(s) {
        if(live){const book=liveOrderStatus(ns,symbols);if(book.status==='unknown'||book.symbols.includes(s))return;}
        const pos=position(s);if(!validPosition(pos))return;
        const [shares,entry] = pos;
        if (!shares) return;
        const price = live ? ns.stock.sellStock(s,shares) : ns.stock.getBidPrice(s);
        if (!(price > 0)||!Number.isFinite(price)) return;
        if (paper&&state.cash+shares*price-fee<0)return;
        if (paper) { state.cash += shares*price-fee; delete state.positions[s]; }
        const pnl = shares*(price-entry)-2*fee;
        state.realized += pnl; state.trades++;
        moduleOutput(ns,'STOCK','log')("SELL " + s + " | " + shares + " | est. PnL " + money(pnl));
    }
    if (f.liquidate) {
        for (const s of symbols) sell(s);
        const remaining = symbols.filter(s => position(s)[0]>0);
        moduleOutput(ns,'STOCK')(remaining.length ? "WARNING: Remaining longs: " + remaining.join(", ") : "No remaining long positions. Short positions and open orders are not liquidated. Cash: " + money(cash()));
        return;
    }
    function exposure() { return symbols.reduce((sum,s) => sum+position(s)[0]*ns.stock.getBidPrice(s),0); }
    function investmentReserve(){
        const current=cash(), base=Math.max(reserve,cashCapacity(current,config).reserve);
        return config.resources.coordinatedRoi?productiveCashReserve(pendingProductiveOffers(ns,'stock'),current,base,Date.now()):base;
    }
    function buy(p,shares,cost,budget) {
        const pos=position(p.s);if(!validPosition(pos)||shares>longShareCapacity(ns.stock.getMaxShares(p.s),pos))return;
        const [old,entry] = pos;
        if(live&&!stockAdmission(liveOrderStatus(ns,symbols),symbols.map(position)).buy)return;
        const fresh=market(p.s);
        const quote=live?ns.stock.getPurchaseCost(p.s,shares,'L'):shares*fresh.ask+fee;
        if(!Number.isFinite(quote)||quote<=fee||quote>budget)return;
        // Live execution quotes include size-related price impact; don't rank
        // a large purchase using only the displayed unit ask.
        const risk=stockRiskQuote({...fresh,ask:Math.max(fresh.ask,(quote-fee)/shares),shares,fee});
        if(!risk||fresh.forecast<0.60||risk.net<=0)return;
        // The planning reserve above is advisory; the shared purchase guard adds the
        // current productive offer once to the base reserve at execution time.
        const attempt=live?purchaseWithinPolicy(ns,config,quote,()=>ns.stock.buyStock(p.s,shares),{remaining:budget,extraReserve:reserve}):null;
        const price = live ? (attempt.ok?attempt.result:0) : fresh.ask;
        if (!(price > 0)||!Number.isFinite(price)) return;
        if (paper) { state.cash -= shares*price+fee; state.positions[p.s]={shares:old+shares,price:(old*entry+shares*price)/(old+shares)}; }
        state.trades++;
        moduleOutput(ns,'STOCK','log')("BUY " + p.s + " | " + shares + " | " + money(shares*price+fee));
    }
    moduleOutput(ns,'STOCK')("STOCK MANAGER v2.2 | " + mode.toUpperCase() + " | 4S | long only");
    if (live) moduleOutput(ns,'STOCK')("Managing all existing long positions. Reserve: " + money(reserve));
    let lastMarketNotice=null;
    while (true) {
        if (!pilotAllowed(ns,["stock-manager.js"])) return;
        if (live && locked()) { moduleOutput(ns,'STOCK')("STOCK PAUSED: Augmentation lock"); return; }
        const picks = symbols.map(market).filter(p => Number.isFinite(p.score) && Number.isFinite(p.forecast) && p.forecast>=0 && p.forecast<=1 && Number.isFinite(p.vol) && p.vol>=0 && p.vol<=1 && p.ask>0 && p.bid>0 && p.bid<=p.ask).sort((a,b)=>b.score-a.score);
        const admission=live?stockAdmission(liveOrderStatus(ns,symbols),symbols.map(position)):{sell:true,buy:true,reason:null};
        if(live&&admission.reason!==lastMarketNotice){
            if(admission.reason)moduleOutput(ns,'STOCK')('Stock guard: '+admission.reason+'; '+(admission.buy?'ordinary TIX trading allowed':'new buys paused'));
            else if(lastMarketNotice)moduleOutput(ns,'STOCK')('Stock guard cleared');
            lastMarketNotice=admission.reason;
        }
        if ((live || paper)&&admission.sell) {
            for (const p of picks) if (p.forecast <= 0.53) sell(p.s);
            const keep = live ? investmentReserve() : 0;
            const equity = cash()+exposure();
            const limit = Math.max(0,equity-keep)*Math.min(fraction,live?config.stock.capitalFraction:1);
            for (const p of picks) {
                if(!admission.buy)break;
                if (p.forecast < 0.60 || p.score <= 0) continue;
                const owned = position(p.s)[0];
                if (!owned && symbols.filter(s => position(s)[0]>0).length >= maxPositions) continue;
                const remaining = Math.max(0,limit-exposure());
                const currentKeep = live ? investmentReserve() : 0;
                const budget = Math.min(cash()-currentKeep,remaining,Math.max(0,limit*perStock-owned*p.bid));
                if (budget < fee*100) continue;
                const shares = Math.min(longShareCapacity(ns.stock.getMaxShares(p.s),position(p.s)),Math.floor((budget-fee)/p.ask));
                if (shares<1) continue;
                const cost = live ? ns.stock.getPurchaseCost(p.s,shares,"L") : shares*p.ask+fee;
                if (!Number.isFinite(cost) || cost>budget || cost>cash()-currentKeep) continue;
                if (live && locked()) return;
                buy(p,shares,cost,budget);
            }
        }
        state.ticks++;
        const top = picks.slice(0,3).map(p=>p.s+":"+(p.forecast*100).toFixed(1)+"%").join(" | ");
        moduleOutput(ns,'STOCK','log')(mode.toUpperCase()+" | Cash "+money(cash())+" | Long "+money(exposure())+" | Equity "+money(cash()+exposure())+" | Session est. PnL "+money(state.realized)+" | Trades "+state.trades+" | "+top);
        if (paper) await ns.write(file,JSON.stringify(state),"w");
        await ns.stock.nextUpdate();
    }
}