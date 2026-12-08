import {availableWorkerThreads} from '../../Core/Resources/resources.js';
import {commandReserve} from '../../Core/Resources/command-reserve.js';
import {loadConfig} from '../../Core/Config/config.js';
import {managedFullReady,suspendIncome,persistBoosterSession,boosterHostEligible,adaptiveXpTargets,incomeTargets,xpTargetReservation} from '../../Core/Resources/engine.js';
import {moduleOutput} from '../../Core/Logger/legacy-output.js';
import {isLocked} from '../../Core/State/state.js';

// Copy may yield to another manager; no launch based on pre-copy capacity.
export async function launchXpHost(ns,{host,script,ram,reserve,args,allowed}){
 if(!allowed(host)||availableWorkerThreads(ns,host,ram,reserve)<1)return 0;
 if(host!=='home'&&!await ns.scp(script,host,'home'))return 0;
 if(!allowed(host)||ns.getScriptRam(script,host)!==ram)return 0;
 const threads=availableWorkerThreads(ns,host,ram,reserve);
 if(threads<1)return 0;
 return ns.exec(script,host,threads,...args)>0?threads:0;
}
/** @param {NS} ns */
export async function main(ns) {
    const WORKER='Worker/XP/xp-worker.js', STATE='/BAF/xp-booster-state.txt', STOP='/BAF/xp-booster-stop.txt';
    const TAG='XPBOOST-V3', CHECK=10000;
    const supervisors=['startup.js','scheduler.js','cloud-batch-manager.js','home-share-manager.js'];
    const workers=new Set(['worker.js','batch-loop.js','batch-worker.js','Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','share-ram.js']);
    if(ns.args.includes('--check')) {moduleOutput(ns,'HACKER')('BAF BOOSTER CHECK: adaptive pilot; no workers started');return;}
    ns.disableLog('ALL');
    if(ns.getHostname()!=='home') {moduleOutput(ns,'HACKER')('Run on home.');return;}
    const flags=ns.flags([['mode','adaptive'],['stop',false],['restore',false],['status',false]]);
    if (!flags.stop && !flags.restore && !flags.status && isLocked(ns,'augmentation-lock')) {moduleOutput(ns,'HACKER')('BLOCKED: augmentation preparation active');return;}
    if (!flags.stop && !flags.restore && !flags.status && String(flags.mode)==='full' && !managedFullReady(ns)) {moduleOutput(ns,'HACKER')('BLOCKED: full mode requires managed BAF Supervisor');return;}
    if (!flags.stop && !flags.restore && (ns.fileExists('rep-booster-state.txt','home') || ns.fileExists('xp-booster-state.txt','home') || ns.ps('home').some(p=>['rep-booster.js','hacker-booster.js'].includes(p.filename)))) {moduleOutput(ns,'HACKER')('BLOCKED: legacy booster or recovery');return;}
    const goal=Number(flags._[0]??2500), mode=String(flags.mode);
    function discover(){const seen=new Set(['home']), q=['home'];for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}for(const h of ns.cloud.getServerNames())seen.add(h);return [...seen];}
    const hosts=()=>discover().filter(h=>ns.hasRootAccess(h)&&ns.getServerMaxRam(h)>0);
    const boost=p=>p.filename.replace(/^\//,'')===WORKER&&['XPBOOST-V2',TAG].includes(p.args[1]);
    const other=()=>ns.ps('home').filter(p=>p.filename===ns.getScriptName()&&p.pid!==ns.pid&&!p.args.some(a=>['--status','--stop','--restore'].includes(a)));
    const same=(a,b)=>a.filename===b.filename&&JSON.stringify(a.args)===JSON.stringify(b.args);
    async function restore(){
        for(const h of hosts())for(const p of ns.ps(h).filter(boost))if(ns.isRunning(p.pid)&&!ns.kill(p.pid)){moduleOutput(ns,'HACKER')('Recovery retained: worker stop failed');return;}
        if(!ns.fileExists(STATE,'home')){ns.rm(STOP,'home');return;}
        let state;try{state=JSON.parse(ns.read(STATE));if(!Array.isArray(state.processes))throw Error('invalid');}catch{moduleOutput(ns,'HACKER')('ERROR: Recovery file invalid; retained.');return;}
        let failed=0;
        for(const p of [...state.processes].sort((a,b)=>Number(a.filename==='startup.js')-Number(b.filename==='startup.js'))){
            if(!ns.serverExists(p.host)||!ns.hasRootAccess(p.host)){failed++;continue;}
            if(ns.ps(p.host).some(x=>same(x,p)))continue;
            if(p.host!=='home'&&!ns.fileExists(p.filename,p.host))await ns.scp(p.filename,p.host,'home');
            if(!ns.exec(p.filename,p.host,p.threads,...p.args)){failed++;moduleOutput(ns,'HACKER')('RESTORE FAILED: '+p.filename);}
        }
        if(!failed){ns.rm(STATE,'home');ns.rm(STOP,'home');moduleOutput(ns,'HACKER')('XP BOOSTER: restored.');}else moduleOutput(ns,'HACKER')('Recovery retained; retry --restore.');
    }
    if(flags.status){const ps=hosts().flatMap(h=>ns.ps(h).filter(boost));moduleOutput(ns,'HACKER')(`XP | Hack ${ns.getHackingLevel()} | ${ps.reduce((s,p)=>s+p.threads,0)} threads | recovery ${ns.fileExists(STATE,'home')}`);return;}
    if(flags.stop||flags.restore){if(other().length){await ns.write(STOP,'stop','w');moduleOutput(ns,'HACKER')('Stop requested; active booster will restore.');}else await restore();return;}
    if(other().length||ns.fileExists(STATE,'home')||ns.fileExists('/BAF/rep-booster-state.txt','home')||ns.ps('home').some(p=>['rep-booster.js','Booster/Rep/rep-booster.js'].includes(p.filename.replace(/^\//,'')))){moduleOutput(ns,'HACKER')('BLOCKED: active booster or recovery file.');return;}
    if(!Number.isFinite(goal)||goal<1||!['adaptive','full'].includes(mode)){moduleOutput(ns,'HACKER')('Invalid goal or mode.');return;}
    if(ns.getHackingLevel()>=goal){moduleOutput(ns,'HACKER')('Goal already reached.');return;}
    const config=loadConfig(ns);
    const ram=ns.getScriptRam(WORKER,'home');if(!(ram>0)){moduleOutput(ns,'HACKER')('Missing xp-worker.js');return;}
    function bestTarget(){let best=null, score=-1;const player=ns.getPlayer(), formulas=ns.fileExists('Formulas.exe','home');const network=discover(),excluded=mode==='adaptive'?adaptiveXpTargets(ns,network):new Set();for(const h of network){
        if(excluded.has(h))continue;
        if(h==='home'||!ns.hasRootAccess(h)||ns.getServerMaxMoney(h)<=0||ns.getServerRequiredHackingLevel(h)>ns.getHackingLevel())continue;
        const s=ns.getServer(h);if(!(s.baseDifficulty>0))continue;
        let exp=3+0.3*s.baseDifficulty, time=ns.getWeakenTime(h);
        if(formulas){try{exp=ns.formulas.hacking.hackExp(s,player);time=ns.formulas.hacking.weakenTime(s,player);}catch{}}
        const value=exp/Math.max(1,time);if(Number.isFinite(value)&&value>score){best=h;score=value;}
    }return best;}
    let target=bestTarget();if(!target){moduleOutput(ns,'HACKER')('No eligible XP target.');return;}
    const processes=[];
    if(mode==='full')for(const h of hosts())for(const p of ns.ps(h))if(supervisors.includes(p.filename))processes.push({host:h,filename:p.filename,threads:p.threads,args:p.args});
    ns.rm(STOP,'home');await persistBoosterSession(ns,STATE,{processes,mode,goal,target,started:Date.now()});
    try{
        if(ns.fileExists(STOP,'home')||isLocked(ns,'augmentation-lock'))return;
        if(mode==='full'){
            suspendIncome(ns,hosts());
        }else if(incomeTargets(ns,discover()).has(target)){
            moduleOutput(ns,'HACKER')('BLOCKED: income target changed during reservation');return;
        }
        let serial=0, prev=ns.getPlayer().exp.hacking, last=Date.now();
        moduleOutput(ns,'HACKER')(`XP BOOSTER v3 | ${mode} | ${target} | goal ${goal}`);
        while(ns.getHackingLevel()<goal&&!ns.fileExists(STOP,'home')&&!isLocked(ns,'augmentation-lock')){
            const reservation=xpTargetReservation(ns);
            if(!reservation.ok||reservation.target!==target||(mode==='adaptive'&&incomeTargets(ns,discover()).has(target))){moduleOutput(ns,'HACKER')('STOP: target reservation changed or income conflict');break;}
            let total=0, machines=0;
            for(const h of hosts()){
                const reserve=h==='home'?commandReserve(ns,config.resources.homeReserveGb):0;
                await launchXpHost(ns,{host:h,script:WORKER,ram,reserve,args:[target,TAG,ns.pid,++serial],
                    allowed:host=>boosterHostEligible(ns,host,mode)&&!ns.fileExists(STOP,'home')&&
                        !isLocked(ns,'augmentation-lock')&&xpTargetReservation(ns).target===target&&ns.getHackingLevel()<goal});
                if(!ns.serverExists(h)||!ns.hasRootAccess(h))continue;
                const count=ns.ps(h).filter(boost).reduce((sum,p)=>sum+p.threads,0);if(count){machines++;total+=count;}
            }
            const now=Date.now(),xp=ns.getPlayer().exp.hacking;
            moduleOutput(ns,'HACKER','log')(`Hack ${ns.getHackingLevel()}/${goal} | ${machines} hosts | ${total} threads | ${((xp-prev)*1000/Math.max(1,now-last)).toFixed(1)} total XP/s | ${target}`);
            prev=xp;last=now;await ns.sleep(CHECK);
        }
    }finally{await restore();}
}
