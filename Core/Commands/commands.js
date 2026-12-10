import {advancedEntry} from '../Resources/advanced-entrypoints.js';
import {bootstrapFlags,earlyStartPlan} from '../Bootstrap/options.js';
import {ROUTES} from './routes.js';
import {advancedAccess,ADVANCED} from '../Capabilities/advanced-access.js';
import {singularityAccess} from '../Capabilities/access.js';
import { VERSION } from '../Version/version.js';
import { createLogger } from '../Logger/logger.js';
export const COMMANDS_VERSION = '1.10.0';
export const ENTRY = '/Core/Commands/commands.js';
export const ALIASES = Object.freeze({baf: `home; run ${ENTRY}`, 'find-server': `home; run ${ENTRY} find-server`});

export {ROUTES};
function dispatch(ns, log, command, args) {
    let path = ROUTES[command];
    if(ADVANCED.includes(command)&&advancedAccess(ns,command)!==true)return log.warn(`${command}: LOCKED or access unknown; see baf capabilities`);
    if (['faction','aug-purchase'].includes(command)||command==='home-upgrade'||command==='programs'||(command==='augmentation'&&args[0]==='--install')||(command==='backdoor'&&args.includes('--apply'))) {
        const access=singularityAccess(ns);
        if(access!==true){log.warn(access===false?'Singularity LOCKED: BitNode 4 / Source-File 4 required':'Singularity access could not be verified');return;}
    }
    if(command==='augmentation'&&args[0]==='--install')path='/Manager/Augmentation/reset-manager.js';
    if(command==='home-upgrade'){if(args.some(a=>!['--check','--apply','--cores'].includes(a))||(args.includes('--check')&&args.includes('--apply'))){log.warn('Usage: baf home-upgrade [--check|--apply] [--cores]');return;}path=args.includes('--cores')?'/Manager/Home/core-upgrade.js':'/Manager/Home/ram-upgrade.js';}
    if(command==='backdoor'&&!args.includes('--apply'))path='/Manager/Backdoor/backdoor-check.js';
    if(['network','acceptance','check'].includes(command) && args.length) return log.warn('Usage: baf '+command);
    if(command==='income' && (args.length>1 || (args.length===1 && (!Number.isSafeInteger(Number(args[0])) || Number(args[0])<1)))) return log.warn('Usage: baf income [seconds]');
    let forwarded = [...args];
    if(['start','stop','status','restart','restore'].includes(command)) forwarded=[command,...args];
    if(command==='bootstrap'&&!(args.length===1&&args[0]==='--stop')&&!bootstrapFlags(args))return log.warn('Usage: baf bootstrap [--invest] [--advanced] or --stop');
    if (['capabilities','dashboard','shell','doctor'].includes(command) && args.length) { log.warn('Usage: baf capabilities'); return; }
    if (command === 'rollback' && (args.length > 2 || args.some(a => !['--check','--list','--apply','--dry-run','--yes'].includes(a)))) { log.warn('Usage: baf rollback [--check|--list|--yes]'); return; }
    if (command === 'update') {
        let mode = null, ref = null, live=false;
        for (let i=0;i<args.length;i++) {
            const a=args[i];
            if (['--check','--dry-run','--apply'].includes(a) && !mode) mode=a==='--dry-run'?'--check':a;
            else if(a==='--live'&&!live) live=true;
            else if (a==='--ref' && ref===null && typeof args[i+1]==='string' && /^[A-Za-z0-9._/-]+$/.test(args[i+1])) ref=args[++i];
            else { log.warn('Usage: baf update [--check|--dry-run] [--ref REF]'); return; }
        }
        forwarded=[mode || '--apply', ...(ref===null?[]:['--ref',ref]),...(live?['--live']:[])];
    }
    if (command==='rollback') { if(args.includes('--check')||args.includes('--dry-run')||args.includes('--list')) {if(args.length!==1)return log.warn('Conflicting rollback options');forwarded=[args.includes('--list')?'--list':'--check'];} else forwarded=['--apply',...(args.includes('--yes')?['--yes']:[])]; }
    return launchTool(ns,log,command,'/'+advancedEntry(path,forwarded),forwarded);
}

