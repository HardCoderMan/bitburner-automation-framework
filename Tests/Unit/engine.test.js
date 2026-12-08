import test from 'node:test';import assert from 'node:assert/strict';
import {fullSession,managedFullReady,suspendIncome,incomeStopPlan,persistBoosterSession,availableBudget} from '../../Core/Resources/engine.js';
import {hashMode,hashOptions,hashCycle} from '../../Manager/Hacknet/hash-engine.js';
test('full session is fail closed and adaptive does not pause',()=>{const ns={fileExists:p=>p.includes('rep-'),read:()=>'{"mode":"adaptive"}'};assert.equal(fullSession(ns),false);ns.read=()=>'{"mode":"full"}';assert.equal(fullSession(ns),true);ns.read=()=>'{';assert.equal(fullSession(ns),true);});
test('full boost requires managed supervisor',()=>{const ns={ps:()=>[{filename:'/Core/Supervisor/supervisor.js',args:['--managed']}]};assert.equal(managedFullReady(ns),true);ns.ps=()=>[];assert.equal(managedFullReady(ns),false);});
test('suspend parents first and retain unrelated jobs',()=>{
 const jobs={home:[{pid:1,filename:'Manager/Hacking/scheduler.js',args:[]},{pid:2,filename:'Manager/Stock/stock-manager.js',args:[]},{pid:3,filename:'Worker/Share/share-ram.js',args:['baf-home-share']}],
 cloud:[{pid:4,filename:'Worker/Batch/batch-loop.js',args:['foodnstuff',14,4]},{pid:5,filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','hack',0,'4:1',1]}]};
 const killed=[];const ns={ps:h=>jobs[h].filter(p=>!killed.includes(p.pid)),isRunning:p=>!killed.includes(p),kill:p=>{killed.push(p);return true;}};
 suspendIncome(ns,['home','cloud','cloud']);assert.deepEqual(killed,[1,4,3,5]);
});
test('full mode preflights every host before stopping any process',()=>{
 const jobs={home:[{pid:1,filename:'Manager/Hacking/scheduler.js',args:[]}],
 remote:[{pid:2,filename:'Worker/Hacking/worker.js',args:['foodnstuff']}]};
 const ns={ps:h=>jobs[h],isRunning:()=>true,kill:()=>assert.fail('must not kill')};
 assert.equal(incomeStopPlan(ns,['remote']).ok,false);
 assert.throws(()=>suspendIncome(ns,['remote']),/Unverified/);
});
test('manual share, unknown batch parent and orphan batch children block full mode',()=>{
 for(const p of [{filename:'Worker/Share/share-ram.js',args:['manual']},
 {filename:'Worker/Batch/batch-loop.js',args:['foodnstuff',99,4]},
 {filename:'Worker/Batch/batch-worker.js',args:['foodnstuff','hack',0,'99:1',1]}]){
  const ns={ps:h=>h==='home'?[]:[{...p,pid:3}]};
  assert.equal(incomeStopPlan(ns,['remote']).ok,false);
 }
});
test('failed parent stop aborts before child stops',()=>{
 const calls=[];const ns={ps:h=>h==='home'?[{pid:1,filename:'Manager/Hacking/scheduler.js',args:[]}]:[{pid:2,filename:'Worker/Hacking/worker.js',args:['foodnstuff',7]}],
 isRunning:()=>true,kill:p=>{calls.push(p);return false;}};
 assert.throws(()=>suspendIncome(ns,['remote']),/Cannot suspend/);assert.deepEqual(calls,[1]);
});
test('booster recovery write verified before takeover',async()=>{
 const state={raw:''};const ns={write:async(p,v)=>{state.raw=v;},read:()=>state.raw};
 await persistBoosterSession(ns,'/BAF/session.txt',{mode:'full'});assert.equal(JSON.parse(state.raw).mode,'full');
 ns.read=()=>'';await assert.rejects(()=>persistBoosterSession(ns,'/BAF/session.txt',{mode:'full'}),/verification failed/);
});
test('budget never exceeds surplus',()=>{assert.equal(availableBudget(100,20,.1),8);assert.equal(availableBudget(10,20,1),0);});
test('hash mode distinguishes early node and source file',()=>{const ns={hacknet:{numNodes:()=>0},getResetInfo:()=>({currentNode:1,ownedSF:new Map([[9,1]])})};assert.equal(hashMode(ns),true);ns.getResetInfo=()=>({currentNode:1,ownedSF:new Map()});assert.equal(hashMode(ns),false);});
test('hash cycle sells bounded lots and purchases only within budget',()=>{let sales=0,buys=0;const h={numNodes:()=>0,maxNumNodes:()=>1,getPurchaseNodeCost:()=>100,hashCost:()=>4,numHashes:()=>11,spendHashes:(name,t,n)=>{assert.equal(name,'Sell for Money');sales=n;return true;},purchaseNode:()=>{buys++;return 0;}};assert.equal(hashOptions(h,99).length,0);assert.deepEqual(hashCycle(h,99),{sold:2,spent:0});assert.deepEqual(hashCycle(h,100),{sold:2,spent:100});assert.equal(sales,2);assert.equal(buys,1);});
