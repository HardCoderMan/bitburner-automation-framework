import {advancedEntry,sameManagerEntry} from '../Resources/advanced-entrypoints.js';
import {RUNTIME_KEY,createIncomeWatch,createTickGuard,createScheduleCheckpoint} from './runtime-recovery.js';
import {chooseModulePlacement,moduleFallback,remoteBrokerPath,REMOTE_ADVICE_JOB} from '../Resources/module-placement.js';
import {investmentBuyer,investmentBusy} from '../Resources/investment-admission.js';
import {admissionOrder,periodicBurstLimit,agedShareOrder} from '../Resources/admission-order.js';
import {ADMISSION_KEY,createAdmissionReporter} from './admission-status.js';
import {createRecoveryPolicy,legacyConflict,maintenanceActive} from './recovery-policy.js';
import {replacementCapacity} from '../Resources/resources.js';
import {controlPlaneReserve,commandReserve} from '../Resources/command-reserve.js';
import {fullSession,createOrphanRecovery} from '../Resources/engine.js';
import { loadConfig } from '../Config/config.js';
import { createLogger } from '../Logger/logger.js';
import { collectAutomationCapabilities } from '../Capabilities/capabilities.js';
import { createRegistry } from '../Registry/registry.js';
import { MODULES } from '../Registry/modules.js';
import { createResourceCoordinator } from '../Resources/coordinator.js';
import { readState, writeState, isLocked } from '../State/state.js';
import {WATCHDOG_MIN_RAM} from './watchdog.js';
import {TELEMETRY_MIN_RAM} from '../Telemetry/policy.js';
export const SUPERVISOR_VERSION = '1.0.0';
export const STATE_KEY = 'supervisor';
const same = (p,m) => p.filename.replace(/^\//,'') === m.script && JSON.stringify(p.args) === JSON.stringify(m.args);
/** Reclaim only the dedicated opportunistic BAF home share worker, never
 * manual jobs or booster workers. Do not interrupt it if the request cannot fit. */
export function reclaimHomeShare(ns,required,reserve){
 const max=ns.getServerMaxRam('home'),used=ns.getServerUsedRam('home');
 if(![max,used,required,reserve].every(Number.isFinite)||max<0||used<0||used>max+0.001||required<=0||reserve<0)return false;
 if(max-used-reserve>=required)return true;
 const idleShareScript='Worker/Share/share-ram.js';
 const workers=ns.ps('home').filter(p=>p.filename.replace(/^\//,'')===idleShareScript&&p.args?.length===1&&p.args[0]==='baf-home-share');
 const ram=ns.getScriptRam(idleShareScript,'home');
 if(!Number.isFinite(ram)||ram<=0||workers.some(p=>!Number.isSafeInteger(p.threads)||p.threads<1||!Number.isSafeInteger(p.pid)||p.pid<1)||new Set(workers.map(p=>p.pid)).size!==workers.length)return false;
 const capacity=replacementCapacity(max,used,workers.reduce((sum,p)=>sum+p.threads*ram,0),reserve);
 if(capacity===null||capacity<required)return false;
 const available=()=>replacementCapacity(max,ns.getServerUsedRam('home'),0,reserve);
 for(const p of workers){
  const free=available();if(free===null)return false;if(free>=required)return true;
  const current=ns.ps('home').find(x=>x.pid===p.pid);
  if(!current||current.filename.replace(/^\//,'')!==idleShareScript||current.threads!==p.threads||current.args?.length!==1||current.args[0]!=='baf-home-share')return false;
  if(!ns.kill(p.pid)||ns.ps('home').some(x=>x.pid===p.pid))return false;
 }
 const free=available();return free!==null&&free>=required;
}
// These cooperating jobs share player-work / terminal admission. A skipped
// manager must not consume its periodic interval merely because exec succeeded.
export function playerWorkPeerBusy(id,modules,processes){
 const peers=['faction','faction-join','backdoor','program-create'];
 if(!peers.includes(id))return false;
 return modules.some(m=>m.id!==id&&peers.includes(m.id)&&processes.some(p=>sameManagerEntry(m.script,p.filename)));
}
export function createSupervisor(ns, registry, {clock = Date.now, coordinator = createResourceCoordinator({clock}), initial = {}, retryInitial = {}} = {}) {
    const history = new Map(Object.entries(initial));
    let waitingSince=new Map(),queued=[];
    const recovery=createRecoveryPolicy({clock,initial:retryInitial});
    function snapshot() { return Object.fromEntries(history); }
    function tick(config, capabilities, {paused = false, enabled = {}, managedAdmission=false} = {}) {
        const events = [], now = clock(), modules = registry.list();
        const processes = ns.ps('home');
        const activeIds = modules.filter(m => processes.some(p => same(p,m))).map(m=>m.id);
        // A process disappearing is not proof of successful completion.
        // Periodic dependencies are therefore not marked completed automatically.
        const plan = registry.plan(capabilities,{enabled,activeIds,completedIds:[],availableScripts:modules.filter(m=>ns.fileExists(advancedEntry(m.script,m.args),'home')).map(m=>m.script)});
        const nextWaiting=new Map(),nextQueue=[],markWaiting=(id,reason='ram')=>{const since=waitingSince.get(id)??now;nextWaiting.set(id,since);nextQueue.push({id,reason,since});};
        const burstLimit=managedAdmission?periodicBurstLimit(ns.getServerMaxRam('home')):Infinity;
        let periodicStarted=0,investmentStarted=false;
        for (const item of managedAdmission?agedShareOrder(admissionOrder(plan,waitingSince),waitingSince,now):plan) {
            const m = item.module;
            if (m.kind === "service"){const matching=processes.filter(p=>same(p,m));recovery.observe(m.id,matching.length===1?(matching[0].pid??true):false);}
            if (paused || maintenanceActive(processes) || !item.autoStart || (!recovery.canStart(m.id))) continue;
            // Do not launch another instance even if it has different arguments.
            if (ns.ps('home').some(p=>sameManagerEntry(m.script,p.filename)||moduleFallback(m)===p.filename.replace(/^\//,''))) continue;
            const fullId=m.id==='hacknet-seed'?'hacknet':m.id==='cloud-seed'&&managedAdmission?'cloud':null;
            if(fullId&&enabled[fullId]===true){
                const fullLaunch=history.get(fullId);
                if(Number.isFinite(fullLaunch)&&now-fullLaunch<60000){nextQueue.push({id:m.id,reason:'fallback',since:fullLaunch});continue;}
            }
            const contractPeer=m.id==='contracts'?'contracts-remote':m.id==='contracts-remote'?'contracts':null;
            const last = contractPeer&&managedAdmission?Math.max(history.get(m.id)??-Infinity,history.get(contractPeer)??-Infinity):history.get(m.id);
            if (m.kind === 'periodic' && Number.isFinite(last) && now-last<m.intervalMs) continue;
            if(managedAdmission&&playerWorkPeerBusy(m.id,modules,ns.ps('home'))){markWaiting(m.id,'player-work');continue;}
            if(contractPeer&&managedAdmission){
                const peer=modules.find(x=>x.id===contractPeer);
                if(peer&&ns.ps('home').some(p=>sameManagerEntry(peer.script,p.filename))){markWaiting(m.id,'fallback');continue;}
                if(m.id==='contracts-remote'&&(enabled.contracts!==true||config.resources.coordinatedRoi))continue;
            }
            if(m.id==='contracts-remote'&&ns.ps('home').some(p=>remoteBrokerPath(p.filename)))continue;
            // Queue a due periodic job without pretending its RAM is unavailable.
            // Services are never subject to this transient-job burst limit.
            if(m.kind==='periodic'&&periodicStarted>=burstLimit){markWaiting(m.id,'burst');continue;}
            // A previous buyer can have awaited IO; do not start another buyer
            // until that process exits. Age queued work rather than consuming
            // its interval. Explicit coordinated ROI mode retains its offer workflow.
            const exclusiveBuyer=managedAdmission&&!config.resources.coordinatedRoi&&investmentBuyer(m.id,m.args);
            if(exclusiveBuyer&&(investmentStarted||investmentBusy(modules,ns.ps('home')))){markWaiting(m.id,'buyer');continue;}
            const entry=advancedEntry(m.script,m.args);
            const ram = ns.getScriptRam(entry,'home');
            const max = ns.getServerMaxRam('home');
            const used=ns.getServerUsedRam('home');
            if(![max,used].every(Number.isFinite)||max<0||used<0||used>max+0.001){events.push({id:m.id,status:'invalid-ram'});continue;}
            if((m.id==='watchdog'&&max<WATCHDOG_MIN_RAM)||(m.id==='telemetry'&&max<TELEMETRY_MIN_RAM)){markWaiting(m.id);events.push({id:m.id,status:'wait-ram'});continue;}
            const free = Math.max(0,max-used);
            // Preserve enough RAM for the control plane, even on small machines.
            const reserve = controlPlaneReserve(ns,config.resources.homeReserveGb);
            let capacity = Math.max(0,free-reserve);
            if (!(ram>0) || !Number.isFinite(ram)) {events.push({id:m.id,status:'invalid-ram'});continue;}
            // Do not pay for an idle share manager unless at least one share
            // worker could run while respecting its own headroom policy.
            if(m.id==='share'){
                const worker=ns.getScriptRam('Worker/Share/share-ram.js','home');
                const keep=Math.max(commandReserve(ns,config.resources.homeReserveGb),Math.min(64,max*.5));
                if(!(worker>0)||!Number.isFinite(worker)){events.push({id:m.id,status:'invalid-ram'});continue;}
                if(free-keep<ram+worker){markWaiting(m.id);events.push({id:m.id,status:'wait-ram'});continue;}
            }
            // Home Share is an opportunistic managed resource, not a peer of
            // due control jobs. Reclaim only its exact owned worker when the
            // request fits; this does not enable broader coordinated RAM mode.
            if((config.resources.coordinatedRam||managedAdmission)&&m.id!=='share'&&m.id!=='telemetry'&&capacity<ram){
                reclaimHomeShare(ns,ram,reserve);
                const latest=ns.getServerUsedRam('home');
                if(!Number.isFinite(latest)||latest<0||latest>max+0.001){events.push({id:m.id,status:'invalid-ram'});continue;}
                capacity=Math.max(0,max-latest-reserve);
            }
            // Remote contracts are only a lower-RAM fallback, never a second
            // independent solver or a substitute when Home already fits.
            if(managedAdmission&&m.id==='contracts-remote'){
                const primary=modules.find(x=>x.id==='contracts');
                const primaryRam=primary?ns.getScriptRam(primary.script,'home'):0;
                if(!Number.isFinite(primaryRam)||primaryRam<=ram||primaryRam<=capacity)continue;
            }
            const fallback=managedAdmission?moduleFallback(m):null;
            const mayFallback=Boolean(fallback&&capacity<ram&&ns.fileExists(fallback,'home')&&ns.fileExists(REMOTE_ADVICE_JOB,'home')&&!ns.ps('home').some(p=>remoteBrokerPath(p.filename)));
            const placement=chooseModulePlacement({...m,script:entry},ram,capacity,mayFallback?ns.getScriptRam(fallback,'home'):null,mayFallback);
            const lease = placement?coordinator.reserve({owner:m.id,key:'ram:home',amount:placement.ram,capacity,ttlMs:1000}):null;
            if (!lease) {markWaiting(m.id);events.push({id:m.id,status:'wait-ram'});continue;}
            try {
                if(m.kind === "service") recovery.recordLaunchAttempt(m.id);
                const pid = ns.exec(placement.script,'home',1,...placement.args);
                if (pid>0) {if(exclusiveBuyer)investmentStarted=true;history.set(m.id,now);if(contractPeer&&managedAdmission)history.set(contractPeer,now);if(m.kind==='periodic'){periodicStarted++;recovery.clear(m.id);}events.push({id:m.id,status:'started',pid,...(placement.remote?{placement:'remote-broker'}:{})});}
                else {if(m.kind==='periodic')recovery.recordLaunchAttempt(m.id);events.push({id:m.id,status:'failed'});}
            } catch(error) {if(m.kind==='periodic')recovery.recordLaunchAttempt(m.id);events.push({id:m.id,status:'failed',error:String(error)});}
            finally {coordinator.release(lease.id,m.id);}
        }
        waitingSince=nextWaiting;queued=nextQueue;
        return events;
    }
    return Object.freeze({tick,snapshot,coordinator,queueSnapshot:()=>queued.map(r=>({...r})),retrySnapshot:()=>recovery.snapshot()});
}
export function moduleArguments(m,profile,advanced=false){
 if(m.id==='stock'&&profile)return profile.stockArgs;
 const modes={gang:'--develop',corporation:'--manage',bladeburner:'--manage',sleeve:'--manage',stanek:'--manage'};
 return advanced&&Object.hasOwn(modes,m.id)?[modes[m.id]]:m.args;
}
// Keep strict config validation; an invalid edit must not terminate supervision
// or activate defaults that the player did not authorize.
export function createConfigGate(ns) {
    let blocked=false;
    return () => {
        let config;
        try {config=loadConfig(ns);}
        catch(error) {
            if(!blocked) ns.tprint('BAF Supervisor: invalid config; automatic launches paused until corrected. '+String(error));
            blocked=true;
            return null;
        }
        if(blocked) ns.tprint('BAF Supervisor: configuration valid; supervision resumed.');
        blocked=false;
        return config;
    };
}
export async function main(ns) {
    if (ns.getHostname()!=='home') {ns.tprint('BAF Supervisor requires home');return;}
    if (ns.ps('home').some(p=>p.pid!==ns.pid && p.filename.replace(/^\//,'')===ns.getScriptName().replace(/^\//,''))) {ns.tprint('BAF Supervisor already running');return;}
    ns.disableLog('ALL');
    const managed=ns.args.includes('--managed');
    const profile=managed?readState(ns,'system-profile'):null;
    if(managed && (profile.status!=='active'||!profile.data?.enabled)) {ns.tprint('BAF: no active system profile');return;}
    if(managed && ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='startup.js')) {ns.tprint('BAF: legacy startup active');return;}
    const readConfig=createConfigGate(ns);
    let initialConfig=readConfig();
    while(!initialConfig){
        if(ns.args.includes('--once'))return;
        await ns.sleep(5000);
        initialConfig=readConfig();
    }
    const advanced=managed&&initialConfig.automation.advancedManagement;
    const registry=createRegistry(MODULES.map(m=>({...m,args:moduleArguments(m,managed?profile.data:null,advanced)})));
    const pilot=ns.args.includes('--pilot');
    if(pilot && ns.ps('home').some(p=>['startup.js','root-manager.js','note-scanner.js'].includes(p.filename.replace(/^\//,'')))) {ns.tprint('BAF pilot blocked: legacy supervisors or modules still active');return;}
    const saved=readState(ns,STATE_KEY);
    if (!['missing','stale','active'].includes(saved.status)) {ns.tprint('BAF Supervisor: unsafe state; recovery required');return;}
    const initial=saved.status==='active'?saved.data:{};
    if (!initial || typeof initial!=='object' || Array.isArray(initial) || Object.values(initial).some(v=>!Number.isFinite(v)||v<0||v>Date.now())) {ns.tprint('BAF Supervisor: invalid schedule history');return;}
    const savedRetries=readState(ns,'supervisor-retries');
    if(!['missing','stale','active'].includes(savedRetries.status)){ns.tprint('BAF Supervisor: unsafe retry state; recovery required');return;}
    let supervisor;try{supervisor=createSupervisor(ns,registry,{initial,retryInitial:savedRetries.status==='active'?savedRetries.data:{}});}catch(e){ns.tprint('BAF Supervisor: invalid retry history: '+String(e));return;}
    const incomeWatch=createIncomeWatch(), tickGuard=createTickGuard(), recoverOrphan=createOrphanRecovery();
    let lastIncome=null,runtimeError=false;
    const checkpoint=createScheduleCheckpoint((key,data)=>writeState(ns,key,data));
    let lastCheckpointError=null;
    let lastConflict=false;
    const admission=createAdmissionReporter();let admissionError=false;
    const previousErrors=readState(ns,'supervisor-errors');
    const errors=previousErrors.status==='active'?{...previousErrors.data}:{};
    while(true) {
        const config=readConfig();
        if(!config){
            if(ns.args.includes('--once'))return;
            await ns.sleep(5000);
            continue;
        }
        const log=createLogger(ns,'SUPERVISOR',config.logger);
        const conflict=managed&&legacyConflict(ns);
        if(conflict&&!lastConflict) log.error("Legacy conflict: automatic launches paused; stop legacy scripts, then inspect baf health");
        if(!conflict&&lastConflict) log.success("Legacy conflict cleared; supervision resumed");
        lastConflict=conflict;
        let checkpointError=await checkpoint.flush();
        const orphan=recoverOrphan(ns,managed&&!checkpointError&&!conflict&&!maintenanceActive(ns.ps('home'))&&!isLocked(ns,'augmentation-lock')&&!isLocked(ns,'rep-booster-lock')&&!isLocked(ns,'xp-booster-lock'));
        if(orphan)(orphan.pid?log.info:log.warn)(`Booster orphan recovery | ${orphan.kind} | attempt ${orphan.attempts}/3 | ${orphan.pid?'restore launched':'restore launch failed'}`);
        const paused=Boolean(checkpointError)||conflict||maintenanceActive(ns.ps('home'))||fullSession(ns)||['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(key=>isLocked(ns,key));
        let income={status:'disabled',idleMs:null};
        if(managed){
            let value=null;
            if(!paused&&(profile.data.enabled.hacking||profile.data.enabled.batch))try{value=ns.getMoneySources().sinceInstall.hacking;}catch{}
            income=incomeWatch(value,Boolean(profile.data.enabled.hacking||profile.data.enabled.batch),paused);
            if(income.status!==lastIncome){
                if(income.status==='stalled')log.warn('No hacking income for 10 minutes; inspect baf health / baf income (no blind restart)');
                else if(income.status==='unavailable')log.warn('Hacking counter unavailable; supervision continues');
                else if(income.status==='earning'&&['stalled','unavailable'].includes(lastIncome))log.success('Hacking income observed again');
                lastIncome=income.status;
            }
        }
        const before=JSON.stringify(supervisor.snapshot()), retryBefore=JSON.stringify(supervisor.retrySnapshot());
        let cycle=checkpointError?{events:[],status:'failed',failures:1,next:Date.now()+config.supervisor.intervalMs,message:checkpointError}:tickGuard(()=>supervisor.tick(config,collectAutomationCapabilities(ns),{paused,managedAdmission:managed,enabled:managed?{...profile.data.enabled,watchdog:!ns.args.includes('--once'),telemetry:!ns.args.includes('--once')}:pilot?{root:true,notes:true}:{}}));
        const events=cycle.events;
        if(cycle.status==='failed'&&!checkpointError)log.warn('Admission pass failed; retry with fresh inventory after cooldown: '+cycle.message);
        if(cycle.recovered)log.success('Admission pass recovered; process health still requires verification');
        if (JSON.stringify(supervisor.snapshot())!==before) checkpoint.stage(STATE_KEY,supervisor.snapshot());
        if(JSON.stringify(supervisor.retrySnapshot())!==retryBefore)checkpoint.stage('supervisor-retries',supervisor.retrySnapshot());
        if(!checkpointError)checkpointError=await checkpoint.flush();
        if(checkpointError){
            if(checkpointError!==lastCheckpointError)log.error('Schedule persistence blocked; new admissions paused until verified: '+checkpointError);
            cycle={...cycle,status:'failed',failures:1,next:Date.now()+config.supervisor.intervalMs,message:checkpointError};
        }else if(lastCheckpointError)log.success('Schedule persistence recovered; admission can resume');
        lastCheckpointError=checkpointError;
        let changed=false;
        for(const event of events) if(['failed','invalid-ram'].includes(event.status)){errors[event.id]={time:Date.now(),message:event.error??event.status};changed=true;}
        if(changed&&!['invalid','unknown'].includes(previousErrors.status)) try{await writeState(ns,'supervisor-errors',errors);}catch(e){log.warn('Launch telemetry unavailable: '+String(e));}
        if(managed)try{await writeState(ns,RUNTIME_KEY,{pid:ns.pid,at:Date.now(),interval:config.supervisor.intervalMs,income,tick:{status:cycle.status,failures:cycle.failures,next:cycle.next,message:cycle.message}});runtimeError=false;}
        catch(e){if(!runtimeError)log.warn('Runtime telemetry unavailable: '+String(e));runtimeError=true;}
        const report=admission(events);
        if(managed)try{await writeState(ns,ADMISSION_KEY,{pid:ns.pid,time:Date.now(),interval:config.supervisor.intervalMs,waiting:report.waiting,queue:cycle.status==='ok'&&!paused?supervisor.queueSnapshot():[]});admissionError=false;}
        catch(e){if(!admissionError)log.warn('Admission telemetry unavailable: '+String(e));admissionError=true;}
        for(const event of report.output) (event.status==='started'?log.success:event.status==='wait-ram'?log.info:log.warn)(`${event.id} | ${event.status}`);
        if(ns.args.includes('--once')) {log.info(`Check complete: ${events.length} events`);return;}
        await ns.sleep(config.supervisor.intervalMs);
    }
}
