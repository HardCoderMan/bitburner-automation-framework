import test from 'node:test';
import assert from 'node:assert/strict';
import {discreteGrowthBudget} from '../../Core/Resources/growth-policy.js';
test('discrete pacing admits only the cheapest qualified action within half unearmarked cash',()=>{
 assert.deepEqual(discreteGrowthBudget(2470000,24810000,[8e6,3e6,4e6]),{budget:3e6,extended:true,quote:3e6});
 assert.deepEqual(discreteGrowthBudget(3640000,24810000,[2e6,6e6]),{budget:3640000,extended:false,quote:2e6});
 assert.deepEqual(discreteGrowthBudget(2470000,24810000,[13e6]),{budget:2470000,extended:false,quote:13e6});
});
test('zero budget and no qualified offers never authorize new spending',()=>{
 assert.deepEqual(discreteGrowthBudget(0,0,[1]),{budget:0,extended:false,quote:1});
 assert.deepEqual(discreteGrowthBudget(0,1e6,[1]),{budget:0,extended:false,quote:1});
 assert.deepEqual(discreteGrowthBudget(3e6,20e6,[NaN,-1,Infinity]),{budget:3e6,extended:false,quote:null});
 assert.deepEqual(discreteGrowthBudget(10,5,[2]),{budget:0,extended:false,quote:null});
});
