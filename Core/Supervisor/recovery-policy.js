// Bounded restart attempts and income monitoring; no reset or stock actions.
export function retryDelay(failures, interval=15000){return Math.min(300000, interval*2**Math.min(8,Math.max(0,failures-1)));}
export function createRecoveryPolicy({clock=Date.now,interval=15000,stallMs=600000,initial={}}={}){
 const retries=new Map();
 if(!initial||typeof initial!=='object'||Array.isArray(initial))throw Error('Invalid retry history');
 for(const [id,r] of Object.entries(initial)){if(!r||!Number.isSafeInteger(r.count)||r.count<1||r.count>100||!Number.isFinite(r.since)||r.since<0||r.since>clock()||!Number.isFinite(r.next)||r.next<r.since||r.next>r.since+300000||!(r.runningSince===undefined||(Number.isFinite(r.runningSince)&&r.runningSince>=r.since&&r.runningSince<=clock())))throw Error('Invalid retry history');retries.set(id,{...r,runningSince:undefined});}let income=null,changedAt=0,reported=false;
 const recordLaunchAttempt=id=>{const count=Math.min(100,(retries.get(id)?.count??0)+1);retries.set(id,{count,next:clock()+retryDelay(count,interval),since:clock()});};
 return {
  clear(id){retries.delete(id);},
  canStart(id){return clock()>=(retries.get(id)?.next??0);},
  recordLaunchAttempt,
  'attempt':recordLaunchAttempt, // compatibility for existing policy callers
  observe(id,running){
   const r=retries.get(id);if(!r)return;
   // Boolean true remains supported for callers without process identity.
   const identity=running===true?true:Number.isSafeInteger(running)&&running>0?running:null;
   if(identity===null){delete r.runningSince;delete r.runningIdentity;return;}
   if(r.runningSince===undefined||r.runningIdentity!==identity){r.runningSince=clock();r.runningIdentity=identity;}
   if(clock()-r.runningSince>=300000)retries.delete(id);
  },
  snapshot(){return Object.fromEntries([...retries].map(([id,r])=>[id,{count:r.count,next:r.next,since:r.since}]));},
  income(value,eligible){const now=clock();if(!eligible||!Number.isFinite(value)||income===null||value!==income){income=Number.isFinite(value)?value:null;changedAt=now;reported=false;return false;}if(!reported&&now-changedAt>=stallMs){reported=true;return true;}return false;}
 };
}
export const legacyNames=new Set(['startup.js','root-manager.js','note-scanner.js','contract-solver.js','hacknet-manager.js','cloud-manager.js','scheduler.js','cloud-batch-manager.js','stock-manager.js','home-share-manager.js','worker.js','batch-loop.js','batch-worker.js','share-ram.js','rep-booster.js','hacker-booster.js','xp-worker.js']);
export function legacyConflict(ns){const seen=new Set(['home']),q=['home'];for(let i=0;i<q.length;i++)for(const h of ns.scan(q[i]))if(!seen.has(h)){seen.add(h);q.push(h);}try{for(const h of ns.cloud.getServerNames())seen.add(h);}catch{}for(const h of seen)if(ns.hasRootAccess(h)&&ns.ps(h).some(p=>legacyNames.has(p.filename.replace(/^\//,''))))return true;return false;}

// Process inventory uses canonical paths; maintenance is not an authorization to kill.
export function maintenanceActive(processes){
 return processes.some(p=>{
  const name=p.filename.replace(/^\//,'');
  if(name==='Core/Supervisor/system.js'){
   if(!Array.isArray(p.args))return true;
   if(p.args.includes('--check')||p.args.includes('--dry-run'))return false;
   // start/restart launch a new supervisor and wait for its service verification.
   // That new supervisor must not wait for the launcher to exit.
   return ['stop','restore'].includes(p.args[0]);
  }
  // The updater already stops and verifies all managed processes before writes,
  // then launches the new Supervisor and verifies services while still running.
  // Blocking that Supervisor on the updater PID would deadlock verification.
  // Read-only package previews must not pause automation.
  if(p.args?.includes('--check')||p.args?.includes('--list'))return false;
  return ['Tools/Rollback/','Tools/Installer/'].some(prefix=>name.startsWith(prefix));
 });
}
