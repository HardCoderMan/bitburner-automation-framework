import test from 'node:test';
import assert from 'node:assert/strict';
import {freshRate,measuredRatio,planSpending,migrationFeedbackReady,cloudBootstrapOption} from '../../Core/Resources/spending-roi.js';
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
