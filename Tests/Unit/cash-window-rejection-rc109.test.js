import test from 'node:test';
import assert from 'node:assert/strict';
import {nextSpend,admitSpend} from '../../Core/Resources/shared-spend.js';
import {resolveConfig} from '../../Core/Config/config.js';
const opts={epoch:'4:1:2',now:1000,surplus:1000,cost:40,fraction:.1,windowMs:60000};
test('denied tightening persists without charging and cannot reopen after relaxation',()=>{
 const r=nextSpend(null,opts).record;
 const denied=nextSpend(r,{...opts,now:2000,fraction:.02,cost:1,windowMs:120000});
 assert.equal(denied.ok,false);assert.equal(denied.record.limit,40);assert.equal(denied.record.spent,40);assert.equal(denied.record.windowMs,120000);
 assert.equal(nextSpend(denied.record,{...opts,now:61000,fraction:.2,cost:1}).ok,false);
 assert.equal(nextSpend(denied.record,{...opts,now:121000,fraction:.2,cost:1}).ok,true);
});
test('dedicated port persists observed tightening after denial',()=>{
 const queue=[],handle={empty:()=>!queue.length,peek:()=>queue[0],read:()=>queue.shift(),tryWrite:r=>{queue.push(r);return true;}};
 const ns={getPortHandle:()=>handle,getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2})};
 const cfg=f=>resolveConfig({resources:{sharedSpendPort:1,sharedSpendFraction:f}});
 assert.equal(admitSpend(ns,cfg(.1),40,1000).ok,true);
 assert.equal(admitSpend(ns,cfg(.02),1,1000).ok,false);
 assert.equal(queue.length,1);assert.equal(queue[0].spent,40);assert.equal(queue[0].limit,40);
 assert.equal(admitSpend(ns,cfg(.2),1,1000).ok,false);
 assert.equal(queue[0].spent,40);
});
test('mixed queue denies admission and retains unrelated entries in their original order',()=>{
 const record=nextSpend(null,{...opts,now:Date.now()}).record,queue=[record,'foreign-a','foreign-b'];
 const ns={getPortHandle:()=>({empty:()=>!queue.length,peek:()=>queue[0],read:()=>queue.shift(),tryWrite:r=>{queue.push(r);return true;}}),getResetInfo:()=>({currentNode:4,lastNodeReset:1,lastAugReset:2})};
 const cfg=resolveConfig({resources:{sharedSpendPort:1,sharedSpendFraction:.1}});
 assert.equal(admitSpend(ns,cfg,1,1000).ok,false);
 assert.deepEqual(queue.filter(x=>typeof x==='string'),['foreign-a','foreign-b']);
 assert.equal(queue.find(x=>typeof x==='object').spent,40);
});
