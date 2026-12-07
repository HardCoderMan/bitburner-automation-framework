import test from 'node:test';
import assert from 'node:assert/strict';
import {planSpending} from '../../Core/Resources/spending-roi.js';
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
