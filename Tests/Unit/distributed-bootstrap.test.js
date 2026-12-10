import test from 'node:test';
import assert from 'node:assert/strict';
import {planWorkerPlacement,canHandoff,canReplacePhase} from '../../Core/Resources/placement.js';
import {ownsBootstrap,bootstrapConflict,deployBootstrap,WORKER} from '../../Core/Bootstrap/bootstrap.js';
const row=(host,max,used=0,reserve=0,rooted=true,occupied=false)=>({host,max,used,reserve,rooted,occupied});
test('placement uses per-host free RAM, prioritizes remote, excludes invalid and occupied hosts',()=>{
 assert.deepEqual(planWorkerPlacement([row('home',8,3,1),row('small',1),row('food',16,2),row('locked',32,0,0,false),row('busy',32,0,0,true,true),row('bad',4,5)],2),[{host:'food',threads:7},{host:'home',threads:2}]);
 assert.deepEqual(planWorkerPlacement([row('a',1),row('b',1)],2),[]);
});
test('handoff waits for both launch overlap and steady-state control capacity',()=>{
 const base={bootstrap:7,system:7,supervisor:8,scheduler:7.2,root:2.6,commands:10.45};
 assert.equal(canHandoff({...base,max:8,free:3}),false);
 assert.equal(canHandoff({...base,max:16,free:15}),false);
 assert.equal(canHandoff({...base,max:32,free:14}),false);
 assert.equal(canHandoff({...base,max:32,free:25}),true);
 assert.equal(canHandoff({...base,max:32,free:20}),false); // 5 GB unrelated RAM remains
 assert.equal(canHandoff({...base,max:32,free:26}),false); // impossible self accounting
});
test('bootstrap recognizes its exact worker protocol and blocks foreign automation',()=>{
 const p={pid:2,filename:WORKER,args:['n00dles','bootstrap']};
 assert.equal(ownsBootstrap(p),true);
 assert.equal(bootstrapConflict([p,{pid:3,filename:'manual.js',args:[]}],1),false);
 assert.equal(bootstrapConflict([{...p,args:['n00dles',7]}],1),true);
});
test('deployment rechecks capacity and ownership after copy',async()=>{
 let used=0,ps=[],calls=[];const ns={hasRootAccess:()=>true,ps:()=>ps,scp:async()=>{used=10;return true;},getScriptRam:()=>2,getServerMaxRam:()=>16,getServerUsedRam:()=>used,exec:(...a)=>{calls.push(a);return 3;}};
 assert.equal(await deployBootstrap(ns,'food',2,()=>true),3);
 assert.deepEqual(calls[0],[WORKER,'food',3,'n00dles','bootstrap']);
 ns.scp=async()=>{ps=[{filename:WORKER,args:['manual']}];return true;};
 assert.equal(await deployBootstrap(ns,'food',2,()=>true),0);
 assert.equal(calls.length,1);
});

import {reconcileSchedulerHost} from '../../Manager/Hacking/scheduler.js';
test('managed scheduler adopts only exact bootstrap workers and stages copy before replacement',async()=>{
 let ps=[{filename:WORKER,args:['n00dles','bootstrap'],threads:4,pid:5}],calls=[];
 const ns={ps:()=>ps,getScriptRam:()=>2,getServerMaxRam:()=>8,getServerUsedRam:()=>ps.length?8:0,scp:async()=>true,kill:pid=>{calls.push(['kill',pid]);ps=[];return true;},exec:(...a)=>{calls.push(a);return 9;}};
 const options={host:'food',script:WORKER,version:7,targets:['n00dles'],preferredTarget:'n00dles',ramCost:2,allowed:()=>true};
 assert.equal((await reconcileSchedulerHost(ns,options)).status,'foreign-worker');
 ns.scp=async()=>false;
 assert.equal((await reconcileSchedulerHost(ns,{...options,adoptBootstrap:true})).status,'copy-failed');
 assert.deepEqual(calls,[]);
 ns.scp=async()=>true;
 assert.equal((await reconcileSchedulerHost(ns,{...options,adoptBootstrap:true})).status,'started');
 assert.deepEqual(calls,[['kill',5],[WORKER,'food',4,'n00dles',7]]);
 ps=[{filename:WORKER,args:['food','bootstrap'],threads:4,pid:6}];
 assert.equal((await reconcileSchedulerHost(ns,{...options,adoptBootstrap:true})).status,'foreign-worker');
});

test('8 GB phase replacement only admits verified self RAM and fresh free capacity',()=>{
 const s={max:8,used:7,current:6,next:7};
 assert.equal(canReplacePhase(s),true);
 assert.equal(canReplacePhase({...s,used:8}),false);
 for(const patch of [{current:0},{current:8},{used:9},{next:0},{max:NaN}])assert.equal(canReplacePhase({...s,...patch}),false);
});
test('failed managed launch restores one eligible bootstrap worker without increasing threads',async()=>{
 let ps=[{filename:WORKER,args:['n00dles','bootstrap'],threads:3,pid:5}],calls=[];
 const ns={ps:()=>ps,getScriptRam:()=>2,getServerMaxRam:()=>8,getServerUsedRam:()=>ps.length?6:0,scp:async()=>true,kill:()=>{ps=[];return true;},exec:(...a)=>{calls.push(a);return calls.length===1?0:9;}};
 const r=await reconcileSchedulerHost(ns,{host:'food',script:WORKER,version:7,targets:['n00dles'],preferredTarget:'n00dles',ramCost:2,allowed:()=>true,adoptBootstrap:true});
 assert.equal(r.status,'bootstrap-restored');assert.deepEqual(calls,[[WORKER,'food',4,'n00dles',7],[WORKER,'food',3,'n00dles','bootstrap']]);
});

