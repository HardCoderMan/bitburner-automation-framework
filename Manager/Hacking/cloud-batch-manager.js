import {fleetFeedbackIdentity,currentMigrationFeedback} from '../../Core/Resources/cloud-feedback.js';
import {normalIncomeEstimate,selectSmallCloudFallbacks,retainedStarterHosts,planIdleCloudStarters} from '../../Core/Resources/cloud-fallback.js';
import {isCloudStarter,managedStarterControllers} from '../../Core/Resources/cloud-starter.js';
import {replacementCapacity,workerThreads} from '../../Core/Resources/resources.js';
import {fullSession,xpTargetReservation,incomeTargetAllowed,SCHEDULER_TARGETS} from '../../Core/Resources/engine.js';
import {maintenanceActive} from '../../Core/Supervisor/recovery-policy.js';
import {measuredRatio} from '../../Core/Resources/spending-roi.js';
import {writeState,readState} from '../../Core/State/state.js';
import {jointRoi,selectColdJointPlan,selectLiveMove} from '../../Core/Resources/joint-roi.js';
import {optimizeQuotas,quotaGain} from '../../Core/Resources/roi-quota.js';
import {compareAssignments,optimizeAssignments} from '../../Core/Resources/target-assignment.js';
import {planCloudCapacity} from '../../Core/Resources/cloud-capacity.js';
import {timingDemand} from '../../Core/Resources/adaptive-budget.js';
import {waveLimit} from '../../Core/Resources/batch-budget.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {pilotAllowed} from '../pilot-guard.js';
import {isLocked} from '../../Core/State/state.js';
import {createLogger} from '../../Core/Logger/logger.js';
import {loadConfig} from '../../Core/Config/config.js';

