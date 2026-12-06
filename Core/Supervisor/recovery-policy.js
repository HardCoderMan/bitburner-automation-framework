// Bounded restart attempts and income monitoring; no reset or stock actions.
export function retryDelay(failures, interval=15000){return Math.min(300000, interval*2**Math.min(8,Math.max(0,failures-1)));}
export function createRecoveryPolicy({clock=Date.now,interval=15000,stallMs=600000}={}){
 const retries=new Map();let income=null,changedAt=0,reported=false;
 return {
  canStart(id){return clock()>=(retries.get(id)?.next??0);},
  attempt(id){const count=(retries.get(id)?.count??0)+1;retries.set(id,{count,next:clock()+retryDelay(count,interval),since:clock()});},
  observe(id,running){const r=retries.get(id);if(r&&running&&clock()-r.since>=300000)retries.delete(id);},
  income(value,eligible){const now=clock();if(!eligible||!Number.isFinite(value)||income===null||value!==income){income=Number.isFinite(value)?value:null;changedAt=now;reported=false;return false;}if(!reported&&now-changedAt>=stallMs){reported=true;return true;}return false;}
 };
}
export const legacyNames=new Set(['startup.js','root-manager.js','note-scanner.js','contract-solver.js','hacknet-manager.js','cloud-manager.js','scheduler.js','cloud-batch-manager.js','stock-manager.js','home-share-manager.js','worker.js','batch-loop.js','batch-worker.js','share-ram.js','rep-booster.js','hacker-booster.js','xp-worker.js']);
export function legacyConflict(ns){const seen=new Set(['home']),q=['home'];for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}try{for(const h of ns.cloud.getServerNames())seen.add(h);}catch{}for(const h of seen)if(ns.hasRootAccess(h)&&ns.ps(h).some(p=>legacyNames.has(p.filename.replace(/^\//,''))))return true;return false;}