import {bootstrapHealth,bootstrapHealthMessage} from '../../Core/Bootstrap/ownership.js';
const controller={host:'home',filename:'Core/Bootstrap/bootstrap.js',pid:36,args:[]};
const remoteWorker={host:'n00dles',filename:WORKER,pid:32,args:['n00dles','bootstrap']};
test('early health recognizes one controller and remote worker without managed Supervisor',()=>{
 const r=bootstrapHealth([controller,remoteWorker,{host:'home',filename:'Core/Supervisor/system.js',pid:37,args:['status']},{host:'foodnstuff',filename:'manual.js',pid:40,args:[]}],37);
 assert.equal(r.status,'ACTIVE');assert.equal(r.remote,1);assert.match(bootstrapHealthMessage(r),/PID 36/);
 assert.equal(bootstrapHealth([controller],37).status,'STARTING');
 assert.equal(bootstrapHealth([remoteWorker],37).status,'INSPECT');
 assert.equal(bootstrapHealth([controller,remoteWorker],37,true).status,'PAUSED');
 assert.equal(bootstrapHealth([],37),null);
});
test('early health recognizes valid sequential phases and refuses duplicates or foreign automation',()=>{
 assert.equal(bootstrapHealth([{...controller,filename:'Core/Bootstrap/faction-advice.js'},remoteWorker],37).status,'ACTIVE');
 assert.equal(bootstrapHealth([controller,{...controller,pid:40},remoteWorker],37).status,'CONFLICT');
 assert.equal(bootstrapHealth([controller,remoteWorker,{...remoteWorker,pid:40}],37).status,'CONFLICT');
 assert.equal(bootstrapHealth([controller,{...remoteWorker,args:['n00dles',7]}],37).status,'CONFLICT');
 assert.equal(bootstrapHealth([{...controller,args:['--auto-reset']},remoteWorker],37).status,'INSPECT');
});

import {bootstrapStopPlan,main as stopBootstrap} from '../../Core/Bootstrap/stop-workers.js';
test('low-RAM stop admits only a valid controller and tagged workers; preserves unrelated jobs',()=>{
 const manual={host:'home',filename:'test-keep.js',pid:47,args:[]},self={host:'home',filename:'Core/Bootstrap/stop-workers.js',pid:48,args:['--stop-controller']};
 const rows=[controller,remoteWorker,manual,self];
 const r=bootstrapStopPlan(rows,48,{stopController:true});
 assert.equal(r.controller.pid,36);assert.deepEqual(r.workers.map(p=>p.pid),[32]);
 assert.ok(bootstrapStopPlan(rows,48).blocked);
 assert.ok(bootstrapStopPlan(rows,48,{stopController:true,locked:true}).blocked);
 assert.ok(bootstrapStopPlan([...rows,{...remoteWorker,pid:49,args:['n00dles',7]}],48,{stopController:true}).blocked);
 assert.ok(bootstrapStopPlan([...rows,{host:'home',filename:'Core/Supervisor/supervisor.js',pid:49,args:['--managed']}],48,{stopController:true}).blocked);
 assert.ok(bootstrapStopPlan([{...controller,args:['--auto-reset']},self],48,{stopController:true}).blocked);
});
test('low-RAM preview leaves processes untouched; actual stop removes controller before workers',async()=>{
 const self={host:'home',filename:'Core/Bootstrap/stop-workers.js',pid:48,args:['--stop-controller','--check']},manual={host:'home',filename:'test-keep.js',pid:47,args:[]};
 let running=[controller,remoteWorker,manual,self],killed=[],output=[];
 const ns={pid:48,args:self.args,getHostname:()=> 'home',scan:h=>h==='home'?['n00dles']:['home'],hasRootAccess:()=>true,
 ps:h=>running.filter(p=>p.host===h),getResetInfo:()=>({currentNode:1,lastNodeReset:1,lastAugReset:1}),fileExists:()=>false,read:()=>'',kill:pid=>{killed.push(pid);running=running.filter(p=>p.pid!==pid);return true;},tprint:s=>output.push(s)};
 assert.equal(bootstrapConflict(running,controller.pid),false);
 await stopBootstrap(ns);assert.deepEqual(killed,[]);assert.match(output.at(-1),/no changes/);
 ns.args=['--stop-controller'];self.args=ns.args;await stopBootstrap(ns);assert.deepEqual(killed,[36,32]);assert.deepEqual(running.map(p=>p.pid),[47,48]);assert.match(output.at(-1),/Bootstrap stopped/);
});
test('Bootstrap does not exit because an exact read-only system status or stop preview runs',()=>{
 assert.equal(bootstrapConflict([controller,remoteWorker,{pid:99,filename:'Core/Supervisor/system.js',args:['status']}],controller.pid),false);
 assert.equal(bootstrapConflict([controller,remoteWorker,{pid:99,filename:'Core/Bootstrap/stop-workers.js',args:['--stop-controller']}],controller.pid),true);
});
