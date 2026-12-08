import {legacyNames} from '../Supervisor/recovery-policy.js';
export const WORKER='Worker/Hacking/worker.js',TARGET='n00dles';
const norm=s=>String(s).replace(/^\//,'');
export const ownsBootstrap=p=>norm(p.filename)===WORKER&&p.args?.length===2&&p.args[0]===TARGET&&p.args[1]==='bootstrap';
export function bootstrapConflict(processes,self){
 return processes.some(p=>p.pid!==self&&!ownsBootstrap(p)&&(legacyNames.has(norm(p.filename))||/^(Core\/Supervisor\/|Core\/Bootstrap\/|Manager\/|Booster\/|Worker\/|Tools\/(?:Installer|Updater|Rollback)\/)/.test(norm(p.filename))));
}
