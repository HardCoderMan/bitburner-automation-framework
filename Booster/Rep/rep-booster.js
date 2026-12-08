import {availableWorkerThreads} from '../../Core/Resources/resources.js';
import {commandReserve} from '../../Core/Resources/command-reserve.js';
import {loadConfig} from '../../Core/Config/config.js';
import {managedFullReady,suspendIncome} from '../../Core/Resources/engine.js';
import {timing} from '../../Core/Time/time.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {isLocked} from '../../Core/State/state.js';
/** REP Booster v2.1 | Bitburner 3.0.2 | @param {NS} ns */
export async function main(ns) {
    if(ns.args.includes('--check')) {moduleOutput(ns,'REP')('BAF BOOSTER CHECK: adaptive pilot; no workers started');return;}
    ns.disableLog('ALL');
    const flags = ns.flags([['mode','adaptive'],['stop',false],['restore',false],['home-reserve',128],['min-gain',5],['trial-seconds',120]]);
    const SELF = ns.getScriptName();
    const SHARE = 'Worker/Share/share-ram.js', TAG = 'rep-booster';
    const STATE = '/BAF/rep-booster-state.txt', STOP = '/BAF/rep-booster-stop.txt';
    const MANAGERS = ['scheduler.js','cloud-batch-manager.js','startup.js'];
    const WORKERS = new Set(['worker.js','batch-loop.js','batch-worker.js','Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js']);
    const active = () => ns.ps('home').some(p => p.filename === SELF && p.pid !== ns.pid);
    if (ns.getHostname() !== 'home') { moduleOutput(ns,'REP')('ERROR: Run on home.'); return; }
    if (flags.stop) {
        if (active()) { await ns.write(STOP,'stop','w'); moduleOutput(ns,'REP')('Graceful stop requested.'); }
        else moduleOutput(ns,'REP')('No active booster. Use --restore if recovery is needed.');
        return;
    }
    if (active()) { moduleOutput(ns,'REP')('ERROR: Booster already running.'); return; }
    const discover = () => {
        const found = new Set(['home']), queue = ['home'];
        for (let i=0;i<queue.length;i++) for (const next of ns.scan(queue[i])) {
            if (!found.has(next)) { found.add(next); queue.push(next); }
        }
        for (const host of ns.cloud.getServerNames()) found.add(host);
        return [...found].filter(h => ns.hasRootAccess(h));
    };
    const ownShares = host => ns.ps(host).filter(p => p.filename.replace(/^\//,'') === SHARE && p.args[0] === TAG);
    let saved = null;
    if (ns.fileExists(STATE,'home')) {
        try { saved = JSON.parse(ns.read(STATE)); if (!Array.isArray(saved.managers)) throw Error('invalid state'); }
        catch { moduleOutput(ns,'REP')('ERROR: Invalid recovery file. Inspect '+STATE); return; }
    }
    async function restore() {
        let failed = false;
        for (const host of discover()) for (const p of ownShares(host)) if(ns.isRunning(p.pid)&&!ns.kill(p.pid))failed=true;
        for (const name of MANAGERS) for (const p of (saved?.managers ?? []).filter(p => p.filename === name)) {
            if (ns.ps('home').some(x => x.filename === name && JSON.stringify(x.args) === JSON.stringify(p.args))) continue;
            const pid = ns.exec(name,'home',p.threads,...p.args);
            if (!pid) { failed = true; moduleOutput(ns,'REP')('RESTORE FAILED: '+name); }
            else moduleOutput(ns,'REP')('RESTORED: '+name);
        }
        if (!failed) { ns.rm(STATE,'home'); ns.rm(STOP,'home'); }
        else moduleOutput(ns,'REP')('Recovery file retained. Retry --restore.');
    }
    if (flags.restore) { await restore(); return; }
    if (saved) { moduleOutput(ns,'REP')('Previous session needs recovery: run '+SELF+' --restore'); return; }
    if (!flags.stop && !flags.restore && !flags.status && isLocked(ns,'augmentation-lock')) {moduleOutput(ns,'REP')('BLOCKED: augmentation preparation active');return;}
    if (!flags.stop && !flags.restore && !flags.status && String(flags.mode)==='full' && !managedFullReady(ns)) {moduleOutput(ns,'REP')('BLOCKED: full mode requires managed BAF Supervisor');return;}
    if (!flags.stop && !flags.restore && (ns.fileExists('rep-booster-state.txt','home') || ns.fileExists('xp-booster-state.txt','home') || ns.ps('home').some(p=>['rep-booster.js','hacker-booster.js'].includes(p.filename)))) {moduleOutput(ns,'REP')('BLOCKED: legacy booster or recovery');return;}
    const minutes = Number(flags._[0] ?? 30), mode = String(flags.mode);
    const config=loadConfig(ns);
    const reserve = Math.max(Number(flags['home-reserve']),config.resources.homeReserveGb);
    const ram = ns.getScriptRam(SHARE,'home');
    if (!Number.isFinite(minutes) || minutes <= 0 || !Number.isFinite(reserve) || reserve < 0 || !['adaptive','full'].includes(mode) || ram <= 0) {
        moduleOutput(ns,'REP')('ERROR: Invalid settings or missing share-ram.js.'); return;
    }
    const minGain = Number(flags['min-gain']);
    const trialSeconds = Number(flags['trial-seconds']);
    if (!Number.isFinite(minGain) || minGain < 0 || !Number.isFinite(trialSeconds) || trialSeconds < 60) {
        moduleOutput(ns,'REP')('ERROR: min-gain >= 0; trial-seconds >= 60'); return;
    }
    if (ns.ps('home').some(p => ['hacker-booster.js','Booster/Hacker/hacker-booster.js'].includes(p.filename.replace(/^\//,''))) || ns.fileExists('/BAF/xp-booster-state.txt','home')) {
        moduleOutput(ns,'REP')('ERROR: XP booster active or recovery pending.'); return;
    }
    async function samplePower(seconds) {
        const values = [];
        for (let i=0;i<seconds/2;i++) {
            if (ns.fileExists(STOP,'home')) return null;
            values.push(ns.getSharePower());
            await ns.sleep(2000);
        }
        return values.reduce((a,b)=>a+b,0)/values.length;
    }
    // Persist before stopping anything. Stock, Hacknet, contracts and home-share stay active.
    saved = {mode, managers: mode === 'full' ? ns.ps('home').filter(p => MANAGERS.includes(p.filename)).map(p => ({filename:p.filename,args:p.args,threads:p.threads})) : []};
    ns.rm(STOP,'home');
    await ns.write(STATE,JSON.stringify(saved),'w');
    try {
        // Measure existing share (including home-share) before changing resources.
        const baseline = await samplePower(20);
        if (!(baseline > 0) || ns.fileExists(STOP,'home')) return;
        const started = Date.now();
        const deadline = started+minutes*60000;
        let samples = [], nextReview = started + trialSeconds*1000;
        moduleOutput(ns,'REP')(`BASELINE | Share x${baseline.toFixed(5)} | Minimum gain ${minGain}%`);
        if (mode === 'full') {
            suspendIncome(ns,discover());
        }
        moduleOutput(ns,'REP')(`REP BOOSTER v2.1 | ${mode.toUpperCase()} | ${timing(started,minutes*60000)}`);
        while (Date.now()<deadline && !ns.fileExists(STOP,'home')) {
            let total=0, usedHosts=0;
            for (const host of discover()) {
                if(mode==='adaptive'&&ns.cloud.getServerNames().includes(host))continue;
                
                // Adaptive deliberately avoids hosts with active money workers or loops.
                const processes = ns.ps(host), existing = ownShares(host);
                const old = existing.reduce((n,p)=>n+p.threads,0);
                const homeReserve = host === 'home' ? Math.max(reserve,commandReserve(ns,config.resources.homeReserveGb)) : 0;
                const busy = mode === 'adaptive' && processes.some(p=>WORKERS.has(p.filename));
                const desired = busy ? 0 : Math.max(0,Math.floor((ns.getServerMaxRam(host)-ns.getServerUsedRam(host)+old*ram-homeReserve)/ram));
                if (existing.length===1 && old===desired) { total+=old; usedHosts++; continue; }
                for (const p of existing) ns.kill(p.pid);
                if (!desired) continue;
                if (host!=='home' && !(await ns.scp(SHARE,host,'home'))) continue;
                const threads=Math.min(desired,availableWorkerThreads(ns,host,ram,homeReserve));
                if (threads>0 && ns.exec(SHARE,host,threads,TAG)>0) { total+=threads; usedHosts++; }
            }
            const power = ns.getSharePower();
            const gain = 100*(power/baseline-1);
            // Ignore startup transients; average the most recent 60 seconds.
            if (Date.now()-started >= 30_000) samples.push({time:Date.now(),gain});
            samples = samples.filter(x=>Date.now()-x.time<=60_000);
            const mean = samples.length ? samples.reduce((a,x)=>a+x.gain,0)/samples.length : gain;
            moduleOutput(ns,'REP','log')(`SHARE x${power.toFixed(5)} | Gain ${gain.toFixed(2)}% | Mean ${mean.toFixed(2)}%`);
            if (Date.now() >= nextReview && samples.length >= 3) {
                if (mean < minGain) {
                    moduleOutput(ns,'REP')(`AUTO STOP | Gain ${mean.toFixed(2)}% < ${minGain}% | Restoring managers`);
                    break;
                }
                nextReview = Date.now()+60_000;
            }
            moduleOutput(ns,'REP','log')(`BOOST | ${mode} | Hosts ${usedHosts} | Extra threads ${total} | Remaining ${Math.max(0,Math.ceil((deadline-Date.now())/60000))}m`);
            await ns.sleep(Math.min(10000,Math.max(1,deadline-Date.now())));
        }
    } finally { await restore(); }
    moduleOutput(ns,'REP')('REP BOOSTER v2.1 COMPLETE');
}
