import {availableWorkerThreads,replacementCapacity} from '../../Core/Resources/resources.js';
import {commandReserve} from '../../Core/Resources/command-reserve.js';
import {loadConfig} from '../../Core/Config/config.js';
import {managedFullReady,suspendIncome,persistBoosterSession,boosterHostEligible,incomeWorkerPresent,preflightBoosterRecovery,boosterReport,writeBoosterReport,repBenefit,boosterRecoveryIdentity} from '../../Core/Resources/engine.js';
import {timing} from '../../Core/Time/time.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {isLocked} from '../../Core/State/state.js';

// Keep current REP workers until a replacement has been staged and revalidated.
export async function reconcileRepHost(ns,{host,script,tag,mode,ram,reserve,allowed}){
 const owns=p=>p.filename.replace(/^\//,'')===script&&p.args?.length===1&&p.args[0]===tag;
 const inspect=()=>{
  if(!allowed(host))return {status:'blocked',threads:0};
  const ps=ns.ps(host),own=ps.filter(owns),old=own.reduce((n,p)=>n+p.threads,0);
  if(own.some(p=>!Number.isSafeInteger(p.pid)||p.pid<=0||!Number.isSafeInteger(p.threads)||p.threads<=0)||new Set(own.map(p=>p.pid)).size!==own.length)return {status:'invalid-ram',threads:old};
  const max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host);
  const oldRam=own.reduce((n,p)=>n+p.threads*ns.getScriptRam(p.filename,host),0);
  const capacity=replacementCapacity(max,used,oldRam,reserve);
  if(capacity===null||!Number.isFinite(ram)||ram<=0)return {status:'invalid-ram',threads:old};
  const desired=mode==='adaptive'&&incomeWorkerPresent(ps)?0:Math.floor(capacity/ram);
  return {status:own.length===1&&old===desired?'running':'adjust',threads:old,own,desired};
 };
 let plan=inspect();
 if(plan.status!=='adjust')return plan;
 if(plan.desired>0&&host!=='home'){
  if(!await ns.scp(script,host,'home'))return {status:'copy-failed',threads:plan.threads};
  plan=inspect();
  if(plan.status!=='adjust')return plan;
 }
 if(plan.desired>0&&ns.getScriptRam(script,host)!==ram)return {status:'invalid-ram',threads:plan.threads};
 for(const p of plan.own){
  const live=ns.ps(host).filter(x=>x.pid===p.pid);
  if(!allowed(host)||live.length!==1||!owns(live[0])||live[0].threads!==p.threads||!ns.kill(p.pid)||ns.ps(host).some(x=>x.pid===p.pid))return {status:'stop-failed',threads:ns.ps(host).filter(owns).reduce((n,p)=>n+p.threads,0)};
 }
 if(!plan.desired)return {status:'idle',threads:0};
 const current=ns.ps(host);
 if(!allowed(host)||current.some(owns)||(mode==='adaptive'&&incomeWorkerPresent(current)))return {status:'blocked',threads:0};
 const n=Math.min(plan.desired,availableWorkerThreads(ns,host,ram,reserve));
 if(n<1)return {status:'no-capacity',threads:0};
 return ns.exec(script,host,n,tag)>0?{status:'started',threads:n}:{status:'launch-failed',threads:0};
}
/** REP Booster v2.1 | Bitburner 3.0.2 | @param {NS} ns */
export async function main(ns) {
    if(ns.args.includes('--check')) {moduleOutput(ns,'REP')('BAF BOOSTER CHECK: adaptive pilot; no workers started');return;}
    ns.disableLog('ALL');
    const flags = ns.flags([['mode','adaptive'],['stop',false],['restore',false],['home-reserve',128],['min-gain',5],['trial-seconds',120]]);
    const SELF = ns.getScriptName();
    const SHARE = 'Worker/Share/share-ram.js', TAG = 'rep-booster';
    const STATE = '/BAF/rep-booster-state.txt', STOP = '/BAF/rep-booster-stop.txt';
    const MANAGERS = ['scheduler.js','cloud-batch-manager.js','startup.js'];
    const active = () => ns.ps('home').some(p => p.filename.replace(/^\//,'') === SELF.replace(/^\//,'') && p.pid !== ns.pid && !p.args.some(a=>['--stop','--restore','--check'].includes(a)));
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
    const ownShares = host => ns.ps(host).filter(p => p.filename.replace(/^\//,'') === SHARE && p.args.length===1 && p.args[0] === TAG);
    let saved = null;
    if (ns.fileExists(STATE,'home')) {
        try { saved = JSON.parse(ns.read(STATE)); if (!Array.isArray(saved.managers)) throw Error('invalid state'); }
        catch { moduleOutput(ns,'REP')('ERROR: Invalid recovery file. Inspect '+STATE); return; }
    }
    async function restore() {
        let plan=[];
        if(ns.fileExists(STATE,'home')){
            try{plan=preflightBoosterRecovery(ns,JSON.parse(ns.read(STATE)),'rep');}
            catch(e){moduleOutput(ns,'REP')('ERROR: Recovery retained: '+String(e));return false;}
        }
        for (const host of discover()) for (const p of ownShares(host)) if(ns.isRunning(p.pid)&&!ns.kill(p.pid)){
            moduleOutput(ns,'REP')('Recovery retained: worker stop failed');return false;
        }
        let failed=false;
        for (const p of plan) {
            if (ns.ps('home').some(x => (x.filename.startsWith('/')?x.filename.slice(1):x.filename) === p.filename && JSON.stringify(x.args) === JSON.stringify(p.args))) continue;
            const pid = ns.exec(p.filename,'home',p.threads,...p.args);
            if (!pid) { failed = true; moduleOutput(ns,'REP')('RESTORE FAILED: '+p.filename); }
            else moduleOutput(ns,'REP')('RESTORED: '+p.filename);
        }
        if (!failed) { ns.rm(STATE,'home'); ns.rm(STOP,'home'); failed=ns.fileExists(STATE,'home')||ns.fileExists(STOP,'home'); }
        if(failed)moduleOutput(ns,'REP')('ERROR: Recovery file retained. Retry --restore.');
        return !failed;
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
            if (ns.fileExists(STOP,'home') || isLocked(ns,'augmentation-lock')) return null;
            values.push(ns.getSharePower());
            await ns.sleep(2000);
        }
        return values.reduce((a,b)=>a+b,0)/values.length;
    }
    // Persist before stopping anything. Stock, Hacknet, contracts and home-share stay active.
    saved = {mode, managers: mode === 'full' ? ns.ps('home').filter(p => MANAGERS.includes(p.filename)).map(p => ({filename:p.filename,args:p.args,threads:p.threads})) : []};
    ns.rm(STOP,'home');
    await persistBoosterSession(ns,STATE,{...saved,automaticRecovery:boosterRecoveryIdentity(ns)});
    let measurement=null, restored=false;
    try {
        // Measure existing share (including home-share) before changing resources.
        const baseline = await samplePower(20);
        if (!(baseline > 0) || ns.fileExists(STOP,'home') || isLocked(ns,'augmentation-lock')) return;
        const started = Date.now();
        const deadline = started+minutes*60000;
        let samples = [], nextReview = started + trialSeconds*1000;
        measurement={started,baseline,samples};
        moduleOutput(ns,'REP')(`BASELINE | Share x${baseline.toFixed(5)} | Minimum gain ${minGain}%`);
        if (mode === 'full') {
            suspendIncome(ns,discover());
        }
        moduleOutput(ns,'REP')(`REP BOOSTER v2.1 | ${mode.toUpperCase()} | ${timing(started,minutes*60000)}`);
        while (Date.now()<deadline && !ns.fileExists(STOP,'home') && !isLocked(ns,'augmentation-lock')) {
            let total=0, usedHosts=0;
            for (const host of discover()) {
                const homeReserve=host==='home'?Math.max(reserve,commandReserve(ns,config.resources.homeReserveGb)):0;
                const result=await reconcileRepHost(ns,{host,script:SHARE,tag:TAG,mode,ram,reserve:homeReserve,
                    allowed:h=>boosterHostEligible(ns,h,mode)&&!ns.fileExists(STOP,'home')&&!isLocked(ns,'augmentation-lock')});
                if(result.threads>0){total+=result.threads;usedHosts++;}
                if(['copy-failed','stop-failed','launch-failed','invalid-ram'].includes(result.status))
                    moduleOutput(ns,'REP','log')('Worker '+host+': '+result.status);
            }
            const power = ns.getSharePower();
            const gain = 100*(power/baseline-1);
            // Ignore startup transients; average the most recent 60 seconds.
            if (Date.now()-started >= 30_000) samples.push({time:Date.now(),gain});
            samples = samples.filter(x=>Date.now()-x.time<=60_000);measurement.samples=samples;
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
    } finally {
        const ended=Date.now();
        restored=await restore();
        if(measurement)try{await writeBoosterReport(ns,boosterReport('rep',mode,measurement.started,ended,restored,repBenefit(measurement.baseline,measurement.samples)));moduleOutput(ns,'REP')('Report: /BAF/rep-booster-report.txt');}catch(e){moduleOutput(ns,'REP')('ERROR: Report unavailable: '+String(e));}
    }
    moduleOutput(ns,'REP')(restored?'REP BOOSTER v2.1 COMPLETE':'ERROR: REP recovery incomplete; use --restore');
}
