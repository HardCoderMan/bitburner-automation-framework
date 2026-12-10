import {remoteRamAvailableToScheduler} from '../../Core/Resources/remote-ram-lease.js';
import {starterCloudHostAllowed} from '../../Core/Resources/cloud-starter.js';
import {fullSession,xpTargetReservation,incomeTargetAllowed,SCHEDULER_TARGETS} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {pilotAllowed} from '../pilot-guard.js';
import {isLocked} from '../../Core/State/state.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';
import {workerThreads,replacementCapacity} from '../../Core/Resources/resources.js';

// Existing scheduler ownership convention: exactly [target, version 7].
// Only the exact bootstrap protocol may additionally be adopted during managed handoff.
// Other invocations of the same script are not safe to reclaim.
const isSchedulerWorker=(p,script,version)=>p.filename.replace(/^\//,'')===script &&
    p.args?.length===2 && typeof p.args[0]==='string' && p.args[1]===version;
const isBootstrapWorker=(p,script)=>script==='Worker/Hacking/worker.js'&&p.filename.replace(/^\//,'')===script&&p.args?.length===2&&p.args[0]==='n00dles'&&p.args[1]==='bootstrap';
const sameIdentity=(a,b)=>a.pid===b.pid&&a.threads===b.threads&&a.filename.replace(/^\//,'')===b.filename.replace(/^\//,'')&&JSON.stringify(a.args)===JSON.stringify(b.args);

export async function reconcileSchedulerHost(ns,{host,script,version,targets,preferredTarget,ramCost,reserve=0,allowed,adoptBootstrap=false}){
    const inspect=()=>{
        if(!allowed(host))return {status:'blocked'};
        const workers=ns.ps(host).filter(p=>p.filename.replace(/^\//,'')===script);
        if(workers.some(p=>!isSchedulerWorker(p,script,version)&&!(adoptBootstrap&&isBootstrapWorker(p,script))))return {status:'foreign-worker'};
        const own=workers;
        if(own.some(p=>!Number.isSafeInteger(p.pid)||p.pid<=0||!Number.isSafeInteger(p.threads)||p.threads<=0)||new Set(own.map(p=>p.pid)).size!==own.length)return {status:'invalid-ram'};
        const target=own.find(p=>targets.includes(p.args[0]))?.args[0]??preferredTarget;
        if(!targets.includes(target))return {status:'blocked'};
        const max=ns.getServerMaxRam(host),used=ns.getServerUsedRam(host);
        const ownRam=own.reduce((sum,p)=>sum+p.threads*ns.getScriptRam(p.filename,host),0);
        const capacity=replacementCapacity(max,used,ownRam,reserve);
        if(capacity===null||!Number.isFinite(ramCost)||ramCost<=0)return {status:'invalid-ram'};
        const desired=Math.floor(capacity/ramCost);
        if(own.length===1&&isSchedulerWorker(own[0],script,version)&&own[0].args[0]===target&&own[0].threads===desired)return {status:'running'};
        if(desired<1)return {status:'no-capacity'};
        return {status:'replace',own,target};
    };
    let plan=inspect();
    if(plan.status!=='replace')return plan;
    // Stage the worker before touching running processes. A failed copy must
    // not create a needless income outage.
    if(host!=='home'&&!await ns.scp(script,host,'home'))return {status:'copy-failed'};
    plan=inspect(); // ownership, safety locks, target and capacity can change while copying
    if(plan.status!=='replace')return plan;
    const remoteRam=ns.getScriptRam(script,host);
    if(!Number.isFinite(remoteRam)||remoteRam<=0||remoteRam!==ramCost)return {status:'invalid-ram'};
    const remaining=[...plan.own];
    for(const p of plan.own){
        const current=ns.ps(host).filter(x=>x.filename.replace(/^\//,'')===script);
        if(!allowed(host)||current.length!==remaining.length||!remaining.every(old=>current.filter(x=>sameIdentity(old,x)).length===1))return {status:'blocked'};
        if(!ns.kill(p.pid)||ns.ps(host).some(x=>x.pid===p.pid))return {status:'stop-failed'};
        remaining.shift();
    }
    const canLaunch=()=>allowed(host)&&!ns.ps(host).some(p=>p.filename.replace(/^\//,'')===script)&&ns.getScriptRam(script,host)===remoteRam;
    if(!canLaunch())return {status:'blocked'};
    const threads=workerThreads(ns.getServerMaxRam(host),ns.getServerUsedRam(host),remoteRam,reserve);
    if(threads<1)return {status:'no-capacity'};
    let pid=0;
    try{pid=ns.exec(script,host,threads,plan.target,version);}catch{/* attempt bounded restoration below */}
    if(pid>0)return {status:'started',pid,threads,target:plan.target};
    // Restore at most one previously observed exact worker, with its original
    // target/protocol and no more than its original threads or current capacity.
    // Never override a fresh lease, safety lock, new worker, or changed quote.
    const prior=plan.own.length===1?plan.own[0]:null;
    const bootstrap=prior&&adoptBootstrap&&isBootstrapWorker(prior,script);
    if(prior&&(bootstrap||isSchedulerWorker(prior,script,version))&&targets.includes(prior.args[0])&&canLaunch()){
        const restoreThreads=Math.min(prior.threads,workerThreads(ns.getServerMaxRam(host),ns.getServerUsedRam(host),remoteRam,reserve));
        if(restoreThreads>0){
            let restored=0;try{restored=ns.exec(script,host,restoreThreads,...prior.args);}catch{/* no additional launch */}
            if(restored>0)return {status:bootstrap?'bootstrap-restored':'scheduler-restored',pid:restored,threads:restoreThreads,target:prior.args[0]};
        }
    }
    return {status:'launch-failed'};
}

/** @param {NS} ns */
export async function main(ns) {
    const check = ns.args.includes('--check');
    if (ns.getHostname() !== 'home') return;
    const log = createLogger(ns, 'HACKING', {...loadConfig(ns).logger,output:'terminal'});
    const WORKER = "Worker/Hacking/worker.js";
    const INTERVAL = 30000;
    const HOME_RESERVE = 256;
    const VERSION = 7;

    // Küçük network sunucuları bu hedeflerde çalışacak.
    // Cloud yöneticisi bu hedefleri kullanmayacak.
    const TARGET_POOL = SCHEDULER_TARGETS;

    ns.disableLog("ALL");

    function discover() {
        const visited = new Set(["home"]);
        const queue = ["home"];

        while (queue.length > 0) {
            const host = queue.shift();

            for (const next of ns.scan(host)) {
                if (!visited.has(next)) {
                    visited.add(next);
                    queue.push(next);
                }
            }
        }

        return [...visited];
    }

    function getTargets() {
        const level = ns.getHackingLevel();

        const eligible = TARGET_POOL.filter(host =>
            incomeTargetAllowed(ns,host) &&
            ns.serverExists(host) &&
            ns.hasRootAccess(host) &&
            ns.getServerRequiredHackingLevel(host) <= level &&
            ns.getServerMaxMoney(host) > 0
        );
        if(eligible.length)return eligible;
        return ["n00dles"].filter(host=>incomeTargetAllowed(ns,host)&&ns.serverExists(host)&&ns.hasRootAccess(host)&&ns.getServerRequiredHackingLevel(host)<=level&&ns.getServerMaxMoney(host)>0);
    }

    function getWorkers(servers, ramCost) {
        const purchased = new Set(
            ns.cloud.getServerNames()
        );

        return servers
            .filter(host =>
                host !== "home" &&
                (!purchased.has(host)||starterCloudHostAllowed(ns.ps('home'),ns.ps(host))) &&
                ns.hasRootAccess(host) &&
                ns.getServerMaxRam(host) >= ramCost
            )
            .sort((a, b) =>
                a.localeCompare(b)
            );
    }

    while (true) {
        const servers = discover();

        // Root acquisition belongs to Root Manager.

        const targets = getTargets();

        const ramCost = ns.getScriptRam(
            WORKER,
            "home"
        );

        if (!targets.length || ramCost <= 0) {
            if(check){log.warn("Read-only: no targets or worker missing");return;}
            ns.print("WAITING: No valid targets or worker RAM.");
            await ns.sleep(INTERVAL);
            continue;
        }

        const workers = getWorkers(servers, ramCost);

        if(check){log.info(`Read-only: ${workers.length} worker hosts, ${targets.length} targets; no changes`);return;}
        if (fullSession(ns)||maintenanceActive(ns.ps('home'))||!pilotAllowed(ns,['scheduler.js','cloud-batch-manager.js','rep-booster.js','hacker-booster.js']) || isLocked(ns,'augmentation-lock') || isLocked(ns,'rep-booster-lock') || isLocked(ns,'xp-booster-lock')) {log.warn('Legacy system or safety lock active');return;}
        if (discover().some(h=>ns.hasRootAccess(h)&&ns.ps(h).some(p=>['worker.js','batch-loop.js','batch-worker.js','xp-worker.js'].includes(p.filename.replace(/^\//,''))))) {log.warn('Legacy workers still active; migration blocked');return;}
        let running = 0;
        let failed = 0;

        for (let i = 0; i < workers.length; i++) {
            const host = workers[i];

            const result = await reconcileSchedulerHost(ns,{
                host,script:WORKER,version:VERSION,targets,preferredTarget:targets[i % targets.length],
                adoptBootstrap:ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'))&&!ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='Core/Bootstrap/bootstrap.js'),
                ramCost,reserve:host==="home"?HOME_RESERVE:0,
                allowed:h=>ns.serverExists(h)&&ns.hasRootAccess(h)&&remoteRamAvailableToScheduler(ns,h)&&
                    (!ns.cloud.getServerNames().includes(h)||starterCloudHostAllowed(ns.ps('home'),ns.ps(h)))&&
                    xpTargetReservation(ns).ok&&targets.every(t=>incomeTargetAllowed(ns,t))&&
                    pilotAllowed(ns,['scheduler.js','cloud-batch-manager.js','rep-booster.js','hacker-booster.js'])&&
                    !fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k))
            });
            if(['running','started','scheduler-restored','bootstrap-restored'].includes(result.status)){
                running++;
                if(result.status==='started')ns.print(`WORKER: ${host} -> ${result.target} | ${result.threads} threads`);
                else if(result.status.endsWith('-restored'))ns.print(`RECOVERY: ${host} | ${result.status} | ${result.threads} threads`);
            }else if(!['blocked','no-capacity','foreign-worker'].includes(result.status)){
                failed++;
                ns.print(`FAILED: ${host} | ${result.status}`);
            }
        }

        ns.print(
            `SCHEDULER | ` +
            `Level: ${ns.getHackingLevel()} | ` +
            `Workers: ${running}/${workers.length} | ` +
            `Failed: ${failed} | ` +
            `Targets: ${targets.join(", ")}`
        );

        await ns.sleep(INTERVAL);
    }
}