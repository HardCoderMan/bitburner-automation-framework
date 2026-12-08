import test from 'node:test';
import assert from 'node:assert/strict';
import {freshRate,measuredRatio,planSpending} from '../../Core/Resources/spending-roi.js';
test('sample rejects stale and future observations',()=>{assert.equal(freshRate({at:1,rate:10},120002),null);assert.equal(freshRate({at:2,rate:10},1),null);assert.equal(measuredRatio({at:1,rate:5,model:10},2),.5);assert.equal(measuredRatio({at:1,rate:20,model:10},2),1);});
test('global comparable offers prefer better payback',()=>{const offers=[{id:'a',module:'cloud',cost:100,gainPerSecond:1,sampledAt:10},{id:'b',module:'hacknet',cost:100,gainPerSecond:2,sampledAt:10}];assert.equal(planSpending(offers,{cash:1000,reserve:0,budget:100,horizonSeconds:1000,now:10,maxActions:1}).selected[0].module,'hacknet');});
