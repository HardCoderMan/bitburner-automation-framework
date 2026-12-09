import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectRemoteLease,schedulerLeaseAllows,acquireRemoteLease,holdsRemoteLease,releaseRemoteLease,REMOTE_RAM_KEY,REMOTE_RAM_TTL} from '../../Core/Resources/remote-ram-lease.js';
import {readState} from '../../Core/State/state.js';
import {reconcileSchedulerHost} from '../../Manager/Hacking/scheduler.js';
const owner={filename:'Manager/Contract/contract-broker.js',pid:9,args:['--once']};
const lease={pid:9,host:'iron-gym',ram:25.05,token:'job',created:1000,expires:1000+REMOTE_RAM_TTL};
const record={status:'active',data:{lease}};
test('host-specific lease excludes scheduler only during live owner and lifetime',()=>{
 assert.equal(schedulerLeaseAllows(record,[owner],'iron-gym',1001),false);
 assert.equal(schedulerLeaseAllows(record,[owner],'foodnstuff',1001),true);
 assert.equal(schedulerLeaseAllows(record,[],'iron-gym',1001),true);
 assert.equal(schedulerLeaseAllows(record,[owner],'iron-gym',lease.expires),true);
 assert.equal(schedulerLeaseAllows(record,[{...owner,pid:10}],'iron-gym',1001),true);
 assert.equal(inspectRemoteLease({status:'invalid'},[owner],1001).status,'unknown');
 assert.equal(schedulerLeaseAllows({status:'invalid'},[owner],'foodnstuff',1001),false);
 assert.equal(schedulerLeaseAllows({status:'invalid'},[],'foodnstuff',1001),true);
});
test('verified acquire and token-scoped release do not overwrite a live lease',async()=>{
 const files=new Map(),ns={pid:9,ps:()=>[owner],getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);}};
 assert.equal(await acquireRemoteLease(ns,'iron-gym',25.05,'job'),true);
 assert.equal(holdsRemoteLease(ns,'iron-gym',25.05,'job'),true);
 assert.equal(await acquireRemoteLease(ns,'foodnstuff',2,'other'),false);
 await releaseRemoteLease(ns,'other');assert.equal(holdsRemoteLease(ns,'iron-gym',25.05,'job'),true);
 await releaseRemoteLease(ns,'job');assert.equal(readState(ns,REMOTE_RAM_KEY).data.lease,null);
 assert.equal(await acquireRemoteLease(ns,'foodnstuff',2,'next'),true);
});
test('scheduler revalidates a newly reserved host after staging without killing workers; restores after release',async()=>{
 let blocked=false,ps=[{filename:'Worker/Hacking/worker.js',pid:2,threads:1,args:['n00dles',7]}],killed=[];
 const ns={ps:()=>ps,getServerMaxRam:()=>8,getServerUsedRam:()=>ps.reduce((a,p)=>a+p.threads*2,0),getScriptRam:()=>2,scp:async()=>{blocked=true;return true;},kill:pid=>{killed.push(pid);ps=[];return true;},exec:(filename,h,threads,...args)=>{ps=[{filename,pid:3,threads,args}];return 3;}};
 const options={host:'iron-gym',script:'Worker/Hacking/worker.js',version:7,targets:['n00dles'],preferredTarget:'n00dles',ramCost:2,allowed:h=>!blocked};
 assert.equal((await reconcileSchedulerHost(ns,options)).status,'blocked');assert.deepEqual(killed,[]);
 blocked=false;ns.scp=async()=>true;assert.equal((await reconcileSchedulerHost(ns,options)).status,'started');assert.deepEqual(killed,[2]);assert.equal(ps[0].threads,4);
});

test('multiple broker owners fail closed even before any lease record exists',()=>{
 const owners=[owner,{...owner,pid:10}];
 for(const status of ['missing','stale','invalid'])assert.equal(inspectRemoteLease({status},owners,1001).status,'unknown');
 assert.equal(schedulerLeaseAllows({status:'missing'},owners,'iron-gym',1001),false);
 assert.equal(schedulerLeaseAllows({status:'missing'},[owner],'iron-gym',1001),true);
});
