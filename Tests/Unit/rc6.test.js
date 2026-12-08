import test from 'node:test';
import assert from 'node:assert/strict';
import {nextSpend} from '../../Core/Resources/shared-spend.js';
test('shared window respects falling current surplus without renewing its cap',()=>{
 const opts={epoch:'1:0:0',now:1000,surplus:1000,cost:100,fraction:.5,windowMs:60000};
 const first=nextSpend(null,opts);assert.equal(first.ok,true);
 const blocked=nextSpend(first.record,{...opts,now:2000,surplus:20,cost:30});
 assert.equal(blocked.ok,false);assert.equal(blocked.available,10);
 const next=nextSpend(first.record,{...opts,now:2000,surplus:20,cost:10});
 assert.equal(next.ok,true);assert.equal(next.record.limit,500);assert.equal(next.record.spent,110);
});
