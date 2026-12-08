import test from 'node:test';
import assert from 'node:assert/strict';
import {workerThreads,availableWorkerThreads} from '../../Core/Resources/resources.js';
import {nextSpend} from '../../Core/Resources/shared-spend.js';
test('worker admission uses live RAM and preserves reserve',()=>{let used=10;const ns={getServerMaxRam:()=>64,getServerUsedRam:()=>used};assert.equal(availableWorkerThreads(ns,'home',2,16),19);used=50;assert.equal(availableWorkerThreads(ns,'home',2,16),0);assert.equal(workerThreads(64,10,0),0);assert.equal(workerThreads(64,10,2,-1),0);});
test('shared window reduces allowance when fresh surplus drops',()=>{const input={epoch:'1',now:1000,surplus:1000,cost:20,fraction:.1,windowMs:60000};const a=nextSpend(null,input);assert.equal(a.ok,true);assert.equal(nextSpend(a.record,{...input,now:1001,surplus:100,cost:11}).ok,false);assert.equal(nextSpend(a.record,{...input,now:1001,surplus:100,cost:10}).ok,true);});
