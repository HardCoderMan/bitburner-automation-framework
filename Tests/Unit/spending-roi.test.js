import test from 'node:test';
import assert from 'node:assert/strict';
import {planSpending,preferredProductiveOffer,pendingProductiveOffers,freshRate} from '../../Core/Resources/spending-roi.js';
const options={cash:1000,reserve:400,budget:800,horizonSeconds:100,now:10000,maxAgeMs:1000};
const offer=(id,module,cost,gainPerSecond,sampledAt=10000)=>({id,module,cost,gainPerSecond,sampledAt});
test('ranks marginal payback across modules and respects reserve',()=>{
 const p=planSpending([offer('cloud','cloud',400,10),offer('hacknet','hacknet',200,20),offer('stock','stock',100,1)],options);
 assert.deepEqual(p.selected.map(x=>x.id),['hacknet','cloud']);
 assert.equal(p.limit,600);assert.equal(p.spent,600);assert.equal(p.gainPerSecond,30);
});
test('rejects stale, future, nonpositive and long-payback offers',()=>{
 const p=planSpending([offer('stale','a',1,1,8999),offer('future','b',1,1,10001),offer('zero','c',1,0),offer('slow','d',101,1)],options);
 assert.equal(p.selected.length,0);assert.equal(p.rejected.length,4);
});
test('selects only one offer per module and breaks ties deterministically',()=>{
 const offers=[offer('b','cloud',100,10),offer('a','cloud',100,10),offer('c','hacknet',100,10)];
 assert.deepEqual(planSpending(offers,options).selected.map(x=>x.id),['a','c']);
 assert.deepEqual(planSpending([...offers].reverse(),options).selected.map(x=>x.id),['a','c']);
});
test('fails closed on invalid budget and duplicate IDs',()=>{
 assert.throws(()=>planSpending([], {...options,budget:NaN}));
 assert.throws(()=>planSpending([offer('a','a',1,1),offer('a','b',1,1)],options));
 assert.equal(planSpending([offer('a','a',1,1)],{...options,reserve:1100}).spent,0);
 assert.equal(planSpending([offer('a','a',1,1)],{...options,maxActions:0}).spent,0);
});

import {purchaseWithinPolicy} from '../../Core/Resources/spending.js';
import {resolveConfig} from '../../Core/Config/config.js';
import {writeState} from '../../Core/State/state.js';
test('competing investment is ranked against global surplus, not the requesting manager budget',()=>{
 const own=offer('cloud','cloud',100,1),other=offer('hacknet','hacknet',300,30);
 assert.equal(preferredProductiveOffer(own,[other],1000,400,100,10000).module,'hacknet');
 assert.equal(preferredProductiveOffer(own,[other],600,400,100,10000).module,'cloud');
 assert.equal(preferredProductiveOffer(own,[other],1000,400,99,10000),null);
});
function economyFixture(){
 const files=new Map();
 return {getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);},getServerMoneyAvailable:()=>1000};
}
test('shared purchase admission reserves the productive offer once over the base reserve',async()=>{
 const ns=economyFixture(),cfg=resolveConfig({resources:{coordinatedRoi:true}}),now=Date.now();
 await writeState(ns,'roi-hacknet',{offer:offer('hacknet','hacknet',200,20,now),at:now});
 let calls=0;
 const r=purchaseWithinPolicy(ns,cfg,400,()=>++calls,{remaining:500,extraReserve:400});
 assert.equal(r.ok,true);assert.equal(r.available,400);assert.equal(calls,1);
 assert.equal(purchaseWithinPolicy(ns,cfg,401,()=>++calls,{remaining:500,extraReserve:400}).ok,false);
 assert.equal(calls,1);
});
test('published offers cannot contain observations from after publication or expired observations',async()=>{
 const ns=economyFixture(),now=100000;
 for(const sampledAt of [now+1,now-90001,-1]){
  await writeState(ns,'roi-hacknet',{offer:offer('hacknet','hacknet',200,20,sampledAt),at:now});
  assert.deepEqual(pendingProductiveOffers(ns,null,now),[]);
 }
 await writeState(ns,'roi-hacknet',{offer:offer('hacknet','hacknet',200,20,now),at:now});
 assert.equal(pendingProductiveOffers(ns,null,now).length,1);
 assert.equal(freshRate({rate:1,at:now},now,NaN),null);
});
test('productive admission respects requesting fraction before ranking offers',async()=>{
 const ns=economyFixture(),cfg=resolveConfig({resources:{coordinatedRoi:true}}),now=Date.now();
 const own=offer('cloud','cloud',100,10,now);
 const r=purchaseWithinPolicy(ns,cfg,100,()=>assert.fail('outside budget'),{remaining:500,extraReserve:400,fraction:.1,roiOffer:own});
 assert.equal(r.ok,false);
});