// Existing cloud process protocols. Unknown invocations must not be reclaimed.
const cloudPaths=new Set(['Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Hacking/worker.js']);
const cloudName=p=>p.filename.replace(/^\//,'');
export function cloudWorkerPlan(processes,{adoptStarter=false}={}){
 const relevant=processes.filter(p=>cloudPaths.has(cloudName(p)));
 if(new Set(relevant.map(p=>p.pid)).size!==relevant.length||relevant.some(p=>!Number.isSafeInteger(p.threads)||p.threads<1))return null;
 const parents=relevant.filter(p=>cloudName(p)!=='Worker/Batch/batch-worker.js');
 const valid=parents.every(p=>Number.isSafeInteger(p.pid)&&p.pid>0&&((adoptStarter&&isCloudStarter(p))||(typeof p.args?.[0]==='string'&&p.args[0].length>0&&p.args[1]===14&&
   (cloudName(p)==='Worker/Hacking/worker.js'?p.args.length===2:
   p.threads===1&&p.args.length===3&&Number.isSafeInteger(p.args[2])&&p.args[2]>=1&&p.args[2]<=128))));
 const children=relevant.filter(p=>cloudName(p)==='Worker/Batch/batch-worker.js');
 if(!valid||children.some(p=>!Number.isSafeInteger(p.pid)||p.pid<1||p.args?.length!==5||
   !['hack','grow','weaken'].includes(p.args[1])||typeof p.args[3]!=='string'||
   !parents.some(x=>cloudName(x)==='Worker/Batch/batch-loop.js'&&x.args[0]===p.args[0]&&p.args[3].startsWith(x.pid+':'))))return null;
 return {parents,children,signature:JSON.stringify(parents.map(p=>[p.pid,cloudName(p),p.args,p.threads]).sort((a,b)=>a[0]-b[0])),
   external:processes.length-relevant.length};
}
// Exact process identity, not PID or filename alone, authorizes a stop.
const sameCloudProcess=(a,b)=>a?.pid===b?.pid&&cloudName(a)===cloudName(b)&&a.threads===b.threads&&JSON.stringify(a.args)===JSON.stringify(b.args);
// Stage all replacements first; no process mutation until the complete fleet
// plan has been revalidated. Any failed stop prevents all new launches.
export async function stageCloudFleet(ns,{hosts,replace,files,allowed,ready=()=>true,verify=()=>true,externalLimit,idleRequired=[],adoptStarter=false}){
 if(new Set(hosts).size!==hosts.length||new Set(replace).size!==replace.length)return {ok:false,reason:'duplicate-host'};
 const idle=new Set(idleRequired);
 if([...idle].some(h=>!replace.includes(h)))return {ok:false,reason:'invalid-idle-host'};
 const initial=new Map();
 for(const host of hosts){if(!allowed(host))return {ok:false,reason:'blocked'};const p=cloudWorkerPlan(ns.ps(host),{adoptStarter});if(!p)return {ok:false,reason:'foreign-worker'};if(idle.has(host)&&p.children.length)return {ok:false,reason:'active-wave'};initial.set(host,p);}
 for(const host of replace){if(!hosts.includes(host))return {ok:false,reason:'invalid-host'};if(!await ns.scp(files,host,'home'))return {ok:false,reason:'copy-failed'};}
 const current=new Map();let external=0;
 for(const host of hosts){
  if(!allowed(host))return {ok:false,reason:'blocked'};
  const p=cloudWorkerPlan(ns.ps(host),{adoptStarter});
  if(!p||p.signature!==initial.get(host).signature)return {ok:false,reason:'changed-workers'};
  if(idle.has(host)&&p.children.length)return {ok:false,reason:'active-wave'};
  external+=p.external;current.set(host,p);
 }
 if(external>externalLimit||!verify()||replace.some(h=>!ready(h)))return {ok:false,reason:'changed-capacity'};
 for(const host of replace){
  const p=current.get(host);
  for(const worker of [...p.parents,...p.children]){
   if(!allowed(host))return {ok:false,reason:'blocked'};
   const matches=ns.ps(host).filter(x=>x.pid===worker.pid);
   if(!matches.length){if(ns.isRunning(worker.pid))return {ok:false,reason:'changed-workers'};continue;}
   if(matches.length!==1||!sameCloudProcess(matches[0],worker))return {ok:false,reason:'changed-workers'};
   if(!ns.kill(worker.pid))return {ok:false,reason:'stop-failed'};
   if(ns.isRunning(worker.pid)||ns.ps(host).some(x=>x.pid===worker.pid))return {ok:false,reason:'stop-unverified'};
  }
 }
 // A failed or partial stop must never authorize deployment, even if the
 // replacement is on a different host. Unrelated scripts are not touched.
 for(const host of replace){
  if(!allowed(host))return {ok:false,reason:'blocked'};
  const remaining=cloudWorkerPlan(ns.ps(host),{adoptStarter});
  if(!remaining||remaining.parents.length||remaining.children.length)return {ok:false,reason:'stop-unverified'};
 }
 return {ok:true};
}
/** @param {NS} ns */
export async function main(ns) {
    const jointCheck = ns.args.includes('--joint-check');
    const check = jointCheck || ns.args.includes('--check');
    if (ns.getHostname() !== 'home') return;
    const log = createLogger(ns, 'BATCH', {...loadConfig(ns).logger,output:'terminal'});
    const VERSION = 14;
    const INTERVAL = 30000;
    const LOOP = "Worker/Batch/batch-loop.js";
    const BATCH = "Worker/Batch/batch-worker.js";
    const NORMAL = "Worker/Hacking/worker.js";
    const MANAGED = new Set([LOOP, BATCH, NORMAL]);
    // Keep the scheduler's existing target pool separate.
    const RESERVED = new Set(SCHEDULER_TARGETS);
    const GAP = 200, LEAD = 1000;
    ns.disableLog("ALL");
    if (ns.getHostname() !== "home") return;
    if (!check && ns.ps("home").some(p => p.filename === ns.getScriptName() && p.pid !== ns.pid)) return;
    const fmt = n => ns.format.number(n);
    function discover() {
        const seen = new Set(["home"]), queue = ["home"];
        for (let i = 0; i < queue.length; i++) {
            for (const h of ns.scan(queue[i])) {
                if (!seen.has(h)) { seen.add(h); queue.push(h); }
            }
        }
        return queue;
    }
    const managed = host => ns.ps(host).filter(p => MANAGED.has(p.filename.replace(/^\//,'')));
    function capacity(host) {
        const used = ns.getServerUsedRam(host);
        const ramByScript = new Map();
        const ours = managed(host).reduce((sum,p) => {
            if (!ramByScript.has(p.filename)) ramByScript.set(p.filename,ns.getScriptRam(p.filename,host));
            return sum + p.threads * ramByScript.get(p.filename);
        },0);
        return replacementCapacity(ns.getServerMaxRam(host),used,ours)??0;
    }
    function score(target, machine, player, formulas, loopRam, batchRam, normalRam, quota, curve=false) {
        if (!(quota>0)) return 0;
        const s = ns.getServer(target);
        const cores = machine.cores;
        if (!formulas) {
            if (machine.ram < normalRam) return 0;
            return normalIncomeEstimate({money:s.moneyMax,fraction:ns.hackAnalyze(target),chance:ns.hackAnalyzeChance(target),threads:Math.floor(machine.ram/normalRam),weakenMs:ns.getWeakenTime(target)});
        }
        const f = ns.formulas.hacking;
        s.hackDifficulty = s.minDifficulty;
        s.moneyAvailable = s.moneyMax;
        const fraction = f.hackPercent(s,player), chance = f.hackChance(s,player), wt = f.weakenTime(s,player);
        const cap = Math.floor((machine.ram - loopRam) / batchRam);
        const effect = ns.weakenAnalyze(1,cores);
        if (!(fraction > 0 && chance > 0 && wt > 0 && effect > 0 && cap > 0)) return 0;
        const waveSlots = Math.max(1, Math.floor((wt + LEAD - GAP) / (4 * GAP)));
        let best = 0;
        const values=curve?Array(129).fill(0):null;
        for (const desired of [0.01,0.025,0.05,0.075,0.1,0.15,0.2,0.3,0.4,0.5,0.6,0.7,0.8]) {
            const h = Math.max(1, Math.floor(desired/fraction));
            const stolen = h * fraction;
            if (!(stolen > 0 && stolen < 0.9)) continue;
            const after = {...s, moneyAvailable: s.moneyMax * (1-stolen)};
            const g = Math.ceil(f.growThreads(after,player,s.moneyMax,cores)) + 1;
            const w1 = Math.max(1,Math.ceil(ns.hackAnalyzeSecurity(h)/effect));
            const w2 = Math.max(1,Math.ceil(ns.growthAnalyzeSecurity(g,undefined,cores)/effect));
            const required = h+g+w1+w2;
            if (!Number.isFinite(required) || required > cap) continue;
            const rate=q=>{const count=waveLimit(q,waveSlots,cap,required);if(count<1)return 0;const duration=wt+LEAD+(count-1)*GAP*4+3*GAP;return s.moneyMax*stolen*chance*count/(duration/1000);};
            if(curve){for(let q=1;q<=128;q++)values[q]=Math.max(values[q],rate(q));}
            else best=Math.max(best,rate(quota));
        }
        return curve?values:best;
    }
    let coldPlan=null, nextMigration=Date.now()+300000, measurement=null;
    const seen=new Map();
    while (true) {
        const formulas = ns.fileExists("Formulas.exe","home");
        const files = formulas ? [LOOP,BATCH,"Core/Resources/batch-budget.js"] : [NORMAL];
        if (files.some(f => !ns.fileExists(f,"home") || !(ns.getScriptRam(f,"home") > 0))) {
            if(check){log.warn("Read-only: missing worker files");return;}
            moduleOutput(ns,'HACKING','log')("WAIT: Missing or invalid worker files");
            await ns.sleep(INTERVAL); continue;
        }
        const loopRam = ns.getScriptRam(LOOP,"home"), batchRam = ns.getScriptRam(BATCH,"home"), normalRam = ns.getScriptRam(NORMAL,"home");
        const cloudNames = ns.cloud.getServerNames();
        const cloudSet = new Set(cloudNames);
        const adoptStarter=ns.ps('home').some(p=>p.filename.replace(/^\//,'')==='Core/Supervisor/supervisor.js'&&p.args?.includes('--managed'));
        if(cloudNames.some(h=>ns.hasRootAccess(h)&&!cloudWorkerPlan(ns.ps(h),{adoptStarter}))){
            log.warn('Unverified cloud worker; no fleet mutation. Inspect worker ownership.');
            if(check)return;await ns.sleep(INTERVAL);continue;
        }
        const network = discover();
        const excluded = new Set(RESERVED);
        const reservation=xpTargetReservation(ns);
        if(!reservation.ok){log.warn('Invalid XP target reservation; fleet unchanged');if(check)return;await ns.sleep(INTERVAL);continue;}
        if(reservation.target)excluded.add(reservation.target);
        for (const host of network) {
            if (cloudSet.has(host) || !ns.hasRootAccess(host)) continue;
            for (const p of ns.ps(host).filter(p=>MANAGED.has(p.filename.replace(/^\//,'')) || ["worker.js","batch-loop.js","batch-worker.js"].includes(p.filename))) if (typeof p.args[0] === "string") excluded.add(p.args[0]);
        }
        let targets = network.filter(t => t !== "home" && !cloudSet.has(t) && !excluded.has(t) && ns.hasRootAccess(t) && ns.getServerRequiredHackingLevel(t) <= ns.getHackingLevel() && ns.getServerMaxMoney(t)>0);
        const machines = cloudNames.filter(h=>ns.hasRootAccess(h)).map(host=>({host,ram:capacity(host),cores:ns.getServer(host).cpuCores})).sort((a,b)=>b.ram-a.ram || a.host.localeCompare(b.host,undefined,{numeric:true}));
        const config=loadConfig(ns), policy=config.batch;
        const validStarter=t=>RESERVED.has(t)&&ns.serverExists(t)&&ns.hasRootAccess(t)&&ns.getServerRequiredHackingLevel(t)<=ns.getHackingLevel()&&ns.getServerMaxMoney(t)>0&&incomeTargetAllowed(ns,t);
        const fallback=selectSmallCloudFallbacks(machines,managed,{formulas,minimum:loopRam+4*batchRam,targets,starterAllowed:validStarter,adoptStarter});
        const fallbackTargets=new Set([...fallback.values()].filter(a=>a.kind==='normal').map(a=>a.target));
        targets=targets.filter(t=>!fallbackTargets.has(t));
        const cloudPlan = planCloudCapacity(policy.processBudget,machines.map(m=>{
            const external=ns.ps(m.host).filter(p=>!MANAGED.has(p.filename.replace(/^\//,''))).length;
            const feasible=formulas?m.ram>=loopRam+4*batchRam:m.ram>=normalRam;
            const p=managed(m.host).find(p=>p.filename.replace(/^\//,'')===LOOP && targets.includes(p.args[0]));
            const target=p?.args[0];
            let demand=128;
            if(policy.adaptiveQuotas&&formulas&&target){
                const server=ns.getServer(target);server.hackDifficulty=server.minDifficulty;
                demand=timingDemand(ns.formulas.hacking.weakenTime(server,ns.getPlayer()));
                demand=Math.min(128,Math.max(16,Math.ceil(demand/16)*16));
            }
            return {...m,external:external+Number(fallback.has(m.host)),feasible:feasible&&!fallback.has(m.host),demand};
        }),{formulas,adaptive:policy.adaptiveQuotas});
        const quotas=cloudPlan.quotas;
        // Keep a previously admitted cold plan only while inventory and budget agree.
        const signature=JSON.stringify([policy.processBudget,policy.adaptiveQuotas,machines.map(m=>[m.host,ns.getServerMaxRam(m.host),m.cores]),cloudPlan.external,[...fallback]]);
        if(coldPlan&&(!policy.globalQuotas||coldPlan.signature!==signature))coldPlan=null;
        if(policy.globalQuotas&&!coldPlan&&formulas){
            const running=new Map();for(const m of machines){const parents=managed(m.host).filter(p=>p.filename.replace(/^\//,'')===LOOP);if(parents.length===1&&parents[0].args[1]===VERSION&&Number.isSafeInteger(parents[0].args[2])&&parents[0].args[2]>=1&&parents[0].args[2]<=128)running.set(m.host,parents[0].args[2]);}
            if(running.size===quotas.size&&[...running.keys()].every(h=>quotas.has(h))&&[...running.values()].reduce((n,q)=>n+1+4*q,0)<=cloudPlan.available)coldPlan={signature,quotas:running};
        }
        if(coldPlan)for(const [host,q] of coldPlan.quotas)quotas.set(host,q);
        for(const m of machines)m.quota=quotas.get(m.host)??0;
        const player = ns.getPlayer();
        const assignments = new Map(), taken = new Set();
        const expected = formulas ? LOOP : NORMAL;
        // Preserve valid assignments to avoid killing in-flight batches every scan.
        for (const m of machines) {
            const p = managed(m.host).find(p=>p.filename.replace(/^\//,'')===expected && p.args[1]===VERSION && (!formulas || p.args[2]===m.quota));
            if (!p || !targets.includes(p.args[0]) || taken.has(p.args[0])) continue;
            const value = score(p.args[0],m,player,formulas,loopRam,batchRam,normalRam,m.quota);
            if (!(value>0)) continue;
            assignments.set(m.host,{target:p.args[0],value}); taken.add(p.args[0]);
        }
        // Joint optimization for the remaining hosts/targets, without disrupting valid waves.
        const optimized=optimizeAssignments(machines.filter(m=>!assignments.has(m.host)&&m.quota>0),targets.filter(t=>!taken.has(t)),(m,t)=>score(t,m,player,formulas,loopRam,batchRam,normalRam,m.quota));
        for(const [host,a] of optimized)assignments.set(host,a);
        if(formulas&&(check||(policy.globalQuotas&&!coldPlan&&machines.every(m=>managed(m.host).length===0)))){
            const rows=machines.filter(m=>assignments.has(m.host)).map(m=>({host:m.host,values:score(assignments.get(m.host).target,m,player,true,loopRam,batchRam,normalRam,128,true)})).filter(r=>Array.isArray(r.values));
            const slots=rows.reduce((n,r)=>n+quotas.get(r.host),0);
            if(rows.length&&slots>=rows.length){
                const baseline=rows.reduce((n,r)=>n+r.values[quotas.get(r.host)],0);
                const roi=optimizeQuotas(rows,slots), gain=quotaGain(baseline,roi.value);
                log.info(`ROI quota model: $${fmt(baseline)}/s -> $${fmt(roi.value)}/s; gain ${gain===null?'N/A':gain.toFixed(2)+'%'}; ${roi.used}/${slots} wave slots; fixed unique targets`);
                if(check){for(const r of rows){const old=quotas.get(r.host),next=roi.quotas.get(r.host);if(old!==next)log.info(`${r.host} quota ${old} -> ${next}`);}}
                else {
                    // Optimize targets AND quotas together, but only on an empty managed fleet.
                    // Validate the whole candidate before mutating the local deployment plan.
                    try {
                        const candidate=selectColdJointPlan(machines,targets,assignments,slots,(m,t)=>score(t,m,player,true,loopRam,batchRam,normalRam,128,true));
                        if(candidate&&machines.every(m=>managed(m.host).length===0)){
                            const planned=cloudPlan.external+[...quotas].reduce((n,[host,q])=>n+1+4*(candidate.plan.get(host)?.quota??q),0);
                            if(planned<=policy.processBudget){
                                for(const [host,p] of candidate.plan){
                                    quotas.set(host,p.quota);machines.find(m=>m.host===host).quota=p.quota;
                                    assignments.set(host,{target:p.target,value:p.value});
                                }
                                coldPlan={signature,quotas:new Map(quotas)};
                                log.info(`Cold-start joint ROI plan selected | ${fmt(candidate.baseline)}/s -> ${fmt(candidate.value)}/s | modeled gain ${candidate.gain.toFixed(2)}% | planned ${planned}/${policy.processBudget} processes; no active wave interrupted`);
                            }else log.warn('Joint ROI candidate exceeds process budget; baseline retained');
                        }
                    } catch(e){log.warn('Joint ROI candidate rejected; baseline retained: '+String(e));}
                }
            }
        }
        const starterPlan=retained=>planIdleCloudStarters(machines,managed,{assignments,fallback,retained,external:cloudPlan.external,budget:policy.processBudget,formulas,starterTargets:[...RESERVED].filter(validStarter),normalRam,adoptStarter:adoptStarter&&managedStarterControllers(ns.ps('home'))});
        if(check){
            const retained=retainedStarterHosts(machines,managed,{assignments,fallback,quotas,external:cloudPlan.external,budget:policy.processBudget,formulas,starterAllowed:validStarter,adoptStarter});
            const starters=starterPlan(retained);
            if(jointCheck&&formulas&&assignments.size){
                const slots=machines.filter(m=>assignments.has(m.host)).reduce((n,m)=>n+m.quota,0);
                const joint=jointRoi(machines,targets,assignments,slots,(m,t)=>score(t,m,player,true,loopRam,batchRam,normalRam,128,true));
                const gain=quotaGain(joint.baseline,joint.value);
                log.info(`Joint ROI model (bounded search): $${fmt(joint.baseline)}/s -> $${fmt(joint.value)}/s; gain ${gain===null?'N/A':gain.toFixed(2)+'%'}; ${joint.used}/${slots} wave slots; not applied`);
                for(const [host,p] of joint.plan){const old=assignments.get(host);if(old.target!==p.target||quotas.get(host)!==p.quota)log.info(`${host}: ${old.target} / ${quotas.get(host)} -> ${p.target} / ${p.quota}`);}
            }else if(jointCheck)log.warn('Joint ROI requires formulas and eligible assignments');
            const ideal=optimizeAssignments(machines.filter(m=>m.quota>0),targets,(m,t)=>score(t,m,player,formulas,loopRam,batchRam,normalRam,m.quota));
            const comparison=compareAssignments(assignments,ideal);
            log.info(`Read-only: ${machines.length} cloud hosts, ${targets.length} targets, ${assignments.size} assignments, ${fallback.size+retained.size} retained workers, ${starters.size} new starter fallbacks; total planned ${cloudPlan.external+retained.size+starters.size+[...assignments.keys()].reduce((n,h)=>n+(formulas?1+4*quotas.get(h):1),0)}/${policy.processBudget}, external ${cloudPlan.external}`);
            log.info(`Estimated preserved plan $${fmt(comparison.baseline)}/s; unconstrained reassignment $${fmt(comparison.candidate)}/s; delta ${comparison.gainPercent===null?'N/A':comparison.gainPercent.toFixed(2)+'%'}; ${comparison.changes.length} changed hosts`);
            for(const row of comparison.changes)log.info(`${row.host}: ${row.from??'idle'} -> ${row.to??'idle'}`);
            log.info('Model estimates at current quotas only; excludes preparation/restart cost and measured throughput. No processes modified.');return;
        }
        if (fullSession(ns)||maintenanceActive(ns.ps('home'))||!pilotAllowed(ns,['scheduler.js','cloud-batch-manager.js','rep-booster.js','hacker-booster.js']) || isLocked(ns,'augmentation-lock') || isLocked(ns,'rep-booster-lock') || isLocked(ns,'xp-booster-lock')) {log.warn('Legacy system or safety lock active');return;}
        if (discover().some(h=>ns.hasRootAccess(h)&&ns.ps(h).some(p=>['worker.js','batch-loop.js','batch-worker.js','xp-worker.js'].includes(p.filename.replace(/^\//,''))))) {log.warn('Legacy workers still active; migration blocked');return;}
        const idleRequired=[];let migrationEvidence=null;
        const measurementSignature=()=>JSON.stringify([formulas,machines.map(m=>[m.host,ns.getServerMaxRam(m.host)]).sort(),[...assignments].map(([h,a])=>[h,a.target,quotas.get(h)]).sort()]);
        // Opt-in single-host migration, only at an observed idle wave boundary.
        if(policy.liveRebalance&&formulas&&Date.now()>=nextMigration){
            nextMigration=Date.now()+300000;
            const idleParents=machines.filter(m=>{const ps=managed(m.host);return ps.length===1&&ps[0].filename.replace(/^\//,'')===LOOP&&ps[0].args[0]===assignments.get(m.host)?.target;});
            const snapshot=config.resources.coordinatedRoi?readState(ns,'cloud-income-sample'):null;
            const feedbackOk=!config.resources.coordinatedRoi||(snapshot.status==='active'&&currentMigrationFeedback(ns,snapshot.data,measurementSignature(),Date.now()));
            const move=feedbackOk?selectLiveMove(idleParents,targets,assignments,(m,t)=>score(t,m,player,true,loopRam,batchRam,normalRam,m.quota),(_m,t)=>Math.max(0,ns.getWeakenTime(t)/1000)*3+60):null;
            if(move){const ps=managed(move.host);if(ps.length===1&&ps[0].filename.replace(/^\//,'')===LOOP&&ps[0].args[0]===assignments.get(move.host)?.target){if(config.resources.coordinatedRoi)migrationEvidence={sample:snapshot.data,signature:measurementSignature()};idleRequired.push(move.host);assignments.set(move.host,{target:move.target,value:move.value});log.info(`Proposed live ROI migration: ${move.host} -> ${move.target}; modeled gain ${move.gain.toFixed(1)}%`);}}
        }
        // Stop stale assignments across ALL clouds before starting any new ones.
        const keep = new Set(), replace=[];
        const retained=retainedStarterHosts(machines,managed,{assignments,fallback,quotas,external:cloudPlan.external,budget:policy.processBudget,formulas,starterAllowed:validStarter,adoptStarter});
        const starters=starterPlan(retained);
        for (const m of machines) {
            if(fallback.has(m.host))continue;
            const a = assignments.get(m.host), ps = managed(m.host);
            const parents = ps.filter(p=>p.filename.replace(/^\//,'')===LOOP || p.filename.replace(/^\//,'')===NORMAL);
            const p = parents[0];
            if (a && parents.length===1 && p.filename.replace(/^\//,'')===expected && p.args[0]===a.target && p.args[1]===VERSION && (!formulas || p.args[2]===m.quota) && (formulas || (ps.length===1 && p.threads===Math.floor(m.ram/normalRam)))) {
                keep.add(m.host);
            } else if(retained.has(m.host)){ /* keep earning within the remaining process budget */ }
            else {if(ps.length||a||starters.has(m.host))replace.push(m.host);}
        }
        const allowed=h=>ns.serverExists(h)&&ns.hasRootAccess(h)&&ns.cloud.getServerNames().includes(h)&&
            pilotAllowed(ns,['scheduler.js','cloud-batch-manager.js','rep-booster.js','hacker-booster.js'])&&
            !fullSession(ns)&&!maintenanceActive(ns.ps('home'))&&!['augmentation-lock','rep-booster-lock','xp-booster-lock'].some(k=>isLocked(ns,k));
        // All copies precede any stop, including proposed live migration.
        const staged=await stageCloudFleet(ns,{hosts:machines.map(m=>m.host),replace,files,allowed,
            externalLimit:cloudPlan.external-fallback.size,idleRequired,adoptStarter,
            ready:h=>{
                if(starters.has(h))return managedStarterControllers(ns.ps('home'))&&managed(h).length===0&&validStarter(starters.get(h))&&capacity(h)>=normalRam&&ns.getScriptRam(NORMAL,h)===normalRam;
                if(!assignments.has(h))return true;
                const planned=machines.find(m=>m.host===h);
                const free=capacity(h);
                return Number.isFinite(free)&&free>=(formulas?loopRam+4*batchRam:normalRam)&&
                    ns.getScriptRam(expected,h)===(formulas?loopRam:normalRam)&&
                    (!formulas||ns.getScriptRam(BATCH,h)===batchRam)&&planned.quota>0;
            },
            verify:()=>{
                if(migrationEvidence&&!currentMigrationFeedback(ns,migrationEvidence.sample,migrationEvidence.signature))return false;
                if(starters.size&&(!managedStarterControllers(ns.ps('home'))||ns.fileExists('Formulas.exe','home')||[...starters.values()].some(t=>!validStarter(t))))return false;
                if([...retained].some(h=>{const ps=managed(h);return ps.length!==1||!isCloudStarter(ps[0])||!validStarter(ps[0].args[0]);}))return false;
                const fresh=ns.cloud.getServerNames();
                if(fresh.length!==cloudNames.length||fresh.some(h=>!cloudSet.has(h)))return false;
                if([...fallback.values()].some(a=>a.kind==='starter'?!validStarter(a.target):!incomeTargetAllowed(ns,a.target)))return false;
                const assigned=new Set([...assignments.values()].map(a=>a.target).concat([...fallbackTargets]));
                if([...assigned].some(t=>!ns.serverExists(t)||!ns.hasRootAccess(t)||
                    ns.getServerRequiredHackingLevel(t)>ns.getHackingLevel()||ns.getServerMaxMoney(t)<=0||!incomeTargetAllowed(ns,t)))return false;
                return !discover().some(h=>!cloudSet.has(h)&&ns.hasRootAccess(h)&&ns.ps(h).some(p=>
                    (MANAGED.has(cloudName(p))||['worker.js','batch-loop.js','batch-worker.js'].includes(cloudName(p)))&&assigned.has(p.args?.[0])));
            }
        });
        if(!staged.ok){log.warn('Cloud deployment deferred: '+staged.reason);measurement=null;seen.clear();if(config.resources.coordinatedRoi||policy.liveRebalance)try{await writeState(ns,'cloud-income-sample',null);}catch{}await ns.sleep(INTERVAL);continue;}
        let active=0, failed=0, idle=0, estimate=0,startedStarters=0;
        for (const m of machines) {
            if(fallback.has(m.host))continue;
            const a = assignments.get(m.host);
            if (!a) {
                if(retained.has(m.host))continue;
                const target=starters.get(m.host);
                if(!target){idle++;continue;}
                if(!allowed(m.host)||!managedStarterControllers(ns.ps('home'))||ns.fileExists('Formulas.exe','home')||!validStarter(target)||managed(m.host).length||ns.getScriptRam(NORMAL,m.host)!==normalRam){failed++;continue;}
                const threads=workerThreads(ns.getServerMaxRam(m.host),ns.getServerUsedRam(m.host),normalRam);
                if(threads<1||!ns.exec(NORMAL,m.host,threads,target,7)){failed++;continue;}
                startedStarters++;
                moduleOutput(ns,'HACKING','log')("STARTER FALLBACK | "+m.host+" -> "+target+" | "+threads+" threads");
                continue;
            }
            if (keep.has(m.host)) { active++; estimate+=a.value; continue; }
            if (!allowed(m.host)||!incomeTargetAllowed(ns,a.target)||managed(m.host).length) { failed++; continue; }
            const free = ns.getServerMaxRam(m.host)-ns.getServerUsedRam(m.host);
            const threads = formulas ? (free>=loopRam+batchRam*4 ? 1 : 0) : Math.floor(free/normalRam);
            if (threads<1) { failed++; continue; }
            const pid = ns.exec(expected,m.host,threads,a.target,VERSION,...(formulas?[m.quota]:[]));
            if (!pid) { failed++; continue; }
            active++; estimate+=a.value;
            moduleOutput(ns,'HACKING','log')("DEPLOY v"+VERSION+" | "+m.host+" -> "+a.target+" | est. $"+fmt(a.value)+"/s");
        }
        const total = machines.reduce((s,m)=>s+ns.getServerMaxRam(m.host),0);
        if(config.resources.coordinatedRoi||policy.liveRebalance){
            try{
                const now=Date.now(), signature=measurementSignature();
                const identity=formulas?fleetFeedbackIdentity(cloudNames,h=>ns.getServerMaxRam(h),h=>ns.ps(h)):null;
                const stable=Boolean(identity)&&fallback.size===0&&active>0&&active===machines.length&&active===assignments.size&&keep.size===active&&failed===0;
                const rows=new Map();
                for(const p of ns.getRecentScripts()){if(!cloudSet.has(p.server)||p.filename.replace(/^\//,'')!==BATCH||p.args?.[1]!=='hack'||p.args[0]!==assignments.get(p.server)?.target)continue;const amount=Number(p.onlineMoneyMade);if(Number.isFinite(amount)&&amount>=0)rows.set(p.pid,Math.max(rows.get(p.pid)??0,amount));}
                let delta=0;for(const [pid,amount] of rows){delta+=Math.max(0,amount-(seen.get(pid)??0));seen.set(pid,amount);}
                for(const pid of seen.keys())if(!rows.has(pid))seen.delete(pid);
                if(stable&&measurement&&measurement.signature===signature&&measurement.fleetSignature===identity.signature&&now-measurement.at>=20000&&now-measurement.at<=90000){
                    const windowMs=now-measurement.at,rate=delta*1000/windowMs;const sample={at:now,rate,model:estimate,ram:total,signature,fleetSignature:identity.signature,ownerPid:ns.pid,windowMs};
                    await writeState(ns,'cloud-income-sample',sample);
                    log.info(`Sampled cloud ${fmt(rate)}/s; model ratio ${measuredRatio(sample,now)??'N/A'}`);
                }
                else {const previous=readState(ns,'cloud-income-sample');if(previous.status==='active'&&previous.data)await writeState(ns,'cloud-income-sample',null);}
                measurement=stable?{at:now,signature,fleetSignature:identity.signature}:null;
            }catch(e){log.warn('Cloud income sample unavailable: '+String(e));measurement=null;seen.clear();try{await writeState(ns,'cloud-income-sample',null);}catch{}}
        }
        const used = machines.reduce((s,m)=>s+ns.getServerUsedRam(m.host),0);
        const statusLog=createLogger(ns,'HACKING',{output:'log'});
        (failed>0?statusLog.error:statusLog.info)("CLOUD v"+VERSION+" | "+(formulas?"BATCH":"NORMAL")+" | Active "+active+"/"+machines.length+" | Retained normal/starter "+(fallback.size+retained.size+startedStarters)+" | Idle "+idle+" | Failed "+failed+" | RAM "+(total?100*used/total:0).toFixed(1)+"% | Potential $"+fmt(estimate)+"/s");
        await ns.sleep(INTERVAL);
    }
}