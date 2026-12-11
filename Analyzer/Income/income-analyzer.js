import {cloudIncomeKind} from '../../Core/Resources/income-worker.js';
import {createProgress} from '../../Core/UI/progress.js';
import {clock,timing,duration} from '../../Core/Time/time.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
// Parent/starter/normal allocations, not ephemeral HWGW children. Scope
// signatures describe sampled capacity and configuration, not optimality.
export function incomeFleetSignature(rows){
 if(!Array.isArray(rows)||rows.length>256)return null;
 const names=new Set(),out=[];
 for(const r of rows){
  if(typeof r?.host!=='string'||!r.host||names.has(r.host)||!Number.isFinite(r.ram)||r.ram<0||!Array.isArray(r.processes))return null;
  names.add(r.host);
  const jobs=[];
  for(const p of r.processes){
   const name=String(p.filename).replace(/^\//,'');
   if(['Worker/Batch/batch-worker.js','batch-worker.js'].includes(name))continue;
   if(!['Worker/Batch/batch-loop.js','Worker/Hacking/worker.js'].includes(name)||!Array.isArray(p.args)||typeof p.args[0]!=='string'||!Number.isSafeInteger(p.threads)||p.threads<1)return null;
   if(name==='Worker/Batch/batch-loop.js'){
    if(p.args.length!==3||p.args[1]!==14||!Number.isSafeInteger(p.args[2])||p.args[2]<1||p.threads!==1)return null;
   }else if(!['starter','normal'].includes(cloudIncomeKind(p)))return null;
   jobs.push([name,p.args,p.threads]);
  }
  if(jobs.length>1)return null;
  out.push([r.host,r.ram,jobs]);
 }
 return JSON.stringify(out.sort((a,b)=>a[0].localeCompare(b[0])));
}
export function createWindowEvidence(){
 let first=null,last=null,changes=0,unknown=0,samples=0,firstLevel=null,lastLevel=null,skillChanges=0,epoch=null,epochChanged=false;
 return {observe({signature,level,reset}){
  samples++;
  if(typeof signature!=='string'||!Number.isFinite(level)||level<1||typeof reset!=='string'){unknown++;return;}
  if(first===null){first=signature;firstLevel=level;epoch=reset;}
  if(last!==null&&last!==signature)changes++;
  if(lastLevel!==null&&lastLevel!==level)skillChanges++;
  if(epoch!==reset)epochChanged=true;
  last=signature;lastLevel=level;
 },snapshot(){return {status:unknown||samples<2||first===null?'UNAVAILABLE':epochChanged?'RESET_CHANGED':changes?'FLEET_CHANGED':skillChanges?'SKILL_CHANGED':'SAMPLED_STABLE',samples,unknown,changes,skillChanges,firstLevel,lastLevel,epochChanged,first,last,epoch};}};
}
/** @param {NS} ns */
export async function main(ns) {
    ns.disableLog('ALL');
    const seconds = Number(ns.args[0] ?? 60);
    if (ns.getHostname() !== 'home' || !Number.isFinite(seconds) || seconds < 10 || seconds > 86400) {
        moduleOutput(ns,'INCOME')('Usage on home: run income-analyzer.js 60 (minimum 10 seconds)'); return;
    }
    if (ns.ps('home').some(p => p.filename === ns.getScriptName() && p.pid !== ns.pid)) {
        moduleOutput(ns,'INCOME')('Income Analyzer already running.'); return;
    }
    const money = n => Number.isFinite(n) ? '$' + ns.format.number(n, 3) : 'N/A';
    const source = () => ({...ns.getMoneySources().sinceInstall});
    function snapshot() {
        const cash = ns.getServerMoneyAvailable('home');
        let value = null, cost = null;
        if (ns.stock.hasTixApiAccess()) {
            value = 0; cost = 0;
            for (const sym of ns.stock.getSymbols()) {
                const [l, lp, s, sp] = ns.stock.getPosition(sym);
                if (l > 0) { value += ns.stock.getSaleGain(sym, l, 'L'); cost += l * lp + 100000; }
                if (s > 0) { value += ns.stock.getSaleGain(sym, s, 'S'); cost += s * sp + 100000; }
            }
        }
        return {time: Date.now(), cash, value, cost, sources: source()};
    }
    // Only direct hacking workers; never count the supervising loop.
    const seen = new Map(), totals = new Map(), samples = new Map(), modes = new Map();
    const clouds = ns.cloud.getServerNames();
    const cloudSet = new Set(clouds), targets = new Map(), evidence=createWindowEvidence();
    function sampleEvidence(){
        try{const rows=ns.cloud.getServerNames().map(host=>({host,ram:ns.getServerMaxRam(host),processes:ns.ps(host)}));const r=ns.getResetInfo();const valid=[r.currentNode,r.lastNodeReset,r.lastAugReset].every(Number.isFinite);evidence.observe({signature:incomeFleetSignature(rows),level:ns.getHackingLevel(),reset:valid?JSON.stringify([r.currentNode,r.lastNodeReset,r.lastAugReset]):null});}
        catch{evidence.observe({signature:null,level:null,reset:null});}
    }
    function collect(baseline = false) {
        const rows = new Map();
        function add(r, host) {
            if (!r || !cloudSet.has(host) || !Number.isFinite(r.pid)) return;
            const kind=cloudIncomeKind(r);if(!kind)return;
            const amount = Number(r.onlineMoneyMade);
            if (!Number.isFinite(amount) || amount < 0) return;
            const key = `${host}:${r.pid}`;
            const old = rows.get(key);
            if (!old || amount > old.amount) rows.set(key, {host, amount, kind});
        }
        for (const p of ns.getRecentScripts()) add(p, p.server);
        for (const host of clouds) {
            if (!ns.serverExists(host)) continue;
            const processes = ns.ps(host);
            const loop = processes.find(p => ['batch-loop.js','Worker/Batch/batch-loop.js'].includes(p.filename.replace(/^\//,'')));
            if (loop) targets.set(host, String(loop.args[0]));
            for (const p of processes) {
                if (cloudIncomeKind(p)) {targets.set(host,String(p.args[0]));add(ns.getRunningScript(p.pid), host);}
            }
            if (!baseline) {
                const stat = samples.get(host) ?? {n:0, ram:0, hack:0};
                stat.n++;
                stat.ram += 100 * ns.getServerUsedRam(host) / Math.max(1, ns.getServerMaxRam(host));
                stat.hack += Number(processes.some(p => cloudIncomeKind(p)!==null));
                samples.set(host, stat);
            }
        }
        for (const [key, r] of rows) {
            const previous = seen.get(key) ?? 0;
            const next = Math.max(previous, r.amount);
            if (!baseline) {const delta=next-previous;totals.set(r.host,(totals.get(r.host)??0)+delta);modes.set(r.kind,(modes.get(r.kind)??0)+delta);}
            seen.set(key, next);
        }
    }
    let cloudError = '';
    function safeCollect(baseline = false) {
        if (cloudError) return;
        try { collect(baseline); } catch (e) { cloudError = String(e); }
    }
    safeCollect(true);
    sampleEvidence();
    const a = snapshot();
    const id = `${a.time}-${ns.pid}`;
    const reportPath='/BAF/income-report.txt';
    const deadline=a.time+seconds*1000;
    const header=`ID: ${id} | Started: ${clock(a.time)} | Expected: ${clock(deadline,a.time)}`;
    await ns.write(reportPath,`STATUS: RUNNING\n${header}\nPrevious completed report: /BAF/income-last-completed.txt`,'w');
    moduleOutput(ns,'INCOME')(`INCOME ANALYZER v1.1 | ${timing(a.time,seconds*1000)} | read only`);
    const progress=createProgress(ns,'income measurement',{fallbackIntervalMs:30000});
    try {
    progress.report('Measuring income',0,Math.ceil(seconds));
    while (Date.now() - a.time < seconds * 1000) {
        await ns.sleep(Math.min(1000, Math.max(1, seconds * 1000 - (Date.now() - a.time))));
        safeCollect();
        sampleEvidence();
        progress.report('Measuring income',Math.min(Math.ceil(seconds),Math.floor((Date.now()-a.time)/1000)),Math.ceil(seconds));
    }
    sampleEvidence();
    const b = snapshot(), elapsed = (b.time - a.time) / 1000;
    const diff = k => Number.isFinite(a.sources[k]) && Number.isFinite(b.sources[k]) ? b.sources[k] - a.sources[k] : NaN;
    const lines = [`INCOME ANALYZER v1.1 | ${elapsed.toFixed(2)}s | ${new Date().toISOString()}`, 'SOURCE | WINDOW | /SEC | /MIN | /HOUR'];
    function row(label, n) { lines.push(`${label} | ${money(n)} | ${money(n/elapsed)} | ${money(n/elapsed*60)} | ${money(n/elapsed*3600)}`); }
    for (const [label,k] of [['HACKING','hacking'],['HACKNET GROSS','hacknet'],['HACKNET EXPENSES','hacknet_expenses'],['STOCK GAME COUNTER','stock'],['CONTRACTS','codingcontract'],['ALL SOURCE NET','total']]) row(label,diff(k));
    row('HACKNET NET', diff('hacknet') + diff('hacknet_expenses'));
    row('CASH CHANGE', b.cash-a.cash);
    lines.push(`CASH | ${money(a.cash)} -> ${money(b.cash)}`);
    if (a.value !== null && b.value !== null) {
        row('PORTFOLIO VALUE CHANGE (includes trades)', b.value-a.value);
        row('LIQUID WEALTH CHANGE', b.cash+b.value-a.cash-a.value);
        row('STOCK NET CONTRIBUTION EST.', diff('stock') + b.value-a.value);
        lines.push(`PORTFOLIO LIQUIDATION VALUE | ${money(b.value)}`, `OPEN POSITION EST. PNL | ${money(b.value-b.cost)}`, `LIQUID WEALTH | ${money(b.cash+b.value)}`);
    } else lines.push('PORTFOLIO | TIX unavailable');
    lines.push('', 'CLOUD | TARGET | SAMPLED DIRECT HACK | /SEC | AVG RAM | INCOME WORKER PRESENT SAMPLES');
    if (cloudError) lines.push(`CLOUD SAMPLE ERROR: ${cloudError}`);
    else {
        let sum = 0;
        for (const host of [...clouds].sort((x,y)=>(totals.get(y)??0)-(totals.get(x)??0))) {
            const n = totals.get(host) ?? 0; sum += n;
            const stat = samples.get(host) ?? {n:0, ram:0, hack:0};
            const avg = stat.n ? (stat.ram/stat.n).toFixed(1)+'%' : 'N/A';
            const active = stat.n ? (100*stat.hack/stat.n).toFixed(1)+'%' : 'N/A';
            lines.push(`${host} | ${targets.get(host)??'-'} | ${money(n)} | ${money(n/elapsed)} | ${avg} | ${active}`);
        }
        row('CLOUD SAMPLED TOTAL',sum);
        for(const kind of ['starter','normal','batch'])row('CLOUD '+kind.toUpperCase(),modes.get(kind)??0);
        const global = diff('hacking');
        lines.push(`CLOUD/GLOBAL | ${global > 0 ? (100*sum/global).toFixed(2)+'%' : 'N/A'}`);
        lines.push(`RECONCILIATION | ${!Number.isFinite(global) || global < 0 ? 'UNAVAILABLE' : sum > global + Math.max(1, global*0.001) ? 'INVALID: sampled cloud exceeds global; do not use for targeting' : 'PLAUSIBLE ONLY: not an exact ledger'}`);
    }
    const e=evidence.snapshot();
    lines.push('', 'WINDOW COMPARABILITY | '+e.status+' | samples '+e.samples+' | unknown '+e.unknown+' | fleet changes '+e.changes+' | skill changes '+e.skillChanges,
      'HACKING LEVEL | '+(e.firstLevel??'N/A')+' -> '+(e.lastLevel??'N/A'),
      'RESET EPOCH | '+(e.epoch??'N/A'),
      'FLEET START | '+(e.first??'N/A'), 'FLEET END | '+(e.last??'N/A'),
      'Stable sampled signatures are necessary evidence, not proof of equal workload, exact ROI or no between-sample changes. Compare actual start/end signatures and source expenses across windows.');
    lines.push('', 'NOTES: Global counters are authoritative for this window; hourly rates are extrapolations. Cloud sampling counts direct starter, normal and batch hack workers by host/PID and monotonic money counters, not parent loops. Presence samples show a worker is present, not that its current action is hack. Recent history is bounded; missed jobs and boundary effects remain possible. Zero sampled income is not proof of zero actual income. Stock net contribution estimates cash accounting plus liquidation-value change, not realized profit. No processes are modified.');
    const report=`STATUS: COMPLETED\n${header} | Finished: ${clock(b.time,a.time)}\n${lines.join('\n')}`;
    await ns.write('/BAF/income-last-completed.txt',report,'w');
    await ns.write(reportPath,report,'w');
    progress.done('Income measurement completed');
    moduleOutput(ns,'INCOME')(`COMPLETED | ${clock(b.time,a.time)} | ${duration(b.time-a.time)} | cat ${reportPath}`);
    } catch(e){progress.fail(e);await ns.write(reportPath,`STATUS: FAILED\n${header}\n${String(e)}`,'w');moduleOutput(ns,'INCOME')(`ERROR: ${String(e)}`);}
}
