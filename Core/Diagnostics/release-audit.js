import {ADVANCED_LIGHT_PATHS} from '../Resources/advanced-entrypoints.js';
import {MODULES} from '../Registry/modules.js';
import {ROUTES} from '../Commands/routes.js';
import {createLogger} from '../Logger/logger.js';
import {VERSION} from '../Version/version.js';
export function auditPaths(ns, paths=[...Object.values(ROUTES),...MODULES.map(m=>m.script),...ADVANCED_LIGHT_PATHS]) {
 const unique=[...new Set(paths.map(p=>p.replace(/^\//,'')))].sort();
 return unique.map(path=>({path,present:ns.fileExists(path,'home'),ram:ns.fileExists(path,'home')?ns.getScriptRam(path,'home'):0}));
}
export async function main(ns){const log=createLogger(ns,'AUDIT',{output:'terminal'});if(ns.args.length||ns.getHostname()!=='home')return log.warn('Usage: baf audit (home)');const rows=auditPaths(ns),bad=rows.filter(r=>!r.present||!Number.isFinite(r.ram)||r.ram<=0);for(const r of bad)log.error(`${r.path}: missing or invalid`);log.info(`BAF ${VERSION}: ${rows.length-bad.length}/${rows.length} registered entry points valid`);await ns.write('/BAF/release-audit.txt',JSON.stringify({version:VERSION,time:new Date().toISOString(),rows,bad},null,2),'w');if(bad.length)log.warn('Audit failed');else log.success('Entry point audit passed; runtime acceptance not verified');}
