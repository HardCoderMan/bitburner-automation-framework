import {MODULES} from '../Registry/modules.js';
import {collectCapabilities} from '../Capabilities/capabilities.js';
import {createLogger} from '../Logger/logger.js';
export function assess(ns,caps){
 const paths=['Analyzer/Performance/performance-analyzer.js','Core/Diagnostics/health.js','Core/Commands/commands.js','Core/Supervisor/system.js','Core/Supervisor/supervisor.js','Tools/Installer/installer.js','Tools/Updater/updater.js','Tools/Rollback/rollback.js',...MODULES.map(m=>m.script),'Worker/Hacking/worker.js','Worker/Batch/batch-loop.js','Worker/Batch/batch-worker.js','Worker/Share/share-ram.js'];
 const missing=paths.filter(p=>!ns.fileExists(p,'home'));
 const max=ns.getServerMaxRam('home'),free=Math.max(0,max-ns.getServerUsedRam('home'));
 const eligible=MODULES.filter(m=>m.kind!=='manual'&&(m.requires??[]).every(k=>caps.flags[k]===true));
 const ram=eligible.map(m=>({id:m.id,ram:ns.getScriptRam(m.script,'home')}));
 return {missing,max,free,ram,supervisorRam:ns.getScriptRam('Core/Supervisor/supervisor.js','home')};
}
export async function main(ns){
 const log=createLogger(ns,'READINESS',{output:'terminal'});
 if(ns.getHostname()!=='home')return log.warn('Run on home');
 const caps=collectCapabilities(ns),r=assess(ns,caps);
 log.info(`BitNode ${caps.currentNode} — home RAM ${r.free.toFixed(2)} / ${r.max.toFixed(2)} GB free`);
 for(const p of r.missing)log.warn(`Missing: ${p}`);
 for(const m of r.ram)log.info(`${m.id}: ${m.ram.toFixed(2)} GB per service`);
 log.info(`Supervisor: ${r.supervisorRam.toFixed(2)} GB; worker RAM and reserves are additional`);
 if(r.missing.length)log.warn('Installation incomplete');else log.success('Required files present');
 if(r.supervisorRam<=0||r.supervisorRam>r.free)log.warn('Supervisor cannot fit in currently free RAM');
 log.info('Read-only inventory; not a guarantee that the full system can start.');
}
