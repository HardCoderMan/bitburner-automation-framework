import {waveLimit,launchBatchGroup,validBatchTiming,batchChildPids,batchTargetState} from '../../Core/Resources/batch-budget.js';
/** @param {NS} ns */
export async function main(ns) {
    const target = String(ns.args[0] ?? "n00dles");
    const worker = "Worker/Batch/batch-worker.js";
    const host = ns.getHostname();
    const GAP = 200;
    const configured = Number(ns.args[2] ?? 128);
    if (!Number.isSafeInteger(configured) || configured < 1 || configured > 128) { ns.tprint('BATCH: invalid or zero quota'); return; }
    const MAX_BATCHES = configured;
    const LEAD = 1000;
    const RAM_RESERVE = 0;
    const ram = ns.getScriptRam(worker, host);
    ns.disableLog("ALL");
    if (!(ram > 0) || !ns.serverExists(target) || !ns.hasRootAccess(target) || ns.getServerMaxMoney(target) <= 0) {
        ns.tprint("BATCH v2 ERROR: Invalid worker or target: " + target);
        return;
    }
    let id = 0;
    const free = () => {
        const max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host);
        return [max,used,ram].every(Number.isFinite)&&max>=used&&used>=0&&ram>0?Math.max(0,Math.floor((max-used-RAM_RESERVE)/ram)):0;
    };
    const launch = (action, threads, delay, batch) => Number.isSafeInteger(threads)&&threads>0&&Number.isFinite(delay)&&delay>=0?ns.run(worker, threads, target, action, Math.ceil(delay), ns.pid + ":" + batch, ++id):0;
    const group=(jobs,batch)=>launchBatchGroup(jobs,([action,threads,end,time])=>launch(action,threads,end-Date.now()-time,batch),pid=>ns.kill(pid));
    async function wait(pids) {
        while (pids.some(pid => ns.isRunning(pid))) await ns.sleep(100);
    }
    const snapshot=()=>batchTargetState(ns.getServerSecurityLevel(target),ns.getServerMinSecurityLevel(target),ns.getServerMoneyAvailable(target),ns.getServerMaxMoney(target));
    const ready=()=>snapshot()?.ready===true;
    async function prepare(state) {
        const cores = ns.getServer(host).cpuCores;
        const {sec,money,max}=state;
        if(!Number.isSafeInteger(cores)||cores<1){await ns.sleep(1000);return;}
        let action, need;
        if (sec > 0.000001) {
            action = "weaken";
            const effect=ns.weakenAnalyze(1,cores);
            if(!Number.isFinite(effect)||effect<=0){await ns.sleep(1000);return;}
            need = Math.ceil(sec / effect);
        } else if (money < max * 0.999999) {
            // Prepare with a grow/weaken pair so the next wave can start immediately.
            const available=free(), effect=ns.weakenAnalyze(1,cores);
            const required=Math.ceil(ns.growthAnalyze(target,max/Math.max(1,money),cores));
            if(!Number.isFinite(effect)||effect<=0||!Number.isFinite(required)||required<=0){await ns.sleep(1000);return;}
            let lo=0,hi=Math.min(available,Number.isFinite(required)?Math.max(1,required):available);
            const weakenFor=n=>{const gain=ns.growthAnalyzeSecurity(n,undefined,cores);return Number.isFinite(gain)&&gain>=0?Math.max(1,Math.ceil(gain/effect)):null;};
            while(lo<hi){const mid=Math.ceil((lo+hi)/2),w=weakenFor(mid);if(!Number.isSafeInteger(w)){await ns.sleep(1000);return;}if(mid+w<=available)lo=mid;else hi=mid-1;}
            if(lo>0&&effect>0){
                const w=weakenFor(lo);
                if(!Number.isSafeInteger(w)||lo+w>free()){await ns.sleep(1000);return;}
                const gt=ns.getGrowTime(target),wt=ns.getWeakenTime(target);
                if(!Number.isFinite(gt)||gt<=0||!Number.isFinite(wt)||wt<=0){await ns.sleep(1000);return;}
                const end=Date.now()+Math.max(gt,wt)+LEAD;
                const result=group([['grow',lo,end,gt],['weaken',w,end+GAP,wt]],'prep');
                if(result.complete)ns.print(`PREP grow/weaken | ${lo}/${w}`);
                else ns.print('PREP incomplete; draining started workers before retry');
                await wait(result.pids);
                if(!result.complete)await ns.sleep(1000);
                return;
            }
            action = "grow"; need=required;
        } else {await ns.sleep(1000);return;}
        if(!Number.isSafeInteger(need)||need<=0){await ns.sleep(1000);return;}
        const n = Math.min(free(), need);
        if (!Number.isFinite(n) || n < 1) { await ns.sleep(1000); return; }
        let pid=0;try{pid=launch(action,n,0,'prep');}catch{/* retry after delay */}
        if (pid) { ns.print("PREP " + action + " | " + n); await wait([pid]); }
        else await ns.sleep(1000);
    }
    function plan() {
        const capacity = free();
        const cores = ns.getServer(host).cpuCores;
        const fraction = ns.hackAnalyze(target);
        const chance = ns.hackAnalyzeChance(target);
        const ht = ns.getHackTime(target), gt = ns.getGrowTime(target), wt = ns.getWeakenTime(target);
        const effect = ns.weakenAnalyze(1, cores);
        if (![fraction,chance,effect].every(Number.isFinite)||!(fraction>0&&fraction<=1&&chance>0&&chance<=1&&effect>0)||!validBatchTiming(ht,gt,wt)) return null;
        // Launch the entire wave before its first completion, while security is stable.
        const launchWindow = Math.max(1, Math.floor((wt + LEAD - GAP) / (4 * GAP)));
        let best = null;
        const seen = new Set();
        for (const desired of [0.01,0.025,0.05,0.075,0.1,0.15,0.2,0.3,0.4,0.5,0.6,0.7,0.8]) {
            const h = Math.max(1, Math.floor(desired / fraction));
            if (seen.has(h)) continue;
            seen.add(h);
            const stolen = h * fraction;
            if (!(stolen > 0 && stolen < 0.9)) continue;
            const g = Math.ceil(ns.growthAnalyze(target, 1 / (1 - stolen), cores)) + 1;
            const w1 = Math.max(1, Math.ceil(ns.hackAnalyzeSecurity(h) / effect));
            const w2 = Math.max(1, Math.ceil(ns.growthAnalyzeSecurity(g, undefined, cores) / effect));
            const required = h + g + w1 + w2;
            if (![h,g,w1,w2,required].every(n=>Number.isSafeInteger(n)&&n>0)||required>capacity)continue;
            const count = waveLimit(MAX_BATCHES, launchWindow, capacity, required);
            if (count < 1) continue;
            const duration = wt + LEAD + (count - 1) * GAP * 4 + 3 * GAP;
            const score = ns.getServerMaxMoney(target) * stolen * chance * count / (duration / 1000);
            if(Number.isFinite(score)&&score>0&&(!best||score>best.score))best={h,g,w1,w2,count,required,stolen,score,ht,gt,wt};
        }
        return best;
    }
    ns.print("BATCH LOOP v2 | " + host + " -> " + target);
    while (true) {
        // A restarted parent must not overlap surviving children from an older
        // parent on this host and target. Wait, never kill unknown processes.
        const existing=batchChildPids(ns.ps(host),target);
        if(existing.length){ns.print('WAIT: existing batch children for '+target);await wait(existing);await ns.sleep(100);continue;}
        const state=snapshot();
        if(!state){ns.print('WAIT: invalid target snapshot | '+target);await ns.sleep(2000);continue;}
        if (!state.ready) { await prepare(state); continue; }
        const p = plan();
        if (!p) { ns.print("WAIT: no feasible batch | " + target); await ns.sleep(2000); continue; }
        const start = Date.now();
        const first = start + p.wt + LEAD;
        const all = [];
        let count = 0;
        for (let i = 0; i < p.count; i++) {
            // Avoid launching a new batch after any hack can have completed.
            if (Date.now() >= first - GAP || free() < p.required || !ready()) break;
            const jobs = [["hack",p.h,p.ht],["weaken",p.w1,p.wt],["grow",p.g,p.gt],["weaken",p.w2,p.wt]].map(([action,n,time],j)=>[action,n,first+(i*4+j)*GAP,time]);
            const batch=group(jobs,i);
            all.push(...batch.pids);
            if(!batch.complete){ns.print('HWGW incomplete; draining started workers before retry');break;}
            count++;
        }
        ns.print("HWGW | " + target + " | batches " + count + "/" + p.count + " | threads " + count * p.required + " | steal " + (p.stolen*100).toFixed(1) + "% | estimated $/s " + ns.format.number(p.score));
        await wait(all);
        await ns.sleep(count ? 100 : 1000);
    }
}