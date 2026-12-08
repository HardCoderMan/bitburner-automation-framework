import test from 'node:test';
import assert from 'node:assert/strict';
import {planWorkerPlacement,canHandoff} from '../../Core/Resources/placement.js';
import {ownsBootstrap,bootstrapConflict,deployBootstrap,WORKER} from '../../Core/Bootstrap/bootstrap.js';
const row=(host,max,used=0,reserve=0,rooted=true,occupied=false)=>({host,max,used,reserve,rooted,occupied});
test('placement uses per-host free RAM, prioritizes remote, excludes invalid and occupied hosts',()=>{
 assert.deepEqual(planWorkerPlacement([row('home',8,3,1),row('small',1),row('food',16,2),row('locked',32,0,0,false),row('busy',32,0,0,true,true),row('bad',4,5)],2),[{host:'food',threads:7},{host:'home',threads:2}]);
 assert.deepEqual(planWorkerPlacement([row('a',1),row('b',1)],2),[]);
});
test('handoff waits for both launch overlap and steady-state control capacity',()=>{
 const base={system:7,supervisor:8,scheduler:7.2,root:2.6,commands:10.45};
 assert.equal(canHandoff({...base,max:8,free:3}),false);
 assert.equal(canHandoff({...base,max:16,free:15}),false);
 assert.equal(canHandoff({...base,max:32,free:14}),false);
 assert.equal(canHandoff({...base,max:32,free:25}),true);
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
