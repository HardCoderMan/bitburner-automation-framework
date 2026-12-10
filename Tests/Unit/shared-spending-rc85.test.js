import test from 'node:test';
import assert from 'node:assert/strict';
import {nextSpend,admitSpend} from '../../Core/Resources/shared-spend.js';
import {pendingProductiveOffers} from '../../Core/Resources/spending-roi.js';
import {writeState} from '../../Core/State/state.js';
const opts={epoch:'1:1:1',now:1000,surplus:1000,cost:40,fraction:.1,windowMs:60000};
test('shortened interval does not reopen a charged window',()=>{
 const r=nextSpend(null,opts).record;
 assert.equal(nextSpend(r,{...opts,now:5000,windowMs:1000,cost:61}).ok,false);
 const next=nextSpend(r,{...opts,now:61000,windowMs:1000,cost:61});
 assert.equal(next.ok,true);assert.equal(next.record.windowMs,1000);
});
test('tightened fraction caps aggregate allowance without increasing original ceiling',()=>{
 const r=nextSpend(null,opts).record;
 assert.equal(nextSpend(r,{...opts,now:2000,fraction:.05,cost:11}).ok,false);
 const s=nextSpend(r,{...opts,now:2000,fraction:.05,cost:10}).record;
 assert.equal(s.limit,50);assert.equal(s.spent,50);
 assert.equal(nextSpend(s,{...opts,now:3000,fraction:.2,cost:1}).ok,false);
});
test('legacy record retains its cap; partial or invalid window metadata blocks',()=>{
 const {openingSurplus,windowMs,...r}=nextSpend(null,opts).record;
 assert.equal(nextSpend(r,{...opts,cost:61}).ok,false);
 assert.equal(nextSpend(r,{...opts,cost:60}).ok,true);
 assert.equal(nextSpend({...r,windowMs:60000},opts).ok,false);
 assert.equal(nextSpend({...r,openingSurplus:10,windowMs:60000},opts).ok,false);
 assert.equal(nextSpend(null,{...opts,windowMs:3600001}).ok,false);
 assert.equal(admitSpend({}, {resources:{sharedSpendPort:21}},1,100).ok,false);
});
test('invalid productive estimates never reserve shared cash',async()=>{
 const files=new Map(),ns={getHostname:()=> 'home',getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2}),fileExists:p=>files.has(p),read:p=>files.get(p)??'',write:async(p,s)=>{files.set(p,s);}};
 const now=Date.now();
 for(const [cost,gainPerSecond] of [[0,10],[100,0],[-1,10],[100,-1],[100,null]]){
 await writeState(ns,'roi-cloud',{offer:{id:'cloud',module:'cloud',cost,gainPerSecond,sampledAt:now},at:now});
 assert.deepEqual(pendingProductiveOffers(ns,null,now),[]);
 }
});
