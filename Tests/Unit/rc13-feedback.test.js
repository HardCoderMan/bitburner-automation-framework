import test from 'node:test';
import assert from 'node:assert/strict';
import {freshRate,measuredRatio,planSpending,migrationFeedbackReady,cloudBootstrapOption,productiveCashReserve} from '../../Core/Resources/spending-roi.js';
test('sample rejects stale and future observations',()=>{assert.equal(freshRate({at:1,rate:10},120002),null);assert.equal(freshRate({at:2,rate:10},1),null);assert.equal(measuredRatio({at:1,rate:5,model:10},2),.5);assert.equal(measuredRatio({at:1,rate:20,model:10},2),1);});
test('global comparable offers prefer better payback',()=>{const offers=[{id:'a',module:'cloud',cost:100,gainPerSecond:1,sampledAt:10},{id:'b',module:'hacknet',cost:100,gainPerSecond:2,sampledAt:10}];assert.equal(planSpending(offers,{cash:1000,reserve:0,budget:100,horizonSeconds:1000,now:10,maxActions:1}).selected[0].module,'hacknet');});

test('coordinated migration requires current assignment and credible measured revenue',()=>{
 const sample={at:100,rate:6,model:10,signature:'fleet'};
 assert.equal(migrationFeedbackReady(sample,'fleet',101),true);
 assert.equal(migrationFeedbackReady(sample,'changed',101),false);
 assert.equal(migrationFeedbackReady(sample,'fleet',120101),false);
 assert.equal(migrationFeedbackReady({...sample,rate:4},'fleet',101),false);
 assert.equal(migrationFeedbackReady(null,'fleet',101),false);
});
test('empty cloud bootstrap selects cheapest affordable purchase, never upgrades',()=>{
 const options=[{kind:'buy',cost:100,ram:8},{kind:'buy',cost:25,ram:2},{kind:'upgrade',cost:1,ram:4}];
 assert.equal(cloudBootstrapOption(options,0),options[1]);
 assert.equal(cloudBootstrapOption(options,1),null);
 assert.equal(cloudBootstrapOption([],0),null);
});

import {hashRoiOptions,sellHashes} from '../../Manager/Hacknet/hash-engine.js';

test('stock reserves best affordable productive offer without inventing stock return',()=>{
 const o=[{id:'cloud',module:'cloud',cost:80,gainPerSecond:4,sampledAt:10},{id:'hacknet',module:'hacknet',cost:20,gainPerSecond:2,sampledAt:10}];
 assert.equal(productiveCashReserve(o,100,10,10),30);
 assert.equal(productiveCashReserve(o,100,10,100000),10);
 assert.equal(productiveCashReserve(o,25,10,10),10);
});
test('hash sale uses actual cash conversion and hash quote',()=>{
 let cash=100;const h={hashCost:()=>4,numHashes:()=>9,spendHashes:(_n,_t,l)=>{cash+=l*1000;return true;}};
 assert.deepEqual(sellHashes(h,()=>cash),{sold:2,unit:250});
});
test('hash ROI is calibrated to observed production and excludes cache',()=>{
 const h={numNodes:()=>1,maxNumNodes:()=>2,getPurchaseNodeCost:()=>100,getNodeStats:()=>({level:2,ram:2,ramUsed:0,cores:1,production:8}),getLevelUpgradeCost:()=>10,getRamUpgradeCost:()=>100,getCoreUpgradeCost:()=>100,hashCapacity:()=>1,hashCost:()=>4,getCacheUpgradeCost:()=>1};
 const options=hashRoiOptions(h,100,2,(l,u,r,c)=>l*(r-u)*c,10);
 assert.equal(options[0].type,'level');assert.equal(options[0].gainPerSecond,40);
 assert.equal(options.some(o=>o.type==='cache'),false);
 assert.deepEqual(hashRoiOptions(h,100,2,null,10),[]);
});

import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {resolveConfig} from '../../Core/Config/config.js';
test('shared purchase admission preserves productive reservation and rejects stale repricing',()=>{
 const now=Date.now(),epoch={currentNode:1,lastNodeReset:1,lastAugReset:1};
 const offer={id:'cloud',module:'cloud',cost:80,gainPerSecond:8,sampledAt:now};
 const raw=JSON.stringify({version:'1.0.0',scope:'augmentation',epoch,data:{offer,at:now}});
 const ns={getHostname:()=> 'home',getResetInfo:()=>epoch,fileExists:p=>p==='/BAF/State/roi-cloud.txt',read:()=>raw,getServerMoneyAvailable:()=>100};
 const cfg=resolveConfig({resources:{coordinatedRoi:true,cashReserveFraction:0}});
 let count=0;const action=()=>++count;
 assert.equal(purchaseWithinPolicy(ns,cfg,21,action).ok,false);
 assert.equal(purchaseWithinPolicy(ns,cfg,20,action).ok,true);
 assert.equal(purchaseWithinPolicy(ns,cfg,81,action,{roiOffer:offer}).ok,false);
 assert.equal(purchaseWithinPolicy(ns,cfg,80,action,{roiOffer:offer}).ok,true);
 assert.equal(count,2);
 assert.equal(purchaseWithinPolicy(ns,resolveConfig({resources:{cashReserveFraction:0}}),99,action).ok,true);
});
