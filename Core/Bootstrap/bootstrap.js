// Low-RAM, opt-in starting mode for a fresh BitNode. No purchases or reset.
export async function main(ns){
 if(ns.getHostname()!=='home')return ns.tprint('Run on home');
 const worker='Worker/Hacking/worker.js', target='n00dles';
 const norm=s=>s.replace(/^\//,'');
 if(ns.ps('home').some(p=>p.pid!==ns.pid&&(/^(Core\/Supervisor\/|Manager\/|Booster\/|Worker\/)/.test(norm(p.filename))||['startup.js','worker.js'].includes(norm(p.filename))||norm(p.filename)===norm(ns.getScriptName()))))return ns.tprint('Stop existing automation before bootstrap');
 if(!ns.fileExists(worker,'home'))return ns.tprint('Worker missing; install BAF');
 if(!ns.hasRootAccess(target)){try{ns.nuke(target);}catch(e){return ns.tprint('Root unavailable: '+String(e));}}
 if(!ns.hasRootAccess(target))return ns.tprint('Root required');
 const ram=ns.getScriptRam(worker,'home'),self=ns.getRunningScript();
 const available=ns.getServerMaxRam('home')-ns.getServerUsedRam('home')+(self?.ramUsage??0)*(self?.threads??1);
 const threads=Math.floor((available-1.6)/ram);
 if(!(ram>0&&threads>=1))return ns.tprint('Insufficient RAM for starter worker');
 ns.tprint('BAF bootstrap: '+threads+' threads → '+target+'; stop this worker before full start');
 ns.spawn(worker,{threads,spawnDelay:0},target,'bootstrap');
}
