import test from 'node:test';
import assert from 'node:assert/strict';
import {normalIncomeEstimate,selectSmallCloudFallbacks,retainedStarterHosts,planIdleCloudStarters} from '../../Core/Resources/cloud-fallback.js';
import {planCloudCapacity} from '../../Core/Resources/cloud-capacity.js';
test('normal model reflects actual 0.5% cap and minimum one thread',()=>{
 const x={money:1e6,fraction:.001,chance:1,threads:100,weakenMs:1000};
 assert.equal(normalIncomeEstimate(x),5000);
 assert.equal(normalIncomeEstimate({...x,threads:2}),2000);
 assert.equal(normalIncomeEstimate({...x,fraction:.01}),10000);
 assert.equal(normalIncomeEstimate({...x,chance:0}),0);
});
test('small-host transition keeps exact normal/starter workers and reserves process slots',()=>{
 const machines=[{host:'a',ram:8},{host:'b',ram:8},{host:'c',ram:8},{host:'d',ram:64},{host:'e',ram:8}];
 const p=(target,tag,pid)=>({filename:'Worker/Hacking/worker.js',args:[target,tag],threads:4,pid});
 const ps={a:[p('target',14,1)],b:[p('foodnstuff',7,2)],c:[p('target',14,3)],d:[p('other',14,4)],e:[p('foodnstuff',99,5)]};
 const keep=selectSmallCloudFallbacks(machines,h=>ps[h],{formulas:true,minimum:16,targets:['target','other'],starterAllowed:t=>t==='foodnstuff',adoptStarter:true});
 assert.deepEqual([...keep.keys()],['a','b']);
 const plan=planCloudCapacity(100,machines.map(m=>({...m,external:Number(keep.has(m.host)),feasible:m.ram>=16})));
 assert.equal(plan.external,2);assert.ok(plan.planned<=100);assert.ok(plan.quotas.has('d'));assert.ok(!plan.quotas.has('a'));
 assert.equal(selectSmallCloudFallbacks(machines,h=>ps[h],{formulas:false,minimum:16,targets:['target'],starterAllowed:()=>true,adoptStarter:true}).size,0);
});

test('large-host starters consume only unassigned process capacity',()=>{
 const machines=['a','b','c','d'].map(host=>({host,ram:64}));
 const processes=h=>[{filename:'Worker/Hacking/worker.js',args:['foodnstuff',7],pid:machines.findIndex(m=>m.host===h)+1,threads:2}];
 const opts={assignments:new Map([['a',{}]]),fallback:new Map([['b',{}]]),quotas:new Map([['a',24]]),external:2,budget:100,formulas:true,starterAllowed:()=>true,adoptStarter:true};
 assert.deepEqual([...retainedStarterHosts(machines,processes,opts)],['c']);
 assert.equal(retainedStarterHosts(machines,processes,{...opts,budget:99}).size,0);
 assert.deepEqual([...retainedStarterHosts(machines,processes,{...opts,formulas:false})],['c','d']);
 assert.equal(retainedStarterHosts(machines,processes,{...opts,starterAllowed:()=>false}).size,0);
});

test('post-update normal fleet recovers 15 empty hosts after 10 unique assignments',()=>{
 const machines=Array.from({length:25},(_,i)=>({host:'c'+i,ram:32}));
 const assignments=new Map(machines.slice(0,10).map(m=>[m.host,{}]));
 const opts={assignments,fallback:new Map(),retained:new Set(),external:0,budget:6400,formulas:false,starterTargets:['joesguns','foodnstuff'],normalRam:2,adoptStarter:true};
 const plan=planIdleCloudStarters(machines,()=>[],opts);
 assert.equal(plan.size,15);assert.deepEqual([...plan.keys()],machines.slice(10).map(m=>m.host));
 assert.ok([...plan.values()].every(t=>opts.starterTargets.includes(t)));
 assert.equal(planIdleCloudStarters(machines,()=>[],{...opts,budget:12}).size,2);
});
test('idle fallback never claims occupied, RAM-ineligible or already retained hosts',()=>{
 const machines=['a','b','c','d','e'].map(host=>({host,ram:host==='e'?1:32}));
 const processes=h=>h==='b'?[{filename:'Worker/Hacking/worker.js',args:['foodnstuff',99]}]:[];
 const opts={assignments:new Map([['a',{}]]),fallback:new Map(),retained:new Set(['c']),external:1,budget:100,formulas:false,starterTargets:['foodnstuff'],normalRam:2,adoptStarter:true};
 assert.deepEqual([...planIdleCloudStarters(machines,processes,opts)],[['d','foodnstuff']]);
 assert.equal(planIdleCloudStarters(machines,processes,{...opts,formulas:true}).size,0);
 assert.equal(planIdleCloudStarters(machines,processes,{...opts,adoptStarter:false}).size,0);
});

test('Formulas fleet fills empty unassigned hosts using remaining actual wave quota budget',()=>{
 const machines=['a','b','c','d','e'].map(host=>({host,ram:512}));
 const opts={assignments:new Map([['a',{}],['b',{}]]),fallback:new Map(),retained:new Set(['c']),external:1,budget:15,formulas:true,quotas:new Map([['a',1],['b',2]]),starterTargets:['foodnstuff'],normalRam:2,adoptStarter:true};
 assert.equal(planIdleCloudStarters(machines,()=>[],opts).size,0);
 assert.deepEqual([...planIdleCloudStarters(machines,()=>[],{...opts,budget:17})],[['d','foodnstuff']]);
 assert.deepEqual([...planIdleCloudStarters(machines,()=>[],{...opts,budget:18})],[['d','foodnstuff'],['e','foodnstuff']]);
 assert.equal(planIdleCloudStarters(machines,()=>[],{...opts,quotas:new Map(),budget:6400}).size,0);
});