// Separate process boundaries keep high-cost UI APIs out of the core dispatcher.
export function launchTool(ns,log,command,path,forwarded){
    if (ns.getHostname()!=='home') { log.warn('Run BAF commands on home.'); return; }
    if(command==='stop'&&ns.getServerMaxRam('home')<=16){
        const opts=forwarded.slice(1),preview=opts.includes('--check')||opts.includes('--dry-run');
        if(forwarded[0]!=='stop'||opts.some(a=>!['--check','--dry-run','--apply'].includes(a))||opts.length>1){log.warn('Usage: baf stop [--check|--dry-run|--apply]');return;}
        path='/Core/Bootstrap/stop-workers.js';forwarded=['--stop-controller',...(preview?['--check']:[])];
    }
    if (!ns.fileExists(path,'home')) { log.error(`Missing tool: ${path}. Install it first.`); return; }
    const ram=ns.getScriptRam(path,'home');
    const own=ns.getRunningScript();
    const free=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+(own?.ramUsage||0)*(own?.threads||0);
    if(command==='start'&&bootstrapFlags(forwarded.slice(1))){
        const cost=p=>ns.getScriptRam(p,'home');
        const bootstrap='/Core/Bootstrap/bootstrap.js';
        const mode=earlyStartPlan({max:ns.getServerMaxRam('home'),free,system:ram,supervisor:cost('Core/Supervisor/supervisor.js'),scheduler:cost('Manager/Hacking/scheduler.js'),root:cost('Manager/Root/root-manager.js'),commands:Math.max(cost('Core/Commands/commands.js'),cost('Core/Diagnostics/health.js'),ram),bootstrap:cost(bootstrap),args:forwarded.slice(1)});
        if(mode==='bootstrap'&&ns.fileExists(bootstrap,'home')){log.info('Low Home RAM: starting Bootstrap; managed handoff when capacity permits.');return ns.spawn(bootstrap,{threads:1,spawnDelay:0},...forwarded.slice(1));}
    }
    if (!(ram>0) || !Number.isFinite(ram)) { log.error(`Invalid script or RAM estimate: ${path}`); return; }
    if(ram>free){log.error(`RAM required ${ram.toFixed(2)} GB; available ${free.toFixed(2)} GB; shortfall ${(ram-free).toFixed(2)} GB: ${path}`);return;}
    log.info(`${command.toUpperCase()}: Starting ${forwarded.join(' ') || 'report'}; results will appear in terminal.`);
    // Exit the dispatcher before package tools check for running Core scripts.
    ns.spawn(path,{threads:1,spawnDelay:0},...forwarded);
}

export async function main(ns) {
    const log = createLogger(ns, 'COMMANDS', {output: 'terminal'});
    const [command = 'help', ...args] = ns.args;
    switch (command) {
        case 'upgrade': case 'update': case 'updater': return dispatch(ns, log, 'update', args);
        case 'start': case 'stop': case 'status': case 'restart': case 'restore':
        case 'faction': case 'aug-purchase': case 'augmentation': case 'home-upgrade': case 'programs': case 'backdoor': case 'darknet': case 'ipvgo':
        case 'gang': case 'corporation': case 'bladeburner': case 'sleeve': case 'stanek':
        case 'check': case 'progression': case 'infiltration': case 'audit': case 'acceptance': case 'network': case 'income': case 'health': case 'performance': case 'progress-test': case 'bootstrap': case 'doctor': case 'shell': case 'dashboard': case 'rollback': case 'capabilities': return dispatch(ns, log, command, args);
        case 'help':
            log.info('BAF Commands: help, version, capabilities, update, upgrade, check, rollback, aliases, find-server, dashboard, shell, doctor, audit, acceptance, health, network, income, performance, progress-test, bootstrap, start, stop, status, restart, restore, home-upgrade, programs, backdoor, darknet, ipvgo, faction, aug-purchase, augmentation, gang, corporation, bladeburner, sleeve, stanek, progression, infiltration');
            return;
        case 'version': log.info(`BAF v${VERSION} (Commands v${COMMANDS_VERSION})`); return;
        case 'find-server': {
            const target = args[0];
            if (typeof target !== 'string' || !/^[A-Za-z0-9_.-]+$/.test(target) || args.slice(1).some(a => a !== '--plain')) { log.warn('Usage: find-server <hostname> [--plain]'); return; }
            return launchTool(ns,log,'find-server','/Core/Terminal/terminal.js',args);
        }
        case 'aliases': {
            if (args.length !== 1 || !['install','remove'].includes(args[0])) { log.warn('Usage: baf aliases install|remove'); return; }
            return launchTool(ns,log,'aliases','/Core/Commands/alias-tools.js',args);
        }
        default: { const suggestion=nearestCommand(String(command)); log.warn(`Unknown command: ${String(command)}. ${suggestion?`Did you mean: baf ${suggestion}? `:""}Use baf help.`); }
    }
}

export function nearestCommand(input){
 const distance=(a,b)=>{let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+Number(a[i-1]!==b[j-1]));row=next;}return row[b.length];};
 const ranked=[...Object.keys(ROUTES),'help','version','aliases','find-server'].map(k=>[k,distance(input.toLowerCase(),k)]).sort((a,b)=>a[1]-b[1]);return ranked[0][1]<=3&&ranked[0][1]<ranked[1][1]?ranked[0][0]:null;
}
