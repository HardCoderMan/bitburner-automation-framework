import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareRemoteCapacity,restoreRemoteStarter,stopRemoteJob} from '../../Core/Resources/manager-placement.js';
import {remoteRamAvailableToScheduler} from '../../Core/Resources/remote-ram-lease.js';
const worker={filename:'Worker/Hacking/worker.js',pid:2,threads:4,args:['n00dles',7]},job={filename:'Worker/Contract/contract-job.js',pid:3,threads:1,args:['--inspect',9,'token','{}']};
function fixture(){let rows=[worker],allowed=true,usedExtra=0;const calls=[];const ns={serverExists:()=>true,hasRootAccess:()=>true,ps:h=>h==='home'?[]:rows,getServerMaxRam:()=>8,getServerUsedRam:()=>rows.reduce((n,p)=>n+p.threads*2,usedExtra),getScriptRam:()=>2,kill:pid=>{calls.push(['kill',pid]);rows=rows.filter(p=>p.pid!==pid);return true;},exec:(filename,h,threads,...args)=>{calls.push(['exec',filename,h,threads,...args]);rows.push({filename,pid:4,threads,args});return 4;}};const options={allowed:()=>allowed,cloudHosts:()=>[],targetAllowed:()=>true};return {ns,options,calls,rows:()=>rows,setRows:r=>rows=r,setAllowed:v=>allowed=v,setExtra:v=>usedExtra=v};}
test('lease-held reclaim restores exact removed starter before release',()=>{
 const f=fixture(),removed=[];assert.equal(prepareRemoteCapacity(f.ns,'iron-gym',6,{...f.options,onRemoved:r=>removed.push(r)}).ok,true);
 assert.equal(removed.length,1);assert.deepEqual(removed[0].worker,worker);
 assert.deepEqual(restoreRemoteStarter(f.ns,'iron-gym',removed,f.options),{status:'restored',pid:4});
 assert.deepEqual(f.rows(),[{...worker,pid:4}]);
});
test('unverified kill is never recorded as reclaim',()=>{
 const f=fixture(),removed=[];f.ns.kill=()=>true;
 assert.equal(prepareRemoteCapacity(f.ns,'iron-gym',6,{...f.options,onRemoved:r=>removed.push(r)}).reason,'stop unverified');
 assert.deepEqual(removed,[]);assert.equal(f.rows().length,1);
});
test('restore fails closed on surviving child, policy change or partial RAM',()=>{
 const f=fixture(),removed=[{worker,cost:2}];f.setRows([job]);
 assert.equal(restoreRemoteStarter(f.ns,'iron-gym',removed,f.options).status,'deferred');
 f.setRows([]);f.setAllowed(false);assert.equal(restoreRemoteStarter(f.ns,'iron-gym',removed,f.options).status,'deferred');
 f.setAllowed(true);f.setExtra(2);assert.equal(restoreRemoteStarter(f.ns,'iron-gym',removed,f.options).status,'deferred');
 assert.equal(f.calls.length,0);
});
test('child cancellation requires exact identity and scheduler blocks surviving child',()=>{
 const f=fixture();f.setRows([job]);
 assert.equal(remoteRamAvailableToScheduler(f.ns,'iron-gym'),false);
 assert.equal(stopRemoteJob(f.ns,'iron-gym',3,['wrong']),false);assert.equal(f.calls.length,0);
 assert.equal(stopRemoteJob(f.ns,'iron-gym',3,job.args),true);
 assert.equal(remoteRamAvailableToScheduler(f.ns,'iron-gym'),true);
});
